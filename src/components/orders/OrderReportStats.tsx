import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLanguage } from '@/contexts/LanguageContext'
import { Currency } from '@/types'
import {
  ShoppingCart,
  ArrowDownToLine,
  ArrowUpFromLine,
  Wallet,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface OrderReportStatsProps {
  count: number
  moneyIn: number
  costs: number
  profit: number
  currency: Currency
}

export function OrderReportStats({
  count,
  moneyIn,
  costs,
  profit,
  currency,
}: OrderReportStatsProps) {
  const { t } = useLanguage()
  const symbol = currency === 'USD' ? '$' : '¥'

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="bg-slate-50/80 border-slate-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-700 uppercase tracking-wider">
            {t('reports.total_orders')}
          </CardTitle>
          <ShoppingCart className="h-4 w-4 text-slate-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-800">{count}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Orders created in period
          </p>
        </CardContent>
      </Card>

      <Card className="bg-blue-50/50 border-blue-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-blue-800 uppercase tracking-wider">
            Total Money In ({currency})
          </CardTitle>
          <ArrowDownToLine className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-900">
            {symbol}{' '}
            {moneyIn.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Actual payments received
          </p>
        </CardContent>
      </Card>

      <Card className="bg-orange-50/50 border-orange-100">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-orange-800 uppercase tracking-wider">
            Total Order Costs ({currency})
          </CardTitle>
          <ArrowUpFromLine className="h-4 w-4 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-900">
            {symbol}{' '}
            {costs.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Suppliers + FOB + Extra
          </p>
        </CardContent>
      </Card>

      <Card
        className={cn(
          'border-l-4',
          profit >= 0
            ? 'border-l-green-500 bg-green-50/50 border-green-100'
            : 'border-l-red-500 bg-red-50/50 border-red-100',
        )}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle
            className={cn(
              'text-sm font-medium uppercase tracking-wider',
              profit >= 0 ? 'text-green-800' : 'text-red-800',
            )}
          >
            Net Profit ({currency})
          </CardTitle>
          <Wallet
            className={cn(
              'h-4 w-4',
              profit >= 0 ? 'text-green-600' : 'text-red-600',
            )}
          />
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              'text-2xl font-bold',
              profit >= 0 ? 'text-green-900' : 'text-red-900',
            )}
          >
            {symbol}{' '}
            {profit.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Margin: {moneyIn > 0 ? ((profit / moneyIn) * 100).toFixed(1) : 0}%
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
