/**
 * Demo Mode Utilities
 * Handles demo user session and mock data generation
 */

const DEMO_SESSION_KEY = 'sawant_palace_demo_session'
const DEMO_USER_ID = 'demo-user-12345'

export interface DemoSession {
  userId: string
  email: string
  name: string
  role: 'owner' | 'admin' | 'staff'
  createdAt: string
}

/**
 * Check if demo mode is active
 * Returns true only if:
 * 1. User has demo session in localStorage, OR
 * 2. Authenticated user's email is 'demo@sawantpalace.com'
 * 
 * @param userEmail - Optional user email to check. If not provided, checks localStorage only.
 */
export function isDemoMode(userEmail?: string): boolean {
  if (typeof window === 'undefined') return false
  
  // Check localStorage first (for demo session)
  if (localStorage.getItem(DEMO_SESSION_KEY) !== null) {
    return true
  }
  
  // Check email if provided
  if (userEmail === 'demo@sawantpalace.com') {
    return true
  }
  
  return false
}

/**
 * Create a demo session
 */
export function createDemoSession(): DemoSession {
  const session: DemoSession = {
    userId: DEMO_USER_ID,
    email: 'demo@sawantpalace.com',
    name: 'Demo User',
    role: 'owner',
    createdAt: new Date().toISOString(),
  }
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))
  }
  
  return session
}

/**
 * Get current demo session
 */
export function getDemoSession(): DemoSession | null {
  if (typeof window === 'undefined') return null
  
  const stored = localStorage.getItem(DEMO_SESSION_KEY)
  if (!stored) return null
  
  try {
    return JSON.parse(stored) as DemoSession
  } catch {
    return null
  }
}

/**
 * Clear demo session
 */
export function clearDemoSession(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(DEMO_SESSION_KEY)
  }
}

/**
 * Generate mock data for demo mode
 * This ensures fresh data on each page load for demo purposes
 */
export function generateMockData() {
  const now = new Date()
  const randomId = () => Math.random().toString(36).substring(2, 15)
  
  // Define room types first
  const roomTypes = [
    {
      id: 'demo-room-type-1',
      name: 'Family Suite',
      description: 'Spacious suite perfect for families',
      base_price: 5000,
      max_occupancy: 4,
      is_active: true,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: 'demo-room-type-2',
      name: 'Junior Suite',
      description: 'Comfortable suite with modern amenities',
      base_price: 3500,
      max_occupancy: 2,
      is_active: true,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: 'demo-room-type-3',
      name: 'Super Deluxe',
      description: 'Premium room with luxury features',
      base_price: 2500,
      max_occupancy: 2,
      is_active: true,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
  ]
  
  return {
    guests: Array.from({ length: 5 }, (_, i) => ({
      id: `demo-guest-${randomId()}`,
      first_name: ['John', 'Sarah', 'Michael', 'Priya', 'Raj'][i],
      last_name: ['Smith', 'Johnson', 'Williams', 'Patel', 'Kumar'][i],
      email: `guest${i + 1}@example.com`,
      phone: `+91 98765${43210 + i}`,
      total_stays: Math.floor(Math.random() * 10) + 1,
      total_spent: Math.floor(Math.random() * 50000) + 10000,
      outstanding_balance: Math.floor(Math.random() * 5000),
      image_url: undefined,
      best_time_to_contact: ['Morning', 'Afternoon', 'Evening'][Math.floor(Math.random() * 3)],
      created_at: new Date(now.getTime() - Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: now.toISOString(),
    })),
    
    bookings: Array.from({ length: 8 }, (_, i) => {
      const checkin = new Date(now.getTime() + (i - 4) * 24 * 60 * 60 * 1000)
      const checkout = new Date(checkin.getTime() + (Math.floor(Math.random() * 3) + 1) * 24 * 60 * 60 * 1000)
      const statuses: Array<'pending' | 'confirmed' | 'checked_in' | 'checked_out'> = 
        ['pending', 'confirmed', 'checked_in', 'checked_out']
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      const roomTypeIndex = Math.floor(Math.random() * 3)
      const roomType = roomTypes[roomTypeIndex]
      
      const adults = Math.floor(Math.random() * 3) + 1
      const children = Math.floor(Math.random() * 2)
      return {
        id: `demo-booking-${randomId()}`,
        guest_id: `demo-guest-${randomId()}`,
        room_type_id: roomType.id,
        checkin: checkin.toISOString().split('T')[0],
        checkout: checkout.toISOString().split('T')[0],
        number_of_rooms: Math.floor(Math.random() * 2) + 1,
        adults: adults,
        children: children,
        status,
        base_rate: roomType.base_price,
        extra_services: Math.floor(Math.random() * 2000),
        taxes: Math.floor(Math.random() * 1000),
        discount: 0,
        amount_total: Math.floor(Math.random() * 15000) + 5000,
        amount_paid: Math.floor(Math.random() * 10000) + 2000,
        amount_due: 0,
        heard_about: ['Google', 'Friend', 'Website', 'Advertisement'][Math.floor(Math.random() * 4)],
        created_at: new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        updated_at: now.toISOString(),
        room_type: roomType, // Add room_type relation
      }
    }),
    
    rooms: Array.from({ length: 12 }, (_, i) => {
      const roomTypeIndex = Math.floor(Math.random() * 3)
      const roomType = roomTypes[roomTypeIndex]
      return {
        id: `demo-room-${randomId()}`,
        room_number: `10${i + 1}`,
        room_type_id: roomType.id,
        floor: Math.floor((i + 1) / 4).toString(),
        status: ['available', 'occupied', 'maintenance'][Math.floor(Math.random() * 3)] as 'available' | 'occupied' | 'maintenance',
        image_url: undefined,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
        room_type: roomType, // Add room_type relation for easier access
      }
    }),
    
    payments: Array.from({ length: 10 }, (_, i) => ({
      id: `demo-payment-${randomId()}`,
      booking_id: `demo-booking-${randomId()}`,
      guest_id: `demo-guest-${randomId()}`,
      amount: Math.floor(Math.random() * 10000) + 1000,
      payment_method: ['cash', 'upi', 'card'][Math.floor(Math.random() * 3)] as 'cash' | 'upi' | 'card',
      payment_date: new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      reference_number: `REF${Math.floor(Math.random() * 100000)}`,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    })),
    
    roomTypes,
  }
}

