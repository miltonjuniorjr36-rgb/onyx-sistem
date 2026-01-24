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
import { Bar, BarChart, CartesianGrid, XAxis, Line, LineChart } from 'recharts'
import useOrderStore from '@/stores/orderStore'
import { format, parseISO } from 'date-fns'

export default function OrderReports() {
  const { orders } = useOrderStore()

  // Initialize monthly buckets
  const currentYear = new Date().getFullYear()
  const monthlyDataMap: Record<
    string,
    {
      month: string
      revenueUSD: number
      revenueRMB: number
      profitRMB: number
      expensesRMB: number
    }
  > = {}

  for (let i = 0; i < 12; i++) {
    const d = new Date(currentYear, i, 1)
    const key = format(d, 'MMM')
    monthlyDataMap[key] = {
      month: key,
      revenueUSD: 0,
      revenueRMB: 0,
      profitRMB: 0,
      expensesRMB: 0,
    }
  }

  // Iterate orders to aggregate financial data
  orders.forEach((order) => {
    // 1. Gross Revenue (Income)
    order.customer_payments.forEach((payment) => {
      try {
        const date = parseISO(payment.date)
        if (date.getFullYear() === currentYear) {
          const key = format(date, 'MMM')
          if (monthlyDataMap[key]) {
            monthlyDataMap[key].revenueUSD += payment.amount
            // RMB based on payment rate
            const rate = payment.exchange_rate || 0
            monthlyDataMap[key].revenueRMB += payment.amount * rate
          }
        }
      } catch (e) {
        /* ignore */
      }
    })

    // 2. Expenses (Supplier Payments + Extra Costs)
    order.suppliers.forEach((supplier) => {
      // Supplier Payments
      supplier.payments.forEach((p) => {
        try {
          const date = parseISO(p.date)
          if (date.getFullYear() === currentYear) {
            const key = format(date, 'MMM')
            if (monthlyDataMap[key]) {
              // Convert expense to RMB
              const amountRMB =
                p.currency === 'RMB'
                  ? p.amount
                  : p.amount * (p.exchange_rate || 7.2)
              monthlyDataMap[key].expensesRMB += amountRMB
            }
          }
        } catch (e) {
          /* ignore */
        }
      })

      // Extra Costs (Assume payment date matches cost date)
      supplier.extra_costs.forEach((c) => {
        try {
          const date = parseISO(c.date) // Now we have date in ExtraCost
          if (date.getFullYear() === currentYear) {
            const key = format(date, 'MMM')
            if (monthlyDataMap[key]) {
              const amountRMB = c.currency === 'RMB' ? c.amount : c.amount * 7.2
              monthlyDataMap[key].expensesRMB += amountRMB
            }
          }
        } catch (e) {
          /* ignore */
        }
      })
    })
  })

  // Calculate Net Profit
  Object.keys(monthlyDataMap).forEach((key) => {
    monthlyDataMap[key].profitRMB =
      monthlyDataMap[key].revenueRMB - monthlyDataMap[key].expensesRMB
  })

  // Convert map to array and sort
  const monthOrder = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  const chartData = Object.values(monthlyDataMap).sort((a, b) => {
    return monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month)
  })

  const revenueConfig = {
    revenueUSD: { label: 'Faturamento (USD)', color: 'hsl(var(--chart-1))' },
    revenueRMB: { label: 'Faturamento (RMB)', color: 'hsl(var(--chart-2))' },
  }

  const profitConfig = {
    revenueRMB: { label: 'Entradas (RMB)', color: 'hsl(var(--chart-2))' },
    expensesRMB: { label: 'Saídas (RMB)', color: 'hsl(var(--chart-5))' },
    profitRMB: { label: 'Lucro Líquido (RMB)', color: 'hsl(var(--chart-3))' },
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Relatórios Financeiros</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Faturamento Bruto (Mensal)</CardTitle>
            <CardDescription>
              Entradas confirmadas em {currentYear}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={revenueConfig}
              className="min-h-[300px] w-full"
            >
              <BarChart data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="revenueUSD"
                  fill="var(--color-revenueUSD)"
                  radius={4}
                  name="USD"
                />
                <Bar
                  dataKey="revenueRMB"
                  fill="var(--color-revenueRMB)"
                  radius={4}
                  name="RMB"
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fluxo de Caixa & Lucro Líquido</CardTitle>
            <CardDescription>Receitas vs Despesas (RMB)</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={profitConfig}
              className="min-h-[300px] w-full"
            >
              <LineChart data={chartData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="revenueRMB"
                  stroke="var(--color-revenueRMB)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="expensesRMB"
                  stroke="var(--color-expensesRMB)"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="profitRMB"
                  stroke="var(--color-profitRMB)"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Total Faturado (USD)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${' '}
              {chartData
                .reduce((acc, c) => acc + c.revenueUSD, 0)
                .toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Lucro Líquido Acumulado (RMB)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ¥{' '}
              {chartData
                .reduce((acc, c) => acc + c.profitRMB, 0)
                .toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Margem Líquida Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {(() => {
                const totalRev = chartData.reduce(
                  (acc, c) => acc + c.revenueRMB,
                  0,
                )
                const totalProf = chartData.reduce(
                  (acc, c) => acc + c.profitRMB,
                  0,
                )
                return totalRev > 0
                  ? ((totalProf / totalRev) * 100).toFixed(1)
                  : 0
              })()}
              %
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
