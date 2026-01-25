import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Currency } from '@/types'
import { Badge } from '@/components/ui/badge'

export interface OrderReportItem {
  orderId: string
  internalId: string
  customerName: string
  orderDate: string | null
  moneyIn: number
  supplierCosts: number
  fobCost: number
  extraCosts: number
  totalCosts: number
  profit: number
}

interface OrderReportTableProps {
  data: OrderReportItem[]
  currency: Currency
}

export function OrderReportTable({ data, currency }: OrderReportTableProps) {
  const symbol = currency === 'USD' ? '$' : '¥'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Detailed Transaction Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">
                Total Money In ({currency})
              </TableHead>
              <TableHead className="text-right">
                Supplier Payments ({currency})
              </TableHead>
              <TableHead className="text-right">
                FOB Cost ({currency})
              </TableHead>
              <TableHead className="text-right">
                Extra Costs ({currency})
              </TableHead>
              <TableHead className="text-right">
                Net Profit ({currency})
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center h-24 text-muted-foreground"
                >
                  No orders found for the selected period.
                </TableCell>
              </TableRow>
            ) : (
              data.map((item) => (
                <TableRow key={item.orderId}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{item.internalId}</span>
                      <span className="text-xs text-muted-foreground">
                        {item.customerName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {item.orderDate || '-'}
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium text-blue-700">
                    {symbol}{' '}
                    {item.moneyIn.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">
                    {symbol}{' '}
                    {item.supplierCosts.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">
                    {symbol}{' '}
                    {item.fobCost.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">
                    {symbol}{' '}
                    {item.extraCosts.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    <Badge
                      variant="outline"
                      className={
                        item.profit >= 0
                          ? 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }
                    >
                      {symbol}{' '}
                      {item.profit.toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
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
