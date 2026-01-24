import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Order } from '@/types'
import { cn } from '@/lib/utils'

interface ProfitSummaryProps {
  order: Order
}

export function ProfitSummary({ order }: ProfitSummaryProps) {
  // Helper to convert to RMB
  const toRMB = (amount: number, currency: string, rate: number = 1) => {
    if (currency === 'RMB') return amount
    // If USD, use provided rate. If rate is 0 or undefined, assume 1 (to avoid NaN) or handle appropriately
    return amount * (rate || 0)
  }

  // 1. Customer Total Received (RMB) - Purely based on payments & their specific rates
  const customerReceivedRMB = order.customer_payments.reduce((acc, p) => {
    return acc + toRMB(p.amount, p.currency, p.exchange_rate)
  }, 0)

  // 2. Total Paid to Suppliers (RMB)
  // Assuming supplier payments in USD use their own exchange rate if available, or we might need to assume a standard if missing.
  // Currently, Payment type has exchange_rate.
  const suppliersPaidRMB = order.suppliers.reduce((acc, s) => {
    return (
      acc +
      s.payments.reduce(
        (pAcc, p) => pAcc + toRMB(p.amount, p.currency, p.exchange_rate || 7.2),
        0,
      )
    )
  }, 0)

  // 3. Total Extra Costs (RMB)
  const extraCostsRMB = order.suppliers.reduce((acc, s) => {
    // Extra costs don't have exchange rate in type, assume RMB if currency is RMB, or 7.2 if USD (fallback)
    // Actually, usually costs are entered in the currency they are paid.
    return (
      acc +
      s.extra_costs.reduce((cAcc, c) => {
        if (c.currency === 'RMB') return cAcc + c.amount
        return cAcc + c.amount * 7.2
      }, 0)
    )
  }, 0)

  const totalCostRMB = suppliersPaidRMB + extraCostsRMB
  const grossProfitRMB = customerReceivedRMB - totalCostRMB

  // Margin based on Received Amount, not Total Order Value
  const profitMargin =
    customerReceivedRMB > 0 ? (grossProfitRMB / customerReceivedRMB) * 100 : 0

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card className="bg-blue-50/50 border-blue-100">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-blue-600">
            Total Recebido (Cliente)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-700">
            ¥{' '}
            {customerReceivedRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {order.customer_payments.length} pagamento(s)
          </p>
        </CardContent>
      </Card>

      <Card className="bg-orange-50/50 border-orange-100">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-orange-600">
            Pago a Fornecedores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-700">
            ¥{' '}
            {suppliersPaidRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Baseado em {order.suppliers.length} fornecedor(es)
          </p>
        </CardContent>
      </Card>

      <Card className="bg-purple-50/50 border-purple-100">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-purple-600">
            Custos Extras
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-700">
            ¥{' '}
            {extraCostsRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Taxas, transporte, etc.
          </p>
        </CardContent>
      </Card>

      <Card
        className={cn(
          'border-l-4',
          grossProfitRMB >= 0
            ? 'border-l-green-500 bg-green-50/50 border-green-100'
            : 'border-l-red-500 bg-red-50/50 border-red-100',
        )}
      >
        <CardHeader className="pb-2">
          <CardTitle
            className={cn(
              'text-sm font-medium',
              grossProfitRMB >= 0 ? 'text-green-600' : 'text-red-600',
            )}
          >
            Lucro Real (RMB)
          </CardTitle>
        </CardHeader>
        <CardContent>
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
          <p className="text-xs text-muted-foreground mt-1">
            Margem Real: {profitMargin.toFixed(1)}%
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
