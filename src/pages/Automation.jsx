import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MessageSquareText, Pause, Play, FastForward, RotateCcw, Eye, Pencil, Send, Workflow, CheckCircle2, Clock3, Ban, ShieldCheck } from 'lucide-react'
import clsx from 'clsx'
import { useFF, fill } from '../store'
import { Title, Section, Badge, Modal, Field, Empty, Stat } from '../components/ui'
import { fmtDateTime, ago } from '../lib/format'
import { useScopedFF } from '../scope'
import { useViewer } from '../auth'

const STATUS_TONE = (st) => st === 'Sent' ? 'green' : st.startsWith('Skipped') ? 'grey' : st.startsWith('Opt-out') ? 'red' : st.startsWith('Test') ? 'blue' : 'amber'
const delayText = (h) => h === 0 ? 'Immediately' : h < 0 ? `${-h} h before the appointment` : h % 24 === 0 ? `After ${h / 24} day${h > 24 ? 's' : ''}` : `After ${h} h`
const SAMPLE = { name: 'Alex Sample', category: 'Mortgage', subtype: 'First-time buyer', assignedTo: 'a-dana' }

export default function Automation() {
  const s = useScopedFF()
  const { all } = useViewer()
  const [edit, setEdit] = useState(null)
  const [preview, setPreview] = useState(null)
  const [tab, setTab] = useState('log')
  const [chan, setChan] = useState('All')
  const now = s.now()
  const queued = useMemo(() => s.leads.flatMap((l) => (l.seqs || []).flatMap((q) => q.steps.filter((st) => st.status === 'Queued' || st.status === 'Paused').map((st) => ({ ...st, lead: l, seq: q })))).sort((a, b) => a.dueAt.localeCompare(b.dueAt)), [s.leads])
  const log = s.messages.filter((m) => chan === 'All' || (chan === 'Opt-outs' ? m.inbound : m.channel === chan && !m.inbound))
  const day = s.messages.filter((m) => new Date(m.at).getTime() > now - 7 * 864e5)
  return (
    <div className="animate-rise">
      <Title kicker="Module 4C.6 · Email and SMS follow-up" title="Automation flows" text="Coded follow-up sequences. Every message checks consent per channel and stops the moment a lead books, cancels or opts out. Messages are simulated in this demo: nothing leaves the browser.">
        <div className="flex flex-wrap gap-2">
          {all && <button className="btn btn-outline btn-sm" onClick={() => s.advanceClock(24)}><FastForward className="h-4 w-4" />+1 day</button>}
          {all && <button className="btn btn-outline btn-sm" onClick={() => s.advanceClock(72)}><FastForward className="h-4 w-4" />+3 days</button>}
          {all && s.clockOffset > 0 && <button className="btn btn-ghost btn-sm" onClick={() => { s.resetClock(); s.toast('Demo clock back to real time') }}><RotateCcw className="h-4 w-4" />Real time</button>}
        </div>
      </Title>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Stat label="Sent, last 7 days" value={day.filter((m) => m.status === 'Sent').length} icon={CheckCircle2} />
        <Stat label="Queued now" value={queued.filter((q) => q.status === 'Queued').length} icon={Clock3} />
        <Stat label="Skipped, no consent" value={day.filter((m) => m.status.startsWith('Skipped')).length} icon={ShieldCheck} />
        <Stat label="Opt-outs, all time" value={s.leads.filter((l) => l.optedOut).length} icon={Ban} />
      </div>
      <div className="grid xl:grid-cols-3 gap-4 mb-6">
        {Object.entries(s.templates).map(([key, t]) => (
          <section key={key} className="card p-5 flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="font-sans font-semibold">{t.name}</h2><p className="text-sm text-slate mt-0.5">{t.description}</p></div>
              <button role="switch" disabled={!all} title={all ? undefined : 'Only the firm administrator can pause or resume a flow'} aria-checked={s.enabled[key]} aria-label={`${t.name} ${s.enabled[key] ? 'enabled' : 'paused'}`} onClick={() => { s.setEnabled(key, !s.enabled[key]); s.toast(`${t.name} ${s.enabled[key] ? 'paused. Due messages wait until you resume.' : 'resumed'}`, s.enabled[key] ? 'warn' : 'ok') }} className={clsx('relative h-6 w-11 shrink-0 rounded-full transition-colors', s.enabled[key] ? 'bg-ok' : 'bg-line')}><span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', s.enabled[key] ? 'left-[22px]' : 'left-0.5')} /></button>
            </div>
            <p className={clsx('mt-2 inline-flex items-center gap-1.5 text-xs font-semibold', s.enabled[key] ? 'text-ok' : 'text-warn')}>{s.enabled[key] ? <><Play className="h-3.5 w-3.5" />Enabled</> : <><Pause className="h-3.5 w-3.5" />Paused</>}</p>
            <ol className="mt-4 space-y-3 flex-1">
              {t.steps.map((st, i) => (
                <li key={st.key} className="relative pl-8">
                  <span className="absolute left-0 top-0 grid h-6 w-6 place-items-center rounded-full bg-ink text-[11px] font-bold text-white">{i + 1}</span>
                  {i < t.steps.length - 1 && <span className="absolute left-[11px] top-7 bottom-[-12px] w-px bg-line" />}
                  <p className="text-sm font-semibold leading-tight">{st.label}</p>
                  <p className="text-xs text-slate">{delayText(st.delayHours)} · {st.channel}</p>
                  <div className="mt-1 flex gap-3 text-xs"><button className="inline-flex items-center gap-1 font-medium underline underline-offset-2" onClick={() => setPreview({ key, st })}><Eye className="h-3.5 w-3.5" />Preview</button>{all && <button className="inline-flex items-center gap-1 font-medium underline underline-offset-2" onClick={() => setEdit({ key, st: { ...st } })}><Pencil className="h-3.5 w-3.5" />Edit</button>}</div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <div className="flex gap-1 border-b border-line mb-4 overflow-x-auto no-scrollbar" role="tablist">{[['log', 'Message log'], ['queue', `Queued (${queued.length})`], ['runs', 'Workflow runs']].map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={clsx('shrink-0 px-4 h-10 text-sm font-medium border-b-2 -mb-px', tab === k ? 'border-gold text-ink' : 'border-transparent text-slate hover:text-ink')}>{t}</button>)}</div>
      {tab === 'log' && <Section title="Message log" action={<div className="flex gap-1.5 overflow-x-auto no-scrollbar">{['All', 'Email', 'SMS', 'Opt-outs'].map((c) => <button key={c} onClick={() => setChan(c)} aria-pressed={chan === c} className={clsx('chip shrink-0', chan === c ? 'bg-ink text-white' : 'hover:bg-line')}>{c}</button>)}</div>} pad={false}>
        <ul className="divide-y divide-line">{log.slice(0, 60).map((m) => { const l = s.leads.find((x) => x.id === m.leadId); return (
          <li key={m.id} className="flex items-start gap-3 px-5 py-3">
            <span className={clsx('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg', m.inbound ? 'bg-bad/10 text-bad' : m.channel === 'Email' ? 'bg-info/10 text-info' : 'bg-ok/10 text-ok')}>{m.inbound ? <Ban className="h-4 w-4" /> : m.channel === 'Email' ? <Mail className="h-4 w-4" /> : <MessageSquareText className="h-4 w-4" />}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="text-sm font-semibold">{m.step}</p><span className="text-xs text-slate">{m.inbound ? 'from' : 'to'} {l ? <Link className="underline underline-offset-2" to={`/crm?lead=${l.id}`}>{l.name}</Link> : m.to}</span></div>
              <p className="text-sm text-ink/80 line-clamp-2">{m.subject && <b>{m.subject}. </b>}{m.body}</p>
            </div>
            <div className="text-right shrink-0"><Badge tone={STATUS_TONE(m.status)}>{m.status.length > 22 ? m.status.split(':')[0] : m.status}</Badge><p className="mt-1 text-xs text-slate whitespace-nowrap">{ago(m.at, now)}</p></div>
          </li>) })}</ul>
        {!log.length && <Empty title="No messages" />}
      </Section>}
      {tab === 'queue' && <Section title="Queued and paused messages" pad={false}>
        <ul className="divide-y divide-line">{queued.slice(0, 50).map((q, i) => <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"><div className="min-w-0"><p className="text-sm font-semibold">{q.label} · <Link className="underline underline-offset-2 font-normal" to={`/crm?lead=${q.lead.id}`}>{q.lead.name}</Link></p><p className="text-xs text-slate">{s.templates[q.seq.key].name} · {q.channel} · due {fmtDateTime(q.dueAt)}</p></div><Badge tone={q.status === 'Paused' ? 'amber' : 'blue'}>{q.status}</Badge></li>)}</ul>
        {!queued.length && <Empty title="Nothing queued" text="New leads start the sequence automatically." />}
        <p className="px-5 py-3 text-xs text-slate border-t border-line">Use +1 day or +3 days to move the demo clock and watch due messages go out, pause, or stop.</p>
      </Section>}
      {tab === 'runs' && <Section title="End-to-end workflow runs" pad={false}>
        <ul className="divide-y divide-line">{s.runs.map((r) => { const l = s.leads.find((x) => x.id === r.leadId); return (
          <li key={r.id} className="px-5 py-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold flex items-center gap-2"><Workflow className="h-4 w-4 text-gold-dark" />{l?.name} · {r.source}</p><span className="text-xs text-slate">{fmtDateTime(r.at)} · {r.steps.length} steps · {(r.ms / 1000).toFixed(1)} s</span></div>
            <ol className="mt-2 flex flex-wrap gap-1.5">{r.steps.map((st, i) => <li key={i} className="chip text-xs" title={st.detail}><CheckCircle2 className="h-3.5 w-3.5 text-ok" />{st.label}</li>)}</ol></li>) })}</ul>
        {!s.runs.length && <Empty title="No runs yet" text="Submit the chat, a mortgage prescreen or an insurance quote to see the full loop logged here." action={<Link to="/" className="btn btn-gold btn-sm">Open the AI chat</Link>} />}
      </Section>}
      <Preview p={preview} onClose={() => setPreview(null)} />
      <Editor e={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function Preview({ p, onClose }) {
  const s = useScopedFF()
  const [to, setTo] = useState('test.inbox@example.com')
  if (!p) return null
  const st = s.templates[p.key].steps.find((x) => x.key === p.st.key)
  const ex = { slot: 'Thu, Dec 18, 10:00 AM', missing: 'Photo ID, Recent pay stubs' }
  return (
    <Modal open onClose={onClose} title={`Preview: ${st.label}`}>
      <p className="text-xs text-slate mb-3">Shown with sample merge values for "Alex Sample".</p>
      {st.channel.includes('Email') && <div className="rounded-xl border border-line bg-white"><div className="border-b border-line px-4 py-2.5 text-sm"><p><span className="text-slate">Subject:</span> <b>{fill(st.subject, SAMPLE, ex)}</b></p></div><p className="px-4 py-3 text-sm whitespace-pre-line">{fill(st.body, SAMPLE, ex)}</p></div>}
      {st.channel.includes('SMS') && <div className="mt-3 rounded-2xl bg-mist p-4"><p className="text-xs text-slate mb-1.5">SMS</p><p className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-sm">{fill(st.body, SAMPLE, ex)}</p></div>}
      <form className="mt-4 flex gap-2 items-end" onSubmit={(e) => { e.preventDefault(); s.sendTest(p.key, st.key, to); s.toast(`Test sent to ${to} (simulated, see the message log)`); onClose() }}>
        <div className="flex-1"><Field label="Send a test to" id="t-to"><input id="t-to" className="field" value={to} onChange={(e) => setTo(e.target.value)} /></Field></div>
        <button className="btn btn-primary"><Send className="h-4 w-4" />Send test</button>
      </form>
    </Modal>
  )
}

function Editor({ e, onClose }) {
  const s = useScopedFF()
  const [v, setV] = useState(null)
  if (!e) return null
  const cur = v || e.st
  const hasEmail = cur.channel.includes('Email')
  const optOk = /STOP|unsubscribe_link/i.test(cur.body)
  return (
    <Modal open onClose={() => { setV(null); onClose() }} title={`Edit: ${e.st.label}`} wide>
      <div className="space-y-4">
        {hasEmail && <Field label="Email subject" id="e-sub"><input id="e-sub" className="field" value={cur.subject} onChange={(x) => setV({ ...cur, subject: x.target.value })} /></Field>}
        <Field label="Message" id="e-body" hint="Merge tags: {{first_name}} {{firm}} {{topic}} {{advisor}} {{booking_link}} {{unsubscribe_link}} {{slot}} {{missing_docs}}"><textarea id="e-body" rows={6} className="field h-auto py-2.5" value={cur.body} onChange={(x) => setV({ ...cur, body: x.target.value })} /></Field>
        {!optOk && <p className="text-sm text-bad" role="alert">Every message must include an opt-out: "Reply STOP" for SMS or {'{{unsubscribe_link}}'} for email.</p>}
        <div className="rounded-xl bg-mist/70 p-3 text-sm whitespace-pre-line"><p className="text-xs text-slate mb-1">Live preview</p>{hasEmail && <b className="block mb-1">{fill(cur.subject, SAMPLE)}</b>}{fill(cur.body, SAMPLE, { slot: 'Thu, Dec 18, 10:00 AM', missing: 'Photo ID' })}</div>
        <div className="flex flex-wrap justify-between gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => { s.resetTemplates(); s.toast('All templates restored'); setV(null); onClose() }}>Restore default templates</button>
          <div className="flex gap-2"><button className="btn btn-outline" onClick={() => { setV(null); onClose() }}>Cancel</button><button className="btn btn-primary" disabled={!optOk} onClick={() => { s.setTemplate(e.key, e.st.key, { subject: cur.subject, body: cur.body }); s.toast('Template saved. New messages use it.'); setV(null); onClose() }}>Save template</button></div>
        </div>
      </div>
    </Modal>
  )
}
