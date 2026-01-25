import { useState, useMemo } from 'react'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  isWithinInterval,
  parseISO,
  isValid,
  startOfDay,
  endOfDay,
} from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { CalendarIcon, Download, Filter, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { OrderReportStats } from '@/components/orders/OrderReportStats'
import {
  OrderReportTable,
  OrderReportItem,
} from '@/components/orders/OrderReportTable'
import useOrderStore from '@/stores/orderStore'
import { useExpenseStore } from '@/stores/expenseStore'
import { DateRange } from 'react-day-picker'
import { Separator } from '@/components/ui/separator'

type ReportMode = 'all' | 'year' | 'month' | 'range'

export default function OrderReports() {
  const { orders } = useOrderStore()
  const { expenses } = useExpenseStore()
  const { t } = useLanguage()

  // State
  const [mode, setMode] = useState<ReportMode>('all')

  // Date Range State
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  })

  // Month/Year State
  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().getMonth().toString(),
  )
  const [selectedYear, setSelectedYear] = useState<string>(
    new Date().getFullYear().toString(),
  )

  // Generate Year Options (Current - 4 to Current + 1)
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 6 }, (_, i) => currentYear - 4 + i)
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  // Calculations
  const processedData = useMemo(() => {
    let interval: { start: Date; end: Date } | null = null

    if (mode === 'year') {
      const y = parseInt(selectedYear)
      interval = {
        start: startOfYear(new Date(y, 0)),
        end: endOfYear(new Date(y, 0)),
      }
    } else if (mode === 'month') {
      const y = parseInt(selectedYear)
      const m = parseInt(selectedMonth)
      interval = {
        start: startOfMonth(new Date(y, m)),
        end: endOfMonth(new Date(y, m)),
      }
    } else if (mode === 'range') {
      if (dateRange?.from) {
        interval = {
          start: startOfDay(dateRange.from),
          end: endOfDay(dateRange.to || dateRange.from),
        }
      }
    }

    let count = 0
    let totalMoneyIn = 0
    let totalCosts = 0
    const items: OrderReportItem[] = []

    const convertToRMB = (
      amount: number,
      currency: string,
      rate?: number,
    ): number => {
      if (currency === 'RMB') return amount
      const r = rate || 7.2
      if (currency === 'USD') return amount * r
      return amount
    }

    orders.forEach((order) => {
      if (!order.order_date) return

      const orderDate = parseISO(order.order_date)
      if (!isValid(orderDate)) return

      // Filter Logic
      if (interval && !isWithinInterval(orderDate, interval)) return

      count++

      // 2. Calculate Money In (RMB)
      let moneyInRMB = 0
      order.customer_payments.forEach((p) => {
        const val = p.applied_amount ?? p.amount
        moneyInRMB += convertToRMB(val, p.currency, p.exchange_rate)
      })

      // 3. Calculate Costs (RMB)
      let costsRMB = 0

      order.suppliers.forEach((s) => {
        s.payments.forEach((p) => {
          costsRMB += convertToRMB(p.amount, p.currency, p.exchange_rate)
        })
        s.extra_costs.forEach((c) => {
          costsRMB += convertToRMB(c.amount, c.currency)
        })
      })

      if (order.fob_cost) {
        costsRMB += convertToRMB(order.fob_cost, order.fob_currency || 'RMB')
      }

      const profitRMB = moneyInRMB - costsRMB

      items.push({
        id: order.id,
        internalId: order.internal_id,
        invoiceNo: order.invoice_no,
        customerName: order.customer_name || 'Unknown',
        orderDate: order.order_date,
        orderCurrency: order.currency,
        orderTotalValue: order.total_value,
        moneyInRMB,
        costsRMB,
        profitRMB,
        status: order.status,
      })

      totalMoneyIn += moneyInRMB
      totalCosts += costsRMB
    })

    // Calculate Company Expenses for the period
    let totalExpensesRMB = 0
    expenses.forEach((e) => {
      const expenseDate = new Date(e.date)
      if (!interval || isWithinInterval(expenseDate, interval)) {
        totalExpensesRMB += convertToRMB(e.amount, e.currency, e.exchange_rate)
      }
    })

    const totalOrderProfit = totalMoneyIn - totalCosts
    const netResult = totalOrderProfit - totalExpensesRMB

    return {
      stats: {
        count,
        moneyIn: totalMoneyIn,
        costs: totalCosts,
        profit: totalOrderProfit,
        expenses: totalExpensesRMB,
        netResult,
      },
      items: items.sort((a, b) =>
        (b.orderDate || '').localeCompare(a.orderDate || ''),
      ),
    }
  }, [orders, expenses, mode, dateRange, selectedMonth, selectedYear])

  const handleExport = () => {
    if (processedData.items.length === 0) return

    const csvContent = [
      [
        'Internal ID',
        'Invoice No',
        'Customer',
        'Date',
        'Currency',
        'Total Value',
        'Received (RMB)',
        'Costs (RMB)',
        'Profit (RMB)',
        'Status',
      ].join(','),
      ...processedData.items.map((item) =>
        [
          item.internalId,
          item.invoiceNo,
          `"${item.customerName}"`,
          item.orderDate,
          item.orderCurrency,
          item.orderTotalValue.toFixed(2),
          item.moneyInRMB.toFixed(2),
          item.costsRMB.toFixed(2),
          item.profitRMB.toFixed(2),
          item.status,
        ].join(','),
      ),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `financial_report_${format(new Date(), 'yyyy-MM-dd')}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleReset = () => {
    setMode('all')
    setDateRange({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) })
    setSelectedMonth(new Date().getMonth().toString())
    setSelectedYear(new Date().getFullYear().toString())
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Financial Reports
            </h1>
            <p className="text-muted-foreground mt-1">
              Consolidated financial overview and profitability analysis (RMB).
            </p>
          </div>
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-4 border rounded-lg shadow-sm flex flex-col md:flex-row gap-6 items-end md:items-center">
          {/* Mode Selection */}
          <div className="w-full md:w-[200px] flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Filter View
            </label>
            <Select
              value={mode}
              onValueChange={(v) => setMode(v as ReportMode)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="year">By Year</SelectItem>
                <SelectItem value="month">By Month & Year</SelectItem>
                <SelectItem value="range">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator orientation="vertical" className="hidden md:block h-10" />

          {/* Controls based on Mode */}
          <div className="flex-1 flex flex-col md:flex-row gap-4 w-full items-end md:items-center">
            {mode === 'year' && (
              <div className="flex flex-col gap-2 w-full md:w-[150px]">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Select Year
                </label>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => (
                      <SelectItem key={y} value={y.toString()}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {mode === 'month' && (
              <div className="flex gap-4 w-full md:w-auto">
                <div className="flex flex-col gap-2 w-full md:w-[180px]">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Select Month
                  </label>
                  <Select
                    value={selectedMonth}
                    onValueChange={setSelectedMonth}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map((m, i) => (
                        <SelectItem key={i} value={i.toString()}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2 w-full md:w-[120px]">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Select Year
                  </label>
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((y) => (
                        <SelectItem key={y} value={y.toString()}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {mode === 'range' && (
              <div className="flex flex-col gap-2 w-full md:w-auto flex-1">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Select Date Range
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="date"
                      variant={'outline'}
                      className={cn(
                        'w-full md:w-[300px] justify-start text-left font-normal',
                        !dateRange && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.from ? (
                        dateRange.to ? (
                          <>
                            {format(dateRange.from, 'LLL dd, y')} -{' '}
                            {format(dateRange.to, 'LLL dd, y')}
                          </>
                        ) : (
                          format(dateRange.from, 'LLL dd, y')
                        )
                      ) : (
                        <span>Pick a date range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={setDateRange}
                      numberOfMonths={2}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {mode === 'all' && (
              <div className="flex items-center text-sm text-slate-500 italic h-10">
                Showing cumulative data for all time.
              </div>
            )}
          </div>

          <div className="flex justify-end items-center gap-4">
            <div className="hidden xl:flex items-center gap-2 text-sm text-slate-500">
              <Filter className="w-4 h-4" />
              <span>
                Filtering by{' '}
                <strong>{mode === 'all' ? 'All Time' : 'Date'}</strong>
              </span>
            </div>

            {mode !== 'all' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset Filters
              </Button>
            )}
          </div>
        </div>
      </div>

      <OrderReportStats
        count={processedData.stats.count}
        moneyIn={processedData.stats.moneyIn}
        costs={processedData.stats.costs}
        profit={processedData.stats.profit}
        expenses={processedData.stats.expenses}
        netResult={processedData.stats.netResult}
      />

      <OrderReportTable data={processedData.items} />
    </div>
  )
}
