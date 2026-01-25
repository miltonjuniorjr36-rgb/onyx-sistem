import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Customer } from '@/types'

interface FinancialSummary {
  totalOrdersUSD: number
  totalPaidUSD: number
  totalOrdersRMB: number
  totalPaidRMB: number
}

interface CustomerFinancialOverviewProps {
  summary: FinancialSummary
  customer: Customer
}

export function CustomerFinancialOverview({
  summary,
}: CustomerFinancialOverviewProps) {
  // Calculate Net Balances
  const netUSD = summary.totalPaidUSD - summary.totalOrdersUSD
  const netRMB = summary.totalPaidRMB - summary.totalOrdersRMB

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Financial Overview</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* USD Section */}
        <Card className="bg-white border-blue-200 shadow-sm overflow-hidden">
          <CardHeader className="py-3 px-4 bg-blue-50/50 border-b border-blue-100">
            <CardTitle className="text-sm font-bold uppercase text-blue-700 flex justify-between items-center">
              <span>USD Financials</span>
              <span className="text-xs bg-blue-100 px-2 py-0.5 rounded text-blue-800">
                Primary
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                Total Orders
              </p>
              <p className="text-lg font-bold">
                ${' '}
                {summary.totalOrdersUSD.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                Total Paid/Sent
              </p>
              <p className="text-lg font-bold text-green-600">
                ${' '}
                {summary.totalPaidUSD.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div>
              {netUSD >= 0 ? (
                <>
                  <p className="text-xs text-blue-600 uppercase font-bold tracking-wider mb-1">
                    Credit Balance
                  </p>
                  <p className="text-xl font-extrabold text-blue-700">
                    ${' '}
                    {Math.abs(netUSD).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs text-red-600 uppercase font-bold tracking-wider mb-1">
                    Outstanding Balance
                  </p>
                  <p className="text-xl font-extrabold text-red-600">
                    ${' '}
                    {Math.abs(netUSD).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* RMB Section */}
        <Card className="bg-white border-red-200 shadow-sm overflow-hidden">
          <CardHeader className="py-3 px-4 bg-red-50/50 border-b border-red-100">
            <CardTitle className="text-sm font-bold uppercase text-red-700 flex justify-between items-center">
              <span>RMB Financials</span>
              <span className="text-xs bg-red-100 px-2 py-0.5 rounded text-red-800">
                Secondary
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                Total Orders
              </p>
              <p className="text-lg font-bold">
                ¥{' '}
                {summary.totalOrdersRMB.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                Total Paid/Sent
              </p>
              <p className="text-lg font-bold text-green-600">
                ¥{' '}
                {summary.totalPaidRMB.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div>
              {netRMB >= 0 ? (
                <>
                  <p className="text-xs text-blue-600 uppercase font-bold tracking-wider mb-1">
                    Credit Balance
                  </p>
                  <p className="text-xl font-extrabold text-blue-700">
                    ¥{' '}
                    {Math.abs(netRMB).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs text-red-600 uppercase font-bold tracking-wider mb-1">
                    Outstanding Balance
                  </p>
                  <p className="text-xl font-extrabold text-red-600">
                    ¥{' '}
                    {Math.abs(netRMB).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
