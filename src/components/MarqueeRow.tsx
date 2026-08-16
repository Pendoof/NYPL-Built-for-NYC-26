import { useEffect, useRef, useState, type ReactNode } from 'react'

// Lays the children out as a row of fixed-width cards. If the row is wider than its container
// (multiple comments that don't fit), it becomes a marquee that scrolls the whole block to the
// left. Duplicated content makes the loop seamless.
export function MarqueeRow({ children, duration = 24 }: { children: ReactNode; duration?: number }) {
  const [overflowing, setOverflowing] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const row = rowRef.current
    if (!wrap || !row) return
    const measure = () => {
      const gap = 12
      const total =
        [...row.children].reduce((a, c) => a + (c as HTMLElement).offsetWidth, 0) +
        (row.children.length - 1) * gap
      setOverflowing(total > wrap.clientWidth + 1)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={wrapRef} className="overflow-hidden">
      <div
        ref={rowRef}
        className={`flex gap-3 ${overflowing ? 'marquee-cards' : ''}`}
        style={overflowing ? { animationDuration: `${duration}s` } : undefined}
      >
        {children}
        {overflowing && (
          <div className="flex shrink-0 gap-3" aria-hidden="true">
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
