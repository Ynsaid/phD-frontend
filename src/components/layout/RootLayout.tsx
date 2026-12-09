import { useEffect, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { SearchDialogProvider } from '@/components/search/SearchDialogProvider'
import { ExamActionsProvider } from '@/components/exams/ExamActionsProvider'

/** Announces the new page title to screen readers after client-side navigation. */
function RouteAnnouncer() {
  const { pathname } = useLocation()
  const [message, setMessage] = useState('')
  useEffect(() => {
    const id = window.setTimeout(() => setMessage(document.title), 300)
    return () => window.clearTimeout(id)
  }, [pathname])
  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </div>
  )
}

export default function RootLayout() {
  return (
    <SearchDialogProvider>
      <ExamActionsProvider>
        <ScrollRestoration />
        <RouteAnnouncer />
        <Outlet />
      </ExamActionsProvider>
    </SearchDialogProvider>
  )
}
