"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import type { Booking } from "@/types"
import { format } from "date-fns"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type BookingStatus =
  | "confirmed"
  | "rejected"
  | "pending"
  | "checked_in"
  | "checked_out"
  | "cancelled"

interface BookingDetailDialogProps {
  booking: Booking
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdate: () => void
}

export function BookingDetailDialog({
  booking,
  open,
  onOpenChange,
  onUpdate,
}: BookingDetailDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<BookingStatus>(booking.status as BookingStatus)

  const handleStatusChange = async (newStatus: BookingStatus) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('bookings')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', booking.id)

      if (error) throw error

      setStatus(newStatus)
      toast({
        title: "Success",
        description: "Booking status updated successfully.",
      })
      onUpdate()
    } catch (error) {
      logError('BOOKING_STATUS_UPDATE_ERROR', error, {
        function: 'handleStatusChange',
        bookingId: booking.id,
      })
      toast({
        title: "Error",
        description: "Failed to update booking status. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const guest = booking.guest as any
  const room = booking.room as any
  const roomType = booking.room_type as any

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Booking Details</DialogTitle>
          <DialogDescription>
            View and manage booking information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Guest Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Name:</span>
                <div className="font-medium">
                  {guest?.first_name} {guest?.last_name}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Email:</span>
                <div className="font-medium">{guest?.email || 'N/A'}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Phone:</span>
                <div className="font-medium">{guest?.phone || 'N/A'}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Address:</span>
                <div className="font-medium">{guest?.address || 'N/A'}</div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Booking Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Room Type:</span>
                <div className="font-medium">{roomType?.name || 'N/A'}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Room Number:</span>
                <div className="font-medium">{room?.room_number || 'Unassigned'}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Check-in:</span>
                <div className="font-medium">
                  {format(new Date(booking.checkin), 'PPP')}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Check-out:</span>
                <div className="font-medium">
                  {format(new Date(booking.checkout), 'PPP')}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Number of Rooms:</span>
                <div className="font-medium">{booking.number_of_rooms}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Adults:</span>
                <div className="font-medium">{booking.adults || 0}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Children:</span>
                <div className="font-medium">{booking.children || 0}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Status:</span>
                <div>
                  <Badge
                    className={
                      status === 'confirmed'
                        ? 'bg-yellow-500'
                        : status === 'checked_in'
                        ? 'bg-green-500'
                        : status === 'checked_out'
                        ? 'bg-blue-500'
                        : 'bg-gray-500'
                    }
                  >
                    {status}
                  </Badge>
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">Amount Total:</span>
                <div className="font-medium">₹{booking.amount_total?.toLocaleString('en-IN') || 0}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Amount Paid:</span>
                <div className="font-medium">₹{booking.amount_paid?.toLocaleString('en-IN') || 0}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Amount Due:</span>
                <div className="font-medium">₹{booking.amount_due?.toLocaleString('en-IN') || 0}</div>
              </div>
            </div>
          </div>

          {booking.extra_request && (
            <div>
              <h3 className="font-semibold mb-2">Special Request</h3>
              <p className="text-sm">{booking.extra_request}</p>
            </div>
          )}

          {booking.heard_about && (
            <div>
              <h3 className="font-semibold mb-2">Heard About</h3>
              <p className="text-sm">{booking.heard_about}</p>
            </div>
          )}

          <div>
            <h3 className="font-semibold mb-2">Actions</h3>
            <div className="flex gap-2">
              <Select
                value={status}
                onValueChange={(value) => handleStatusChange(value as BookingStatus)}
                disabled={loading}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Change status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="checked_in">Check In</SelectItem>
                  <SelectItem value="checked_out">Check Out</SelectItem>
                  <SelectItem value="cancelled">Cancel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
