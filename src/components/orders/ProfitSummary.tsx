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
    // Fallback rate if none provided, though ideally we use transaction specific rates
    return amount * (rate || 7.2)
  }

  // 1. Customer Total Received (RMB) - Based on actual exchange rates logged in payments
  const customerReceivedRMB = order.customer_payments.reduce((acc, p) => {
    return acc + p.amount * (p.exchange_rate || 0)
  }, 0)

  // 2. Total Paid to Suppliers (RMB)
  const suppliersPaidRMB = order.suppliers.reduce((acc, s) => {
    return (
      acc +
      s.payments.reduce((pAcc, p) => {
        if (p.currency === 'RMB') return pAcc + p.amount
        // If supplier paid in USD, we convert to RMB for uniformity in Profit Calc (using standard rate or stored rate if we had it)
        // Here we assume standard rate 7.2 for display if no rate stored on payment (current type doesn't enforce rate on supplier payment)
        return pAcc + p.amount * 7.2
      }, 0)
    )
  }, 0)

  // 3. Total Extra Costs (RMB)
  const extraCostsRMB = order.suppliers.reduce((acc, s) => {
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

  const profitMargin =
    customerReceivedRMB > 0 ? (grossProfitRMB / customerReceivedRMB) * 100 : 0

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="bg-blue-50/50 border-blue-100 shadow-sm">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Total Recebido (Cliente)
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
            Soma das parcelas convertidas
          </p>
        </CardContent>
      </Card>

      <Card className="bg-orange-50/50 border-orange-100 shadow-sm">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-orange-600">
            Pago a Fornecedores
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
            Pagamentos realizados
          </p>
        </CardContent>
      </Card>

      <Card className="bg-purple-50/50 border-purple-100 shadow-sm">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-purple-600">
            Custos Extras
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
            Logística e Taxas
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
            Lucro Real (Cash Flow)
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
            Margem: {profitMargin.toFixed(1)}%
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
