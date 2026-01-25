import { useEffect } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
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
        return 'bg-green-100 text-green-800 hover:bg-green-200 border-green-200'
      case 'Withdrawal':
        return 'bg-red-100 text-red-800 hover:bg-red-200 border-red-200'
      case 'Allocation':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200'
      case 'Conversion':
        return 'bg-purple-100 text-purple-800 hover:bg-purple-200 border-purple-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Financial Statement (Ledger)</CardTitle>
        <CardDescription>
          Detailed list of all transactions and fund movements.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-[120px]">Date</TableHead>
                <TableHead className="w-[120px]">Type</TableHead>
                <TableHead>Reference / Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-[80px]">Currency</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ledger.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No transactions recorded.
                  </TableCell>
                </TableRow>
              ) : (
                ledger.map((entry) => (
                  <TableRow key={entry.id} className="hover:bg-muted/10">
                    <TableCell className="font-medium text-sm">
                      {format(new Date(entry.date), 'yyyy-MM-dd')}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`font-normal ${getTypeColor(entry.type)}`}
                      >
                        {entry.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {entry.description || '-'}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono font-medium ${entry.amount > 0 ? 'text-green-600' : 'text-red-600'}`}
                    >
                      {entry.amount > 0 ? '+' : ''}
                      {entry.amount.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell className="font-bold text-xs text-muted-foreground">
                      {entry.currency}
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
