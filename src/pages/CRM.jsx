import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, LayoutGrid, Rows3, Mail, Phone, MapPin, CalendarClock, UserRound, FileCheck2, BellRing, Ban, MessageSquare, StickyNote, Send, X, ChevronRight, Users } from 'lucide-react'
import clsx from 'clsx'
import { useFF, advisorById } from '../store'
import { STAGES, ADVISORS } from '../data/seed'
import { Title, Score, StageBadge, Badge, Drawer, Empty, Avatar, AiTag, Section } from '../components/ui'
import Select from '../components/Select'
const DOTS = { Missing: '#a3392f', Uploaded: '#a86410', Reviewed: '#3f7a4f', Verified: '#3f7a4f', 'Action Required': '#a3392f', 'Not uploaded': '#a99a8c', 'Pending Review': '#a86410', 'Reupload Needed': '#a3392f' }
import { usd, ago, fmtDateTime, secs } from '../lib/format'
import { Reschedule } from './Booking'
import { useScopedFF } from '../scope'
import { useViewer } from '../auth'

const FILTERS = ['All', 'Hot', 'Warm', 'Cold', 'Mortgage', 'Insurance', 'Handoff']
const pass = (l, f) => f === 'All' || l.score === f || l.category === f || (f === 'Handoff' && l.handoff)

