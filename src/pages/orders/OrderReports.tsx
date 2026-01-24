import { useMemo, useState } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Line,
  ComposedChart,
  Cell,
} from 'recharts'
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
import useOrderStore from '@/stores/orderStore'
import { format, parseISO, isValid } from 'date-fns'
import { enUS } from 'date-fns/locale'

export default function OrderReports() {
  const { orders } = useOrderStore()
  const [selectedYear, setSelectedYear] = useState<string>(
    new Date().getFullYear().toString(),
  )

  // Generate list of years available in data
  const availableYears = useMemo(() => {
    const years = new Set<string>()
    years.add(new Date().getFullYear().toString())
    orders.forEach((o) => {
      if (o.order_date) years.add(o.order_date.split('-')[0])
      o.customer_payments.forEach(
        (p) => p.date && years.add(p.date.split('-')[0]),
      )
    })
    return Array.from(years).sort().reverse()
  }, [orders])

  const reportData = useMemo(() => {
    const data = Array.from({ length: 12 }, (_, i) => {
      const monthDate = new Date(parseInt(selectedYear), i, 1)
      return {
        monthIdx: i,
        monthName: format(monthDate, 'MMM', { locale: enUS }),
        fullMonthName: format(monthDate, 'MMMM', { locale: enUS }),
        revenueUSD: 0,
        revenueRMB: 0,
        expensesRMB: 0,
        profitRMB: 0,
      }
    })

    orders.forEach((order) => {
      // Revenue (Customer Payments)
      order.customer_payments.forEach((payment) => {
        if (!payment.date) return
        const date = parseISO(payment.date)
        if (isValid(date) && date.getFullYear().toString() === selectedYear) {
          const monthIdx = date.getMonth()
          data[monthIdx].revenueUSD += payment.amount
          const rate = payment.exchange_rate || 0
          data[monthIdx].revenueRMB += payment.amount * rate
        }
      })

      // Expenses (Supplier Payments & Extra Costs)
      order.suppliers.forEach((supplier) => {
        supplier.payments.forEach((p) => {
          if (!p.date) return
          const date = parseISO(p.date)
          if (isValid(date) && date.getFullYear().toString() === selectedYear) {
            const monthIdx = date.getMonth()
            const amountRMB =
              p.currency === 'RMB'
                ? p.amount
                : p.amount * (p.exchange_rate || 7.2)
            data[monthIdx].expensesRMB += amountRMB
          }
        })

        supplier.extra_costs.forEach((c) => {
          if (!c.date) return
          const date = parseISO(c.date)
          if (isValid(date) && date.getFullYear().toString() === selectedYear) {
            const monthIdx = date.getMonth()
            const amountRMB = c.currency === 'RMB' ? c.amount : c.amount * 7.2
            data[monthIdx].expensesRMB += amountRMB
          }
        })
      })
    })

    // Calculate Profit
    data.forEach((item) => {
      item.profitRMB = item.revenueRMB - item.expensesRMB
    })

    return data
  }, [orders, selectedYear])

  const totals = useMemo(() => {
    return reportData.reduce(
      (acc, curr) => ({
        revenueUSD: acc.revenueUSD + curr.revenueUSD,
        revenueRMB: acc.revenueRMB + curr.revenueRMB,
        expensesRMB: acc.expensesRMB + curr.expensesRMB,
        profitRMB: acc.profitRMB + curr.profitRMB,
      }),
      { revenueUSD: 0, revenueRMB: 0, expensesRMB: 0, profitRMB: 0 },
    )
  }, [reportData])

  const chartConfig = {
    revenueUSD: { label: 'Revenue (USD)', color: 'hsl(var(--chart-1))' },
    revenueRMB: { label: 'Revenue (RMB)', color: 'hsl(var(--chart-2))' },
    expensesRMB: { label: 'Expenses (RMB)', color: 'hsl(var(--chart-5))' },
    profitRMB: { label: 'Net Profit (RMB)', color: 'hsl(var(--chart-3))' },
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Financial Reports
          </h1>
          <p className="text-muted-foreground mt-1">
            Cash flow analysis based on actual payments (Cash Basis).
          </p>
        </div>
        <div className="w-[180px]">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger>
              <SelectValue placeholder="Year" />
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

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-blue-50/50 border-blue-100">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-sm font-medium text-blue-800 uppercase tracking-wider">
              Total Revenue (USD)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-blue-900">
              $ {totals.revenueUSD.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-indigo-50/50 border-indigo-100">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-sm font-medium text-indigo-800 uppercase tracking-wider">
              Total Revenue (RMB)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-indigo-900">
              ¥{' '}
              {totals.revenueRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-orange-50/50 border-orange-100">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-sm font-medium text-orange-800 uppercase tracking-wider">
              Total Expenses (RMB)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-orange-900">
              ¥{' '}
              {totals.expensesRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>
        <Card
          className={`border-l-4 ${totals.profitRMB >= 0 ? 'border-l-green-500 bg-green-50/50 border-green-100' : 'border-l-red-500 bg-red-50/50 border-red-100'}`}
        >
          <CardHeader className="pb-2 p-4">
            <CardTitle
              className={`text-sm font-medium uppercase tracking-wider ${totals.profitRMB >= 0 ? 'text-green-800' : 'text-red-800'}`}
            >
              Net Profit (RMB)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div
              className={`text-2xl font-bold ${totals.profitRMB >= 0 ? 'text-green-900' : 'text-red-900'}`}
            >
              ¥{' '}
              {totals.profitRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Margin:{' '}
              {totals.revenueRMB > 0
                ? ((totals.profitRMB / totals.revenueRMB) * 100).toFixed(1)
                : 0}
              %
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Gross Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Revenue (USD)</CardTitle>
            <CardDescription>Confirmed entries in Dollar</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={chartConfig}
              className="min-h-[300px] w-full"
            >
              <BarChart
                data={reportData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="monthName"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <YAxis hide />
                <ChartTooltip
                  cursor={{ fill: 'transparent' }}
                  content={<ChartTooltipContent />}
                />
                <Bar
                  dataKey="revenueUSD"
                  fill="var(--color-revenueUSD)"
                  radius={[4, 4, 0, 0]}
                >
                  {reportData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.revenueUSD > 0
                          ? 'var(--color-revenueUSD)'
                          : 'transparent'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Profitability Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Cash Flow (RMB)</CardTitle>
            <CardDescription>
              Comparison: Revenue vs Expenses vs Profit
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={chartConfig}
              className="min-h-[300px] w-full"
            >
              <ComposedChart
                data={reportData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="monthName"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <YAxis hide />
                <ChartTooltip
                  cursor={{ fill: 'transparent' }}
                  content={<ChartTooltipContent />}
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="revenueRMB"
                  name="Revenue"
                  fill="var(--color-revenueRMB)"
                  radius={[4, 4, 0, 0]}
                  stackId="a"
                />
                <Bar
                  dataKey="expensesRMB"
                  name="Expenses"
                  fill="var(--color-expensesRMB)"
                  radius={[4, 4, 0, 0]}
                  stackId="b"
                />
                <Line
                  type="monotone"
                  dataKey="profitRMB"
                  name="Net Profit"
                  stroke="var(--color-profitRMB)"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Table */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Details</CardTitle>
          <CardDescription>
            Consolidated data by reference month.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Revenue (USD)</TableHead>
                <TableHead className="text-right">Revenue (RMB)</TableHead>
                <TableHead className="text-right">Expenses (RMB)</TableHead>
                <TableHead className="text-right">Net Profit (RMB)</TableHead>
                <TableHead className="text-right">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.map((row) => (
                <TableRow key={row.monthIdx}>
                  <TableCell className="font-medium capitalize">
                    {row.fullMonthName}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">
                    $ {row.revenueUSD.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ¥{' '}
                    {row.revenueRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-orange-600">
                    ¥{' '}
                    {row.expensesRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono font-bold ${row.profitRMB >= 0 ? 'text-green-600' : 'text-red-600'}`}
                  >
                    ¥{' '}
                    {row.profitRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    {row.revenueRMB > 0
                      ? ((row.profitRMB / row.revenueRMB) * 100).toFixed(1)
                      : 0}
                    %
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/50 font-bold">
                <TableCell>TOTAL ANNUAL</TableCell>
                <TableCell className="text-right font-mono">
                  $ {totals.revenueUSD.toLocaleString()}
                </TableCell>
                <TableCell className="text-right font-mono">
                  ¥{' '}
                  {totals.revenueRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell className="text-right font-mono text-orange-700">
                  ¥{' '}
                  {totals.expensesRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell
                  className={`text-right font-mono ${totals.profitRMB >= 0 ? 'text-green-700' : 'text-red-700'}`}
                >
                  ¥{' '}
                  {totals.profitRMB.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </TableCell>
                <TableCell className="text-right">
                  {totals.revenueRMB > 0
                    ? ((totals.profitRMB / totals.revenueRMB) * 100).toFixed(1)
                    : 0}
                  %
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
