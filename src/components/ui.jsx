import { useEffect, useRef } from 'react'
import clsx from 'clsx'
import { X, CheckCircle2, AlertTriangle, Sparkles, Inbox } from 'lucide-react'
import { useFF } from '../store'

export function Logo({ light = false }) {
  return (
    <span className={clsx('inline-flex items-center gap-2 font-display font-semibold tracking-tight text-lg', light ? 'text-white' : 'text-ink')}>
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden><rect width="32" height="32" rx="8" fill={light ? '#FAF7F2' : '#3B2618'} /><path d="M8 21c4-1 6-6 9-9s5-3 7-3" fill="none" stroke="#C9974F" strokeWidth="2.4" strokeLinecap="round" /><circle cx="24" cy="9" r="2.4" fill="#C9974F" /><path d="M8 24h16" stroke={light ? '#3B2618' : '#fff'} strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" /></svg>
      <span className="whitespace-nowrap">FinanceFlow <span className="text-gold">AI</span><sup className="text-[10px] font-normal opacity-70">™</sup></span>
    </span>
  )
}

const TONES = { grey: 'bg-mist text-slate', ink: 'bg-ink text-white', green: 'bg-ok/10 text-ok', amber: 'bg-warn/10 text-warn', red: 'bg-bad/10 text-bad', blue: 'bg-info/10 text-info', gold: 'bg-gold/15 text-gold-dark', hot: 'bg-hot/10 text-hot', warm: 'bg-warm/12 text-warm', cold: 'bg-cold/10 text-cold' }
export const Badge = ({ tone = 'grey', children, className, dot }) => <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 h-6 text-xs font-semibold whitespace-nowrap', TONES[tone], className)}>{dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}</span>
export const Score = ({ s, points }) => <Badge tone={{ Hot: 'hot', Warm: 'warm', Cold: 'cold' }[s]} dot>{s}{points != null && <span className="num font-medium opacity-80">{points}</span>}</Badge>
export const StageBadge = ({ s }) => <Badge tone={{ 'New Enquiry': 'grey', 'AI Qualifying': 'gold', Qualified: 'blue', Booked: 'green', 'Follow Up Needed': 'amber' }[s]}>{s}</Badge>
export const AiTag = () => <span className="inline-flex items-center gap-1 rounded-md bg-gold/15 px-1.5 h-5 text-[11px] font-bold text-gold-dark"><Sparkles className="h-3 w-3" />AI</span>

export function Title({ title, text, children, kicker }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        {kicker && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-dark mb-1.5">{kicker}</p>}
        <h1 className="text-2xl sm:text-3xl font-semibold">{title}</h1>
        {text && <p className="mt-1.5 text-slate text-[15px]">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}
export function Section({ title, action, children, className, pad = true }) {
  return (
    <section className={clsx('card', pad && 'p-5', className)}>
      {(title || action) && <div className={clsx('flex flex-wrap items-center justify-between gap-2', pad ? 'mb-4' : 'px-5 pt-5 pb-3')}><h2 className="font-sans text-base font-semibold">{title}</h2>{action}</div>}
      {children}
    </section>
  )
}
export function Stat({ label, value, sub, icon: I, tone }) {
  return (
    <div className="card p-4">
      <p className="flex items-center gap-2 text-sm text-slate">{I && <I className="h-4 w-4" />}{label}</p>
      <p className={clsx('num mt-1.5 font-display text-2xl font-semibold', tone === 'gold' && 'text-gold-dark', tone === 'ok' && 'text-ok')}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate">{sub}</p>}
    </div>
  )
}
export function Empty({ title, text, icon: I = Inbox, action }) {
  return <div className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center"><I className="mx-auto h-8 w-8 text-slate/60" /><p className="mt-3 font-semibold">{title}</p>{text && <p className="mt-1 text-sm text-slate">{text}</p>}{action && <div className="mt-4">{action}</div>}</div>
}

export function Modal({ open, onClose, title, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    const prev = document.activeElement
    setTimeout(() => ref.current?.querySelector('input,select,textarea,button')?.focus(), 30)
    return () => { document.removeEventListener('keydown', k); prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/50 animate-fade" onClick={onClose} />
      <div ref={ref} className={clsx('relative w-full max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white text-ink shadow-float animate-pop', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-4"><h2 className="font-sans text-lg font-semibold">{title}</h2><button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button></div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
export function Drawer({ open, onClose, title, children, sub }) {
  useEffect(() => { if (!open) return; const k = (e) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k) }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[65]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/40 animate-fade" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 w-full sm:w-[560px] overflow-y-auto bg-page text-ink shadow-float animate-fade">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-white px-5 py-4"><div className="min-w-0">{sub && <p className="text-xs text-slate truncate">{sub}</p>}<h2 className="font-sans text-lg font-semibold truncate">{title}</h2></div><button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button></div>
        <div className="p-5">{children}</div>
      </aside>
    </div>
  )
}
export function Toasts() {
  const toasts = useFF((s) => s.toasts)
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] flex w-[min(92vw,440px)] flex-col gap-2" aria-live="polite">
      {toasts.map((t) => <div key={t.id} className="flex items-start gap-2.5 rounded-xl bg-ink px-4 py-3 text-[15px] text-white shadow-float animate-rise">{t.tone === 'warn' ? <AlertTriangle className="h-5 w-5 text-gold shrink-0" /> : <CheckCircle2 className="h-5 w-5 text-gold shrink-0" />}<span>{t.text}</span></div>)}
    </div>
  )
}
export function Field({ label, id, error, hint, children }) {
  return <div><label htmlFor={id} className="label">{label}</label>{children}{hint && !error && <p className="mt-1 text-xs text-slate">{hint}</p>}{error && <p className="mt-1 text-sm text-bad" role="alert">{error}</p>}</div>
}
export function Avatar({ a, size = 32 }) {
  return <span className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: a?.tone || '#586377', fontSize: size * 0.38 }} aria-hidden>{a?.initials || '?'}</span>
}
export function Steps({ steps, current }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label={`Step ${current + 1} of ${steps.length}`}>
      {steps.map((s, i) => <li key={s} className="flex-1"><div className={clsx('h-1.5 rounded-full', i <= current ? 'bg-gold' : 'bg-line')} /><p className={clsx('mt-1.5 hidden md:block text-[11px] truncate', i === current ? 'font-semibold text-ink' : 'text-slate')}>{s}</p></li>)}
    </ol>
  )
}
export function ConsentBoxes({ email, sms, onChange, hasEmail = true, hasPhone = true, compact }) {
  return (
    <fieldset className={clsx('rounded-xl border border-line bg-white', compact ? 'p-3' : 'p-4')}>
      <legend className="px-1 text-sm font-semibold">Follow-up permission</legend>
      <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--color-ink)]" checked={email} disabled={!hasEmail} onChange={(e) => onChange({ email: e.target.checked, sms })} /><span>Email me about my enquiry and appointment. <span className="text-slate">Unsubscribe any time.</span></span></label>
      <label className="mt-2 flex items-start gap-2.5 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--color-ink)]" checked={sms} disabled={!hasPhone} onChange={(e) => onChange({ email, sms: e.target.checked })} /><span>Text me reminders. <span className="text-slate">Reply STOP to opt out. Message and data rates may apply.</span></span></label>
    </fieldset>
  )
}
export const Disclaimer = ({ children }) => <p className="flex items-start gap-2 rounded-xl bg-gold/10 px-3.5 py-2.5 text-sm text-ink"><AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-gold-dark" /><span>{children}</span></p>
