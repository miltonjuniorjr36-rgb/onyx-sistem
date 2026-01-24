import { Outlet } from 'react-router-dom'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/AppSidebar'
import { Header } from '@/components/Header'
import { OrderProvider } from '@/stores/orderStore'
import { Toaster } from '@/components/ui/sonner'

export default function Layout() {
  return (
    <OrderProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <Header />
          <main className="flex-1 overflow-auto bg-[#F9F9F9] p-4 md:p-6">
            <Outlet />
          </main>
        </SidebarInset>
        <Toaster />
      </SidebarProvider>
    </OrderProvider>
  )
}
