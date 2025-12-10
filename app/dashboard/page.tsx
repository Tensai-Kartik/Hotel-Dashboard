import { Suspense } from "react"
import { createClient } from "@/lib/supabase/server"
import { DashboardStats } from "@/components/dashboard/dashboard-stats"
import { BookingRequests } from "@/components/dashboard/booking-requests"
import { RoomStatus } from "@/components/dashboard/room-status"
import { ReservationStats } from "@/components/dashboard/reservation-stats"
import { CreateBookingButton } from "@/components/dashboard/create-booking-button"
import { logError } from "@/lib/utils"
import { format } from "date-fns"
import { Skeleton } from "@/components/ui/skeleton"

export default async function DashboardPage() {
  try {
    const supabase = await createClient()
    
    // Check if user has session (demo mode is handled client-side)
    const { data: { session } } = await supabase.auth.getSession()
    
    // Try to fetch data regardless of session (for demo mode support)
    let totalRooms = 0
    let availableRooms = 0
    let todaysCheckIns = 0
    let todaysCheckOuts = 0
    let pendingBookings = 0

    try {
      // Fetch today's date boundaries
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      // Fetch stats (will work if session exists, or fail gracefully)
      const [roomsResult, checkInsResult, checkOutsResult, bookingsResult] = await Promise.all([
        supabase.from('rooms').select('id, status'),
        supabase
          .from('bookings')
          .select('id')
          .eq('checkin', format(today, 'yyyy-MM-dd'))
          .in('status', ['confirmed', 'checked_in']),
        supabase
          .from('bookings')
          .select('id')
          .eq('checkout', format(today, 'yyyy-MM-dd'))
          .in('status', ['checked_in']),
        supabase
          .from('bookings')
          .select('id')
          .eq('status', 'pending'),
      ])

      totalRooms = roomsResult.data?.length || 0
      availableRooms = roomsResult.data?.filter(r => r.status === 'available').length || 0
      todaysCheckIns = checkInsResult.data?.length || 0
      todaysCheckOuts = checkOutsResult.data?.length || 0
      pendingBookings = bookingsResult.data?.length || 0
    } catch (error) {
      // If fetching fails (e.g., no session), use defaults - client components will handle demo mode
      // Silent fail - DashboardStats component will load data client-side if needed
    }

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
          <Suspense fallback={<DashboardWidgetSkeleton />}>
            <BookingRequests />
          </Suspense>
          <Suspense fallback={<DashboardWidgetSkeleton />}>
            <RoomStatus />
          </Suspense>
        </div>

        <Suspense fallback={<DashboardWidgetSkeleton />}>
          <ReservationStats />
        </Suspense>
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

function DashboardWidgetSkeleton() {
  return (
    <div className="rounded-lg border bg-card p-6">
      <Skeleton className="h-6 w-48 mb-4" />
      <Skeleton className="h-4 w-64 mb-6" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  )
}

