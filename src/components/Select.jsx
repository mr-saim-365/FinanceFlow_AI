import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search } from 'lucide-react'
import clsx from 'clsx'

/*
  Select: a styled, accessible replacement for the native <select>.
  options: [{ value, label, hint?, icon?, dot?, disabled? }]
  onChange receives the option's value (same type as given), not an event.
  size: 'xs' (h-8) | 'sm' (h-9) | 'md' (h-10) | 'lg' (h-11, default). full: stretch to the container width.
*/
const SIZES = {
  xs: 'h-8 pl-2.5 pr-2 text-sm rounded-lg',
  sm: 'h-9 pl-3 pr-2 text-sm rounded-[10px]',
  md: 'h-10 pl-3 pr-2.5 text-sm rounded-[10px]',
  lg: 'h-11 pl-3.5 pr-3 text-[15px] rounded-[10px]',
}

export default function Select({ value, onChange, options, id, ariaLabel, placeholder = 'Choose one', size = 'lg', full = false, disabled = false, invalid = false, className, searchable, menuWidth }) {
  const uid = useId()
  const btn = useRef(null)
  const list = useRef(null)
  const searchRef = useRef(null)
  const typed = useRef({ text: '', t: 0 })
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [query, setQuery] = useState('')
  const [pos, setPos] = useState(null)

  const selected = options.find((o) => String(o.value) === String(value))
  const canSearch = searchable ?? options.length > 8
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter((o) => `${o.label} ${o.hint || ''}`.toLowerCase().includes(q)) : options
  }, [options, query])

  const place = () => {
    const r = btn.current?.getBoundingClientRect()
    if (!r) return
    const vw = window.innerWidth, vh = window.innerHeight
    const width = Math.min(Math.max(r.width, menuWidth || 220), vw - 16)
    const left = Math.min(Math.max(8, r.left), vw - width - 8)
    const below = vh - r.bottom - 12, above = r.top - 12
    const up = below < 240 && above > below
    const maxH = Math.max(160, Math.min(340, up ? above : below))
    setPos({ left, width, maxH, up, top: up ? undefined : r.bottom + 6, bottom: up ? vh - r.top + 6 : undefined })
  }

  const openMenu = (at) => {
    if (disabled) return
    place()
    setQuery('')
    const i = at ?? options.findIndex((o) => String(o.value) === String(value))
    setActive(i < 0 ? options.findIndex((o) => !o.disabled) : i)
    setOpen(true)
  }
  const close = (refocus = true) => { setOpen(false); if (refocus) btn.current?.focus() }
  const choose = (o) => {
    if (!o || o.disabled) return
    close()
    if (String(o.value) !== String(value)) onChange(o.value)
  }

  useLayoutEffect(() => { if (open) place() }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const out = (e) => { if (!btn.current?.contains(e.target) && !list.current?.contains(e.target)) close(false) }
    const move = (e) => { if (list.current?.contains(e.target)) return; place() }
    document.addEventListener('pointerdown', out)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', move, true)
    if (canSearch) setTimeout(() => searchRef.current?.focus(), 0)
    return () => { document.removeEventListener('pointerdown', out); window.removeEventListener('resize', place); window.removeEventListener('scroll', move, true) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }) }, [active, open])
  useEffect(() => { if (open) setActive(shown.findIndex((o) => !o.disabled)) }, [query]) // eslint-disable-line react-hooks/exhaustive-deps

  const step = (d) => {
    if (!shown.length) return
    let i = active
    for (let n = 0; n < shown.length; n++) { i = (i + d + shown.length) % shown.length; if (!shown[i].disabled) break }
    setActive(i)
  }
  const typeahead = (ch) => {
    const now = Date.now()
    typed.current = { text: (now - typed.current.t < 700 ? typed.current.text : '') + ch.toLowerCase(), t: now }
    const i = shown.findIndex((o) => !o.disabled && String(o.label).toLowerCase().startsWith(typed.current.text))
    if (i >= 0) setActive(i)
    return i
  }
  const onKey = (e) => {
    const k = e.key
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(k)) { e.preventDefault(); openMenu() }
      else if (k.length === 1 && /\S/.test(k)) { const i = typeahead(k); if (i >= 0) choose(shown[i]) }
      return
    }
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
    else if (k === 'ArrowDown') { e.preventDefault(); step(1) }
    else if (k === 'ArrowUp') { e.preventDefault(); step(-1) }
    else if (k === 'Home') { e.preventDefault(); setActive(shown.findIndex((o) => !o.disabled)) }
    else if (k === 'End') { e.preventDefault(); setActive(shown.findLastIndex((o) => !o.disabled)) }
    else if (k === 'Enter' || (k === ' ' && !canSearch)) { e.preventDefault(); choose(shown[active]) }
    else if (k === 'Tab') close(false)
    else if (!canSearch && k.length === 1) typeahead(k)
  }

  const optId = (i) => `${uid}-o${i}`
  return (
    <>
      <button
        ref={btn} id={id} type="button" disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-label={ariaLabel} aria-controls={open ? `${uid}-list` : undefined}
        aria-activedescendant={open && !canSearch && active >= 0 ? optId(active) : undefined}
        onClick={() => (open ? close() : openMenu())} onKeyDown={onKey}
        className={clsx(
          'group inline-flex min-w-0 max-w-full items-center gap-2 border bg-white text-left text-ink shadow-[0_1px_2px_rgb(59_38_24/0.06)] transition-[border-color,box-shadow,background-color] duration-150',
          'hover:border-ink/30 hover:bg-[#fffdfa] focus-visible:outline-none focus-visible:border-brown focus-visible:ring-4 focus-visible:ring-brown/15',
          'disabled:cursor-not-allowed disabled:bg-mist/60 disabled:text-slate disabled:shadow-none',
          open ? 'border-brown ring-4 ring-brown/15' : invalid ? 'border-bad' : 'border-line',
          SIZES[size], full ? 'w-full' : 'w-auto', className,
        )}
      >
        {selected?.icon && <span className="flex shrink-0 items-center">{selected.icon}</span>}
        {selected?.dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: selected.dot }} />}
        <span className={clsx('min-w-0 flex-1 truncate', !selected && 'text-slate')}>{selected ? selected.label : placeholder}</span>
        <ChevronDown className={clsx('h-4 w-4 shrink-0 text-slate transition-transform duration-200 group-hover:text-ink', open && 'rotate-180 text-brown')} aria-hidden />
      </button>
      {open && pos && createPortal(
        <div
          ref={list} onKeyDown={onKey}
          className={clsx('fixed z-[200] flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-float ring-1 ring-black/[0.02]', pos.up ? 'origin-bottom' : 'origin-top', 'animate-[selpop_.16s_cubic-bezier(.2,.7,.2,1)]')}
          style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxH }}
        >
          {canSearch && (
            <div className="border-b border-line p-2">
              <label className="flex h-9 items-center gap-2 rounded-lg bg-mist/70 px-2.5 text-sm focus-within:ring-2 focus-within:ring-brown/25">
                <Search className="h-4 w-4 shrink-0 text-slate" aria-hidden />
                <input
                  ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…"
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate/80" aria-label="Search options"
                  role="combobox" aria-expanded="true" aria-controls={`${uid}-list`} aria-activedescendant={active >= 0 ? optId(active) : undefined}
                />
              </label>
            </div>
          )}
          <ul id={`${uid}-list`} role="listbox" aria-label={ariaLabel} tabIndex={-1} className="flex-1 overflow-y-auto overscroll-contain p-1.5">
            {shown.map((o, i) => {
              const on = String(o.value) === String(value)
              return (
                <li
                  key={String(o.value)} id={optId(i)} data-i={i} role="option" aria-selected={on} aria-disabled={o.disabled || undefined}
                  onPointerMove={() => !o.disabled && active !== i && setActive(i)}
                  onClick={() => choose(o)}
                  className={clsx(
                    'flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                    o.disabled ? 'cursor-not-allowed opacity-45' : i === active ? 'bg-gold-light text-ink' : 'text-ink',
                    on && 'font-semibold',
                  )}
                >
                  {o.icon && <span className="flex shrink-0 items-center">{o.icon}</span>}
                  {o.dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: o.dot }} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{o.label}</span>
                    {o.hint && <span className="block truncate text-xs font-normal text-slate">{o.hint}</span>}
                  </span>
                  <Check className={clsx('h-4 w-4 shrink-0 text-brown', on ? 'opacity-100' : 'opacity-0')} aria-hidden />
                </li>
              )
            })}
            {!shown.length && <li className="px-3 py-6 text-center text-sm text-slate">No matches</li>}
          </ul>
        </div>,
        document.body,
      )}
    </>
  )
}
