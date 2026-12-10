import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import RootLayout from '@/components/layout/RootLayout'
import PublicLayout from '@/components/layout/PublicLayout'
import HomePage from '@/pages/HomePage'
import ApiBrowsePage from '@/pages/ApiBrowsePage'
import ApiExamDetailPage from '@/pages/ApiExamDetailPage'
import FieldsPage from '@/pages/FieldsPage'
import FieldPage from '@/pages/FieldPage'
import LegacySpecializationRedirect from '@/pages/LegacySpecializationRedirect'
import SpecializationPage from '@/pages/SpecializationPage'
import SubjectPage from '@/pages/SubjectPage'
import UniversitiesPage from '@/pages/UniversitiesPage'
import AboutPage from '@/pages/AboutPage'
import NotFoundPage from '@/pages/NotFoundPage'
import RouteError from '@/pages/RouteError'

// The admin area is split into its own chunks so students never download it.
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'))
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminOverviewPage = lazy(() => import('@/pages/admin/AdminOverviewPage'))
const AdminDocumentsPage = lazy(() => import('@/pages/admin/AdminDocumentsPage'))
const AdminDocumentFormPage = lazy(() => import('@/pages/admin/AdminDocumentFormPage'))
const AdminCatalogPage = lazy(() => import('@/pages/admin/AdminCatalogPage'))
const AdminReportsPage = lazy(() => import('@/pages/admin/AdminReportsPage'))

const withSuspense = (node: ReactNode) => <Suspense fallback={null}>{node}</Suspense>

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
            { path: 'exams/:examId', element: <ApiExamDetailPage /> },
            { path: 'fields', element: <FieldsPage /> },
            { path: 'fields/:fieldSlug', element: <FieldPage /> },
            { path: 'fields/:fieldSlug/:specSlug', element: <SpecializationPage /> },
            { path: 'fields/:fieldSlug/:specSlug/:subjectSlug', element: <SubjectPage /> },
            { path: 'specializations', element: <Navigate to="/fields" replace /> },
            { path: 'specializations/:specSlug', element: <LegacySpecializationRedirect /> },
            { path: 'specializations/:specSlug/:subjectSlug', element: <LegacySpecializationRedirect /> },
            { path: 'universities', element: <UniversitiesPage /> },
            { path: 'about', element: <AboutPage /> },
            { path: '*', element: <NotFoundPage /> },
          ],
        },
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
  { basename },
)
