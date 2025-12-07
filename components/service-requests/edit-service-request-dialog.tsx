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
import type { ServiceRequest } from "@/types"

const requestSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  status: z.enum(['open', 'in_progress', 'completed', 'cancelled']),
  staff_id: z.string().optional(),
  due_date: z.string().optional(),
})

type RequestFormData = z.infer<typeof requestSchema>

interface EditServiceRequestDialogProps {
  request: ServiceRequest
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function EditServiceRequestDialog({
  request,
  open,
  onOpenChange,
  onSuccess,
}: EditServiceRequestDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [staff, setStaff] = useState<any[]>([])

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      title: request.title,
      description: request.description || "",
      priority: request.priority,
      status: request.status,
      staff_id: request.staff_id || "",
      due_date: request.due_date
        ? new Date(request.due_date).toISOString().slice(0, 16)
        : "",
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        title: request.title,
        description: request.description || "",
        priority: request.priority,
        status: request.status,
        staff_id: request.staff_id || "",
        due_date: request.due_date
          ? new Date(request.due_date).toISOString().slice(0, 16)
          : "",
      })
      const loadStaff = async () => {
        try {
          const supabase = createClient()
          const { data, error } = await supabase
            .from('staff')
            .select('id, full_name')
            .eq('is_active', true)
            .order('full_name')

          if (error) throw error
          setStaff(data || [])
        } catch (error) {
          logError('EDIT_SERVICE_REQUEST_STAFF_ERROR', error, { function: 'loadStaff' })
        }
      }
      loadStaff()
    }
  }, [open, request, form])

  const onSubmit = async (data: RequestFormData) => {
    try {
      setLoading(true)
      const supabase = createClient()

      const { error } = await supabase
        .from('service_requests')
        .update({
          title: data.title,
          description: data.description || null,
          priority: data.priority,
          status: data.status,
          staff_id: data.staff_id || null,
          due_date: data.due_date || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', request.id)

      if (error) throw error
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('EDIT_SERVICE_REQUEST_ERROR', error, {
        function: 'onSubmit',
        requestId: request.id,
      })
      toast({
        title: "Error",
        description: "Failed to update service request. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Service Request</DialogTitle>
          <DialogDescription>
            Update service request information and assign staff.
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
          <div className="grid grid-cols-2 gap-4">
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
              <Label htmlFor="status">Status *</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(value: any) => form.setValue("status", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="staff_id">Assign To</Label>
            <Select
              value={form.watch("staff_id") || ""}
              onValueChange={(value) => form.setValue("staff_id", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select staff (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Unassigned</SelectItem>
                {staff.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.full_name}
                  </SelectItem>
                ))}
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
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}



