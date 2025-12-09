"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { appendBookingToSheets } from "@/lib/sheets"
import { logError } from "@/lib/utils"
import { calculatePricing } from "@/lib/pricing"
import { format } from "date-fns"
import { formatCurrency } from "@/lib/pricing"
import type { RoomType } from "@/types"

const bookingSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(1, "Phone number is required"),
  address: z.string().optional(),
  roomTypeId: z.string().min(1, "Room type is required"),
  numberOfRooms: z.coerce.number().min(1),
  adults: z.coerce.number().min(1),
  children: z.coerce.number().min(0).default(0),
  checkinDate: z.string().min(1, "Check-in date is required"),
  checkoutDate: z.string().min(1, "Check-out date is required"),
  extraRequest: z.string().optional(),
  source: z.string().optional(),
  heardAbout: z.string().optional(),
})

type BookingFormData = z.infer<typeof bookingSchema>

interface CreateBookingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateBookingDialog({ open, onOpenChange }: CreateBookingDialogProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [roomTypes, setRoomTypes] = useState<any[]>([])

  const form = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      numberOfRooms: 1,
      adults: 1,
      children: 0,
      source: "manual",
    },
  })

  // Load room types
  useEffect(() => {
    if (open) {
      const loadRoomTypes = async () => {
        try {
          const { isDemoMode, generateMockData } = await import('@/lib/demo-mode')
          
          if (isDemoMode()) {
            const mockData = generateMockData()
            setRoomTypes(mockData.roomTypes)
            return
          }

          const supabase = createClient()
          const { data, error } = await supabase
            .from('room_types')
            .select('*')
            .eq('is_active', true)
            .order('name')

          if (error) throw error
          setRoomTypes(data || [])
        } catch (error) {
          logError('CREATE_BOOKING_ROOM_TYPES_ERROR', error, { function: 'loadRoomTypes' })
        }
      }
      loadRoomTypes()
    }
  }, [open])

  const onSubmit = async (data: BookingFormData) => {
    try {
      setLoading(true)
      
      // Check demo mode
      const { isDemoMode } = await import('@/lib/demo-mode')
      if (isDemoMode()) {
        toast({
          title: "Demo Mode",
          description: "Booking created (demo mode - not saved)",
        })
        onOpenChange(false)
        form.reset()
        router.refresh()
        return
      }
      
      const supabase = createClient()

      // Create or get guest
      const { data: existingGuest } = await supabase
        .from('guests')
        .select('*')
        .eq('email', data.email)
        .maybeSingle()

      let guestId: string
      if (existingGuest) {
        guestId = existingGuest.id
        // Update guest
        await supabase
          .from('guests')
          .update({
            first_name: data.firstName,
            last_name: data.lastName,
            phone: data.phone,
            address: data.address,
            updated_at: new Date().toISOString(),
          })
          .eq('id', guestId)
      } else {
        // Create new guest
        const { data: newGuest, error: guestError } = await supabase
          .from('guests')
          .insert({
            first_name: data.firstName,
            last_name: data.lastName,
            email: data.email,
            phone: data.phone,
            address: data.address,
            total_stays: 0,
            total_spent: 0,
          })
          .select()
          .maybeSingle()

        if (guestError) throw guestError
        if (!newGuest) {
          throw new Error('Failed to create guest')
        }
        guestId = newGuest.id
      }

      // Get room type and calculate pricing
      const roomType = roomTypes.find(rt => rt.id === data.roomTypeId) as RoomType | undefined
      if (!roomType) {
        throw new Error('Room type not found. Please select a valid room type.')
      }
      
      if (!roomType.base_price || roomType.base_price <= 0) {
        throw new Error('Invalid room type price. Please contact administrator.')
      }

      // Validate dates
      const checkinDate = new Date(data.checkinDate)
      const checkoutDate = new Date(data.checkoutDate)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      if (checkinDate < today) {
        throw new Error('Check-in date cannot be in the past')
      }
      
      if (checkoutDate <= checkinDate) {
        throw new Error('Check-out date must be after check-in date')
      }
      
      const pricing = calculatePricing({
        checkin: data.checkinDate,
        checkout: data.checkoutDate,
        roomType,
        numberOfRooms: data.numberOfRooms,
        numberOfGuests: data.adults + data.children,
      })

      // Create booking
      const { data: booking, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          guest_id: guestId,
          room_type_id: data.roomTypeId,
          checkin: data.checkinDate,
          checkout: data.checkoutDate,
          number_of_rooms: data.numberOfRooms,
          adults: data.adults,
          children: data.children,
          status: 'confirmed',
          base_rate: pricing.baseRate,
          extra_services: pricing.extraServices,
          taxes: pricing.taxes,
          discount: pricing.discount,
          amount_total: pricing.total,
          amount_paid: 0,
          source: data.source || 'manual',
          extra_request: data.extraRequest,
          heard_about: data.heardAbout,
        })
        .select()
        .maybeSingle()

      if (bookingError) throw bookingError

      // Append to Google Sheets (optional - don't fail if this errors)
      try {
        await appendBookingToSheets({
          Date: new Date().toLocaleDateString(),
          'Last name': data.lastName,
          'Phone Number': data.phone,
          Time: new Date().toLocaleTimeString(),
          Checkout: data.checkoutDate,
          Email: data.email,
          'First Name': data.firstName,
          'Room Type': roomType?.name || '',
          Rooms: data.numberOfRooms.toString(),
          Address: data.address || '',
          'Any extra request': data.extraRequest || '',
          Checkin: data.checkinDate,
          'How did you hear about us?': data.source || 'manual',
          Status: 'confirmed',
        })
      } catch (sheetsError) {
        // Log but don't fail the booking creation
        logError('CREATE_BOOKING_SHEETS_ERROR', sheetsError, { function: 'onSubmit', bookingId: booking?.id })
      }

      toast({
        title: "Success",
        description: "Booking created successfully.",
      })

      onOpenChange(false)
      form.reset()
      router.refresh()
    } catch (error) {
      logError('CREATE_BOOKING_ERROR', error, { function: 'onSubmit', formData: data })
      toast({
        title: "Error",
        description: "Failed to create booking. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Booking</DialogTitle>
          <DialogDescription>
            Create a manual booking for a guest. This will also be added to Google Sheets.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                {...form.register("firstName")}
                placeholder="John"
              />
              {form.formState.errors.firstName && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.firstName.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="lastName">Last Name *</Label>
              <Input
                id="lastName"
                {...form.register("lastName")}
                placeholder="Doe"
              />
              {form.formState.errors.lastName && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                {...form.register("email")}
                placeholder="john@example.com"
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="phone">Phone *</Label>
              <Input
                id="phone"
                {...form.register("phone")}
                placeholder="+1234567890"
              />
              {form.formState.errors.phone && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              {...form.register("address")}
              placeholder="123 Main St, City, Country"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="roomTypeId">Room Type *</Label>
              <Select
                value={form.watch("roomTypeId")}
                onValueChange={(value) => form.setValue("roomTypeId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select room type" />
                </SelectTrigger>
                <SelectContent>
                  {roomTypes.filter(rt => rt.is_active !== false).map((rt) => (
                    <SelectItem key={rt.id} value={rt.id}>
                      {rt.name} - {formatCurrency(rt.base_price)}/day
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.roomTypeId && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.roomTypeId.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="numberOfRooms">Number of Rooms *</Label>
              <Input
                id="numberOfRooms"
                type="number"
                min="1"
                {...form.register("numberOfRooms")}
              />
              {form.formState.errors.numberOfRooms && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.numberOfRooms.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="adults">Adults *</Label>
              <Input
                id="adults"
                type="number"
                min="1"
                {...form.register("adults")}
              />
              {form.formState.errors.adults && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.adults.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="children">Children</Label>
              <Input
                id="children"
                type="number"
                min="0"
                {...form.register("children")}
              />
              {form.formState.errors.children && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.children.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="checkinDate">Check-in Date *</Label>
              <Input
                id="checkinDate"
                type="date"
                {...form.register("checkinDate")}
                min={format(new Date(), 'yyyy-MM-dd')}
              />
              {form.formState.errors.checkinDate && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.checkinDate.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="checkoutDate">Check-out Date *</Label>
              <Input
                id="checkoutDate"
                type="date"
                {...form.register("checkoutDate")}
                min={form.watch("checkinDate") || format(new Date(), 'yyyy-MM-dd')}
              />
              {form.formState.errors.checkoutDate && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.checkoutDate.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="extraRequest">Extra Request</Label>
            <Input
              id="extraRequest"
              {...form.register("extraRequest")}
              placeholder="Any special requests?"
            />
          </div>

          <div>
            <Label htmlFor="source">Source</Label>
            <Input
              id="source"
              {...form.register("source")}
              placeholder="How did they hear about us?"
            />
          </div>

          <div>
            <Label htmlFor="heardAbout">Heard About</Label>
            <Input
              id="heardAbout"
              {...form.register("heardAbout")}
              placeholder="How did they hear about us?"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

