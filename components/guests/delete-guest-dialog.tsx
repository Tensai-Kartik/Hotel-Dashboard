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

  const handleDelete = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      // Check if guest has active bookings
      const { data: activeBookings } = await supabase
        .from('bookings')
        .select('id')
        .eq('guest_id', guest.id)
        .in('status', ['confirmed', 'checked_in', 'pending'])

      if (activeBookings && activeBookings.length > 0) {
        toast({
          title: "Cannot Delete",
          description: "This guest has active bookings. Please cancel or complete them first.",
          variant: "destructive",
        })
        return
      }

      const { error } = await supabase
        .from('guests')
        .delete()
        .eq('id', guest.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Guest deleted successfully.",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('DELETE_GUEST_ERROR', error, {
        function: 'handleDelete',
        guestId: guest.id,
      })
      toast({
        title: "Error",
        description: "Failed to delete guest. Please try again.",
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
          <DialogTitle>Delete Guest</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete {guest.first_name} {guest.last_name}? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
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
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}



