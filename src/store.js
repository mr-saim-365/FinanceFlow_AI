// FinanceFlow AI state and automation engine.
// Everything is custom code: the end-to-end loop, the follow-up sequencer, consent and opt-out handling.
// Data persists in the browser (localStorage) so status changes survive a refresh; "Reset demo" restores the seed.
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { ADVISORS, FIRM, TEMPLATES, DOCS, makeHistory, dealValue } from './data/seed'
import { scoreLead } from './lib/scoring'
import { uid, firstName, fmtDateTime } from './lib/format'

const H = 36e5
const clone = (x) => JSON.parse(JSON.stringify(x))
const iso = (ms) => new Date(ms).toISOString()

// ---------- helpers usable outside React
export const advisorById = (id) => ADVISORS.find((a) => a.id === id)
export function pickAdvisor(lead, bookings = []) {
  const pool = ADVISORS.filter((a) => a.lines.includes(lead.category))
  if (lead.category === 'Mortgage' && lead.subtype === 'Investment property') return pool.find((a) => a.id === 'a-marcus')
  if (lead.category === 'Insurance' && ['Auto', 'Home'].includes(lead.subtype)) return pool.find((a) => a.id === 'a-carlos')
  if (lead.category === 'Insurance') return pool.find((a) => a.id === 'a-priya')
  if (['First-time buyer', 'Refinance'].includes(lead.subtype)) return pool.find((a) => a.id === 'a-dana')
  return pool.sort((a, b) => bookings.filter((x) => x.advisorId === a.id).length - bookings.filter((x) => x.advisorId === b.id).length)[0]
}
const topic = (l) => (l.category === 'Mortgage' ? (l.subtype === 'Refinance' ? 'refinance' : l.subtype === 'Investment property' ? 'investment property' : 'home purchase') : `${(l.subtype || '').toLowerCase()} insurance`)

export function fill(text, lead, extra = {}) {
  const adv = advisorById(lead.assignedTo)
  const vals = { first_name: firstName(lead.name), firm: FIRM.short, topic: topic(lead), advisor: adv ? adv.name.split(' ')[0] : 'your advisor', booking_link: 'meridale.example/book', unsubscribe_link: 'meridale.example/unsubscribe', slot: extra.slot || '', missing_docs: extra.missing || '' }
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => vals[k] ?? '')
}

// ---------- the follow-up sequencer (Module 4C.6)
function startSequence(lead, key, startMs, extra = {}) {
  const t = TEMPLATES[key]
  const seq = {
    id: uid('seq'), key, startedAt: iso(startMs), status: 'Running', extra,
    steps: t.steps.map((s) => ({ key: s.key, label: s.label, channel: s.channel, dueAt: iso(key === 'booked' && s.delayHours < 0 ? new Date(extra.slotStart).getTime() + s.delayHours * H : startMs + s.delayHours * H), status: 'Queued' })),
  }
  if (key === 'booked') seq.steps.forEach((s) => { if (s.key === 'remind' && new Date(s.dueAt).getTime() <= startMs) { s.status = 'Skipped'; s.note = 'Appointment is less than 24 hours away' } })
  lead.seqs = [...(lead.seqs || []), seq]
  return seq
}
function stopSequences(lead, keys, reason) {
  (lead.seqs || []).forEach((q) => {
    if (keys.includes(q.key) && q.status !== 'Completed' && q.status !== 'Stopped') {
      q.status = 'Stopped'; q.reason = reason
      q.steps.forEach((s) => { if (s.status === 'Queued' || s.status === 'Paused') { s.status = 'Cancelled'; s.note = reason } })
    }
  })
}
/** Send every step that is due. Respects pause switches, per-channel consent and opt-out. */
function runDue(state, now) {
  const msgs = []
  const tpl = state.templates
  state.leads.forEach((lead) => {
    (lead.seqs || []).forEach((q) => {
      if (q.status === 'Stopped' || q.status === 'Completed') return
      q.steps.forEach((st) => {
        if (!['Queued', 'Paused'].includes(st.status) || new Date(st.dueAt).getTime() > now) return
        if (lead.optedOut) { st.status = 'Stopped'; st.note = 'Lead opted out'; return }
        if (!state.enabled[q.key]) { st.status = 'Paused'; st.note = 'Sequence paused'; return }
        const step = tpl[q.key].steps.find((x) => x.key === st.key)
        const chans = step.channel.split(' + ')
        const sent = []
        chans.forEach((ch) => {
          const ok = ch === 'Email' ? lead.consent?.email && lead.email : lead.consent?.sms && lead.phone
          msgs.push({ id: uid('m'), leadId: lead.id, at: st.dueAt < lead.createdAt ? lead.createdAt : iso(Math.min(now, new Date(st.dueAt).getTime() + 2000)), channel: ch, seq: q.key, step: st.label, to: ch === 'Email' ? lead.email : lead.phone, subject: ch === 'Email' ? fill(step.subject, lead, q.extra) : '', body: fill(step.body, lead, q.extra), status: ok ? 'Sent' : 'Skipped: no consent' })
          if (ok) sent.push(ch)
        })
        st.status = sent.length ? 'Sent' : 'Skipped'; st.at = iso(Math.min(now, new Date(st.dueAt).getTime() + 2000)); st.note = sent.length ? `Sent by ${sent.join(' and ')}` : 'No consent for this channel'
      })
      if (q.steps.every((s) => !['Queued', 'Paused'].includes(s.status))) q.status = q.status === 'Stopped' ? 'Stopped' : 'Completed'
      else if (q.steps.some((s) => s.status === 'Paused')) q.status = 'Paused'
      else q.status = 'Running'
    })
  })
  return msgs
}

