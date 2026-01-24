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

  // Prepare data for charts
  const monthlyData = [
    { month: 'Jan', usd: 4000, rmb: 28000 },
    { month: 'Feb', usd: 3000, rmb: 21000 },
    { month: 'Mar', usd: 5000, rmb: 35000 },
    { month: 'Apr', usd: 2780, rmb: 19500 },
    { month: 'May', usd: 1890, rmb: 13000 },
    { month: 'Jun', usd: 2390, rmb: 16700 },
  ]

  const chartConfig = {
    usd: {
      label: 'USD Recebido',
      color: 'hsl(var(--chart-1))',
    },
    rmb: {
      label: 'RMB Recebido',
      color: 'hsl(var(--chart-2))',
    },
  }

  const pieData = [
    { name: 'Supplier A', value: 400 },
    { name: 'Supplier B', value: 300 },
    { name: 'Supplier C', value: 300 },
    { name: 'Others', value: 200 },
  ]
  const pieColors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
  ]

  const pendingOrders = orders.filter((o) => o.balance !== 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Relatórios Financeiros</h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recebimento Mensal</CardTitle>
            <CardDescription>Comparativo USD vs RMB</CardDescription>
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
            <CardTitle>Distribuição por Fornecedor</CardTitle>
            <CardDescription>Volume de pagamentos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              {/* Simplified Pie Chart without ChartContainer for now as it's cleaner for simple pie */}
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
                  >
                    {pieData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={pieColors[index % pieColors.length]}
                      />
                    ))}
                  </Pie>
                  <ChartTooltip />
                </PieChart>
              </ChartContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Saldos Pendentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {pendingOrders.length === 0 ? (
              <p className="text-muted-foreground">Nenhum saldo pendente.</p>
            ) : (
              pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex justify-between items-center border-b pb-2 last:border-0"
                >
                  <div>
                    <p className="font-medium">{order.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {order.customer_invoice}
                    </p>
                  </div>
                  <div className="text-red-600 font-bold">
                    {order.balance.toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
