import { useParams, Link, useNavigate } from 'react-router-dom'
import { useInvoiceStore } from '@/stores/invoiceStore'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Edit, Printer, ExternalLink } from 'lucide-react'
import { format } from 'date-fns'

export default function InvoiceDetail() {
  const { id } = useParams()
  const { invoices } = useInvoiceStore()
  const { can } = useAuth()
  const navigate = useNavigate()

  const inv = invoices.find((i) => i.id === id)

  if (!inv) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-center">
        <h2 className="text-2xl font-bold">Invoice not found</h2>
        <Button onClick={() => navigate('/invoices')}>Back to Invoices</Button>
      </div>
    )
  }

  const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 })

  const baseRmb = inv.items.reduce((s, i) => s + i.qty * i.unit_price_rmb, 0)
  const baseUsd = inv.items.reduce((s, i) => s + i.qty * i.unit_price_usd, 0)
  const c = inv.commission_pct / 100
  const commRmb = baseRmb * c
  const commUsd = baseUsd * c

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold font-mono">{inv.invoice_no}</h1>
            <p className="text-muted-foreground text-sm">
              {format(new Date(inv.date), 'MMMM d, yyyy')}
              {inv.customer_name && ` · ${inv.customer_name}`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-2">
            <Printer className="h-4 w-4" /> Print
          </Button>
          {can('invoices.edit') && (
            <Button size="sm" onClick={() => navigate(`/invoices/${inv.id}/edit`)} className="gap-2">
              <Edit className="h-4 w-4" /> Edit
            </Button>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Invoice No.</span>
              <span className="font-mono font-medium">{inv.invoice_no}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date</span>
              <span>{format(new Date(inv.date), 'yyyy-MM-dd')}</span>
            </div>
            {inv.customer_name && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Customer</span>
                <span>{inv.customer_name}</span>
              </div>
            )}
            {inv.order_id && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Linked Order</span>
                <Link
                  to={`/orders-amount/${inv.order_id}`}
                  className="flex items-center gap-1 text-primary hover:underline text-xs"
                >
                  View Order <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Commission</span>
              <Badge variant="outline">{inv.commission_pct}%</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Inland Cost USD</span>
              <span className="font-mono">${fmt(inv.inland_cost_usd)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Inland Cost RMB</span>
              <span className="font-mono">¥{fmt(inv.inland_cost_rmb)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Items</span>
              <Badge>{inv.items.length}</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Line Items */}
      <Card>
        <CardHeader><CardTitle>Line Items</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit USD</TableHead>
                <TableHead className="text-right">Unit RMB</TableHead>
                <TableHead className="text-right">Total USD</TableHead>
                <TableHead className="text-right">Total RMB</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inv.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right font-mono">{item.qty}</TableCell>
                  <TableCell className="text-right font-mono">${fmt(item.unit_price_usd)}</TableCell>
                  <TableCell className="text-right font-mono">¥{fmt(item.unit_price_rmb)}</TableCell>
                  <TableCell className="text-right font-mono">${fmt(item.qty * item.unit_price_usd)}</TableCell>
                  <TableCell className="text-right font-mono">¥{fmt(item.qty * item.unit_price_rmb)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Totals */}
      <Card className="bg-muted/30">
        <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-8">
            {/* USD column */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Items subtotal</span>
                <span className="font-mono">${fmt(baseUsd)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Commission ({inv.commission_pct}%)</span>
                <span className="font-mono">${fmt(commUsd)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Inland cost</span>
                <span className="font-mono">${fmt(inv.inland_cost_usd)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-semibold">
                <span>Grand Total USD</span>
                <span className="font-mono text-primary">${fmt(inv.total_usd)}</span>
              </div>
            </div>
            {/* RMB column */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Items subtotal</span>
                <span className="font-mono">¥{fmt(baseRmb)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Commission ({inv.commission_pct}%)</span>
                <span className="font-mono">¥{fmt(commRmb)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Inland cost</span>
                <span className="font-mono">¥{fmt(inv.inland_cost_rmb)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-semibold">
                <span>Grand Total RMB</span>
                <span className="font-mono text-primary">¥{fmt(inv.total_rmb)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      {inv.notes && (
        <Card>
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{inv.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
