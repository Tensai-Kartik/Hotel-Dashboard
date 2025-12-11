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
import { format, subWeeks, subMonths, subYears, startOfMonth, endOfMonth, startOfYear } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useUserDemo } from "@/hooks/use-user-demo"
import type { Booking, Payment } from "@/types"

const COLORS = ["#d97706", "#059669", "#dc2626", "#2563eb", "#7c3aed"]

export default function ReportsPage() {
  const { isDemo } = useUserDemo()
  const [revenueData, setRevenueData] = useState<any[]>([])
  const [occupancyData, setOccupancyData] = useState<any[]>([])
  const [channelData, setChannelData] = useState<any[]>([])
  const [paymentMethodData, setPaymentMethodData] = useState<any[]>([])
  const [roomTypeData, setRoomTypeData] = useState<any[]>([])
  const [period, setPeriod] = useState<"month" | "week" | "year">("month")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void loadReports()
  }, [period])

  const loadReports = async () => {
    try {
      setLoading(true)

      const supabase = createClient()

      const startDate =
        period === "month"
          ? format(startOfMonth(subMonths(new Date(), 5)), "yyyy-MM-dd")
          : period === "year"
          ? format(startOfYear(subYears(new Date(), 1)), "yyyy-MM-dd")
          : format(subWeeks(new Date(), 7), "yyyy-MM-dd")
      const endDate = period === "year"
        ? format(endOfMonth(new Date()), "yyyy-MM-dd")
        : format(endOfMonth(new Date()), "yyyy-MM-dd")

      const { data: bookingsData, error: bookingsError } = await supabase
        .from("bookings")
        .select(
          `
          *,
          room_type:room_types(name),
          guest:guests(*)
        `
        )
        .gte("checkin", startDate)
        .lte("checkin", endDate)

      if (bookingsError) throw bookingsError

      const { data: paymentsData } = await supabase
        .from("payments")
        .select("*")
        .gte("payment_date", startDate)

      const { data: roomTypesData } = await supabase.from("room_types").select("*")

      const bookings = (bookingsData || []) as Booking[]
      const payments = (paymentsData || []) as Payment[]
      const roomTypes = roomTypesData || []

      // If no data and in demo mode, use mock data
      if ((bookings.length === 0 && payments.length === 0) && isDemo) {
        const mockData = generateMockData()
        await processAnalyticsData(mockData.bookings as Booking[], mockData.payments as Payment[], mockData.roomTypes)
      } else {
        await processAnalyticsData(bookings, payments, roomTypes)
      }
    } catch (error) {
      logError("REPORTS_LOAD_ERROR", error, { function: "loadReports" })
      // If error and in demo mode, use mock data
      if (isDemo) {
        const mockData = generateMockData()
        await processAnalyticsData(mockData.bookings as Booking[], mockData.payments as Payment[], mockData.roomTypes)
      }
      setLoading(false)
    }
  }

  const processAnalyticsData = async (
    bookings: Booking[],
    payments: Payment[],
    roomTypes: any[]
  ) => {
    const MS_PER_DAY = 1000 * 60 * 60 * 24

    // ----- Total rooms -----
    let totalRooms = 12
    if (!isDemo) {
      const supabase = createClient()
      const { data: rooms } = await supabase.from("rooms").select("id")
      totalRooms = rooms?.length || 12
    } else {
      totalRooms = 12
    }

    // ----- Revenue (amount_total) -----
    const revenueMap = new Map<string, number>()
    bookings.forEach((booking) => {
      if (!booking.checkin) return
      const checkinDate = new Date(booking.checkin)
      const key =
        period === "month"
          ? format(checkinDate, "MMM yyyy")
          : period === "year"
          ? format(checkinDate, "MMM yyyy")
          : format(checkinDate, "MMM dd")
      revenueMap.set(key, (revenueMap.get(key) || 0) + (booking.amount_total || 0))
    })
    const revenue = Array.from(revenueMap.entries())
      .map(([date, value]) => ({ date, revenue: value }))
      .sort((a, b) => a.date.localeCompare(b.date))
    setRevenueData(revenue)

    // ----- Occupancy -----
    const occupancyMap = new Map<string, { occupied: number; total: number }>()
    bookings.forEach((booking) => {
      if (!booking.checkin) return

      const checkinDate = new Date(booking.checkin)
      const checkoutDate = booking.checkout ? new Date(booking.checkout) : checkinDate
      const nights = Math.max(
        1,
        Math.ceil((checkoutDate.getTime() - checkinDate.getTime()) / MS_PER_DAY)
      )
      const roomsBooked = booking.number_of_rooms || 1

      for (let i = 0; i < nights; i++) {
        const date = new Date(checkinDate)
        date.setDate(date.getDate() + i)
        const key =
          period === "month"
            ? format(date, "MMM yyyy")
            : period === "year"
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
        occupied: Math.min(data.occupied, data.total),
        available: Math.max(0, data.total - data.occupied),
        occupancy_rate: Math.round((data.occupied / data.total) * 100),
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
    setOccupancyData(occupancy)

    // ----- Channels (source) -----
    const channelMap = new Map<string, number>()
    bookings.forEach((booking) => {
      const source = booking.source || "other"
      channelMap.set(source, (channelMap.get(source) || 0) + 1)
    })
    const channels = Array.from(channelMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
    setChannelData(channels)

    // ----- Payment methods -----
    const paymentMethodMap = new Map<string, { count: number; total: number }>()
    payments.forEach((payment) => {
      const method = payment.payment_method
      const existing = paymentMethodMap.get(method) || { count: 0, total: 0 }
      existing.count += 1
      existing.total += payment.amount
      paymentMethodMap.set(method, existing)
    })
    const paymentMethods = Array.from(paymentMethodMap.entries())
      .map(([method, data]) => ({
        method,
        count: data.count,
        total: data.total,
      }))
      .sort((a, b) => b.total - a.total)
    setPaymentMethodData(paymentMethods)

    // ----- Room type popularity -----
    const roomTypeMap = new Map<string, { name: string; bookings: number; revenue: number }>()
    bookings.forEach((booking) => {
      const roomTypeId = booking.room_type_id as unknown as string | null
      const roomType = roomTypes.find((rt) => rt.id === roomTypeId)
      const roomTypeName = roomType?.name || (booking.room_type as any)?.name || "Unknown"
      const key = roomTypeId || roomTypeName
      const existing =
        roomTypeMap.get(key) || { name: roomTypeName, bookings: 0, revenue: 0 }
      existing.bookings += 1
      existing.revenue += booking.amount_total || 0
      roomTypeMap.set(key, existing)
    })
    const roomTypesAnalytics = Array.from(roomTypeMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    )
    setRoomTypeData(roomTypesAnalytics)

    setLoading(false)
  }

  // ------------------ UI ------------------
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground">
          Revenue, occupancy, channels and payment insights for Sawant Palace.
        </p>
      </div>

      {/* Revenue Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Revenue Overview</CardTitle>
              <CardDescription>Total revenue by period</CardDescription>
            </div>
            <Tabs value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
              <TabsList>
                <TabsTrigger value="week">Week</TabsTrigger>
                <TabsTrigger value="month">Month</TabsTrigger>
                <TabsTrigger value="year">Year</TabsTrigger>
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
                    `₹${value.toLocaleString("en-IN")}`,
                    "Revenue",
                  ]}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Revenue Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
            <CardDescription>Revenue over time</CardDescription>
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
                      `₹${value.toLocaleString("en-IN")}`,
                      "Revenue",
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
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
                  <Tooltip formatter={(value: number) => [`${value}%`, "Occupancy"]} />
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
          <CardDescription>Based on booking source</CardDescription>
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

      {/* Payment Methods */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Methods Breakdown</CardTitle>
          <CardDescription>Revenue by payment method</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : paymentMethodData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No payment data available
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={paymentMethodData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ method, percent }) =>
                      `${method.toUpperCase()} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    dataKey="total"
                  >
                    {paymentMethodData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => [
                      `₹${value.toLocaleString("en-IN")}`,
                      "Amount",
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {paymentMethodData.map((method, index) => (
                  <div
                    key={method.method}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      <span className="font-medium">
                        {method.method.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">
                        ₹{method.total.toLocaleString("en-IN")}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {method.count} transactions
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Room Type Popularity */}
      <Card>
        <CardHeader>
          <CardTitle>Room Type Popularity</CardTitle>
          <CardDescription>Bookings and revenue by room type</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : roomTypeData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No room type data available
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={roomTypeData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={120} />
                  <Tooltip
                    formatter={(value: number) => [
                      `₹${value.toLocaleString("en-IN")}`,
                      "Revenue",
                    ]}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {roomTypeData.map((roomType) => (
                  <div
                    key={roomType.name}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <div className="font-medium">{roomType.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {roomType.bookings} bookings
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">
                        ₹{roomType.revenue.toLocaleString("en-IN")}
                      </div>
                    </div>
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
