import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useInvoiceStore } from '@/stores/invoiceStore'
import { useCustomerStore } from '@/stores/customerStore'
import { useOrderStore } from '@/stores/orderStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Plus, Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

const itemSchema = z.object({
  id: z.string(),
  description: z.string().min(1, 'Required'),
  qty: z.coerce.number().min(0),
  unit_price_usd: z.coerce.number().min(0),
  unit_price_rmb: z.coerce.number().min(0),
})

const formSchema = z.object({
  invoice_no: z.string().min(1, 'Required'),
  date: z.string().min(1, 'Required'),
  customer_id: z.string().optional(),
  order_id: z.string().optional(),
  items: z.array(itemSchema).min(1, 'Add at least one item'),
  commission_pct: z.coerce.number().min(0).max(100),
  inland_cost_rmb: z.coerce.number().min(0),
  inland_cost_usd: z.coerce.number().min(0),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof formSchema>

function newItem(): FormValues['items'][0] {
  return { id: crypto.randomUUID(), description: '', qty: 1, unit_price_usd: 0, unit_price_rmb: 0 }
}

export default function InvoiceForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { invoices, addInvoice, updateInvoice } = useInvoiceStore()
  const { customers } = useCustomerStore()
  const { orders } = useOrderStore()
  const [submitting, setSubmitting] = useState(false)

  const isEdit = !!id
  const existing = invoices.find((i) => i.id === id)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      invoice_no: '',
      date: new Date().toISOString().split('T')[0],
      customer_id: '',
      order_id: '',
      items: [newItem()],
      commission_pct: 0,
      inland_cost_rmb: 0,
      inland_cost_usd: 0,
      notes: '',
    },
  })

  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'items' })

  useEffect(() => {
    if (isEdit && existing) {
      form.reset({
        invoice_no: existing.invoice_no,
        date: existing.date,
        customer_id: existing.customer_id || '',
        order_id: existing.order_id || '',
        items: existing.items.length > 0 ? existing.items : [newItem()],
        commission_pct: existing.commission_pct,
        inland_cost_rmb: existing.inland_cost_rmb,
        inland_cost_usd: existing.inland_cost_usd,
        notes: existing.notes || '',
      })
    }
  }, [isEdit, existing])

  // Live totals preview
  const watchedItems = form.watch('items')
  const watchedCommission = form.watch('commission_pct')
  const watchedInlandRmb = form.watch('inland_cost_rmb')
  const watchedInlandUsd = form.watch('inland_cost_usd')

  const preview = useMemo(() => {
    const baseRmb = watchedItems.reduce((s, i) => s + (i.qty || 0) * (i.unit_price_rmb || 0), 0)
    const baseUsd = watchedItems.reduce((s, i) => s + (i.qty || 0) * (i.unit_price_usd || 0), 0)
    const c = (watchedCommission || 0) / 100
    const inRmb = watchedInlandRmb || 0
    const inUsd = watchedInlandUsd || 0
    const commRmb = baseRmb * c
    const commUsd = baseUsd * c
    return {
      baseRmb,
      baseUsd,
      commRmb,
      commUsd,
      inRmb,
      inUsd,
      totalRmb: Math.round((baseRmb * (1 + c) + inRmb) * 100) / 100,
      totalUsd: Math.round((baseUsd * (1 + c) + inUsd) * 100) / 100,
    }
  }, [watchedItems, watchedCommission, watchedInlandRmb, watchedInlandUsd])

  const selectedCustomerId = form.watch('customer_id')
  const filteredOrders = useMemo(
    () => (selectedCustomerId ? orders.filter((o) => o.customer_id === selectedCustomerId) : orders),
    [orders, selectedCustomerId],
  )

  const onSubmit = async (data: FormValues) => {
    setSubmitting(true)
    const selectedCustomer = customers.find((c) => c.id === data.customer_id)
    const payload = {
      invoice_no: data.invoice_no,
      date: data.date,
      customer_id: data.customer_id || undefined,
      customer_name: selectedCustomer?.name,
      order_id: data.order_id || undefined,
      items: data.items,
      commission_pct: data.commission_pct,
      inland_cost_rmb: data.inland_cost_rmb,
      inland_cost_usd: data.inland_cost_usd,
      total_rmb: preview.totalRmb,
      total_usd: preview.totalUsd,
      notes: data.notes,
    }
    if (isEdit && id) {
      await updateInvoice(id, payload)
    } else {
      await addInvoice(payload as any)
    }
    setSubmitting(false)
    navigate('/invoices')
  }

  const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 })

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{isEdit ? 'Edit Invoice' : 'New Invoice'}</h1>
          <p className="text-muted-foreground">Fill in the invoice details below</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

          {/* Header Info */}
          <Card>
            <CardHeader><CardTitle>Invoice Details</CardTitle></CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="invoice_no" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice No. *</FormLabel>
                    <FormControl><Input placeholder="INV-2026-001" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="date" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date *</FormLabel>
                    <FormControl><Input type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="customer_id" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select customer..." /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {customers.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="order_id" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Linked Order</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Link to order (optional)" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {filteredOrders.map((o) => (
                          <SelectItem key={o.id} value={o.id}>
                            {o.internal_id} — {o.customer_name || 'Unknown'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          {/* Line Items */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Line Items</CardTitle>
                <Button type="button" variant="outline" size="sm" onClick={() => append(newItem())} className="gap-1">
                  <Plus className="h-4 w-4" /> Add Item
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Column headers */}
              <div className="grid grid-cols-[2fr_80px_120px_120px_40px] gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide px-1">
                <span>Description</span>
                <span>Qty</span>
                <span>Unit USD</span>
                <span>Unit RMB</span>
                <span />
              </div>
              {fields.map((field, idx) => (
                <div key={field.id} className="grid grid-cols-[2fr_80px_120px_120px_40px] gap-2 items-start">
                  <FormField control={form.control} name={`items.${idx}.description`} render={({ field }) => (
                    <FormItem>
                      <FormControl><Input placeholder="Item description" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`items.${idx}.qty`} render={({ field }) => (
                    <FormItem>
                      <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`items.${idx}.unit_price_usd`} render={({ field }) => (
                    <FormItem>
                      <FormControl><Input type="number" step="0.01" placeholder="0.00" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name={`items.${idx}.unit_price_rmb`} render={({ field }) => (
                    <FormItem>
                      <FormControl><Input type="number" step="0.01" placeholder="0.00" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive mt-0.5"
                    onClick={() => fields.length > 1 && remove(idx)}
                    disabled={fields.length <= 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {/* Row totals summary */}
              <div className="mt-2 pt-2 border-t grid grid-cols-[2fr_80px_120px_120px_40px] gap-2 text-sm text-muted-foreground">
                <span className="font-medium">Subtotal</span>
                <span />
                <span className="font-mono text-foreground">${fmt(preview.baseUsd)}</span>
                <span className="font-mono text-foreground">¥{fmt(preview.baseRmb)}</span>
                <span />
              </div>
            </CardContent>
          </Card>

          {/* Charges */}
          <Card>
            <CardHeader><CardTitle>Additional Charges</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-3 gap-4">
              <FormField control={form.control} name="commission_pct" render={({ field }) => (
                <FormItem>
                  <FormLabel>Commission (%)</FormLabel>
                  <FormControl><Input type="number" step="0.01" min="0" max="100" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="inland_cost_usd" render={({ field }) => (
                <FormItem>
                  <FormLabel>Inland Cost USD ($)</FormLabel>
                  <FormControl><Input type="number" step="0.01" min="0" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="inland_cost_rmb" render={({ field }) => (
                <FormItem>
                  <FormLabel>Inland Cost RMB (¥)</FormLabel>
                  <FormControl><Input type="number" step="0.01" min="0" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          {/* Totals Summary */}
          <Card className="bg-muted/30">
            <CardHeader><CardTitle>Invoice Totals</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Items subtotal</span>
                    <span className="font-mono">${fmt(preview.baseUsd)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Commission ({watchedCommission}%)</span>
                    <span className="font-mono">${fmt(preview.commUsd)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Inland cost</span>
                    <span className="font-mono">${fmt(preview.inUsd)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 font-semibold text-base">
                    <span>Grand Total USD</span>
                    <span className="font-mono text-primary">${fmt(preview.totalUsd)}</span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Items subtotal</span>
                    <span className="font-mono">¥{fmt(preview.baseRmb)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Commission ({watchedCommission}%)</span>
                    <span className="font-mono">¥{fmt(preview.commRmb)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Inland cost</span>
                    <span className="font-mono">¥{fmt(preview.inRmb)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 font-semibold text-base">
                    <span>Grand Total RMB</span>
                    <span className="font-mono text-primary">¥{fmt(preview.totalRmb)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardContent className="pt-6">
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl><Textarea placeholder="Additional notes..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" className="min-w-[140px]" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Invoice'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
