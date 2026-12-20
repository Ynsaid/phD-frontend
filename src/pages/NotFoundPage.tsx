import { useNoIndex } from '@/hooks/useNoIndex'
import { FileQuestion, Search } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import Container from '@/components/common/Container'
import EmptyState from '@/components/common/EmptyState'
import { useSearchDialog } from '@/components/search/SearchDialogProvider'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function NotFoundContent({ title, body }: { title?: string; body?: string }) {
  useNoIndex(true)

  const { t } = useTranslation()
  const { openSearch } = useSearchDialog()
  return (
    <Container className="py-16 sm:py-24">
      <EmptyState
        icon={FileQuestion}
        title={title ?? t('notFound.title')}
        description={body ?? t('notFound.body')}
        actions={
          <>
            <Button asChild>
              <Link to="/exams">{t('nav.browse')}</Link>
            </Button>
            <Button variant="outline" onClick={openSearch}>
              <Search />
              {t('search.open')}
            </Button>
            <Button asChild variant="ghost">
              <Link to="/">{t('nav.home')}</Link>
            </Button>
          </>
        }
      />
    </Container>
  )
}

export default function NotFoundPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('notFound.title'))
  return <NotFoundContent />
}
