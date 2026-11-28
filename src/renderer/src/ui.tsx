import { useState, type ReactNode } from 'react'

const paths = {
  edit: 'M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  trash: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  camera: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM9 2 7.17 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3.17L15 2H9z',
  search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} fill="currentColor" />
    </svg>
  )
}

export function IconButton(props: { icon: keyof typeof paths; title: string; onClick: () => void; tone?: string }) {
  return (
    <button className={`gel orb ${props.tone ?? ''}`} title={props.title} aria-label={props.title} onClick={props.onClick}>
      <Icon name={props.icon} />
    </button>
  )
}

/** Text with a pencil button; turns into an input. Enter/blur saves, Esc cancels. */
export function InlineEdit({ value, onSave, children }: { value: string; onSave: (v: string) => void; children?: ReactNode }) {
  const [draft, setDraft] = useState<string | null>(null)
  if (draft === null) {
    return (
      <span className="inline-edit">
        {children ?? value}
        <IconButton icon="edit" title="Renomear" onClick={() => setDraft(value)} />
      </span>
    )
  }
  const commit = () => {
    const t = draft.trim()
    if (t && t !== value) onSave(t)
    setDraft(null)
  }
  return (
    <input
      className="field inline"
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
        if (e.key === 'Escape') setDraft(null)
      }}
    />
  )
}

const bubbles = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  size: 14 + ((i * 23) % 46),
  delay: `${-((i * 7) % 24)}s`,
  dur: `${18 + ((i * 11) % 16)}s`,
}))

export function Background() {
  return (
    <div className="sky" aria-hidden="true">
      <div className="flare" />
      {bubbles.map((b, i) => (
        <span
          key={i}
          className="bubble"
          style={{ left: b.left, width: b.size, height: b.size, animationDelay: b.delay, animationDuration: b.dur }}
        />
      ))}
      <div className="hill back" />
      <div className="hill front" />
    </div>
  )
}
