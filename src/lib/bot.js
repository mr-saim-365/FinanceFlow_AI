// AI lead qualification assistant (Module 4C.1 plus the AI support and handoff bonus).
// A coded conversation engine: it reads free text, fills qualification slots, answers approved FAQs,
// refuses anything that would be financial advice, rates, premiums or approval, and asks only for what is missing.
import { FAQS, TIMELINES } from '../data/seed'

const lower = (t) => ` ${t.toLowerCase().replace(/[’']/g, "'")} `

export const GUARDRAIL_REPLY = 'I can\'t give interest rates, premiums, approval decisions or personal financial advice. A licensed advisor can walk you through real options on a call, with no obligation.'
const GUARD = /\b(rate|rates|apr|interest|premium|premiums|how much will (i|it)|monthly payment|approve|approved|approval|pre-?approv|qualify for|will i get|should i|which is better|recommend|afford|best (policy|loan|option)|cheapest)\b/

export function initialChat() {
  return { step: 'category', slots: {}, handoff: false, done: false, leadId: null, faqCount: 0 }
}

export function greeting(firm) {
  return [{ from: 'bot', text: `Hi! I'm the ${firm} assistant. I can help you get started with a mortgage or with insurance in about two minutes.` }, { from: 'bot', text: 'What can I help you with today?', quick: ['Mortgage', 'Insurance', 'I have a question'] }]
}

// ---------- extraction from free text
const CITY = /\b(charlotte|raleigh|durham|greensboro|asheville|cary|wilmington|columbia|greenville|charleston|rock hill|richmond|norfolk|virginia beach|atlanta|nashville)\b(,?\s*(nc|sc|va|ga|tn))?/i
const STATE = { charlotte: 'NC', raleigh: 'NC', durham: 'NC', greensboro: 'NC', asheville: 'NC', cary: 'NC', wilmington: 'NC', columbia: 'SC', greenville: 'SC', charleston: 'SC', 'rock hill': 'SC', richmond: 'VA', norfolk: 'VA', 'virginia beach': 'VA', atlanta: 'GA', nashville: 'TN' }
const title = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase())

export function extract(text, slots) {
  const t = lower(text)
  const out = {}
  if (!slots.category) {
    if (/\b(mortgage|home loan|refinanc\w*|refi|buy(ing)? a (house|home)|first home|first-time|down payment|investment property|rental property)\b/.test(t)) out.category = 'Mortgage'
    else if (/\b(insurance|insure|policy|coverage|cover for|auto|car|vehicle|life cover|health plan|homeowners?)\b/.test(t)) out.category = 'Insurance'
  }
  const cat = out.category || slots.category
  if (!slots.subtype && cat === 'Mortgage') {
    if (/\b(refinanc\w*|refi|lower my payment|cash.?out)\b/.test(t)) out.subtype = 'Refinance'
    else if (/\b(investment|rental|investor|duplex|airbnb|invest\w*)\b/.test(t)) out.subtype = 'Investment property'
    else if (/\b(first|first-time|first time|buy(ing)? a (house|home)|new home|purchase)\b/.test(t)) out.subtype = 'First-time buyer'
  }
  if (!slots.subtype && cat === 'Insurance') {
    if (/\b(auto|car|vehicle|truck)\b/.test(t)) out.subtype = 'Auto'
    else if (/\b(life)\b/.test(t)) out.subtype = 'Life'
    else if (/\b(health|medical)\b/.test(t)) out.subtype = 'Health'
    else if (/\b(home|house|homeowner|homeowners|renters|condo)\b/.test(t)) out.subtype = 'Home'
  }
  // money: $450k, 450,000, 1.2m
  const m = t.match(/\$?\s?(\d{1,3}(?:[,.]\d{3})+|\d+(?:\.\d+)?)\s?(k|m|million|thousand)?\b/)
  if (!slots.budget && m && (m[2] || /\$|,/.test(m[0]) || +m[1].replace(/,/g, '') >= 1000)) {
    let v = +m[1].replace(/,/g, '')
    if (/^k|thousand/.test(m[2] || '')) v *= 1000
    if (/^m/.test(m[2] || '')) v *= 1e6
    if (v >= 20000) out.budget = v >= 1e6 ? `About $${(v / 1e6).toFixed(1)}M` : `About $${Math.round(v / 1000)}k`
  }
  const vehicles = t.match(/\b(\d|one|two|three|four)\s+(cars|vehicles|cars?)\b/)
  if (!slots.budget && vehicles && cat === 'Insurance') out.budget = `${({ one: 1, two: 2, three: 3, four: 4 })[vehicles[1]] || vehicles[1]} vehicle(s)`
  const c = text.match(CITY)
  if (!slots.location && c) out.location = `${title(c[1].toLowerCase())}, ${(c[3] || STATE[c[1].toLowerCase()] || '').toUpperCase()}`.replace(/, $/, '')
  const zip = t.match(/\b(\d{5})\b/)
  if (!slots.location && !out.location && zip && !/\$/.test(t)) out.location = `ZIP ${zip[1]}`
  if (!slots.timeline) {
    if (/\b(asap|as soon as|right away|immediately|urgent|this week)\b/.test(t)) out.timeline = 'As soon as possible'
    else if (/\b(this month|next (few )?weeks?|30 days|within a month|next month)\b/.test(t)) out.timeline = 'Within 30 days'
    else if (/\b(1 ?(to|-) ?3 months|couple of months|two months|2 months|3 months|this quarter|spring)\b/.test(t)) out.timeline = '1 to 3 months'
    else if (/\b(3 ?(to|-) ?6 months|six months|6 months|summer|later this year)\b/.test(t)) out.timeline = '3 to 6 months'
    else if (/\b(next year|6\+ months|a year|12 months)\b/.test(t)) out.timeline = '6+ months'
    else if (/\b(just (looking|browsing|researching)|researching|no rush|not sure when)\b/.test(t)) out.timeline = 'Just researching'
  }
  const em = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)
  if (!slots.email && em) out.email = em[0]
  const ph = text.replace(/[^\d+]/g, ' ').match(/(\+?1?\s?)?(\d[\s-]?){10}/)
  if (!slots.phone && /\d{3}[\s.)-]*\d{3}[\s.-]*\d{4}/.test(text)) out.phone = text.match(/\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}/)[0].replace(/[^\d]/g, '').replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3')
  void ph
  const nm = text.match(/\b(?:i'?m|i am|my name is|this is|name'?s)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z'-]+)?)/)
  if (!slots.name && nm && !/^(Looking|Interested|Buying|Trying|Not|Just)/.test(nm[1])) out.name = nm[1]
  return out
}

