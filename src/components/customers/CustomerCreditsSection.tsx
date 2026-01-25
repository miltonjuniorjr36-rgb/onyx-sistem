import { useState } from 'react'
import { Customer, CustomerCredit } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCustomerStore } from '@/stores/customerStore'
import { useAuth } from '@/contexts/AuthContext'
import { Plus, Trash2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

interface CustomerCreditsSectionProps {
  customer: Customer
  credits: CustomerCredit[]
}

export function CustomerCreditsSection({
  customer,
  credits,
}: CustomerCreditsSectionProps) {
  const { addCredit, deleteCredit, convertCredit } = useCustomerStore()
  const { can } = useAuth()

  const [isAddOpen, setIsAddOpen] = useState(false)
  const [newCredit, setNewCredit] = useState({
    amount: 0,
    currency: 'USD' as const,
    date: new Date().toISOString().split('T')[0],
    payment_method: 'T/T',
  })

  const [isConvertOpen, setIsConvertOpen] = useState(false)
  const [convertForm, setConvertForm] = useState({ amountUSD: 0, rate: 7.2 })

  const handleAdd = async () => {
    if (newCredit.amount <= 0) return
    await addCredit({
      customer_id: customer.id,
      ...newCredit,
    })
    setIsAddOpen(false)
    setNewCredit({
      amount: 0,
      currency: 'USD',
      date: new Date().toISOString().split('T')[0],
      payment_method: 'T/T',
    })
  }

  const handleConvert = async () => {
    if (convertForm.amountUSD <= 0) return
    await convertCredit(
      customer.id,
      convertForm.amountUSD,
      convertForm.rate,
      new Date().toISOString().split('T')[0],
    )
    setIsConvertOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Available Credits</h3>
        <div className="flex gap-2">
          {can('customers.edit') && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsConvertOpen(true)}
              >
                <RefreshCw className="h-4 w-4 mr-2" /> Convert USD to RMB
              </Button>
              <Button size="sm" onClick={() => setIsAddOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Add Deposit
              </Button>
            </>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {credits.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-4 text-muted-foreground"
                  >
                    No active credits.
                  </TableCell>
                </TableRow>
              ) : (
                credits.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.date}</TableCell>
                    <TableCell className="font-medium font-mono text-green-600">
                      {c.amount.toLocaleString()} {c.currency}
                    </TableCell>
                    <TableCell>{c.payment_method}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.source_order_id
                        ? 'Order Overpayment'
                        : 'Direct Deposit'}
                    </TableCell>
                    <TableCell className="text-right">
                      {can('customers.edit') && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => {
                            if (confirm('Delete this credit?'))
                              deleteCredit(c.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Credit/Deposit</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Amount</Label>
              <Input
                type="number"
                value={newCredit.amount}
                onChange={(e) =>
                  setNewCredit({
                    ...newCredit,
                    amount: parseFloat(e.target.value),
                  })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>Currency</Label>
              <Select
                value={newCredit.currency}
                onValueChange={(v: any) =>
                  setNewCredit({ ...newCredit, currency: v })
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
            <div className="grid gap-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={newCredit.date}
                onChange={(e) =>
                  setNewCredit({ ...newCredit, date: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAdd}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert Dialog */}
      <Dialog open={isConvertOpen} onOpenChange={setIsConvertOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convert USD Credit to RMB</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Amount (USD)</Label>
              <Input
                type="number"
                value={convertForm.amountUSD}
                onChange={(e) =>
                  setConvertForm({
                    ...convertForm,
                    amountUSD: parseFloat(e.target.value),
                  })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>Exchange Rate</Label>
              <Input
                type="number"
                value={convertForm.rate}
                onChange={(e) =>
                  setConvertForm({
                    ...convertForm,
                    rate: parseFloat(e.target.value),
                  })
                }
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Will create a new RMB credit of ¥{' '}
              {(convertForm.amountUSD * convertForm.rate).toLocaleString()}.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={handleConvert}>Convert</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
