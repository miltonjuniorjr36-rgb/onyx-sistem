import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { format, parseISO, isValid } from 'date-fns'

export interface OrderReportItem {
  id: string
  internalId: string
  invoiceNo: string
  customerName: string
  orderDate: string | null
  orderCurrency: string
  orderTotalValue: number
  moneyInRMB: number
  costsRMB: number
  profitRMB: number
  status: string
}

interface OrderReportTableProps {
  data: OrderReportItem[]
}

export function OrderReportTable({ data }: OrderReportTableProps) {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-'
    const date = parseISO(dateString)
    return isValid(date) ? format(date, 'MMM dd, yyyy') : '-'
  }

  const formatCurrency = (amount: number, currency: string) => {
    const symbol = currency === 'USD' ? '$' : '¥'
    return `${symbol} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed / Fully Settled':
      case 'Paid Total':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'Customer Paid / Waiting Supplier Payment':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'Partially Paid by Customer':
      case 'Paid Partial':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'Finished':
        return 'bg-slate-100 text-slate-800 border-slate-200'
      case 'Cancelled':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'Pending Customer Payment':
        return 'bg-gray-100 text-gray-800 border-dashed border-gray-300'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const simplifyStatus = (status: string) => {
    if (status === 'Completed / Fully Settled') return 'Completed'
    if (status === 'Customer Paid / Waiting Supplier Payment')
      return 'Paid / Supplier Pending'
    if (status === 'Partially Paid by Customer') return 'Partial'
    if (status === 'Pending Customer Payment') return 'Pending'
    return status
  }

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="bg-slate-50 border-b border-slate-100">
        <CardTitle className="text-lg font-semibold text-slate-800">
          Detailed Orders Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50 hover:bg-slate-50">
              <TableHead className="font-semibold text-slate-600">
                Reference
              </TableHead>
              <TableHead className="font-semibold text-slate-600">
                Customer
              </TableHead>
              <TableHead className="font-semibold text-slate-600">
                Date
              </TableHead>
              <TableHead className="text-right font-semibold text-slate-600">
                Total Value
              </TableHead>
              <TableHead className="text-right font-semibold text-blue-600">
                Received (RMB)
              </TableHead>
              <TableHead className="text-right font-semibold text-orange-600">
                Costs (RMB)
              </TableHead>
              <TableHead className="text-right font-semibold text-slate-800">
                Real Profit (RMB)
              </TableHead>
              <TableHead className="text-center font-semibold text-slate-600">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center h-32 text-muted-foreground"
                >
                  No orders found for the selected period.
                </TableCell>
              </TableRow>
            ) : (
              data.map((item) => (
                <TableRow key={item.id} className="hover:bg-slate-50/50">
                  <TableCell className="font-medium text-slate-700">
                    <div className="flex flex-col">
                      <span>{item.internalId}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.invoiceNo}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {item.customerName}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {formatDate(item.orderDate)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-slate-600">
                    {formatCurrency(item.orderTotalValue, item.orderCurrency)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-blue-700 font-medium">
                    ¥{' '}
                    {item.moneyInRMB.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-orange-700 font-medium">
                    ¥{' '}
                    {item.costsRMB.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    <span
                      className={cn(
                        'font-bold',
                        item.profitRMB >= 0 ? 'text-green-600' : 'text-red-600',
                      )}
                    >
                      ¥{' '}
                      {item.profitRMB.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={cn(
                        'whitespace-nowrap',
                        getStatusColor(item.status),
                      )}
                    >
                      {simplifyStatus(item.status)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
