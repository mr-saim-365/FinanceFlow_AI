import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, FlaskConical, KeyRound, Loader2, Lock, Mail, Users, Bot, Globe } from 'lucide-react'
import clsx from 'clsx'
import { Logo } from '../components/ui'
import { VIEWS } from '../components/Shell'
import { useAuth, LOGIN_REQUIRED, canSee, homeFor } from '../auth'
import { FIRM } from '../data/seed'

const WHO = [
  [Users, 'Advisors and staff', 'The lead pipeline, documents, follow-ups, automation flows and analytics.'],
  [Bot, 'AI assistant', 'Every chat and application lands in the CRM with its score and next step.'],
  [Globe, 'Visitors', 'No account needed. The AI chat, mortgage and insurance flows and booking are open to everyone.'],
]
// Links a client account to its record in the current demo data.
const resolve = () => null

const groupOf = (path) => VIEWS.find((v) => (v.to === '/' ? path === '/' : path === v.to || path.startsWith(`${v.to}/`)))?.group
function target(next, user) {
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    const g = groupOf(next.split(/[?#]/)[0])
    if (g && g !== 'Public' && g !== 'Visitor' && canSee(g, user)) return next
  }
  return homeFor(user)
}

export default function Login() {
  const user = useAuth((s) => s.user)
  const signIn = useAuth((s) => s.signIn)
  const lockedUntil = useAuth((s) => s.lockedUntil)
  const [sp] = useSearchParams()
  const next = sp.get('next')
  const [v, setV] = useState({ email: '', pw: '' })
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [caps, setCaps] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (lockedUntil <= Date.now()) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [lockedUntil])
  useEffect(() => { document.title = `Sign in · FinanceFlow AI` }, [])
  const wait = Math.max(0, Math.ceil((lockedUntil - now) / 1000))

  if (!LOGIN_REQUIRED) return <Navigate to="/" replace />
  if (user) return <Navigate to={target(next, user)} replace />

  const submit = (e) => {
    e.preventDefault()
    if (busy || wait) return
    const email = v.email.trim()
    const fe = {}
    if (!email) fe.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fe.email = 'Enter an email address like name@example.com.'
    if (!v.pw) fe.pw = 'Enter your password.'
    setErr(fe)
    if (Object.keys(fe).length) return
    setBusy(true)
    setTimeout(() => {
      const r = signIn(email, v.pw, remember, resolve)
      setBusy(false)
      if (r.error === 'invalid') { setErr({ form: `That email and password don't match.${r.left <= 2 ? ` ${r.left} ${r.left === 1 ? 'try' : 'tries'} left before a 30 second pause.` : ''}` }); setV((x) => ({ ...x, pw: '' })) }
      else if (r.error === 'locked') { setErr({}); setNow(Date.now()); setV((x) => ({ ...x, pw: '' })) }
      else if (r.error === 'nofile') setErr({ form: `This account isn't linked to a client file at the moment. Please contact ${FIRM.short} on ${FIRM.phone}.` })
    }, 450)
  }
  const capsCheck = (e) => setCaps(!!e.getModifierState?.('CapsLock'))

  return (
    <div className="min-h-screen grid bg-page lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-bar text-white lg:flex lg:flex-col lg:justify-between p-10 xl:p-14">
        <svg className="pointer-events-none absolute -right-40 -top-40 h-[640px] w-[640px] opacity-[0.16]" viewBox="0 0 640 640" aria-hidden>
          {[300, 240, 180, 120].map((r, i) => <circle key={r} cx="320" cy="320" r={r} fill="none" stroke="#C9974F" strokeWidth={i === 0 ? 1.5 : 1} strokeDasharray={i % 2 ? '4 10' : undefined} />)}
        </svg>
        <div className="pointer-events-none absolute -bottom-48 -left-24 h-[420px] w-[420px] rounded-full bg-[#C9974F]/15 blur-3xl" aria-hidden />
        <div className="relative flex items-center justify-between gap-4">
          <Logo light />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9974F]/50 bg-[#C9974F]/10 px-2.5 h-7 text-xs font-semibold text-[#F3E6D3]"><FlaskConical className="h-3.5 w-3.5" />Concept Demonstration: Sample Data Only</span>
        </div>
        <div className="relative max-w-lg">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#C9974F]">Advisor workspace</p>
          <h1 className="mt-3 font-display text-4xl xl:text-[44px] font-semibold leading-[1.08] tracking-tight">Every lead, scored and followed up.</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/70">Advisors and office staff sign in to the CRM, automation flows and analytics. Visitors use the public pages without an account.</p>
          <ul className="mt-9 space-y-3">
            {WHO.map(([I, t, d]) => (
              <li key={t} className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#C9974F]/15 text-[#E8C48F]"><I className="h-5 w-5" /></span>
                <span><span className="block font-semibold">{t}</span><span className="mt-0.5 block text-sm leading-snug text-white/65">{d}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/45">{FIRM.name} is a fictional firm. Every person and figure in this demo is sample data.</p>
      </aside>

      <main className="flex min-h-screen flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg px-2 h-9 -ml-2 text-sm font-medium text-slate hover:text-ink hover:bg-mist"><ArrowLeft className="h-4 w-4" />Back to website</Link>
          <span className="lg:hidden"><Logo compact /></span>
        </div>
        <div className="mx-auto my-auto w-full max-w-[420px] py-10">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gold-light text-brown"><Lock className="h-6 w-6" /></div>
          <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight">Welcome back</h2>
          <p className="mt-2 text-slate">Sign in to FinanceFlow AI with the email and password your firm gave you.</p>
          {next && <p className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm"><KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-brown" /><span>Sign in to open that page. You'll go straight there afterwards.</span></p>}

          <form onSubmit={submit} noValidate className="mt-7 space-y-5">
            <div>
              <label htmlFor="li-email" className="label">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate" aria-hidden />
                <input id="li-email" type="email" inputMode="email" autoComplete="username" autoFocus spellCheck={false} value={v.email}
                  onChange={(e) => { setV({ ...v, email: e.target.value }); setErr({ ...err, email: undefined, form: undefined }) }}
                  aria-invalid={!!err.email} aria-describedby={err.email ? 'li-email-err' : undefined}
                  className={clsx('field h-12 pl-11 bg-white shadow-[0_1px_2px_rgb(59_38_24/0.05)] focus:ring-4 focus:ring-brown/15 focus:border-brown', err.email && 'border-bad')} placeholder="name@example.com" />
              </div>
              {err.email && <p id="li-email-err" className="mt-1.5 text-sm text-bad">{err.email}</p>}
            </div>
            <div>
              <div className="flex items-center justify-between"><label htmlFor="li-pw" className="label">Password</label><button type="button" onClick={() => setForgot(!forgot)} className="mb-1.5 text-sm font-medium text-brown hover:underline underline-offset-2" aria-expanded={forgot}>Forgot password?</button></div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate" aria-hidden />
                <input id="li-pw" type={show ? 'text' : 'password'} autoComplete="current-password" value={v.pw}
                  onChange={(e) => { setV({ ...v, pw: e.target.value }); setErr({ ...err, pw: undefined, form: undefined }) }}
                  onKeyDown={capsCheck} onKeyUp={capsCheck} onBlur={() => setCaps(false)}
                  aria-invalid={!!err.pw} aria-describedby={err.pw ? 'li-pw-err' : undefined}
                  className={clsx('field h-12 pl-11 pr-12 bg-white shadow-[0_1px_2px_rgb(59_38_24/0.05)] focus:ring-4 focus:ring-brown/15 focus:border-brown', err.pw && 'border-bad')} placeholder="Your password" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate hover:bg-mist hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>{show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}</button>
              </div>
              {err.pw && <p id="li-pw-err" className="mt-1.5 text-sm text-bad">{err.pw}</p>}
              {caps && <p className="mt-1.5 text-sm font-medium text-warn">Caps Lock is on.</p>}
              {forgot && (
                <div className="mt-3 rounded-xl border border-line bg-mist/60 px-3.5 py-3 text-sm leading-relaxed animate-fade">
                  <p><b>Firm team:</b> ask your firm administrator to reset your password.</p>
                  <p className="mt-1"><b>Clients:</b> call {FIRM.short} on <span className="num whitespace-nowrap">{FIRM.phone}</span> or email <span className="whitespace-nowrap">{FIRM.email}</span> and we'll send a reset link.</p>
                </div>
              )}
            </div>
            <label className="flex w-fit cursor-pointer select-none items-center gap-2.5 text-sm">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-[18px] w-[18px] rounded accent-[var(--color-brown)]" />
              Keep me signed in on this device for 30 days
            </label>

            {err.form && <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-bad/25 bg-bad/[0.06] px-3.5 py-3 text-sm text-bad"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{err.form}</span></p>}
            {wait > 0 && <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-warn/30 bg-warn/[0.07] px-3.5 py-3 text-sm text-warn"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>Too many attempts. Try again in <span className="num font-semibold">{wait}s</span>.</span></p>}

            <button disabled={busy || wait > 0} className="btn btn-primary group h-12 w-full text-[15px] disabled:opacity-60">
              {busy ? <><Loader2 className="h-5 w-5 animate-spin" />Signing in…</> : <>Sign in<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>}
            </button>
          </form>

          <div className="mt-8 border-t border-line pt-6 text-sm text-slate">Looking for a mortgage or insurance quote? <Link to="/" className="font-semibold text-ink underline underline-offset-2">Chat with our assistant</Link>. No account needed.</div>
        </div>
        <p className="mt-auto flex items-center justify-center gap-1.5 text-center text-xs text-slate lg:hidden"><FlaskConical className="h-3.5 w-3.5" />Concept Demonstration: Sample Data Only</p>
      </main>
    </div>
  )
}
