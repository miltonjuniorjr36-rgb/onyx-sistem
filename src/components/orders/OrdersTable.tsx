import { Link, useNavigate } from 'react-router-dom'
import { Order } from '@/types'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Eye, Edit, Trash2 } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import useOrderStore from '@/stores/orderStore'
import { cn } from '@/lib/utils'

interface OrdersTableProps {
  orders: Order[]
}

export function OrdersTable({ orders }: OrdersTableProps) {
  const { t } = useLanguage()
  const { can } = useAuth()
  const navigate = useNavigate()
  const { deleteOrder } = useOrderStore()

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm(t('order_detail.delete_confirm'))) {
      deleteOrder(id)
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Completed / Fully Settled':
      case 'Paid Total':
        return 'bg-green-500 hover:bg-green-600 text-white border-transparent'
      case 'Customer Paid / Waiting Supplier Payment':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'Partially Paid by Customer':
      case 'Paid Partial':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'Pending Customer Payment':
      case 'Awaiting Payment':
        return 'bg-secondary text-secondary-foreground'
      case 'Cancelled':
        return 'bg-destructive/10 text-destructive border-destructive/20'
      default:
        return 'bg-secondary text-secondary-foreground'
    }
  }

  const translateStatus = (status: string) => {
    // Basic mapping or direct translation
    if (status === 'Pending Customer Payment')
      return t('status.awaiting_payment')
    if (status === 'Partially Paid by Customer') return t('status.paid_partial')
    if (status === 'Customer Paid / Waiting Supplier Payment')
      return 'Paid / Supplier Pending'
    if (status === 'Completed / Fully Settled') return t('status.finished')

    // Check for direct keys
    const key = `status.${status.toLowerCase().replace(/ /g, '_')}`
    return t(key) === key ? status : t(key)
  }

  if (orders.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        {t('dashboard.no_orders')}
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('dashboard.ref_date')}</TableHead>
          <TableHead>{t('dashboard.customer')}</TableHead>
          <TableHead className="text-right">
            {t('dashboard.total_value')}
          </TableHead>
          <TableHead className="text-center">{t('common.status')}</TableHead>
          <TableHead className="text-right">{t('common.actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow
            key={order.id}
            className="cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => navigate(`/orders-amount/${order.id}`)}
          >
            <TableCell>
              <div className="font-medium text-foreground">
                {order.internal_id}
              </div>
              <div className="text-xs text-muted-foreground">
                {order.order_date}
              </div>
            </TableCell>
            <TableCell>
              <div className="font-medium">{order.customer_name}</div>
              <div className="text-xs text-muted-foreground">
                {order.invoice_no}
              </div>
            </TableCell>
            <TableCell className="text-right font-mono">
              <div className="font-medium">
                {order.currency === 'USD' ? '$' : '¥'}{' '}
                {order.total_value.toLocaleString()}
              </div>
            </TableCell>
            <TableCell className="text-center">
              <Badge
                variant="outline"
                className={cn(
                  'whitespace-nowrap font-normal',
                  getStatusClass(order.status),
                )}
              >
                {translateStatus(order.status)}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div
                className="flex justify-end gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <Link to={`/orders-amount/${order.id}`}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </Link>
                {can('orders.edit') && (
                  <Link to={`/orders-amount/${order.id}/edit`}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
                {can('orders.delete') && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={(e) => handleDelete(order.id, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
