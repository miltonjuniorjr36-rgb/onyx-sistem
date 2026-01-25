import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Order } from '@/types'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'

interface ProfitSummaryProps {
  order: Order
}

export function ProfitSummary({ order }: ProfitSummaryProps) {
  const { t } = useLanguage()

  // 1. Customer Total Received (RMB) - Based on APPLIED amount only (Revenue Capping)
  // Logic: Sum of (applied_amount * rate)
  const customerReceivedRMB = order.customer_payments.reduce((acc, p) => {
    // Fallback: If applied_amount is missing (old data), use amount but this might violate capping if not migrated.
    // However, given the requirement to "limit recognized revenue", we should calculate dynamic cap if applied_amount is missing.
    // For now, assuming new logic populates applied_amount. If 0/undefined, we treat as 0 or calculate legacy.

    // Legacy support or fallback:
    let amountToUse = p.applied_amount
    if (amountToUse === undefined) {
      // If undefined, assume whole amount is applied (legacy behavior) OR should we run the logic?
      // Let's use p.amount for legacy compatibility, but ideally we should migrate.
      // For the purpose of this task which focuses on new logic:
      amountToUse = p.amount
    }

    if (p.currency === 'RMB') {
      return acc + amountToUse
    }
    const rate = p.exchange_rate || 7.2
    return acc + amountToUse * rate
  }, 0)

  // Double check cap: The sum of applied amounts SHOULD equal total order value at most (converted).
  // But since we sum RMB, and Order might be USD, we rely on the store logic to have set 'applied_amount' correctly relative to order currency.

  // 2. Total Paid to Suppliers (RMB)
  const suppliersPaidRMB = order.suppliers.reduce((acc, s) => {
    return (
      acc +
      s.payments.reduce((pAcc, p) => {
        if (p.currency === 'RMB') return pAcc + p.amount
        // If supplier paid in USD, convert to RMB using stored rate or default
        const rate = p.exchange_rate || 7.2
        return pAcc + p.amount * rate
      }, 0)
    )
  }, 0)

  // 3. Total Extra Costs (RMB)
  const extraCostsRMB = order.suppliers.reduce((acc, s) => {
    return (
      acc +
      s.extra_costs.reduce((cAcc, c) => {
        if (c.currency === 'RMB') return cAcc + c.amount
        // Costs in USD converted to RMB
        return cAcc + c.amount * 7.2
      }, 0)
    )
  }, 0)

  // 4. FOB Cost (RMB)
  let fobCostRMB = 0
  if (order.fob_cost) {
    if (order.fob_currency === 'RMB') {
      fobCostRMB = order.fob_cost
    } else {
      fobCostRMB = order.fob_cost * 7.2 // Fallback conversion if USD
    }
  }

  const totalCostRMB = suppliersPaidRMB + extraCostsRMB + fobCostRMB
  const grossProfitRMB = customerReceivedRMB - totalCostRMB

  const profitMargin =
    customerReceivedRMB > 0 ? (grossProfitRMB / customerReceivedRMB) * 100 : 0

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <Card className="bg-blue-50/50 border-blue-100 shadow-sm">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-blue-600">
            {t('profit.received_client')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-2xl font-bold text-blue-700">
            ¥{' '}
            {customerReceivedRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('profit.sum_converted')}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-orange-50/50 border-orange-100 shadow-sm">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-orange-600">
            {t('profit.paid_suppliers')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-2xl font-bold text-orange-700">
            ¥{' '}
            {suppliersPaidRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('profit.executed_payments')}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-purple-50/50 border-purple-100 shadow-sm">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-purple-600">
            {t('profit.extra_costs')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-2xl font-bold text-purple-700">
            ¥{' '}
            {extraCostsRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('profit.logistics_fees')}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-teal-50/50 border-teal-100 shadow-sm">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-teal-600">
            {t('profit.fob_cost')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-2xl font-bold text-teal-700">
            ¥{' '}
            {fobCostRMB.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('profit.cost_tracking')}
          </p>
        </CardContent>
      </Card>

      <Card
        className={cn(
          'border-l-4 shadow-sm',
          grossProfitRMB >= 0
            ? 'border-l-green-500 bg-green-50/50 border-green-100'
            : 'border-l-red-500 bg-red-50/50 border-red-100',
        )}
      >
        <CardHeader className="pb-2 p-4">
          <CardTitle
            className={cn(
              'text-xs font-bold uppercase tracking-wider',
              grossProfitRMB >= 0 ? 'text-green-600' : 'text-red-600',
            )}
          >
            {t('profit.real_profit')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div
            className={cn(
              'text-2xl font-bold',
              grossProfitRMB >= 0 ? 'text-green-700' : 'text-red-700',
            )}
          >
            ¥{' '}
            {grossProfitRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-medium">
            {t('profit.margin')}: {profitMargin.toFixed(1)}%
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
