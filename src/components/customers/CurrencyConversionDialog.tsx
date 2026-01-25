import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCustomerStore } from '@/stores/customerStore'
import { Loader2, ArrowRightLeft } from 'lucide-react'

interface CurrencyConversionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customerId: string
  maxUSD: number
}

export function CurrencyConversionDialog({
  open,
  onOpenChange,
  customerId,
  maxUSD,
}: CurrencyConversionDialogProps) {
  const { convertCredit } = useCustomerStore()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    amount: '',
    rate: '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  })

  const amount = parseFloat(formData.amount || '0')
  const rate = parseFloat(formData.rate || '0')
  const resultRMB = (amount * rate).toFixed(2)

  const handleSubmit = async () => {
    if (amount <= 0 || amount > maxUSD || rate <= 0) return
    setLoading(true)
    try {
      await convertCredit(
        customerId,
        amount,
        rate,
        formData.date,
        formData.notes,
      )
      onOpenChange(false)
      setFormData({
        amount: '',
        rate: '',
        date: new Date().toISOString().split('T')[0],
        notes: '',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Convert Credit (USD to RMB)
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="bg-muted p-3 rounded-md text-sm text-center">
            Available Balance:{' '}
            <span className="font-bold text-green-600">
              $ {maxUSD.toLocaleString()}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>USD Amount</Label>
              <Input
                type="number"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                max={maxUSD}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>Exchange Rate</Label>
              <Input
                type="number"
                value={formData.rate}
                onChange={(e) =>
                  setFormData({ ...formData, rate: e.target.value })
                }
                placeholder="Ex: 7.20"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Date</Label>
            <Input
              type="date"
              value={formData.date}
              onChange={(e) =>
                setFormData({ ...formData, date: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <Label>Notes (Optional)</Label>
            <Input
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Reason for conversion"
            />
          </div>
          {amount > 0 && rate > 0 && (
            <div className="bg-blue-50 border border-blue-100 p-3 rounded-md text-center">
              <p className="text-xs text-blue-600 uppercase font-semibold">
                You will receive
              </p>
              <p className="text-xl font-bold text-blue-700">
                ¥ {parseFloat(resultRMB).toLocaleString()}
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || amount <= 0 || amount > maxUSD || rate <= 0}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm Conversion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
