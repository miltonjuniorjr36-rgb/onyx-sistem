import { Outlet } from 'react-router-dom'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/AppSidebar'
import { Header } from '@/components/Header'
import { OrderProvider } from '@/stores/orderStore'
import { ProductProvider } from '@/stores/productStore'
import { UserProvider } from '@/stores/userStore'
import { LogProvider } from '@/stores/logStore'
import { Toaster } from '@/components/ui/sonner'

export default function Layout() {
  return (
    <LogProvider>
      <UserProvider>
        <OrderProvider>
          <ProductProvider>
            <SidebarProvider>
              <AppSidebar />
              <SidebarInset>
                <Header />
                <main className="flex-1 overflow-auto bg-[#FAFAFA] dark:bg-zinc-950 p-4 md:p-8">
                  <Outlet />
                </main>
              </SidebarInset>
              <Toaster />
            </SidebarProvider>
          </ProductProvider>
        </OrderProvider>
      </UserProvider>
    </LogProvider>
  )
}
