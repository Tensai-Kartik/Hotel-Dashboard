"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import type { PaymentMethod, Booking, Guest } from "@/types"
import { isDemoMode } from "@/lib/demo-mode"

interface AddPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddPaymentDialog({ open, onOpenChange, onSuccess }: AddPaymentDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [guests, setGuests] = useState<Guest[]>([])
  const [loadingData, setLoadingData] = useState(true)

  const [formData, setFormData] = useState({
    booking_id: "",
    guest_id: "",
    amount: "",
    payment_method: "cash" as PaymentMethod,
    payment_date: new Date().toISOString().split('T')[0],
    reference_number: "",
    notes: "",
  })

  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open])

  const loadData = async () => {
    try {
      setLoadingData(true)
      
      if (isDemoMode()) {
        setBookings([])
        setGuests([])
        setLoadingData(false)
        return
      }

      const supabase = createClient()
      
      const [bookingsResult, guestsResult] = await Promise.all([
        supabase
          .from('bookings')
          .select('id, guest_id, checkin, checkout, guest:guests(first_name, last_name)')
          .in('status', ['confirmed', 'checked_in'])
          .order('checkin', { ascending: false })
          .limit(100),
        supabase
          .from('guests')
          .select('id, first_name, last_name, email, phone')
          .order('created_at', { ascending: false })
          .limit(100),
      ])

      if (bookingsResult.error) throw bookingsResult.error
      if (guestsResult.error) throw guestsResult.error

      setBookings((bookingsResult.data || []) as any[])
      setGuests((guestsResult.data || []) as Guest[])
    } catch (error) {
      logError('PAYMENT_DIALOG_LOAD_ERROR', error, { function: 'loadData' })
    } finally {
      setLoadingData(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.guest_id || !formData.amount || parseFloat(formData.amount) <= 0) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields with valid values.",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)

      if (isDemoMode()) {
        toast({
          title: "Demo Mode",
          description: "Payment added (demo mode - not saved)",
        })
        onSuccess()
        onOpenChange(false)
        return
      }

      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase.from('payments').insert({
        booking_id: formData.booking_id || null,
        guest_id: formData.guest_id,
        amount: parseFloat(formData.amount),
        payment_method: formData.payment_method,
        payment_date: new Date(formData.payment_date).toISOString(),
        reference_number: formData.reference_number || null,
        notes: formData.notes || null,
        created_by: user?.id || null,
      })

      if (error) throw error

      toast({
        title: "Success",
        description: "Payment has been added successfully.",
      })

      onSuccess()
      onOpenChange(false)
      
      // Reset form
      setFormData({
        booking_id: "",
        guest_id: "",
        amount: "",
        payment_method: "cash",
        payment_date: new Date().toISOString().split('T')[0],
        reference_number: "",
        notes: "",
      })
    } catch (error) {
      logError('PAYMENT_ADD_ERROR', error, { function: 'handleSubmit', formData })
      toast({
        title: "Error",
        description: "Failed to add payment. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleBookingChange = (bookingId: string) => {
    setFormData({ ...formData, booking_id: bookingId })
    const booking = bookings.find(b => b.id === bookingId)
    if (booking) {
      setFormData({ ...formData, booking_id: bookingId, guest_id: booking.guest_id })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Payment</DialogTitle>
          <DialogDescription>
            Record a new payment transaction
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="guest_id">Guest *</Label>
              {loadingData ? (
                <div className="text-sm text-muted-foreground">Loading guests...</div>
              ) : (
                <select
                  id="guest_id"
                  value={formData.guest_id}
                  onChange={(e) => setFormData({ ...formData, guest_id: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  required
                >
                  <option value="">Select a guest</option>
                  {guests.map((guest) => (
                    <option key={guest.id} value={guest.id}>
                      {guest.first_name} {guest.last_name} {guest.email ? `(${guest.email})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="booking_id">Booking (Optional)</Label>
              {loadingData ? (
                <div className="text-sm text-muted-foreground">Loading bookings...</div>
              ) : (
                <select
                  id="booking_id"
                  value={formData.booking_id}
                  onChange={(e) => handleBookingChange(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="">No booking</option>
                  {bookings.map((booking) => {
                    const guest = (booking as any).guest
                    const guestName = guest ? `${guest.first_name} ${guest.last_name}` : 'Unknown'
                    return (
                      <option key={booking.id} value={booking.id}>
                        {guestName} - {new Date(booking.checkin).toLocaleDateString()} to {new Date(booking.checkout).toLocaleDateString()}
                      </option>
                    )
                  })}
                </select>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="amount">Amount (₹) *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="payment_method">Payment Method *</Label>
              <select
                id="payment_method"
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value as PaymentMethod })}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                required
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="payment_date">Payment Date *</Label>
              <Input
                id="payment_date"
                type="date"
                value={formData.payment_date}
                onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="reference_number">Reference Number</Label>
              <Input
                id="reference_number"
                value={formData.reference_number}
                onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                placeholder="Transaction ID, UPI reference, etc."
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="notes">Notes</Label>
              <textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Additional notes about this payment"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

