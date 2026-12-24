import { useEffect, useRef, useState } from 'react'

export default function Countdown({ target, label, hideWhenDone = false, onElapsed }) {
  const [now, setNow] = useState(Date.now)
  const callback = useRef(onElapsed)

  useEffect(() => {
    callback.current = onElapsed
  })

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const diff = Math.max(0, new Date(target).getTime() - now)
  const elapsed = diff === 0

  // When the time arrives, ask the server if the jar is open (and keep asking until it is)
  useEffect(() => {
    if (!elapsed) return
    callback.current?.()
    const id = setInterval(() => callback.current?.(), 5000)
    return () => clearInterval(id)
  }, [elapsed])

  if (elapsed && hideWhenDone) return null

  const s = Math.floor(diff / 1000)
  const units = [
    ['days', Math.floor(s / 86400)],
    ['hours', Math.floor((s % 86400) / 3600)],
    ['minutes', Math.floor((s % 3600) / 60)],
    ['seconds', s % 60],
  ]

  return (
    <div className="countdown-wrap">
      {label && <span className="week">{label}</span>}
      <div className="countdown" role="timer">
        {units.map(([name, value]) => (
          <div className="tick" key={name}>
            <span className="tick-num" key={value}>
              {String(value).padStart(2, '0')}
            </span>
            <span className="tick-label">{name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
