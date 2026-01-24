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
  Line,
  LineChart,
  ResponsiveContainer,
} from 'recharts'
import useOrderStore from '@/stores/orderStore'
import { format, parseISO, isValid } from 'date-fns'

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

  // Setup buckets
  const monthNames = [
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
  monthNames.forEach((m, i) => {
    monthlyDataMap[m] = {
      month: m,
      revenueUSD: 0,
      revenueRMB: 0,
      profitRMB: 0,
      expensesRMB: 0,
    }
  })

  // Iterate orders to aggregate financial data
  orders.forEach((order) => {
    // 1. Gross Revenue (Income) - Based on Payment Dates
    order.customer_payments.forEach((payment) => {
      try {
        if (!payment.date) return
        const date = parseISO(payment.date)
        if (isValid(date) && date.getFullYear() === currentYear) {
          const key = format(date, 'MMM') // e.g., "Jan"
          if (monthlyDataMap[key]) {
            monthlyDataMap[key].revenueUSD += payment.amount
            // RMB based on actual logged payment rate
            const rate = payment.exchange_rate || 0
            monthlyDataMap[key].revenueRMB += payment.amount * rate
          }
        }
      } catch (e) {
        console.error(e)
      }
    })

    // 2. Expenses (Supplier Payments + Extra Costs)
    order.suppliers.forEach((supplier) => {
      // Supplier Payments
      supplier.payments.forEach((p) => {
        try {
          if (!p.date) return
          const date = parseISO(p.date)
          if (isValid(date) && date.getFullYear() === currentYear) {
            const key = format(date, 'MMM')
            if (monthlyDataMap[key]) {
              // Convert expense to RMB if USD
              const amountRMB = p.currency === 'RMB' ? p.amount : p.amount * 7.2
              monthlyDataMap[key].expensesRMB += amountRMB
            }
          }
        } catch (e) {
          /* ignore */
        }
      })

      // Extra Costs
      supplier.extra_costs.forEach((c) => {
        try {
          if (!c.date) return
          const date = parseISO(c.date)
          if (isValid(date) && date.getFullYear() === currentYear) {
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

  const chartData = Object.values(monthlyDataMap)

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
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Relatórios Financeiros
        </h1>
        <p className="text-muted-foreground mt-1">
          Análise de fluxo de caixa baseada em pagamentos reais em {currentYear}
          .
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Faturamento Mensal</CardTitle>
            <CardDescription>Entradas confirmadas (USD vs RMB)</CardDescription>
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
                  radius={[4, 4, 0, 0]}
                  name="USD"
                />
                <Bar
                  dataKey="revenueRMB"
                  fill="var(--color-revenueRMB)"
                  radius={[4, 4, 0, 0]}
                  name="RMB"
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fluxo de Caixa & Lucro</CardTitle>
            <CardDescription>
              Entradas, Saídas e Lucro Líquido (RMB)
            </CardDescription>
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
        <Card className="bg-blue-50/50 border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">
              Total Faturado (USD)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">
              ${' '}
              {chartData
                .reduce((acc, c) => acc + c.revenueUSD, 0)
                .toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card
          className={cn(
            'border-1',
            chartData.reduce((acc, c) => acc + c.profitRMB, 0) >= 0
              ? 'bg-green-50/50 border-green-100'
              : 'bg-red-50/50 border-red-100',
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-800">
              Lucro Líquido Acumulado (RMB)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={cn(
                'text-2xl font-bold',
                chartData.reduce((acc, c) => acc + c.profitRMB, 0) >= 0
                  ? 'text-green-900'
                  : 'text-red-900',
              )}
            >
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
              Margem Líquida Média
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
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
