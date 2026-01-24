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
  const [newPayment, setNewPayment] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: order.currency,
    note: '',
  })

  const handleAdd = () => {
    if (!newPayment.amount) return
    addCustomerPayment(order.id, {
      date: newPayment.date,
      amount: parseFloat(newPayment.amount),
      currency: newPayment.currency as Currency,
      note: newPayment.note,
    })
    setIsOpen(false)
    setNewPayment({ ...newPayment, amount: '', note: '' })
  }

  const totalReceived = order.customer_payments.reduce(
    (acc, p) => acc + p.amount,
    0,
  )
  const balance = order.total_value - totalReceived

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Pagamentos do Cliente</CardTitle>
          <CardDescription>Gerencie as parcelas recebidas.</CardDescription>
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
                      <SelectItem value="RMB">RMB</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Valor</Label>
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
        <div className="mb-4 p-4 bg-muted/50 rounded-lg flex justify-between items-center text-sm">
          <div>
            <span className="text-muted-foreground">Total Pedido: </span>
            <span className="font-semibold">
              {order.currency} {order.total_value.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Recebido: </span>
            <span className="font-semibold text-green-600">
              {order.currency} {totalReceived.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Saldo: </span>
            <span
              className={cn(
                'font-semibold',
                balance > 0 ? 'text-red-600' : 'text-gray-600',
              )}
            >
              {order.currency} {balance.toLocaleString()}
            </span>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Obs</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.customer_payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center text-muted-foreground py-6"
                >
                  Nenhum pagamento registrado.
                </TableCell>
              </TableRow>
            ) : (
              order.customer_payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{payment.date}</TableCell>
                  <TableCell className="font-mono">
                    {payment.currency} {payment.amount.toLocaleString()}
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
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
