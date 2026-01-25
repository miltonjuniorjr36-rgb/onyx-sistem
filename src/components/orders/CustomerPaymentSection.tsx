import { Order, Payment } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useLanguage } from '@/contexts/LanguageContext'
import { Trash2 } from 'lucide-react'
import { useOrderStore } from '@/stores/orderStore'
import { useAuth } from '@/contexts/AuthContext'

interface CustomerPaymentSectionProps {
  order: Order
}

export function CustomerPaymentSection({ order }: CustomerPaymentSectionProps) {
  const { t } = useLanguage()
  const { can } = useAuth()
  const { deleteCustomerPayment } = useOrderStore()

  const handleDelete = (paymentId: string) => {
    if (confirm(t('common.warning'))) {
      deleteCustomerPayment(order.id, paymentId)
    }
  }

  const payments = order.customer_payments || []

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">
          {t('order_detail.customer_payments')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('common.date')}</TableHead>
              <TableHead>{t('common.amount')}</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Applied</TableHead>
              <TableHead className="text-right">Excess/Credit</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground py-4"
                >
                  No payments recorded.
                </TableCell>
              </TableRow>
            ) : (
              payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.date}</TableCell>
                  <TableCell className="font-medium">
                    {p.amount.toLocaleString()}{' '}
                    <span className="text-xs text-muted-foreground">
                      {p.currency}
                    </span>
                    {p.currency !== order.currency && (
                      <div className="text-xs text-muted-foreground">
                        Rate: {p.exchange_rate}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{p.payment_method || 'N/A'}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-green-600">
                    {p.applied_amount?.toLocaleString()} {p.currency}
                  </TableCell>
                  <TableCell className="text-right font-mono text-orange-600">
                    {p.excess_amount && p.excess_amount > 0
                      ? `${p.excess_amount.toLocaleString()} ${p.currency}`
                      : '-'}
                  </TableCell>
                  <TableCell>
                    {can('orders.payments') && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(p.id)}
                        className="h-8 w-8 text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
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
