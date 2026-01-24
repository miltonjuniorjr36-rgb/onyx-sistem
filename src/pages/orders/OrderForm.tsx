import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useNavigate } from 'react-router-dom'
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
import { OrderStatus, Currency } from '@/types'

const orderSchema = z.object({
  internal_id: z.string().min(1, 'ID Interno é obrigatório'),
  customer_name: z.string().min(1, 'Nome do cliente é obrigatório'),
  invoice_no: z.string().min(1, 'Fatura é obrigatória'),
  order_date: z.string().min(1, 'Data é obrigatória'),
  total_value: z.coerce.number().min(0),
  currency: z.enum(['USD', 'RMB']),
  exchange_rate: z.coerce.number().min(0),
  status: z.enum([
    'Awaiting Payment',
    'In Production',
    'Shipped',
    'Finished',
    'Paid Total',
    'Paid Partial',
  ] as const),
})

export default function OrderForm() {
  const navigate = useNavigate()
  const { addOrder } = useOrderStore()

  const form = useForm<z.infer<typeof orderSchema>>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      internal_id: '',
      customer_name: '',
      invoice_no: '',
      order_date: new Date().toISOString().split('T')[0],
      total_value: 0,
      currency: 'USD',
      exchange_rate: 7.2,
      status: 'Awaiting Payment',
    },
  })

  const onSubmit = (data: z.infer<typeof orderSchema>) => {
    addOrder({
      ...data,
      customer_payments: [],
      suppliers: [],
    })
    toast.success('Pedido criado com sucesso!')
    navigate('/orders-amount')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Novo Pedido</h1>
          <p className="text-muted-foreground">
            Preencha os dados iniciais do pedido.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Cancelar
        </Button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dados do Cliente & Pedido</CardTitle>
              <CardDescription>
                Estes dados identificam o pedido no sistema.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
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

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="total_value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valor Total</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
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
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="USD">USD</SelectItem>
                          <SelectItem value="RMB">RMB</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="exchange_rate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Taxa Câmbio (Est.)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.0001" {...field} />
                      </FormControl>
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
            <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
              Cancelar
            </Button>
            <Button type="submit" className="min-w-[150px]">
              Criar Pedido
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
