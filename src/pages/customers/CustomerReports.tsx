import { useState, useMemo } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useCustomerStore } from '@/stores/customerStore'
import { useOrderStore } from '@/stores/orderStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { Link } from 'react-router-dom'
import { ArrowLeft, Filter, Download } from 'lucide-react'
import {
  startOfYear,
  endOfYear,
  isWithinInterval,
  parseISO,
  format,
} from 'date-fns'
import { exportToCSV } from '@/lib/export'

export default function CustomerReports() {
  const { customers } = useCustomerStore()
  const { orders } = useOrderStore()
  const { t } = useLanguage()

  const [selectedYear, setSelectedYear] = useState<string>(
    new Date().getFullYear().toString(),
  )

  const availableYears = useMemo(() => {
    const years = new Set<string>()
    years.add(new Date().getFullYear().toString())
    orders.forEach((o) => {
      if (o.order_date) years.add(o.order_date.split('-')[0])
    })
    return Array.from(years).sort().reverse()
  }, [orders])

  const reportData = useMemo(() => {
    const start = startOfYear(new Date(parseInt(selectedYear), 0, 1))
    const end = endOfYear(new Date(parseInt(selectedYear), 0, 1))
    const interval = { start, end }

    return customers
      .map((customer) => {
        // Filter orders by date range and customer
        const customerOrders = orders.filter((o) => {
          if (o.customer_id !== customer.id) return false
          const date = parseISO(o.order_date)
          return isWithinInterval(date, interval)
        })

        const totalOrders = customerOrders.length

        let totalValueUSD = 0
        let totalReceivedUSD = 0

        customerOrders.forEach((order) => {
          // Normalized to USD for report consistency
          const orderValueUSD =
            order.currency === 'USD'
              ? order.total_value
              : order.total_value / 7.2

          const receivedUSD = order.customer_payments.reduce((sum, p) => {
            if (p.currency === 'USD') return sum + p.amount
            return sum + p.amount / (p.exchange_rate || 7.2)
          }, 0)

          totalValueUSD += orderValueUSD
          totalReceivedUSD += receivedUSD
        })

        const outstandingUSD = Math.max(0, totalValueUSD - totalReceivedUSD)

        return {
          customer,
          totalOrders,
          totalValueUSD,
          totalReceivedUSD,
          outstandingUSD,
        }
      })
      .sort((a, b) => b.totalValueUSD - a.totalValueUSD) // Sort by value desc
  }, [customers, orders, selectedYear])

  const totals = reportData.reduce(
    (acc, curr) => ({
      orders: acc.orders + curr.totalOrders,
      value: acc.value + curr.totalValueUSD,
      received: acc.received + curr.totalReceivedUSD,
      outstanding: acc.outstanding + curr.outstandingUSD,
    }),
    { orders: 0, value: 0, received: 0, outstanding: 0 },
  )

  const handleExport = () => {
    const data = reportData.map((row) => ({
      'Customer Name': row.customer.name,
      'Total Orders': row.totalOrders,
      'Total Value (USD)': parseFloat(row.totalValueUSD.toFixed(2)),
      'Total Received (USD)': parseFloat(row.totalReceivedUSD.toFixed(2)),
      'Outstanding (USD)': parseFloat(row.outstandingUSD.toFixed(2)),
    }))

    // Add total row
    data.push({
      'Customer Name': 'TOTAL',
      'Total Orders': totals.orders,
      'Total Value (USD)': parseFloat(totals.value.toFixed(2)),
      'Total Received (USD)': parseFloat(totals.received.toFixed(2)),
      'Outstanding (USD)': parseFloat(totals.outstanding.toFixed(2)),
    })

    exportToCSV(data, `customers_report_${selectedYear}.csv`)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <Link to="/customers">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {t('customers.reports_title')}
              </h1>
              <p className="text-muted-foreground">
                {t('customers.reports_subtitle')}
              </p>
            </div>
          </div>
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>

        <div className="flex items-center gap-4 bg-card border p-4 rounded-lg">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">
              {t('reports.select_year')}:
            </span>
          </div>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableYears.map((year) => (
                <SelectItem key={year} value={year}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-slate-50 border-slate-200">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-xs uppercase text-slate-600">
              {t('reports.total_orders')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-slate-900">
              {totals.orders}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-xs uppercase text-blue-600">
              {t('customers.total_value')} (USD)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-blue-900">
              ${' '}
              {totals.value.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-xs uppercase text-green-600">
              {t('customers.total_received')} (USD)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-green-900">
              ${' '}
              {totals.received.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-200">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-xs uppercase text-red-600">
              {t('customers.outstanding_balance')} (USD)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-red-900">
              ${' '}
              {totals.outstanding.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="border rounded-lg bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('customers.name')}</TableHead>
              <TableHead className="text-center">
                {t('customers.total_orders')}
              </TableHead>
              <TableHead className="text-right">
                {t('customers.total_value')} (USD)
              </TableHead>
              <TableHead className="text-right">
                {t('customers.total_received')} (USD)
              </TableHead>
              <TableHead className="text-right">
                {t('customers.outstanding_balance')} (USD)
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reportData.map((row) => (
              <TableRow key={row.customer.id}>
                <TableCell className="font-medium">
                  <Link
                    to={`/customers/${row.customer.id}`}
                    className="hover:underline hover:text-primary"
                  >
                    {row.customer.name}
                  </Link>
                </TableCell>
                <TableCell className="text-center">{row.totalOrders}</TableCell>
                <TableCell className="text-right font-mono">
                  ${' '}
                  {row.totalValueUSD.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell className="text-right font-mono text-green-600">
                  ${' '}
                  {row.totalReceivedUSD.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell
                  className={`text-right font-mono ${row.outstandingUSD > 0 ? 'text-red-600 font-bold' : 'text-muted-foreground'}`}
                >
                  ${' '}
                  {row.outstandingUSD.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </TableCell>
              </TableRow>
            ))}
            {reportData.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-8 text-muted-foreground"
                >
                  No data for selected year.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
