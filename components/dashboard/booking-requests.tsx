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

export function BookingRequests() {
  const router = useRouter()
  const { toast } = useToast()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)

  useEffect(() => {
    loadBookings()
  }, [])

  const loadBookings = async () => {
    try {
      const supabase = createClient()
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
      setBookings(data || [])
    } catch (error) {
      logError('BOOKING_REQUESTS_LOAD_ERROR', error, { function: 'loadBookings' })
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (bookingId: string) => {
    try {
      setProcessing(bookingId)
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

  const handleDecline = async (bookingId: string) => {
    try {
      setProcessing(bookingId)
      const response = await fetch(`/api/bookings/${bookingId}/decline`, {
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
      setBookings(bookings.filter(b => b.id !== bookingId))
      router.refresh()
    } catch (error) {
      logError('BOOKING_DECLINE_HANDLER_ERROR', error, {
        function: 'handleDecline',
        bookingId,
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
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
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
                <div>
                  <p className="font-medium">
                    {(booking.guest as any)?.first_name} {(booking.guest as any)?.last_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {(booking.room_type as any)?.name} • {new Date(booking.checkin_date).toLocaleDateString()}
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
                    onClick={() => handleDecline(booking.id)}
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
    </Card>
  )
}

