"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import type { Booking } from "@/types"
import { Check, X } from "lucide-react"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { DeclineBookingDialog } from "@/components/bookings/decline-booking-dialog"
import { AssignRoomDialog } from "@/components/bookings/assign-room-dialog"
import { useRealtime } from "@/lib/use-realtime"

export function BookingRequests() {
  const router = useRouter()
  const { toast } = useToast()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)
  const [decliningBooking, setDecliningBooking] = useState<Booking | null>(null)
  const [assigningRoom, setAssigningRoom] = useState<Booking | null>(null)

  useEffect(() => {
    loadBookings()
    // Refresh every 30 seconds to get new booking requests
    const interval = setInterval(loadBookings, 30000)
    return () => clearInterval(interval)
  }, [])

  // Subscribe to real-time updates for bookings
  useRealtime({
    table: 'bookings',
    onInsert: () => loadBookings(),
    onUpdate: (payload: any) => {
      // Only reload if status changed to/from pending
      if (payload.new?.status === 'pending' || payload.old?.status === 'pending') {
        loadBookings()
      }
    },
    enabled: !isDemoMode(),
  })

  const loadBookings = async () => {
    try {
      setLoading(true)
      
      const supabase = createClient()
      
      // Try to load from Supabase first
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          guest:guests(*),
          room_type:room_types(*)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(5)

      if (error) throw error

      // If we have data, use it; otherwise fall back to mock if in demo mode
      if (data && data.length > 0) {
        setBookings(data)
      } else if (isDemoMode()) {
        const mockData = generateMockData()
        // Filter for pending bookings only
        const pendingBookings = mockData.bookings.filter(
          (b: any) => b.status === 'pending'
        ) as Booking[]
        setBookings(pendingBookings.slice(0, 5))
      } else {
        setBookings([])
      }
    } catch (error) {
      logError('BOOKING_REQUESTS_LOAD_ERROR', error, { function: 'loadBookings' })
      // On error, try mock data if in demo mode
      if (isDemoMode()) {
        const mockData = generateMockData()
        const pendingBookings = mockData.bookings.filter(
          (b: any) => b.status === 'pending'
        ) as Booking[]
        setBookings(pendingBookings.slice(0, 5))
      } else {
        setBookings([])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (bookingId: string) => {
    try {
      setProcessing(bookingId)
      
      // Check if this is a demo booking (starts with 'demo-')
      const booking = bookings.find(b => b.id === bookingId)
      const isDemoBooking = booking?.id?.startsWith('demo-')

      if (isDemoBooking && isDemoMode()) {
        // Only handle demo mode for actual demo bookings
        setBookings(bookings.filter(b => b.id !== bookingId))
        toast({
          title: "Success (Demo)",
          description: "Booking has been confirmed (demo mode).",
        })
        setProcessing(null)
        return
      }

      // Process real booking from Supabase
      const response = await fetch(`/api/bookings/${bookingId}/accept`, {
        method: 'POST',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to accept booking')
      }

      toast({
        title: "Success",
        description: "Booking has been confirmed and guest has been notified.",
      })

      // Find the booking and open room assignment dialog
      if (booking) {
        // Fetch updated booking data with guest and room_type relations
        const supabase = createClient()
        const { data: updatedBooking } = await supabase
          .from('bookings')
          .select(`
            *,
            guest:guests(*),
            room_type:room_types(*)
          `)
          .eq('id', bookingId)
          .maybeSingle()

        if (updatedBooking) {
          setAssigningRoom(updatedBooking as Booking)
        }
      }

      // Remove from list and refresh
      setBookings(bookings.filter(b => b.id !== bookingId))
      router.refresh()
    } catch (error) {
      logError('BOOKING_ACCEPT_HANDLER_ERROR', error, {
        function: 'handleAccept',
        bookingId,
      })
      toast({
        title: "Error",
        description: "Failed to accept booking. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessing(null)
    }
  }

  const handleRoomAssigned = () => {
    setAssigningRoom(null)
    // Reload bookings to refresh the list
    loadBookings()
    router.refresh()
  }

  const handleDeclineClick = (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId)
    if (booking) {
      setDecliningBooking(booking)
    }
  }

  const handleDeclineConfirm = async () => {
    if (!decliningBooking) return

    try {
      setProcessing(decliningBooking.id)
      
      // Check if this is a demo booking
      const isDemoBooking = decliningBooking.id?.startsWith('demo-')

      if (isDemoBooking && isDemoMode()) {
        // Only handle demo mode for actual demo bookings
        setBookings(bookings.filter(b => b.id !== decliningBooking.id))
        toast({
          title: "Success (Demo)",
          description: "Booking has been declined (demo mode).",
        })
        setDecliningBooking(null)
        setProcessing(null)
        return
      }

      // Process real booking from Supabase
      const response = await fetch(`/api/bookings/${decliningBooking.id}/decline`, {
        method: 'POST',
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to decline booking')
      }

      toast({
        title: "Success",
        description: "Booking has been declined and guest has been notified.",
      })

      // Remove from list and refresh
      setBookings(bookings.filter(b => b.id !== decliningBooking.id))
      setDecliningBooking(null)
      loadBookings() // Reload to get fresh data
      router.refresh()
    } catch (error) {
      logError('BOOKING_DECLINE_HANDLER_ERROR', error, {
        function: 'handleDeclineConfirm',
        bookingId: decliningBooking.id,
      })
      toast({
        title: "Error",
        description: "Failed to decline booking. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessing(null)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Booking Requests</CardTitle>
          <CardDescription>Pending bookings awaiting approval</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-muted rounded w-32" />
                  <div className="h-3 bg-muted rounded w-48" />
                </div>
                <div className="flex gap-2">
                  <div className="h-9 w-9 bg-muted rounded" />
                  <div className="h-9 w-9 bg-muted rounded" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Booking Requests</CardTitle>
        <CardDescription>Pending bookings awaiting approval</CardDescription>
      </CardHeader>
      <CardContent>
        {bookings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No pending booking requests
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex-1">
                  <p className="font-medium">
                    {(booking.guest as any)?.first_name || 'Guest'} {(booking.guest as any)?.last_name || ''}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {(booking.room_type as any)?.name || 'Room'} • {new Date(booking.checkin).toLocaleDateString()} → {new Date(booking.checkout).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => handleAccept(booking.id)}
                    disabled={processing === booking.id}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeclineClick(booking.id)}
                    disabled={processing === booking.id}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {decliningBooking && (
        <DeclineBookingDialog
          booking={decliningBooking}
          open={!!decliningBooking}
          onOpenChange={(open) => !open && setDecliningBooking(null)}
          onConfirm={handleDeclineConfirm}
        />
      )}

      {assigningRoom && (
        <AssignRoomDialog
          booking={assigningRoom}
          open={!!assigningRoom}
          onOpenChange={(open) => !open && setAssigningRoom(null)}
          onSuccess={handleRoomAssigned}
        />
      )}
    </Card>
  )
}

