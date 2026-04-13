import { useState, useEffect, useMemo } from 'react'
import { walletService } from '@/services/walletService'
import { WalletDeposit, SupportedCurrency } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Plus, Pencil, Trash2, DollarSign, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { useAuth } from '@/contexts/AuthContext'

interface Props {
  customerId: string
}

const EMPTY_FORM = {
  date: new Date().toISOString().split('T')[0],
  original_amount: '',
  original_currency: 'USD' as SupportedCurrency,
  exchange_rate: '1',
  final_amount: '',
  final_currency: 'USD' as 'USD' | 'RMB',
  payment_method: '',
  reference: '',
  notes: '',
}

export function CustomerWallet({ customerId }: Props) {
  const { can } = useAuth()
  const [deposits, setDeposits] = useState<WalletDeposit[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)

  useEffect(() => {
    walletService
      .fetchDeposits(customerId)
      .then(setDeposits)
      .catch((e) => toast.error('Failed to load wallet: ' + e.message))
      .finally(() => setLoading(false))
  }, [customerId])

  const balances = useMemo(() => {
    const usd = deposits
      .filter((d) => d.final_currency === 'USD')
      .reduce((s, d) => s + d.final_amount, 0)
    const rmb = deposits
      .filter((d) => d.final_currency === 'RMB')
      .reduce((s, d) => s + d.final_amount, 0)
    return { usd, rmb }
  }, [deposits])

  const openNew = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (d: WalletDeposit) => {
    setEditingId(d.id)
    setForm({
      date: d.date,
      original_amount: String(d.original_amount),
      original_currency: d.original_currency,
      exchange_rate: String(d.exchange_rate),
      final_amount: String(d.final_amount),
      final_currency: d.final_currency,
      payment_method: d.payment_method || '',
      reference: d.reference || '',
      notes: d.notes || '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.date || !form.original_amount || !form.final_amount) {
      toast.error('Please fill in required fields')
      return
    }
    setSaving(true)
    const payload = {
      customer_id: customerId,
      date: form.date,
      original_amount: parseFloat(form.original_amount),
      original_currency: form.original_currency,
      exchange_rate: parseFloat(form.exchange_rate) || 1,
      final_amount: parseFloat(form.final_amount),
      final_currency: form.final_currency,
      payment_method: form.payment_method || undefined,
      reference: form.reference || undefined,
      notes: form.notes || undefined,
    }
    try {
      if (editingId) {
        const updated = await walletService.updateDeposit(editingId, payload)
        setDeposits((prev) => prev.map((d) => (d.id === editingId ? updated : d)))
        toast.success('Deposit updated')
      } else {
        const created = await walletService.createDeposit(payload)
        setDeposits((prev) => [created, ...prev])
        toast.success('Deposit added')
      }
      setDialogOpen(false)
    } catch (e: any) {
      toast.error('Failed to save: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this deposit?')) return
    try {
      await walletService.deleteDeposit(id)
      setDeposits((prev) => prev.filter((d) => d.id !== id))
      toast.success('Deposit deleted')
    } catch (e: any) {
      toast.error('Failed to delete: ' + e.message)
    }
  }

  // Auto-compute final_amount when original_amount or exchange_rate changes
  const handleAmountChange = (field: 'original_amount' | 'exchange_rate', val: string) => {
    const updated = { ...form, [field]: val }
    const orig = parseFloat(updated.original_amount) || 0
    const rate = parseFloat(updated.exchange_rate) || 1
    if (updated.original_currency !== updated.final_currency) {
      updated.final_amount = String(Math.round(orig * rate * 100) / 100)
    } else {
      updated.final_amount = updated.original_amount
    }
    setForm(updated)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading wallet...
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Balance summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-5 flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <DollarSign className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">USD Balance</p>
              <p className="text-2xl font-mono font-semibold">
                ${balances.usd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <DollarSign className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">RMB Balance</p>
              <p className="text-2xl font-mono font-semibold">
                ¥{balances.rmb.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Header + Add button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{deposits.length} deposit(s) recorded</p>
        {can('wallet.manage') && (
          <Button size="sm" onClick={openNew} className="gap-2">
            <Plus className="h-4 w-4" /> Add Deposit
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Original Amount</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Final Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Reference</TableHead>
              {can('wallet.manage') && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {deposits.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  No deposits recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              deposits.map((d) => (
                <TableRow key={d.id} className="hover:bg-muted/50">
                  <TableCell>{format(new Date(d.date), 'yyyy-MM-dd')}</TableCell>
                  <TableCell className="font-mono">
                    {d.original_currency === 'USD' ? '$' : d.original_currency === 'RMB' ? '¥' : ''}
                    {d.original_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}{' '}
                    <Badge variant="outline" className="text-xs ml-1">{d.original_currency}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {d.original_currency !== d.final_currency ? d.exchange_rate : '—'}
                  </TableCell>
                  <TableCell className="font-mono font-medium">
                    {d.final_currency === 'USD' ? '$' : '¥'}
                    {d.final_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}{' '}
                    <Badge variant={d.final_currency === 'USD' ? 'default' : 'secondary'} className="text-xs ml-1">
                      {d.final_currency}
                    </Badge>
                  </TableCell>
                  <TableCell>{d.payment_method || '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground truncate max-w-[120px]">
                    {d.reference || '—'}
                  </TableCell>
                  {can('wallet.manage') && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(d)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(d.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Deposit' : 'Add Deposit'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Date *</label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Payment Method</label>
                <Input
                  placeholder="Wire, TT, etc."
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Original Amount *</label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={form.original_amount}
                  onChange={(e) => handleAmountChange('original_amount', e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Original Currency</label>
                <Select
                  value={form.original_currency}
                  onValueChange={(v) => setForm({ ...form, original_currency: v as SupportedCurrency })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="RMB">RMB (¥)</SelectItem>
                    <SelectItem value="EUR">EUR (€)</SelectItem>
                    <SelectItem value="GBP">GBP (£)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Exchange Rate</label>
                <Input
                  type="number"
                  step="0.0001"
                  value={form.exchange_rate}
                  onChange={(e) => handleAmountChange('exchange_rate', e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Final Amount *</label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.final_amount}
                  onChange={(e) => setForm({ ...form, final_amount: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Final Currency</label>
                <Select
                  value={form.final_currency}
                  onValueChange={(v) => setForm({ ...form, final_currency: v as 'USD' | 'RMB' })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="RMB">RMB (¥)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Reference</label>
              <Input
                placeholder="Bank ref, invoice no, etc."
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Notes</label>
              <Input
                placeholder="Optional notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingId ? 'Update' : 'Add Deposit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
