import { FileText } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function PdfFileIcon({ className, size = 'md' }: { className?: string; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-lg border border-pdf/15 bg-pdf-soft text-pdf',
        size === 'md' ? 'size-11 [&>svg]:size-5' : 'size-9 [&>svg]:size-4',
        className,
      )}
    >
      <FileText />
      <span className="absolute -bottom-1.5 rounded-[4px] bg-pdf px-1 text-[9px] font-bold leading-[13px] text-white dark:text-[#1d0e0d]">PDF</span>
    </span>
  )
}
