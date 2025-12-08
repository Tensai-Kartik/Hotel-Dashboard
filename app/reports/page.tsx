"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts"
import { format, subWeeks, subMonths, startOfMonth, endOfMonth } from "date-fns"

const COLORS = ['#d97706', '#059669', '#dc2626', '#2563eb', '#7c3aed']

// Shape we expect from `bookings` table for reports
type ReportBooking = {
  checkin: string
  checkout: string | null
  no_of_rooms: number | null
  room_type: string | null
  how_did_you_hear_about_us?: string | null
}

export default function ReportsPage() {
  const [revenueData, setRevenueData] = useState<any[]>([])
  const [occupancyData, setOccupancyData] = useState<any[]>([])
  const [channelData, setChannelData] = useState<any[]>([])
  const [period, setPeriod] = useState<"month" | "week">("month")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadReports()
  }, [period])

  const loadReports = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      // 1) Date range based on selected period
      const startDate =
        period === "month"
          ? format(startOfMonth(subMonths(new Date(), 5)), "yyyy-MM-dd")
          : format(subWeeks(new Date(), 7), "yyyy-MM-dd")
      const endDate = format(endOfMonth(new Date()), "yyyy-MM-dd")

      // 2) Load bookings using ONLY existing columns
      const { data, error } = await supabase
        .from("bookings")
        .select("checkin, checkout, no_of_rooms, room_type, how_did_you_hear_about_us")
        .gte("checkin", startDate)
        .lte("checkin", endDate)

      if (error) throw error

      const bookings = (data || []) as ReportBooking[]

      // ---------- Revenue-like metric (room-nights) ----------
      // Since we don't have amount columns, we approximate "revenue" as
      // total room-nights per day/month.
      const revenueMap = new Map<string, number>()
      const MS_PER_DAY = 1000 * 60 * 60 * 24

      bookings.forEach((booking) => {
        if (!booking.checkin) return

        const checkinDate = new Date(booking.checkin)
        const checkoutDate = booking.checkout ? new Date(booking.checkout) : checkinDate
        const nights =
          Math.max(1, Math.ceil((checkoutDate.getTime() - checkinDate.getTime()) / MS_PER_DAY)) ||
          1
        const rooms = booking.no_of_rooms ?? 1
        const value = nights * rooms

        const key =
          period === "month"
            ? format(checkinDate, "MMM yyyy")
            : format(checkinDate, "MMM dd")

        revenueMap.set(key, (revenueMap.get(key) || 0) + value)
      })

      const revenue = Array.from(revenueMap.entries())
        .map(([date, value]) => ({ date, revenue: value }))
        .sort((a, b) => a.date.localeCompare(b.date))

      setRevenueData(revenue)

      // ---------- Occupancy data ----------
      const { data: rooms } = await supabase.from("rooms").select("id")
      const totalRooms = rooms?.length || 1

      const occupancyMap = new Map<string, { occupied: number; total: number }>()

      bookings.forEach((booking) => {
        if (!booking.checkin) return

        const checkinDate = new Date(booking.checkin)
        const checkoutDate = booking.checkout ? new Date(booking.checkout) : checkinDate
        const days =
          Math.max(
            1,
            Math.ceil((checkoutDate.getTime() - checkinDate.getTime()) / MS_PER_DAY)
          ) || 1
        const roomsBooked = booking.no_of_rooms ?? 1

        for (let i = 0; i < days; i++) {
          const date = new Date(checkinDate)
          date.setDate(date.getDate() + i)

          const key =
            period === "month"
              ? format(date, "MMM yyyy")
              : format(date, "MMM dd")

          const existing = occupancyMap.get(key) || { occupied: 0, total: totalRooms }
          existing.occupied += roomsBooked
          occupancyMap.set(key, existing)
        }
      })

      const occupancy = Array.from(occupancyMap.entries())
        .map(([date, data]) => ({
          date,
          occupied: Math.min(data.occupied, totalRooms),
          available: Math.max(0, totalRooms - data.occupied),
          occupancy_rate: Math.round((data.occupied / data.total) * 100),
        }))
        .sort((a, b) => a.date.localeCompare(b.date))

      setOccupancyData(occupancy)

      // ---------- Channel data (how_did_you_hear_about_us) ----------
      const channelMap = new Map<string, number>()
      bookings.forEach((booking) => {
        const source = booking.how_did_you_hear_about_us || "other"
        channelMap.set(source, (channelMap.get(source) || 0) + 1)
      })

      const channels = Array.from(channelMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)

      setChannelData(channels)

      setLoading(false)
    } catch (error) {
      logError("REPORTS_LOAD_ERROR", error, { function: "loadReports" })
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground">
          Revenue-like metrics, occupancy, and booking channels
        </p>
      </div>

      {/* Revenue / room-nights */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Booking Volume (Room-Nights)</CardTitle>
              <CardDescription>Based on check-in dates and room counts</CardDescription>
            </div>
            <Tabs value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
              <TabsList>
                <TabsTrigger value="month">Month</TabsTrigger>
                <TabsTrigger value="week">Week</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : revenueData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No booking data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip
                  formatter={(value: number) => [
                    `${value.toLocaleString()} room-nights`,
                    "Value",
                  ]}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* ABV-like chart using same metric */}
        <Card>
          <CardHeader>
            <CardTitle>Average Booking Value</CardTitle>
            <CardDescription>
              Approximate value (room-nights) per period
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : revenueData.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip
                    formatter={(value: number) => [
                      `${value.toLocaleString()} room-nights`,
                      "Value",
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(var(--primary))"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Occupancy */}
        <Card>
          <CardHeader>
            <CardTitle>Occupancy Rate</CardTitle>
            <CardDescription>Room occupancy percentage over time</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : occupancyData.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={occupancyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip
                    formatter={(value: number) => [`${value}%`, "Occupancy"]}
                  />
                  <Bar dataKey="occupancy_rate" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Channels */}
      <Card>
        <CardHeader>
          <CardTitle>Booking Channels</CardTitle>
          <CardDescription>Based on “How did you hear about us?” field</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : channelData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No channel data available
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={channelData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    dataKey="value"
                  >
                    {channelData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {channelData.map((channel, index) => (
                  <div
                    key={channel.name}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      <span className="font-medium">{channel.name}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {channel.value} bookings
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
