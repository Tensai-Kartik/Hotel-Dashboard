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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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

const requestSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  room_id: z.string().optional().nullable(),
  booking_id: z.string().optional().nullable(),
  staff_id: z.string().optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  status: z.enum(['open', 'in_progress', 'completed', 'cancelled']).default('open'),
  due_date: z.string().optional(),
})

type RequestFormData = z.infer<typeof requestSchema>

interface AddServiceRequestDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddServiceRequestDialog({
  open,
  onOpenChange,
  onSuccess,
}: AddServiceRequestDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [rooms, setRooms] = useState<any[]>([])
  const [bookings, setBookings] = useState<any[]>([])
  const [staff, setStaff] = useState<any[]>([])

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      title: "",
      description: "",
      room_id: null,
      booking_id: null,
      staff_id: null,
      priority: 'medium',
      status: 'open',
      due_date: "",
    },
  })

  useEffect(() => {
    if (open) {
      const loadData = async () => {
        try {
          const supabase = createClient()
          
          // Load rooms
          const { data: roomsData, error: roomsError } = await supabase
            .from('rooms')
            .select('id, room_number')
            .order('room_number')

          if (roomsError) throw roomsError
          setRooms(roomsData || [])

          // Load active bookings with guest info
          const { data: bookingsData, error: bookingsError } = await supabase
            .from('bookings')
            .select(`
              id,
              checkin,
              checkout,
              guest:guests(first_name, last_name)
            `)
            .in('status', ['confirmed', 'checked_in'])
            .order('checkin', { ascending: false })
            .limit(100)

          if (bookingsError) throw bookingsError
          setBookings(bookingsData || [])

          // Load active staff
          const { data: staffData, error: staffError } = await supabase
            .from('staff')
            .select('id, full_name, role')
            .eq('is_active', true)
            .order('full_name')

          if (staffError) throw staffError
          setStaff(staffData || [])
        } catch (error) {
          logError('ADD_SERVICE_REQUEST_LOAD_ERROR', error, { function: 'loadData' })
        }
      }
      loadData()
    } else {
      // Reset form when dialog closes
      form.reset()
    }
  }, [open, form])

  const onSubmit = async (data: RequestFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      // Parse due_date if provided
      let dueDate = null
      if (data.due_date) {
        const date = new Date(data.due_date)
        if (!isNaN(date.getTime())) {
          dueDate = date.toISOString()
        }
      }

      const { error } = await supabase
        .from('service_requests')
        .insert({
          title: data.title,
          description: data.description || null,
          room_id: data.room_id === "none" ? null : (data.room_id || null),
          booking_id: data.booking_id === "none" ? null : (data.booking_id || null),
          staff_id: data.staff_id === "none" ? null : (data.staff_id || null),
          priority: data.priority,
          status: data.status,
          due_date: dueDate,
        })

      if (error) throw error
      
      toast({
        title: "Success",
        description: "Service request created successfully.",
      })
      
      onSuccess()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      logError('ADD_SERVICE_REQUEST_ERROR', error, { function: 'onSubmit', formData: data })
      toast({
        title: "Error",
        description: "Failed to create service request. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Service Request</DialogTitle>
          <DialogDescription>
            Create a new service request for a guest or room.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input 
              id="title" 
              {...form.register("title")} 
              placeholder="e.g., Room cleaning needed"
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive mt-1">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea 
              id="description" 
              {...form.register("description")} 
              placeholder="Enter detailed description of the service request"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="priority">Priority *</Label>
              <Select
                value={form.watch("priority")}
                onValueChange={(value: any) => form.setValue("priority", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status">Status *</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(value: any) => form.setValue("status", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="room_id">Room (Optional)</Label>
            <Select
              value={form.watch("room_id") || "none"}
              onValueChange={(value) => form.setValue("room_id", value === "none" ? null : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select room" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {rooms.map((room) => (
                  <SelectItem key={room.id} value={room.id}>
                    Room {room.room_number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="booking_id">Booking / Guest (Optional)</Label>
            <Select
              value={form.watch("booking_id") || "none"}
              onValueChange={(value) => form.setValue("booking_id", value === "none" ? null : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select booking" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {bookings.map((booking) => {
                  const guest = booking.guest as any
                  const guestName = guest 
                    ? `${guest.first_name || ''} ${guest.last_name || ''}`.trim()
                    : 'Unknown Guest'
                  const checkin = new Date(booking.checkin).toLocaleDateString()
                  return (
                    <SelectItem key={booking.id} value={booking.id}>
                      {guestName} - {checkin}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="staff_id">Assign To Staff (Optional)</Label>
            <Select
              value={form.watch("staff_id") || "none"}
              onValueChange={(value) => form.setValue("staff_id", value === "none" ? null : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select staff member" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Unassigned</SelectItem>
                {staff.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.full_name} ({member.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="due_date">Due Date & Time (Optional)</Label>
            <Input
              id="due_date"
              type="datetime-local"
              {...form.register("due_date")}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Set a deadline for completing this request
            </p>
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
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}



