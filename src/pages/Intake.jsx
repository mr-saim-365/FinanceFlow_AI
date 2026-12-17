import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Pencil, Home, Building2, Building, Warehouse, Car, ShieldCheck, HeartPulse, HeartHandshake, KeyRound, RefreshCw, TrendingUp, CheckCircle2 } from 'lucide-react'
import clsx from 'clsx'
import { useFF, advisorById } from '../store'
import { TIMELINES } from '../data/seed'
import { Steps, ConsentBoxes, Disclaimer, Field, Badge } from '../components/ui'
import { RunCard } from './Chat'

const Choice = ({ options, value, onChange, cols = 3, name }) => (
  <div className={clsx('grid gap-2.5', cols === 2 ? 'sm:grid-cols-2' : cols === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'sm:grid-cols-3')} role="radiogroup" aria-label={name}>
    {options.map((o) => { const v = o.v ?? o; const I = o.icon; return (
      <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={clsx('rounded-xl border px-4 py-3 text-left transition-colors', value === v ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/40')}>
        {I && <I className={clsx('h-5 w-5 mb-1.5', value === v ? 'text-gold' : 'text-gold-dark')} />}
        <span className="block font-semibold text-[15px] leading-tight">{o.label ?? v}</span>
        {o.sub && <span className={clsx('block text-xs mt-0.5', value === v ? 'text-white/70' : 'text-slate')}>{o.sub}</span>}
      </button>) })}
  </div>
)
const Q = ({ label, children, error }) => <fieldset className="space-y-2.5"><legend className="font-semibold text-[15px] mb-2.5">{label}</legend>{children}{error && <p className="text-sm text-bad" role="alert">{error}</p>}</fieldset>

function ContactStep({ v, set, errors }) {
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Full name" id="c-name" error={errors.name}><input id="c-name" className="field" value={v.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" /></Field>
        <Field label="City or ZIP code" id="c-loc" error={errors.location}><input id="c-loc" className="field" value={v.location} onChange={(e) => set({ location: e.target.value })} placeholder="For example: Raleigh, NC" /></Field>
        <Field label="Email" id="c-email" error={errors.email}><input id="c-email" type="email" className="field" value={v.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" /></Field>
        <Field label="Mobile (optional)" id="c-phone" error={errors.phone}><input id="c-phone" type="tel" className="field" value={v.phone} onChange={(e) => set({ phone: e.target.value })} autoComplete="tel" placeholder="(555) 010-1234" /></Field>
      </div>
      <ConsentBoxes email={v.consent.email} sms={v.consent.sms} hasPhone={!!v.phone.trim()} onChange={(c) => set({ consent: c })} />
    </div>
  )
}
const contactErrors = (v) => {
  const e = {}
  if (v.name.trim().split(/\s+/).length < 2) e.name = 'Please enter your first and last name.'
  if (!v.location.trim()) e.location = 'Add a city or ZIP code.'
  if (!/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(v.email.trim())) e.email = 'Enter a valid email address.'
  if (v.phone.trim() && v.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit number, or leave it empty.'
  return e
}

function Wizard({ kicker, title, intro, steps, step, setStep, canNext, onSubmit, children, done }) {
  if (done) return done
  const last = step === steps.length - 1
  return (
    <div className="animate-rise max-w-3xl mx-auto">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-dark mb-1.5">{kicker}</p>
      <h1 className="text-2xl sm:text-3xl font-semibold">{title}</h1>
      <p className="mt-1.5 text-slate text-[15px]">{intro}</p>
      <div className="card mt-6 p-5 sm:p-7">
        <Steps steps={steps} current={step} />
        <p className="mt-4 text-sm text-slate">Step {step + 1} of {steps.length}: <span className="font-semibold text-ink">{steps.at(step)}</span></p>
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (!canNext()) return; last ? onSubmit() : setStep(step + 1) }} noValidate>
          <div key={step} className="animate-rise">{children}</div>
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)} disabled={step === 0}><ArrowLeft className="h-4 w-4" />Back</button>
            <button className={clsx('btn', last ? 'btn-gold' : 'btn-primary')}>{last ? 'Submit' : 'Continue'}<ArrowRight className="h-4 w-4" /></button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Done({ lead, run, title, text, brief }) {
  const adv = advisorById(lead.assignedTo)
  return (
    <div className="animate-rise grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start max-w-6xl mx-auto">
      <div className="space-y-5">
        <div className="card p-6 sm:p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ok/10 text-ok"><CheckCircle2 className="h-7 w-7" /></span>
          <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
          <p className="mt-2 text-slate text-[15px] max-w-lg mx-auto">{text}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2"><Link to={`/booking?lead=${lead.id}`} className="btn btn-gold">Book a call with {adv.name.split(' ')[0]}</Link><Link to={`/crm?lead=${lead.id}`} className="btn btn-outline">See it in the CRM</Link></div>
        </div>
        {brief}
      </div>
      <RunCard run={run} lead={lead} />
    </div>
  )
}

const Row = ({ k, v, onEdit }) => <div className="flex items-start justify-between gap-4 py-2.5"><dt className="text-slate text-sm">{k}</dt><dd className="text-right font-medium text-[15px] flex items-center gap-2">{v || '—'}{onEdit && <button type="button" onClick={onEdit} className="text-slate hover:text-ink" aria-label={`Edit ${k}`}><Pencil className="h-3.5 w-3.5" /></button>}</dd></div>

// ---------------- Module 4C.2 Mortgage prescreening
const VALUE = ['Under $350k', '$350k to $500k', '$500k to $750k', '$750k to $1M', '$1M+']
const VALUE_MID = { 'Under $350k': 300000, '$350k to $500k': 425000, '$500k to $750k': 625000, '$750k to $1M': 875000, '$1M+': 1150000 }
const DOWN = ['Under 5%', '5% to 10%', '10% to 20%', '20% or more']
const DOWN_MID = { 'Under 5%': 0.035, '5% to 10%': 0.075, '10% to 20%': 0.15, '20% or more': 0.25 }

export function Mortgage() {
  const s = useFF()
  const [step, setStep] = useState(0)
  const [err, setErr] = useState({})
  const [res, setRes] = useState(null)
  const [v, setV] = useState({ purpose: '', propertyType: '', value: '', down: '', employment: '', timeline: '', name: '', email: '', phone: '', location: '', consent: { email: true, sms: false } })
  const set = (p) => { setV({ ...v, ...p }); setErr({}) }
  const refi = v.purpose === 'Refinance'
  const STEPS = ['Loan purpose', 'Property', 'Value and down payment', 'Income and timing', 'Contact details', 'Review']
  const check = () => {
    const e = {}
    if (step === 0 && !v.purpose) e.purpose = 'Choose one option.'
    if (step === 1 && !v.propertyType) e.propertyType = 'Choose a property type.'
    if (step === 2) { if (!v.value) e.value = 'Choose a range.'; if (!v.down) e.down = 'Choose a range.' }
    if (step === 3) { if (!v.employment) e.employment = 'Choose one option.'; if (!v.timeline) e.timeline = 'Choose a timeline.' }
    if (step === 4) Object.assign(e, contactErrors(v))
    setErr(e); return !Object.keys(e).length
  }
  const submit = () => {
    const loan = Math.round(VALUE_MID[v.value] * (1 - DOWN_MID[v.down]))
    const r = s.processEnquiry({ source: 'Mortgage prescreen', category: 'Mortgage', subtype: v.purpose, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), location: v.location.trim(), timeline: v.timeline, budget: v.value, consent: { email: v.consent.email, sms: v.consent.sms && !!v.phone.trim() }, details: { purpose: v.purpose, propertyType: v.propertyType, valueRange: v.value, downRange: v.down, employment: v.employment, loanEstimate: loan } })
    setRes(r)
  }
  const lead = res && s.leads.find((l) => l.id === res.id)
  const brief = (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2"><h2 className="font-sans text-lg font-semibold">Advisor brief</h2>{lead && <Badge tone="gold">{lead.ref} · Mortgage</Badge>}</div>
      <dl className="mt-2 divide-y divide-line">
        <Row k="Loan purpose" v={v.purpose} onEdit={!res && (() => setStep(0))} /><Row k="Property type" v={v.propertyType} onEdit={!res && (() => setStep(1))} />
        <Row k={refi ? 'Estimated home value' : 'Estimated price range'} v={v.value} onEdit={!res && (() => setStep(2))} /><Row k={refi ? 'Equity in the home' : 'Down payment'} v={v.down} onEdit={!res && (() => setStep(2))} />
        <Row k="Employment" v={v.employment} onEdit={!res && (() => setStep(3))} /><Row k="Target closing" v={v.timeline} onEdit={!res && (() => setStep(3))} />
        <Row k="Name" v={v.name} onEdit={!res && (() => setStep(4))} /><Row k="Location" v={v.location} /><Row k="Contact" v={[v.email, v.phone].filter(Boolean).join(' · ')} /><Row k="Follow-up consent" v={[v.consent.email && 'Email', v.consent.sms && v.phone && 'SMS'].filter(Boolean).join(' + ') || 'None'} />
      </dl>
      {lead && <p className="mt-3 rounded-xl bg-mist/70 p-3 text-sm"><span className="font-semibold">AI score: {lead.score} ({lead.points}/100).</span> {lead.reason}</p>}
    </section>
  )
  return (
    <Wizard kicker="Module 4C.2 · Mortgage prescreening" title="Mortgage prescreening" intro="Six short steps. Your advisor gets a clean brief before the first call, so you only explain things once." steps={STEPS} step={step} setStep={setStep} canNext={check} onSubmit={submit}
      done={res && lead && <Done lead={lead} run={res.run} title="Thanks, your brief is with our team" text={`${advisorById(lead.assignedTo).name} will review it before your call. Nothing here is an approval, a rate or an offer.`} brief={brief} />}>
      {step === 0 && <Q label="What would you like to do?" error={err.purpose}><Choice name="Loan purpose" value={v.purpose} onChange={(x) => set({ purpose: x })} options={[{ v: 'First-time buyer', label: 'Buy my first home', icon: KeyRound }, { v: 'Refinance', label: 'Refinance', sub: 'Lower payment or cash out', icon: RefreshCw }, { v: 'Investment property', label: 'Buy an investment property', icon: TrendingUp }]} /></Q>}
      {step === 1 && <Q label="What type of property is it?" error={err.propertyType}><Choice cols={2} name="Property type" value={v.propertyType} onChange={(x) => set({ propertyType: x })} options={[{ v: 'Single-family home', icon: Home }, { v: 'Condo or townhouse', icon: Building2 }, { v: 'Multi-family (2 to 4 units)', icon: Building }, { v: 'Manufactured home', icon: Warehouse }]} /></Q>}
      {step === 2 && <div className="space-y-6"><Q label={refi ? 'Roughly what is the home worth today?' : 'Roughly what price range are you looking at?'} error={err.value}><Choice cols={3} name="Value" value={v.value} onChange={(x) => set({ value: x })} options={VALUE} /></Q><Q label={refi ? 'How much equity do you have?' : 'How much do you plan to put down?'} error={err.down}><Choice cols={4} name="Down payment" value={v.down} onChange={(x) => set({ down: x })} options={DOWN} /></Q></div>}
      {step === 3 && <div className="space-y-6"><Q label="How are you employed?" error={err.employment}><Choice cols={4} name="Employment" value={v.employment} onChange={(x) => set({ employment: x })} options={['W-2 employee', 'Self-employed', 'Retired', 'Other']} /></Q><Q label="When would you like to close?" error={err.timeline}><Choice name="Timeline" value={v.timeline} onChange={(x) => set({ timeline: x })} options={TIMELINES} /></Q></div>}
      {step === 4 && <ContactStep v={v} set={set} errors={err} />}
      {step === 5 && <div className="space-y-4">{brief}<Disclaimer>This is an informational prescreening step only. It is not a loan application, a credit check, a rate quote or an approval. A licensed loan officer will discuss real options with you.</Disclaimer></div>}
      {step < 5 && step > 0 && <p className="mt-5 text-xs text-slate">Informational prescreening only. No credit check is run.</p>}
    </Wizard>
  )
}

