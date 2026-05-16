"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Bed, Calendar, Clock } from "lucide-react"

interface DashboardStatsProps {
  availableRooms: number
  totalRooms: number
  todaysCheckIns: number
  todaysCheckOuts: number
  pendingBookings: number
}

export function DashboardStats({
  availableRooms,
  totalRooms,
  todaysCheckIns,
  todaysCheckOuts,
  pendingBookings,
}: DashboardStatsProps) {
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



