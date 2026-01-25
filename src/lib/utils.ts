import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Currency, Payment } from '@/types'

/**
 * Merges multiple class names into a single string
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Calculates the difference between two objects (shallow comparison of keys)
 */
export function calculateDiff(
  oldObj: any,
  newObj: any,
): { field: string; oldValue: any; newValue: any }[] {
  const changes: { field: string; oldValue: any; newValue: any }[] = []

  if (!oldObj && !newObj) return changes
  if (!oldObj) {
    // Everything is new
    Object.keys(newObj).forEach((key) => {
      changes.push({ field: key, oldValue: undefined, newValue: newObj[key] })
    })
    return changes
  }
  if (!newObj) {
    // Everything is deleted
    Object.keys(oldObj).forEach((key) => {
      changes.push({ field: key, oldValue: oldObj[key], newValue: undefined })
    })
    return changes
  }

  const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)])

  allKeys.forEach((key) => {
    // Skip internal or complex nested fields usually handled separately
    if (
      key === 'id' ||
      key === 'created_at' ||
      key === 'updated_at' ||
      Array.isArray(oldObj[key])
    )
      return

    // Check for deep equality for objects if needed, but simple value check for now
    const val1 = oldObj[key]
    const val2 = newObj[key]

    if (val1 !== val2) {
      // Handle cases where undefined and null or empty string might be considered same?
      // For strict audit, we log all changes.
      if (
        (val1 === undefined || val1 === null || val1 === '') &&
        (val2 === undefined || val2 === null || val2 === '')
      ) {
        return
      }

      changes.push({
        field: key,
        oldValue: val1,
        newValue: val2,
      })
    }
  })

  return changes
}

export function generateLogId() {
  return Math.random().toString(36).substring(2, 9)
}

/**
 * Converts an amount from one currency to another
 */
export function convertAmount(
  amount: number,
  fromCurrency: Currency,
  toCurrency: Currency,
  exchangeRate: number = 7.2,
): number {
  if (fromCurrency === toCurrency) return amount
  if (toCurrency === 'USD' && fromCurrency === 'RMB')
    return amount / (exchangeRate || 7.2)
  if (toCurrency === 'RMB' && fromCurrency === 'USD')
    return amount * (exchangeRate || 7.2)
  return amount
}

/**
 * Calculates the payment status of an order based on total value and payments
 */
export function calculatePaymentStatus(
  totalValue: number,
  payments: Payment[] | null | undefined,
  currency: Currency,
): 'Paid Total' | 'Paid Partial' | 'Awaiting Payment' {
  if (totalValue <= 0) return 'Paid Total'

  const validPayments = payments || []
  const totalReceived = validPayments.reduce((acc, p) => {
    return acc + convertAmount(p.amount, p.currency, currency, p.exchange_rate)
  }, 0)

  const tolerance = 0.01

  if (totalReceived >= totalValue - tolerance) {
    return 'Paid Total'
  }
  if (totalReceived > tolerance) {
    return 'Paid Partial'
  }
  return 'Awaiting Payment'
}
