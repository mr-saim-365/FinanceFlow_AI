// FinanceFlow AI sample data. Every firm, person, phone number and figure is fictional.
// Historic leads are generated from a fixed seed, so a reset always gives the same dataset,
// placed relative to today so the dashboards always look current.

export const FIRM = { name: 'Meridale Home & Insurance Advisors', short: 'Meridale', city: 'Charlotte, NC', phone: '(555) 014-2290', email: 'hello@meridale.example' }

export const ADVISORS = [
  { id: 'a-dana', name: 'Dana Whitfield', role: 'Senior mortgage advisor', lines: ['Mortgage'], focus: 'First-time buyers and refinances', tone: '#8b5a2b', initials: 'DW' },
  { id: 'a-marcus', name: 'Marcus Lee', role: 'Mortgage advisor', lines: ['Mortgage'], focus: 'Investment and multi-family property', tone: '#5f6b3a', initials: 'ML' },
  { id: 'a-priya', name: 'Priya Raman', role: 'Licensed insurance advisor', lines: ['Insurance'], focus: 'Life and health cover for families', tone: '#a0642d', initials: 'PR' },
  { id: 'a-carlos', name: 'Carlos Ortega', role: 'Licensed insurance advisor', lines: ['Insurance'], focus: 'Auto and home insurance', tone: '#6b4a3a', initials: 'CO' },
]

export const STAGES = ['New Enquiry', 'AI Qualifying', 'Qualified', 'Booked', 'Follow Up Needed']

export const MORTGAGE_PURPOSES = ['First-time buyer', 'Refinance', 'Investment property']
export const INSURANCE_TYPES = ['Auto', 'Home', 'Life', 'Health']
export const TIMELINES = ['As soon as possible', 'Within 30 days', '1 to 3 months', '3 to 6 months', '6+ months', 'Just researching']

export const DOCS = {
  Mortgage: ['Photo ID', 'Proof of income (last 2 pay stubs)', 'Bank statements (2 months)', 'Tax returns (2 years)'],
  Insurance: ['Photo ID', 'Current policy summary', 'Driver or property details'],
}

// Approved knowledge list for the chatbot's general questions (bonus: AI customer support).
export const FAQS = [
  { id: 'hours', q: 'What are your office hours?', keys: ['hours', 'open', 'opening', 'office time', 'when are you'], a: 'Our advisors are available Monday to Friday, 9:00 am to 6:00 pm, and Saturday 10:00 am to 2:00 pm (Eastern). You can book a call any time here.' },
  { id: 'cost', q: 'Do you charge for a consultation?', keys: ['charge', 'fee', 'free', 'cost of consultation', 'pay for'], a: 'The first consultation is free and there is no obligation. Your advisor will explain any fees in writing before you decide anything.' },
  { id: 'docs', q: 'What documents will I need?', keys: ['document', 'paperwork', 'what do i need', 'bring'], a: 'For a mortgage, advisors usually ask for photo ID, recent pay stubs, two months of bank statements and two years of tax returns. For insurance, photo ID and your current policy summary help. Your advisor will send you an exact checklist.' },
  { id: 'credit', q: 'Will this affect my credit score?', keys: ['credit score', 'credit check', 'hard pull', 'soft pull', 'credit'], a: 'No. This chat and the prescreening forms do not run any credit check. A licensed advisor will always ask for your permission before any check happens.' },
  { id: 'lines', q: 'What insurance do you offer?', keys: ['what insurance', 'types of insurance', 'which insurance', 'insurance do you'], a: 'Our licensed advisors help with auto, home, life and health insurance, and can compare options from several carriers for you.' },
  { id: 'areas', q: 'Which areas do you serve?', keys: ['area', 'state', 'serve', 'located', 'where are you'], a: 'This sample agency serves North Carolina, South Carolina and Virginia. Advisors can meet by phone, video or at our Charlotte office.' },
  { id: 'time', q: 'How long does the process take?', keys: ['how long', 'take to', 'process take', 'timeframe'], a: 'It depends on your situation. A first call usually takes 20 to 30 minutes, and your advisor will give you a realistic timeline after that.' },
]

// ---------- deterministic random
let s = 20261216
const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 }
const pick = (a) => a[Math.floor(rnd() * a.length)]
const between = (a, b) => Math.round(a + rnd() * (b - a))

