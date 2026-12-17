import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CalendarCheck2, Phone, Video, Building2, CheckCircle2, CalendarX2, CalendarClock, Download } from 'lucide-react'
import clsx from 'clsx'
import { useFF, advisorById } from '../store'
import { ADVISORS, FIRM } from '../data/seed'
import { Title, Section, Avatar, Badge, Field, ConsentBoxes, Modal, Empty, StageBadge } from '../components/ui'
import { fmtDate, fmtDateTime, fmtTime } from '../lib/format'

const SLOT_TIMES = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30']
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const startOf = (key, t) => new Date(`${key}T${t}:00`).toISOString()
// The sample advisors' calendars already have other meetings: a fixed pattern so the same slots are busy every time.
const held = (adv, key, t) => { let h = 2166136261; for (const c of `${adv}|${key}|${t}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) % 4 === 0 }

export function useSlots(advisorId, now) {
  const bookings = useFF((s) => s.bookings)
  return (key) => SLOT_TIMES.map((t) => {
    const start = startOf(key, t)
    const taken = bookings.some((b) => b.advisorId === advisorId && b.start === start && b.status === 'Booked')
    const past = new Date(start).getTime() < now + 2 * 36e5
    return { t, start, free: !taken && !past && !held(advisorId, key, t), reason: taken ? 'Booked' : past ? 'Past' : held(advisorId, key, t) ? 'Busy' : null }
  })
}

export default function Booking() {
  const s = useFF()
  const [sp] = useSearchParams()
  const lead = s.leads.find((l) => l.id === sp.get('lead'))
  const now = s.now()
  const [line, setLine] = useState(lead?.category || 'Mortgage')
  const [adv, setAdv] = useState(lead?.assignedTo || ADVISORS.find((a) => a.lines.includes(line)).id)
  const [month, setMonth] = useState(() => { const d = new Date(now); d.setDate(1); return d })
  const [day, setDay] = useState(null)
  const [slot, setSlot] = useState(null)
  const [format, setFormat] = useState('Video')
  const [c, setC] = useState({ name: '', email: '', phone: '', consent: { email: true, sms: false } })
  const [err, setErr] = useState({})
  const [done, setDone] = useState(null)
  const slots = useSlots(adv, now)
  const advisors = ADVISORS.filter((a) => a.lines.includes(line))
  const today = new Date(now); today.setHours(0, 0, 0, 0)
  const last = new Date(today); last.setDate(last.getDate() + 30)
  const cells = useMemo(() => {
    const first = new Date(month); const pad = (first.getDay() + 6) % 7
    const n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    return [...Array(pad).fill(null), ...Array.from({ length: n }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))]
  }, [month])
  const openDay = (d) => d && d >= today && d <= last && d.getDay() !== 0 && d.getDay() !== 6 && slots(dayKey(d)).some((x) => x.free)
  const confirm = () => {
    const e = {}
    if (!slot) e.slot = 'Pick a time.'
    if (!lead) {
      if (c.name.trim().split(/\s+/).length < 2) e.name = 'Enter your first and last name.'
      if (!/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(c.email.trim())) e.email = 'Enter a valid email.'
    }
    setErr(e); if (Object.keys(e).length) return
    const r = s.book({ leadId: lead?.id, advisorId: adv, start: slot, format, contact: lead ? null : { category: line, subtype: null, name: c.name.trim(), email: c.email.trim(), phone: c.phone.trim(), location: '', timeline: 'Within 30 days', budget: '', consent: { email: c.consent.email, sms: c.consent.sms && !!c.phone.trim() } } })
    if (r?.error) { setErr({ slot: r.error }); setSlot(null); return }
    setDone(r)
  }
  if (done) return <Confirmation r={done} onAgain={() => { setDone(null); setSlot(null); setDay(null) }} />
  const a = advisorById(adv)
  return (
    <div className="animate-rise">
      <Title kicker="Module 4C.4 · Appointment booking" title={lead ? `Book a call for ${lead.name.split(' ')[0]}` : 'Book a free consultation'} text={lead ? `${lead.ref}: ${lead.category}${lead.subtype ? `, ${lead.subtype}` : ''}. Picking a time sets the lead to Booked in the CRM and schedules the reminders.` : 'Choose an advisor, a day and a time. 20 to 30 minutes, no obligation.'} />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        <div className="space-y-5">
          <Section title="1. Choose an advisor" action={!lead && <div className="flex rounded-lg border border-line bg-white p-0.5" role="group" aria-label="Line of business">{['Mortgage', 'Insurance'].map((x) => <button key={x} onClick={() => { setLine(x); setAdv(ADVISORS.find((q) => q.lines.includes(x)).id); setSlot(null) }} aria-pressed={line === x} className={clsx('h-8 px-3 rounded-md text-sm font-medium', line === x ? 'bg-ink text-white' : 'text-slate')}>{x}</button>)}</div>}>
            <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Advisor">
              {advisors.map((x) => (
                <button key={x.id} role="radio" aria-checked={adv === x.id} onClick={() => { setAdv(x.id); setSlot(null) }} className={clsx('flex items-center gap-3 rounded-xl border p-3 text-left', adv === x.id ? 'border-ink ring-2 ring-ink/10 bg-white' : 'border-line bg-white hover:border-ink/40')}>
                  <Avatar a={x} size={44} />
                  <span className="min-w-0"><span className="block font-semibold">{x.name}</span><span className="block text-sm text-slate">{x.role}</span><span className="block text-xs text-slate truncate">{x.focus}</span></span>
                </button>
              ))}
            </div>
          </Section>
          <Section title="2. Pick a day and time">
            <div className="grid md:grid-cols-[minmax(0,1fr)_240px] gap-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <button className="btn btn-outline btn-sm" onClick={() => { const d = new Date(month); d.setMonth(d.getMonth() - 1); setMonth(d) }} disabled={month <= new Date(today.getFullYear(), today.getMonth(), 1)} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
                  <p className="font-semibold">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
                  <button className="btn btn-outline btn-sm" onClick={() => { const d = new Date(month); d.setMonth(d.getMonth() + 1); setMonth(d) }} disabled={new Date(month.getFullYear(), month.getMonth() + 1, 1) > last} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate mb-1">{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <span key={d}>{d}</span>)}</div>
                <div className="grid grid-cols-7 gap-1">
                  {cells.map((d, i) => { const ok = openDay(d); const sel = d && day === dayKey(d); return d ? (
                    <button key={i} disabled={!ok} onClick={() => { setDay(dayKey(d)); setSlot(null) }} aria-pressed={sel} aria-label={d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} className={clsx('aspect-square rounded-lg text-sm font-medium num', sel ? 'bg-ink text-white' : ok ? 'bg-white border border-line hover:border-ink' : 'text-slate/40', dayKey(d) === dayKey(today) && !sel && 'ring-1 ring-gold')}>{d.getDate()}</button>
                  ) : <span key={i} /> })}
                </div>
                <p className="mt-2 text-xs text-slate">Weekdays over the next 30 days. Greyed days have no free times.</p>
              </div>
              <div>
                <p className="text-sm font-semibold mb-2">{day ? fmtDate(`${day}T12:00:00`, { weekday: 'long', month: 'short', day: 'numeric' }) : 'Choose a day'}</p>
                {day ? <ul className="grid grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1" aria-label="Available times">
                  {slots(day).map((x) => <li key={x.t}><button disabled={!x.free} onClick={() => setSlot(x.start)} aria-pressed={slot === x.start} title={x.reason || 'Available'} className={clsx('w-full h-10 rounded-lg border text-sm font-medium num', slot === x.start ? 'bg-gold border-gold text-ink' : x.free ? 'bg-white border-line hover:border-ink' : 'bg-mist/60 border-transparent text-slate/50 line-through')}>{fmtTime(x.start)}</button></li>)}
                </ul> : <p className="text-sm text-slate">Free times for {a.name.split(' ')[0]} show here.</p>}
              </div>
            </div>
            {err.slot && <p className="mt-3 text-sm text-bad" role="alert">{err.slot}</p>}
          </Section>
          <Section title="3. How would you like to meet?">
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Meeting format">{[['Phone', Phone], ['Video', Video], ['Office', Building2]].map(([f, I]) => <button key={f} role="radio" aria-checked={format === f} onClick={() => setFormat(f)} className={clsx('flex items-center justify-center gap-2 rounded-xl border h-12 font-medium', format === f ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/40')}><I className="h-4 w-4" />{f === 'Office' ? 'In office' : f}</button>)}</div>
          </Section>
          {!lead && <Section title="4. Your details">
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Full name" id="b-name" error={err.name}><input id="b-name" className="field" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
              <Field label="Email" id="b-email" error={err.email}><input id="b-email" type="email" className="field" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} /></Field>
              <Field label="Mobile (optional)" id="b-phone"><input id="b-phone" type="tel" className="field" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></Field>
            </div>
            <div className="mt-4"><ConsentBoxes email={c.consent.email} sms={c.consent.sms} hasPhone={!!c.phone.trim()} onChange={(x) => setC({ ...c, consent: x })} /></div>
          </Section>}
        </div>
        <aside className="lg:sticky lg:top-32 space-y-4">
          <Section title="Your booking">
            <div className="flex items-center gap-3"><Avatar a={a} size={40} /><div><p className="font-semibold">{a.name}</p><p className="text-sm text-slate">{a.role}</p></div></div>
            <dl className="mt-4 space-y-2 text-[15px]">
              <div className="flex justify-between gap-3"><dt className="text-slate">When</dt><dd className="font-medium text-right">{slot ? fmtDateTime(slot) : 'Not chosen'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate">Length</dt><dd className="font-medium">30 minutes</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate">Format</dt><dd className="font-medium">{format === 'Office' ? `In office, ${FIRM.city}` : format}</dd></div>
              {lead && <div className="flex justify-between gap-3"><dt className="text-slate">For</dt><dd className="font-medium text-right">{lead.name}</dd></div>}
            </dl>
            <button className="btn btn-gold w-full mt-5" onClick={confirm} disabled={!slot}><CalendarCheck2 className="h-4 w-4" />Confirm booking</button>
            <p className="mt-2 text-xs text-slate">A consultation is informational. It is not an application or approval.</p>
          </Section>
          <Upcoming />
        </aside>
      </div>
    </div>
  )
}

function ics(b, lead, adv) {
  const f = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const end = new Date(new Date(b.start).getTime() + b.minutes * 6e4)
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FinanceFlow AI demo//EN', 'BEGIN:VEVENT', `UID:${b.id}@financeflow.example`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(b.start)}`, `DTEND:${f(end)}`, `SUMMARY:Consultation with ${adv.name} (sample)`, `DESCRIPTION:Concept demonstration booking for ${lead.name}.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = `${b.id}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function Confirmation({ r, onAgain }) {
  const s = useFF()
  const b = s.bookings.find((x) => x.id === r.booking.id)
  const lead = s.leads.find((l) => l.id === b.leadId)
  const adv = advisorById(b.advisorId)
  const [re, setRe] = useState(false)
  const sent = s.messages.filter((m) => m.leadId === lead.id && m.seq === 'booked')
  return (
    <div className="animate-rise max-w-2xl mx-auto">
      <div className="card p-6 sm:p-8 text-center">
        <span className={clsx('mx-auto grid h-14 w-14 place-items-center rounded-full', b.status === 'Booked' ? 'bg-ok/10 text-ok' : 'bg-bad/10 text-bad')}>{b.status === 'Booked' ? <CheckCircle2 className="h-7 w-7" /> : <CalendarX2 className="h-7 w-7" />}</span>
        <h1 className="mt-4 text-2xl font-semibold">{b.status === 'Booked' ? 'You are booked' : 'Booking cancelled'}</h1>
        <p className="mt-1 text-slate">{b.status === 'Booked' ? `${fmtDateTime(b.start)} with ${adv.name}, ${b.format === 'Office' ? 'in our office' : `by ${b.format.toLowerCase()}`}.` : 'The time is free again and the lead is back in Follow Up Needed.'}</p>
        <div className="mt-5 grid sm:grid-cols-3 gap-3 text-left">
          <div className="rounded-xl bg-mist/70 p-3"><p className="text-xs text-slate">Lead</p><p className="font-semibold">{lead.name}</p><p className="text-xs text-slate">{lead.ref}</p></div>
          <div className="rounded-xl bg-mist/70 p-3"><p className="text-xs text-slate">CRM stage</p><div className="mt-1"><StageBadge s={lead.stage} /></div></div>
          <div className="rounded-xl bg-mist/70 p-3"><p className="text-xs text-slate">Messages</p><p className="text-sm font-medium">{sent.filter((m) => m.status === 'Sent').length ? `Confirmation sent by ${[...new Set(sent.filter((m) => m.status === 'Sent').map((m) => m.channel))].join(' and ')}` : 'No consent, nothing sent'}</p></div>
        </div>
        {b.status === 'Booked' && <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button className="btn btn-outline" onClick={() => setRe(true)}><CalendarClock className="h-4 w-4" />Reschedule</button>
          <button className="btn btn-outline" onClick={() => { s.cancelBooking(b.id); s.toast('Booking cancelled. Reminders stopped.') }}><CalendarX2 className="h-4 w-4" />Cancel</button>
          <button className="btn btn-ghost" onClick={() => ics(b, lead, adv)}><Download className="h-4 w-4" />Add to calendar</button>
        </div>}
        <div className="mt-6 flex flex-wrap justify-center gap-2 border-t border-line pt-5"><Link to={`/crm?lead=${lead.id}`} className="btn btn-primary btn-sm">Open in CRM</Link><Link to="/automation" className="btn btn-outline btn-sm">See the reminders</Link><button className="btn btn-ghost btn-sm" onClick={onAgain}>Book another</button></div>
      </div>
      <Reschedule open={re} booking={b} onClose={() => setRe(false)} />
    </div>
  )
}

export function Reschedule({ open, booking, onClose }) {
  const s = useFF()
  const now = s.now()
  const slots = useSlots(booking?.advisorId, now)
  const days = useMemo(() => { const out = []; const d = new Date(now); d.setHours(12, 0, 0, 0); while (out.length < 8) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 !== 0) out.push(dayKey(d)) } return out }, [now])
  const [day, setDay] = useState(days[0])
  if (!open || !booking) return null
  return (
    <Modal open onClose={onClose} title="Pick a new time">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2">{days.map((d) => <button key={d} onClick={() => setDay(d)} aria-pressed={day === d} className={clsx('chip shrink-0', day === d && 'bg-ink text-white')}>{fmtDate(`${d}T12:00:00`, { weekday: 'short', month: 'short', day: 'numeric' })}</button>)}</div>
      <ul className="mt-3 grid grid-cols-3 gap-2">{slots(day).map((x) => <li key={x.t}><button disabled={!x.free} onClick={() => { const r = s.reschedule(booking.id, x.start); if (r?.error) return s.toast(r.error, 'warn'); s.toast(`Moved to ${fmtDateTime(x.start)}. Reminders updated.`); onClose() }} className={clsx('w-full h-10 rounded-lg border text-sm num', x.free ? 'bg-white border-line hover:border-ink' : 'bg-mist/60 border-transparent text-slate/50 line-through')}>{fmtTime(x.start)}</button></li>)}</ul>
    </Modal>
  )
}

function Upcoming() {
  const s = useFF()
  const [re, setRe] = useState(null)
  const list = s.bookings.filter((b) => b.status === 'Booked' && new Date(b.start).getTime() > s.now()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 6)
  return (
    <Section title="Upcoming appointments">
      {list.length ? <ul className="space-y-3">{list.map((b) => { const l = s.leads.find((x) => x.id === b.leadId); const a = advisorById(b.advisorId); return (
        <li key={b.id} className="flex items-start gap-3"><Avatar a={a} size={30} /><div className="min-w-0 flex-1"><p className="text-sm font-semibold truncate">{l?.name}</p><p className="text-xs text-slate">{fmtDateTime(b.start)} · {a.name.split(' ')[0]} · {b.format}</p><div className="mt-1 flex gap-3 text-xs"><button className="text-ink underline underline-offset-2" onClick={() => setRe(b)}>Reschedule</button><button className="text-bad underline underline-offset-2" onClick={() => { s.cancelBooking(b.id); s.toast('Booking cancelled.') }}>Cancel</button></div></div><Badge tone="green">Booked</Badge></li>) })}</ul> : <Empty title="No upcoming appointments" />}
      <Reschedule open={!!re} booking={re} onClose={() => setRe(null)} />
    </Section>
  )
}
