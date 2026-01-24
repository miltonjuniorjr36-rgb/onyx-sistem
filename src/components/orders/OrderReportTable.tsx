import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLanguage } from '@/contexts/LanguageContext'

interface ReportData {
  monthLabel: string
  sortKey: string
  revenueUSD: number
  revenueRMB: number
  expensesRMB: number
  profitRMB: number
  orderCount: number
}

interface ReportTotals {
  revenueUSD: number
  revenueRMB: number
  expensesRMB: number
  profitRMB: number
  orderCount: number
}

interface OrderReportTableProps {
  reportData: ReportData[]
  totals: ReportTotals
}

export function OrderReportTable({
  reportData,
  totals,
}: OrderReportTableProps) {
  const { t } = useLanguage()

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('reports.monthly_details')}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('reports.month')}</TableHead>
              <TableHead className="text-center">
                {t('reports.total_orders')}
              </TableHead>
              <TableHead className="text-right">
                {t('reports.revenue')} (USD)
              </TableHead>
              <TableHead className="text-right">
                {t('reports.revenue')} (RMB)
              </TableHead>
              <TableHead className="text-right">
                {t('reports.expenses')} (RMB)
              </TableHead>
              <TableHead className="text-right">
                {t('reports.net_profit')} (RMB)
              </TableHead>
              <TableHead className="text-right">{t('profit.margin')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reportData.map((row) => (
              <TableRow key={row.sortKey}>
                <TableCell className="font-medium capitalize">
                  {row.monthLabel}
                </TableCell>
                <TableCell className="text-center font-medium">
                  {row.orderCount}
                </TableCell>
                <TableCell className="text-right font-mono text-muted-foreground">
                  $ {row.revenueUSD.toLocaleString()}
                </TableCell>
                <TableCell className="text-right font-mono">
                  ¥{' '}
                  {row.revenueRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell className="text-right font-mono text-orange-600">
                  ¥{' '}
                  {row.expensesRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell
                  className={`text-right font-mono font-bold ${row.profitRMB >= 0 ? 'text-green-600' : 'text-red-600'}`}
                >
                  ¥{' '}
                  {row.profitRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {row.revenueRMB > 0
                    ? ((row.profitRMB / row.revenueRMB) * 100).toFixed(1)
                    : 0}
                  %
                </TableCell>
              </TableRow>
            ))}
            {reportData.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center py-6 text-muted-foreground"
                >
                  No data for the selected period.
                </TableCell>
              </TableRow>
            )}
            {reportData.length > 0 && (
              <TableRow className="bg-muted/50 font-bold border-t-2">
                <TableCell>{t('reports.total_annual')}</TableCell>
                <TableCell className="text-center">
                  {totals.orderCount}
                </TableCell>
                <TableCell className="text-right font-mono">
                  $ {totals.revenueUSD.toLocaleString()}
                </TableCell>
                <TableCell className="text-right font-mono">
                  ¥{' '}
                  {totals.revenueRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell className="text-right font-mono text-orange-700">
                  ¥{' '}
                  {totals.expensesRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell
                  className={`text-right font-mono ${totals.profitRMB >= 0 ? 'text-green-700' : 'text-red-700'}`}
                >
                  ¥{' '}
                  {totals.profitRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell className="text-right">
                  {totals.revenueRMB > 0
                    ? ((totals.profitRMB / totals.revenueRMB) * 100).toFixed(1)
                    : 0}
                  %
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