const FIRST = ['Olivia', 'Jamal', 'Sofia', 'Ethan', 'Grace', 'Mateo', 'Hannah', 'Daniel', 'Aisha', 'Ryan', 'Mei', 'Lucas', 'Chloe', 'Andre', 'Nora', 'Tyler', 'Leah', 'Omar', 'Brianna', 'Kevin', 'Isabel', 'Marcus', 'Zoe', 'Victor', 'Emily', 'Sam', 'Priyanka', 'Jordan', 'Rosa', 'Caleb', 'Ava', 'Hector', 'Naomi', 'Derek', 'Lily', 'Felix', 'Tara', 'Gavin', 'Maya', 'Elijah']
const LAST = ['Bennett', 'Carter', 'Nguyen', 'Patel', 'Morales', 'Brooks', 'Kim', 'Foster', 'Reyes', 'Hughes', 'Sullivan', 'Grant', 'Okafor', 'Chen', 'Ramirez', 'Doyle', 'Hayes', 'Price', 'Wallace', 'Shah', 'Lambert', 'Ortiz', 'Fischer', 'Palmer', 'Quinn']
const CITIES = ['Charlotte, NC', 'Raleigh, NC', 'Durham, NC', 'Greensboro, NC', 'Asheville, NC', 'Columbia, SC', 'Greenville, SC', 'Charleston, SC', 'Richmond, VA', 'Norfolk, VA', 'Cary, NC', 'Rock Hill, SC']
const VALUE_BANDS = [[250000, 350000], [350000, 500000], [500000, 750000], [750000, 1000000]]

export const valueBand = (v) => { const b = VALUE_BANDS.find(([a, z]) => v >= a && v < z) || VALUE_BANDS.at(-1); return `$${b[0] / 1000}k to $${b[1] >= 1000000 ? '1M' : `${b[1] / 1000}k`}` }

/** Sample pipeline value: estimated first-year revenue to the firm, never shown to applicants. */
export const dealValue = (lead) => {
  if (lead.category === 'Mortgage') return Math.round((lead.details?.loanEstimate || 300000) * 0.01)
  return { Auto: 180, Home: 260, Life: 640, Health: 420 }[lead.subtype] || 250
}

const phone = () => `(555) 0${between(10, 99)}-${between(1000, 9999)}`

