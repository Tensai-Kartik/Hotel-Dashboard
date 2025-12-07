// Database entity types
export type BookingStatus = 
  | 'pending' 
  | 'confirmed' 
  | 'rejected' 
  | 'checked_in' 
  | 'checked_out' 
  | 'cancelled'

export type ServiceRequestStatus = 'open' | 'in_progress' | 'completed' | 'cancelled'
export type ServiceRequestPriority = 'low' | 'medium' | 'high' | 'urgent'
export type UserRole = 'owner' | 'admin' | 'staff'

export interface Booking {
  id: string
  guest_id: string
  room_id?: string
  room_type_id: string
  checkin_date: string
  checkout_date: string
  number_of_rooms: number
  status: BookingStatus
  amount_total: number
  amount_paid: number
  source?: string
  extra_request?: string
  sheets_row_id?: string
  sheets_booking_id?: string
  created_at: string
  updated_at: string
  guest?: Guest
  room?: Room
  room_type?: RoomType
}

export interface Guest {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  address?: string
  total_stays: number
  total_spent: number
  last_checkin_date?: string
  avatar_url?: string
  created_at: string
  updated_at: string
}

export interface Room {
  id: string
  room_number: string
  room_type_id: string
  floor?: string
  status: 'available' | 'occupied' | 'maintenance' | 'dirty'
  created_at: string
  updated_at: string
  room_type?: RoomType
}

export interface RoomType {
  id: string
  name: string
  description?: string
  base_price: number
  max_occupancy: number
  created_at: string
  updated_at: string
}

export interface Staff {
  id: string
  full_name: string
  email: string
  phone?: string
  role: string
  avatar_url?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface StaffAttendance {
  id: string
  staff_id: string
  date: string
  status: 'present' | 'absent' | 'leave'
  check_in_time?: string
  check_out_time?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface ServiceRequest {
  id: string
  booking_id?: string
  room_id?: string
  staff_id?: string
  title: string
  description?: string
  priority: ServiceRequestPriority
  status: ServiceRequestStatus
  due_date?: string
  created_at: string
  updated_at: string
  booking?: Booking
  room?: Room
  staff?: Staff
}

export interface Review {
  id: string
  guest_name: string
  guest_email?: string
  rating: number
  body: string
  room_type?: string
  source: 'website' | 'google' | 'manual' | 'other'
  status: 'visible' | 'hidden' | 'archived'
  is_featured: boolean
  reply_text?: string
  sheets_row_id?: string
  created_at: string
  updated_at: string
}

export interface Rate {
  id: string
  name: string
  rate_type: 'room' | 'service' | 'package' | 'other'
  room_type_id?: string
  price: number
  currency: string
  is_active: boolean
  description?: string
  created_at: string
  updated_at: string
  room_type?: RoomType
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: 'booking' | 'service_request' | 'review' | 'system'
  related_id?: string
  is_read: boolean
  created_at: string
  updated_at: string
}

export interface Profile {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  role: UserRole
  created_at: string
  updated_at: string
}

export interface AllowedUser {
  id: string
  email: string
  role: UserRole
  created_at: string
  updated_at: string
}

export interface AppSettings {
  id: string
  key: string
  value: Record<string, unknown>
  created_at: string
  updated_at: string
}

// Google Sheets types
export interface SheetsBookingRow {
  Date: string
  'Last name': string
  'Phone Number': string
  Time: string
  Checkout: string
  Email: string
  'First Name': string
  'Room Type': string
  Rooms: string
  Address: string
  'Any extra request': string
  Checkin: string
  'How did you hear about us?': string
  Status?: string
}

export interface SheetsReviewRow {
  Date?: string
  Name: string
  Email?: string
  Rating: string
  Review: string
  'Room Type'?: string
  Source?: string
}

// Chart data types
export interface RevenueData {
  date: string
  revenue: number
  bookings: number
}

export interface OccupancyData {
  date: string
  occupied: number
  available: number
  occupancy_rate: number
}



