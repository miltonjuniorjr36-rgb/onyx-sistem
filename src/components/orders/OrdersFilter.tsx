import { useState } from 'react'
import {
  Check,
  ChevronsUpDown,
  CalendarIcon,
  X,
  Filter,
  CalendarDays,
} from 'lucide-react'
import { format } from 'date-fns'
import { DateRange } from 'react-day-picker'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Customer } from '@/types'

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
  const [openCustomer, setOpenCustomer] = useState(false)

  // Generate years for Month Picker (e.g. 2020 to Next Year)
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 6 }, (_, i) => currentYear - 4 + i)
  const months = Array.from({ length: 12 }, (_, i) => i)

  const selectedMonthYear = selectedMonth?.getFullYear().toString()
  const selectedMonthIndex = selectedMonth?.getMonth().toString()

  const handleMonthChange = (monthIndex: string) => {
    const year = selectedMonth ? selectedMonth.getFullYear() : currentYear
    const newDate = new Date(year, parseInt(monthIndex), 1)
    onSelectMonth(newDate)
  }

  const handleYearChange = (yearStr: string) => {
    const month = selectedMonth ? selectedMonth.getMonth() : 0
    const newDate = new Date(parseInt(yearStr), month, 1)
    onSelectMonth(newDate)
  }

  const hasActiveFilters =
    selectedCustomerId !== 'all' ||
    dateFilterType !== 'all' ||
    statusFilter !== 'all'

  return (
    <div className="bg-card border rounded-lg p-4 shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:gap-4 md:flex-wrap">
      {/* Customer Filter */}
      <Popover open={openCustomer} onOpenChange={setOpenCustomer}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={openCustomer}
            className="w-full md:w-[200px] justify-between"
          >
            {selectedCustomerId === 'all'
              ? t('filters.customer')
              : customers.find((c) => c.id === selectedCustomerId)?.name ||
                t('filters.customer')}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-0">
          <Command>
            <CommandInput placeholder={t('common.search')} />
            <CommandList>
              <CommandEmpty>{t('customers.no_customers')}</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="all"
                  onSelect={() => {
                    onSelectCustomer('all')
                    setOpenCustomer(false)
                  }}
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      selectedCustomerId === 'all'
                        ? 'opacity-100'
                        : 'opacity-0',
                    )}
                  />
                  {t('filters.all_customers')}
                </CommandItem>
                {customers.map((customer) => (
                  <CommandItem
                    key={customer.id}
                    value={customer.name}
                    onSelect={() => {
                      onSelectCustomer(customer.id)
                      setOpenCustomer(false)
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        selectedCustomerId === customer.id
                          ? 'opacity-100'
                          : 'opacity-0',
                      )}
                    />
                    {customer.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Status Filter */}
      <Select value={statusFilter} onValueChange={onSelectStatus}>
        <SelectTrigger className="w-full md:w-[180px]">
          <SelectValue placeholder={t('filters.all_statuses')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('filters.all_statuses')}</SelectItem>
          <SelectItem value="Finished">{t('status.finished')}</SelectItem>
          <SelectItem value="Paid Partial">{t('status.partial')}</SelectItem>
          <SelectItem value="Awaiting Payment">
            {t('status.awaiting_payment')}
          </SelectItem>
          <SelectItem value="In Production">
            {t('status.in_production')}
          </SelectItem>
          <SelectItem value="Cancelled">{t('status.cancelled')}</SelectItem>
        </SelectContent>
      </Select>

      {/* Date Filter Type */}
      <Select
        value={dateFilterType}
        onValueChange={(val) => onSelectDateFilterType(val as DateFilterType)}
      >
        <SelectTrigger className="w-full md:w-[160px]">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            <SelectValue />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('filters.all_time')}</SelectItem>
          <SelectItem value="range">{t('filters.date_range')}</SelectItem>
          <SelectItem value="month">{t('filters.specific_month')}</SelectItem>
        </SelectContent>
      </Select>

      {/* Conditional Date Picker */}
      {dateFilterType === 'range' && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              id="date"
              variant={'outline'}
              className={cn(
                'w-full md:w-[260px] justify-start text-left font-normal',
                !dateRange && 'text-muted-foreground',
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateRange?.from ? (
                dateRange.to ? (
                  <>
                    {format(dateRange.from, 'LLL dd, y', { locale })} -{' '}
                    {format(dateRange.to, 'LLL dd, y', { locale })}
                  </>
                ) : (
                  format(dateRange.from, 'LLL dd, y', { locale })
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
      )}

      {dateFilterType === 'month' && (
        <div className="flex gap-2">
          <Select
            value={selectedMonthIndex}
            onValueChange={handleMonthChange}
            defaultValue={new Date().getMonth().toString()}
          >
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder={t('filters.select_month')} />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m} value={m.toString()}>
                  {format(new Date(2000, m, 1), 'MMMM', { locale })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={selectedMonthYear}
            onValueChange={handleYearChange}
            defaultValue={currentYear.toString()}
          >
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder={t('filters.select_year')} />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={y.toString()}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          onClick={onClearFilters}
          className="ml-auto text-muted-foreground hover:text-foreground"
        >
          <X className="mr-2 h-4 w-4" />
          {t('common.clear_filters')}
        </Button>
      )}
    </div>
  )
}
