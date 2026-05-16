"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Search, Edit, Trash2 } from "lucide-react"
import { EditGuestDialog } from "@/components/guests/edit-guest-dialog"
import { DeleteGuestDialog } from "@/components/guests/delete-guest-dialog"
import { AddGuestDialog } from "@/components/guests/add-guest-dialog"
import type { Guest } from "@/types"
import { format } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"

export default function GuestsPage() {
  const { toast } = useToast()
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("all")
  const [roomTypes, setRoomTypes] = useState<any[]>([])
  const [addingGuest, setAddingGuest] = useState(false)
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null)
  const [deletingGuest, setDeletingGuest] = useState<Guest | null>(null)

  useEffect(() => {
    loadGuests()
    loadRoomTypes()
  }, [])

  const loadRoomTypes = async () => {
    try {
      if (isDemoMode()) {
        const mockData = generateMockData()
        setRoomTypes(mockData.roomTypes)
        return
      }

      const supabase = createClient()
      const { data, error } = await supabase
        .from('room_types')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setRoomTypes(data || [])
    } catch (error) {
      logError('GUESTS_ROOM_TYPES_LOAD_ERROR', error, { function: 'loadRoomTypes' })
    }
  }

const loadGuests = async () => {
  try {
    setLoading(true)
    
    if (isDemoMode()) {
      const mockData = generateMockData()
      setGuests(mockData.guests as Guest[])
      setLoading(false)
      return
    }
    
    const supabase = createClient()

    // 1) Load all guests
    const { data: guests, error: guestsError } = await supabase
      .from('guests')
      .select(`
        *,
        bookings (
          id,
          checkin,
          checkout,
          number_of_rooms,
          room_type_id,
          status,
          room_type:room_types(name)
        )
      `)
      .order('created_at', { ascending: false })

    if (guestsError) throw guestsError

    if (!guests?.length) {
      setGuests([])
      return
    }

    // 2) Get all guest IDs
    const guestIds = guests.map(guest => guest.id)

    // 3) Load all bookings for these guests
    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('*')
      .in('guest_id', guestIds)

    if (bookingsError) throw bookingsError

    // 4) Combine the data
    const guestsWithBookings = guests.map(guest => ({
      ...guest,
      bookings: bookings?.filter(booking => booking.guest_id === guest.id) || []
    }))

    // 5) Filter by room type and search query
    let filteredData = guestsWithBookings
    if (roomTypeFilter !== "all") {
      filteredData = filteredData.filter((guest: any) => 
        guest.bookings?.some((booking:any) => 
          booking.room_type_id === roomTypeFilter
        )
      )
    }

    // Apply search query filter
    if (searchQuery) {
      const searchLower = searchQuery.toLowerCase()
      filteredData = filteredData.filter((guest: any) => 
        guest.first_name?.toLowerCase().includes(searchLower) ||
        guest.last_name?.toLowerCase().includes(searchLower) ||
        guest.email?.toLowerCase().includes(searchLower) ||
        guest.phone?.toLowerCase().includes(searchLower) ||
        guest.address?.toLowerCase().includes(searchLower)
      )
    }

    setGuests(filteredData)

  } catch (error) {
    logError('GUESTS_LOAD_ERROR', error, { function: 'loadGuests' })
    toast({
      title: "Error",
      description: "Failed to load guests. Please try again.",
      variant: "destructive",
    })
  } finally {
    setLoading(false)
  }
}

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadGuests()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, roomTypeFilter])

  const handleEdit = (guest: Guest) => {
    setEditingGuest(guest)
  }

  const handleDelete = (guest: Guest) => {
    setDeletingGuest(guest)
  }

  const handleGuestUpdated = () => {
    setEditingGuest(null)
    loadGuests()
    toast({
      title: "Success",
      description: "Guest information updated successfully.",
    })
  }

  const handleGuestDeleted = () => {
    setDeletingGuest(null)
    loadGuests()
    toast({
      title: "Success",
      description: "Guest deleted successfully.",
    })
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
  }

  const getLastBooking = (guest: any) => {
    const bookings = guest.bookings || []
    if (bookings.length === 0) return null
    return bookings.sort((a: any, b: any) => 
      new Date(b.checkin).getTime() - new Date(a.checkin).getTime()
    )[0]
  }

  const getCurrentBooking = (guest: any) => {
    const bookings = guest.bookings || []
    return bookings.find((b: any) => 
      b.status === 'checked_in' || b.status === 'confirmed'
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Guests</h1>
        <Button onClick={() => setAddingGuest(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Guest
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div>
              <CardTitle>Guest List</CardTitle>
              <CardDescription>
                View and manage all guest records
              </CardDescription>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search guests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={roomTypeFilter} onValueChange={setRoomTypeFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Filter by room type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Room Types</SelectItem>
                  {roomTypes.map((rt) => (
                    <SelectItem key={rt.id} value={rt.id}>
                      {rt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading guests...
            </div>
          ) : guests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No guests found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Guest</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Room Type</TableHead>
                    <TableHead>Last Stay</TableHead>
                    <TableHead>Total Stays</TableHead>
                    <TableHead>Amount Spent</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {guests.map((guest, index) => {
                    const lastBooking = getLastBooking(guest)
                    const currentBooking = getCurrentBooking(guest)
                    const roomType = lastBooking?.room_type?.name || currentBooking?.room_type?.name || 'N/A'

                    return (
                      <TableRow key={guest.id}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={guest.avatar_url} />
                              <AvatarFallback>
                                {getInitials(guest.first_name, guest.last_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">
                                {guest.first_name} {guest.last_name}
                              </div>
                              {guest.address && (
                                <div className="text-xs text-muted-foreground">
                                  {guest.address}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{guest.email || 'N/A'}</div>
                            <div className="text-muted-foreground">{guest.phone || 'N/A'}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{roomType}</div>
                          {currentBooking && (
                            <div className="text-xs text-green-600">
                              Currently staying
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {lastBooking ? (
                            <div className="text-sm">
                              <div>{format(new Date(lastBooking.checkin), 'MMM dd, yyyy')}</div>
                              <div className="text-xs text-muted-foreground">
                                to {format(new Date(lastBooking.checkout), 'MMM dd, yyyy')}
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">Never</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">{guest.total_stays || 0}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">
                            ₹{(guest.total_spent || 0).toLocaleString('en-IN')}
                          </span>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEdit(guest)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDelete(guest)}
                                className="text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {editingGuest && (
        <EditGuestDialog
          guest={editingGuest}
          open={!!editingGuest}
          onOpenChange={(open) => !open && setEditingGuest(null)}
          onSuccess={handleGuestUpdated}
        />
      )}

      {addingGuest && (
        <AddGuestDialog
          open={addingGuest}
          onOpenChange={setAddingGuest}
          onSuccess={() => {
            setAddingGuest(false)
            loadGuests()
            toast({
              title: "Success",
              description: "Guest added successfully.",
            })
          }}
        />
      )}

      {deletingGuest && (
        <DeleteGuestDialog
          guest={deletingGuest}
          open={!!deletingGuest}
          onOpenChange={(open) => !open && setDeletingGuest(null)}
          onSuccess={handleGuestDeleted}
        />
      )}
    </div>
  )
}
