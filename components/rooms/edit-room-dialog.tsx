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
import { ImageUpload } from "@/components/ui/image-upload"

const roomSchema = z.object({
  room_number: z.string().min(1, "Room number is required"),
  room_type_id: z.string().min(1, "Room type is required"),
  floor: z.string().optional(),
  status: z.enum(['available', 'occupied', 'maintenance', 'dirty']),
})

type RoomFormData = z.infer<typeof roomSchema>

interface EditRoomDialogProps {
  room: any
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function EditRoomDialog({ room, open, onOpenChange, onSuccess }: EditRoomDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [roomTypes, setRoomTypes] = useState<any[]>([])
  const [imageUrl, setImageUrl] = useState<string | null>(room?.image_url || null)

  const form = useForm<RoomFormData>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      room_number: room?.room_number || "",
      room_type_id: room?.room_type_id || "",
      floor: room?.floor || "",
      status: room?.status || 'available',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        room_number: room?.room_number || "",
        room_type_id: room?.room_type_id || "",
        floor: room?.floor || "",
        status: room?.status || 'available',
      })
      setImageUrl(room?.image_url || null)
      const loadRoomTypes = async () => {
        try {
          const supabase = createClient()
          const { data, error } = await supabase
            .from('room_types')
            .select('*')
            .order('name')

          if (error) throw error
          setRoomTypes(data || [])
        } catch (error) {
          logError('EDIT_ROOM_ROOM_TYPES_ERROR', error, { function: 'loadRoomTypes' })
        }
      }
      loadRoomTypes()
    }
  }, [open, room, form])

  const onSubmit = async (data: RoomFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('rooms')
        .update({
          room_number: data.room_number,
          room_type_id: data.room_type_id,
          floor: data.floor || null,
          status: data.status,
          image_url: imageUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', room.id)

      if (error) throw error
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('EDIT_ROOM_ERROR', error, { function: 'onSubmit', roomId: room.id })
      toast({
        title: "Error",
        description: "Failed to update room. Please try again.",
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
          <DialogTitle>Edit Room</DialogTitle>
          <DialogDescription>Update room information.</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="room_number">Room Number *</Label>
            <Input id="room_number" {...form.register("room_number")} />
          </div>
          <div>
            <Label htmlFor="room_type_id">Room Type *</Label>
            <Select
              value={form.watch("room_type_id")}
              onValueChange={(value) => form.setValue("room_type_id", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select room type" />
              </SelectTrigger>
              <SelectContent>
                {roomTypes.map((rt) => (
                  <SelectItem key={rt.id} value={rt.id}>
                    {rt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="floor">Floor</Label>
            <Input id="floor" {...form.register("floor")} />
          </div>
          <div>
            <Label htmlFor="status">Status *</Label>
            <Select
              value={form.watch("status")}
              onValueChange={(value: any) => form.setValue("status", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="occupied">Occupied</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="dirty">Dirty</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <ImageUpload
            value={imageUrl}
            onChange={setImageUrl}
            bucket="room-images"
            label="Room Image"
            disabled={loading}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}



