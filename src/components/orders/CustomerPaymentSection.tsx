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
import { Plus, Trash2, Calendar } from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { cn } from '@/lib/utils'

interface CustomerPaymentSectionProps {
  order: Order
}

export function CustomerPaymentSection({ order }: CustomerPaymentSectionProps) {
  const { addCustomerPayment, deleteCustomerPayment } = useOrderStore()
  const [isOpen, setIsOpen] = useState(false)

  // State for new payment
  const [newPayment, setNewPayment] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: 'USD' as Currency,
    exchange_rate: '',
    note: '',
  })

  // Calculate live RMB preview
  const previewRMB = (
    parseFloat(newPayment.amount || '0') *
    parseFloat(newPayment.exchange_rate || '0')
  ).toFixed(2)

  const handleAdd = () => {
    if (!newPayment.amount || !newPayment.exchange_rate) return

    addCustomerPayment(order.id, {
      date: newPayment.date,
      amount: parseFloat(newPayment.amount),
      currency: newPayment.currency,
      exchange_rate: parseFloat(newPayment.exchange_rate),
      note: newPayment.note,
    })
    setIsOpen(false)
    setNewPayment({
      date: new Date().toISOString().split('T')[0],
      amount: '',
      currency: 'USD',
      exchange_rate: newPayment.exchange_rate, // Keep last used rate for convenience
      note: '',
    })
  }

  const totalReceivedUSD = order.customer_payments.reduce(
    (acc, p) => acc + p.amount,
    0,
  )

  // Calculate total RMB received based on individual payment rates
  const totalReceivedRMB = order.customer_payments.reduce((acc, p) => {
    const rate = p.exchange_rate || 0
    return acc + p.amount * rate
  }, 0)

  const balanceUSD = order.total_value - totalReceivedUSD

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-4 bg-muted/20">
        <div>
          <CardTitle className="text-lg">Pagamentos do Cliente</CardTitle>
          <CardDescription>
            Registre os pagamentos recebidos em USD.
          </CardDescription>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1 shadow-sm">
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
                  <Label>Data do Recebimento</Label>
                  <Input
                    type="date"
                    value={newPayment.date}
                    onChange={(e) =>
                      setNewPayment({ ...newPayment, date: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Moeda de Entrada</Label>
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
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor (USD)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">
                      $
                    </span>
                    <Input
                      type="number"
                      placeholder="0.00"
                      className="pl-6"
                      value={newPayment.amount}
                      onChange={(e) =>
                        setNewPayment({ ...newPayment, amount: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Taxa Câmbio (USD &rarr; RMB)</Label>
                  <Input
                    type="number"
                    placeholder="Ex: 7.20"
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
              {newPayment.amount && newPayment.exchange_rate && (
                <div className="bg-muted p-3 rounded-md text-sm text-center">
                  Conversão Automática:{' '}
                  <span className="font-bold text-blue-600">
                    ¥ {parseFloat(previewRMB).toLocaleString()}
                  </span>
                </div>
              )}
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
              <Button
                onClick={handleAdd}
                disabled={!newPayment.amount || !newPayment.exchange_rate}
              >
                Confirmar Pagamento
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-x border-b bg-card">
        <div className="p-4 text-center">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            Total Pedido (USD)
          </span>
          <span className="font-bold text-lg text-foreground">
            $ {order.total_value.toLocaleString()}
          </span>
        </div>
        <div className="p-4 text-center">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            Recebido (USD)
          </span>
          <span className="font-bold text-lg text-green-600">
            $ {totalReceivedUSD.toLocaleString()}
          </span>
        </div>
        <div className="p-4 text-center bg-blue-50/30">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            Recebido (RMB)
          </span>
          <span className="font-bold text-lg text-blue-600">
            ¥{' '}
            {totalReceivedRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </span>
        </div>
        <div className="p-4 text-center">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            A Receber (USD)
          </span>
          <span
            className={cn(
              'font-bold text-lg',
              balanceUSD > 0 ? 'text-red-600' : 'text-muted-foreground',
            )}
          >
            $ {balanceUSD.toLocaleString()}
          </span>
        </div>
      </div>

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/5">
              <TableHead className="w-[120px]">Data</TableHead>
              <TableHead>Valor (USD)</TableHead>
              <TableHead>Câmbio</TableHead>
              <TableHead>Valor (RMB)</TableHead>
              <TableHead>Obs</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.customer_payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground py-8 h-32"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Calendar className="h-8 w-8 opacity-20" />
                    <p>Nenhum pagamento registrado.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              order.customer_payments.map((payment) => {
                const rate = payment.exchange_rate || 0
                const rmbValue = payment.amount * rate
                return (
                  <TableRow key={payment.id} className="hover:bg-muted/10">
                    <TableCell className="font-medium text-muted-foreground">
                      {payment.date}
                    </TableCell>
                    <TableCell className="font-mono font-semibold">
                      $ {payment.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      x {rate.toFixed(4)}
                    </TableCell>
                    <TableCell className="font-mono text-blue-600 font-medium">
                      ¥{' '}
                      {rmbValue.toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })}
                    </TableCell>
                    <TableCell
                      className="text-muted-foreground text-sm max-w-[200px] truncate"
                      title={payment.note}
                    >
                      {payment.note || '-'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors"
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
