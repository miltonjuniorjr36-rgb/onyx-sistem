import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
}

export function OrderReportStats({
  count,
  moneyIn,
  costs,
  profit,
}: OrderReportStatsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <ShoppingCart className="w-16 h-16" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600 uppercase tracking-wider">
            Total Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-slate-900">{count}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Orders created in period
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <ArrowDownToLine className="w-16 h-16 text-blue-600" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600 uppercase tracking-wider">
            Total Received (RMB)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-600">
            ¥ {moneyIn.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Actual payments applied
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <ArrowUpFromLine className="w-16 h-16 text-orange-600" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600 uppercase tracking-wider">
            Total Costs (RMB)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-orange-600">
            ¥ {costs.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Suppliers + FOB + Extra
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Wallet
            className={cn(
              'w-16 h-16',
              profit >= 0 ? 'text-green-600' : 'text-red-600',
            )}
          />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600 uppercase tracking-wider">
            Total Real Profit (RMB)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              'text-3xl font-bold',
              profit >= 0 ? 'text-green-600' : 'text-red-600',
            )}
          >
            ¥ {profit.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">Received - Costs</p>
        </CardContent>
      </Card>
    </div>
  )
}
