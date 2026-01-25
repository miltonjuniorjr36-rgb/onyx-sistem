import { useState } from 'react'
import { Order } from '@/types'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useOrderStore } from '@/stores/orderStore'
import { useAuth } from '@/contexts/AuthContext'
import { Save, X, PenLine } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface FobCostSectionProps {
  order: Order
}

export function FobCostSection({ order }: FobCostSectionProps) {
  const { updateOrder } = useOrderStore()
  const { can } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [amount, setAmount] = useState(order.fob_cost || 0)
  const [currency, setCurrency] = useState<'USD' | 'RMB'>(
    order.fob_currency || 'RMB',
  )

  const handleSave = async () => {
    await updateOrder(order.id, { fob_cost: amount, fob_currency: currency })
    setIsEditing(false)
  }

  return (
    <Card className="bg-slate-50/50">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold">FOB Cost:</span>
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value))}
                className="w-32 h-8"
              />
              <Select
                value={currency}
                onValueChange={(v: any) => setCurrency(v)}
              >
                <SelectTrigger className="w-24 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RMB">RMB</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : (
            <span className="font-mono">
              {amount.toLocaleString()} {currency}
            </span>
          )}
        </div>

        {can('orders.edit') && (
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsEditing(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
                <Button size="sm" onClick={handleSave}>
                  <Save className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsEditing(true)}
              >
                <PenLine className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
