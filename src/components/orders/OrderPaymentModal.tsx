import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Trash2, Edit } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import useOrderStore from '@/stores/orderStore'
import { useCustomerStore } from '@/stores/customerStore'
import { Order, Currency, Payment } from '@/types'
import { cn } from '@/lib/utils'

interface OrderPaymentModalProps {
  order: Order
  isOpen: boolean
  onClose: () => void
  mode?: 'customer' | 'supplier'
}

export function OrderPaymentModal({
  order,
  isOpen,
  onClose,
  mode,
}: OrderPaymentModalProps) {
  const { t } = useLanguage()
  const {
    addCustomerPayment,
    updateCustomerPayment,
    deleteCustomerPayment,
    addSupplierPayment,
    updateSupplierPayment,
    deleteSupplierPayment,
  } = useOrderStore()
  const { credits } = useCustomerStore()

  const [activeTab, setActiveTab] = useState<'customer' | 'supplier'>(
    'customer',
  )
  const [editingId, setEditingId] = useState<string | null>(null)

  // Customer Payment Form State
  const [customerForm, setCustomerForm] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: 'USD' as Currency,
    exchange_rate: '',
    payment_method: 'Bank Transfer',
    credit_id: 'none',
    note: '',
  })

  // Supplier Payment Form State
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('none')
  const [supplierForm, setSupplierForm] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: 'RMB' as Currency,
    exchange_rate: '',
    note: '',
  })

  useEffect(() => {
    if (isOpen) {
      setEditingId(null)
      // Set active tab based on mode or default
      if (mode) {
        setActiveTab(mode)
      } else {
        setActiveTab('customer')
      }

      // Reset forms
      setCustomerForm({
        date: new Date().toISOString().split('T')[0],
        amount: '',
        currency: 'USD',
        exchange_rate: '',
        payment_method: 'Bank Transfer',
        credit_id: 'none',
        note: '',
      })
      if (order.suppliers.length > 0) {
        setSelectedSupplierId(order.suppliers[0].id)
        setSupplierForm({
          date: new Date().toISOString().split('T')[0],
          amount: '',
          currency: order.suppliers[0].currency,
          exchange_rate: '',
          note: '',
        })
      } else {
        setSelectedSupplierId('none')
      }
    }
  }, [isOpen, order, mode])

  // --- Helpers ---

  const getCustomerBalance = () => {
    const totalReceived = order.customer_payments.reduce((acc, p) => {
      // Logic for total received in Order Currency
      if (p.currency === order.currency) return acc + p.amount
      const rate = p.exchange_rate || 7.2
      if (order.currency === 'USD' && p.currency === 'RMB')
        return acc + p.amount / rate
      if (order.currency === 'RMB' && p.currency === 'USD')
        return acc + p.amount * rate
      return acc + p.amount
    }, 0)
    return Math.max(0, order.total_value - totalReceived)
  }

  const getSupplierBalance = (supplierId: string) => {
    const supplier = order.suppliers.find((s) => s.id === supplierId)
    if (!supplier) return 0
    const totalPaid = supplier.payments.reduce((acc, p) => acc + p.amount, 0)
    return Math.max(0, supplier.total_payable - totalPaid)
  }

  const handleCustomerSubmit = async () => {
    if (!customerForm.amount) return

    const paymentData: Omit<Payment, 'id'> = {
      date: customerForm.date,
      amount: parseFloat(customerForm.amount),
      currency: customerForm.currency,
      exchange_rate: customerForm.exchange_rate
        ? parseFloat(customerForm.exchange_rate)
        : undefined,
      payment_method: customerForm.payment_method,
      note: customerForm.note,
    }

    if (
      customerForm.payment_method === 'Credit' &&
      customerForm.credit_id !== 'none'
    ) {
      paymentData.credit_id = customerForm.credit_id
    }

    try {
      if (editingId) {
        await updateCustomerPayment(order.id, editingId, paymentData)
      } else {
        await addCustomerPayment(order.id, paymentData)
      }
      setEditingId(null)
      setCustomerForm({
        ...customerForm,
        amount: '',
        note: '',
        credit_id: 'none',
      })
    } catch (error) {
      console.error(error)
    }
  }

  const handleSupplierSubmit = async () => {
    if (!supplierForm.amount || selectedSupplierId === 'none') return

    const paymentData: Omit<Payment, 'id'> = {
      date: supplierForm.date,
      amount: parseFloat(supplierForm.amount),
      currency: supplierForm.currency,
      exchange_rate: supplierForm.exchange_rate
        ? parseFloat(supplierForm.exchange_rate)
        : undefined,
      note: supplierForm.note,
    }

    try {
      if (editingId) {
        await updateSupplierPayment(
          order.id,
          selectedSupplierId,
          editingId,
          paymentData,
        )
      } else {
        await addSupplierPayment(order.id, selectedSupplierId, paymentData)
      }
      setEditingId(null)
      setSupplierForm({ ...supplierForm, amount: '', note: '' })
    } catch (error) {
      console.error(error)
    }
  }

  const editCustomerPayment = (p: Payment) => {
    setEditingId(p.id)
    setCustomerForm({
      date: p.date,
      amount: p.amount.toString(),
      currency: p.currency,
      exchange_rate: p.exchange_rate?.toString() || '',
      payment_method: p.payment_method || 'Bank Transfer',
      credit_id: p.credit_id || 'none',
      note: p.note || '',
    })
  }

  const editSupplierPayment = (p: Payment) => {
    setEditingId(p.id)
    setSupplierForm({
      date: p.date,
      amount: p.amount.toString(),
      currency: p.currency,
      exchange_rate: p.exchange_rate?.toString() || '',
      note: p.note || '',
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setCustomerForm((prev) => ({ ...prev, amount: '', note: '' }))
    setSupplierForm((prev) => ({ ...prev, amount: '', note: '' }))
  }

  const relevantCredits = credits.filter(
    (c) => c.customer_id === order.customer_id && c.amount > 0,
  )

  // Preview Conversions
  const customerPreviewRMB =
    customerForm.amount && customerForm.exchange_rate
      ? (
          parseFloat(customerForm.amount) *
          parseFloat(customerForm.exchange_rate)
        ).toFixed(2)
      : null

  // Determine Dialog Title based on mode
  const dialogTitle =
    mode === 'customer'
      ? t('order_detail.customer_payments')
      : mode === 'supplier'
        ? t('order_detail.supplier_management')
        : `${t('order_detail.customer_payments')} & ${t('order_detail.supplier_management')}`

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>
            {t('dashboard.invoice')}: {order.invoice_no} |{' '}
            {t('dashboard.customer')}: {order.customer_name}
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-full"
        >
          {!mode && (
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="customer">
                {t('order_detail.customer_payments')}
              </TabsTrigger>
              <TabsTrigger value="supplier">
                {t('order_detail.supplier_management')}
              </TabsTrigger>
            </TabsList>
          )}

          {/* CUSTOMER TAB */}
          <TabsContent value="customer" className="space-y-4 mt-4">
            {/* Financial Context */}
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4 pt-4">
                  <div className="text-xs text-muted-foreground uppercase">
                    {t('order_detail.contract_value')}
                  </div>
                  <div className="text-xl font-bold">
                    {order.currency === 'USD' ? '$' : '¥'}{' '}
                    {order.total_value.toLocaleString()}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 pt-4">
                  <div className="text-xs text-muted-foreground uppercase">
                    {t('order_detail.amount_received')}
                  </div>
                  <div className="text-xl font-bold text-green-600">
                    {order.currency === 'USD' ? '$' : '¥'}{' '}
                    {(order.total_value - getCustomerBalance()).toLocaleString(
                      undefined,
                      { maximumFractionDigits: 2 },
                    )}
                  </div>
                </CardContent>
              </Card>
              <Card
                className={cn(
                  'border-l-4',
                  getCustomerBalance() > 0
                    ? 'border-l-red-500'
                    : 'border-l-green-500',
                )}
              >
                <CardContent className="p-4 pt-4">
                  <div className="text-xs text-muted-foreground uppercase">
                    {t('order_detail.balance_due')}
                  </div>
                  <div
                    className={cn(
                      'text-xl font-bold',
                      getCustomerBalance() > 0
                        ? 'text-red-600'
                        : 'text-green-600',
                    )}
                  >
                    {order.currency === 'USD' ? '$' : '¥'}{' '}
                    {getCustomerBalance().toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Input Form */}
            <Card className="bg-muted/30">
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>{t('common.date')}</Label>
                    <Input
                      type="date"
                      value={customerForm.date}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          date: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Method</Label>
                    <Select
                      value={customerForm.payment_method}
                      onValueChange={(v) =>
                        setCustomerForm({ ...customerForm, payment_method: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Bank Transfer">
                          Bank Transfer
                        </SelectItem>
                        <SelectItem value="Cash">Cash</SelectItem>
                        <SelectItem value="Credit">Customer Credit</SelectItem>
                        <SelectItem value="Wechat">Wechat</SelectItem>
                        <SelectItem value="Alipay">Alipay</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {customerForm.payment_method === 'Credit' && (
                    <div className="space-y-2 col-span-2">
                      <Label>Select Credit</Label>
                      <Select
                        value={customerForm.credit_id}
                        onValueChange={(v) =>
                          setCustomerForm({ ...customerForm, credit_id: v })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select credit..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none" disabled>
                            Select available credit
                          </SelectItem>
                          {relevantCredits.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.currency} {c.amount} ({c.date})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>{t('common.amount')}</Label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                        {customerForm.currency}
                      </span>
                      <Input
                        className="pl-8"
                        type="number"
                        placeholder="0.00"
                        value={customerForm.amount}
                        onChange={(e) =>
                          setCustomerForm({
                            ...customerForm,
                            amount: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>{t('common.currency')}</Label>
                    <Select
                      value={customerForm.currency}
                      onValueChange={(v) =>
                        setCustomerForm({
                          ...customerForm,
                          currency: v as Currency,
                        })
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
                  <div className="space-y-2">
                    <Label>{t('common.exchange_rate')}</Label>
                    <Input
                      type="number"
                      placeholder="7.2"
                      value={customerForm.exchange_rate}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          exchange_rate: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2 col-span-2 md:col-span-3">
                    <Label>{t('common.note')}</Label>
                    <Input
                      placeholder="Optional details..."
                      value={customerForm.note}
                      onChange={(e) =>
                        setCustomerForm({
                          ...customerForm,
                          note: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      className="w-full"
                      onClick={handleCustomerSubmit}
                      disabled={!customerForm.amount}
                    >
                      {editingId ? t('common.save') : t('common.add')}
                    </Button>
                    {editingId && (
                      <Button
                        variant="ghost"
                        onClick={cancelEdit}
                        className="ml-2"
                      >
                        {t('common.cancel')}
                      </Button>
                    )}
                  </div>
                </div>
                {customerPreviewRMB && (
                  <div className="text-xs text-muted-foreground text-right">
                    ≈ ¥ {customerPreviewRMB}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* List */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.date')}</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>{t('common.amount')}</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead>Applied</TableHead>
                    <TableHead>Excess</TableHead>
                    <TableHead className="text-right">
                      {t('common.actions')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.customer_payments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center text-muted-foreground py-8"
                      >
                        No payments recorded
                      </TableCell>
                    </TableRow>
                  ) : (
                    order.customer_payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{p.date}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {p.payment_method || 'Transfer'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono">
                          {p.currency === 'USD' ? '$' : '¥'}{' '}
                          {p.amount.toLocaleString()}
                        </TableCell>
                        <TableCell>{p.exchange_rate}</TableCell>
                        <TableCell className="text-blue-600">
                          {p.currency === 'USD' ? '$' : '¥'}{' '}
                          {p.applied_amount?.toLocaleString() ??
                            p.amount.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-orange-600">
                          {p.excess_amount
                            ? `${p.currency === 'USD' ? '$' : '¥'} ${p.excess_amount}`
                            : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => editCustomerPayment(p)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-destructive"
                              onClick={() => {
                                if (confirm('Delete payment?'))
                                  deleteCustomerPayment(order.id, p.id)
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* SUPPLIER TAB */}
          <TabsContent value="supplier" className="space-y-4 mt-4">
            {order.suppliers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No suppliers linked to this order. Add a supplier in the Order
                Details page first.
              </div>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-1/2">
                    <Label>Select Supplier</Label>
                    <Select
                      value={selectedSupplierId}
                      onValueChange={(v) => {
                        setSelectedSupplierId(v)
                        const s = order.suppliers.find((sup) => sup.id === v)
                        if (s)
                          setSupplierForm((prev) => ({
                            ...prev,
                            currency: s.currency,
                          }))
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        {order.suppliers.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} ({s.currency})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {selectedSupplierId !== 'none' && (
                    <div className="w-1/2 flex gap-4">
                      <Card className="flex-1 bg-muted/20">
                        <CardContent className="p-2 px-3">
                          <div className="text-[10px] uppercase text-muted-foreground">
                            Total Payable
                          </div>
                          <div className="font-bold">
                            {order.suppliers.find(
                              (s) => s.id === selectedSupplierId,
                            )?.currency === 'USD'
                              ? '$'
                              : '¥'}{' '}
                            {order.suppliers
                              .find((s) => s.id === selectedSupplierId)
                              ?.total_payable.toLocaleString()}
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="flex-1 bg-orange-50 border-orange-100">
                        <CardContent className="p-2 px-3">
                          <div className="text-[10px] uppercase text-orange-600">
                            Outstanding
                          </div>
                          <div className="font-bold text-orange-700">
                            {order.suppliers.find(
                              (s) => s.id === selectedSupplierId,
                            )?.currency === 'USD'
                              ? '$'
                              : '¥'}{' '}
                            {getSupplierBalance(
                              selectedSupplierId,
                            ).toLocaleString()}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>

                {selectedSupplierId !== 'none' && (
                  <>
                    {/* Input Form */}
                    <Card className="bg-muted/30">
                      <CardContent className="p-4 space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                          <div className="space-y-2">
                            <Label>{t('common.date')}</Label>
                            <Input
                              type="date"
                              value={supplierForm.date}
                              onChange={(e) =>
                                setSupplierForm({
                                  ...supplierForm,
                                  date: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>{t('common.amount')}</Label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                                {supplierForm.currency}
                              </span>
                              <Input
                                className="pl-8"
                                type="number"
                                placeholder="0.00"
                                value={supplierForm.amount}
                                onChange={(e) =>
                                  setSupplierForm({
                                    ...supplierForm,
                                    amount: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>{t('common.currency')}</Label>
                            <Select
                              value={supplierForm.currency}
                              onValueChange={(v) =>
                                setSupplierForm({
                                  ...supplierForm,
                                  currency: v as Currency,
                                })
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
                          <div className="space-y-2">
                            <Label>{t('common.note')}</Label>
                            <Input
                              placeholder="Optional..."
                              value={supplierForm.note}
                              onChange={(e) =>
                                setSupplierForm({
                                  ...supplierForm,
                                  note: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="flex items-end">
                            <Button
                              className="w-full"
                              onClick={handleSupplierSubmit}
                              disabled={!supplierForm.amount}
                            >
                              {editingId ? t('common.save') : t('common.add')}
                            </Button>
                            {editingId && (
                              <Button
                                variant="ghost"
                                onClick={cancelEdit}
                                className="ml-2"
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* List */}
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t('common.date')}</TableHead>
                            <TableHead>{t('common.amount')}</TableHead>
                            <TableHead>{t('common.note')}</TableHead>
                            <TableHead className="text-right">
                              {t('common.actions')}
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {order.suppliers.find(
                            (s) => s.id === selectedSupplierId,
                          )?.payments.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={4}
                                className="text-center text-muted-foreground py-8"
                              >
                                No payments recorded
                              </TableCell>
                            </TableRow>
                          ) : (
                            order.suppliers
                              .find((s) => s.id === selectedSupplierId)
                              ?.payments.map((p) => (
                                <TableRow key={p.id}>
                                  <TableCell>{p.date}</TableCell>
                                  <TableCell className="font-mono">
                                    {p.currency === 'USD' ? '$' : '¥'}{' '}
                                    {p.amount.toLocaleString()}
                                  </TableCell>
                                  <TableCell>{p.note}</TableCell>
                                  <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8"
                                        onClick={() => editSupplierPayment(p)}
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8 text-destructive"
                                        onClick={() => {
                                          if (confirm('Delete payment?'))
                                            deleteSupplierPayment(
                                              order.id,
                                              selectedSupplierId,
                                              p.id,
                                            )
                                        }}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
