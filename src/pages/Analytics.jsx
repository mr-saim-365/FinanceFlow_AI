import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Inbox, Sparkles, Timer, CalendarCheck2, Wallet, Bot, Table2, BarChart3 } from 'lucide-react'
import clsx from 'clsx'
import { useFF } from '../store'
import { Title, Section, Stat } from '../components/ui'
import { usd, secs, fmtDate } from '../lib/format'
import { useScopedFF } from '../scope'

const RANGES = [[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days'], [0, 'All time']]
const D = 864e5

function Bars({ rows, fmt = (v) => v, label }) {
  const max = Math.max(1, ...rows.map((r) => r.v))
  return (
    <ul className="space-y-3" aria-label={label}>
      {rows.map((r) => (
        <li key={r.k} className="group">
          <div className="flex items-baseline justify-between gap-3 text-sm"><span className="font-medium">{r.k}</span><span className="num text-ink">{fmt(r.v)}{r.sub && <span className="text-slate text-xs"> · {r.sub}</span>}</span></div>
          <div className="mt-1.5 h-2.5 rounded-full bg-mist" title={`${r.k}: ${fmt(r.v)}`}><div className="h-full rounded-[4px] bg-brown group-hover:bg-ink transition-all duration-500" style={{ width: `${(r.v / max) * 100}%`, minWidth: r.v ? 4 : 0 }} /></div>
        </li>
      ))}
    </ul>
  )
}

function Trend({ weeks }) {
  const [hov, setHov] = useState(null)
  const W = 640, H = 220, P = { l: 34, r: 8, t: 14, b: 26 }
  const max = Math.max(4, ...weeks.map((w) => w.n))
  const step = Math.ceil(max / 4)
  const top = step * 4
  const bw = (W - P.l - P.r) / weeks.length
  const y = (v) => P.t + (H - P.t - P.b) * (1 - v / top)
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="New enquiries per week">
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(i * step)} y2={y(i * step)} stroke="#e8ded1" strokeWidth="1" /><text x={P.l - 6} y={y(i * step) + 4} textAnchor="end" fontSize="11" fill="#7a6758">{i * step}</text></g>)}
        {weeks.map((w, i) => { const x = P.l + i * bw + bw * 0.2, bh = H - P.b - y(w.n); return (
          <g key={i} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
            <rect x={P.l + i * bw} y={P.t} width={bw} height={H - P.t - P.b} fill="transparent" />
            {w.n > 0 && <path d={`M${x},${H - P.b} v${-Math.max(0, bh - 4)} q0,-4 4,-4 h${bw * 0.6 - 8} q4,0 4,4 v${Math.max(0, bh - 4)} z`} fill={hov === i ? '#2b1d14' : '#8b5a2b'} />}
            {(i % 2 === 0 || weeks.length < 8) && <text x={P.l + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#7a6758">{fmtDate(w.start)}</text>}
          </g>) })}
      </svg>
      {hov != null && <div className="pointer-events-none absolute top-0 rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-float" style={{ left: `${((P.l + hov * bw + bw / 2) / W) * 100}%`, transform: 'translateX(-50%)' }}>Week of {fmtDate(weeks[hov].start)}: <b className="num">{weeks[hov].n}</b> enquiries · {weeks[hov].booked} booked</div>}
    </div>
  )
}

