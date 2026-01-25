import { useEffect } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CustomerLedgerEntry } from '@/types'
import { useCustomerStore } from '@/stores/customerStore'
import { format } from 'date-fns'
import { Badge } from '@/components/ui/badge'

interface CustomerLedgerProps {
  customerId: string
}

export function CustomerLedger({ customerId }: CustomerLedgerProps) {
  const { ledger, fetchCustomerLedger } = useCustomerStore()

  useEffect(() => {
    fetchCustomerLedger(customerId)
  }, [customerId])

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Deposit':
        return 'bg-green-100 text-green-800 hover:bg-green-200'
      case 'Withdrawal':
      case 'Allocation':
        return 'bg-red-100 text-red-800 hover:bg-red-200'
      case 'Conversion':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-200'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wallet / Ledger (Extrato)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead>Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No transactions recorded.
                  </TableCell>
                </TableRow>
              ) : (
                ledger.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-xs">
                      {format(new Date(entry.date), 'yyyy-MM-dd HH:mm')}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`border-0 ${getTypeColor(entry.type)}`}
                      >
                        {entry.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate text-sm">
                      {entry.description || '-'}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono font-medium ${entry.amount > 0 ? 'text-green-600' : 'text-red-600'}`}
                    >
                      {entry.amount > 0 ? '+' : ''}
                      {entry.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-xs font-bold">
                      {entry.currency}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {entry.exchange_rate
                        ? entry.exchange_rate.toFixed(4)
                        : '-'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
