import { createClient } from "@/lib/supabase/server"
import { DashboardStats } from "@/components/dashboard/dashboard-stats"
import { BookingRequests } from "@/components/dashboard/booking-requests"
import { RoomStatus } from "@/components/dashboard/room-status"
import { ReservationStats } from "@/components/dashboard/reservation-stats"
import { CreateBookingButton } from "@/components/dashboard/create-booking-button"
import { logError } from "@/lib/utils"
import { format } from "date-fns"

export default async function DashboardPage() {
  try {
    const supabase = await createClient()
    
    // Fetch today's date boundaries
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Fetch stats
    const [roomsResult, checkInsResult, checkOutsResult, bookingsResult] = await Promise.all([
      supabase.from('rooms').select('id, status'),
      supabase
        .from('bookings')
        .select('id')
        .eq('checkin_date', format(today, 'yyyy-MM-dd'))
        .in('status', ['confirmed', 'checked_in']),
      supabase
        .from('bookings')
        .select('id')
        .eq('checkout_date', format(today, 'yyyy-MM-dd'))
        .in('status', ['checked_in']),
      supabase
        .from('bookings')
        .select('id')
        .eq('status', 'pending'),
    ])

    const totalRooms = roomsResult.data?.length || 0
    const availableRooms = roomsResult.data?.filter(r => r.status === 'available').length || 0
    const todaysCheckIns = checkInsResult.data?.length || 0
    const todaysCheckOuts = checkOutsResult.data?.length || 0
    const pendingBookings = bookingsResult.data?.length || 0

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back! Here's an overview of your hotel operations.
            </p>
          </div>
          <CreateBookingButton />
        </div>

        <DashboardStats
          availableRooms={availableRooms}
          totalRooms={totalRooms}
          todaysCheckIns={todaysCheckIns}
          todaysCheckOuts={todaysCheckOuts}
          pendingBookings={pendingBookings}
        />

        <div className="grid gap-6 md:grid-cols-2">
          <BookingRequests />
          <RoomStatus />
        </div>

        <ReservationStats />
      </div>
    )
  } catch (error) {
    logError('DASHBOARD_PAGE_ERROR', error, { function: 'DashboardPage' })
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-destructive">Error loading dashboard</h2>
          <p className="text-muted-foreground">Please refresh the page or contact support.</p>
        </div>
      </div>
    )
  }
}



