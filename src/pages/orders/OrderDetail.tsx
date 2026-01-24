import { useParams, Link, useNavigate } from 'react-router-dom'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft,
  Trash2,
  Edit,
  Paperclip,
  Download,
  User,
} from 'lucide-react'
import { ProfitSummary } from '@/components/orders/ProfitSummary'
import { CustomerPaymentSection } from '@/components/orders/CustomerPaymentSection'
import { SupplierSection } from '@/components/orders/SupplierSection'
import { FobCostSection } from '@/components/orders/FobCostSection'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'

export default function OrderDetail() {
  const { customer_invoice } = useParams<{ customer_invoice: string }>()
  const { orders, deleteOrder } = useOrderStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const navigate = useNavigate()

  // Permissions
  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  // Support finding by ID or Invoice No for flexible routing
  const order =
    orders.find((o) => o.id === customer_invoice) ||
    orders.find((o) => o.invoice_no === customer_invoice)

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <h2 className="text-2xl font-bold mb-2">
          {t('order_detail.not_found')}
        </h2>
        <Button onClick={() => navigate('/orders-amount')}>
          {t('common.back')}
        </Button>
      </div>
    )
  }

  const handleDelete = () => {
    if (confirm(t('order_detail.delete_confirm'))) {
      deleteOrder(order.id)
      navigate('/orders-amount')
    }
  }

  const translateStatus = (status: string) => {
    const key = `status.${status.toLowerCase().replace(/ /g, '_')}`
    return t(key)
  }

  const currencySymbol = order.currency === 'USD' ? '$' : '¥'

  // Calculate received in Order Currency
  const totalReceived = order.customer_payments.reduce((acc, p) => {
    if (p.currency === order.currency) return acc + p.amount
    // Convert for display logic
    const rate = p.exchange_rate || 7.2
    if (order.currency === 'USD' && p.currency === 'RMB')
      return acc + p.amount / rate
    if (order.currency === 'RMB' && p.currency === 'USD')
      return acc + p.amount * rate
    return acc + p.amount
  }, 0)

  const remainingBalance = order.total_value - totalReceived

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b pb-6">
        <div className="flex items-start gap-4">
          <Link to="/orders-amount">
            <Button variant="ghost" size="icon" className="mt-1">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
                {order.customer_name}
                {order.customer_id && (
                  <Link to={`/customers/${order.customer_id}`}>
                    <Button variant="ghost" size="icon" className="h-6 w-6">
                      <User className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </Link>
                )}
              </h1>
              <Badge
                variant="outline"
                className="text-base font-normal px-2 py-0.5"
              >
                {order.internal_id}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                {t('dashboard.invoice')}:{' '}
                <span className="font-medium text-foreground">
                  {order.invoice_no}
                </span>
              </span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span>
                {t('common.date')}: {order.order_date}
              </span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <Badge
                className={
                  order.status === 'Paid Total'
                    ? 'bg-green-500 hover:bg-green-600'
                    : order.status === 'Paid Partial'
                      ? 'bg-blue-500 hover:bg-blue-600'
                      : 'bg-gray-500 hover:bg-gray-600'
                }
              >
                {translateStatus(order.status)}
              </Badge>
            </div>
          </div>
        </div>
        {canEdit && (
          <div className="flex items-center gap-2">
            <Link to={`/orders-amount/${order.id}/edit`}>
              <Button variant="outline" size="sm">
                <Edit className="h-4 w-4 mr-2" /> {t('common.edit')}
              </Button>
            </Link>
            <Button variant="destructive" size="sm" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" /> {t('common.delete')}
            </Button>
          </div>
        )}
      </div>

      {/* Profit Analysis */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">
            {t('order_detail.financial_summary')}
          </h2>
        </div>
        <ProfitSummary order={order} />
      </section>

      {/* Main Content Grid */}
      <section className="grid gap-8 lg:grid-cols-3">
        {/* Left Column: Payments & Suppliers */}
        <div className="lg:col-span-2 space-y-8">
          <CustomerPaymentSection order={order} />
          <FobCostSection order={order} />
          <SupplierSection order={order} />
        </div>

        {/* Right Column: Info & Actions */}
        <div className="space-y-6">
          <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6 sticky top-6">
            <h3 className="font-semibold mb-4 text-lg">
              {t('order_detail.order_details')}
            </h3>
            <div className="space-y-4 text-sm">
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">
                  {t('order_form.internal_id')}
                </span>
                <span className="font-medium">{order.internal_id}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">
                  {t('dashboard.customer')}
                </span>
                <span className="font-medium">
                  {order.customer_id ? (
                    <Link
                      to={`/customers/${order.customer_id}`}
                      className="text-primary hover:underline"
                    >
                      {order.customer_name}
                    </Link>
                  ) : (
                    order.customer_name
                  )}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">
                  {t('order_detail.contract_value')}
                </span>
                <span className="font-medium">
                  {currencySymbol} {order.total_value.toLocaleString()}
                </span>
              </div>
              {/* Added Financial Overview for immediate visibility */}
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">
                  {t('order_detail.amount_received')}
                </span>
                <span className="font-medium text-green-600">
                  {currencySymbol}{' '}
                  {totalReceived.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">
                  {t('order_detail.balance_due')}
                </span>
                <span
                  className={cn(
                    'font-medium',
                    remainingBalance > 0
                      ? 'text-red-600'
                      : 'text-muted-foreground',
                  )}
                >
                  {currencySymbol}{' '}
                  {remainingBalance.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>

              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">
                  {t('order_detail.suppliers_linked')}
                </span>
                <span className="font-medium">{order.suppliers.length}</span>
              </div>

              {order.invoice_attachment && (
                <div className="flex justify-between py-2 border-b items-center">
                  <span className="text-muted-foreground">
                    {t('order_form.invoice_attachment')}
                  </span>
                  <a
                    href={order.invoice_attachment.url}
                    download={order.invoice_attachment.name}
                    className="text-primary hover:underline flex items-center gap-1.5 font-medium max-w-[150px]"
                    title={order.invoice_attachment.name}
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span className="truncate">
                      {order.invoice_attachment.name}
                    </span>
                    <Download className="h-3 w-3 opacity-50" />
                  </a>
                </div>
              )}

              <div className="pt-2">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t('order_detail.profit_note')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
