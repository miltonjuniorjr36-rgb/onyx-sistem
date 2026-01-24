import { useState } from 'react'
import { Order, Currency } from '@/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Edit2, Ship } from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { useLanguage } from '@/contexts/LanguageContext'

interface FobCostSectionProps {
  order: Order
}

export function FobCostSection({ order }: FobCostSectionProps) {
  const { updateOrder } = useOrderStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  // State for FOB edit
  const [fobData, setFobData] = useState({
    amount: order.fob_cost?.toString() || '',
    currency: order.fob_currency || ('RMB' as Currency),
  })

  const handleSave = () => {
    const amount = parseFloat(fobData.amount)
    if (isNaN(amount)) return

    updateOrder(order.id, {
      fob_cost: amount,
      fob_currency: fobData.currency,
    })
    setIsOpen(false)
  }

  const handleOpen = () => {
    setFobData({
      amount: order.fob_cost?.toString() || '',
      currency: order.fob_currency || 'RMB',
    })
    setIsOpen(true)
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-4 bg-muted/20">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-full">
            <Ship className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">
              {t('order_detail.fob_cost')}
            </CardTitle>
            <CardDescription>{t('order_detail.fob_subtitle')}</CardDescription>
          </div>
        </div>
        {canEdit && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={handleOpen}
              >
                <Edit2 className="h-4 w-4" /> {t('common.edit')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('order_detail.fob_cost')}</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('common.amount')}</Label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={fobData.amount}
                      onChange={(e) =>
                        setFobData({ ...fobData, amount: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('common.currency')}</Label>
                    <Select
                      value={fobData.currency}
                      onValueChange={(v) =>
                        setFobData({ ...fobData, currency: v as Currency })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="RMB">RMB (¥)</SelectItem>
                        <SelectItem value="USD">USD ($)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleSave} disabled={!fobData.amount}>
                  {t('common.save')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>

      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              {t('profit.cost_tracking')}
            </p>
            <p className="font-semibold text-lg">Free On Board (FOB)</p>
          </div>
          <div className="text-right">
            {order.fob_cost !== undefined ? (
              <div className="text-2xl font-bold font-mono">
                {order.fob_currency === 'USD' ? '$' : '¥'}{' '}
                {order.fob_cost.toLocaleString()}
              </div>
            ) : (
              <div className="text-muted-foreground italic">Not set</div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
