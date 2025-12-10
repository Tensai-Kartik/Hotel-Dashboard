"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import type { Booking } from "@/types"

const assignRoomSchema = z.object({
  room_id: z.string().optional(),
})

type AssignRoomFormData = z.infer<typeof assignRoomSchema>

interface AssignRoomDialogProps {
  booking: Booking | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AssignRoomDialog({
  booking,
  open,
  onOpenChange,
  onSuccess,
}: AssignRoomDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [availableRooms, setAvailableRooms] = useState<any[]>([])

  const form = useForm<AssignRoomFormData>({
    resolver: zodResolver(assignRoomSchema),
    defaultValues: {
      room_id: "",
    },
  })

  useEffect(() => {
    if (open && booking) {
      loadAvailableRooms()
    } else {
      form.reset()
    }
  }, [open, booking, form])

  const loadAvailableRooms = async () => {
    try {
      if (!booking) return

      const supabase = createClient()
      const roomTypeId = booking.room_type_id

      // Get available rooms of the same room type
      // Only show rooms that are available, dirty, or in maintenance (can be prepared)
      // Exclude rooms that are already occupied
      const { data, error } = await supabase
        .from('rooms')
        .select('id, room_number, status, floor, room_type:room_types(id, name)')
        .eq('room_type_id', roomTypeId)
        .in('status', ['available', 'dirty', 'maintenance'])
        .order('room_number')

      if (error) throw error

      setAvailableRooms(data || [])
    } catch (error) {
      logError('ASSIGN_ROOM_LOAD_ERROR', error, { function: 'loadAvailableRooms' })
      toast({
        title: "Error",
        description: "Failed to load available rooms.",
        variant: "destructive",
      })
    }
  }

  const getStatusDisplay = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      available: { label: 'Available', className: 'text-green-600' },
      dirty: { label: 'Dirty', className: 'text-orange-600' },
      maintenance: { label: 'Maintenance', className: 'text-red-600' },
      occupied: { label: 'Occupied', className: 'text-gray-600' },
    }
    return statusMap[status] || { label: status, className: 'text-gray-600' }
  }

  const onSubmit = async (data: AssignRoomFormData) => {
    if (!booking) return

    try {
      setLoading(true)
      const supabase = createClient()

      // Assign room to booking (if provided)
      if (data.room_id && data.room_id !== "none") {
        const { error: bookingError } = await supabase
          .from('bookings')
          .update({
            room_id: data.room_id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', booking.id)

        if (bookingError) throw bookingError

        // Update room status to occupied
        const { error: roomError } = await supabase
          .from('rooms')
          .update({
            status: 'occupied',
            updated_at: new Date().toISOString(),
          })
          .eq('id', data.room_id)

        if (roomError) throw roomError

        toast({
          title: "Success",
          description: "Room assigned successfully. Guest is now visible in the guests page.",
        })

        // Reload available rooms to remove the assigned room from the list
        await loadAvailableRooms()
      } else {
        // Just close without assigning
        toast({
          title: "Skipped",
          description: "Room assignment skipped. You can assign a room later.",
        })
      }

      onSuccess()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      logError('ASSIGN_ROOM_ERROR', error, { function: 'onSubmit', bookingId: booking.id })
      toast({
        title: "Error",
        description: "Failed to assign room. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const guest = booking?.guest as any
  const guestName = guest
    ? `${guest.first_name || ''} ${guest.last_name || ''}`.trim()
    : 'Guest'

  const roomType = booking?.room_type as any
  const roomTypeName = roomType?.name || 'Room'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign Room</DialogTitle>
          <DialogDescription>
            Assign a room number to {guestName}'s booking ({roomTypeName}).
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="room_id">Select Room *</Label>
            <Select
              value={form.watch("room_id") || "none"}
              onValueChange={(value) => form.setValue("room_id", value === "none" ? undefined : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose a room (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Skip for now</SelectItem>
                {availableRooms.map((room) => {
                  const statusInfo = getStatusDisplay(room.status)
                  return (
                    <SelectItem key={room.id} value={room.id}>
                      Room {room.room_number} <span className={`text-xs ${statusInfo.className} ml-1`}>({statusInfo.label})</span>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
            {form.formState.errors.room_id && (
              <p className="text-xs text-destructive mt-1">
                {form.formState.errors.room_id.message}
              </p>
            )}
            <div className="mt-2 space-y-1">
              {availableRooms.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No available rooms of this type. You can skip room assignment for now.
                </p>
              ) : (
                <div className="text-xs text-muted-foreground space-y-1">
                  <p className="font-medium">Room Conditions:</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-green-500"></span>
                      Available - Ready
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                      Dirty - Needs cleaning
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      Maintenance - Under repair
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                form.reset()
                onOpenChange(false)
              }}
              disabled={loading}
            >
              Skip
            </Button>
            <Button
              type="submit"
              disabled={loading}
            >
              {loading ? "Processing..." : form.watch("room_id") && form.watch("room_id") !== "none" ? "Assign Room" : "Continue"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
