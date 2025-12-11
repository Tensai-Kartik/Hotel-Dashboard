"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { BookingDetailDialog } from "@/components/reception/booking-detail-dialog"
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, parseISO } from "date-fns"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import type { Booking } from "@/types"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useRealtime } from "@/lib/use-realtime"
import { useUserDemo } from "@/hooks/use-user-demo"

export default function ReceptionPage() {
  const { toast } = useToast()
  const { isDemo } = useUserDemo()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    loadBookings()
  }, [selectedDate])

  const loadBookings = async () => {
    try {
      setLoading(true)
      
      if (isDemo) {
        const mockData = generateMockData()
        // Filter bookings for the selected week
        const weekStart = startOfWeek(selectedDate)
        const weekEnd = endOfWeek(selectedDate)
        const weekBookings = mockData.bookings.filter((booking: any) => {
          const checkin = new Date(booking.checkin)
          const checkout = new Date(booking.checkout)
          return (
            (checkin >= weekStart && checkin <= weekEnd) ||
            (checkout >= weekStart && checkout <= weekEnd) ||
            (checkin <= weekStart && checkout >= weekEnd)
          ) && ['confirmed', 'checked_in', 'checked_out'].includes(booking.status)
        })
        setBookings(weekBookings as Booking[])
        setLoading(false)
        return
      }
      
      const supabase = createClient()
      
      // Get bookings for the week
      const weekStart = startOfWeek(selectedDate)
      const weekEnd = endOfWeek(selectedDate)
      
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          guest:guests(*),
          room:rooms(*),
          room_type:room_types(*)
        `)
        .gte('checkin', format(weekStart, 'yyyy-MM-dd'))
        .lte('checkout', format(weekEnd, 'yyyy-MM-dd'))
        .in('status', ['confirmed', 'checked_in', 'checked_out'])
        .order('checkin', { ascending: true })

      if (error) throw error

      // Filter by search query if provided
      let filteredBookings = (data || []) as Booking[]
      if (searchQuery) {
        filteredBookings = filteredBookings.filter((booking: any) => {
          const guest = booking.guest
          const room = booking.room
          const searchLower = searchQuery.toLowerCase()
          return (
            guest?.first_name?.toLowerCase().includes(searchLower) ||
            guest?.last_name?.toLowerCase().includes(searchLower) ||
            guest?.email?.toLowerCase().includes(searchLower) ||
            room?.room_number?.toLowerCase().includes(searchLower)
          )
        })
      }

      setBookings(filteredBookings)
    } catch (error) {
      logError('RECEPTION_BOOKINGS_LOAD_ERROR', error, { function: 'loadBookings' })
      if (!isDemo) {
        setBookings([])
        toast({
          title: "Error",
          description: "Failed to load bookings. Please refresh the page.",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBookings()
  }, [selectedDate])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadBookings()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const weekDays = eachDayOfInterval({
    start: startOfWeek(selectedDate),
    end: endOfWeek(selectedDate),
  })

  const getBookingsForDate = (date: Date) => {
    return bookings.filter((booking) => {
      const checkin = parseISO(booking.checkin)
      const checkout = parseISO(booking.checkout)
      return (
        (checkin <= date && checkout >= date) ||
        isSameDay(checkin, date) ||
        isSameDay(checkout, date)
      )
    })
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      confirmed: 'bg-yellow-500 dark:bg-yellow-600',
      checked_in: 'bg-green-500 dark:bg-green-600',
      checked_out: 'bg-blue-500 dark:bg-blue-600',
      cancelled: 'bg-red-500 dark:bg-red-600',
      pending: 'bg-gray-500',
    }
    return colors[status] || 'bg-gray-500'
  }

  const navigateWeek = (direction: 'prev' | 'next') => {
    setSelectedDate(addDays(selectedDate, direction === 'next' ? 7 : -7))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reception / Front Desk</h1>
          <p className="text-muted-foreground">
            Timeline view of bookings and guest management
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div>
              <CardTitle>Booking Timeline</CardTitle>
              <CardDescription>
                View and manage bookings for the week
              </CardDescription>
            </div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by room number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => navigateWeek('prev')}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setSelectedDate(new Date())}
                >
                  Today
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => navigateWeek('next')}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading bookings...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[800px]">
                {/* Header with dates */}
                <div className="grid grid-cols-8 gap-2 mb-2 sticky top-0 bg-background z-10 pb-2">
                  <div className="font-medium text-sm">Room</div>
                  {weekDays.map((day) => (
                    <div
                      key={day.toISOString()}
                      className={`text-center text-sm font-medium p-2 rounded ${
                        isSameDay(day, new Date()) ? 'bg-primary/10' : ''
                      }`}
                    >
                      <div>{format(day, 'EEE')}</div>
                      <div className="text-xs text-muted-foreground">
                        {format(day, 'MMM d')}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Get unique rooms from bookings */}
                {bookings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No bookings found for this week.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {Array.from(new Set(bookings.map(b => (b as any).room?.room_number || 'Unassigned'))).map((roomNumber) => {
                      const roomBookings = bookings.filter(
                        b => ((b as any).room?.room_number || 'Unassigned') === roomNumber
                      )

                      return (
                        <div
                          key={roomNumber}
                          className="grid grid-cols-8 gap-2 items-center min-h-[60px]"
                        >
                          <div className="font-medium text-sm">{roomNumber}</div>
                          {weekDays.map((day) => {
                            const dayBookings = roomBookings.filter((booking) => {
                              if (!booking.checkin || !booking.checkout) return false
                              const checkin = parseISO(booking.checkin)
                              const checkout = parseISO(booking.checkout)
                              return checkin <= day && checkout >= day
                            })

                            return (
                              <div
                                key={day.toISOString()}
                                className="relative h-full min-h-[60px] border rounded p-1"
                              >
                                {dayBookings.map((booking) => {
                                  return (
                                    <div
                                      key={booking.id}
                                      onClick={() => setSelectedBooking(booking)}
                                      className={`${getStatusColor(booking.status)} text-white text-xs p-1 rounded cursor-pointer hover:opacity-80 transition-opacity mb-1`}
                                      title={`${(booking.guest as any)?.first_name} ${(booking.guest as any)?.last_name}`}
                                    >
                                      <div className="font-medium truncate">
                                        {(booking.guest as any)?.first_name} {(booking.guest as any)?.last_name}
                                      </div>
                                      <div className="text-[10px] opacity-90 truncate">
                                        {(booking.room_type as any)?.name}
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            )
                          })}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="mt-6 flex flex-wrap gap-4 items-center">
            <div className="text-sm font-medium">Status:</div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-500 rounded"></div>
              <span className="text-sm">Confirmed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span className="text-sm">Checked In</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500 rounded"></div>
              <span className="text-sm">Checked Out</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedBooking && (
        <BookingDetailDialog
          booking={selectedBooking}
          open={!!selectedBooking}
          onOpenChange={(open) => !open && setSelectedBooking(null)}
          onUpdate={loadBookings}
        />
      )}
    </div>
  )
}
