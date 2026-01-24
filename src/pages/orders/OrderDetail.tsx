import { useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import useOrderStore from '@/stores/orderStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function OrderDetail() {
  const { customer_invoice } = useParams<{ customer_invoice: string }>()
  const { getOrdersByInvoice, addToRecent, deleteOrder } = useOrderStore()
  const navigate = useNavigate()

  const orders = getOrdersByInvoice(customer_invoice || '')

  useEffect(() => {
    if (orders.length > 0) {
      addToRecent(orders[0].id)
    }
  }, [customer_invoice, orders, addToRecent])

  if (!orders.length) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <h2 className="text-2xl font-bold">Fatura não encontrada</h2>
        <Button className="mt-4" onClick={() => navigate('/orders-amount')}>
          Voltar
        </Button>
      </div>
    )
  }

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este lançamento?')) {
      deleteOrder(id)
    }
  }

  const totalUSD = orders.reduce((acc, curr) => acc + curr.received_usd, 0)
  const totalRMB = orders.reduce((acc, curr) => acc + curr.received_rmb, 0)
  const totalPaid = orders.reduce(
    (acc, curr) => acc + curr.pay_1_amount + curr.pay_2_amount,
    0,
  )
  const totalBalance = orders.reduce((acc, curr) => acc + curr.balance, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/orders-amount">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{customer_invoice}</h1>
          <p className="text-muted-foreground">{orders[0].customer_name}</p>
        </div>
        <div className="ml-auto">
          <Link to={`/orders-amount/new?invoice=${customer_invoice}`}>
            <Button>Adicionar Lançamento</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Recebido (USD/RMB)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${totalUSD.toLocaleString()}
            </div>
            <p className="text-sm text-muted-foreground">
              ¥{totalRMB.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Pago
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ¥{totalPaid.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saldo Atual
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={cn(
                'text-2xl font-bold',
                totalBalance !== 0 ? 'text-red-600' : 'text-green-600',
              )}
            >
              {totalBalance.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lançamentos</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>USD</TableHead>
                <TableHead>Taxa</TableHead>
                <TableHead>RMB</TableHead>
                <TableHead>Pagamento 1</TableHead>
                <TableHead>Pagamento 2</TableHead>
                <TableHead>Obs</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id} className="group">
                  <TableCell>{order.received_date}</TableCell>
                  <TableCell>
                    <div>{order.supplier_name}</div>
                    <div className="text-xs text-muted-foreground">
                      {order.supplier_invoice}
                    </div>
                  </TableCell>
                  <TableCell>${order.received_usd.toLocaleString()}</TableCell>
                  <TableCell>{order.exchange_rate}</TableCell>
                  <TableCell>¥{order.received_rmb.toLocaleString()}</TableCell>
                  <TableCell>¥{order.pay_1_amount.toLocaleString()}</TableCell>
                  <TableCell>¥{order.pay_2_amount.toLocaleString()}</TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {order.remark}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link to={`/orders-amount/${order.id}/edit`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(order.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
