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
import { Star } from "lucide-react"

const reviewSchema = z.object({
  guest_name: z.string().min(1, "Guest name is required"),
  guest_email: z.string().email("Invalid email").optional().or(z.literal("")),
  rating: z.coerce.number().min(1).max(5),
  body: z.string().min(1, "Review text is required"),
  room_type: z.string().optional(),
  source: z.enum(['website', 'google', 'manual', 'other']),
})

type ReviewFormData = z.infer<typeof reviewSchema>

interface AddReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddReviewDialog({ open, onOpenChange, onSuccess }: AddReviewDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [hoverRating, setHoverRating] = useState(0)

  const form = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      guest_name: "",
      guest_email: "",
      rating: 5,
      body: "",
      room_type: "",
      source: 'manual',
    },
  })

  const onSubmit = async (data: ReviewFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('reviews')
        .insert({
          guest_name: data.guest_name,
          guest_email: data.guest_email || null,
          rating: data.rating,
          body: data.body,
          room_type: data.room_type || null,
          source: data.source,
          status: 'visible',
          is_featured: false,
        })

      if (error) throw error
      onSuccess()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      logError('ADD_REVIEW_ERROR', error, { function: 'onSubmit', formData: data })
      toast({
        title: "Error",
        description: "Failed to add review. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const rating = form.watch("rating")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Review</DialogTitle>
          <DialogDescription>
            Add a new guest review manually.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="guest_name">Guest Name *</Label>
            <Input id="guest_name" {...form.register("guest_name")} />
          </div>
          <div>
            <Label htmlFor="guest_email">Guest Email</Label>
            <Input id="guest_email" type="email" {...form.register("guest_email")} />
          </div>
          <div>
            <Label>Rating *</Label>
            <div className="flex gap-1 mt-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-6 w-6 cursor-pointer ${
                    star <= (hoverRating || rating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => form.setValue("rating", star)}
                />
              ))}
            </div>
            <input type="hidden" {...form.register("rating")} />
          </div>
          <div>
            <Label htmlFor="body">Review Text *</Label>
            <textarea
              id="body"
              {...form.register("body")}
              className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Enter review text..."
            />
            {form.formState.errors.body && (
              <p className="text-xs text-destructive mt-1">
                {form.formState.errors.body.message}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="room_type">Room Type</Label>
            <Input id="room_type" {...form.register("room_type")} />
          </div>
          <div>
            <Label htmlFor="source">Source *</Label>
            <Select
              value={form.watch("source")}
              onValueChange={(value: any) => form.setValue("source", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="website">Website</SelectItem>
                <SelectItem value="google">Google</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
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
              {loading ? "Adding..." : "Add Review"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}



