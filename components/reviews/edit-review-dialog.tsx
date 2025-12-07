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
import type { Review } from "@/types"
import { Star } from "lucide-react"

const reviewSchema = z.object({
  guest_name: z.string().min(1, "Guest name is required"),
  guest_email: z.string().email("Invalid email").optional().or(z.literal("")),
  rating: z.coerce.number().min(1).max(5),
  body: z.string().min(1, "Review text is required"),
  status: z.enum(['visible', 'hidden', 'archived']),
  is_featured: z.boolean(),
  reply_text: z.string().optional(),
})

type ReviewFormData = z.infer<typeof reviewSchema>

interface EditReviewDialogProps {
  review: Review
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function EditReviewDialog({
  review,
  open,
  onOpenChange,
  onSuccess,
}: EditReviewDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [hoverRating, setHoverRating] = useState(0)

  const form = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      guest_name: review.guest_name,
      guest_email: review.guest_email || "",
      rating: review.rating,
      body: review.body,
      status: review.status,
      is_featured: review.is_featured,
      reply_text: review.reply_text || "",
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        guest_name: review.guest_name,
        guest_email: review.guest_email || "",
        rating: review.rating,
        body: review.body,
        status: review.status,
        is_featured: review.is_featured,
        reply_text: review.reply_text || "",
      })
    }
  }, [open, review, form])

  const onSubmit = async (data: ReviewFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('reviews')
        .update({
          guest_name: data.guest_name,
          guest_email: data.guest_email || null,
          rating: data.rating,
          body: data.body,
          status: data.status,
          is_featured: data.is_featured,
          reply_text: data.reply_text || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', review.id)

      if (error) throw error
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('EDIT_REVIEW_ERROR', error, {
        function: 'onSubmit',
        reviewId: review.id,
      })
      toast({
        title: "Error",
        description: "Failed to update review. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const rating = form.watch("rating")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Review</DialogTitle>
          <DialogDescription>
            Update review information and visibility.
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
          </div>
          <div>
            <Label htmlFor="body">Review Text *</Label>
            <textarea
              id="body"
              {...form.register("body")}
              className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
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
                  <SelectItem value="visible">Visible</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 pt-8">
              <input
                type="checkbox"
                id="is_featured"
                {...form.register("is_featured")}
                className="h-4 w-4"
              />
              <Label htmlFor="is_featured">Featured Review</Label>
            </div>
          </div>
          <div>
            <Label htmlFor="reply_text">Reply Text</Label>
            <textarea
              id="reply_text"
              {...form.register("reply_text")}
              className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Enter reply to this review..."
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
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}



