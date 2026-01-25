import { useState } from 'react'
import { Customer, CustomerCredit, Currency } from '@/types'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Plus,
  Trash2,
  Calendar,
  Edit,
  Paperclip,
  X,
  Loader2,
} from 'lucide-react'
import { useCustomerStore } from '@/stores/customerStore'
import { useUserStore } from '@/stores/userStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { toast } from 'sonner'
import { uploadAttachment } from '@/services/storageService'

interface CustomerCreditsSectionProps {
  customer: Customer
  credits: CustomerCredit[]
}

export function CustomerCreditsSection({
  customer,
  credits,
}: CustomerCreditsSectionProps) {
  const { addCredit, updateCredit, deleteCredit } = useCustomerStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [selectedCredit, setSelectedCredit] = useState<CustomerCredit | null>(
    null,
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  const canManage =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  // Form State
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: 'USD' as Currency,
    payment_method: '',
    notes: '',
    attachment: undefined as
      | { name: string; url: string; type: string; file?: File }
      | undefined,
  })

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      amount: '',
      currency: 'USD',
      payment_method: '',
      notes: '',
      attachment: undefined,
    })
    setSelectedCredit(null)
    setIsSubmitting(false)
  }

  const handleEditClick = (credit: CustomerCredit) => {
    setSelectedCredit(credit)
    setFormData({
      date: credit.date,
      amount: credit.amount.toString(),
      currency: credit.currency,
      payment_method: credit.payment_method || '',
      notes: credit.notes || '',
      attachment: credit.attachment_url
        ? {
            name: credit.attachment_name || 'Attachment',
            url: credit.attachment_url,
            type: credit.attachment_type || '',
          }
        : undefined,
    })
    setIsEditOpen(true)
  }

  const handleSave = async (isEdit: boolean) => {
    if (!formData.amount || !formData.date || !formData.payment_method) {
      toast.error(t('validation.required'))
      return
    }

    setIsSubmitting(true)
    try {
      let attachmentData = {
        attachment_name: formData.attachment?.name,
        attachment_url: formData.attachment?.url,
        attachment_type: formData.attachment?.type,
      }

      // Handle file upload if a new file is present
      if (formData.attachment?.file) {
        try {
          const uploaded = await uploadAttachment(formData.attachment.file)
          attachmentData = {
            attachment_name: uploaded.name,
            attachment_url: uploaded.url,
            attachment_type: uploaded.type,
          }
        } catch (error) {
          toast.error('Failed to upload attachment')
          setIsSubmitting(false)
          return
        }
      }

      const creditData = {
        customer_id: customer.id,
        date: formData.date,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        payment_method: formData.payment_method,
        notes: formData.notes,
        ...attachmentData,
      }

      if (isEdit && selectedCredit) {
        await updateCredit(selectedCredit.id, creditData)
        toast.success(t('common.save'))
        setIsEditOpen(false)
      } else {
        await addCredit(creditData)
        toast.success(t('common.save'))
        setIsAddOpen(false)
      }
      resetForm()
    } catch (error) {
      // Error handled in store
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = (id: string) => {
    if (confirm(t('common.warning'))) {
      deleteCredit(id)
      toast.success(t('common.delete'))
    }
  }

  const totalUSD = credits
    .filter((c) => c.currency === 'USD')
    .reduce((sum, c) => sum + c.amount, 0)
  const totalRMB = credits
    .filter((c) => c.currency === 'RMB')
    .reduce((sum, c) => sum + c.amount, 0)

  const CreditForm = ({ isEdit = false }: { isEdit?: boolean }) => (
    <div className="grid gap-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t('common.date')}</Label>
          <Input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            disabled={isSubmitting}
          />
        </div>
        <div className="space-y-2">
          <Label>{t('common.currency')}</Label>
          <Select
            value={formData.currency}
            onValueChange={(v) =>
              setFormData({ ...formData, currency: v as Currency })
            }
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="RMB">RMB (¥)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t('common.amount')}</Label>
          <Input
            type="number"
            step="0.01"
            placeholder="0.00"
            value={formData.amount}
            onChange={(e) =>
              setFormData({ ...formData, amount: e.target.value })
            }
            disabled={isSubmitting}
          />
        </div>
        <div className="space-y-2">
          <Label>Method</Label>
          <Input
            placeholder="Ex: Bank Transfer"
            value={formData.payment_method}
            onChange={(e) =>
              setFormData({ ...formData, payment_method: e.target.value })
            }
            disabled={isSubmitting}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>{t('common.note')}</Label>
        <Textarea
          placeholder="Optional notes or reference number..."
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          disabled={isSubmitting}
        />
      </div>
      <div className="space-y-2">
        <Label>Attachment (Proof)</Label>
        {!formData.attachment ? (
          <Input
            type="file"
            disabled={isSubmitting}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) {
                // Just set file object for now, upload on save
                setFormData({
                  ...formData,
                  attachment: {
                    name: file.name,
                    url: '',
                    type: file.type,
                    file: file,
                  },
                })
              }
            }}
          />
        ) : (
          <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md border border-dashed">
            <Paperclip className="h-4 w-4" />
            <span className="flex-1 truncate text-sm">
              {formData.attachment.name}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive"
              onClick={() =>
                setFormData({ ...formData, attachment: undefined })
              }
              disabled={isSubmitting}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
      <DialogFooter>
        <Button onClick={() => handleSave(isEdit)} disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t('common.save')}
        </Button>
      </DialogFooter>
    </div>
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-lg">
            Customer Credits / Unlinked Payments
          </CardTitle>
          <CardDescription>
            Manage advance payments not linked to specific orders.
          </CardDescription>
        </div>
        {canManage && (
          <Dialog
            open={isAddOpen}
            onOpenChange={(open) => {
              if (!open) resetForm()
              setIsAddOpen(open)
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Plus className="h-4 w-4" /> {t('common.add')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Customer Credit</DialogTitle>
              </DialogHeader>
              <CreditForm isEdit={false} />
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>

      {/* Summary Strip */}
      <div className="flex border-b bg-muted/20 divide-x">
        <div className="flex-1 p-3 text-center">
          <span className="text-xs text-muted-foreground uppercase">
            Total USD Credits
          </span>
          <div className="font-bold text-lg text-green-700">
            $ {totalUSD.toLocaleString()}
          </div>
        </div>
        <div className="flex-1 p-3 text-center">
          <span className="text-xs text-muted-foreground uppercase">
            Total RMB Credits
          </span>
          <div className="font-bold text-lg text-blue-700">
            ¥ {totalRMB.toLocaleString()}
          </div>
        </div>
      </div>

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {credits.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-8 text-muted-foreground"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Calendar className="h-8 w-8 opacity-20" />
                    <p>No unlinked payments recorded.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              credits.map((credit) => (
                <TableRow key={credit.id}>
                  <TableCell>{credit.date}</TableCell>
                  <TableCell className="font-mono font-medium">
                    {credit.currency === 'USD' ? '$' : '¥'}{' '}
                    {credit.amount.toLocaleString()}
                  </TableCell>
                  <TableCell>{credit.payment_method}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground text-xs">
                    {credit.notes}
                    {credit.attachment_url && (
                      <a
                        href={credit.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 inline-flex items-center text-blue-600 hover:underline"
                      >
                        <Paperclip className="h-3 w-3 mr-1" /> Att.
                      </a>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {canManage && (
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleEditClick(credit)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(credit.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>

      {/* Hidden Edit Dialog */}
      <Dialog
        open={isEditOpen}
        onOpenChange={(open) => {
          if (!open) resetForm()
          setIsEditOpen(open)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Customer Credit</DialogTitle>
          </DialogHeader>
          <CreditForm isEdit={true} />
        </DialogContent>
      </Dialog>
    </Card>
  )
}
