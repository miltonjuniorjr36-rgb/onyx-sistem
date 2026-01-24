import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Eye, Edit, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useCustomerStore } from '@/stores/customerStore'
import { useOrderStore } from '@/stores/orderStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { exportToCSV } from '@/lib/export'
import { format } from 'date-fns'

export default function CustomerList() {
  const { customers } = useCustomerStore()
  const { orders } = useOrderStore()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.company_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contact_name?.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const getCustomerStats = (customerId: string) => {
    const customerOrders = orders.filter((o) => o.customer_id === customerId)
    const totalOrders = customerOrders.length
    const totalValueUSD = customerOrders.reduce(
      (sum, o) =>
        sum + (o.currency === 'USD' ? o.total_value : o.total_value / 7.2),
      0,
    )

    const totalReceivedUSD = customerOrders.reduce((sum, o) => {
      return (
        sum +
        o.customer_payments.reduce((pSum, p) => {
          if (p.currency === 'USD') return pSum + p.amount
          return pSum + p.amount / (p.exchange_rate || 7.2)
        }, 0)
      )
    }, 0)

    const outstandingBalanceUSD = Math.max(0, totalValueUSD - totalReceivedUSD)

    return {
      totalOrders,
      totalValueUSD,
      totalReceivedUSD,
      outstandingBalanceUSD,
    }
  }

  const handleExport = () => {
    const data = filteredCustomers.map((customer) => {
      const stats = getCustomerStats(customer.id)
      return {
        'Customer Name': customer.name,
        Company: customer.company_name || '',
        'Contact Name': customer.contact_name || '',
        Email: customer.email || '',
        'Total Orders': stats.totalOrders,
        'Total Order Value (USD)': parseFloat(stats.totalValueUSD.toFixed(2)),
        'Total Received (USD)': parseFloat(stats.totalReceivedUSD.toFixed(2)),
        'Outstanding Balance (USD)': parseFloat(
          stats.outstandingBalanceUSD.toFixed(2),
        ),
      }
    })
    exportToCSV(data, `customers_list_${format(new Date(), 'yyyy-MM-dd')}.csv`)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('customers.title')}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t('customers.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export
          </Button>
          <Link to="/customers/reports">
            <Button variant="outline">{t('customers.reports_title')}</Button>
          </Link>
          <Link to="/customers/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> {t('customers.new_customer')}
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('common.search')}
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('customers.name')}</TableHead>
              <TableHead>{t('customers.company')}</TableHead>
              <TableHead>{t('customers.contact_name')}</TableHead>
              <TableHead className="text-center">
                {t('customers.total_orders')}
              </TableHead>
              <TableHead className="text-right">
                {t('customers.outstanding_balance')} (USD)
              </TableHead>
              <TableHead className="text-right">
                {t('common.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCustomers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-muted-foreground"
                >
                  {t('customers.no_customers')}
                </TableCell>
              </TableRow>
            ) : (
              filteredCustomers.map((customer) => {
                const stats = getCustomerStats(customer.id)
                return (
                  <TableRow
                    key={customer.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => navigate(`/customers/${customer.id}`)}
                  >
                    <TableCell className="font-semibold">
                      {customer.name}
                    </TableCell>
                    <TableCell>{customer.company_name || '-'}</TableCell>
                    <TableCell>{customer.contact_name || '-'}</TableCell>
                    <TableCell className="text-center">
                      {stats.totalOrders}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono ${stats.outstandingBalanceUSD > 0 ? 'text-red-600' : 'text-muted-foreground'}`}
                    >
                      ${' '}
                      {stats.outstandingBalanceUSD.toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div
                        className="flex justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => navigate(`/customers/${customer.id}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            navigate(`/customers/${customer.id}/edit`)
                          }
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
