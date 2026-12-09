import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Check, FlaskConical, Flag, Languages, Lock, Smartphone, UserX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Container from '@/components/common/Container'
import PageHeader from '@/components/common/PageHeader'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function AboutPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('about.title'))
  const steps = ['find', 'choose', 'download'] as const
  const dataPoints = t('about.data.points', { returnObjects: true }) as string[]
  const facts = [
    { icon: UserX, label: t('about.facts.noAccount') },
    { icon: Check, label: t('about.facts.free') },
    { icon: Languages, label: t('about.facts.languages') },
    { icon: Smartphone, label: t('about.facts.mobile') },
  ]

  return (
    <>
      <PageHeader breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: t('about.title') }]} title={t('about.title')} description={t('about.description')} />
      <Container className="py-10 sm:py-14">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-16">
          <div className="max-w-3xl space-y-14">
            <section aria-labelledby="about-how">
              <h2 id="about-how" className="text-xl font-semibold ltr:tracking-tight">
                {t('about.how.title')}
              </h2>
              <ol className="mt-5 grid gap-3 sm:grid-cols-3">
                {steps.map((step, i) => (
                  <li key={step} className="rounded-xl border bg-card p-5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-brand-soft text-sm font-semibold text-brand">{i + 1}</span>
                    <h3 className="mt-4 font-semibold">{t(`about.how.${step}.title`)}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground text-pretty">{t(`about.how.${step}.body`)}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section id="data" aria-labelledby="about-data" className="scroll-mt-24">
              <h2 id="about-data" className="text-xl font-semibold ltr:tracking-tight">
                {t('about.data.title')}
              </h2>
              <div className="mt-5 flex gap-3 rounded-xl border border-warning/25 bg-warning-soft/60 p-5">
                <FlaskConical className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
                <p className="text-sm text-foreground/90 text-pretty">{t('about.data.lead')}</p>
              </div>
              <ul className="mt-5 space-y-3">
                {dataPoints.map((point) => (
                  <li key={point} className="flex gap-3 text-sm text-muted-foreground">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" aria-hidden />
                    <span className="text-pretty">{point}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section id="privacy" aria-labelledby="about-privacy" className="scroll-mt-24">
              <h2 id="about-privacy" className="flex items-center gap-2 text-xl font-semibold ltr:tracking-tight">
                <Lock className="size-5 text-muted-foreground" aria-hidden />
                {t('about.privacy.title')}
              </h2>
              <p className="mt-3 text-muted-foreground text-pretty">{t('about.privacy.body')}</p>
            </section>

            <section id="contribute" aria-labelledby="about-contribute" className="scroll-mt-24">
              <h2 id="about-contribute" className="flex items-center gap-2 text-xl font-semibold ltr:tracking-tight">
                <Flag className="size-5 text-muted-foreground" aria-hidden />
                {t('about.contribute.title')}
              </h2>
              <p className="mt-3 text-muted-foreground text-pretty">{t('about.contribute.body')}</p>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border bg-card p-5">
              <h2 className="text-sm font-semibold">{t('about.facts.title')}</h2>
              <ul className="mt-4 space-y-3">
                {facts.map((fact) => (
                  <li key={fact.label} className="flex items-center gap-3 text-sm">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <fact.icon className="size-4" aria-hidden />
                    </span>
                    {fact.label}
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-5 w-full">
                <Link to="/exams">{t('home.ctaBrowse')}</Link>
              </Button>
            </div>
          </aside>
        </div>
      </Container>
    </>
  )
}
