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
  room_id: z.string().optional(),
  booking_id: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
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

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: 'medium',
    },
  })

  useEffect(() => {
    if (open) {
      const loadRooms = async () => {
        try {
          const supabase = createClient()
          const { data, error } = await supabase
            .from('rooms')
            .select('id, room_number')
            .order('room_number')

          if (error) throw error
          setRooms(data || [])
        } catch (error) {
          logError('ADD_SERVICE_REQUEST_ROOMS_ERROR', error, { function: 'loadRooms' })
        }
      }
      loadRooms()
    }
  }, [open])

  const onSubmit = async (data: RequestFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('service_requests')
        .insert({
          title: data.title,
          description: data.description || null,
          room_id: data.room_id || null,
          booking_id: data.booking_id || null,
          priority: data.priority,
          status: 'open',
          due_date: data.due_date || null,
        })

      if (error) throw error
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
            <Input id="title" {...form.register("title")} />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Input id="description" {...form.register("description")} />
          </div>
          <div>
            <Label htmlFor="room_id">Room</Label>
            <Select
              value={form.watch("room_id") || ""}
              onValueChange={(value) => form.setValue("room_id", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select room (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">None</SelectItem>
                {rooms.map((room) => (
                  <SelectItem key={room.id} value={room.id}>
                    {room.room_number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="priority">Priority *</Label>
            <Select
              value={form.watch("priority")}
              onValueChange={(value: any) => form.setValue("priority", value)}
            >
              <SelectTrigger>
                <SelectValue />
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
            <Label htmlFor="due_date">Due Date</Label>
            <Input
              id="due_date"
              type="datetime-local"
              {...form.register("due_date")}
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
              {loading ? "Creating..." : "Create Request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}