// ---------- seed state
function seedBookings(leads, now) {
  const out = []
  const hourSlots = [9, 10, 11, 13, 14, 15, 16]
  leads.forEach((l, i) => {
    const sc = scoreLead(l)
    if (sc.score === 'Cold' || l.optedOut || l.handoff || (sc.score === 'Warm' ? i % 3 !== 0 : i % 5 === 4)) return
    const adv = pickAdvisor(l, out)
    let start = new Date(new Date(l.createdAt).getTime() + (1 + (i % 4)) * 864e5)
    if (start.getDay() === 0) start.setDate(start.getDate() + 1)
    if (start.getDay() === 6) start.setDate(start.getDate() + 2)
    start.setHours(hourSlots[i % hourSlots.length], i % 2 ? 30 : 0, 0, 0)
    while (out.some((b) => b.advisorId === adv.id && b.start === start.toISOString())) start = new Date(start.getTime() + H)
    out.push({ id: `B-${500 + out.length}`, leadId: l.id, advisorId: adv.id, start: start.toISOString(), minutes: 30, format: ['Phone', 'Video', 'Office'][i % 3], status: start.getTime() < now ? 'Completed' : 'Booked', createdAt: iso(new Date(l.createdAt).getTime() + 6e4 * (3 + (i % 20))) })
  })
  return out
}

