"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import type { Staff } from "@/types"
import { format } from "date-fns"

interface AttendanceDialogProps {
  staff: Staff
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AttendanceDialog({ staff, open, onOpenChange }: AttendanceDialogProps) {
  const [attendance, setAttendance] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (open) {
      loadAttendance()
    }
  }, [open, staff])

  const loadAttendance = async () => {
    try {
      setLoading(true)
      const supabase = createClient()
      const { data, error } = await supabase
        .from('staff_attendance')
        .select('*')
        .eq('staff_id', staff.id)
        .order('date', { ascending: false })
        .limit(30)

      if (error) throw error
      setAttendance(data || [])
    } catch (error) {
      logError('ATTENDANCE_LOAD_ERROR', error, { function: 'loadAttendance', staffId: staff.id })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Attendance - {staff.full_name}</DialogTitle>
          <DialogDescription>
            View attendance history for the last 30 days
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : attendance.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No attendance records found</div>
        ) : (
          <div className="space-y-2">
            {attendance.map((record) => (
              <div key={record.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-medium">{format(new Date(record.date), 'MMM dd, yyyy')}</div>
                  <div className="text-sm text-muted-foreground">
                    {record.check_in_time && record.check_out_time && (
                      `${record.check_in_time} - ${record.check_out_time}`
                    )}
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm ${
                  record.status === 'present' ? 'bg-green-500 text-white dark:bg-green-600' :
                  record.status === 'leave' ? 'bg-blue-500 text-white dark:bg-blue-600' :
                  'bg-red-500 text-white dark:bg-red-600'
                }`}>
                  {record.status}
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}



