import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Send, RotateCcw, UserRound, CheckCircle2, Circle, ArrowRight, CalendarClock, KanbanSquare, Loader2, Home, ShieldCheck, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import { useFF, advisorById } from '../store'
import { FIRM, FAQS } from '../data/seed'
import { initialChat, greeting, respond, slotsToLead } from '../lib/bot'
import { scoreLead } from '../lib/scoring'
import { Score, AiTag, ConsentBoxes, Avatar, Badge } from '../components/ui'
import { fmtTime } from '../lib/format'

const fresh = () => ({ conv: initialChat(), msgs: greeting(FIRM.short).map((m, i) => ({ ...m, id: `g${i}`, at: new Date().toISOString() })), leadId: null, runId: null })

export default function Chat() {
  const s = useFF()
  const nav = useNavigate()
  const chat = s.chat || fresh()
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [consent, setConsent] = useState({ email: true, sms: false })
  const list = useRef(null)
  const save = (c) => s.setChat(c)
  useEffect(() => { if (!s.chat) save(fresh()) }, []) // eslint-disable-line
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }) }, [chat.msgs.length, typing])

  const send = (input, shown) => {
    if (typing || chat.conv.done) return
    const userMsg = shown ?? (typeof input === 'string' ? input : null)
    const base = { ...chat, msgs: userMsg ? [...chat.msgs, { id: `u${Date.now()}`, from: 'user', text: userMsg, at: new Date().toISOString() }] : chat.msgs }
    save(base)
    setText('')
    const r = respond(chat.conv, input)
    setTyping(true)
    let i = 0
    const out = [...base.msgs]
    const next = () => {
      if (i < r.replies.length) {
        out.push({ ...r.replies[i], from: 'bot', id: `b${Date.now()}${i}`, at: new Date().toISOString() })
        i++
        save({ ...base, conv: r.state, msgs: [...out] })
        setTimeout(next, 450 + Math.min(900, (r.replies[i]?.text?.length || 0) * 8))
        return
      }
      if (r.finished) {
        const lead = slotsToLead(r.state)
        const res = s.processEnquiry(lead)
        const created = useFF.getState().leads.find((l) => l.id === res.id)
        const adv = advisorById(created.assignedTo)
        const summary = { from: 'bot', kind: 'summary', id: `s${Date.now()}`, leadId: res.id, at: new Date().toISOString() }
        const follow = created.handoff
          ? { from: 'bot', id: `f${Date.now()}`, text: `Thank you, ${created.name.split(' ')[0]}. ${adv.name} will contact you personally${created.timeline === 'As soon as possible' ? ' as soon as possible' : ''}. You can also pick a time yourself.`, quick: ['Book a call'], at: new Date().toISOString() }
          : created.score === 'Cold'
            ? { from: 'bot', id: `f${Date.now()}`, text: `Thanks, ${created.name.split(' ')[0]}! I've passed your details to our team. ${created.consent.email || created.consent.sms ? "We'll send you a short follow-up, and" : ''} you can book a call whenever you're ready.`, quick: ['Book a call'], at: new Date().toISOString() }
            : { from: 'bot', id: `f${Date.now()}`, text: `Thanks, ${created.name.split(' ')[0]}! Based on what you shared, a free 20-minute call with ${adv.name} is the best next step. Would you like to pick a time?`, quick: ['Book a call', 'Not now'], at: new Date().toISOString() }
        save({ ...base, conv: r.state, msgs: [...out, summary, follow], leadId: res.id, runId: res.run.id })
      }
      setTyping(false)
    }
    setTimeout(next, 650)
  }
  const onQuick = (q) => {
    if (q === 'Book a call' && chat.leadId) return nav(`/booking?lead=${chat.leadId}`)
    if (q === 'Not now' && chat.leadId) { save({ ...chat, msgs: [...chat.msgs, { id: `u${Date.now()}`, from: 'user', text: 'Not now' }, { id: `b${Date.now()}`, from: 'bot', text: "No problem. I'll send you the booking link so you can choose a time later. Have a great day!" }] }); return }
    send(q)
  }
  const last = [...chat.msgs].reverse().find((m) => m.from === 'bot')
  const lead = s.leads.find((l) => l.id === chat.leadId)
  const run = s.runs.find((r) => r.id === chat.runId)
  const live = useMemo(() => { const p = slotsToLead(chat.conv); const sl = chat.conv.slots; p.category = sl.category || null; const any = ['category', 'subtype', 'budget', 'location', 'timeline', 'name', 'email', 'phone'].some((k) => sl[k]); return { p, any, ...scoreLead({ ...p, name: sl.name ? p.name : '' }) } }, [chat.conv])
  const disabled = typing || chat.conv.done

  return (
    <div className="animate-rise">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-dark mb-1.5">Module 4C.1 · AI lead qualification chatbot</p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Talk to the {FIRM.short} assistant</h1>
          <p className="mt-1.5 text-slate text-[15px] max-w-3xl">This is the chat widget a visitor sees on the brokerage website. Chat in your own words or tap the quick replies. The panel on the right shows what the AI understood and the live score.</p>
        </div>
        <div className="flex gap-2"><Link to="/mortgage" className="btn btn-outline btn-sm"><Home className="h-4 w-4" />Mortgage prescreen</Link><Link to="/insurance" className="btn btn-outline btn-sm"><ShieldCheck className="h-4 w-4" />Insurance quote</Link></div>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        <section className="card overflow-hidden flex flex-col h-[min(74vh,720px)] min-h-[520px]" aria-label="Chat">
          <header className="flex items-center gap-3 border-b border-line bg-ink px-4 py-3 text-white">
            <span className="relative grid h-10 w-10 place-items-center rounded-full bg-gold text-ink"><Sparkles className="h-5 w-5" /><span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-ok ring-2 ring-ink" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold leading-tight">{FIRM.short} assistant</p><p className="text-xs text-white/65">AI assistant · replies instantly · a licensed advisor follows up</p></div>
            <button className="btn btn-sm bg-white/10 text-white hover:bg-white/20" onClick={() => send({ type: 'handoff' }, 'Talk to an advisor')} disabled={disabled}><UserRound className="h-4 w-4" /><span className="hidden sm:inline">Talk to an advisor</span></button>
            <button className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10" onClick={() => { save(fresh()); setConsent({ email: true, sms: false }) }} aria-label="Restart conversation" title="Restart conversation"><RotateCcw className="h-4 w-4" /></button>
          </header>
          <ol ref={list} className="flex-1 overflow-y-auto bg-page px-4 py-5 space-y-3" aria-live="polite">
            {chat.msgs.map((m) => (
              <li key={m.id} className={clsx('flex', m.from === 'user' ? 'justify-end' : 'justify-start')}>
                {m.kind === 'summary' ? <SummaryBubble leadId={m.leadId} /> : (
                  <div className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-snug animate-rise', m.from === 'user' ? 'bg-ink text-white rounded-br-md' : m.kind === 'guard' ? 'bg-gold/15 border border-gold/40 rounded-bl-md' : 'bg-white border border-line rounded-bl-md')}>
                    {m.kind === 'faq' && <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gold-dark">From our approved answers</p>}
                    {m.kind === 'guard' && <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gold-dark">Guardrail</p>}
                    <p className="whitespace-pre-line">{m.text}</p>
                    {m.kind === 'consent' && m === last && !chat.conv.done && (
                      <div className="mt-2.5 space-y-2">
                        <ConsentBoxes compact email={consent.email} sms={consent.sms} hasEmail={!!chat.conv.slots.email} hasPhone={!!chat.conv.slots.phone} onChange={setConsent} />
                        <button className="btn btn-sm btn-primary w-full" disabled={disabled} onClick={() => send({ type: 'consent', email: consent.email && !!chat.conv.slots.email, sms: consent.sms && !!chat.conv.slots.phone }, [consent.email && chat.conv.slots.email && 'Email is fine', consent.sms && chat.conv.slots.phone && 'texts are fine'].filter(Boolean).join(', ') || 'No follow-up messages, thanks')}>Continue</button>
                      </div>
                    )}
                    {m.at && <p className={clsx('mt-1 text-[10px]', m.from === 'user' ? 'text-white/55' : 'text-slate')}>{fmtTime(m.at)}</p>}
                  </div>
                )}
              </li>
            ))}
            {typing && <li className="flex"><div className="rounded-2xl rounded-bl-md bg-white border border-line px-4 py-3" aria-label="Assistant is typing"><span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-slate/60 animate-bounce" style={{ animationDelay: `${i * 140}ms` }} />)}</span></div></li>}
          </ol>
          <div className="border-t border-line bg-white p-3">
            {last?.quick && !typing && (!chat.conv.done || chat.leadId) && <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5">{last.quick.map((q) => <button key={q} className="chip h-8 shrink-0 border border-line bg-white hover:border-ink/40 text-[13px]" onClick={() => onQuick(q)}>{q}</button>)}</div>}
            {!chat.conv.done && !last?.quick && !typing && chat.conv.step !== 'consent' && <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5">{FAQS.slice(0, 3).map((f) => <button key={f.id} className="chip h-8 shrink-0 text-[13px] hover:bg-line" onClick={() => send(f.q)}>{f.q}</button>)}</div>}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(text.trim()) }}>
              <label htmlFor="chat-in" className="sr-only">Message</label>
              <input id="chat-in" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={chat.conv.done ? 'Conversation complete. Restart to try again.' : 'Type a message'} disabled={chat.conv.done} autoComplete="off" />
              <button className="btn btn-primary px-3.5" disabled={!text.trim() || disabled} aria-label="Send"><Send className="h-4 w-4" /></button>
            </form>
            <p className="mt-2 text-[11px] text-slate">Concept demo. The assistant never gives rates, premiums, approvals or financial advice.</p>
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-32">
          <section className="card p-5">
            <div className="flex items-center justify-between"><h2 className="font-sans font-semibold flex items-center gap-2">Live lead summary <AiTag /></h2>{lead ? <Score s={lead.score} points={lead.points} /> : live.any ? <Score s={live.score} points={live.points} /> : <span className="text-xs text-slate">Not scored yet</span>}</div>
            <dl className="mt-3 divide-y divide-line text-sm">
              {[['Need', live.p.category && `${live.p.category}${live.p.subtype ? `: ${live.p.subtype}` : ''}`], [live.p.category === 'Insurance' ? 'Cover' : 'Budget', live.p.budget], ['Location', live.p.location], ['Timeline', live.p.timeline], ['Name', chat.conv.slots.name], ['Email', live.p.email], ['Phone', live.p.phone], ['Consent', chat.conv.slots.consentAnswered ? [live.p.consent.email && 'Email', live.p.consent.sms && 'SMS'].filter(Boolean).join(' + ') || 'None given' : null], ['Handoff', chat.conv.handoff ? 'Asked for an advisor' : null]].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-3 py-2"><dt className="text-slate flex items-center gap-1.5">{v ? <CheckCircle2 className="h-3.5 w-3.5 text-ok" /> : <Circle className="h-3.5 w-3.5 text-line" />}{k}</dt><dd className={clsx('text-right font-medium', !v && 'text-slate/60 font-normal')}>{v || 'Waiting'}</dd></div>
              ))}
            </dl>
            <div className="mt-3 rounded-xl bg-mist/70 p-3">
              <div className="flex items-center justify-between text-xs text-slate"><span>Qualification score</span><span className="num font-semibold text-ink">{lead ? lead.points : live.any ? live.points : 0}/100</span></div>
              <div className="mt-1.5 h-2 rounded-full bg-white overflow-hidden"><div className={clsx('h-full rounded-full transition-all duration-500', (lead?.score || live.score) === 'Hot' ? 'bg-hot' : (lead?.score || live.score) === 'Warm' ? 'bg-warm' : 'bg-cold')} style={{ width: `${lead ? lead.points : live.any ? live.points : 0}%` }} /></div>
              <p className="mt-2 text-[13px] leading-snug">{lead ? lead.reason : 'Scored on timeline urgency and how complete the answers are. Hot from 80, Warm from 55.'}</p>
            </div>
          </section>
          {run ? <RunCard run={run} lead={lead} /> : (
            <section className="card p-5">
              <h2 className="font-sans font-semibold">What happens when the chat ends</h2>
              <ol className="mt-3 space-y-2 text-sm text-slate">{['AI qualifies and scores the lead', 'Lead saved to the CRM pipeline', 'Appointment offered, or follow-up sequence started', 'Team notified, run logged'].map((t, i) => <li key={t} className="flex gap-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mist text-[11px] font-bold text-ink">{i + 1}</span>{t}</li>)}</ol>
              <p className="mt-3 text-xs text-slate">Try: “I want to refinance my house in Raleigh worth 450k within a month”.</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}

function SummaryBubble({ leadId }) {
  const lead = useFF((s) => s.leads.find((l) => l.id === leadId))
  if (!lead) return null
  return (
    <div className="w-full max-w-[85%] rounded-2xl rounded-bl-md border border-gold/40 bg-white p-4 animate-rise">
      <div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold uppercase tracking-wide text-gold-dark">Your enquiry summary</p><Badge tone="gold">{lead.ref}</Badge></div>
      <p className="mt-1.5 text-[15px] leading-snug">{lead.summary}</p>
      <p className="mt-2 text-xs text-slate">This is an informational first step only. It is not an approval, a rate or a quote.</p>
    </div>
  )
}

export function RunCard({ run, lead, title = 'Automation run' }) {
  const [shown, setShown] = useState(0)
  useEffect(() => { setShown(0); let i = 0; const t = setInterval(() => { i++; setShown(i); if (i >= run.steps.length) clearInterval(t) }, 380); return () => clearInterval(t) }, [run.id, run.steps.length])
  const adv = lead && advisorById(lead.assignedTo)
  return (
    <section className="card p-5 border-gold/40" aria-live="polite">
      <div className="flex items-center justify-between gap-2"><h2 className="font-sans font-semibold">{title}</h2><span className="num text-xs text-slate">{shown >= run.steps.length ? `Completed in ${(run.ms / 1000).toFixed(1)} s` : 'Running…'}</span></div>
      <ol className="mt-3 space-y-3">
        {run.steps.map((st, i) => (
          <li key={i} className={clsx('flex gap-3 transition-opacity', i < shown ? 'opacity-100' : 'opacity-35')}>
            <span className={clsx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full', i < shown ? 'bg-ok text-white' : 'bg-mist')}>{i < shown ? <CheckCircle2 className="h-3.5 w-3.5" /> : i === shown ? <Loader2 className="h-3.5 w-3.5 animate-spin text-slate" /> : null}</span>
            <div className="min-w-0"><p className="text-sm font-semibold leading-tight">{st.label}</p><p className="text-[13px] text-slate leading-snug">{st.detail}</p></div>
          </li>
        ))}
      </ol>
      {lead && shown >= run.steps.length && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={`/booking?lead=${lead.id}`} className="btn btn-sm btn-gold"><CalendarClock className="h-4 w-4" />Book with {adv?.name.split(' ')[0]}</Link>
          <Link to={`/crm?lead=${lead.id}`} className="btn btn-sm btn-outline"><KanbanSquare className="h-4 w-4" />Open in CRM</Link>
          <Link to="/automation" className="btn btn-sm btn-ghost">Follow-up log<ArrowRight className="h-4 w-4" /></Link>
        </div>
      )}
      {adv && <p className="mt-3 flex items-center gap-2 text-xs text-slate"><Avatar a={adv} size={22} />Assigned to {adv.name}, {adv.role.toLowerCase()}</p>}
    </section>
  )
}
