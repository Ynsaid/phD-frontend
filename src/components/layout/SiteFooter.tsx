import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import Container from '@/components/common/Container'
import Logo from '@/components/common/Logo'
import { useSpecializations } from '@/hooks/queries/useCatalog'
import { getLocalizedName } from '@/lib/localization'
import { specializationPath } from '@/lib/catalog-routes'
import { useLang } from '@/hooks/useLocale'

export default function SiteFooter() {
  const { t } = useTranslation()
  const { data: specs = [] } = useSpecializations()
  const lang = useLang()
  const linkClass = 'text-sm text-muted-foreground transition-colors hover:text-foreground'

  return (
    <footer className="mt-20 border-t bg-muted/30">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm text-muted-foreground text-pretty">{t('footer.tagline')}</p>
        </div>
        {/* Explore, Specializations, Platform, Contact */}
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="text-sm font-semibold">
            {t('footer.explore')}
          </h2>
          <ul className="mt-3 grid gap-2.5">
            <li><Link className={linkClass} to="/exams">{t('nav.browse')}</Link></li>
            <li><Link className={linkClass} to="/fields">{t('apiPages.fields')}</Link></li>
            <li><Link className={linkClass} to="/universities">{t('nav.universities')}</Link></li>
            <li><Link className={linkClass} to="/exams?sort=recent">{t('footer.recent')}</Link></li>
          </ul>
        </nav>
        {/* Specializations */}
        <nav aria-labelledby="footer-specs">
          <h2 id="footer-specs" className="text-sm font-semibold">
            {t('nav.specializations')}
          </h2>
          <ul className="mt-3 grid gap-2.5">
            {specs.slice(0, 4).map((spec) => (
              <li key={spec.id}>
                <Link className={linkClass} to={specializationPath(spec.field.slug, spec.slug)}>
                  {getLocalizedName(spec, lang)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* Platform, Contact */}
        <nav aria-labelledby="footer-platform">
          <h2 id="footer-platform" className="text-sm font-semibold">
            {t('footer.platform')}
          </h2>
          <ul className="mt-3 grid gap-2.5">
            <li><Link className={linkClass} to="/about">{t('nav.about')}</Link></li>
            <li><Link className={linkClass} to="/about#data">{t('footer.dataNotice')}</Link></li>
            <li><Link className={linkClass} to="/about#contribute">{t('footer.contribute')}</Link></li>
          </ul>
        </nav>

        {/* Contact */  }
        <nav aria-labelledby="footer-contact">
          <h2 id="footer-contact" className="text-sm font-semibold">
            {t('footer.contact.title')}
          </h2>
          <ul className="mt-3 grid gap-2.5">
            <li><a className={linkClass} href="https://t.me/univdz24" target="_blank" rel="noopener noreferrer">
              {t('footer.contact.telegram')}
            </a></li>
            <li><a className={linkClass} href="https://www.facebook.com/yyyns.aid/" target="_blank" rel="noopener noreferrer">
              {t('footer.contact.facebook')}
            </a></li>
            <li><a className={linkClass} href="https://api.whatsapp.com/send/?phone=213795065655&text&type=phone_number&app_absent=0" target="_blank" rel="noopener noreferrer">
              {t('footer.contact.whatsapp')}
            </a></li>
          </ul>
        </nav>
      </Container>
      <div className="border-t">
        <Container className="flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PhD.dz · {t('footer.independent')}</p>
        </Container>
      </div>
    </footer>
  )
}
