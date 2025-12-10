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

interface DeleteRoomDialogProps {
  room: any
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function DeleteRoomDialog({ room, open, onOpenChange, onSuccess }: DeleteRoomDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      // Check for active bookings
      const { data: bookings } = await supabase
        .from('bookings')
        .select('id')
        .eq('room_id', room.id)
        .in('status', ['confirmed', 'checked_in'])

      if (bookings && bookings.length > 0) {
        toast({
          title: "Cannot Delete",
          description: "This room has active bookings. Please complete them first.",
          variant: "destructive",
        })
        return
      }

      const { error } = await supabase
        .from('rooms')
        .delete()
        .eq('id', room.id)

      if (error) throw error
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('DELETE_ROOM_ERROR', error, { function: 'handleDelete', roomId: room.id })
      toast({
        title: "Error",
        description: "Failed to delete room. Please try again.",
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
          <DialogTitle className="text-destructive">⚠️ Warning: Delete Room</DialogTitle>
          <DialogDescription className="text-base">
            You are about to permanently delete room <strong>{room?.room_number}</strong>. 
            This action cannot be undone and will remove all associated data.
            <br /><br />
            Please confirm that you want to proceed with this deletion.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={loading}>
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}



