"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import type { Payment } from "@/types"
import { formatCurrency } from "@/lib/pricing"
import { format } from "date-fns"
import { isDemoMode } from "@/lib/demo-mode"

interface DeletePaymentDialogProps {
  payment: Payment
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function DeletePaymentDialog({ payment, open, onOpenChange, onSuccess }: DeletePaymentDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    try {
      setLoading(true)

      if (isDemoMode()) {
        toast({
          title: "Demo Mode",
          description: "Payment deleted (demo mode - not saved)",
        })
        onSuccess()
        onOpenChange(false)
        return
      }

      const supabase = createClient()

      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', payment.id)

      if (error) throw error

      toast({
        title: "Success",
        description: "Payment has been deleted successfully.",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      logError('PAYMENT_DELETE_ERROR', error, { function: 'handleDelete', paymentId: payment.id })
      toast({
        title: "Error",
        description: "Failed to delete payment. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const guest = (payment as any).guest
  const guestName = guest 
    ? `${guest.first_name || ''} ${guest.last_name || ''}`.trim()
    : 'Unknown Guest'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-destructive">⚠️ Warning: Delete Payment</DialogTitle>
          <DialogDescription className="text-base">
            You are about to permanently delete this payment record. 
            This action cannot be undone and will remove the payment from the system.
            <br /><br />
            Please confirm that you want to proceed with this deletion.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Guest:</span>
              <span className="text-sm font-medium">{guestName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Amount:</span>
              <span className="text-sm font-medium">{formatCurrency(payment.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Method:</span>
              <span className="text-sm font-medium">{payment.payment_method.toUpperCase()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Date:</span>
              <span className="text-sm font-medium">
                {format(new Date(payment.payment_date), 'MMM dd, yyyy')}
              </span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading}>
            {loading ? "Deleting..." : "Delete Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

