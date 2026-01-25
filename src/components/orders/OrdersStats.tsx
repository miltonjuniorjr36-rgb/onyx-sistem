import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DollarSign, Briefcase, TrendingUp, Activity } from 'lucide-react'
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
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {t('dashboard.total_received')}
          </CardTitle>
          <DollarSign className="h-4 w-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-700">
            ${' '}
            {financialSummary.receivedUSD.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {t('dashboard.accumulated_cash_in')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {t('dashboard.receivable')} (USD)
          </CardTitle>
          <TrendingUp className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-700">
            ${' '}
            {financialSummary.receivableUSD.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Pending from customers
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {t('dashboard.total_outflows')}
          </CardTitle>
          <Briefcase className="h-4 w-4 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-700">
            ¥{' '}
            {financialSummary.paidSupplierRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {t('dashboard.suppliers_extra')}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {t('dashboard.active_orders')}
          </CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {activeOrdersCount}{' '}
            <span className="text-sm font-normal text-muted-foreground">
              / {totalOrdersCount}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {t('dashboard.in_progress')}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
