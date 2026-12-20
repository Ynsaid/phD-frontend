import { Outlet } from 'react-router'
import { AdminAuthProvider } from '@/admin/AdminAuth'

export default function AdminAuthLayout() {
  return (
    <AdminAuthProvider>
      <Outlet />
    </AdminAuthProvider>
  )
}