// ---------- questions per slot
const ORDER = ['category', 'subtype', 'budget', 'location', 'timeline', 'name', 'contact', 'consent']
const HANDOFF_ORDER = ['name', 'contact', 'consent']

function ask(slot, s) {
  const ins = s.category === 'Insurance'
  switch (slot) {
    case 'category': return { text: 'Are you looking for help with a mortgage or with insurance?', quick: ['Mortgage', 'Insurance'] }
    case 'subtype': return ins ? { text: 'Which type of cover do you need?', quick: ['Auto', 'Home', 'Life', 'Health'] } : { text: 'Great. What is your goal?', quick: ['Buying my first home', 'Refinancing', 'Investment property'] }
    case 'budget':
      if (!ins) return { text: s.subtype === 'Refinance' ? 'Roughly what is the home worth today?' : 'Roughly what price range are you looking at?', quick: ['Under $350k', '$350k to $500k', '$500k to $750k', '$750k+', 'Not sure yet'] }
      if (s.subtype === 'Auto') return { text: 'How many vehicles would you like covered?', quick: ['1 vehicle', '2 vehicles', '3 or more'] }
      if (s.subtype === 'Home') return { text: 'Roughly what would it cost to rebuild the home?', quick: ['Under $250k', '$250k to $400k', '$400k to $600k', '$600k+', 'Not sure'] }
      if (s.subtype === 'Life') return { text: 'What amount of cover are you thinking about?', quick: ['$250k', '$500k', '$1M', 'Not sure yet'] }
      return { text: 'Who needs to be covered?', quick: ['Just me', 'Me and my partner', 'My family'] }
    case 'location': return { text: ins ? 'Where are you based? A city or ZIP code is fine.' : 'Which city or ZIP code is the property in?', quick: ['Charlotte, NC', 'Raleigh, NC', 'Columbia, SC', 'Richmond, VA'] }
    case 'timeline': return { text: ins ? 'When would you like the cover to start?' : 'When are you hoping to move forward?', quick: TIMELINES }
    case 'name': return { text: 'Thanks! What is your first and last name?' }
    case 'contact': return { text: 'What is the best email or mobile number for your advisor to reach you? You can share both.' }
    case 'consent': return { text: 'Last step: how may we follow up with you? You can change this any time.', kind: 'consent' }
    default: return null
  }
}

function missing(s, handoff) {
  for (const k of handoff ? HANDOFF_ORDER : ORDER) {
    if (k === 'contact') { if (!s.email && !s.phone) return k; continue }
    if (k === 'consent') { if (s.consentAnswered) continue; return k }
    if (!s[k]) return k
  }
  return null
}

const ACKS = ['Got it.', 'Thanks.', 'Perfect.', 'Great, thank you.', 'Noted.']

