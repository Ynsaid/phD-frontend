import { useLang } from '@/hooks/useLocale'
import type { AdminExamSort, ApiExamStatus } from '@/api/types'

const copy = {
  en: {
    total: 'All documents', draft: 'Drafts', published: 'Published', archived: 'Archived',
    sort: 'Sort by', newest: 'Recently added', oldest: 'Oldest added',
    yearDesc: 'Academic year: newest', yearAsc: 'Academic year: oldest',
    downloadsDesc: 'Most downloaded', downloadsAsc: 'Least downloaded',
    downloads: 'Downloads', added: 'Added on', downloadHint: 'Download links issued; exam and solution combined. Previews excluded.',
  },
  fr: {
    total: 'Tous les documents', draft: 'Brouillons', published: 'Publiés', archived: 'Archivés',
    sort: 'Trier par', newest: 'Ajouts récents', oldest: 'Ajouts anciens',
    yearDesc: 'Année universitaire : récente', yearAsc: 'Année universitaire : ancienne',
    downloadsDesc: 'Les plus téléchargés', downloadsAsc: 'Les moins téléchargés',
    downloads: 'Téléchargements', added: 'Date d’ajout', downloadHint: 'Liens de téléchargement délivrés (sujet et corrigé). Aperçus exclus.',
  },
  ar: {
    total: 'كل المواضيع', draft: 'المسودات', published: 'المنشورة', archived: 'المؤرشفة',
    sort: 'الترتيب حسب', newest: 'الأحدث إضافة', oldest: 'الأقدم إضافة',
    yearDesc: 'السنة الجامعية: الأحدث', yearAsc: 'السنة الجامعية: الأقدم',
    downloadsDesc: 'الأكثر تحميلًا', downloadsAsc: 'الأقل تحميلًا',
    downloads: 'التحميلات', added: 'تاريخ الإضافة', downloadHint: 'عدد روابط التحميل الصادرة للموضوع وتصحيحه، دون المعاينات.',
  },
} as const

export function useDocumentListPresentation() {
  const lang = useLang()
  const labels = copy[lang]
  const numbers = new Intl.NumberFormat(lang)
  const dates = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' })
  return {
    labels,
    number: (value: number | undefined) =>
      typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? numbers.format(value) : '—',
    date: (value: string) => {
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? '—' : dates.format(date)
    },
  }
}

type StatusFilter = ApiExamStatus | ''
type StatusCounts = Record<ApiExamStatus, number>
export function DocumentStats({ counts, active, disabled, onSelect }: {
  counts?: StatusCounts
  active: StatusFilter
  disabled: boolean
  onSelect: (value: StatusFilter) => void
}) {
  const { labels, number } = useDocumentListPresentation()
  const total = counts && (counts.DRAFT + counts.PUBLISHED + counts.ARCHIVED)
  const items = [
    { status: '', label: labels.total, count: total },
    { status: 'DRAFT', label: labels.draft, count: counts?.DRAFT },
    { status: 'PUBLISHED', label: labels.published, count: counts?.PUBLISHED },
    { status: 'ARCHIVED', label: labels.archived, count: counts?.ARCHIVED },
  ] satisfies { status: StatusFilter; label: string; count: number | undefined }[]

  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {items.map(item => (
      <button key={item.status || 'all'} type="button" disabled={disabled}
        aria-pressed={active === item.status} onClick={() => onSelect(item.status)}
        className={
          'rounded-xl border bg-card p-4 text-start transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 ' +
          (active === item.status ? 'border-primary/60 bg-primary/5' : 'hover:border-foreground/25 hover:bg-muted/30')
        }>
        <span className="block text-xs font-medium text-muted-foreground">{item.label}</span>
        <span className="mt-2 block text-2xl font-semibold tabular-nums">{number(item.count)}</span>
      </button>
    ))}
  </div>
}

export function DocumentSort({ value, disabled, onChange }: {
  value: AdminExamSort
  disabled: boolean
  onChange: (value: AdminExamSort) => void
}) {
  const { labels } = useDocumentListPresentation()
  const options = [
    ['NEWEST', labels.newest],
    ['OLDEST', labels.oldest],
    ['YEAR_DESC', labels.yearDesc],
    ['YEAR_ASC', labels.yearAsc],
    ['DOWNLOADS_DESC', labels.downloadsDesc],
    ['DOWNLOADS_ASC', labels.downloadsAsc],
  ] satisfies [AdminExamSort, string][]

  return <div className="flex w-full flex-wrap items-center gap-2 sm:ms-auto sm:w-auto">
    <label className="shrink-0 text-sm text-muted-foreground" htmlFor="document-sort">{labels.sort}</label>
    <select id="document-sort" value={value} disabled={disabled}
      className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm disabled:opacity-60 sm:min-w-48 sm:flex-none"
      onChange={event => {
        const next = options.find(([key]) => key === event.target.value)?.[0]
        if (next) onChange(next)
      }}>
      {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
  </div>
}
