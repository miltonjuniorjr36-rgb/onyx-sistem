import { useState } from 'react'
import useOrderStore from '@/stores/orderStore'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronRight, Download, Plus, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { OrderEntry } from '@/types'

// Helper to group orders
const groupOrders = (orders: OrderEntry[]) => {
  const groups: Record<string, OrderEntry[]> = {}
  orders.forEach((order) => {
    if (!groups[order.customer_invoice]) {
      groups[order.customer_invoice] = []
    }
    groups[order.customer_invoice].push(order)
  })
  return groups
}

export default function OrdersList() {
  const { orders } = useOrderStore()
  const groupedOrders = groupOrders(orders)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {},
  )

  const toggleGroup = (invoice: string) => {
    setExpandedGroups((prev) => ({ ...prev, [invoice]: !prev[invoice] }))
  }

  const exportCSV = () => {
    // Mock export
    alert('Exportando CSV...')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Pedidos (Valores)
          </h1>
          <p className="text-muted-foreground">
            Gerencie seus pagamentos e faturas.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1">
                <Filter className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Filtrar
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Filtrar por</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Status: Pago</DropdownMenuItem>
              <DropdownMenuItem>Status: Pendente</DropdownMenuItem>
              <DropdownMenuItem>Fornecedor</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1"
            onClick={exportCSV}
          >
            <Download className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
              Exportar
            </span>
          </Button>

          <Link to="/orders-amount/new">
            <Button
              size="sm"
              className="h-9 gap-1 bg-primary hover:bg-primary/90 text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Novo
              </span>
            </Button>
          </Link>
        </div>
      </div>

      <div className="rounded-md border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[50px]"></TableHead>
                <TableHead>No.</TableHead>
                <TableHead>Customer Name</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead className="text-right">Total USD</TableHead>
                <TableHead className="text-right">Total RMB</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.keys(groupedOrders).map((invoice) => {
                const group = groupedOrders[invoice]
                const isExpanded = expandedGroups[invoice]
                const totalUSD = group.reduce(
                  (acc, curr) => acc + curr.received_usd,
                  0,
                )
                const totalRMB = group.reduce(
                  (acc, curr) => acc + curr.received_rmb,
                  0,
                )
                const totalPaid = group.reduce(
                  (acc, curr) => acc + curr.pay_1_amount + curr.pay_2_amount,
                  0,
                )
                const totalBalance = group.reduce(
                  (acc, curr) => acc + curr.balance,
                  0,
                )
                const first = group[0]

                return (
                  <>
                    {/* Group Header Row */}
                    <TableRow
                      key={invoice}
                      className="cursor-pointer hover:bg-muted/30 font-medium"
                      onClick={() => toggleGroup(invoice)}
                    >
                      <TableCell>
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </TableCell>
                      <TableCell>{first.no}</TableCell>
                      <TableCell>{first.customer_name}</TableCell>
                      <TableCell>
                        <span className="font-semibold text-primary">
                          {invoice}
                        </span>
                        <Badge variant="outline" className="ml-2 text-[10px]">
                          {group.length} items
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        ${totalUSD.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        ¥{totalRMB.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        ¥{totalPaid.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        <span
                          className={cn(
                            totalBalance !== 0
                              ? 'text-red-600 font-bold'
                              : 'text-green-600',
                          )}
                        >
                          {totalBalance.toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Link
                          to={`/orders-amount/${invoice}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-full"
                          >
                            Detalhes
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Detail Rows */}
                    {isExpanded &&
                      group.map((order) => (
                        <TableRow
                          key={order.id}
                          className="bg-muted/10 text-sm"
                        >
                          <TableCell></TableCell>
                          <TableCell colSpan={8} className="p-0">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border-l-4 border-primary/20 ml-4 mb-2 bg-white rounded-r-md shadow-sm">
                              <div className="space-y-1">
                                <p className="text-xs text-muted-foreground">
                                  Recebido (USD/RMB)
                                </p>
                                <p className="font-mono">
                                  ${order.received_usd.toLocaleString()} / ¥
                                  {order.received_rmb.toLocaleString()}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Data: {order.received_date}
                                </p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs text-muted-foreground">
                                  Fornecedor
                                </p>
                                <p>{order.supplier_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  Fatura: {order.supplier_invoice}
                                </p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs text-muted-foreground">
                                  Pagamentos
                                </p>
                                <p className="font-mono">
                                  P1: {order.pay_1_amount} | P2:{' '}
                                  {order.pay_2_amount}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {order.paid_to_suppliers_date || '-'}
                                </p>
                              </div>
                              <div className="space-y-1">
                                <p className="text-xs text-muted-foreground">
                                  Observação
                                </p>
                                <p className="italic text-muted-foreground truncate">
                                  {order.remark || '-'}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                  </>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
