'use client'

import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { logError } from "@/lib/utils"
import { useState } from "react"

export function SyncButton() {
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSync = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/bookings/sync-sheets')
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to sync data')
      }

      const result = await response.json()
      
      toast({
        title: "Success",
        description: result.message || "Data synced successfully",
      })

    } catch (error: unknown) {
      logError('SYNC_BUTTON_ERROR', error, { function: 'handleSync' })

      const message =
        error instanceof Error
          ? error.message
          : "Failed to sync data. Please try again."

      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button onClick={handleSync} disabled={loading}>
      {loading ? 'Syncing...' : 'Sync with Google Sheets'}
    </Button>
  )
}
