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
import { Star } from "lucide-react"

const reviewSchema = z.object({
  guest_name: z.string().min(1, "Guest name is required"),
  guest_email: z.string().email("Invalid email").optional().or(z.literal("")),
  rating: z.coerce.number().min(1).max(5),
  body: z.string().min(1, "Review text is required"),
  room_type_id: z.string().optional().nullable(),
  booking_id: z.string().optional().nullable(),
  source: z.enum(['website', 'google', 'manual', 'other']),
  status: z.enum(['visible', 'hidden', 'archived']).default('visible'),
  is_featured: z.boolean().default(false),
})

type ReviewFormData = z.infer<typeof reviewSchema>

interface AddReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddReviewDialog({ open, onOpenChange, onSuccess }: AddReviewDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [hoverRating, setHoverRating] = useState(0)
  const [roomTypes, setRoomTypes] = useState<any[]>([])
  const [bookings, setBookings] = useState<any[]>([])

  const form = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      guest_name: "",
      guest_email: "",
      rating: 5,
      body: "",
      room_type_id: null,
      booking_id: null,
      source: 'manual',
      status: 'visible',
      is_featured: false,
    },
  })

  useEffect(() => {
    if (open) {
      const loadData = async () => {
        try {
          const supabase = createClient()

          // Load room types
          const { data: roomTypesData, error: roomTypesError } = await supabase
            .from('room_types')
            .select('id, name')
            .eq('is_active', true)
            .order('name')

          if (roomTypesError) throw roomTypesError
          setRoomTypes(roomTypesData || [])

          // Load bookings for selection
          const { data: bookingsData, error: bookingsError } = await supabase
            .from('bookings')
            .select(`
              id,
              checkin,
              checkout,
              guest:guests(first_name, last_name)
            `)
            .in('status', ['confirmed', 'checked_in', 'checked_out'])
            .order('checkin', { ascending: false })
            .limit(100)

          if (bookingsError) throw bookingsError
          setBookings(bookingsData || [])
        } catch (error) {
          logError('ADD_REVIEW_LOAD_ERROR', error, { function: 'loadData' })
        }
      }
      loadData()
    } else {
      form.reset()
    }
  }, [open, form])

  const onSubmit = async (data: ReviewFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('reviews')
        .insert({
          guest_name: data.guest_name,
          guest_email: data.guest_email || null,
          rating: data.rating,
          body: data.body,
          room_type_id: data.room_type_id === "none" ? null : (data.room_type_id || null),
          booking_id: data.booking_id === "none" ? null : (data.booking_id || null),
          source: data.source,
          status: data.status,
          is_featured: data.is_featured,
        })

      if (error) throw error
      
      toast({
        title: "Success",
        description: "Review added successfully.",
      })
      
      onSuccess()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      logError('ADD_REVIEW_ERROR', error, { function: 'onSubmit', formData: data })
      toast({
        title: "Error",
        description: "Failed to add review. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const rating = form.watch("rating")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Review</DialogTitle>
          <DialogDescription>
            Add a new guest review manually.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="guest_name">Guest Name *</Label>
              <Input 
                id="guest_name" 
                {...form.register("guest_name")} 
                placeholder="John Doe"
              />
              {form.formState.errors.guest_name && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.guest_name.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="guest_email">Guest Email</Label>
              <Input 
                id="guest_email" 
                type="email" 
                {...form.register("guest_email")} 
                placeholder="john@example.com"
              />
              {form.formState.errors.guest_email && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.guest_email.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <Label>Rating *</Label>
            <div className="flex gap-1 mt-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-6 w-6 cursor-pointer transition-colors ${
                    star <= (hoverRating || rating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => form.setValue("rating", star)}
                />
              ))}
            </div>
            <input type="hidden" {...form.register("rating")} />
          </div>

          <div>
            <Label htmlFor="body">Review Text *</Label>
            <Textarea
              id="body"
              {...form.register("body")}
              placeholder="Enter the review content..."
              rows={4}
            />
            {form.formState.errors.body && (
              <p className="text-xs text-destructive mt-1">
                {form.formState.errors.body.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="room_type_id">Room Type (Optional)</Label>
              <Select
                value={form.watch("room_type_id") || "none"}
                onValueChange={(value) => form.setValue("room_type_id", value === "none" ? null : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select room type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {roomTypes.map((roomType) => (
                    <SelectItem key={roomType.id} value={roomType.id}>
                      {roomType.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="booking_id">Booking (Optional)</Label>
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="source">Source *</Label>
              <Select
                value={form.watch("source")}
                onValueChange={(value: any) => form.setValue("source", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual</SelectItem>
                  <SelectItem value="website">Website</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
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
                  <SelectItem value="visible">Visible</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="is_featured"
              checked={form.watch("is_featured")}
              onChange={(e) => form.setValue("is_featured", e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            <Label htmlFor="is_featured" className="cursor-pointer">
              Feature this review
            </Label>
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
              {loading ? "Adding..." : "Add Review"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}