export default function CRM() {
  const s = useScopedFF()
  const { all } = useViewer()
  const [sp, setSp] = useSearchParams()
  const [view, setView] = useState(() => (window.innerWidth < 768 ? 'table' : 'board'))
  const [q, setQ] = useState('')
  const [f, setF] = useState('All')
  const [adv, setAdv] = useState('')
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const openId = sp.get('lead')
  const open = (id) => setSp(id ? { lead: id } : {}, { replace: !id })
  const now = s.now()
  const leads = useMemo(() => s.leads.filter((l) => pass(l, f) && (!adv || l.assignedTo === adv) && (!q || `${l.name} ${l.ref} ${l.email} ${l.location} ${l.subtype}`.toLowerCase().includes(q.toLowerCase()))), [s.leads, f, q, adv])
  const total = leads.reduce((a, l) => a + (l.value || 0), 0)
  return (
    <div className="animate-rise">
      <Title kicker="Module 4C.5 · CRM pipeline" title="Lead pipeline" text="Every enquiry from the chat, the forms and the booking page lands here, already scored. Drag a card between stages or open it for the full record.">
        <div className="flex rounded-lg border border-line bg-white p-0.5" role="group" aria-label="View">{[['board', LayoutGrid, 'Board'], ['table', Rows3, 'Table']].map(([k, I, t]) => <button key={k} onClick={() => setView(k)} aria-pressed={view === k} className={clsx('flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium', view === k ? 'bg-ink text-white' : 'text-slate')}><I className="h-4 w-4" />{t}</button>)}</div>
      </Title>
      <div className="card p-3 mb-4 flex flex-wrap items-center gap-2.5">
        <label className="relative flex-1 min-w-[200px]"><span className="sr-only">Search leads</span><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate" /><input className="field pl-9" placeholder="Search name, reference, email or city" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">{FILTERS.map((x) => <button key={x} onClick={() => setF(x)} aria-pressed={f === x} className={clsx('chip shrink-0', f === x ? 'bg-ink text-white' : 'hover:bg-line')}>{x}<span className="num opacity-70">{s.leads.filter((l) => pass(l, x)).length}</span></button>)}</div>
        {all && <Select menuWidth={250} value={adv} onChange={setAdv} ariaLabel="Advisor" options={[{ value: '', label: 'All advisors', icon: <Users className="h-4 w-4 text-slate" /> }, ...ADVISORS.map((a) => ({ value: a.id, label: a.name, hint: a.role, icon: <Avatar a={a} size={24} /> }))]} />}
      </div>
      <p className="mb-3 text-sm text-slate"><span className="num font-semibold text-ink">{leads.length}</span> leads · pipeline value <span className="num font-semibold text-ink">{usd(total, true)}</span> <span className="text-xs">(estimated fee and commission, sample figures)</span></p>
      {view === 'board' ? (
        <div className="grid grid-flow-col auto-cols-[minmax(250px,1fr)] gap-3 overflow-x-auto pb-3">
          {STAGES.map((st) => { const col = leads.filter((l) => l.stage === st); return (
            <section key={st} aria-label={st} onDragOver={(e) => { e.preventDefault(); setOver(st) }} onDragLeave={() => setOver(null)} onDrop={() => { if (drag) { s.setStage(drag, st); s.toast(`Moved to ${st}`) } setDrag(null); setOver(null) }} className={clsx('rounded-2xl bg-mist/70 p-2.5 min-h-[300px] transition-colors', over === st && 'bg-gold-light/70 ring-2 ring-gold')}>
              <header className="flex items-center justify-between px-1.5 pb-2"><h2 className="font-sans text-sm font-semibold">{st}</h2><span className="num text-xs text-slate">{col.length} · {usd(col.reduce((a, l) => a + l.value, 0), true)}</span></header>
              <ul className="space-y-2 max-h-[62vh] overflow-y-auto pr-0.5">
                {col.slice(0, 40).map((l) => (
                  <li key={l.id} draggable onDragStart={() => setDrag(l.id)} onDragEnd={() => setDrag(null)}>
                    <button onClick={() => open(l.id)} className={clsx('w-full rounded-xl border bg-white p-3 text-left hover:border-ink/40 cursor-grab active:cursor-grabbing', drag === l.id ? 'opacity-50' : 'border-line', ago(l.createdAt, now).includes('min') && 'ring-1 ring-gold')}>
                      <div className="flex items-start justify-between gap-2"><p className="font-semibold leading-tight truncate">{l.name}</p><Score s={l.score} /></div>
                      <p className="mt-0.5 text-xs text-slate truncate">{[l.category, l.subtype, l.location].filter(Boolean).join(' · ')}</p>
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs"><span className="flex items-center gap-1.5 text-slate"><Avatar a={advisorById(l.assignedTo)} size={18} />{ago(l.createdAt, now)}</span><span className="flex items-center gap-1">{l.handoff && <Badge tone="amber">Handoff</Badge>}{l.optedOut && <Badge tone="red">Opted out</Badge>}</span></div>
                    </button>
                  </li>
                ))}
                {col.length > 40 && <li className="text-center text-xs text-slate py-2">+{col.length - 40} more. Use search or the table.</li>}
                {!col.length && <li className="text-center text-xs text-slate py-8">No leads here</li>}
              </ul>
            </section>) })}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead className="bg-mist/60 text-left text-xs uppercase tracking-wide text-slate"><tr>{['Lead', 'Need', 'Score', 'Stage', 'Advisor', 'Source', 'Value', 'Received'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-mist/40 cursor-pointer" onClick={() => open(l.id)}>
                  <td className="px-4 py-2.5"><button className="text-left" onClick={(e) => { e.stopPropagation(); open(l.id) }}><span className="block font-semibold">{l.name}</span><span className="text-xs text-slate">{l.ref}</span></button></td>
                  <td className="px-4 py-2.5">{l.category}<span className="block text-xs text-slate">{l.subtype}</span></td>
                  <td className="px-4 py-2.5"><Score s={l.score} points={l.points} /></td>
                  <td className="px-4 py-2.5"><StageBadge s={l.stage} /></td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{advisorById(l.assignedTo).name}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap">{l.source}</td>
                  <td className="px-4 py-2.5 num">{usd(l.value)}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate">{ago(l.createdAt, now)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!leads.length && <Empty title="No leads match" text="Clear the search or pick another filter." />}
        </div>
      )}
      <LeadDrawer id={openId} onClose={() => open(null)} />
    </div>
  )
}

const DOC_TONE = { Missing: 'red', Uploaded: 'amber', Verified: 'green' }
const STEP_TONE = { Sent: 'green', Queued: 'blue', Paused: 'amber', Stopped: 'red', Cancelled: 'grey', Skipped: 'grey' }

function LeadDrawer({ id, onClose }) {
  const s = useScopedFF()
  const l = s.leads.find((x) => x.id === id)
  const [noteText, setNote] = useState('')
  const [re, setRe] = useState(false)
  const [tab, setTab] = useState('overview')
  useEffect(() => { setTab('overview') }, [id])
  if (!l) return null
  const adv = advisorById(l.assignedTo)
  const b = s.bookings.find((x) => x.id === l.bookingId)
  const msgs = s.messages.filter((m) => m.leadId === l.id)
  return (
    <Drawer open onClose={onClose} title={l.name} sub={`${l.ref} · ${l.category}${l.subtype ? `, ${l.subtype}` : ''} · ${l.source}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Score s={l.score} points={l.points} />
        <Select size="xs" menuWidth={190} value={l.stage} onChange={(v) => { s.setStage(l.id, v); s.toast(`Stage set to ${v}`) }} ariaLabel="Stage" options={STAGES.map((x) => ({ value: x, label: x }))} />
        {l.handoff && <Badge tone="amber">Human handoff</Badge>}{l.optedOut && <Badge tone="red">Opted out</Badge>}{l.demo !== false && <Badge>Sample data</Badge>}
      </div>
      <div className="mt-4 flex gap-1 border-b border-line overflow-x-auto no-scrollbar" role="tablist">
        {[['overview', 'Overview'], ['docs', `Documents ${l.docs.filter((d) => d.status === 'Missing').length ? `(${l.docs.filter((d) => d.status === 'Missing').length})` : ''}`], ['followup', 'Follow-up'], ['activity', 'Activity']].map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={clsx('shrink-0 px-3 h-10 text-sm font-medium border-b-2 -mb-px', tab === k ? 'border-gold text-ink' : 'border-transparent text-slate hover:text-ink')}>{t}</button>)}
      </div>
      <div className="pt-4 space-y-5">
        {tab === 'overview' && <>
          <div className="rounded-xl bg-mist/70 p-3.5"><p className="flex items-center gap-1.5 text-xs font-semibold text-slate mb-1"><AiTag />Why {l.score}</p><p className="text-sm">{l.reason}</p></div>
          <dl className="grid sm:grid-cols-2 gap-x-5 gap-y-2.5 text-sm">
            <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-slate" />{l.email || <span className="text-slate">No email</span>}</div>
            <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate" />{l.phone || <span className="text-slate">No phone</span>}</div>
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate" />{l.location || '—'}</div>
            <div className="flex items-center gap-2"><Avatar a={adv} size={20} />{adv.name}</div>
            <div><dt className="text-xs text-slate">Timeline</dt><dd className="font-medium">{l.timeline || '—'}</dd></div>
            <div><dt className="text-xs text-slate">Estimated value</dt><dd className="font-medium num">{usd(l.value)}</dd></div>
            <div><dt className="text-xs text-slate">Speed to lead</dt><dd className="font-medium">{secs(l.speedToLead)} · {l.handledBy === 'AI' ? 'AI' : 'Human'}</dd></div>
            <div><dt className="text-xs text-slate">Received</dt><dd className="font-medium">{fmtDateTime(l.createdAt)}</dd></div>
          </dl>
          <div><h3 className="font-sans text-sm font-semibold mb-1.5 flex items-center gap-1.5"><MessageSquare className="h-4 w-4" />Conversation summary</h3><p className="text-sm text-ink/90">{l.summary}</p>
            {l.transcript?.length > 0 && <details className="mt-2 rounded-xl border border-line"><summary className="cursor-pointer px-3 py-2 text-sm font-medium">Full transcript ({l.transcript.length} messages)</summary><ol className="px-3 pb-3 space-y-1.5 max-h-64 overflow-y-auto">{l.transcript.map((m, i) => <li key={i} className={clsx('text-sm rounded-lg px-2.5 py-1.5', m.from === 'user' ? 'bg-ink text-white ml-8' : 'bg-mist mr-8')}>{m.text}</li>)}</ol></details>}
          </div>
          <div className="rounded-xl border border-line p-3.5">
            <h3 className="font-sans text-sm font-semibold mb-2 flex items-center gap-1.5"><CalendarClock className="h-4 w-4" />Appointment</h3>
            {b && b.status === 'Booked' ? <><p className="text-sm"><span className="font-medium">{fmtDateTime(b.start)}</span> with {advisorById(b.advisorId).name} · {b.format}</p><div className="mt-2 flex gap-2"><button className="btn btn-outline btn-sm" onClick={() => setRe(true)}>Reschedule</button><button className="btn btn-ghost btn-sm text-bad" onClick={() => { s.cancelBooking(b.id); s.toast('Booking cancelled') }}>Cancel</button></div><Reschedule open={re} booking={b} onClose={() => setRe(false)} /></>
              : <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate">{b?.status === 'Completed' ? `Met on ${fmtDateTime(b.start)}` : 'Not booked yet'}</p><Link to={`/booking?lead=${l.id}`} className="btn btn-gold btn-sm">Book a call</Link></div>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={clsx('btn btn-sm', l.handoff ? 'btn-outline' : 'btn-primary')} onClick={() => s.setHandoff(l.id, !l.handoff)}><UserRound className="h-4 w-4" />{l.handoff ? 'Clear handoff flag' : 'Flag for human handoff'}</button>
          </div>
        </>}
        {tab === 'docs' && <>
          <p className="text-sm text-slate">Checklist for a {l.category.toLowerCase()} review. Sample statuses only: nothing is uploaded in this demo.</p>
          <ul className="divide-y divide-line rounded-xl border border-line">{l.docs.map((d) => (
            <li key={d.name} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"><span className="flex items-center gap-2 text-sm"><FileCheck2 className="h-4 w-4 text-slate" />{d.name}</span>
              <span className="flex items-center gap-2"><Badge tone={DOC_TONE[d.status]}>{d.status}</Badge><Select size="xs" menuWidth={160} value={d.status} onChange={(v) => s.setDoc(l.id, d.name, v)} ariaLabel={`Status of ${d.name}`} options={['Missing', 'Uploaded', 'Verified'].map((x) => ({ value: x, label: x, dot: DOTS[x] }))} /></span></li>))}</ul>
          <button className="btn btn-gold btn-sm" disabled={!l.docs.some((d) => d.status === 'Missing')} onClick={() => { const r = s.sendDocReminder(l.id); r?.error ? s.toast(r.error, 'warn') : s.toast('Missing-document reminder sent') }}><BellRing className="h-4 w-4" />Send missing-document reminder</button>
        </>}
        {tab === 'followup' && <>
          <div className="rounded-xl border border-line p-3.5 space-y-2.5">
            <h3 className="font-sans text-sm font-semibold">Consent and opt-out</h3>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Email follow-up allowed</span><input type="checkbox" className="h-4 w-4 accent-ink" checked={!!l.consent.email} disabled={!l.email || l.optedOut} onChange={(e) => s.setConsent(l.id, 'email', e.target.checked)} /></label>
            <label className="flex items-center justify-between gap-3 text-sm"><span>SMS follow-up allowed</span><input type="checkbox" className="h-4 w-4 accent-ink" checked={!!l.consent.sms} disabled={!l.phone || l.optedOut} onChange={(e) => s.setConsent(l.id, 'sms', e.target.checked)} /></label>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5"><span className="text-sm"><span className="font-medium">Opted out</span><span className="block text-xs text-slate">Same as the lead replying STOP. Halts every remaining message.</span></span>
              <button role="switch" aria-checked={l.optedOut} aria-label="Opt-out" onClick={() => { s.setOptOut(l.id, !l.optedOut); s.toast(l.optedOut ? 'Opted back in' : 'Opted out. Remaining messages stopped.', l.optedOut ? 'ok' : 'warn') }} className={clsx('relative h-6 w-11 rounded-full transition-colors', l.optedOut ? 'bg-bad' : 'bg-line')}><span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', l.optedOut ? 'left-[22px]' : 'left-0.5')} /></button></div>
          </div>
          {(l.seqs || []).slice().reverse().map((q) => (
            <div key={q.id} className="rounded-xl border border-line p-3.5">
              <div className="flex items-center justify-between gap-2"><h3 className="font-sans text-sm font-semibold">{s.templates[q.key].name}</h3><Badge tone={{ Running: 'blue', Completed: 'green', Stopped: 'red', Paused: 'amber' }[q.status]}>{q.status}</Badge></div>
              {q.reason && <p className="text-xs text-slate mt-0.5">{q.reason}</p>}
              <ol className="mt-2.5 space-y-2">{q.steps.map((st) => <li key={st.key} className="flex items-start justify-between gap-2 text-sm"><span><span className="font-medium">{st.label}</span> <span className="text-slate">· {st.channel}</span><span className="block text-xs text-slate">{st.at ? fmtDateTime(st.at) : `Due ${fmtDateTime(st.dueAt)}`}{st.note ? ` · ${st.note}` : ''}</span></span><Badge tone={STEP_TONE[st.status]}>{st.status}</Badge></li>)}</ol>
            </div>
          ))}
          <div><h3 className="font-sans text-sm font-semibold mb-2">Messages ({msgs.length})</h3><ul className="space-y-2">{msgs.slice(0, 8).map((m) => <li key={m.id} className="rounded-lg bg-mist/60 px-3 py-2 text-sm"><div className="flex justify-between gap-2 text-xs text-slate"><span>{m.inbound ? 'Inbound' : m.channel} · {m.step}</span><span>{fmtDateTime(m.at)}</span></div><p className="mt-0.5 line-clamp-2">{m.subject ? <b>{m.subject}. </b> : null}{m.body}</p><p className={clsx('mt-0.5 text-xs font-medium', m.status === 'Sent' ? 'text-ok' : 'text-warn')}>{m.status}</p></li>)}</ul>{!msgs.length && <p className="text-sm text-slate">No messages yet.</p>}</div>
        </>}
        {tab === 'activity' && <>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!noteText.trim()) return; s.addNote(l.id, noteText.trim()); setNote('') }}><label className="sr-only" htmlFor="note">Add a note</label><input id="note" className="field" placeholder="Add a note for the team" value={noteText} onChange={(e) => setNote(e.target.value)} /><button className="btn btn-primary px-3" aria-label="Add note"><Send className="h-4 w-4" /></button></form>
          <ol className="relative border-l border-line ml-2 space-y-3.5">{[...l.activity].sort((a, b) => b.at.localeCompare(a.at)).map((a, i) => <li key={i} className="ml-4"><span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-gold" /><p className="text-sm">{a.text.startsWith('Note:') ? <span className="inline-flex items-start gap-1.5"><StickyNote className="h-4 w-4 mt-0.5 text-gold-dark" />{a.text.slice(6)}</span> : a.text}</p><p className="text-xs text-slate">{fmtDateTime(a.at)} · {a.by}</p></li>)}</ol>
        </>}
      </div>
    </Drawer>
  )
}
