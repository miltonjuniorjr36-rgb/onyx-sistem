import { useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useCustomerStore } from '@/stores/customerStore'
import { useOrderStore } from '@/stores/orderStore'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { CustomerLedger } from '@/components/customers/CustomerLedger'
import { CustomerFinancialOverview } from '@/components/customers/CustomerFinancialOverview'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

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

  // Calculate Aggregates based on User Story requirements
  const financialSummary = useMemo(() => {
    // Initialize totals
    const summary = {
      totalOrdersUSD: 0,
      totalPaidUSD: 0, // Sent by customer
      totalOrdersRMB: 0,
      totalPaidRMB: 0, // Sent by customer
    }

    // 1. Calculate Total Orders (Sum of total_value by currency)
    customerOrders.forEach((order) => {
      if (order.currency === 'USD') {
        summary.totalOrdersUSD += order.total_value
      } else {
        summary.totalOrdersRMB += order.total_value
      }

      // 2. Calculate Order-Linked Payments (New Money Only)
      // We exclude payments that came from existing credits (credit_id is present)
      if (order.customer_payments) {
        order.customer_payments.forEach((payment) => {
          // If payment has a credit_id, it means it was paid using internal credit, not new money sent.
          if (!payment.credit_id) {
            if (payment.currency === 'USD') {
              summary.totalPaidUSD += payment.amount
            } else {
              summary.totalPaidRMB += payment.amount
            }
          }
        })
      }
    })

    // 3. Calculate Unlinked Credits / Deposits (New Money Only)
    // We exclude credits that were generated from order excess (source_order_id is present)
    customerCredits.forEach((credit) => {
      // If credit has a source_order_id, it means it's change/excess from an order payment, not new money.
      if (!credit.source_order_id) {
        if (credit.currency === 'USD') {
          summary.totalPaidUSD += credit.amount
        } else {
          summary.totalPaidRMB += credit.amount
        }
      }
    })

    return summary
  }, [customerOrders, customerCredits])

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <h2 className="text-2xl font-bold">{t('customers.no_customers')}</h2>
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

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Completed / Fully Settled':
      case 'Paid Total':
        return 'bg-green-500 hover:bg-green-600 text-white'
      case 'Customer Paid / Waiting Supplier Payment':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'Partially Paid by Customer':
      case 'Paid Partial':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'Pending Customer Payment':
      case 'Awaiting Payment':
        return 'text-muted-foreground border-dashed'
      default:
        return 'bg-secondary'
    }
  }

  const simplifyStatus = (status: string) => {
    if (status === 'Completed / Fully Settled') return 'Completed'
    if (status === 'Customer Paid / Waiting Supplier Payment')
      return 'Paid / Supplier Pending'
    if (status === 'Partially Paid by Customer') return 'Partial'
    if (status === 'Pending Customer Payment') return 'Pending'
    return status
  }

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

      {/* Financial Overview Component */}
      <CustomerFinancialOverview
        summary={financialSummary}
        customer={customer}
      />

      {/* Tabs */}
      <Tabs defaultValue="orders" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="orders">
            {t('customers.order_history')}
          </TabsTrigger>
          <TabsTrigger value="credits">Credits / Deposits</TabsTrigger>
          <TabsTrigger value="ledger">Wallet Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <div className="rounded-md border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('order_form.internal_id')}</TableHead>
                  <TableHead>{t('order_form.order_date')}</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead className="text-right">
                    {t('dashboard.total_value')}
                  </TableHead>
                  <TableHead className="text-right">
                    Total Paid (Applied)
                  </TableHead>
                  <TableHead className="text-right">
                    Outstanding Balance
                  </TableHead>
                  <TableHead className="text-right text-orange-600">
                    Credit Generated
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
                      colSpan={9}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No orders linked to this customer.
                    </TableCell>
                  </TableRow>
                ) : (
                  customerOrders.map((order) => {
                    const currencySymbol = order.currency === 'USD' ? '$' : '¥'

                    // Calculate totals for display in table row
                    let totalApplied = 0
                    let totalExcess = 0

                    order.customer_payments?.forEach((p) => {
                      // Normalize to Order Currency if needed for display aggregation
                      const applied = p.applied_amount ?? p.amount
                      const excess = p.excess_amount ?? 0
                      const rate = p.exchange_rate || 7.2

                      if (p.currency === order.currency) {
                        totalApplied += applied
                        totalExcess += excess
                      } else {
                        if (order.currency === 'USD') {
                          totalApplied += applied / rate
                          totalExcess += excess / rate
                        } else {
                          totalApplied += applied * rate
                          totalExcess += excess * rate
                        }
                      }
                    })

                    const balance = Math.max(
                      0,
                      order.total_value - totalApplied,
                    )

                    return (
                      <TableRow key={order.id} className="hover:bg-muted/50">
                        <TableCell className="font-medium">
                          {order.internal_id}
                        </TableCell>
                        <TableCell>{order.order_date}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{order.currency}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {currencySymbol} {order.total_value.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right font-mono text-green-600">
                          {currencySymbol}{' '}
                          {totalApplied.toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}
                        </TableCell>
                        <TableCell className="text-right font-mono text-red-600">
                          {currencySymbol}{' '}
                          {balance.toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}
                        </TableCell>
                        <TableCell className="text-right font-mono text-orange-600">
                          {totalExcess > 0 ? (
                            <span className="font-bold">
                              {currencySymbol}{' '}
                              {totalExcess.toLocaleString(undefined, {
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          ) : (
                            <span className="text-muted-foreground opacity-30">
                              -
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn(
                              'whitespace-nowrap',
                              getStatusClass(order.status),
                            )}
                            variant="secondary"
                          >
                            {simplifyStatus(order.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" asChild>
                              <Link to={`/orders-amount/${order.id}/edit`}>
                                <Edit className="h-4 w-4" />
                              </Link>
                            </Button>
                            <Button variant="ghost" size="sm" asChild>
                              <Link to={`/orders-amount/${order.id}`}>
                                {t('common.details')}
                              </Link>
                            </Button>
                          </div>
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

        <TabsContent value="ledger">
          <CustomerLedger customerId={customer.id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
