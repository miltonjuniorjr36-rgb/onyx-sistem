import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Customer } from '@/types'
import { ArrowRightLeft } from 'lucide-react'
import { useState } from 'react'
import { CurrencyConversionDialog } from './CurrencyConversionDialog'

interface FinancialSummary {
  totalValueUSD: number
  totalReceivedUSD: number
  balanceUSD: number
  totalValueRMB: number
  totalReceivedRMB: number
  balanceRMB: number
  usdCreditBalance: number
  rmbCreditBalance: number
  outstandingUSD: number
  outstandingRMB: number
}

interface CustomerFinancialOverviewProps {
  summary: FinancialSummary
  customer: Customer
}

export function CustomerFinancialOverview({
  summary,
  customer,
}: CustomerFinancialOverviewProps) {
  const [conversionOpen, setConversionOpen] = useState(false)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Financial Overview</h2>
        {summary.usdCreditBalance > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConversionOpen(true)}
            className="gap-2"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Convert USD Credit
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* USD Balance Card */}
        <Card className="bg-white border-blue-200 shadow-sm col-span-2">
          <CardHeader className="pb-2 bg-blue-50/50 border-b border-blue-100">
            <CardTitle className="text-sm font-bold uppercase text-blue-700 flex justify-between items-center">
              <span>USD Financials</span>
              <span className="text-xs bg-blue-200 px-2 py-0.5 rounded text-blue-800">
                Primary
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase">
                Orders Total
              </p>
              <p className="text-lg font-bold">
                $ {summary.totalValueUSD.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase">
                Paid / Applied
              </p>
              <p className="text-lg font-bold text-green-600">
                $ {summary.totalReceivedUSD.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-red-600 uppercase font-bold">
                Outstanding Balance
              </p>
              <p className="text-xl font-extrabold text-red-600">
                $ {summary.outstandingUSD.toLocaleString()}
              </p>
            </div>
            <div className="bg-blue-50 p-2 rounded -my-2 border border-blue-100">
              <p className="text-xs text-blue-600 uppercase font-bold">
                Available Credit
              </p>
              <p className="text-xl font-extrabold text-blue-700">
                $ {summary.usdCreditBalance.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* RMB Balance Card */}
        <Card className="bg-white border-red-200 shadow-sm col-span-2">
          <CardHeader className="pb-2 bg-red-50/50 border-b border-red-100">
            <CardTitle className="text-sm font-bold uppercase text-red-700 flex justify-between items-center">
              <span>RMB Financials</span>
              <span className="text-xs bg-red-200 px-2 py-0.5 rounded text-red-800">
                Secondary
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase">
                Orders Total
              </p>
              <p className="text-lg font-bold">
                ¥ {summary.totalValueRMB.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase">
                Paid / Applied
              </p>
              <p className="text-lg font-bold text-green-600">
                ¥ {summary.totalReceivedRMB.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-red-600 uppercase font-bold">
                Outstanding Balance
              </p>
              <p className="text-xl font-extrabold text-red-600">
                ¥ {summary.outstandingRMB.toLocaleString()}
              </p>
            </div>
            <div className="bg-red-50 p-2 rounded -my-2 border border-red-100">
              <p className="text-xs text-red-600 uppercase font-bold">
                Available Credit
              </p>
              <p className="text-xl font-extrabold text-red-700">
                ¥ {summary.rmbCreditBalance.toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <CurrencyConversionDialog
        open={conversionOpen}
        onOpenChange={setConversionOpen}
        customerId={customer.id}
        maxUSD={summary.usdCreditBalance}
      />
    </div>
  )
}