function initial() {
  const now = Date.now()
  const leads = makeHistory()
  const bookings = seedBookings(leads, now)
  const st = { leads, bookings, templates: clone(TEMPLATES), enabled: { 'not-booked': true, booked: true, docs: true }, messages: [], runs: [], notifications: [], clockOffset: 0, chat: null, toasts: [] }
  leads.forEach((l, i) => {
    Object.assign(l, scoreLead(l))
    const b = bookings.find((x) => x.leadId === l.id)
    l.assignedTo = (b ? b.advisorId : pickAdvisor(l, bookings).id)
    l.value = dealValue(l)
    l.bookingId = b?.id || null
    const created = new Date(l.createdAt).getTime()
    const age = now - created
    l.stage = b ? 'Booked' : l.handoff ? (age < 10 * 864e5 ? 'New Enquiry' : 'Follow Up Needed') : !l.email && age < 12 * 864e5 ? 'AI Qualifying' : l.score === 'Cold' || age > 16 * 864e5 ? 'Follow Up Needed' : 'Qualified'
    if (i === 1 && !b && !l.handoff) { l.stage = 'AI Qualifying'; l.handledBy = 'AI' }
    l.summary = summaryOf(l)
    l.docs = DOCS[l.category].map((d, k) => ({ name: d, status: b ? (k === 0 ? 'Verified' : k % 2 ? 'Uploaded' : 'Missing') : 'Missing' }))
    l.activity = [
      { at: l.createdAt, text: `Enquiry received from ${l.source}`, by: 'System' },
      { at: iso(created + l.speedToLead * 1000), text: `${l.handledBy === 'AI' ? 'AI qualified' : 'Advisor qualified'} the lead as ${l.score} (${l.points}/100)`, by: l.handledBy === 'AI' ? 'AI assistant' : advisorById(l.assignedTo).name },
      ...(l.handoff ? [{ at: iso(created + 9e4), text: 'Visitor asked to talk to an advisor. Flagged for human handoff', by: 'AI assistant' }] : []),
      ...(b ? [{ at: b.createdAt, text: `Booked with ${advisorById(b.advisorId).name} for ${fmtDateTime(b.start)}`, by: 'Booking workflow' }] : []),
      ...(l.optedOut ? [{ at: iso(created + 30 * H), text: 'Lead replied STOP. All follow-up messages stopped', by: 'System' }] : []),
    ]
    l.transcript = l.source === 'AI chat' ? [{ from: 'bot', text: 'What can I help you with today?' }, { from: 'user', text: l.category }, { from: 'bot', text: '(earlier conversation summarised)' }] : []
    // follow-up history
    startSequence(l, 'not-booked', created)
    if (l.optedOut) { const t = created + 30 * H; st.messages.push(...runDue({ ...st, leads: [l] }, t)); stopSequences(l, ['not-booked'], 'Lead opted out'); l.seqs.forEach((q) => q.steps.forEach((s) => { if (s.status === 'Cancelled') s.status = 'Stopped' })) }
    if (b) { st.messages.push(...runDue({ ...st, leads: [l] }, new Date(b.createdAt).getTime())); stopSequences(l, ['not-booked'], 'Lead booked an appointment'); startSequence(l, 'booked', new Date(b.createdAt).getTime(), { slot: fmtDateTime(b.start), slotStart: b.start }) }
    void i
  })
  st.messages.push(...runDue(st, now))
  st.messages.sort((a, b) => b.at.localeCompare(a.at))
  st.notifications = [
    { id: 'n1', at: iso(now - 25 * 6e4), text: `${leads[0].name} was qualified by the AI as ${leads[0].score}`, link: `/crm?lead=${leads[0].id}`, read: false },
    { id: 'n2', at: iso(now - 2 * H), text: `Human handoff requested by ${leads.find((l) => l.handoff)?.name}`, link: `/crm?lead=${leads.find((l) => l.handoff)?.id}`, read: false },
  ]
  return st
}