// ---------------- Module 4C.3 Insurance quote request
const TYPES = [{ v: 'Auto', icon: Car, sub: 'Cars, trucks, household drivers' }, { v: 'Home', icon: Home, sub: 'Homeowners and condo cover' }, { v: 'Life', icon: HeartHandshake, sub: 'Term life for your family' }, { v: 'Health', icon: HeartPulse, sub: 'Individual and family plans' }]
const DETAIL_Q = {
  Auto: [['vehicles', 'How many vehicles?', ['1', '2', '3', '4 or more']], ['use', 'Main use of the vehicles', ['Commuting', 'Personal', 'Business', 'Rideshare']], ['drivers', 'Drivers in the household', ['1', '2', '3', '4 or more']], ['claims', 'Any claims in the last 3 years?', ['No', 'Yes, one', 'Yes, more than one']]],
  Home: [['homeType', 'Type of home', ['Single-family home', 'Condo', 'Townhouse']], ['yearBuilt', 'When was it built?', ['Before 1980', '1980 to 2000', 'After 2000']], ['coverage', 'Rough rebuild cost', ['Under $250k', '$250k to $400k', '$400k to $600k', '$600k+']], ['insured', 'Is it insured today?', ['Yes', 'No', 'Buying a new home']]],
  Life: [['tier', 'Coverage amount you have in mind', ['$250k', '$500k', '$1M', 'Not sure']], ['term', 'Term length', ['10 years', '20 years', '30 years', 'Not sure']], ['household', 'People in your household', ['1', '2', '3 to 4', '5 or more']], ['ageRange', 'Your age range', ['18 to 34', '35 to 44', '45 to 54', '55+']]],
  Health: [['tier', 'Coverage level', ['Bronze', 'Silver', 'Gold', 'Not sure']], ['household', 'People to cover', ['Just me', '2', '3 to 4', '5 or more']], ['current', 'Current coverage', ['Employer plan', 'Marketplace plan', 'None']], ['start', 'Preferred start', ['Next month', 'Within 60 days', 'Open enrollment']]],
}
export function Insurance() {
  const s = useFF()
  const [step, setStep] = useState(0)
  const [err, setErr] = useState({})
  const [res, setRes] = useState(null)
  const [v, setV] = useState({ type: '', d: {}, timeline: '', name: '', email: '', phone: '', location: '', consent: { email: true, sms: false } })
  const set = (p) => { setV({ ...v, ...p }); setErr({}) }
  const STEPS = ['Type of cover', `${v.type || 'Cover'} details`, 'Timing', 'Contact details', 'Review']
  const qs = DETAIL_Q[v.type] || []
  const check = () => {
    const e = {}
    if (step === 0 && !v.type) e.type = 'Choose the type of cover.'
    if (step === 1) qs.forEach(([k]) => { if (!v.d[k]) e[k] = 'Choose one.' })
    if (step === 2 && !v.timeline) e.timeline = 'Choose when you need cover.'
    if (step === 3) Object.assign(e, contactErrors(v))
    setErr(e); return !Object.keys(e).length
  }
  const submit = () => {
    const budget = v.d.coverage || v.d.tier || (v.d.vehicles ? `${v.d.vehicles} vehicle(s)` : '')
    setRes(s.processEnquiry({ source: 'Insurance quote', category: 'Insurance', subtype: v.type, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), location: v.location.trim(), timeline: v.timeline, budget, consent: { email: v.consent.email, sms: v.consent.sms && !!v.phone.trim() }, details: { ...v.d } }))
  }
  const lead = res && s.leads.find((l) => l.id === res.id)
  const packet = (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2"><h2 className="font-sans text-lg font-semibold">Quote request packet</h2>{lead && <Badge tone="gold">{lead.ref} · Insurance</Badge>}</div>
      <dl className="mt-2 divide-y divide-line">
        <Row k="Type of cover" v={v.type} onEdit={!res && (() => setStep(0))} />
        {qs.map(([k, label]) => <Row key={k} k={label} v={v.d[k]} onEdit={!res && (() => setStep(1))} />)}
        <Row k="Cover needed" v={v.timeline} onEdit={!res && (() => setStep(2))} /><Row k="Name" v={v.name} onEdit={!res && (() => setStep(3))} /><Row k="Location" v={v.location} /><Row k="Contact" v={[v.email, v.phone].filter(Boolean).join(' · ')} /><Row k="Follow-up consent" v={[v.consent.email && 'Email', v.consent.sms && v.phone && 'SMS'].filter(Boolean).join(' + ') || 'None'} />
      </dl>
      {lead && <p className="mt-3 rounded-xl bg-mist/70 p-3 text-sm"><span className="font-semibold">AI score: {lead.score} ({lead.points}/100).</span> {lead.reason}</p>}
    </section>
  )
  return (
    <Wizard kicker="Module 4C.3 · Insurance quote assistant" title="Request an insurance quote" intro="Answer a few questions and a licensed advisor prepares your formal quote. The questions change with the type of cover you pick." steps={STEPS} step={step} setStep={setStep} canNext={check} onSubmit={submit}
      done={res && lead && <Done lead={lead} run={res.run} title="Request received" text={`A licensed advisor, ${advisorById(lead.assignedTo).name}, will prepare a formal quote and contact you. No price is shown here, and nothing is bound until you agree to a policy.`} brief={packet} />}>
      {step === 0 && <Q label="What would you like to insure?" error={err.type}><Choice cols={2} name="Type of cover" value={v.type} onChange={(x) => set({ type: x, d: {} })} options={TYPES} /></Q>}
      {step === 1 && <div className="space-y-6">{qs.map(([k, label, opts]) => <Q key={k} label={label} error={err[k]}><Choice cols={opts.length === 4 ? 4 : 3} name={label} value={v.d[k]} onChange={(x) => set({ d: { ...v.d, [k]: x } })} options={opts} /></Q>)}</div>}
      {step === 2 && <Q label="When do you need the cover to start?" error={err.timeline}><Choice name="Timeline" value={v.timeline} onChange={(x) => set({ timeline: x })} options={TIMELINES} /></Q>}
      {step === 3 && <ContactStep v={v} set={set} errors={err} />}
      {step === 4 && <div className="space-y-4">{packet}<Disclaimer>This request does not create a policy or a binding quote. A licensed advisor will prepare a formal quote and explain the cover before anything is agreed.</Disclaimer></div>}
      {step === 0 && <p className="mt-5 flex items-center gap-2 text-xs text-slate"><ShieldCheck className="h-4 w-4" />Takes about 2 minutes. No price or premium is quoted on this page.</p>}
    </Wizard>
  )
}
