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
