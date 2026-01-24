import { useParams, Link, useNavigate } from 'react-router-dom'
import useOrderStore from '@/stores/orderStore'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { ProfitSummary } from '@/components/orders/ProfitSummary'
import { CustomerPaymentSection } from '@/components/orders/CustomerPaymentSection'
import { SupplierSection } from '@/components/orders/SupplierSection'

export default function OrderDetail() {
  const { customer_invoice } = useParams<{ customer_invoice: string }>()
  const { orders, deleteOrder } = useOrderStore()
  const navigate = useNavigate()

  // Note: Route param is named 'customer_invoice' but in list we link by ID now.
  // We need to adjust App.tsx route or handle find logic.
  // Let's assume ID is passed in URL for precise fetching, but if 'customer_invoice' is passed as param name we treat it as ID or Invoice.
  // Best practice: Use ID.
  // Current App.tsx: <Route path="/orders-amount/:customer_invoice" element={<OrderDetail />} />
  // I should find by ID first, then Invoice.

  const order =
    orders.find((o) => o.id === customer_invoice) ||
    orders.find((o) => o.invoice_no === customer_invoice)

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <h2 className="text-2xl font-bold">Pedido não encontrado</h2>
        <Button className="mt-4" onClick={() => navigate('/orders-amount')}>
          Voltar
        </Button>
      </div>
    )
  }

  const handleDelete = () => {
    if (
      confirm(
        'Tem certeza que deseja excluir este pedido e todos os dados vinculados?',
      )
    ) {
      deleteOrder(order.id)
      navigate('/orders-amount')
    }
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/orders-amount">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              {order.customer_name}
              <span className="text-muted-foreground font-normal text-lg">
                / {order.invoice_no}
              </span>
            </h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
              <Badge variant="outline">{order.internal_id}</Badge>
              <span>{order.order_date}</span>
              <Badge
                className={
                  order.status === 'Paid Total'
                    ? 'bg-green-500'
                    : order.status === 'Paid Partial'
                      ? 'bg-blue-500'
                      : 'bg-gray-500'
                }
              >
                {order.status}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-2" /> Excluir Pedido
          </Button>
        </div>
      </div>

      {/* Profit Analysis */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Análise Financeira</h2>
        <ProfitSummary order={order} />
      </section>

      {/* Customer Section */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <CustomerPaymentSection order={order} />
          <SupplierSection order={order} />
        </div>

        <div className="space-y-6">
          {/* Info Side Panel - Could contain attachments, history logs, etc in future */}
          <div className="rounded-lg border bg-muted/20 p-4">
            <h3 className="font-semibold mb-2">Detalhes Rápidos</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxa Câmbio:</span>
                <span>{order.exchange_rate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">ID Interno:</span>
                <span>{order.internal_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Moeda Base:</span>
                <span>{order.currency}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
