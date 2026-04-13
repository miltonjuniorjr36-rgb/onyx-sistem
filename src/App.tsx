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
import InvoiceList from './pages/invoices/InvoiceList'
import InvoiceForm from './pages/invoices/InvoiceForm'
import InvoiceDetail from './pages/invoices/InvoiceDetail'
import FinancialReports from './pages/reports/FinancialReports'
import Login from './pages/auth/Login'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import Index from './pages/Index'
import ProtectedRoute from './components/ProtectedRoute'
import { LanguageProvider } from '@/contexts/LanguageContext'
import { AuthProvider } from '@/contexts/AuthContext'
import { ErrorBoundary } from '@/components/ErrorBoundary'

const App = () => (
  <ErrorBoundary>
    <AuthProvider>
      <BrowserRouter
        future={{ v7_startTransition: false, v7_relativeSplatPath: false }}
      >
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Protected Routes Wrapper */}
              <Route element={<ProtectedRoute />}>
                <Route
                  element={
                    <ErrorBoundary>
                      <Layout />
                    </ErrorBoundary>
                  }
                >
                  <Route path="/" element={<Index />} />

                  {/* Orders Routes */}
                  <Route
                    path="/orders-amount"
                    element={
                      <ProtectedRoute requiredPermission="orders.view">
                        <ErrorBoundary>
                          <OrdersList />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders-amount/new"
                    element={
                      <ProtectedRoute requiredPermission="orders.create">
                        <ErrorBoundary>
                          <OrderForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders-amount/reports"
                    element={
                      <ProtectedRoute requiredPermission="reports.view">
                        <ErrorBoundary>
                          <OrderReports />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders-amount/:customer_invoice"
                    element={
                      <ProtectedRoute requiredPermission="orders.view">
                        <ErrorBoundary>
                          <OrderDetail />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders-amount/:id/edit"
                    element={
                      <ProtectedRoute requiredPermission="orders.edit">
                        <ErrorBoundary>
                          <OrderForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />

                  {/* Customers Routes */}
                  <Route
                    path="/customers"
                    element={
                      <ProtectedRoute requiredPermission="customers.view">
                        <ErrorBoundary>
                          <CustomerList />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customers/new"
                    element={
                      <ProtectedRoute requiredPermission="customers.create">
                        <ErrorBoundary>
                          <CustomerForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customers/reports"
                    element={
                      <ProtectedRoute requiredPermission="reports.view">
                        <ErrorBoundary>
                          <CustomerReports />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customers/:id"
                    element={
                      <ProtectedRoute requiredPermission="customers.view">
                        <ErrorBoundary>
                          <CustomerDetail />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/customers/:id/edit"
                    element={
                      <ProtectedRoute requiredPermission="customers.edit">
                        <ErrorBoundary>
                          <CustomerForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />

                  {/* Expenses Routes */}
                  <Route
                    path="/expenses"
                    element={
                      <ProtectedRoute requiredPermission="reports.view">
                        <ErrorBoundary>
                          <ExpensesList />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/expenses/new"
                    element={
                      <ProtectedRoute requiredPermission="reports.view">
                        <ErrorBoundary>
                          <ExpenseForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/expenses/:id/edit"
                    element={
                      <ProtectedRoute requiredPermission="reports.view">
                        <ErrorBoundary>
                          <ExpenseForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />

                  {/* Product Routes */}
                  <Route
                    path="/products"
                    element={
                      <ProtectedRoute requiredPermission="products.view">
                        <ErrorBoundary>
                          <ProductCategories />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/products/:categoryId"
                    element={
                      <ProtectedRoute requiredPermission="products.view">
                        <ErrorBoundary>
                          <CategoryDetail />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />

                  {/* Invoice Routes */}
                  <Route
                    path="/invoices"
                    element={
                      <ProtectedRoute requiredPermission="invoices.view">
                        <ErrorBoundary>
                          <InvoiceList />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/invoices/new"
                    element={
                      <ProtectedRoute requiredPermission="invoices.create">
                        <ErrorBoundary>
                          <InvoiceForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/invoices/:id"
                    element={
                      <ProtectedRoute requiredPermission="invoices.view">
                        <ErrorBoundary>
                          <InvoiceDetail />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/invoices/:id/edit"
                    element={
                      <ProtectedRoute requiredPermission="invoices.edit">
                        <ErrorBoundary>
                          <InvoiceForm />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />

                  {/* Financial Reports */}
                  <Route
                    path="/reports/financial"
                    element={
                      <ProtectedRoute requiredPermission="reports.financial">
                        <ErrorBoundary>
                          <FinancialReports />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Routes */}
                  <Route
                    path="/users"
                    element={
                      <ProtectedRoute requiredPermission="admin.users">
                        <ErrorBoundary>
                          <UserManagement />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/logs"
                    element={
                      <ProtectedRoute requiredPermission="admin.logs">
                        <ErrorBoundary>
                          <ActivityLogs />
                        </ErrorBoundary>
                      </ProtectedRoute>
                    }
                  />
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </TooltipProvider>
        </LanguageProvider>
      </BrowserRouter>
    </AuthProvider>
  </ErrorBoundary>
)

export default App