export default function Analytics() {
  const s = useScopedFF()
  const [range, setRange] = useState(30)
  const [table, setTable] = useState(false)
  const now = s.now()
  const m = useMemo(() => {
    const from = range ? now - range * D : 0
    const L = s.leads.filter((l) => new Date(l.createdAt).getTime() >= from)
    const prevL = range ? s.leads.filter((l) => { const t = new Date(l.createdAt).getTime(); return t >= from - range * D && t < from }) : []
    const qualified = L.filter((l) => l.handledBy === 'AI' && l.score !== 'Cold')
    const booked = L.filter((l) => s.bookings.some((b) => b.leadId === l.id && b.status !== 'Cancelled'))
    const ai = L.filter((l) => l.handledBy === 'AI'), human = L.filter((l) => l.handledBy !== 'AI')
    const avg = (arr) => (arr.length ? arr.reduce((a, l) => a + l.speedToLead, 0) / arr.length : 0)
    const by = (key, vals) => vals.map((k) => { const g = L.filter((l) => l[key] === k); return { k, v: g.length, booked: g.filter((l) => booked.includes(l)).length, value: g.reduce((a, l) => a + l.value, 0) } })
    const nW = range === 7 ? 7 : range === 30 ? 5 : 13
    const unit = range === 7 ? D : 7 * D
    const weeks = Array.from({ length: nW }, (_, i) => { const start = now - (nW - i) * unit; const g = s.leads.filter((l) => { const t = new Date(l.createdAt).getTime(); return t >= start && t < start + unit }); return { start, n: g.length, booked: g.filter((l) => s.bookings.some((b) => b.leadId === l.id && b.status !== 'Cancelled')).length } })
    return { L, prev: prevL.length, qualifiedPct: L.length ? (qualified.length / L.length) * 100 : 0, booked: booked.length, pipeline: L.filter((l) => l.stage !== 'Follow Up Needed' || l.score !== 'Cold').reduce((a, l) => a + l.value, 0), aiAvg: avg(ai), allAvg: avg(L), ai: ai.length, human: human.length, source: by('category', ['Mortgage', 'Insurance']), score: by('score', ['Hot', 'Warm', 'Cold']), channel: by('source', ['AI chat', 'Mortgage prescreen', 'Insurance quote', 'Booking page']).filter((r) => r.v), weeks, unitLabel: range === 7 ? 'day' : 'week' }
  }, [s.leads, s.bookings, range, now])
  const delta = range && m.prev ? Math.round(((m.L.length - m.prev) / m.prev) * 100) : null
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '0%')
  return (
    <div className="animate-rise">
      <Title kicker="Module 4C.7 · Analytics" title="Lead and booking analytics" text="Calculated live from the CRM, bookings and message data. New test leads show up here straight away.">
        <div className="flex flex-wrap rounded-lg border border-line bg-white p-0.5" role="group" aria-label="Date range">{RANGES.map(([d, t]) => <button key={d} onClick={() => setRange(d)} aria-pressed={range === d} className={clsx('h-8 px-3 rounded-md text-sm font-medium', range === d ? 'bg-ink text-white' : 'text-slate')}>{t}</button>)}</div>
      </Title>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        <Stat label="Total enquiries" value={m.L.length} icon={Inbox} sub={delta != null ? `${delta >= 0 ? '+' : ''}${delta}% vs previous period` : 'All recorded leads'} />
        <Stat label="AI qualified" value={`${Math.round(m.qualifiedPct)}%`} icon={Sparkles} sub="Scored Hot or Warm by the AI" />
        <Stat label="Avg speed to lead" value={secs(m.aiAvg)} icon={Timer} tone="ok" sub={`AI-handled. All leads: ${secs(m.allAvg)}`} />
        <Stat label="Booked appointments" value={m.booked} icon={CalendarCheck2} sub={`${pct(m.booked, m.L.length)} of enquiries`} />
        <Stat label="Pipeline value" value={usd(m.pipeline, true)} icon={Wallet} tone="gold" sub="Estimated fees, sample figures" />
        <Stat label="Automated : human" value={`${m.ai} : ${m.human}`} icon={Bot} sub={`${pct(m.ai, m.ai + m.human)} handled without a handoff`} />
      </div>
      <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4 mb-4">
        <Section title={`New enquiries per ${m.unitLabel}`} action={<button className="btn btn-ghost btn-sm" onClick={() => setTable(!table)} aria-pressed={table}>{table ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}{table ? 'Chart' : 'Table'}</button>}>
          {table ? <table className="w-full text-sm"><thead className="text-left text-xs text-slate"><tr><th className="py-1.5">{m.unitLabel === 'day' ? 'Day' : 'Week of'}</th><th>Enquiries</th><th>Booked</th></tr></thead><tbody className="divide-y divide-line num">{m.weeks.map((w, i) => <tr key={i}><td className="py-1.5">{fmtDate(w.start)}</td><td>{w.n}</td><td>{w.booked}</td></tr>)}</tbody></table> : <Trend weeks={m.weeks} />}
        </Section>
        <Section title="Automated vs human handoff">
          <div className="flex h-3 overflow-hidden rounded-full gap-[2px]" role="img" aria-label={`${m.ai} automated, ${m.human} human`}><div className="bg-brown rounded-l-full" style={{ width: pct(m.ai, m.ai + m.human) }} /><div className="bg-gold rounded-r-full flex-1" /></div>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-brown" />Handled by the AI</dt><dd className="num font-semibold">{m.ai} · {pct(m.ai, m.ai + m.human)}</dd></div>
            <div className="flex justify-between"><dt className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-gold" />Asked for an advisor</dt><dd className="num font-semibold">{m.human} · {pct(m.human, m.ai + m.human)}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-slate">Speed to lead: AI <b className="num text-ink">{secs(m.aiAvg)}</b>, handoffs answered by advisors in office hours.</p>
        </Section>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        <Section title="By source"><Bars label="Enquiries by line of business" rows={m.source.map((r) => ({ ...r, sub: `${r.booked} booked · ${usd(r.value, true)}` }))} /></Section>
        <Section title="By AI score"><Bars label="Enquiries by score" rows={m.score.map((r) => ({ ...r, sub: `${pct(r.booked, r.v)} booked` }))} /></Section>
        <Section title="By channel"><Bars label="Enquiries by channel" rows={m.channel.map((r) => ({ ...r, sub: `${pct(r.booked, r.v)} booked` }))} /></Section>
      </div>
      <p className="mt-5 text-xs text-slate">All figures come from fictional sample data in this concept demo. <Link to="/" className="underline underline-offset-2">Submit a test enquiry</Link> and come back to see the numbers move.</p>
    </div>
  )
}
