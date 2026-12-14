import { useEffect } from 'react'
import { API_BASE_URL } from '@/api/client'

const VISIT_KEY = 'phd:visit-id:v1'
const RECORDED_KEY = 'phd:visit-recorded:v1'
let inFlight: Promise<void> | null = null

async function sendVisit(): Promise<void> {
  // If storage or secure randomness is unavailable, quietly skip analytics.
  // Public browsing must not depend on the analytics service.
  try {
    let visitId = sessionStorage.getItem(VISIT_KEY)
    if (!visitId) {
      visitId = crypto.randomUUID()
      sessionStorage.setItem(VISIT_KEY, visitId)
    }

    if (sessionStorage.getItem(RECORDED_KEY) === visitId) return

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 5000)

    try {
      const response = await fetch(`${API_BASE_URL}/analytics/visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitId }),
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      })

      if (response.status === 204) {
        sessionStorage.setItem(RECORDED_KEY, visitId)
      }
    } finally {
      window.clearTimeout(timeout)
    }
  } catch {
    // Analytics is best effort; do not interrupt the website.
  }
}

function trackVisit() {
  if (inFlight) return
  inFlight = sendVisit().finally(() => { inFlight = null })
}

export function useTrackSiteVisit() {
  useEffect(() => {
    trackVisit()
    window.addEventListener('online', trackVisit)
    return () => window.removeEventListener('online', trackVisit)
  }, [])
}
