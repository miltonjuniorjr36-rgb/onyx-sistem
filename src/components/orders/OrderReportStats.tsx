import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLanguage } from '@/contexts/LanguageContext'

interface ReportTotals {
  revenueUSD: number
  revenueRMB: number
  expensesRMB: number
  profitRMB: number
  orderCount: number
}

interface OrderReportStatsProps {
  totals: ReportTotals
}

export function OrderReportStats({ totals }: OrderReportStatsProps) {
  const { t } = useLanguage()

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      <Card className="bg-slate-50/80 border-slate-200">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-sm font-medium text-slate-700 uppercase tracking-wider">
            {t('reports.total_orders')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-3xl font-bold text-slate-800">
            {totals.orderCount}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('dashboard.total_registered')}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-blue-50/50 border-blue-100">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-sm font-medium text-blue-800 uppercase tracking-wider">
            {t('reports.total_revenue_usd')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-2xl font-bold text-blue-900">
            $ {totals.revenueUSD.toLocaleString()}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-indigo-50/50 border-indigo-100">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-sm font-medium text-indigo-800 uppercase tracking-wider">
            {t('reports.total_revenue_rmb')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-2xl font-bold text-indigo-900">
            ¥{' '}
            {totals.revenueRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
        </CardContent>
      </Card>
      <Card className="bg-orange-50/50 border-orange-100">
        <CardHeader className="pb-2 p-4">
          <CardTitle className="text-sm font-medium text-orange-800 uppercase tracking-wider">
            {t('reports.total_expenses_rmb')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="text-2xl font-bold text-orange-900">
            ¥{' '}
            {totals.expensesRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
        </CardContent>
      </Card>
      <Card
        className={`border-l-4 ${totals.profitRMB >= 0 ? 'border-l-green-500 bg-green-50/50 border-green-100' : 'border-l-red-500 bg-red-50/50 border-red-100'}`}
      >
        <CardHeader className="pb-2 p-4">
          <CardTitle
            className={`text-sm font-medium uppercase tracking-wider ${totals.profitRMB >= 0 ? 'text-green-800' : 'text-red-800'}`}
          >
            {t('reports.net_profit_rmb')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div
            className={`text-2xl font-bold ${totals.profitRMB >= 0 ? 'text-green-900' : 'text-red-900'}`}
          >
            ¥{' '}
            {totals.profitRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('profit.margin')}:{' '}
            {totals.revenueRMB > 0
              ? ((totals.profitRMB / totals.revenueRMB) * 100).toFixed(1)
              : 0}
            %
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
