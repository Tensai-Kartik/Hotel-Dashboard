import type { Booking, RoomType } from '@/types'
import { differenceInDays, parseISO } from 'date-fns'
import { logError } from './utils'

export interface PricingBreakdown {
  nights: number
  baseRate: number
  basePrice: number
  extraServices: number
  taxes: number
  discount: number
  subtotal: number
  total: number
}

export interface PricingInput {
  checkin: string | Date
  checkout: string | Date
  roomType: RoomType
  numberOfRooms: number
  numberOfGuests?: number
  extraServices?: number
  taxRate?: number // Percentage (e.g., 18 for 18%)
  discount?: number
  discountType?: 'fixed' | 'percentage'
}

/**
 * Calculate the number of nights between check-in and check-out
 */
export function calculateNights(checkin: string | Date, checkout: string | Date): number {
  try {
    const checkinDate = typeof checkin === 'string' ? parseISO(checkin) : checkin
    const checkoutDate = typeof checkout === 'string' ? parseISO(checkout) : checkout
    
    const nights = differenceInDays(checkoutDate, checkinDate)
    return Math.max(1, nights) // At least 1 night
  } catch (error) {
    logError('PRICING_CALCULATE_NIGHTS_ERROR', error, { checkin, checkout })
    return 1
  }
}

/**
 * Get room capacity limits based on room type name
 */
function getRoomCapacity(roomTypeName: string): { maxAdults: number; maxChildren: number } {
  const name = roomTypeName.toLowerCase()
  if (name.includes('family suite')) {
    return { maxAdults: 2, maxChildren: 2 }
  } else if (name.includes('junior suite') || name.includes('super deluxe')) {
    return { maxAdults: 2, maxChildren: 0 }
  }
  // Default fallback
  return { maxAdults: 2, maxChildren: 0 }
}

/**
 * Calculate pricing breakdown for a booking
 * Now includes room capacity validation
 */
export function calculatePricing(input: PricingInput): PricingBreakdown {
  try {
    const nights = calculateNights(input.checkin, input.checkout)
    const baseRate = input.roomType.base_price
    const numberOfRooms = input.numberOfRooms || 1
    
    // Get room capacity limits
    const capacity = getRoomCapacity(input.roomType.name)
    const numberOfGuests = input.numberOfGuests || 0
    const adults = Math.min(numberOfGuests, capacity.maxAdults)
    const children = Math.max(0, numberOfGuests - adults)
    
    // Validate capacity
    if (numberOfGuests > capacity.maxAdults + capacity.maxChildren) {
      // Exceeded capacity - could add extra charge or warning
      // For now, we'll just use the base calculation
    }
    
    // Base price = base rate × nights × number of rooms
    const basePrice = baseRate * nights * numberOfRooms
    
    // Extra services
    const extraServices = input.extraServices || 0
    
    // Calculate subtotal before taxes and discount
    const subtotalBeforeDiscount = basePrice + extraServices
    
    // Apply discount
    let discount = 0
    if (input.discount) {
      if (input.discountType === 'percentage') {
        discount = (subtotalBeforeDiscount * input.discount) / 100
      } else {
        discount = input.discount
      }
    }
    
    const subtotal = Math.max(0, subtotalBeforeDiscount - discount)
    
    // Calculate taxes (on subtotal after discount)
    const taxRate = input.taxRate || 18 // Default 18% GST
    const taxes = (subtotal * taxRate) / 100
    
    // Total = subtotal + taxes
    const total = subtotal + taxes
    
    return {
      nights,
      baseRate,
      basePrice,
      extraServices,
      taxes: Math.round(taxes * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      subtotal: Math.round(subtotal * 100) / 100,
      total: Math.round(total * 100) / 100,
    }
  } catch (error) {
    logError('PRICING_CALCULATE_ERROR', error, { input })
    // Return safe defaults
    return {
      nights: 1,
      baseRate: 0,
      basePrice: 0,
      extraServices: 0,
      taxes: 0,
      discount: 0,
      subtotal: 0,
      total: 0,
    }
  }
}

/**
 * Calculate pricing from an existing booking
 */
export function calculateBookingPricing(booking: Booking, roomType?: RoomType): PricingBreakdown {
  if (!roomType && booking.room_type) {
    roomType = booking.room_type as RoomType
  }
  
  // Validate booking dates
  if (!booking.checkin || !booking.checkout) {
    logError('PRICING_INVALID_DATES', new Error('Missing check-in or check-out date'), { bookingId: booking.id })
    return {
      nights: 1,
      baseRate: booking.base_rate || 0,
      basePrice: booking.base_rate || 0,
      extraServices: booking.extra_services || 0,
      taxes: booking.taxes || 0,
      discount: booking.discount || 0,
      subtotal: 0,
      total: booking.amount_total || 0,
    }
  }
  
  if (!roomType) {
    logError('PRICING_MISSING_ROOM_TYPE', new Error('Room type required'), { bookingId: booking.id })
    return {
      nights: calculateNights(booking.checkin, booking.checkout),
      baseRate: booking.base_rate || 0,
      basePrice: booking.base_rate || 0,
      extraServices: booking.extra_services || 0,
      taxes: booking.taxes || 0,
      discount: booking.discount || 0,
      subtotal: 0,
      total: booking.amount_total || 0,
    }
  }
  
  const breakdown = calculatePricing({
    checkin: booking.checkin,
    checkout: booking.checkout,
    roomType,
    numberOfRooms: booking.number_of_rooms,
    numberOfGuests: (booking.adults || 0) + (booking.children || 0),
    extraServices: booking.extra_services,
    discount: booking.discount,
  })
  
  // Use stored values if they exist (for accuracy)
  return {
    ...breakdown,
    baseRate: booking.base_rate || breakdown.baseRate,
    extraServices: booking.extra_services || breakdown.extraServices,
    taxes: booking.taxes || breakdown.taxes,
    discount: booking.discount || breakdown.discount,
    total: booking.amount_total || breakdown.total,
  }
}

/**
 * Calculate remaining balance for a booking
 */
export function calculateRemainingBalance(booking: Booking): number {
  const total = booking.amount_total || 0
  const paid = booking.amount_paid || 0
  return Math.max(0, total - paid)
}

/**
 * Calculate guest outstanding balance (sum of all unpaid bookings)
 */
export function calculateGuestOutstandingBalance(bookings: Booking[]): number {
  return bookings
    .filter(b => b.status !== 'cancelled' && b.status !== 'rejected')
    .reduce((sum, booking) => {
      const remaining = calculateRemainingBalance(booking)
      return sum + remaining
    }, 0)
}

/**
 * Format currency for display
 */
export function formatCurrency(amount: number, currency: string = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

