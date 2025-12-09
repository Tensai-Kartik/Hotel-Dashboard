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
  checkin: string
  checkout: string
  number_of_rooms: number
  adults: number
  children: number
  status: BookingStatus
  base_rate: number
  extra_services: number
  taxes: number
  discount: number
  amount_total: number
  amount_paid: number
  amount_due: number
  source?: string
  extra_request?: string
  special_requests?: string
  cancellation_reason?: string
  heard_about?: string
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
  email?: string
  phone: string
  address?: string
  image_url?: string
  total_stays: number
  total_spent: number
  outstanding_balance: number
  last_checkin?: string
  notes?: string
  best_time_to_contact?: string
  created_at: string
  updated_at: string
}

export interface Room {
  id: string
  room_number: string
  room_type_id: string
  floor?: string
  status: 'available' | 'occupied' | 'maintenance' | 'dirty'
  image_url?: string
  notes?: string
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
  image_url?: string
  amenities?: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Staff {
  id: string
  full_name: string
  email?: string
  phone?: string
  role: string
  department?: string
  image_url?: string
  hire_date?: string
  salary?: number
  is_active: boolean
  notes?: string
  created_at: string
  updated_at: string
}

export interface StaffAttendance {
  id: string
  staff_id: string
  date: string
  status: 'present' | 'absent' | 'leave' | 'half_day'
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
  completed_at?: string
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
  room_type_id?: string
  booking_id?: string
  source: 'website' | 'google' | 'manual' | 'other'
  status: 'visible' | 'hidden' | 'archived'
  is_featured: boolean
  reply_text?: string
  reply_date?: string
  sheets_row_id?: string
  created_at: string
  updated_at: string
  room_type?: RoomType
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
  valid_from?: string
  valid_to?: string
  created_at: string
  updated_at: string
  room_type?: RoomType
}

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank_transfer' | 'other'

export interface Payment {
  id: string
  booking_id: string
  guest_id: string
  amount: number
  payment_method: PaymentMethod
  payment_date: string
  reference_number?: string
  notes?: string
  created_by?: string
  created_at: string
  updated_at: string
  booking?: Booking
  guest?: Guest
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: 'booking' | 'service_request' | 'review' | 'payment' | 'system'
  related_id?: string
  is_read: boolean
  read_at?: string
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

// Analytics types
export interface BookingAnalytics {
  month: string
  bookings: number
  revenue: number
}

export interface OccupancyAnalytics {
  date: string
  occupied: number
  available: number
  occupancy_rate: number
}

export interface PaymentMethodBreakdown {
  method: PaymentMethod
  count: number
  total: number
}

export interface RoomTypePopularity {
  room_type_id: string
  room_type_name: string
  bookings: number
  revenue: number
}



