"use client"

import { useState } from "react"
import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import type { Guest } from "@/types"

interface DeleteGuestDialogProps {
  guest: Guest
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function DeleteGuestDialog({ guest, open, onOpenChange, onSuccess }: DeleteGuestDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [activeBookings, setActiveBookings] = useState<any[]>([])

  // Load active bookings when dialog opens
  React.useEffect(() => {
    if (open) {
      loadActiveBookings()
    }
  }, [open, guest.id])

  const loadActiveBookings = async () => {
    try {
      const supabase = createClient()
      const { data } = await supabase
        .from('bookings')
        .select('id, status, checkin, checkout, amount_total')
        .eq('guest_id', guest.id)
        .in('status', ['confirmed', 'checked_in', 'pending'])
        .order('checkin', { ascending: false })
      
      setActiveBookings(data || [])
    } catch (error) {
      console.error('Error loading active bookings:', error)
    }
  }

  const handleDelete = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      // Delete in order: payments -> bookings -> guest
      // Payments have ON DELETE RESTRICT for guest_id and ON DELETE CASCADE for booking_id
      // Bookings have ON DELETE RESTRICT for guest_id
      
      // 1. Get all bookings first to delete their payments
      const { data: guestBookings } = await supabase
        .from('bookings')
        .select('id')
        .eq('guest_id', guest.id)

      if (guestBookings && guestBookings.length > 0) {
        const bookingIds = guestBookings.map(b => b.id)

        // 2. Delete payments associated with these bookings
        // (Payments will also be cascade-deleted when bookings are deleted, but we do it explicitly to handle RESTRICT on guest_id)
        const { error: paymentsByBookingError } = await supabase
          .from('payments')
          .delete()
          .in('booking_id', bookingIds)

        if (paymentsByBookingError) {
          console.warn('Error deleting payments by booking:', paymentsByBookingError)
          // Continue anyway - will be cascade-deleted
        }
      }

      // 3. Delete payments directly linked to guest (ON DELETE RESTRICT)
      const { error: paymentsByGuestError } = await supabase
        .from('payments')
        .delete()
        .eq('guest_id', guest.id)

      if (paymentsByGuestError) {
        throw new Error(`Failed to delete payments: ${paymentsByGuestError.message}`)
      }

      // 4. Delete all bookings for this guest (ON DELETE RESTRICT)
      const { error: bookingsError } = await supabase
        .from('bookings')
        .delete()
        .eq('guest_id', guest.id)

      if (bookingsError) {
        throw new Error(`Failed to delete bookings: ${bookingsError.message}`)
      }

      // 6. Now delete the guest
      const { error } = await supabase
        .from('guests')
        .delete()
        .eq('id', guest.id)

      if (error) {
        throw error
      }

      toast({
        title: "Success",
        description: "Guest deleted successfully.",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error: any) {
      logError('DELETE_GUEST_ERROR', error, {
        function: 'handleDelete',
        guestId: guest.id,
      })
      
      toast({
        title: "Error",
        description: error?.message || "Failed to delete guest. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive">⚠️ Warning: Delete Guest</DialogTitle>
          <DialogDescription>
            You are about to permanently delete guest <strong>{guest.first_name} {guest.last_name}</strong>.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            This action cannot be undone and will remove all associated booking and payment records.
          </p>
          {activeBookings.length > 0 && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                ⚠️ This guest has {activeBookings.length} active booking{activeBookings.length > 1 ? 's' : ''}:
              </p>
              <ul className="text-xs text-yellow-700 dark:text-yellow-300 space-y-1 list-disc list-inside">
                {activeBookings.map((booking) => (
                  <li key={booking.id}>
                    Booking {booking.status} - {new Date(booking.checkin).toLocaleDateString()} to {new Date(booking.checkout).toLocaleDateString()}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Please confirm that you want to proceed with this deletion.
          </p>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? "Deleting..." : "Delete Guest"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}



