"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useUserDemo } from "@/hooks/use-user-demo"
import { useRealtime } from "@/lib/use-realtime"

// Refresh interval for live updates (30 seconds)

export function RoomStatus() {
  const { isDemo } = useUserDemo()
  const [roomTypes, setRoomTypes] = useState<any[]>([])

  useEffect(() => {
    loadRoomTypes()
    // Refresh every 30 seconds to get live updates
    const interval = setInterval(loadRoomTypes, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadRoomTypes = async () => {
    try {
      const supabase = createClient()
      const { data: types, error: typesError } = await supabase
        .from('room_types')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (typesError) throw typesError

      // Get room counts for each type - always use live data
      const typesWithCounts = await Promise.all(
        (types || []).map(async (type) => {
          const { data: rooms } = await supabase
            .from('rooms')
            .select('id, status')
            .eq('room_type_id', type.id)

          const total = rooms?.length || 0
          const occupied = rooms?.filter(r => r.status === 'occupied').length || 0

          return {
            ...type,
            total,
            occupied,
            available: total - occupied,
          }
        })
      )

      setRoomTypes(typesWithCounts)
    } catch (error) {
      logError('ROOM_STATUS_LOAD_ERROR', error, { function: 'loadRoomTypes' })
      // On error, try mock data only if in demo mode
      if (isDemo) {
        const mockData = generateMockData()
        const typesWithCounts = mockData.roomTypes.map((type: any) => {
          const roomsForType = mockData.rooms.filter((r: any) => r.room_type_id === type.id)
          const total = roomsForType.length
          const occupied = roomsForType.filter((r: any) => r.status === 'occupied').length
          return {
            ...type,
            total,
            occupied,
            available: total - occupied,
          }
        })
        setRoomTypes(typesWithCounts)
      }
    }
  }

  useEffect(() => {
    loadRoomTypes()
    // Refresh every 30 seconds to get live updates
    const interval = setInterval(loadRoomTypes, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Room Status</CardTitle>
        <CardDescription>Current room availability by type</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {roomTypes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No room types found</div>
          ) : (
            roomTypes.map((type) => (
              <div key={type.id} className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium">{type.name}</h3>
                  <span className="text-sm text-muted-foreground">
                    ₹{type.base_price}/day
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-green-600">
                    {type.available} available
                  </span>
                  <span className="text-muted-foreground">
                    {type.occupied} occupied
                  </span>
                  <span className="text-muted-foreground">
                    {type.total} total
                  </span>
                </div>
                <div className="mt-2 w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${type.total > 0 ? (type.occupied / type.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}



