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

export default function OrderReports() {
  const { orders } = useOrderStore()

  // Simplified chart data for demonstration
  // Real implementation would aggregate data by month from all payments
  const monthlyData = [
    { month: 'Jan', usd: 45000, rmb: 120000 },
    { month: 'Feb', usd: 32000, rmb: 95000 },
    { month: 'Mar', usd: 58000, rmb: 150000 },
  ]

  const chartConfig = {
    usd: {
      label: 'USD (Volume)',
      color: 'hsl(var(--chart-1))',
    },
    rmb: {
      label: 'RMB (Volume)',
      color: 'hsl(var(--chart-2))',
    },
  }

  // Aggregate Supplier Volume
  const supplierVolume: Record<string, number> = {}
  orders.forEach((o) => {
    o.suppliers.forEach((s) => {
      const val = s.currency === 'RMB' ? s.total_payable : s.total_payable * 7.2
      supplierVolume[s.name] = (supplierVolume[s.name] || 0) + val
    })
  })

  const pieData = Object.entries(supplierVolume)
    .map(([name, value]) => ({ name, value }))
    .slice(0, 5)
  const pieColors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Relatórios Financeiros</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Volume Mensal (Exemplo)</CardTitle>
            <CardDescription>Movimentação Estimada</CardDescription>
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
                </PieChart>
              </ChartContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
