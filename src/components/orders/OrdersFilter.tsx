import { DateRange } from 'react-day-picker'
import { format } from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Calendar as CalendarIcon, X } from 'lucide-react'
import { Customer } from '@/types'
import { cn } from '@/lib/utils'

export type DateFilterType = 'all' | 'range' | 'month'

interface OrdersFilterProps {
  customers: Customer[]
  selectedCustomerId: string
  onSelectCustomer: (id: string) => void
  dateFilterType: DateFilterType
  onSelectDateFilterType: (type: DateFilterType) => void
  dateRange: DateRange | undefined
  onSelectDateRange: (range: DateRange | undefined) => void
  selectedMonth: Date | undefined
  onSelectMonth: (date: Date | undefined) => void
  statusFilter: string
  onSelectStatus: (status: string) => void
  onClearFilters: () => void
}

export function OrdersFilter({
  customers,
  selectedCustomerId,
  onSelectCustomer,
  dateFilterType,
  onSelectDateFilterType,
  dateRange,
  onSelectDateRange,
  selectedMonth,
  onSelectMonth,
  statusFilter,
  onSelectStatus,
  onClearFilters,
}: OrdersFilterProps) {
  const { t, locale } = useLanguage()

  const hasActiveFilters =
    selectedCustomerId !== 'all' ||
    statusFilter !== 'all' ||
    dateFilterType !== 'all'

  return (
    <div className="bg-card border rounded-lg p-4 flex flex-col gap-4 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Customer Filter */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">
            {t('filters.customer')}
          </label>
          <Select value={selectedCustomerId} onValueChange={onSelectCustomer}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t('filters.all_customers')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('filters.all_customers')}</SelectItem>
              {customers.map((customer) => (
                <SelectItem key={customer.id} value={customer.id}>
                  {customer.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Status Filter */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">
            {t('common.status')}
          </label>
          <Select value={statusFilter} onValueChange={onSelectStatus}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t('filters.all_statuses')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('filters.all_statuses')}</SelectItem>
              <SelectItem value="Awaiting Payment">
                {t('status.awaiting_payment')}
              </SelectItem>
              <SelectItem value="In Production">
                {t('status.in_production')}
              </SelectItem>
              <SelectItem value="Shipped">{t('status.shipped')}</SelectItem>
              <SelectItem value="Finished">{t('status.finished')}</SelectItem>
              <SelectItem value="Cancelled">{t('status.cancelled')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Date Filter Type */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">
            {t('filters.date_type')}
          </label>
          <Select
            value={dateFilterType}
            onValueChange={(v) => onSelectDateFilterType(v as DateFilterType)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('filters.all_time')}</SelectItem>
              <SelectItem value="month">
                {t('filters.specific_month')}
              </SelectItem>
              <SelectItem value="range">{t('filters.date_range')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Date Picker (Conditional) */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">
            {t('common.date')}
          </label>
          {dateFilterType === 'range' ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={'outline'}
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !dateRange && 'text-muted-foreground',
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, 'LLL dd, y')} -{' '}
                        {format(dateRange.to, 'LLL dd, y')}
                      </>
                    ) : (
                      format(dateRange.from, 'LLL dd, y')
                    )
                  ) : (
                    <span>{t('filters.pick_date')}</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={onSelectDateRange}
                  numberOfMonths={2}
                  locale={locale}
                />
              </PopoverContent>
            </Popover>
          ) : dateFilterType === 'month' ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={'outline'}
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !selectedMonth && 'text-muted-foreground',
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedMonth
                    ? format(selectedMonth, 'MMMM yyyy', { locale })
                    : t('filters.select_month')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <div className="p-4 bg-popover rounded-md shadow-md border">
                  {/* Simplified Month Picker using basic inputs or custom UI if needed. 
                      Since shadcn Calendar doesn't support month picking natively easily, 
                      we use a standard input type="month" fallback or custom impl. 
                      For now, using a standard input for simplicity within the popover context is tricky 
                      due to browser styling. Let's use a simple list or just DayPicker with different config?
                      Actually, standard input type="month" is best but outside popover.
                      Let's assume we use standard input for 'month' type directly.
                  */}
                  <input
                    type="month"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    onChange={(e) => {
                      if (e.target.value) {
                        onSelectMonth(new Date(e.target.value + '-01'))
                      }
                    }}
                    value={
                      selectedMonth ? format(selectedMonth, 'yyyy-MM') : ''
                    }
                  />
                </div>
              </PopoverContent>
            </Popover>
          ) : (
            <div className="h-10 w-full bg-muted/20 rounded-md border border-transparent flex items-center px-3 text-sm text-muted-foreground italic">
              {t('filters.all_time')}
            </div>
          )}
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="mr-2 h-4 w-4" />
            {t('common.clear_filters')}
          </Button>
        </div>
      )}
    </div>
  )
}
