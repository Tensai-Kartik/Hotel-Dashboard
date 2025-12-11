"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { format, subDays, subWeeks, subMonths } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useUserDemo } from "@/hooks/use-user-demo"

export function ReservationStats() {
  const { isDemo } = useUserDemo()
  const [data, setData] = useState<any[]>([])
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month')

  useEffect(() => {
    loadStats()
  }, [period])

  const loadStats = async () => {
    try {
      if (isDemo) {
        const mockData = generateMockData()
        const bookings = mockData.bookings.filter((b: any) => 
          ['confirmed', 'checked_in', 'checked_out'].includes(b.status)
        )
        
        // Group by period
        const grouped = new Map<string, { revenue: number; bookings: number }>()
        bookings.forEach((booking: any) => {
          const date = new Date(booking.checkin)
          let key: string
          
          if (period === 'day') {
            key = format(date, 'MMM dd')
          } else if (period === 'week') {
            key = format(date, 'MMM dd') + ' - ' + format(new Date(date.getTime() + 6 * 24 * 60 * 60 * 1000), 'MMM dd')
          } else {
            key = format(date, 'MMM yyyy')
          }
          
          const existing = grouped.get(key) || { revenue: 0, bookings: 0 }
          grouped.set(key, {
            revenue: existing.revenue + (booking.amount_paid || booking.amount_total || 0),
            bookings: existing.bookings + 1,
          })
        })
        
        const chartData = Array.from(grouped.entries())
          .map(([date, values]) => ({
            date,
            revenue: values.revenue,
            bookings: values.bookings,
          }))
          .sort((a, b) => a.date.localeCompare(b.date))
        
        setData(chartData)
        return
      }

      const supabase = createClient()
      let startDate: Date

      switch (period) {
        case 'day':
          startDate = subDays(new Date(), 7)
          break
        case 'week':
          startDate = subWeeks(new Date(), 8)
          break
        case 'month':
          startDate = subMonths(new Date(), 6)
          break
      }

      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('checkin, checkout, amount_total, amount_paid')
        .gte('checkin', format(startDate, 'yyyy-MM-dd'))
        .in('status', ['confirmed', 'checked_in', 'checked_out'])

      if (error) throw error

      // Group by period
      const grouped = new Map<string, { revenue: number; bookings: number }>()

      bookings?.forEach((booking) => {
        const date = new Date(booking.checkin)
        let key: string

        if (period === 'day') {
          key = format(date, 'MMM dd')
        } else if (period === 'week') {
          key = format(date, 'MMM dd') + ' - ' + format(new Date(date.getTime() + 6 * 24 * 60 * 60 * 1000), 'MMM dd')
        } else {
          key = format(date, 'MMM yyyy')
        }

        const existing = grouped.get(key) || { revenue: 0, bookings: 0 }
        grouped.set(key, {
          revenue: existing.revenue + (booking.amount_paid || booking.amount_total || 0),
          bookings: existing.bookings + 1,
        })
      })

      const chartData = Array.from(grouped.entries())
        .map(([date, values]) => ({
          date,
          revenue: values.revenue,
          bookings: values.bookings,
        }))
        .sort((a, b) => a.date.localeCompare(b.date))

      setData(chartData)
    } catch (error) {
      logError('RESERVATION_STATS_LOAD_ERROR', error, { function: 'loadStats', period })
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reservation Stats</CardTitle>
        <CardDescription>Revenue and booking trends</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
          <TabsList>
            <TabsTrigger value="day">Daily</TabsTrigger>
            <TabsTrigger value="week">Weekly</TabsTrigger>
            <TabsTrigger value="month">Monthly</TabsTrigger>
          </TabsList>
          <TabsContent value={period} className="mt-4">
            {data.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip
                    formatter={(value: number) => [
                      `₹${value.toLocaleString('en-IN')}`,
                      'Revenue'
                    ]}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}



