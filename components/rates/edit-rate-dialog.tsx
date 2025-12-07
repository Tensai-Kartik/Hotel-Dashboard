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
import type { Rate } from "@/types"

const rateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  rate_type: z.enum(['room', 'service', 'package', 'other']),
  room_type_id: z.string().optional(),
  price: z.coerce.number().min(0),
  currency: z.string().default('USD'),
  is_active: z.boolean().default(true),
  description: z.string().optional(),
})

type RateFormData = z.infer<typeof rateSchema>

interface EditRateDialogProps {
  rate: Rate
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function EditRateDialog({ rate, open, onOpenChange, onSuccess }: EditRateDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [roomTypes, setRoomTypes] = useState<any[]>([])

  const form = useForm<RateFormData>({
    resolver: zodResolver(rateSchema),
    defaultValues: {
      name: rate.name,
      rate_type: rate.rate_type,
      room_type_id: rate.room_type_id || "",
      price: rate.price,
      currency: rate.currency,
      is_active: rate.is_active,
      description: rate.description || "",
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: rate.name,
        rate_type: rate.rate_type,
        room_type_id: rate.room_type_id || "",
        price: rate.price,
        currency: rate.currency,
        is_active: rate.is_active,
        description: rate.description || "",
      })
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
          logError('EDIT_RATE_ROOM_TYPES_ERROR', error, { function: 'loadRoomTypes' })
        }
      }
      loadRoomTypes()
    }
  }, [open, rate, form])

  const onSubmit = async (data: RateFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('rates')
        .update({
          name: data.name,
          rate_type: data.rate_type,
          room_type_id: data.room_type_id || null,
          price: data.price,
          currency: data.currency,
          is_active: data.is_active,
          description: data.description || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', rate.id)

      if (error) throw error
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('EDIT_RATE_ERROR', error, { function: 'onSubmit', rateId: rate.id })
      toast({
        title: "Error",
        description: "Failed to update rate. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const rateType = form.watch("rate_type")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Rate</DialogTitle>
          <DialogDescription>Update rate information.</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="name">Name *</Label>
            <Input id="name" {...form.register("name")} />
          </div>
          <div>
            <Label htmlFor="rate_type">Rate Type *</Label>
            <Select
              value={form.watch("rate_type")}
              onValueChange={(value: any) => form.setValue("rate_type", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="room">Room</SelectItem>
                <SelectItem value="service">Service</SelectItem>
                <SelectItem value="package">Package</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {rateType === 'room' && (
            <div>
              <Label htmlFor="room_type_id">Room Type</Label>
              <Select
                value={form.watch("room_type_id") || ""}
                onValueChange={(value) => form.setValue("room_type_id", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select room type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {roomTypes.map((rt) => (
                    <SelectItem key={rt.id} value={rt.id}>
                      {rt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="price">Price *</Label>
              <Input id="price" type="number" step="0.01" {...form.register("price")} />
            </div>
            <div>
              <Label htmlFor="currency">Currency *</Label>
              <Input id="currency" {...form.register("currency")} />
            </div>
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Input id="description" {...form.register("description")} />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              {...form.register("is_active")}
              className="h-4 w-4"
            />
            <Label htmlFor="is_active">Active</Label>
          </div>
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



