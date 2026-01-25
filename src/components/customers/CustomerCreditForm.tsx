import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { CustomerCredit, Currency } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DialogFooter } from '@/components/ui/dialog'
import { Loader2, Paperclip, X } from 'lucide-react'
import { uploadAttachment } from '@/services/storageService'
import { useCustomerStore } from '@/stores/customerStore'
import { toast } from 'sonner'
import { useLanguage } from '@/contexts/LanguageContext'

const formSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  amount: z.coerce.number().min(0.01, 'Amount must be positive'),
  currency: z.enum(['USD', 'RMB'] as const),
  payment_method: z.string().min(1, 'Payment method is required'),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof formSchema>

interface CustomerCreditFormProps {
  customerId: string
  creditToEdit?: CustomerCredit
  onSuccess: () => void
  onCancel: () => void
}

export function CustomerCreditForm({
  customerId,
  creditToEdit,
  onSuccess,
  onCancel,
}: CustomerCreditFormProps) {
  const { addCredit, updateCredit } = useCustomerStore()
  const { t } = useLanguage()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Local state for attachment since it's a file input not fully managed by react-hook-form
  const [attachment, setAttachment] = useState<
    | {
        name: string
        url: string
        type: string
        file?: File
      }
    | undefined
  >(
    creditToEdit?.attachment_url
      ? {
          name: creditToEdit.attachment_name || 'Attachment',
          url: creditToEdit.attachment_url,
          type: creditToEdit.attachment_type || '',
        }
      : undefined,
  )

  const defaultValues: Partial<FormValues> = {
    date: creditToEdit?.date || new Date().toISOString().split('T')[0],
    amount: creditToEdit?.amount || undefined,
    currency: creditToEdit?.currency || 'USD',
    payment_method: creditToEdit?.payment_method || '',
    notes: creditToEdit?.notes || '',
  }

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: 'onChange', // Validate on change for immediate feedback
  })

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true)
    try {
      let attachmentData = {
        attachment_name: attachment?.name,
        attachment_url: attachment?.url,
        attachment_type: attachment?.type,
      }

      // Handle file upload if a new file is present
      if (attachment?.file) {
        try {
          const uploaded = await uploadAttachment(attachment.file)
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
        customer_id: customerId,
        ...values,
        ...attachmentData,
      }

      if (creditToEdit) {
        await updateCredit(creditToEdit.id, creditData)
        toast.success(t('common.save'))
      } else {
        await addCredit(creditData)
        toast.success(t('common.save'))
      }
      onSuccess()
    } catch (error) {
      console.error(error)
      // Error is handled in store but we can show generic error here if needed
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('common.date')}</FormLabel>
                <FormControl>
                  <Input type="date" disabled={isSubmitting} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('common.currency')}</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={isSubmitting}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="RMB">RMB (¥)</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('common.amount')}</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    disabled={isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="payment_method"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Method</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ex: Bank Transfer"
                    disabled={isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('common.note')}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Optional notes or reference number..."
                  disabled={isSubmitting}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-2">
          <FormLabel>Attachment (Proof)</FormLabel>
          {!attachment ? (
            <Input
              type="file"
              disabled={isSubmitting}
              className="cursor-pointer"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  setAttachment({
                    name: file.name,
                    url: '',
                    type: file.type,
                    file: file,
                  })
                }
              }}
            />
          ) : (
            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md border border-dashed">
              <Paperclip className="h-4 w-4" />
              <span className="flex-1 truncate text-sm">{attachment.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                onClick={() => setAttachment(undefined)}
                disabled={isSubmitting}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={
              isSubmitting ||
              (!form.formState.isDirty && !attachment?.file && !creditToEdit)
            }
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t('common.save')}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}
