export interface NavItem {
  to: string
  labelKey: string
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.home', end: true },
  { to: '/exams', labelKey: 'nav.browse' },
  { to: '/specializations', labelKey: 'nav.specializations' },
  { to: '/universities', labelKey: 'nav.universities' },
  { to: '/about', labelKey: 'nav.about' },
]
