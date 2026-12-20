import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LoaderCircle } from 'lucide-react'
import RootLayout from '@/components/layout/RootLayout'
import PublicLayout from '@/components/layout/PublicLayout'
import HomePage from '@/pages/HomePage'
import ApiBrowsePage from '@/pages/ApiBrowsePage'
import NotFoundPage from '@/pages/NotFoundPage'
import RouteError from '@/pages/RouteError'

// Keep the two main entry routes eager so their layout is available immediately.
// Load the remaining public routes only on navigation.
const ApiExamDetailPage = lazy(() => import('@/pages/ApiExamDetailPage'))
const FieldsPage = lazy(() => import('@/pages/FieldsPage'))
const FieldPage = lazy(() => import('@/pages/FieldPage'))
const LegacySpecializationRedirect = lazy(() => import('@/pages/LegacySpecializationRedirect'))
const SpecializationPage = lazy(() => import('@/pages/SpecializationPage'))
const SubjectPage = lazy(() => import('@/pages/SubjectPage'))
const UniversitiesPage = lazy(() => import('@/pages/UniversitiesPage'))
const AboutPage = lazy(() => import('@/pages/AboutPage'))

// The admin area is split into its own chunks so students never download it.
const AdminAuthLayout = lazy(() => import('@/pages/admin/AdminAuthLayout'))
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'))
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminOverviewPage = lazy(() => import('@/pages/admin/AdminOverviewPage'))
const AdminDocumentsPage = lazy(() => import('@/pages/admin/AdminDocumentsPage'))
const AdminDocumentFormPage = lazy(() => import('@/pages/admin/AdminDocumentFormPage'))
const AdminCatalogPage = lazy(() => import('@/pages/admin/AdminCatalogPage'))
const AdminReportsPage = lazy(() => import('@/pages/admin/AdminReportsPage'))

function RouteLoading() {
  const { t } = useTranslation()

  return (
    <div
      role="status"
      className="flex min-h-48 items-center justify-center gap-2 px-4 py-12 text-sm text-muted-foreground"
    >
      <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span>{t('common.loading', { defaultValue: 'Loading…' })}</span>
    </div>
  )
}

const withSuspense = (node: ReactNode) => (
  <Suspense fallback={<RouteLoading />}>{node}</Suspense>
)

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

export const router = createBrowserRouter(
  [
    {
      element: <RootLayout />,
      errorElement: <RouteError />,
      children: [
        {
          path: '/',
          element: <PublicLayout />,
          children: [
            { index: true, element: <HomePage /> },
            { path: 'exams', element: <ApiBrowsePage /> },
            { path: 'exams/:examId', element: withSuspense(<ApiExamDetailPage />) },
            { path: 'fields', element: withSuspense(<FieldsPage />) },
            { path: 'fields/:fieldSlug', element: withSuspense(<FieldPage />) },
            { path: 'fields/:fieldSlug/:specSlug', element: withSuspense(<SpecializationPage />) },
            { path: 'fields/:fieldSlug/:specSlug/:subjectSlug', element: withSuspense(<SubjectPage />) },
            { path: 'specializations', element: <Navigate to="/fields" replace /> },
            { path: 'specializations/:specSlug', element: withSuspense(<LegacySpecializationRedirect />) },
            { path: 'specializations/:specSlug/:subjectSlug', element: withSuspense(<LegacySpecializationRedirect />) },
            { path: 'universities', element: withSuspense(<UniversitiesPage />) },
            { path: 'about', element: withSuspense(<AboutPage />) },
            { path: '*', element: <NotFoundPage /> },
          ],
        },
        {
          element: withSuspense(<AdminAuthLayout />),
          children: [
            { path: 'admin/login', element: withSuspense(<AdminLoginPage />) },
            {
              path: 'admin',
              element: withSuspense(<AdminLayout />),
              children: [
                { index: true, element: <AdminOverviewPage /> },
                { path: 'documents', element: <AdminDocumentsPage /> },
                { path: 'documents/new', element: <AdminDocumentFormPage /> },
                { path: 'documents/:examId/edit', element: <AdminDocumentFormPage /> },
                { path: 'catalog', element: <AdminCatalogPage /> },
                { path: 'reports', element: <AdminReportsPage /> },
              ],
            },
          ],
        },
      ],
    },
  ],
  { basename },
)
