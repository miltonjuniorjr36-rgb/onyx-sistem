import { Link } from 'react-router-dom'
import {
  Plus,
  Filter,
  TrendingUp,
  TrendingDown,
  DollarSign,
} from 'lucide-react'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import useOrderStore from '@/stores/orderStore'

export default function OrdersList() {
  const { orders } = useOrderStore()

  // 1. Total To Receive (USD) = Sum of (Order.total_value - Sum(Order.payments))
  const totalReceivableUSD = orders.reduce((acc, o) => {
    const received = o.customer_payments.reduce((pAcc, p) => pAcc + p.amount, 0)
    return acc + (o.total_value - received)
  }, 0)

  // 2. Total Receivable in RMB - Not applicable as orders are now purely USD denominated for revenue.
  // We can track Total Paid Suppliers (RMB) instead.

  // Total Received USD (Cash In)
  const totalReceivedUSD = orders.reduce(
    (acc, o) =>
      acc + o.customer_payments.reduce((pAcc, p) => pAcc + p.amount, 0),
    0,
  )

  // Total Payables (Suppliers)
  const totalPayableRMB = orders.reduce(
    (acc, o) =>
      acc + o.suppliers.reduce((sAcc, s) => sAcc + s.total_payable, 0),
    0,
  )

  // Total Paid to Suppliers (RMB)
  const totalPaidSupplierRMB = orders.reduce(
    (acc, o) =>
      acc +
      o.suppliers.reduce((sAcc, s) => {
        return (
          sAcc +
          s.payments.reduce((pAcc, p) => {
            if (p.currency === 'RMB') return pAcc + p.amount
            return pAcc + p.amount * (p.exchange_rate || 7.2)
          }, 0)
        )
      }, 0),
    0,
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Dashboard & Pedidos
          </h1>
          <p className="text-muted-foreground">
            Visão geral financeira e gestão de importação.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/orders-amount/new">
            <Button size="sm" className="gap-1 shadow-md">
              <Plus className="h-4 w-4" /> Novo Pedido
            </Button>
          </Link>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              A Receber (Clientes)
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${totalReceivableUSD.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Pendente em contratos ativos
            </p>
            <div className="mt-2 text-xs text-green-600 font-medium">
              Já Recebido: ${totalReceivedUSD.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              A Pagar (Fornecedores)
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ¥{totalPayableRMB.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Total Comprometido</p>
            <div className="mt-2 text-xs text-red-600 font-medium">
              Pago: ¥{totalPaidSupplierRMB.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm bg-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-primary">
              Pedidos Ativos
            </CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {
                orders.filter(
                  (o) => o.status !== 'Finished' && o.status !== 'Paid Total',
                ).length
              }
            </div>
            <p className="text-xs text-primary/80">Em progresso</p>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      <div className="rounded-md border bg-card shadow-sm">
        <div className="p-4 border-b flex justify-between items-center bg-muted/30">
          <h3 className="font-semibold">Lista de Pedidos</h3>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1">
                <Filter className="h-3.5 w-3.5" />
                Filtrar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Pendentes</DropdownMenuItem>
              <DropdownMenuItem>Pagos</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ref / Data</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Valor Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Recebido</TableHead>
              <TableHead className="text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => {
              const totalReceived = order.customer_payments.reduce(
                (acc, p) => acc + p.amount,
                0,
              )
              const percent =
                order.total_value > 0
                  ? (totalReceived / order.total_value) * 100
                  : 0

              return (
                <TableRow
                  key={order.id}
                  className="cursor-pointer hover:bg-muted/50"
                >
                  <TableCell>
                    <div className="font-medium">{order.internal_id}</div>
                    <div className="text-xs text-muted-foreground">
                      {order.order_date}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {order.customer_name}
                  </TableCell>
                  <TableCell>{order.invoice_no}</TableCell>
                  <TableCell className="font-mono">
                    USD {order.total_value.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        order.status === 'Paid Total'
                          ? 'default'
                          : order.status === 'Paid Partial'
                            ? 'secondary'
                            : 'outline'
                      }
                    >
                      {order.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="w-full max-w-[100px] space-y-1">
                      <div className="text-xs font-medium">
                        {Math.round(percent)}%
                      </div>
                      <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link to={`/orders-amount/${order.id}`}>
                      <Button size="sm" variant="outline">
                        Detalhes
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
