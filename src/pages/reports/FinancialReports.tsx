import { useState, useMemo } from 'react'
import { useOrderStore } from '@/stores/orderStore'
import { useExpenseStore } from '@/stores/expenseStore'
import { convertToRMB } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from 'recharts'
import { TrendingUp, TrendingDown, DollarSign, BarChart3 } from 'lucide-react'
import { format, isWithinInterval, parseISO, startOfMonth, endOfMonth } from 'date-fns'

function isInRange(dateStr: string | undefined, from: Date, to: Date) {
  if (!dateStr) return false
  try {
    const d = parseISO(dateStr.split('T')[0])
    return isWithinInterval(d, { start: from, end: to })
  } catch {
    return false
  }
}

export default function FinancialReports() {
  const { orders } = useOrderStore()
  const { expenses } = useExpenseStore()

  const now = new Date()
  const [fromDate, setFromDate] = useState(
    format(startOfMonth(now), 'yyyy-MM-dd'),
  )
  const [toDate, setToDate] = useState(format(endOfMonth(now), 'yyyy-MM-dd'))

  const report = useMemo(() => {
    const from = parseISO(fromDate)
    const to = parseISO(toDate)

    let revenueRmb = 0
    let supplierCostRmb = 0
    let fobCostRmb = 0

    orders
      .filter((o) => isInRange(o.order_date, from, to))
      .forEach((order) => {
        // Revenue from customer payments
        order.customer_payments?.forEach((p) => {
          const amt = p.applied_amount ?? p.amount
          revenueRmb += convertToRMB(amt, p.currency, p.exchange_rate || 7.2)
        })

        // Supplier costs
        order.suppliers?.forEach((s) => {
          s.payments?.forEach((p: any) => {
            supplierCostRmb += convertToRMB(p.amount, p.currency, p.exchange_rate || 7.2)
          })
          s.extra_costs?.forEach((c: any) => {
            supplierCostRmb += convertToRMB(c.amount, c.currency || 'RMB', 7.2)
          })
        })

        // FOB cost
        if (order.fob_cost) {
          fobCostRmb += convertToRMB(order.fob_cost, order.fob_currency || 'RMB', 7.2)
        }
      })

    const expensesRmb = expenses
      .filter((e) => isInRange(e.date, from, to))
      .reduce((sum, e) => sum + convertToRMB(e.amount, e.currency, e.exchange_rate || 7.2), 0)

    const grossProfit = revenueRmb - supplierCostRmb - fobCostRmb
    const netProfit = grossProfit - expensesRmb
    const margin = revenueRmb > 0 ? (netProfit / revenueRmb) * 100 : 0

    return { revenueRmb, supplierCostRmb, fobCostRmb, expensesRmb, grossProfit, netProfit, margin }
  }, [orders, expenses, fromDate, toDate])

  const fmt = (n: number) =>
    '¥' + n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })

  const kpis = [
    {
      label: 'Revenue (RMB)',
      value: fmt(report.revenueRmb),
      icon: DollarSign,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Gross Profit',
      value: fmt(report.grossProfit),
      icon: TrendingUp,
      color: report.grossProfit >= 0 ? 'text-primary' : 'text-destructive',
      bg: 'bg-primary/5',
    },
    {
      label: 'Net Profit',
      value: fmt(report.netProfit),
      icon: report.netProfit >= 0 ? TrendingUp : TrendingDown,
      color: report.netProfit >= 0 ? 'text-emerald-600' : 'text-destructive',
      bg: report.netProfit >= 0 ? 'bg-emerald-50' : 'bg-red-50',
    },
    {
      label: 'Net Margin',
      value: report.margin.toFixed(1) + '%',
      icon: BarChart3,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
    },
  ]

  const barData = [
    { name: 'Revenue', value: Math.round(report.revenueRmb) },
    { name: 'Supplier Costs', value: Math.round(report.supplierCostRmb) },
    { name: 'FOB Costs', value: Math.round(report.fobCostRmb) },
    { name: 'Expenses', value: Math.round(report.expensesRmb) },
    { name: 'Net Profit', value: Math.round(report.netProfit) },
  ]

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Financial Report</h1>
        <p className="text-muted-foreground mt-1">P&L summary for the selected period</p>
      </div>

      {/* Date filters */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1">
              <label className="text-sm font-medium">From</label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">To</label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-40"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setFromDate(format(startOfMonth(now), 'yyyy-MM-dd'))
                setToDate(format(endOfMonth(now), 'yyyy-MM-dd'))
              }}
            >
              This Month
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const y = now.getFullYear()
                setFromDate(`${y}-01-01`)
                setToDate(`${y}-12-31`)
              }}
            >
              This Year
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-5 flex items-center gap-3">
              <div className={`rounded-full p-2 ${kpi.bg}`}>
                <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide">{kpi.label}</p>
                <p className={`text-xl font-mono font-semibold ${kpi.color}`}>{kpi.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bar Chart */}
      <Card>
        <CardHeader><CardTitle>P&L Breakdown (RMB)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `¥${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => [`¥${v.toLocaleString()}`, 'Amount']} />
              <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Detailed breakdown table */}
      <Card>
        <CardHeader><CardTitle>Detailed Breakdown</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { label: 'Revenue (customer payments received)', value: report.revenueRmb, positive: true },
              { label: 'Supplier costs (payments + extra costs)', value: -report.supplierCostRmb, positive: false },
              { label: 'FOB / logistics costs', value: -report.fobCostRmb, positive: false },
              null,
              { label: 'Gross Profit', value: report.grossProfit, bold: true, positive: report.grossProfit >= 0 },
              { label: 'Company expenses', value: -report.expensesRmb, positive: false },
              null,
              { label: 'Net Profit', value: report.netProfit, bold: true, large: true, positive: report.netProfit >= 0 },
            ].map((row, i) => {
              if (!row) return <div key={i} className="border-t my-2" />
              return (
                <div
                  key={row.label}
                  className={`flex justify-between items-center py-1 ${row.bold ? 'font-semibold' : ''} ${row.large ? 'text-lg' : 'text-sm'}`}
                >
                  <span className={row.bold ? '' : 'text-muted-foreground'}>{row.label}</span>
                  <span
                    className={`font-mono ${row.positive ? 'text-emerald-700' : 'text-destructive'}`}
                  >
                    {row.value >= 0 ? '' : '−'}¥{Math.abs(row.value).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
