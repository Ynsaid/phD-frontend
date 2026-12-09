import { BookOpen, BrainCircuit, ChartColumn, CodeXml, Cpu, Database, Layers, Network, ShieldCheck, Sigma, type LucideIcon } from 'lucide-react'
import type { SpecializationIcon } from '@/data/types'
import { cn } from '@/lib/utils'

export const SPEC_ICONS: Record<SpecializationIcon, LucideIcon> = {
  brain: BrainCircuit,
  shield: ShieldCheck,
  code: CodeXml,
  chart: ChartColumn,
  layers: Layers,
  network: Network,
  cpu: Cpu,
  database: Database,
  sigma: Sigma,
  book: BookOpen,
}

export default function SpecIcon({ icon, size = 'md', className }: { icon: SpecializationIcon; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const Icon = SPEC_ICONS[icon] ?? BookOpen
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg border border-brand/15 bg-brand-soft text-brand',
        size === 'sm' && 'size-8 [&_svg]:size-4',
        size === 'md' && 'size-10 [&_svg]:size-5',
        size === 'lg' && 'size-12 rounded-xl [&_svg]:size-6',
        className,
      )}
    >
      <Icon />
    </span>
  )
}
