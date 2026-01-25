import { useState } from 'react'
import { Order, Supplier, Payment, ExtraCost } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  DollarSign,
} from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useOrderStore } from '@/stores/orderStore'
import { useAuth } from '@/contexts/AuthContext'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

interface SupplierSectionProps {
  order: Order
}

export function SupplierSection({ order }: SupplierSectionProps) {
  const { t } = useLanguage()
  const { can } = useAuth()
  const {
    addSupplier,
    deleteSupplier,
    addSupplierPayment,
    addExtraCost,
    deleteSupplierPayment,
    deleteExtraCost,
  } = useOrderStore()

  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false)
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    invoice_no: '',
    total_payable: 0,
    currency: 'RMB' as const,
  })

  const [activeSupplierId, setActiveSupplierId] = useState<string | null>(null)
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false)
  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    date: new Date().toISOString().split('T')[0],
  })

  const [isAddCostOpen, setIsAddCostOpen] = useState(false)
  const [costForm, setCostForm] = useState({
    label: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
  })

  const handleAddSupplier = async () => {
    if (!supplierForm.name) return
    await addSupplier(order.id, {
      ...supplierForm,
      payments: [],
      extra_costs: [],
      status: 'Unpaid',
    })
    setIsAddSupplierOpen(false)
    setSupplierForm({
      name: '',
      invoice_no: '',
      total_payable: 0,
      currency: 'RMB',
    })
  }

  const handleAddPayment = async () => {
    if (!activeSupplierId) return
    const supplier = order.suppliers.find((s) => s.id === activeSupplierId)
    if (!supplier) return

    await addSupplierPayment(order.id, activeSupplierId, {
      amount: paymentForm.amount,
      date: paymentForm.date,
      currency: supplier.currency, // Assume same currency for simplicity
    })
    setIsAddPaymentOpen(false)
    setPaymentForm({ amount: 0, date: new Date().toISOString().split('T')[0] })
  }

  const handleAddCost = async () => {
    if (!activeSupplierId) return
    const supplier = order.suppliers.find((s) => s.id === activeSupplierId)
    if (!supplier) return

    await addExtraCost(order.id, activeSupplierId, {
      label: costForm.label,
      amount: costForm.amount,
      date: costForm.date,
      currency: supplier.currency,
    })
    setIsAddCostOpen(false)
    setCostForm({
      label: '',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {t('order_detail.supplier_management')}
        </h2>
        {can('orders.edit') && (
          <Button
            onClick={() => setIsAddSupplierOpen(true)}
            size="sm"
            variant="outline"
            className="gap-2"
          >
            <Plus className="h-4 w-4" /> Add Supplier
          </Button>
        )}
      </div>

      {order.suppliers.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-muted-foreground">
            {t('order_detail.no_suppliers')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {order.suppliers.map((supplier) => (
            <Collapsible
              key={supplier.id}
              className="border rounded-lg bg-card"
            >
              <div className="flex items-center justify-between p-4">
                <CollapsibleTrigger className="flex items-center gap-2 font-medium hover:underline">
                  <ChevronDown className="h-4 w-4" />
                  {supplier.name}
                  <Badge variant="outline" className="ml-2 font-normal">
                    {supplier.currency}
                  </Badge>
                </CollapsibleTrigger>
                <div className="flex items-center gap-4">
                  <div className="text-right text-sm">
                    <div className="text-muted-foreground">Payable</div>
                    <div className="font-mono font-medium">
                      {supplier.total_payable.toLocaleString()}
                    </div>
                  </div>
                  {can('orders.edit') && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (confirm('Delete supplier?'))
                          deleteSupplier(order.id, supplier.id)
                      }}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              <CollapsibleContent className="border-t bg-muted/10 p-4 space-y-4">
                {/* Payments */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold">Payments</h4>
                    {can('orders.payments') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-xs"
                        onClick={() => {
                          setActiveSupplierId(supplier.id)
                          setIsAddPaymentOpen(true)
                        }}
                      >
                        <Plus className="h-3 w-3 mr-1" /> Add Payment
                      </Button>
                    )}
                  </div>
                  {supplier.payments.length > 0 ? (
                    <div className="space-y-1">
                      {supplier.payments.map((p) => (
                        <div
                          key={p.id}
                          className="flex justify-between text-sm bg-background p-2 rounded border"
                        >
                          <span>{p.date}</span>
                          <span className="font-mono">
                            {p.amount.toLocaleString()} {p.currency}
                          </span>
                          {can('orders.payments') && (
                            <Trash2
                              className="h-3 w-3 cursor-pointer text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                deleteSupplierPayment(
                                  order.id,
                                  supplier.id,
                                  p.id,
                                )
                              }
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      No payments yet.
                    </p>
                  )}
                </div>

                {/* Extra Costs */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold">Extra Costs</h4>
                    {can('orders.edit') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-xs"
                        onClick={() => {
                          setActiveSupplierId(supplier.id)
                          setIsAddCostOpen(true)
                        }}
                      >
                        <Plus className="h-3 w-3 mr-1" /> Add Cost
                      </Button>
                    )}
                  </div>
                  {supplier.extra_costs.length > 0 ? (
                    <div className="space-y-1">
                      {supplier.extra_costs.map((c) => (
                        <div
                          key={c.id}
                          className="flex justify-between text-sm bg-background p-2 rounded border"
                        >
                          <span>{c.label}</span>
                          <span className="font-mono">
                            {c.amount.toLocaleString()} {c.currency}
                          </span>
                          {can('orders.edit') && (
                            <Trash2
                              className="h-3 w-3 cursor-pointer text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                deleteExtraCost(order.id, supplier.id, c.id)
                              }
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      No extra costs.
                    </p>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      )}

      {/* Add Supplier Dialog */}
      <Dialog open={isAddSupplierOpen} onOpenChange={setIsAddSupplierOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Supplier</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Name</Label>
              <Input
                value={supplierForm.name}
                onChange={(e) =>
                  setSupplierForm({ ...supplierForm, name: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>Invoice No</Label>
              <Input
                value={supplierForm.invoice_no}
                onChange={(e) =>
                  setSupplierForm({
                    ...supplierForm,
                    invoice_no: e.target.value,
                  })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Total Payable</Label>
                <Input
                  type="number"
                  value={supplierForm.total_payable}
                  onChange={(e) =>
                    setSupplierForm({
                      ...supplierForm,
                      total_payable: parseFloat(e.target.value),
                    })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label>Currency</Label>
                <Select
                  value={supplierForm.currency}
                  onValueChange={(v: any) =>
                    setSupplierForm({ ...supplierForm, currency: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RMB">RMB</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddSupplier}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Payment Dialog */}
      <Dialog open={isAddPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Supplier Payment</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={paymentForm.date}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, date: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>Amount</Label>
              <Input
                type="number"
                value={paymentForm.amount}
                onChange={(e) =>
                  setPaymentForm({
                    ...paymentForm,
                    amount: parseFloat(e.target.value),
                  })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddPayment}>Add Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Cost Dialog */}
      <Dialog open={isAddCostOpen} onOpenChange={setIsAddCostOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Extra Cost</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Label</Label>
              <Input
                placeholder="e.g. Shipping"
                value={costForm.label}
                onChange={(e) =>
                  setCostForm({ ...costForm, label: e.target.value })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>Amount</Label>
              <Input
                type="number"
                value={costForm.amount}
                onChange={(e) =>
                  setCostForm({
                    ...costForm,
                    amount: parseFloat(e.target.value),
                  })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddCost}>Add Cost</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
