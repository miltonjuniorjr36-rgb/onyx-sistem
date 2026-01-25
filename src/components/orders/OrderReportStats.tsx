import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ShoppingCart,
  ArrowDownToLine,
  ArrowUpFromLine,
  Wallet,
  Building2,
  Scale,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'

interface OrderReportStatsProps {
  count: number
  moneyIn: number
  costs: number
  profit: number
  expenses: number
  netResult: number
}

export function OrderReportStats({
  count,
  moneyIn,
  costs,
  profit,
  expenses,
  netResult,
}: OrderReportStatsProps) {
  const { t } = useLanguage()

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <ShoppingCart className="w-12 h-12" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Total Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-900">{count}</div>
          <p className="text-[10px] text-muted-foreground mt-1">In Period</p>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <ArrowDownToLine className="w-12 h-12 text-blue-600" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Total Received (RMB)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            ¥ {moneyIn.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">
            From Customers
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <ArrowUpFromLine className="w-12 h-12 text-orange-600" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Total Costs (RMB)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">
            ¥ {costs.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">
            Suppliers + Extra
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Wallet
            className={cn(
              'w-12 h-12',
              profit >= 0 ? 'text-green-600' : 'text-red-600',
            )}
          />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Real Profit (Orders)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              'text-2xl font-bold',
              profit >= 0 ? 'text-green-600' : 'text-red-600',
            )}
          >
            ¥ {profit.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">
            Received - Costs
          </p>
        </CardContent>
      </Card>

      <Card className="bg-purple-50 border-purple-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Building2 className="w-12 h-12 text-purple-600" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-[10px] font-bold text-purple-700 uppercase tracking-wider">
            {t('expenses.company_expenses')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-700">
            ¥ {expenses.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-[10px] text-purple-600/70 mt-1">
            General Overhead
          </p>
        </CardContent>
      </Card>

      <Card className="bg-slate-900 border-slate-800 shadow-sm relative overflow-hidden text-white">
        <div className="absolute top-0 right-0 p-4 opacity-20">
          <Scale className="w-12 h-12 text-white" />
        </div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
            {t('expenses.net_result')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              'text-2xl font-bold',
              netResult >= 0 ? 'text-emerald-400' : 'text-rose-400',
            )}
          >
            ¥{' '}
            {netResult.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Profit - Expenses</p>
        </CardContent>
      </Card>
    </div>
  )
}
