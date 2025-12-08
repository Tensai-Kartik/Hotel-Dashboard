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
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { ImageUpload } from "@/components/ui/image-upload"
import type { Staff } from "@/types"

const staffSchema = z.object({
  full_name: z.string().min(1, "Full name is required"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().optional(),
  role: z.string().min(1, "Role is required"),
  is_active: z.boolean(),
})

type StaffFormData = z.infer<typeof staffSchema>

interface EditStaffDialogProps {
  staff: Staff
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function EditStaffDialog({ staff, open, onOpenChange, onSuccess }: EditStaffDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(staff.image_url || null)

  const form = useForm<StaffFormData>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      full_name: staff.full_name,
      email: staff.email || "",
      phone: staff.phone || "",
      role: staff.role || "",
      is_active: staff.is_active,
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        full_name: staff.full_name,
        email: staff.email || "",
        phone: staff.phone || "",
        role: staff.role || "",
        is_active: staff.is_active,
      })
      setImageUrl(staff.image_url || null)
    }
  }, [open, staff, form])

  const onSubmit = async (data: StaffFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('staff')
        .update({
          full_name: data.full_name,
          email: data.email || null,
          phone: data.phone || null,
          role: data.role,
          image_url: imageUrl,
          is_active: data.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', staff.id)

      if (error) throw error
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('EDIT_STAFF_ERROR', error, { function: 'onSubmit', staffId: staff.id })
      toast({
        title: "Error",
        description: "Failed to update staff member. Please try again.",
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
          <DialogTitle>Edit Staff Member</DialogTitle>
          <DialogDescription>
            Update staff member information.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" {...form.register("full_name")} />
          </div>
          <div>
            <Label htmlFor="role">Role *</Label>
            <Input id="role" {...form.register("role")} />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...form.register("email")} />
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" {...form.register("phone")} />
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
          <ImageUpload
            value={imageUrl}
            onChange={setImageUrl}
            bucket="staff-images"
            label="Profile Picture"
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



