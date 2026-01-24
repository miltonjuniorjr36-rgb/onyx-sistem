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
} from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { cn } from '@/lib/utils'

export function AppSidebar() {
  const location = useLocation()
  const { recentOrders } = useOrderStore()
  const { currentUser } = useUserStore()
  const { state } = useSidebar()
  const isCollapsed = state === 'collapsed'

  const isAdmin = currentUser?.role === 'Admin'

  const navItems = [
    { label: 'Dashboard / Orders', icon: Home, path: '/orders-amount' },
    { label: 'Reports', icon: BarChart3, path: '/orders-amount/reports' },
    { label: 'Products', icon: Package, path: '/products' },
  ]

  const adminItems = [
    { label: 'User Management', icon: Users, path: '/users' },
    { label: 'Activity Logs', icon: ShieldAlert, path: '/logs' },
  ]

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 flex items-center justify-center border-b px-4">
        <div
          className={cn(
            'flex items-center gap-2 font-bold text-xl overflow-hidden transition-all duration-300',
            isCollapsed ? 'w-0 opacity-0' : 'w-full opacity-100',
          )}
        >
          <span className="text-primary">ONYX</span>
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            Order System
          </span>
        </div>
        {isCollapsed && <span className="text-primary font-bold">O</span>}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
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

        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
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

        {recentOrders.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Quick Access</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recentOrders.map((order) => (
                  <SidebarMenuItem key={order.id}>
                    <SidebarMenuButton asChild tooltip={order.customer_name}>
                      <Link to={`/orders-amount/${order.id}`}>
                        <Clock className="text-muted-foreground" />
                        <span className="truncate">{order.customer_name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