export function summaryOf(l) {
  const d = l.details || {}
  if (l.category === 'Mortgage') return `${l.subtype || 'Mortgage'} enquiry${l.location ? ` in ${l.location}` : ''}. ${d.propertyType ? `${d.propertyType}, budget` : 'Budget'} ${l.budget ? l.budget.replace(/^About/, 'about') : 'not given'}${d.downRange ? `, down payment about ${d.downRange}` : ''}${d.employment ? `, ${d.employment.replace(/^(Self|Retired|Other)/, (m) => m.toLowerCase())}` : ''}. Timeline: ${(l.timeline || 'not given').toLowerCase()}.`
  return `${l.subtype || 'Insurance'} insurance enquiry${l.location ? ` from ${l.location}` : ''}. ${Object.entries(d).filter(([k]) => k !== 'cover').map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1').toLowerCase()}: ${v}`).join(', ') || (l.budget ? `cover: ${l.budget}` : '')}. Wants cover: ${(l.timeline || 'not given').toLowerCase()}.`
}

const safe = createJSONStorage(() => ({
  getItem: (k) => { try { return localStorage.getItem(k) } catch { return null } },
  setItem: (k, v) => { try { localStorage.setItem(k, v) } catch { /* storage full: keep working in memory */ } },
  removeItem: (k) => { try { localStorage.removeItem(k) } catch { /* ignore */ } },
}))

export const useFF = create(persist((set, get) => {
  const now = () => Date.now() + get().clockOffset
  const mutate = (fn) => { const s = clone({ leads: get().leads, bookings: get().bookings, messages: get().messages, runs: get().runs, notifications: get().notifications }); const r = fn(s); set(s); return r }
  const note = (s, text, link) => s.notifications.unshift({ id: uid('n'), at: iso(now()), text, link, read: false })
  const act = (lead, text, by = 'System') => lead.activity.push({ at: iso(now()), text, by })

  return {
    ...initial(),
    now,
    toast: (text, tone = 'ok') => { const id = uid('t'); set((s) => ({ toasts: [...s.toasts, { id, text, tone }] })); setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200) },
    resetDemo: () => { set({ ...initial(), toasts: [] }); get().toast('Demo data restored to the clean sample dataset.') },
    markRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (id === 'all' || n.id === id ? { ...n, read: true } : n)) })),
    setChat: (chat) => set({ chat }),

    /**
     * The end-to-end coded loop:
     * New enquiry → AI qualifies and scores → saved to CRM → appointment offered or follow-up started → notification and log.
     * Returns the lead id and the run record so screens can show each step as it happened.
     */
    processEnquiry: (input) => mutate((s) => {
      const t0 = now()
      const n = 1000 + s.leads.length
      const id = `L-${n}`
      const lead = { id, ref: `FF-${n}`, createdAt: iso(t0), details: {}, transcript: [], activity: [], docs: [], seqs: [], bookingId: null, optedOut: false, handoff: false, ...input }
      lead.consent = { email: !!input.consent?.email && !!input.email, sms: !!input.consent?.sms && !!input.phone, at: iso(t0) }
      const steps = []
      const step = (label, detail) => steps.push({ label, detail, at: iso(t0 + steps.length * 350 + Math.round(Math.random() * 200)) })
      lead.stage = 'New Enquiry'
      step('New enquiry received', `${lead.source}: ${lead.name}${lead.category ? `, ${lead.category}${lead.subtype ? ` (${lead.subtype})` : ''}` : ''}`)
      lead.activity.push({ at: iso(t0), text: `Enquiry received from ${lead.source}`, by: 'System' })
      lead.stage = 'AI Qualifying'
      Object.assign(lead, scoreLead(lead))
      lead.speedToLead = +(1.2 + Math.random() * 2.6).toFixed(1)
      lead.handledBy = lead.handoff ? 'Human' : 'AI'
      lead.value = dealValue(lead)
      lead.summary = summaryOf(lead)
      lead.docs = DOCS[lead.category].map((d) => ({ name: d, status: 'Missing' }))
      step('AI qualified and scored the lead', `${lead.score} (${lead.points}/100). ${lead.reason}`)
      lead.activity.push({ at: iso(t0 + 700), text: `AI qualified the lead as ${lead.score} (${lead.points}/100). ${lead.reason}`, by: 'AI assistant' })
      const adv = pickAdvisor(lead, s.bookings)
      lead.assignedTo = adv.id
      lead.stage = lead.handoff ? 'Follow Up Needed' : lead.score === 'Cold' ? 'Follow Up Needed' : 'Qualified'
      s.leads.unshift(lead)
      step('Saved to the CRM pipeline', `${lead.ref} in "${lead.stage}", ${lead.category} category, assigned to ${adv.name}`)
      if (lead.handoff) { step('Human handoff flagged', `${adv.name} asked to contact ${firstName(lead.name)} personally`); lead.activity.push({ at: iso(t0 + 900), text: 'Visitor asked to talk to an advisor. Flagged for human handoff', by: 'AI assistant' }) }
      if (lead.score !== 'Cold' && !lead.handoff) step('Appointment offered', `Next free times with ${adv.name} shown to the visitor`)
      startSequence(lead, 'not-booked', t0)
      const sent = runDue({ ...s, templates: get().templates, enabled: get().enabled, leads: [lead] }, t0 + 1500)
      s.messages.unshift(...sent)
      const ok = sent.filter((m) => m.status === 'Sent')
      step('Follow-up sequence started', `"Not yet booked": instant reply ${ok.length ? `sent by ${ok.map((m) => m.channel).join(' and ')}` : 'not sent (no consent given)'}; Day 1 and Day 3 queued${lead.score === 'Cold' ? '' : ' unless they book first'}`)
      note(s, `New ${lead.score} ${lead.category.toLowerCase()} lead: ${lead.name} (${lead.source})${lead.handoff ? '. Wants an advisor' : ''}`, `/crm?lead=${lead.id}`)
      step('Team notified and logged', `Notification sent to ${adv.name} and the run saved to the automation log`)
      lead.activity.push({ at: iso(t0 + 1600), text: `Follow-up sequence started. ${ok.length ? `Instant reply sent by ${ok.map((m) => m.channel).join(' and ')}` : 'Instant reply not sent (no consent)'}`, by: 'Automation' })
      const run = { id: uid('run'), leadId: lead.id, at: iso(t0), source: lead.source, steps, ms: new Date(steps.at(-1).at) - t0 }
      s.runs.unshift(run)
      return { id: lead.id, run }
    }),

    // ---------- bookings (Module 4C.4)
    book: ({ leadId, advisorId, start, format, contact }) => mutate((s) => {
      if (s.bookings.some((b) => b.advisorId === advisorId && b.start === start && b.status === 'Booked')) return { error: 'That time was just taken. Please pick another.' }
      let lead = s.leads.find((l) => l.id === leadId)
      let runId = null
      if (!lead) {
        // direct booking without an enquiry: run the full loop first, then book
        const r = get().processEnquiry({ source: 'Booking page', ...contact })
        Object.assign(s, clone({ leads: get().leads, messages: get().messages, runs: get().runs, notifications: get().notifications }))
        lead = s.leads.find((l) => l.id === r.id); runId = r.run.id
      }
      const b = { id: `B-${500 + s.bookings.length}`, leadId: lead.id, advisorId, start, minutes: 30, format, status: 'Booked', createdAt: iso(now()) }
      s.bookings.push(b)
      lead.bookingId = b.id; lead.stage = 'Booked'; lead.assignedTo = advisorId
      act(lead, `Booked with ${advisorById(advisorId).name} for ${fmtDateTime(start)} (${format.toLowerCase()})`, 'Booking workflow')
      stopSequences(lead, ['not-booked'], 'Lead booked an appointment')
      startSequence(lead, 'booked', now(), { slot: fmtDateTime(start), slotStart: start })
      s.messages.unshift(...runDue({ ...s, templates: get().templates, enabled: get().enabled, leads: [lead] }, now()))
      note(s, `${lead.name} booked ${advisorById(advisorId).name.split(' ')[0]} for ${fmtDateTime(start)}`, `/crm?lead=${lead.id}`)
      const run = s.runs.find((r) => r.leadId === lead.id)
      if (run) run.steps.push({ label: 'Appointment booked', detail: `${advisorById(advisorId).name}, ${fmtDateTime(start)}. CRM stage set to Booked; reminders scheduled`, at: iso(now()) })
      return { booking: b, leadId: lead.id, runId }
    }),
    cancelBooking: (id) => mutate((s) => {
      const b = s.bookings.find((x) => x.id === id); b.status = 'Cancelled'
      const lead = s.leads.find((l) => l.id === b.leadId)
      lead.bookingId = null; lead.stage = 'Follow Up Needed'
      stopSequences(lead, ['booked'], 'Appointment cancelled')
      act(lead, `Appointment on ${fmtDateTime(b.start)} cancelled`, 'Booking workflow')
      note(s, `${lead.name} cancelled the call on ${fmtDateTime(b.start)}`, `/crm?lead=${lead.id}`)
    }),
    reschedule: (id, start) => mutate((s) => {
      const b = s.bookings.find((x) => x.id === id)
      if (s.bookings.some((x) => x.id !== id && x.advisorId === b.advisorId && x.start === start && x.status === 'Booked')) return { error: 'That time is taken.' }
      const lead = s.leads.find((l) => l.id === b.leadId)
      act(lead, `Rescheduled from ${fmtDateTime(b.start)} to ${fmtDateTime(start)}`, 'Booking workflow')
      b.start = start
      stopSequences(lead, ['booked'], 'Rescheduled')
      startSequence(lead, 'booked', now(), { slot: fmtDateTime(start), slotStart: start })
      s.messages.unshift(...runDue({ ...s, templates: get().templates, enabled: get().enabled, leads: [lead] }, now()))
      return {}
    }),

    // ---------- CRM (Module 4C.5)
    setStage: (leadId, stage) => mutate((s) => { const l = s.leads.find((x) => x.id === leadId); if (l.stage === stage) return; act(l, `Stage changed from ${l.stage} to ${stage}`, 'You'); l.stage = stage }),
    addNote: (leadId, text) => mutate((s) => act(s.leads.find((x) => x.id === leadId), `Note: ${text}`, 'You')),
    setHandoff: (leadId, v) => mutate((s) => { const l = s.leads.find((x) => x.id === leadId); l.handoff = v; if (v) l.handledBy = 'Human'; act(l, v ? 'Flagged for human handoff' : 'Human handoff cleared', 'You') }),
    setDoc: (leadId, name, status) => mutate((s) => { const l = s.leads.find((x) => x.id === leadId); l.docs.find((d) => d.name === name).status = status; act(l, `${name}: marked ${status.toLowerCase()}`, 'You') }),
    sendDocReminder: (leadId) => mutate((s) => {
      const l = s.leads.find((x) => x.id === leadId)
      const missing = l.docs.filter((d) => d.status === 'Missing').map((d) => d.name)
      if (!missing.length) return { error: 'Nothing is missing.' }
      if (l.optedOut) return { error: `${firstName(l.name)} has opted out. No reminder was sent.` }
      startSequence(l, 'docs', now(), { missing: missing.join(', ') })
      const sent = runDue({ ...s, templates: get().templates, enabled: get().enabled, leads: [l] }, now())
      s.messages.unshift(...sent)
      const ok = sent.some((m) => m.status === 'Sent')
      act(l, ok ? `Missing document reminder emailed (${missing.length} item${missing.length > 1 ? 's' : ''})` : 'Missing document reminder not sent: no email consent', 'Automation')
      return ok ? {} : { error: 'Not sent: this lead has not agreed to email.' }
    }),
    /** Opt-out (simulates a STOP reply or Unsubscribe click): immediately halts every remaining message. */
    setOptOut: (leadId, v) => mutate((s) => {
      const l = s.leads.find((x) => x.id === leadId)
      l.optedOut = v
      if (v) {
        (l.seqs || []).forEach((q) => { if (q.status !== 'Completed' && q.status !== 'Stopped') { q.status = 'Stopped'; q.reason = 'Lead opted out'; q.steps.forEach((st) => { if (['Queued', 'Paused'].includes(st.status)) { st.status = 'Stopped'; st.note = 'Lead opted out' } }) } })
        s.messages.unshift({ id: uid('m'), leadId, at: iso(now()), channel: 'SMS', seq: 'system', step: 'Opt-out received', to: l.phone || l.email, subject: '', body: 'STOP', status: 'Opt-out: all remaining messages stopped', inbound: true })
        act(l, 'Opted out (STOP / Unsubscribe). All remaining follow-up messages stopped', 'System')
      } else act(l, 'Opted back in. Stopped messages do not restart automatically', 'You')
    }),
    setConsent: (leadId, ch, v) => mutate((s) => { const l = s.leads.find((x) => x.id === leadId); l.consent[ch] = v; act(l, `${ch === 'email' ? 'Email' : 'SMS'} consent ${v ? 'given' : 'withdrawn'}`, 'You') }),

    // ---------- automation controls
    setEnabled: (key, v) => { set((s) => ({ enabled: { ...s.enabled, [key]: v } })); get().tick() },
    setTemplate: (key, stepKey, patch) => set((s) => { const t = clone(s.templates); Object.assign(t[key].steps.find((x) => x.key === stepKey), patch); return { templates: t } }),
    resetTemplates: () => set({ templates: clone(TEMPLATES) }),
    tick: () => { const st = clone({ leads: get().leads, templates: get().templates, enabled: get().enabled }); const msgs = runDue(st, now()); const changed = JSON.stringify(st.leads) !== JSON.stringify(get().leads); if (msgs.length || changed) set((s) => ({ leads: st.leads, messages: [...msgs.reverse(), ...s.messages] })); return msgs.length },
    advanceClock: (hours) => { set((s) => ({ clockOffset: s.clockOffset + hours * H })); const n = get().tick(); get().toast(`Moved the demo clock forward ${hours >= 24 ? `${hours / 24} day${hours > 24 ? 's' : ''}` : `${hours} hours`}. ${n} message${n === 1 ? '' : 's'} processed.`) },
    resetClock: () => set({ clockOffset: 0 }),
    sendTest: (key, stepKey, to) => mutate((s) => {
      const step = get().templates[key].steps.find((x) => x.key === stepKey)
      const fake = { name: 'Alex Sample', category: 'Mortgage', subtype: 'First-time buyer', assignedTo: 'a-dana' }
      s.messages.unshift({ id: uid('m'), leadId: null, at: iso(now()), channel: step.channel.includes('Email') ? 'Email' : 'SMS', seq: key, step: `${step.label} (test)`, to, subject: fill(step.subject, fake, { slot: 'Thu, Dec 18, 10:00 AM', missing: 'Photo ID' }), body: fill(step.body, fake, { slot: 'Thu, Dec 18, 10:00 AM', missing: 'Photo ID' }), status: 'Test sent (simulated)', test: true })
    }),
  }
}, { name: 'financeflow-ai-v1', version: 1, storage: safe, partialize: (s) => { const { toasts, ...rest } = s; return rest } }))
