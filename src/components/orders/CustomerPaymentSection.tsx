import { useState } from 'react'
import { Order, Currency } from '@/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Plus, Trash2 } from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { cn } from '@/lib/utils'

interface CustomerPaymentSectionProps {
  order: Order
}

export function CustomerPaymentSection({ order }: CustomerPaymentSectionProps) {
  const { addCustomerPayment, deleteCustomerPayment } = useOrderStore()
  const [isOpen, setIsOpen] = useState(false)

  // Default exchange rate to order's estimated rate if available
  const [newPayment, setNewPayment] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: 'USD' as Currency,
    exchange_rate: order.exchange_rate?.toString() || '',
    note: '',
  })

  const handleAdd = () => {
    if (!newPayment.amount) return

    // Ensure exchange rate is present for proper calculation, default to 0 if not provided (though should be mandatory ideally)
    const rate = newPayment.exchange_rate
      ? parseFloat(newPayment.exchange_rate)
      : order.exchange_rate || 0

    addCustomerPayment(order.id, {
      date: newPayment.date,
      amount: parseFloat(newPayment.amount),
      currency: newPayment.currency,
      exchange_rate: rate,
      note: newPayment.note,
    })
    setIsOpen(false)
    // Reset form but keep last used rate for convenience or order rate
    setNewPayment({
      ...newPayment,
      amount: '',
      note: '',
      exchange_rate: order.exchange_rate?.toString() || '',
    })
  }

  const totalReceivedUSD = order.customer_payments.reduce(
    (acc, p) => acc + p.amount,
    0,
  )

  // Calculate total RMB received based on individual payment rates
  const totalReceivedRMB = order.customer_payments.reduce((acc, p) => {
    const rate = p.exchange_rate || order.exchange_rate || 0
    return acc + p.amount * rate
  }, 0)

  const balanceUSD = order.total_value - totalReceivedUSD

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Pagamentos do Cliente</CardTitle>
          <CardDescription>
            Gerencie as parcelas recebidas e taxas de câmbio.
          </CardDescription>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1">
              <Plus className="h-4 w-4" /> Nova Parcela
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Pagamento</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Data</Label>
                  <Input
                    type="date"
                    value={newPayment.date}
                    onChange={(e) =>
                      setNewPayment({ ...newPayment, date: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Moeda</Label>
                  <Select
                    value={newPayment.currency}
                    onValueChange={(v) =>
                      setNewPayment({ ...newPayment, currency: v as Currency })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      {/* Usually customer payments here are USD as per story, but keeping option just in case */}
                      <SelectItem value="RMB">RMB</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor (USD)</Label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={newPayment.amount}
                    onChange={(e) =>
                      setNewPayment({ ...newPayment, amount: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Taxa Câmbio (RMB)</Label>
                  <Input
                    type="number"
                    placeholder="7.20"
                    value={newPayment.exchange_rate}
                    onChange={(e) =>
                      setNewPayment({
                        ...newPayment,
                        exchange_rate: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Observação</Label>
                <Input
                  placeholder="Ex: Entrada 30%"
                  value={newPayment.note}
                  onChange={(e) =>
                    setNewPayment({ ...newPayment, note: e.target.value })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleAdd}>Confirmar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="mb-4 p-4 bg-muted/50 rounded-lg grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="block text-muted-foreground text-xs">
              Total Pedido (USD)
            </span>
            <span className="font-semibold text-base">
              USD {order.total_value.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="block text-muted-foreground text-xs">
              Recebido (USD)
            </span>
            <span className="font-semibold text-base text-green-600">
              USD {totalReceivedUSD.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="block text-muted-foreground text-xs">
              Recebido (RMB)
            </span>
            <span className="font-semibold text-base text-blue-600">
              ¥{' '}
              {totalReceivedRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </span>
          </div>
          <div>
            <span className="block text-muted-foreground text-xs">
              Saldo (USD)
            </span>
            <span
              className={cn(
                'font-semibold text-base',
                balanceUSD > 0 ? 'text-red-600' : 'text-gray-600',
              )}
            >
              USD {balanceUSD.toLocaleString()}
            </span>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Data</TableHead>
              <TableHead>USD Pago</TableHead>
              <TableHead>Taxa</TableHead>
              <TableHead>RMB Calc.</TableHead>
              <TableHead>Obs</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.customer_payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground py-6"
                >
                  Nenhum pagamento registrado.
                </TableCell>
              </TableRow>
            ) : (
              order.customer_payments.map((payment, idx) => {
                const rate = payment.exchange_rate || order.exchange_rate || 0
                const rmbValue = payment.amount * rate
                return (
                  <TableRow key={payment.id}>
                    <TableCell>{payment.date}</TableCell>
                    <TableCell className="font-mono">
                      {payment.currency} {payment.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {rate.toFixed(4)}
                    </TableCell>
                    <TableCell className="font-mono text-blue-600">
                      ¥{' '}
                      {rmbValue.toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {payment.note || '-'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive opacity-70 hover:opacity-100"
                        onClick={() =>
                          deleteCustomerPayment(order.id, payment.id)
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
