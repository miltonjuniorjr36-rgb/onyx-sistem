import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { Link, useLocation } from 'react-router-dom'
import {
  Home,
  BarChart3,
  Clock,
  Package,
  Users,
  ShieldAlert,
  Briefcase,
  Receipt,
  LogOut,
  FileText,
  TrendingUp,
} from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { cn } from '@/lib/utils'

export function AppSidebar() {
  const location = useLocation()
  const { recentOrders } = useOrderStore()
  const { can, signOut, user } = useAuth()
  const { state } = useSidebar()
  const { t } = useLanguage()
  const isCollapsed = state === 'collapsed'

  const navItems = [
    {
      label: t('nav.dashboard'),
      icon: Home,
      path: '/orders-amount',
      permission: 'orders.view',
    },
    {
      label: t('nav.customers'),
      icon: Briefcase,
      path: '/customers',
      permission: 'customers.view',
    },
    {
      label: t('nav.expenses'),
      icon: Receipt,
      path: '/expenses',
      permission: 'reports.view',
    },
    {
      label: t('nav.reports'),
      icon: BarChart3,
      path: '/orders-amount/reports',
      permission: 'reports.view',
    },
    {
      label: t('nav.products'),
      icon: Package,
      path: '/products',
      permission: 'products.view',
    },
    {
      label: 'Invoices',
      icon: FileText,
      path: '/invoices',
      permission: 'invoices.view',
    },
    {
      label: 'Financial Report',
      icon: TrendingUp,
      path: '/reports/financial',
      permission: 'reports.financial',
    },
  ]

  const adminItems = [
    {
      label: t('nav.users'),
      icon: Users,
      path: '/users',
      permission: 'admin.users',
    },
    {
      label: t('nav.logs'),
      icon: ShieldAlert,
      path: '/logs',
      permission: 'admin.logs',
    },
  ]

  // Defensive check: Ensure can() is safe even if permissions aren't loaded yet
  const safeCan = (perm: string) => {
    try {
      return can(perm)
    } catch (e) {
      console.warn(`[AppSidebar] Permission check failed for ${perm}`, e)
      return false
    }
  }

  const filteredNavItems = navItems.filter((item) => safeCan(item.permission))
  const filteredAdminItems = adminItems.filter((item) =>
    safeCan(item.permission),
  )

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 flex items-center justify-center border-b px-4">
        <div
          className={cn(
            'flex items-center gap-2 font-bold text-xl overflow-hidden transition-all duration-300',
            isCollapsed ? 'w-0 opacity-0' : 'w-full opacity-100',
          )}
        >
          <span className="text-primary">{t('app.name')}</span>
        </div>
        {isCollapsed && <span className="text-primary font-bold">O</span>}
      </SidebarHeader>
      <SidebarContent>
        {user && filteredNavItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>{t('nav.main_menu')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredNavItems.map((item) => (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      asChild
                      isActive={location.pathname.startsWith(item.path)}
                      tooltip={item.label}
                    >
                      <Link to={item.path}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {user && filteredAdminItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>{t('nav.admin')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredAdminItems.map((item) => (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      asChild
                      isActive={location.pathname.startsWith(item.path)}
                      tooltip={item.label}
                    >
                      <Link to={item.path}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {user && recentOrders?.length > 0 && safeCan('orders.view') && (
          <SidebarGroup>
            <SidebarGroupLabel>{t('nav.quick_access')}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recentOrders.map((order) => (
                  <SidebarMenuItem key={order.id}>
                    <SidebarMenuButton
                      asChild
                      tooltip={order.customer_name || 'Order'}
                    >
                      <Link to={`/orders-amount/${order.id}`}>
                        <Clock className="text-muted-foreground" />
                        <span className="truncate">
                          {order.customer_name || 'Unknown'}
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <div className="mt-auto p-2 border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut} tooltip="Sign Out">
              <LogOut className="text-destructive" />
              <span className="text-destructive">Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </div>

      <SidebarRail />
    </Sidebar>
  )
}
