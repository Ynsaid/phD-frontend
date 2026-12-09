import { useMemo, type ReactNode } from 'react'
import { highlightRanges } from '@/lib/text'

/** Marks normalized query matches without changing font metrics (keeps Arabic letters joined). */
export default function Highlight({ text, tokens }: { text: string; tokens: string[] }) {
  const ranges = useMemo(() => highlightRanges(text, tokens), [text, tokens])
  if (!ranges.length) return <>{text}</>
  const parts: ReactNode[] = []
  let last = 0
  ranges.forEach(([start, end], i) => {
    if (start > last) parts.push(text.slice(last, start))
    parts.push(
      <mark key={i} className="rounded-[3px] bg-brand-soft text-brand">
        {text.slice(start, end)}
      </mark>,
    )
    last = end
  })
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}
