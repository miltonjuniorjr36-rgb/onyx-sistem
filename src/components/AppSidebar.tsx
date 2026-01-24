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
import { Home, FileInput, BarChart3, Clock, Package } from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { cn } from '@/lib/utils'

export function AppSidebar() {
  const location = useLocation()
  const { recentOrders } = useOrderStore()
  const { state } = useSidebar()
  const isCollapsed = state === 'collapsed'

  const navItems = [
    { label: 'Pedidos', icon: Home, path: '/orders-amount' },
    { label: 'Importar', icon: FileInput, path: '/orders-amount/import' },
    { label: 'Relatórios', icon: BarChart3, path: '/orders-amount/reports' },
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
            Order Amount
          </span>
        </div>
        {isCollapsed && <span className="text-primary font-bold">O</span>}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.path}>
                  <SidebarMenuButton
                    asChild
                    isActive={
                      location.pathname === item.path ||
                      (item.path === '/orders-amount' &&
                        location.pathname === '/')
                    }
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

        {recentOrders.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>Recentes</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recentOrders.map((order) => (
                  <SidebarMenuItem key={order.id}>
                    <SidebarMenuButton asChild tooltip={order.customer_invoice}>
                      <Link to={`/orders-amount/${order.customer_invoice}`}>
                        <Clock className="text-muted-foreground" />
                        <span className="truncate">
                          {order.customer_invoice}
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
      <SidebarRail />
    </Sidebar>
  )
}
