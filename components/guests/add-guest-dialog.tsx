"use client"

import { useState } from "react"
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

const guestSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().min(1, "Phone number is required"),
  address: z.string().optional(),
  best_time_to_contact: z.string().optional(),
})

type GuestFormData = z.infer<typeof guestSchema>

interface AddGuestDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddGuestDialog({ open, onOpenChange, onSuccess }: AddGuestDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const form = useForm<GuestFormData>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      address: "",
      best_time_to_contact: "",
    },
  })

  const onSubmit = async (data: GuestFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('guests')
        .insert({
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email || null,
          phone: data.phone,
          address: data.address || null,
          best_time_to_contact: data.best_time_to_contact || null,
          image_url: imageUrl,
        })

      if (error) throw error

      form.reset()
      setImageUrl(null)
      onSuccess()
      onOpenChange(false)
      toast({
        title: "Success",
        description: "Guest added successfully.",
      })
    } catch (error) {
      logError('ADD_GUEST_ERROR', error, {
        function: 'onSubmit',
        formData: data,
      })
      toast({
        title: "Error",
        description: "Failed to add guest. Please try again.",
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
          <DialogTitle>Add Guest</DialogTitle>
          <DialogDescription>
            Add a new guest to the system. All fields marked with * are required.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="first_name">First Name *</Label>
              <Input
                id="first_name"
                {...form.register("first_name")}
                placeholder="John"
              />
              {form.formState.errors.first_name && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.first_name.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="last_name">Last Name *</Label>
              <Input
                id="last_name"
                {...form.register("last_name")}
                placeholder="Doe"
              />
              {form.formState.errors.last_name && (
                <p className="text-xs text-destructive mt-1">
                  {form.formState.errors.last_name.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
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

          <div>
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              {...form.register("address")}
              placeholder="123 Main St, City, Country"
            />
          </div>

          <div>
            <Label htmlFor="best_time_to_contact">Best Time to Contact</Label>
            <Input
              id="best_time_to_contact"
              {...form.register("best_time_to_contact")}
              placeholder="e.g., Morning, Afternoon, Evening"
            />
          </div>

          <ImageUpload
            value={imageUrl}
            onChange={setImageUrl}
            bucket="guest-images"
            label="Profile Picture"
            disabled={loading}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                form.reset()
                setImageUrl(null)
                onOpenChange(false)
              }}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Adding..." : "Add Guest"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

