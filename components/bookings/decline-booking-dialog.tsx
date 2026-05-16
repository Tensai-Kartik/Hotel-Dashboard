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
import { useToast } from "@/hooks/use-toast"
import type { Booking } from "@/types"

interface DeclineBookingDialogProps {
  booking: Booking | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<void>
}

export function DeclineBookingDialog({
  booking,
  open,
  onOpenChange,
  onConfirm,
}: DeclineBookingDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleConfirm = async () => {
    try {
      setLoading(true)
      await onConfirm()
      onOpenChange(false)
    } catch (error) {
      // Error handling is done in parent
    } finally {
      setLoading(false)
    }
  }

  const guest = booking?.guest as any
  const guestName = guest
    ? `${guest.first_name || ''} ${guest.last_name || ''}`.trim()
    : 'Guest'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-destructive">⚠️ Warning: Decline Booking Request</DialogTitle>
          <DialogDescription className="text-base">
            You are about to decline the booking request from <strong>{guestName}</strong>.
            <br /><br />
            This action will:
            <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
              <li>Mark the booking as rejected</li>
              <li>Send a decline notification email to the guest</li>
              <li>Remove the guest from the database if they have no other accepted bookings</li>
            </ul>
            <br />
            This action cannot be undone. Please confirm that you want to proceed.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? "Declining..." : "Decline Booking"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}



