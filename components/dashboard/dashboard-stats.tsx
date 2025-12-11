"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Bed, Calendar, Clock } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { format } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useUserDemo } from "@/hooks/use-user-demo"

interface DashboardStatsProps {
  availableRooms: number
  totalRooms: number
  todaysCheckIns: number
  todaysCheckOuts: number
  pendingBookings: number
}

export function DashboardStats({
  availableRooms: initialAvailableRooms,
  totalRooms: initialTotalRooms,
  todaysCheckIns: initialTodaysCheckIns,
  todaysCheckOuts: initialTodaysCheckOuts,
  pendingBookings: initialPendingBookings,
}: DashboardStatsProps) {
  const { isDemo } = useUserDemo()
  const [availableRooms, setAvailableRooms] = useState(initialAvailableRooms)
  const [totalRooms, setTotalRooms] = useState(initialTotalRooms)
  const [todaysCheckIns, setTodaysCheckIns] = useState(initialTodaysCheckIns)
  const [todaysCheckOuts, setTodaysCheckOuts] = useState(initialTodaysCheckOuts)
  const [pendingBookings, setPendingBookings] = useState(initialPendingBookings)

  useEffect(() => {
    // If server-side data is 0, try to load client-side (for demo mode or no session)
    if (initialTotalRooms === 0 && initialTodaysCheckIns === 0) {
      loadStats()
    }
  }, [])

  const loadStats = async () => {
    try {
      if (isDemo) {
        const mockData = generateMockData()
        const rooms = mockData.rooms as any[]
        const bookings = mockData.bookings as any[]
        
        const today = format(new Date(), 'yyyy-MM-dd')
        
        setTotalRooms(rooms.length)
        setAvailableRooms(rooms.filter(r => r.status === 'available').length)
        setTodaysCheckIns(bookings.filter((b: any) => 
          b.checkin === today && ['confirmed', 'checked_in'].includes(b.status)
        ).length)
        setTodaysCheckOuts(bookings.filter((b: any) => 
          b.checkout === today && b.status === 'checked_in'
        ).length)
        setPendingBookings(bookings.filter((b: any) => b.status === 'pending').length)
        return
      }

      const supabase = createClient()
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const [roomsResult, checkInsResult, checkOutsResult, bookingsResult] = await Promise.all([
        supabase.from('rooms').select('id, status'),
        supabase
          .from('bookings')
          .select('id')
          .eq('checkin', format(today, 'yyyy-MM-dd'))
          .in('status', ['confirmed', 'checked_in']),
        supabase
          .from('bookings')
          .select('id')
          .eq('checkout', format(today, 'yyyy-MM-dd'))
          .in('status', ['checked_in']),
        supabase
          .from('bookings')
          .select('id')
          .eq('status', 'pending'),
      ])

      setTotalRooms(roomsResult.data?.length || 0)
      setAvailableRooms(roomsResult.data?.filter(r => r.status === 'available').length || 0)
      setTodaysCheckIns(checkInsResult.data?.length || 0)
      setTodaysCheckOuts(checkOutsResult.data?.length || 0)
      setPendingBookings(bookingsResult.data?.length || 0)
    } catch (error) {
      // Use initial values if loading fails
      console.error('Failed to load dashboard stats:', error)
    }
  }
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Rooms Available</CardTitle>
          <Bed className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{availableRooms}</div>
          <p className="text-xs text-muted-foreground">
            out of {totalRooms} total rooms
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Today's Check-ins</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{todaysCheckIns}</div>
          <p className="text-xs text-muted-foreground">
            guests arriving today
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Today's Check-outs</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{todaysCheckOuts}</div>
          <p className="text-xs text-muted-foreground">
            guests departing today
          </p>
        </CardContent>
      </Card>

      <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => {
        // This will be handled by BookingRequests component
      }}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Booking Requests</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{pendingBookings}</div>
          <p className="text-xs text-muted-foreground">
            pending approval
          </p>
        </CardContent>
      </Card>
    </div>
  )
}



