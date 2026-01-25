import { Order } from '@/types'
import { Card, CardContent } from '@/components/ui/card'
import { useLanguage } from '@/contexts/LanguageContext'
import { TrendingUp, DollarSign, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ProfitSummaryProps {
  order: Order
}

export function ProfitSummary({ order }: ProfitSummaryProps) {
  const { t } = useLanguage()

  // Helper to convert to RMB
  const toRMB = (amount: number, currency: string, rate: number = 7.2) => {
    if (currency === 'RMB') return amount
    return amount * rate
  }

  // 1. Total Received from Customer in RMB (Actual)
  const totalReceivedRMB = order.customer_payments.reduce((acc, p) => {
    // Only count amount APPLIED to this order
    const amount = p.applied_amount ?? p.amount
    return acc + toRMB(amount, p.currency, p.exchange_rate)
  }, 0)

  // 2. Total Supplier Payments in RMB (Actual)
  const totalSupplierPaidRMB = order.suppliers.reduce((acc, s) => {
    const paymentsRMB = s.payments.reduce(
      (pAcc, p) => pAcc + toRMB(p.amount, p.currency, p.exchange_rate),
      0,
    )
    const extraCostsRMB = s.extra_costs.reduce(
      (cAcc, c) => cAcc + toRMB(c.amount, c.currency),
      0,
    )
    return acc + paymentsRMB + extraCostsRMB
  }, 0)

  // 3. FOB Cost in RMB (Cost)
  const fobCostRMB = order.fob_cost
    ? toRMB(order.fob_cost, order.fob_currency || 'RMB')
    : 0

  // Profit = Revenue - Costs
  const profitRMB = totalReceivedRMB - totalSupplierPaidRMB - fobCostRMB

  // Margin = Profit / Revenue
  const margin = totalReceivedRMB > 0 ? (profitRMB / totalReceivedRMB) * 100 : 0

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card className="bg-slate-50 border-slate-200">
        <CardContent className="p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {t('profit.received_client')}
            </p>
            <h3 className="text-2xl font-bold text-slate-700 mt-1">
              ¥{' '}
              {totalReceivedRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Converted to RMB
            </p>
          </div>
          <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
            <DollarSign className="h-5 w-5" />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-50 border-slate-200">
        <CardContent className="p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {t('profit.cost_tracking')}
            </p>
            <h3 className="text-2xl font-bold text-orange-600 mt-1">
              ¥{' '}
              {(totalSupplierPaidRMB + fobCostRMB).toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Suppliers + FOB + Extra
            </p>
          </div>
          <div className="h-10 w-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
            <Wallet className="h-5 w-5" />
          </div>
        </CardContent>
      </Card>

      <Card
        className={cn(
          'border-slate-200',
          profitRMB >= 0 ? 'bg-green-50/50' : 'bg-red-50/50',
        )}
      >
        <CardContent className="p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {t('profit.real_profit')}
            </p>
            <h3
              className={cn(
                'text-2xl font-bold mt-1',
                profitRMB >= 0 ? 'text-green-700' : 'text-red-700',
              )}
            >
              ¥{' '}
              {profitRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={cn(
                  'text-xs font-medium px-1.5 py-0.5 rounded',
                  profitRMB >= 0
                    ? 'bg-green-200 text-green-800'
                    : 'bg-red-200 text-red-800',
                )}
              >
                {margin.toFixed(1)}% Margin
              </span>
            </div>
          </div>
          <div
            className={cn(
              'h-10 w-10 rounded-full flex items-center justify-center',
              profitRMB >= 0
                ? 'bg-green-100 text-green-600'
                : 'bg-red-100 text-red-600',
            )}
          >
            <TrendingUp className="h-5 w-5" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
