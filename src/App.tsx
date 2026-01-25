/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import NotFound from './pages/NotFound'
import Layout from './components/Layout'
import OrdersList from './pages/orders/OrdersList'
import OrderDetail from './pages/orders/OrderDetail'
import OrderForm from './pages/orders/OrderForm'
import OrderReports from './pages/orders/OrderReports'
import ProductCategories from './pages/products/ProductCategories'
import CategoryDetail from './pages/products/CategoryDetail'
import UserManagement from './pages/users/UserManagement'
import ActivityLogs from './pages/admin/ActivityLogs'
import CustomerList from './pages/customers/CustomerList'
import CustomerForm from './pages/customers/CustomerForm'
import CustomerDetail from './pages/customers/CustomerDetail'
import CustomerReports from './pages/customers/CustomerReports'
import ExpensesList from './pages/expenses/ExpensesList'
import ExpenseForm from './pages/expenses/ExpenseForm'
import { LanguageProvider } from '@/contexts/LanguageContext'

const App = () => (
  <BrowserRouter
    future={{ v7_startTransition: false, v7_relativeSplatPath: false }}
  >
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Routes>
          <Route element={<Layout />}>
            <Route
              path="/"
              element={<Navigate to="/orders-amount" replace />}
            />

            {/* Orders Routes */}
            <Route path="/orders-amount" element={<OrdersList />} />
            <Route path="/orders-amount/new" element={<OrderForm />} />
            <Route path="/orders-amount/reports" element={<OrderReports />} />
            <Route
              path="/orders-amount/:customer_invoice"
              element={<OrderDetail />}
            />
            <Route path="/orders-amount/:id/edit" element={<OrderForm />} />

            {/* Customers Routes */}
            <Route path="/customers" element={<CustomerList />} />
            <Route path="/customers/new" element={<CustomerForm />} />
            <Route path="/customers/reports" element={<CustomerReports />} />
            <Route path="/customers/:id" element={<CustomerDetail />} />
            <Route path="/customers/:id/edit" element={<CustomerForm />} />

            {/* Expenses Routes */}
            <Route path="/expenses" element={<ExpensesList />} />
            <Route path="/expenses/new" element={<ExpenseForm />} />
            <Route path="/expenses/:id/edit" element={<ExpenseForm />} />

            {/* Product Routes */}
            <Route path="/products" element={<ProductCategories />} />
            <Route path="/products/:categoryId" element={<CategoryDetail />} />

            {/* Admin Routes */}
            <Route path="/users" element={<UserManagement />} />
            <Route path="/logs" element={<ActivityLogs />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </LanguageProvider>
  </BrowserRouter>
)

export default App
