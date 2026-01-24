import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Order } from '@/types'
import { cn } from '@/lib/utils'

interface ProfitSummaryProps {
  order: Order
}

export function ProfitSummary({ order }: ProfitSummaryProps) {
  // Conversions for Profit Calculation
  // We prioritize the individual payment exchange rate if available

  const toRMB = (amount: number, currency: string) => {
    // For general conversion if not bound to a payment entry
    if (currency === 'RMB') return amount
    if (currency === 'USD') return amount * (order.exchange_rate || 7.2)
    return amount
  }

  // 1. Customer Total Received (RMB) - Based on actual payments * their specific rates
  const customerReceivedRMB = order.customer_payments.reduce((acc, p) => {
    const rate = p.exchange_rate || order.exchange_rate || 0
    // If currency is already RMB (unlikely for customer but possible), use 1:1, else use rate
    if (p.currency === 'RMB') return acc + p.amount
    return acc + p.amount * rate
  }, 0)

  // 2. Total Paid to Suppliers
  const suppliersPaidRMB = order.suppliers.reduce((acc, s) => {
    return (
      acc +
      s.payments.reduce((pAcc, p) => pAcc + toRMB(p.amount, p.currency), 0)
    )
  }, 0)

  // 3. Total Extra Costs
  const extraCostsRMB = order.suppliers.reduce((acc, s) => {
    return (
      acc +
      s.extra_costs.reduce((cAcc, c) => cAcc + toRMB(c.amount, c.currency), 0)
    )
  }, 0)

  const totalCostRMB = suppliersPaidRMB + extraCostsRMB
  const grossProfitRMB = customerReceivedRMB - totalCostRMB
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
            Lucro Bruto (Real)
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
            Margem: {profitMargin.toFixed(1)}%
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
