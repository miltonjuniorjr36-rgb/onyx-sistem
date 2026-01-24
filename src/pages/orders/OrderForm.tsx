import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useNavigate, useParams } from 'react-router-dom'
import useOrderStore from '@/stores/orderStore'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { ArrowLeft, Paperclip, X } from 'lucide-react'
import { Currency } from '@/types'

const orderSchema = z.object({
  internal_id: z.string().min(1, 'ID Interno é obrigatório'),
  customer_name: z.string().min(1, 'Nome do cliente é obrigatório'),
  invoice_no: z.string().min(1, 'Fatura é obrigatória'),
  order_date: z.string().min(1, 'Data é obrigatória'),
  total_value: z.coerce.number().min(0, 'O valor deve ser positivo'),
  currency: z.enum(['USD', 'RMB']),
  status: z.enum([
    'Awaiting Payment',
    'In Production',
    'Shipped',
    'Finished',
    'Paid Total',
    'Paid Partial',
  ] as const),
  invoice_attachment: z
    .object({
      name: z.string(),
      url: z.string(),
      type: z.string(),
    })
    .optional(),
})

export default function OrderForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { addOrder, updateOrder, orders } = useOrderStore()

  const isEdit = !!id
  const existingOrder = orders.find((o) => o.id === id)

  const form = useForm<z.infer<typeof orderSchema>>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      internal_id: '',
      customer_name: '',
      invoice_no: '',
      order_date: new Date().toISOString().split('T')[0],
      total_value: 0,
      currency: 'USD',
      status: 'Awaiting Payment',
      invoice_attachment: undefined,
    },
  })

  useEffect(() => {
    if (isEdit && existingOrder) {
      form.reset({
        internal_id: existingOrder.internal_id,
        customer_name: existingOrder.customer_name,
        invoice_no: existingOrder.invoice_no,
        order_date: existingOrder.order_date,
        total_value: existingOrder.total_value,
        currency: existingOrder.currency,
        status: existingOrder.status,
        invoice_attachment: existingOrder.invoice_attachment,
      })
    }
  }, [isEdit, existingOrder, form])

  const onSubmit = (data: z.infer<typeof orderSchema>) => {
    if (isEdit && id) {
      updateOrder(id, data)
      toast.success('Pedido atualizado com sucesso!')
    } else {
      addOrder({
        ...data,
        customer_payments: [],
        suppliers: [],
      })
      toast.success('Pedido criado com sucesso!')
    }
    navigate('/orders-amount')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {isEdit ? 'Editar Pedido' : 'Novo Pedido'}
          </h1>
          <p className="text-muted-foreground">
            Preencha os dados principais do pedido.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dados Gerais</CardTitle>
              <CardDescription>
                Estes dados identificam o pedido e o cliente.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="internal_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nº Pedido / Ref</FormLabel>
                      <FormControl>
                        <Input placeholder="ORD-000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="order_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data do Pedido</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="customer_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Cliente</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Cliente A" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="invoice_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fatura (Invoice)</FormLabel>
                      <FormControl>
                        <Input placeholder="INV-2024-..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="invoice_attachment"
                  render={({ field: { value, onChange, ...fieldProps } }) => (
                    <FormItem>
                      <FormLabel>Anexo de Invoice</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          {!value ? (
                            <Input
                              {...fieldProps}
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg"
                              className="cursor-pointer file:text-foreground"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) {
                                  const reader = new FileReader()
                                  reader.onloadend = () => {
                                    onChange({
                                      name: file.name,
                                      url: reader.result as string,
                                      type: file.type,
                                    })
                                  }
                                  reader.readAsDataURL(file)
                                }
                              }}
                            />
                          ) : (
                            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md border border-dashed border-primary/20">
                              <Paperclip className="h-4 w-4 text-primary" />
                              <span className="flex-1 truncate text-sm font-medium">
                                {value.name}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={() => onChange(undefined)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 items-end">
                <FormField
                  control={form.control}
                  name="total_value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valor do Pedido</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input type="number" step="0.01" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Moeda</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="RMB">RMB (¥)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status Inicial</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Awaiting Payment">
                          Aguardando Pagamento
                        </SelectItem>
                        <SelectItem value="In Production">
                          Em Produção
                        </SelectItem>
                        <SelectItem value="Shipped">Enviado</SelectItem>
                        <SelectItem value="Finished">Finalizado</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              Cancelar
            </Button>
            <Button type="submit" className="min-w-[150px]">
              {isEdit ? 'Salvar Alterações' : 'Criar Pedido'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
