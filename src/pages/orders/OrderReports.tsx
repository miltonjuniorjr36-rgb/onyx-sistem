import { useState, useMemo } from 'react'
import {
  format,
  startOfMonth,
  endOfMonth,
  isWithinInterval,
  parseISO,
  isValid,
} from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { CalendarIcon, Download } from 'lucide-react'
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
import { Currency } from '@/types'
import { DateRange } from 'react-day-picker'

export default function OrderReports() {
  const { orders } = useOrderStore()
  const { t, locale } = useLanguage()

  // State
  const [currency, setCurrency] = useState<Currency>('RMB')
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  })

  // Calculations
  const processedData = useMemo(() => {
    if (!dateRange?.from || !dateRange?.to) {
      return {
        stats: { count: 0, moneyIn: 0, costs: 0, profit: 0 },
        items: [],
      }
    }

    const interval = { start: dateRange.from, end: dateRange.to }
    let count = 0
    let totalMoneyIn = 0
    let totalCosts = 0
    const items: OrderReportItem[] = []

    const convert = (
      amount: number,
      fromCurrency: Currency,
      rate?: number,
    ): number => {
      if (fromCurrency === currency) return amount
      // Conversion logic
      const r = rate || 7.2
      if (currency === 'RMB' && fromCurrency === 'USD') return amount * r
      if (currency === 'USD' && fromCurrency === 'RMB') return amount / r
      return amount
    }

    orders.forEach((order) => {
      let orderMoneyIn = 0
      let orderSupplierCosts = 0
      let orderFobCost = 0
      let orderExtraCosts = 0
      let hasActivity = false

      // 1. Check if Order Created in Period (for Count and FOB)
      const orderDate = order.order_date ? parseISO(order.order_date) : null
      const isCreatedInPeriod =
        orderDate && isValid(orderDate) && isWithinInterval(orderDate, interval)

      if (isCreatedInPeriod) {
        count++
        // Include FOB Cost if order created in period
        if (order.fob_cost) {
          orderFobCost = convert(order.fob_cost, order.fob_currency || 'RMB')
          hasActivity = true
        }
      }

      // 2. Customer Payments (Money In) - Based on Payment Date
      order.customer_payments.forEach((p) => {
        if (!p.date) return
        const pDate = parseISO(p.date)
        if (isValid(pDate) && isWithinInterval(pDate, interval)) {
          // Use applied_amount to avoid inflating with excess/credit
          const val = p.applied_amount ?? p.amount
          orderMoneyIn += convert(val, p.currency, p.exchange_rate)
          hasActivity = true
        }
      })

      // 3. Supplier Payments (Order Costs) - Based on Payment Date
      order.suppliers.forEach((s) => {
        s.payments.forEach((p) => {
          if (!p.date) return
          const pDate = parseISO(p.date)
          if (isValid(pDate) && isWithinInterval(pDate, interval)) {
            // Supplier payments usually don't have exchange_rate stored on payment level in types,
            // but if they do we use it. If not, use defaults.
            // Looking at types: Payment interface HAS exchange_rate.
            orderSupplierCosts += convert(p.amount, p.currency, p.exchange_rate)
            hasActivity = true
          }
        })

        // 4. Extra Costs - Based on Date
        s.extra_costs.forEach((c) => {
          if (!c.date) return
          const cDate = parseISO(c.date)
          if (isValid(cDate) && isWithinInterval(cDate, interval)) {
            orderExtraCosts += convert(c.amount, c.currency)
            hasActivity = true
          }
        })
      })

      if (hasActivity) {
        const totalOrderCosts =
          orderSupplierCosts + orderFobCost + orderExtraCosts
        const profit = orderMoneyIn - totalOrderCosts

        items.push({
          orderId: order.id,
          internalId: order.internal_id,
          customerName: order.customer_name || 'Unknown',
          orderDate: order.order_date,
          moneyIn: orderMoneyIn,
          supplierCosts: orderSupplierCosts,
          fobCost: orderFobCost,
          extraCosts: orderExtraCosts,
          totalCosts: totalOrderCosts,
          profit,
        })

        totalMoneyIn += orderMoneyIn
        totalCosts += totalOrderCosts
      }
    })

    return {
      stats: {
        count,
        moneyIn: totalMoneyIn,
        costs: totalCosts,
        profit: totalMoneyIn - totalCosts,
      },
      items: items.sort((a, b) =>
        (b.orderDate || '').localeCompare(a.orderDate || ''),
      ),
    }
  }, [orders, dateRange, currency])

  const handleExport = () => {
    // Basic CSV export of current view
    if (processedData.items.length === 0) return
    const csvContent = [
      [
        'Order ID',
        'Customer',
        'Date',
        `Money In (${currency})`,
        `Costs (${currency})`,
        `Profit (${currency})`,
      ].join(','),
      ...processedData.items.map((item) =>
        [
          item.internalId,
          `"${item.customerName}"`,
          item.orderDate,
          item.moneyIn.toFixed(2),
          item.totalCosts.toFixed(2),
          item.profit.toFixed(2),
        ].join(','),
      ),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `financial_report_${currency}_${format(new Date(), 'yyyy-MM-dd')}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Financial Reports
            </h1>
            <p className="text-muted-foreground mt-1">
              Analyze cash flow and profitability based on real payments.
            </p>
          </div>
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>

        <div className="p-4 bg-card border rounded-lg shadow-sm flex flex-col sm:flex-row gap-4 items-end sm:items-center">
          {/* Date Picker */}
          <div className="grid gap-2 flex-1 w-full sm:w-auto">
            <label className="text-xs font-medium text-muted-foreground uppercase">
              Date Period
            </label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={'outline'}
                  className={cn(
                    'w-full justify-start text-left font-normal',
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
                    <span>Pick a date</span>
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

          {/* Currency Selector */}
          <div className="grid gap-2 w-full sm:w-[200px]">
            <label className="text-xs font-medium text-muted-foreground uppercase">
              Report Currency
            </label>
            <Select
              value={currency}
              onValueChange={(v) => setCurrency(v as Currency)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RMB">RMB (¥)</SelectItem>
                <SelectItem value="USD">USD ($)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <OrderReportStats
        count={processedData.stats.count}
        moneyIn={processedData.stats.moneyIn}
        costs={processedData.stats.costs}
        profit={processedData.stats.profit}
        currency={currency}
      />

      <OrderReportTable data={processedData.items} currency={currency} />
    </div>
  )
}
