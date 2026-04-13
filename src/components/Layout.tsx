import { Outlet } from 'react-router-dom'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/AppSidebar'
import { Header } from '@/components/Header'
import { OrderProvider } from '@/stores/orderStore'
import { ProductProvider } from '@/stores/productStore'
import { UserProvider } from '@/stores/userStore'
import { CustomerProvider } from '@/stores/customerStore'
import { LogProvider } from '@/stores/logStore'
import { QuotationProvider } from '@/stores/quotationStore'
import { ExpenseProvider } from '@/stores/expenseStore'
import { InvoiceProvider } from '@/stores/invoiceStore'
import { Toaster } from '@/components/ui/sonner'

export default function Layout() {
  return (
    <LogProvider>
      <UserProvider>
        <OrderProvider>
          <CustomerProvider>
            <ProductProvider>
              <QuotationProvider>
                <ExpenseProvider>
                  <InvoiceProvider>
                    <SidebarProvider>
                      <AppSidebar />
                      <SidebarInset>
                        <Header />
                        <main className="flex-1 overflow-auto bg-background p-4 md:p-8">
                          <Outlet />
                        </main>
                      </SidebarInset>
                      <Toaster />
                    </SidebarProvider>
                  </InvoiceProvider>
                </ExpenseProvider>
              </QuotationProvider>
            </ProductProvider>
          </CustomerProvider>
        </OrderProvider>
      </UserProvider>
    </LogProvider>
  )
}
