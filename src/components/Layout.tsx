import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/AppSidebar'
import { Header } from '@/components/Header'
import { OrderProvider } from '@/stores/orderStore'
import { ProductProvider } from '@/stores/productStore'
import { UserProvider, useUserStore } from '@/stores/userStore'
import { CustomerProvider } from '@/stores/customerStore'
import { LogProvider } from '@/stores/logStore'
import { QuotationProvider } from '@/stores/quotationStore'
import { ExpenseProvider } from '@/stores/expenseStore'
import { Toaster } from '@/components/ui/sonner'
import { useEffect } from 'react'

function AccessControl() {
  const { currentUser } = useUserStore()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    // If user is 'Products Only', restrict access
    if (currentUser?.role === 'Products Only') {
      const allowedPaths = ['/products']
      const isAllowed = allowedPaths.some((path) =>
        location.pathname.startsWith(path),
      )

      // If path is not allowed (and not root which we will redirect), redirect to products
      if (!isAllowed && location.pathname !== '/') {
        navigate('/products', { replace: true })
      }

      // If root, specifically redirect to products instead of default orders
      if (location.pathname === '/') {
        navigate('/products', { replace: true })
      }
    }
  }, [currentUser, location, navigate])

  return null
}

export default function Layout() {
  return (
    <LogProvider>
      <UserProvider>
        <OrderProvider>
          <CustomerProvider>
            <ProductProvider>
              <QuotationProvider>
                <ExpenseProvider>
                  <SidebarProvider>
                    <AppSidebar />
                    <SidebarInset>
                      <Header />
                      <main className="flex-1 overflow-auto bg-[#FAFAFA] dark:bg-zinc-950 p-4 md:p-8">
                        <AccessControl />
                        <Outlet />
                      </main>
                    </SidebarInset>
                    <Toaster />
                  </SidebarProvider>
                </ExpenseProvider>
              </QuotationProvider>
            </ProductProvider>
          </CustomerProvider>
        </OrderProvider>
      </UserProvider>
    </LogProvider>
  )
}