/** One turn. Returns the new state, the assistant's replies and any events (finished, handoff). */
export function respond(state, input) {
  const st = { ...state, slots: { ...state.slots } }
  const s = st.slots
  const replies = []
  const text = typeof input === 'string' ? input.trim() : ''
  if (input?.type === 'consent') { s.consentEmail = input.email; s.consentSms = input.sms; s.consentAnswered = true }
  else if (input?.type === 'handoff') { st.handoff = true; replies.push({ text: 'Of course. I will flag this for a licensed advisor so a person picks it up.' }) }
  else if (text) {
    const t = lower(text)
    // approved FAQ answers (bonus: AI customer support)
    const faq = FAQS.find((f) => f.keys.some((k) => t.includes(` ${k}`) || t.includes(k + ' ') || t.includes(k)))
    const guard = GUARD.test(t)
    const isQuestion = /\?|^ (what|how|do|does|can|will|which|when|where|is|are) /.test(t)
    if (/i have a question/.test(t)) { replies.push({ text: 'Sure, ask away. I can answer general questions about how we work. For anything about rates, premiums or approval, a licensed advisor will help.', quick: FAQS.slice(0, 4).map((f) => f.q) }); return { state: st, replies } }
    if (guard) replies.push({ text: GUARDRAIL_REPLY, kind: 'guard' })
    else if (faq && isQuestion) { replies.push({ text: faq.a, kind: 'faq' }); st.faqCount++ }
    // slot filling from the answer
    const cur = st.step
    const got = extract(text, s)
    if (cur === 'subtype' && !got.subtype) {
      if (/first/.test(t)) got.subtype = 'First-time buyer'
      else if (/refin/.test(t)) got.subtype = 'Refinance'
      else if (/invest/.test(t)) got.subtype = 'Investment property'
    }
    if (cur === 'budget' && !got.budget && !guard && !(faq && isQuestion)) got.budget = text.replace(/\.$/, '')
    if (cur === 'location' && !got.location && !guard && !(faq && isQuestion) && text.length < 60) got.location = title(text.replace(/\.$/, ''))
    if (cur === 'timeline' && !got.timeline) { const m = TIMELINES.find((x) => x.toLowerCase() === text.toLowerCase()); if (m) got.timeline = m }
    if (cur === 'name' && !got.name && !guard && !(faq && isQuestion)) { const n = text.replace(/^(i'?m|i am|my name is|it'?s)\s+/i, '').replace(/[^A-Za-z' -]/g, '').trim(); if (n.split(/\s+/).length <= 4 && n.length > 1) got.name = title(n) }
    if (cur === 'contact' && /skip|no thanks|that'?s all|^ no /.test(t) && (s.email || s.phone)) s.contactDone = true
    Object.assign(s, got)
    if (cur === 'contact' && (got.email || got.phone) && !(s.email && s.phone)) s.askedOther = (s.askedOther || 0) + 1
    if (Object.keys(got).length && !guard && !(faq && isQuestion) && replies.length === 0) replies.push({ text: ACKS[Object.keys(s).length % ACKS.length] })
    if (!Object.keys(got).length && !guard && !(faq && isQuestion) && cur && cur !== 'contact') replies.push({ text: 'Sorry, I did not catch that. You can tap one of the options or type it in your own words.' })
    if (cur === 'contact' && !got.email && !got.phone && !s.contactDone && !guard && !(faq && isQuestion)) replies.push({ text: 'That does not look like an email or phone number. Could you check it?' })
  }
  // offer the second contact method once
  if (st.step === 'contact' && (s.email || s.phone) && !(s.email && s.phone) && s.askedOther === 1 && !s.contactDone) {
    s.askedOther = 2
    st.step = 'contact'
    replies.push({ text: s.email ? 'Would you also like to add a mobile number for text reminders? It is optional.' : 'Would you also like to add an email address? It is optional.', quick: ['Skip'] })
    return { state: st, replies }
  }
  const next = missing(s, st.handoff)
  if (!next) { st.done = true; st.step = null; return { state: st, replies, finished: true } }
  st.step = next
  const q = ask(next, s)
  if (st.handoff && next === 'name' && replies.length < 2) replies.push({ text: 'So an advisor can reach you, I just need your name and best contact.' })
  replies.push(q)
  return { state: st, replies }
}

/** Shape the conversation into a lead record for the pipeline. */
export function slotsToLead(st) {
  const s = st.slots
  const subtypeMap = { 'Buying my first home': 'First-time buyer', Refinancing: 'Refinance' }
  return {
    source: 'AI chat', category: s.category || 'Mortgage', subtype: subtypeMap[s.subtype] || s.subtype || null,
    name: s.name || 'Website visitor', email: s.email || '', phone: s.phone || '', location: s.location || '', timeline: s.timeline || (st.handoff ? 'As soon as possible' : ''),
    budget: s.budget || '', details: s.category === 'Mortgage' ? { purpose: subtypeMap[s.subtype] || s.subtype, valueRange: s.budget } : { cover: s.budget },
    consent: { email: !!s.consentEmail && !!s.email, sms: !!s.consentSms && !!s.phone }, handoff: st.handoff,
  }
}
