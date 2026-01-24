import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import useOrderStore from '@/stores/orderStore'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { OrderEntry } from '@/types'

const orderSchema = z.object({
  no: z.string().optional(),
  customer_name: z.string().min(1, 'Nome do cliente é obrigatório'),
  customer_invoice: z.string().min(1, 'Fatura do cliente é obrigatória'),
  received_date: z.string(),
  received_usd: z.coerce.number().min(0),
  exchange_rate: z.coerce.number().min(0),
  received_rmb: z.coerce.number().min(0),
  supplier_name: z.string().optional(),
  supplier_invoice: z.string().optional(),
  paid_to_suppliers_date: z.string().optional(),
  pay_1_amount: z.coerce.number().min(0),
  pay_2_date: z.string().optional(),
  pay_2_amount: z.coerce.number().min(0),
  remark: z.string().optional(),
  balance: z.coerce.number(),
})

export default function OrderForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const invoiceParam = searchParams.get('invoice')
  const { orders, addOrder, updateOrder, getOrdersByInvoice } = useOrderStore()

  const isEdit = !!id
  const existingOrder = id ? orders.find((o) => o.id === id) : null

  // Pre-fill data if adding to existing invoice
  const relatedOrder = invoiceParam ? getOrdersByInvoice(invoiceParam)[0] : null

  const form = useForm<z.infer<typeof orderSchema>>({
    resolver: zodResolver(orderSchema),
    defaultValues: existingOrder || {
      no: relatedOrder?.no || '',
      customer_name: relatedOrder?.customer_name || '',
      customer_invoice: relatedOrder?.customer_invoice || invoiceParam || '',
      received_date: new Date().toISOString().split('T')[0],
      received_usd: 0,
      exchange_rate: 0,
      received_rmb: 0,
      supplier_name: '',
      supplier_invoice: '',
      paid_to_suppliers_date: '',
      pay_1_amount: 0,
      pay_2_date: '',
      pay_2_amount: 0,
      remark: '',
      balance: 0,
    },
  })

  // Watch for auto-calculation
  const received_usd = form.watch('received_usd')
  const exchange_rate = form.watch('exchange_rate')

  useEffect(() => {
    if (received_usd && exchange_rate) {
      const calculatedRMB = (received_usd * exchange_rate).toFixed(2)
      form.setValue('received_rmb', parseFloat(calculatedRMB))
    }
  }, [received_usd, exchange_rate, form])

  const onSubmit = (data: z.infer<typeof orderSchema>) => {
    // Basic casting to match OrderEntry type since z.coerce.number produces numbers
    const payload = {
      ...data,
      no: data.no || '',
      supplier_name: data.supplier_name || '',
      supplier_invoice: data.supplier_invoice || '',
      paid_to_suppliers_date: data.paid_to_suppliers_date || '',
      pay_2_date: data.pay_2_date || '',
      remark: data.remark || '',
    }

    if (isEdit && id) {
      updateOrder(id, payload)
      toast.success('Pedido atualizado com sucesso!')
    } else {
      addOrder(payload)
      toast.success('Pedido criado com sucesso!')
    }
    navigate('/orders-amount')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          {isEdit ? 'Editar Pedido' : 'Novo Pedido'}
        </h1>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Cancelar
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cliente & Recebimento</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="no"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>No.</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customer_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Cliente *</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customer_invoice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fatura (Invoice) *</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="received_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data Recebimento</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="received_usd"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recebido (USD)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="exchange_rate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Taxa Câmbio</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.0001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="received_rmb"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recebido (RMB)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Fornecedor & Pagamentos</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="supplier_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome Fornecedor</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="supplier_invoice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fatura Fornecedor</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="paid_to_suppliers_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data Pagamento</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="pay_1_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pagamento 1 (RMB)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="pay_2_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data Pagamento 2</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="pay_2_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pagamento 2 (RMB)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Detalhes Finais</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <FormField
                control={form.control}
                name="remark"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observação</FormLabel>
                    <FormControl>
                      <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="balance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Saldo</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
              Cancelar
            </Button>
            <Button type="submit" className="min-w-[150px]">
              Salvar Pedido
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
