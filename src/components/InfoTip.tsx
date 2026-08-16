import type { ReactNode } from 'react'

export function InfoTip({ title, children }: { title: string; children: ReactNode }) {
  return (
    <span className="group/tiptrigger relative inline-flex items-center">
      <span className="flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full bg-gray-300 text-[9px] font-bold text-white transition-colors group-hover/tiptrigger:bg-dept">
        i
      </span>
      <span className="pointer-events-none invisible absolute left-1/2 top-full z-20 mt-1 w-64 -translate-x-1/2 rounded-lg border border-line bg-card p-3 opacity-0 shadow-lg transition-opacity group-hover/tiptrigger:visible group-hover/tiptrigger:opacity-100">
        <span className="block text-xs font-bold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs text-gray-600">{children}</span>
      </span>
    </span>
  )
}