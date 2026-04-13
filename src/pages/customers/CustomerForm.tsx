import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useNavigate, useParams } from 'react-router-dom'
import { useCustomerStore } from '@/stores/customerStore'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'

export default function CustomerForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { addCustomer, updateCustomer, customers } = useCustomerStore()
  const { t } = useLanguage()

  const isEdit = !!id
  const existingCustomer = customers.find((c) => c.id === id)

  const formSchema = z.object({
    name: z.string().min(1, t('validation.required')),
    contact_name: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    company_name: z.string().optional(),
    consignee: z.string().optional(),
    notify_party: z.string().optional(),
    notes: z.string().optional(),
  })

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      contact_name: '',
      phone: '',
      email: '',
      company_name: '',
      consignee: '',
      notify_party: '',
      notes: '',
    },
  })

  useEffect(() => {
    if (isEdit && existingCustomer) {
      form.reset({
        name: existingCustomer.name,
        contact_name: existingCustomer.contact_name || '',
        phone: existingCustomer.phone || '',
        email: existingCustomer.email || '',
        company_name: existingCustomer.company_name || '',
        consignee: existingCustomer.consignee || '',
        notify_party: existingCustomer.notify_party || '',
        notes: existingCustomer.notes || '',
      })
    }
  }, [isEdit, existingCustomer, form])

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    if (isEdit && id) {
      updateCustomer(id, data)
      toast.success(t('common.save'))
    } else {
      addCustomer(data)
      toast.success(t('common.save'))
    }
    navigate('/customers')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {isEdit
              ? t('customers.edit_customer')
              : t('customers.new_customer')}
          </h1>
          <p className="text-muted-foreground">{t('customers.subtitle')}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('customers.new_customer')}</CardTitle>
              <CardDescription>{t('order_form.general_data')}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('customers.name')}</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: TechGiant" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="contact_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('customers.contact_name')}</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="company_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('customers.company')}</FormLabel>
                      <FormControl>
                        <Input placeholder="TechGiant Inc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('customers.email')}</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="john@example.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('customers.phone')}</FormLabel>
                      <FormControl>
                        <Input placeholder="+1 234 567 890" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="consignee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Consignee</FormLabel>
                      <FormControl>
                        <Input placeholder="Consignee name / address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notify_party"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notify Party</FormLabel>
                      <FormControl>
                        <Input placeholder="Notify party name / address" {...field} />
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
                    <FormLabel>{t('customers.notes')}</FormLabel>
                    <FormControl>
                      <Textarea placeholder="..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" className="min-w-[150px]">
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
