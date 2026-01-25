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
import Login from './pages/auth/Login'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import ProtectedRoute from './components/ProtectedRoute'
import { LanguageProvider } from '@/contexts/LanguageContext'
import { AuthProvider } from '@/contexts/AuthContext'

const App = () => (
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

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route
                  path="/"
                  element={<Navigate to="/orders-amount" replace />}
                />

                {/* Orders Routes */}
                <Route
                  path="/orders-amount"
                  element={
                    <ProtectedRoute requiredPermission="orders.view">
                      <OrdersList />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders-amount/new"
                  element={
                    <ProtectedRoute requiredPermission="orders.create">
                      <OrderForm />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders-amount/reports"
                  element={
                    <ProtectedRoute requiredPermission="reports.view">
                      <OrderReports />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders-amount/:customer_invoice"
                  element={
                    <ProtectedRoute requiredPermission="orders.view">
                      <OrderDetail />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders-amount/:id/edit"
                  element={
                    <ProtectedRoute requiredPermission="orders.edit">
                      <OrderForm />
                    </ProtectedRoute>
                  }
                />

                {/* Customers Routes */}
                <Route
                  path="/customers"
                  element={
                    <ProtectedRoute requiredPermission="customers.view">
                      <CustomerList />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/customers/new"
                  element={
                    <ProtectedRoute requiredPermission="customers.create">
                      <CustomerForm />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/customers/reports"
                  element={
                    <ProtectedRoute requiredPermission="reports.view">
                      <CustomerReports />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/customers/:id"
                  element={
                    <ProtectedRoute requiredPermission="customers.view">
                      <CustomerDetail />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/customers/:id/edit"
                  element={
                    <ProtectedRoute requiredPermission="customers.edit">
                      <CustomerForm />
                    </ProtectedRoute>
                  }
                />

                {/* Expenses Routes */}
                <Route
                  path="/expenses"
                  element={
                    <ProtectedRoute requiredPermission="reports.view">
                      <ExpensesList />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/expenses/new"
                  element={
                    <ProtectedRoute requiredPermission="reports.view">
                      <ExpenseForm />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/expenses/:id/edit"
                  element={
                    <ProtectedRoute requiredPermission="reports.view">
                      <ExpenseForm />
                    </ProtectedRoute>
                  }
                />

                {/* Product Routes */}
                <Route
                  path="/products"
                  element={
                    <ProtectedRoute requiredPermission="products.view">
                      <ProductCategories />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/products/:categoryId"
                  element={
                    <ProtectedRoute requiredPermission="products.view">
                      <CategoryDetail />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Routes */}
                <Route
                  path="/users"
                  element={
                    <ProtectedRoute requiredPermission="admin.users">
                      <UserManagement />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/logs"
                  element={
                    <ProtectedRoute requiredPermission="admin.logs">
                      <ActivityLogs />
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
)

export default App
