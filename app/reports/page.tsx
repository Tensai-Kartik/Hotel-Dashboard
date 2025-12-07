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
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { format, subDays, subWeeks, subMonths, startOfMonth, endOfMonth } from "date-fns"

const COLORS = ['#d97706', '#059669', '#dc2626', '#2563eb', '#7c3aed']

export default function ReportsPage() {
  const [revenueData, setRevenueData] = useState<any[]>([])
  const [occupancyData, setOccupancyData] = useState<any[]>([])
  const [channelData, setChannelData] = useState<any[]>([])
  const [period, setPeriod] = useState<'month' | 'week'>('month')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadReports()
  }, [period])

  const loadReports = async () => {
    try {
      setLoading(true)
      const supabase = createClient()

      // Calculate date range
      const startDate = period === 'month'
        ? format(startOfMonth(subMonths(new Date(), 5)), 'yyyy-MM-dd')
        : format(subWeeks(new Date(), 7), 'yyyy-MM-dd')
      const endDate = format(endOfMonth(new Date()), 'yyyy-MM-dd')

      // Load bookings
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('checkin_date, checkout_date, amount_total, amount_paid, source, status')
        .gte('checkin_date', startDate)
        .lte('checkin_date', endDate)
        .in('status', ['confirmed', 'checked_in', 'checked_out'])

      if (error) throw error

      // Process revenue data
      const revenueMap = new Map<string, number>()
      bookings?.forEach((booking) => {
        const key = period === 'month'
          ? format(new Date(booking.checkin_date), 'MMM yyyy')
          : format(new Date(booking.checkin_date), 'MMM dd')
        const revenue = booking.amount_paid || booking.amount_total || 0
        revenueMap.set(key, (revenueMap.get(key) || 0) + revenue)
      })

      const revenue = Array.from(revenueMap.entries())
        .map(([date, revenue]) => ({ date, revenue }))
        .sort((a, b) => a.date.localeCompare(b.date))

      setRevenueData(revenue)

      // Process occupancy data
      const { data: rooms } = await supabase.from('rooms').select('id')
      const totalRooms = rooms?.length || 1

      const occupancyMap = new Map<string, { occupied: number; total: number }>()
      bookings?.forEach((booking) => {
        const checkin = new Date(booking.checkin_date)
        const checkout = new Date(booking.checkout_date)
        const days = Math.ceil((checkout.getTime() - checkin.getTime()) / (1000 * 60 * 60 * 24))

        for (let i = 0; i < days; i++) {
          const date = new Date(checkin)
          date.setDate(date.getDate() + i)
          const key = period === 'month'
            ? format(date, 'MMM yyyy')
            : format(date, 'MMM dd')

          const existing = occupancyMap.get(key) || { occupied: 0, total: totalRooms }
          existing.occupied += booking.number_of_rooms || 1
          occupancyMap.set(key, existing)
        }
      })

      const occupancy = Array.from(occupancyMap.entries())
        .map(([date, data]) => ({
          date,
          occupied: Math.min(data.occupied, totalRooms),
          available: Math.max(0, totalRooms - data.occupied),
          occupancy_rate: Math.round((data.occupied / totalRooms) * 100),
        }))
        .sort((a, b) => a.date.localeCompare(b.date))

      setOccupancyData(occupancy)

      // Process channel data
      const channelMap = new Map<string, number>()
      bookings?.forEach((booking) => {
        const source = booking.source || 'other'
        channelMap.set(source, (channelMap.get(source) || 0) + 1)
      })

      const channels = Array.from(channelMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)

      setChannelData(channels)

      setLoading(false)
    } catch (error) {
      logError('REPORTS_LOAD_ERROR', error, { function: 'loadReports' })
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground">
          Revenue, occupancy, and performance metrics
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Monthly Revenue Breakdown</CardTitle>
              <CardDescription>Revenue trends over time</CardDescription>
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
            <div className="text-center py-8 text-muted-foreground">No revenue data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Average Booking Value (ABV)</CardTitle>
            <CardDescription>Average booking value over time</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : revenueData.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, 'ABV']} />
                  <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Occupancy Rate</CardTitle>
            <CardDescription>Room occupancy percentage</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : occupancyData.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={occupancyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="occupancy_rate" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Booking Channels</CardTitle>
          <CardDescription>Distribution of bookings by source</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : channelData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No channel data available</div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={channelData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {channelData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {channelData.map((channel, index) => (
                  <div key={channel.name} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="font-medium">{channel.name}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">{channel.value} bookings</span>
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
