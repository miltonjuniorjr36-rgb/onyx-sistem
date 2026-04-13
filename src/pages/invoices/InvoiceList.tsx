import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Edit, Trash2, Eye, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useInvoiceStore } from '@/stores/invoiceStore'
import { useAuth } from '@/contexts/AuthContext'
import { format } from 'date-fns'

export default function InvoiceList() {
  const { invoices, deleteInvoice } = useInvoiceStore()
  const { can } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return invoices.filter(
      (i) =>
        i.invoice_no.toLowerCase().includes(q) ||
        (i.customer_name || '').toLowerCase().includes(q),
    )
  }, [invoices, search])

  const handleDelete = (id: string) => {
    if (confirm('Delete this invoice?')) deleteInvoice(id)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground mt-1">Manage export invoices</p>
        </div>
        {can('invoices.create') && (
          <Link to="/invoices/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> New Invoice
            </Button>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by invoice no. or customer..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice No.</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead className="text-right">Total USD</TableHead>
              <TableHead className="text-right">Total RMB</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-3 opacity-20" />
                  No invoices found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((inv) => (
                <TableRow key={inv.id} className="hover:bg-muted/50">
                  <TableCell className="font-mono font-medium">{inv.invoice_no}</TableCell>
                  <TableCell>{format(new Date(inv.date), 'yyyy-MM-dd')}</TableCell>
                  <TableCell>{inv.customer_name || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{inv.items.length} item(s)</Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ${inv.total_usd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ¥{inv.total_rmb.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => navigate(`/invoices/${inv.id}`)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      {can('invoices.edit') && (
                        <Button variant="ghost" size="icon" onClick={() => navigate(`/invoices/${inv.id}/edit`)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      {can('invoices.delete') && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(inv.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
