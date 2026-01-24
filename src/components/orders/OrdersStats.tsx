import { DollarSign, TrendingDown } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLanguage } from '@/contexts/LanguageContext'

interface FinancialSummary {
  receivedUSD: number
  receivableUSD: number
  paidSupplierRMB: number
  committedPayableRMB: number
}

interface OrdersStatsProps {
  financialSummary: FinancialSummary
  activeOrdersCount: number
  totalOrdersCount: number
}

export function OrdersStats({
  financialSummary,
  activeOrdersCount,
  totalOrdersCount,
}: OrdersStatsProps) {
  const { t } = useLanguage()

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card className="shadow-sm border-l-4 border-l-blue-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {t('dashboard.total_received')}
          </CardTitle>
          <DollarSign className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            ${' '}
            {financialSummary.receivedUSD.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('dashboard.accumulated_cash_in')}
          </p>
          <div className="mt-3 text-xs font-medium text-blue-600 bg-blue-50 inline-block px-2 py-1 rounded">
            {t('dashboard.receivable')}: ${' '}
            {financialSummary.receivableUSD.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-l-4 border-l-orange-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {t('dashboard.total_outflows')}
          </CardTitle>
          <TrendingDown className="h-4 w-4 text-orange-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            ¥{' '}
            {financialSummary.paidSupplierRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('dashboard.suppliers_extra')}
          </p>
          <div className="mt-3 text-xs font-medium text-orange-600 bg-orange-50 inline-block px-2 py-1 rounded">
            {t('dashboard.total_committed')}: ¥{' '}
            {financialSummary.committedPayableRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-l-4 border-l-green-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {t('dashboard.active_orders')}
          </CardTitle>
          <div className="h-4 w-4 text-green-500 font-bold text-center leading-4">
            #
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{activeOrdersCount}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {t('dashboard.in_progress')}
          </p>
          <div className="mt-3 text-xs font-medium text-green-600 bg-green-50 inline-block px-2 py-1 rounded">
            {t('dashboard.total_registered')}: {totalOrdersCount}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
