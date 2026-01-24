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
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import useOrderStore from '@/stores/orderStore'
import { startOfYear, format, parseISO } from 'date-fns'

export default function OrderReports() {
  const { orders } = useOrderStore()

  // Dynamic Chart Data Calculation
  const monthlyDataMap: Record<
    string,
    { month: string; usd: number; rmb: number }
  > = {}

  // Initialize current year months
  const currentYear = new Date().getFullYear()
  for (let i = 0; i < 12; i++) {
    const d = new Date(currentYear, i, 1)
    const key = format(d, 'MMM')
    monthlyDataMap[key] = { month: key, usd: 0, rmb: 0 }
  }

  orders.forEach((order) => {
    // REVENUE CALCULATION: Strictly based on actual payments received (Total Received USD)
    // We attribute the payment to the month it occurred
    order.customer_payments.forEach((payment) => {
      try {
        const date = parseISO(payment.date)
        // Only count if it's current year for this simple chart
        if (date.getFullYear() === currentYear) {
          const key = format(date, 'MMM')
          if (monthlyDataMap[key]) {
            monthlyDataMap[key].usd += payment.amount
            // Calculate RMB based on payment rate
            const rate = payment.exchange_rate || order.exchange_rate || 0
            monthlyDataMap[key].rmb += payment.amount * rate
          }
        }
      } catch (e) {
        // ignore invalid dates
      }
    })
  })

  // Convert map to array and sort by month index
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
  const monthlyData = Object.values(monthlyDataMap).sort((a, b) => {
    return monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month)
  })

  const chartConfig = {
    usd: {
      label: 'USD (Recebido)',
      color: 'hsl(var(--chart-1))',
    },
    rmb: {
      label: 'RMB (Calculado)',
      color: 'hsl(var(--chart-2))',
    },
  }

  // Aggregate Supplier Volume
  const supplierVolume: Record<string, number> = {}
  orders.forEach((o) => {
    o.suppliers.forEach((s) => {
      // Supplier volume based on total payable in RMB equivalent
      const val = s.currency === 'RMB' ? s.total_payable : s.total_payable * 7.2
      supplierVolume[s.name] = (supplierVolume[s.name] || 0) + val
    })
  })

  const pieData = Object.entries(supplierVolume)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)

  const pieColors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Relatórios Financeiros</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Receita Mensal (Real)</CardTitle>
            <CardDescription>
              Baseado nos pagamentos efetivados em {currentYear}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={chartConfig}
              className="min-h-[300px] w-full"
            >
              <BarChart data={monthlyData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="usd" fill="var(--color-usd)" radius={4} />
                <Bar dataKey="rmb" fill="var(--color-rmb)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Fornecedores</CardTitle>
            <CardDescription>
              Por volume de compras (Convertido RMB)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              <ChartContainer config={{}} className="h-full w-full">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    nameKey="name"
                  >
                    {pieData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={pieColors[index % pieColors.length]}
                      />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <ChartLegend content={<ChartLegendContent />} />
                </PieChart>
              </ChartContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
