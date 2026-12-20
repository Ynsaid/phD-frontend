import { useLocation } from 'react-router'
import { shouldNoIndexRoute } from '@/lib/indexing-policy'
import { useNoIndex } from '@/hooks/useNoIndex'

export default function RouteIndexing() {
  const { pathname, search } = useLocation()
  useNoIndex(shouldNoIndexRoute(pathname, search))
  return null
}
