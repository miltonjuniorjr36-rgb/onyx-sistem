import { useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useCustomerStore } from '@/stores/customerStore'
import { useOrderStore } from '@/stores/orderStore'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ArrowLeft, Edit, Trash2, Mail, Phone, Building } from 'lucide-react'
import { toast } from 'sonner'
import { useLanguage } from '@/contexts/LanguageContext'
import { CustomerCreditsSection } from '@/components/customers/CustomerCreditsSection'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>()
  const { customers, deleteCustomer, credits } = useCustomerStore()
  const { orders } = useOrderStore()
  const { t } = useLanguage()
  const navigate = useNavigate()

  const customer = customers.find((c) => c.id === id)

  // Filter orders for this customer
  const customerOrders = useMemo(() => {
    if (!customer) return []
    return orders.filter((o) => o.customer_id === customer.id)
  }, [orders, customer])

  // Filter credits for this customer
  const customerCredits = useMemo(() => {
    if (!customer) return []
    return credits.filter((c) => c.customer_id === customer.id)
  }, [credits, customer])

  // Calculate Aggregates
  const financialSummary = useMemo(() => {
    let totalValueUSD = 0
    let totalReceivedUSD = 0
    let totalValueRMB = 0
    let totalReceivedRMB = 0

    // 1. Process Orders (Linked Payments)
    customerOrders.forEach((order) => {
      // Order Value
      if (order.currency === 'USD') {
        totalValueUSD += order.total_value
        totalValueRMB += order.total_value * 7.2
      } else {
        totalValueUSD += order.total_value / 7.2
        totalValueRMB += order.total_value
      }

      // Received Value from Orders
      const orderReceivedRMB = order.customer_payments.reduce((sum, p) => {
        if (p.currency === 'RMB') return sum + p.amount
        return sum + p.amount * (p.exchange_rate || 7.2)
      }, 0)

      const orderReceivedUSD = order.customer_payments.reduce((sum, p) => {
        if (p.currency === 'USD') return sum + p.amount
        return sum + p.amount / (p.exchange_rate || 7.2)
      }, 0)

      totalReceivedRMB += orderReceivedRMB
      totalReceivedUSD += orderReceivedUSD
    })

    // 2. Process Credits (Unlinked Payments)
    customerCredits.forEach((credit) => {
      if (credit.currency === 'USD') {
        totalReceivedUSD += credit.amount
        totalReceivedRMB += credit.amount * 7.2
      } else {
        totalReceivedUSD += credit.amount / 7.2
        totalReceivedRMB += credit.amount
      }
    })

    const balanceUSD = totalReceivedUSD - totalValueUSD
    const balanceRMB = totalReceivedRMB - totalValueRMB

    return {
      totalValueUSD,
      totalReceivedUSD,
      balanceUSD, // Positive means Credit, Negative means Dept
      totalValueRMB,
      totalReceivedRMB,
      balanceRMB,
    }
  }, [customerOrders, customerCredits])

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <h2 className="text-2xl font-bold mb-2">
          {t('customers.no_customers')}
        </h2>
        <Button onClick={() => navigate('/customers')}>
          {t('common.back')}
        </Button>
      </div>
    )
  }

  const handleDelete = () => {
    if (confirm(t('common.warning'))) {
      deleteCustomer(customer.id)
      toast.success(t('common.delete'))
      navigate('/customers')
    }
  }

  const isCreditPositive = financialSummary.balanceUSD >= 0

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b pb-6">
        <div className="flex items-start gap-4">
          <Link to="/customers">
            <Button variant="ghost" size="icon" className="mt-1">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold tracking-tight">
                {customer.name}
              </h1>
              <Badge variant="outline" className="text-sm">
                {t('customers.created_at')}: {customer.created_at}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-2">
              {customer.company_name && (
                <div className="flex items-center gap-1">
                  <Building className="h-3.5 w-3.5" />
                  {customer.company_name}
                </div>
              )}
              {customer.email && (
                <div className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {customer.email}
                </div>
              )}
              {customer.phone && (
                <div className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {customer.phone}
                </div>
              )}
            </div>
            {customer.notes && (
              <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                {customer.notes}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/customers/${customer.id}/edit`}>
            <Button variant="outline" size="sm">
              <Edit className="h-4 w-4 mr-2" /> {t('common.edit')}
            </Button>
          </Link>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-2" /> {t('common.delete')}
          </Button>
        </div>
      </div>

      {/* Financial Overview Cards */}
      <section>
        <h2 className="text-xl font-semibold mb-4">
          {t('customers.financial_overview')}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-blue-50/50 border-blue-100">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium uppercase text-blue-800">
                {t('customers.total_value')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900">
                ${' '}
                {financialSummary.totalValueUSD.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                ¥{' '}
                {financialSummary.totalValueRMB.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-green-50/50 border-green-100">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium uppercase text-green-800">
                Total Paid (Linked + Credits)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900">
                ${' '}
                {financialSummary.totalReceivedUSD.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                ¥{' '}
                {financialSummary.totalReceivedRMB.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </div>
            </CardContent>
          </Card>
          <Card
            className={
              isCreditPositive
                ? 'bg-emerald-50/50 border-emerald-100'
                : 'bg-red-50/50 border-red-100'
            }
          >
            <CardHeader className="pb-2">
              <CardTitle
                className={`text-sm font-medium uppercase ${isCreditPositive ? 'text-emerald-800' : 'text-red-800'}`}
              >
                {isCreditPositive
                  ? 'Credit Balance (Surplus)'
                  : 'Outstanding Balance (Debt)'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${isCreditPositive ? 'text-emerald-900' : 'text-red-900'}`}
              >
                ${' '}
                {Math.abs(financialSummary.balanceUSD).toLocaleString(
                  undefined,
                  {
                    maximumFractionDigits: 0,
                  },
                )}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                ¥{' '}
                {Math.abs(financialSummary.balanceRMB).toLocaleString(
                  undefined,
                  {
                    maximumFractionDigits: 0,
                  },
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Tabs for Order History and Credits */}
      <Tabs defaultValue="orders" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="orders">
            {t('customers.order_history')}
          </TabsTrigger>
          <TabsTrigger value="credits">Credits / Unlinked Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <div className="rounded-md border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('order_form.internal_id')}</TableHead>
                  <TableHead>{t('order_form.order_date')}</TableHead>
                  <TableHead>{t('order_form.invoice_no')}</TableHead>
                  <TableHead className="text-right">
                    {t('dashboard.total_value')}
                  </TableHead>
                  <TableHead className="text-right">
                    {t('order_detail.amount_received')}
                  </TableHead>
                  <TableHead className="text-right">
                    {t('order_detail.balance_due')}
                  </TableHead>
                  <TableHead>{t('common.status')}</TableHead>
                  <TableHead className="text-right">
                    {t('common.actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerOrders.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No orders linked to this customer.
                    </TableCell>
                  </TableRow>
                ) : (
                  customerOrders.map((order) => {
                    const currencySymbol = order.currency === 'USD' ? '$' : '¥'
                    const totalReceived = order.customer_payments.reduce(
                      (acc, p) => {
                        if (p.currency === order.currency) return acc + p.amount
                        const rate = p.exchange_rate || 7.2
                        if (order.currency === 'USD')
                          return acc + p.amount / rate
                        return acc + p.amount * rate
                      },
                      0,
                    )
                    const balance = Math.max(
                      0,
                      order.total_value - totalReceived,
                    )

                    return (
                      <TableRow key={order.id} className="hover:bg-muted/50">
                        <TableCell className="font-medium">
                          {order.internal_id}
                        </TableCell>
                        <TableCell>{order.order_date}</TableCell>
                        <TableCell>{order.invoice_no}</TableCell>
                        <TableCell className="text-right font-mono">
                          {currencySymbol} {order.total_value.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right font-mono text-green-600">
                          {currencySymbol}{' '}
                          {totalReceived.toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}
                        </TableCell>
                        <TableCell className="text-right font-mono text-red-600">
                          {currencySymbol}{' '}
                          {balance.toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {t(
                              `status.${order.status.toLowerCase().replace(/ /g, '_')}`,
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/orders-amount/${order.id}`}>
                              {t('common.details')}
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="credits">
          <CustomerCreditsSection
            customer={customer}
            credits={customerCredits}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