export function makeHistory() {
  s = 20261216
  const now = Date.now()
  const out = []
  const used = new Set()
  for (let i = 0; i < 64; i++) {
    const daysAgo = Math.floor(Math.pow(rnd(), 1.5) * 92) // more leads in recent weeks
    const created = now - daysAgo * 864e5 - between(1, 10) * 36e5 - between(0, 59) * 6e4
    const cat = rnd() < 0.55 ? 'Mortgage' : 'Insurance'
    const subtype = cat === 'Mortgage' ? pick(MORTGAGE_PURPOSES) : pick(INSURANCE_TYPES)
    let first = pick(FIRST), last = pick(LAST)
    for (let k = 0; used.has(`${first} ${last}`) && k < 50; k++) { first = pick(FIRST); last = pick(LAST) }
    used.add(`${first} ${last}`)
    const timeline = pick(TIMELINES)
    const source = pick(cat === 'Mortgage' ? ['AI chat', 'AI chat', 'Mortgage prescreen'] : ['AI chat', 'Insurance quote', 'Insurance quote'])
    const value = between(260, 980) * 1000
    const down = Math.round(value * pick([0.035, 0.05, 0.1, 0.2]))
    const details = cat === 'Mortgage'
      ? { purpose: subtype, propertyType: pick(['Single-family home', 'Condo or townhouse', 'Multi-family (2 to 4 units)']), valueRange: valueBand(value), downRange: `$${Math.round(down / 1000)}k`, employment: pick(['W-2 employee', 'W-2 employee', 'Self-employed', 'Retired']), loanEstimate: value - down }
      : subtype === 'Auto' ? { vehicles: between(1, 3), use: pick(['Commuting', 'Personal', 'Business']), drivers: between(1, 3) }
        : subtype === 'Home' ? { homeType: pick(['Single-family home', 'Condo', 'Townhouse']), yearBuilt: pick(['Before 1980', '1980 to 2000', 'After 2000']), coverage: pick(['$250k to $400k', '$400k to $600k', '$600k+']) }
          : subtype === 'Life' ? { tier: pick(['$250k term', '$500k term', '$1M term']), household: between(2, 5), ageRange: pick(['25 to 34', '35 to 44', '45 to 54']) }
            : { tier: pick(['Bronze', 'Silver', 'Gold', 'Not sure yet']), household: between(1, 5), start: pick(['Next month', 'Open enrollment', 'Within 60 days']) }
    const complete = rnd() < 0.82
    const consent = rnd() < 0.86
    const lead = {
      id: `L-${1000 + i}`, ref: `FF-${1000 + i}`, createdAt: new Date(created).toISOString(), source, category: cat, subtype,
      name: `${first} ${last}`, email: complete ? `${first}.${last}`.toLowerCase() + '@example.com' : '', phone: complete || rnd() < 0.5 ? phone() : '',
      location: rnd() < 0.88 ? pick(CITIES) : '', timeline, budget: rnd() < 0.18 ? '' : cat === 'Mortgage' ? details.valueRange : (details.coverage || details.tier || `${details.vehicles || 1} vehicle(s)`),
      details, consent: { email: consent, sms: consent && rnd() < 0.7, at: new Date(created).toISOString() }, optedOut: consent && rnd() < 0.06,
      handoff: rnd() < 0.16, speedToLead: 0, transcript: [], activity: [], docs: [], bookingId: null, assignedTo: null, demo: true,
    }
    lead.handledBy = lead.handoff ? 'Human' : 'AI'
    lead.speedToLead = lead.handoff ? between(240, 2400) : between(2, 9)
    out.push(lead)
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const TEMPLATES = {
  'not-booked': {
    name: 'Not yet booked',
    description: 'Starts for every new lead. Stops as soon as the lead books, opts out or is closed.',
    steps: [
      { key: 'instant', label: 'Instant reply', delayHours: 0, channel: 'Email + SMS', subject: 'Thanks for reaching out, {{first_name}}', body: 'Hi {{first_name}}, thanks for telling us about your {{topic}} plans. An advisor from {{firm}} will review your details. You can pick a time that suits you here: {{booking_link}}\n\nReply STOP to opt out of texts.' },
      { key: 'day1', label: 'Day 1 reminder', delayHours: 24, channel: 'Email', subject: 'A quick 20-minute call, {{first_name}}?', body: 'Hi {{first_name}}, just checking in. {{advisor}} has a few open times this week to walk through your {{topic}} questions, with no obligation. Book here: {{booking_link}}\n\nUnsubscribe: {{unsubscribe_link}}' },
      { key: 'day3', label: 'Day 3 check-in', delayHours: 72, channel: 'SMS', subject: '', body: 'Hi {{first_name}}, it is {{advisor}} from {{firm}}. Still happy to help with your {{topic}} questions whenever you are ready: {{booking_link}} Reply STOP to opt out.' },
    ],
  },
  booked: {
    name: 'Booked: confirmation and reminder',
    description: 'Starts when an appointment is booked. Stops if it is cancelled or the lead opts out.',
    steps: [
      { key: 'confirm', label: 'Booking confirmation', delayHours: 0, channel: 'Email + SMS', subject: 'Your call with {{advisor}} is booked', body: 'Hi {{first_name}}, you are booked with {{advisor}} on {{slot}}. Need to change it? {{booking_link}}\n\nReply STOP to opt out of texts.' },
      { key: 'remind', label: 'Reminder, day before', delayHours: -24, channel: 'SMS', subject: '', body: 'Reminder: your call with {{advisor}} is tomorrow, {{slot}}. Reply STOP to opt out.' },
    ],
  },
  docs: {
    name: 'Missing document reminder',
    description: 'Sent when an advisor triggers it from a lead record.',
    steps: [{ key: 'docs', label: 'Missing documents', delayHours: 0, channel: 'Email', subject: 'Documents for your {{topic}} review', body: 'Hi {{first_name}}, to prepare for your review, {{advisor}} still needs: {{missing_docs}}. You can reply with them or bring them to your call.\n\nUnsubscribe: {{unsubscribe_link}}' }],
  },
}
