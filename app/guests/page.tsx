"use client"

import { useState, useEffect, useMemo } from "react"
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
import { MoreHorizontal, Plus, Search, Edit, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { EditGuestDialog } from "@/components/guests/edit-guest-dialog"
import { DeleteGuestDialog } from "@/components/guests/delete-guest-dialog"
import { AddGuestDialog } from "@/components/guests/add-guest-dialog"
import type { Guest } from "@/types"
import { format } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useRealtime } from "@/lib/use-realtime"
import { Pagination } from "@/components/ui/pagination"
import { useUserDemo } from "@/hooks/use-user-demo"

const ITEMS_PER_PAGE = 6

export default function GuestsPage() {
  const { toast } = useToast()
  const { isDemo } = useUserDemo()
  const [allGuests, setAllGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("all")
  const [roomTypes, setRoomTypes] = useState<any[]>([])
  const [sortField, setSortField] = useState<keyof Guest | "">("")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const [addingGuest, setAddingGuest] = useState(false)
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null)
  const [deletingGuest, setDeletingGuest] = useState<Guest | null>(null)

  const handleSort = (field: keyof Guest) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const SortIcon = ({ field }: { field: keyof Guest }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 ml-1" />
    return sortDirection === "asc" ? (
      <ArrowUp className="h-4 w-4 ml-1" />
    ) : (
      <ArrowDown className="h-4 w-4 ml-1" />
    )
  }

  const sortedGuests = useMemo(() => {
    if (!sortField) return allGuests

    const sorted = [...allGuests]
    sorted.sort((a, b) => {
      let aVal = (a as any)[sortField]
      let bVal = (b as any)[sortField]

      // Handle nested data
      if (sortField === "first_name" || sortField === "last_name") {
        const aName = `${a.first_name || ""} ${a.last_name || ""}`.trim()
        const bName = `${b.first_name || ""} ${b.last_name || ""}`.trim()
        return sortDirection === "asc"
          ? aName.localeCompare(bName)
          : bName.localeCompare(aName)
      }

      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1

      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      }

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal
      }

      return 0
    })
    return sorted
  }, [allGuests, sortField, sortDirection])

  // Paginate sorted guests
  const totalPages = Math.ceil(sortedGuests.length / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedGuests = sortedGuests.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, roomTypeFilter])

  useEffect(() => {
    loadGuests()
    loadRoomTypes()
  }, [])

  useEffect(() => {
    // Reload when filters change
    if (!loading) {
      loadGuests()
    }
  }, [roomTypeFilter, searchQuery])

  const loadRoomTypes = async () => {
    try {
      if (isDemo) {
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
    
    const supabase = createClient()

    // 1) Load all guests with their bookings, including room information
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
          room_id,
          status,
          source,
          amount_total,
          room_type:room_types(id, name),
          room:rooms(id, room_number, room_type_id)
        )
      `)
      .order('created_at', { ascending: false })

    if (guestsError) throw guestsError

    if (!guests?.length) {
      setAllGuests([])
      return
    }

    // 2) Get all guest IDs
    const guestIds = guests.map(guest => guest.id)

    // 3) Load all bookings for these guests with room and room_type relations
    // Note: The bookings are already loaded in the nested query above, but we keep this
    // for backward compatibility and to ensure we have all fields including amount_total
    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select(`
        *,
        room:rooms(id, room_number, room_type_id),
        room_type:room_types(id, name)
      `)
      .in('guest_id', guestIds)

    if (bookingsError) throw bookingsError

    // 4) Combine the data - merge nested bookings with separate query to ensure amount_total
    const guestsWithBookings = guests.map(guest => {
      const nestedBookings = guest.bookings || []
      const separateBookings = bookings?.filter(booking => booking.guest_id === guest.id) || []
      
      // Merge: use nested bookings structure but ensure amount_total from separate query
      if (nestedBookings.length > 0) {
        const mergedBookings = nestedBookings.map((nestedBooking: any) => {
          const separateBooking = separateBookings.find(b => b.id === nestedBooking.id)
          return {
            ...nestedBooking,
            amount_total: separateBooking?.amount_total ?? nestedBooking.amount_total ?? 0
          }
        })
        return { ...guest, bookings: mergedBookings }
      }
      
      // Fallback to separate bookings if nested doesn't exist
      return { ...guest, bookings: separateBookings }
    })

    // 5) Filter guests: Only show guests with accepted bookings OR manually entered guests (no pending-only bookings)
    // Guests from website will have pending bookings and shouldn't appear until accepted
    let validGuests = guestsWithBookings.filter((guest: any) => {
      const guestBookings = guest.bookings || []
      if (guestBookings.length === 0) {
        // Guest with no bookings - manually entered, show them
        return true
      }
      // Show guest if they have at least one accepted/confirmed booking
      // OR if all their bookings are not just pending (i.e., they have accepted bookings)
      const hasAcceptedBooking = guestBookings.some((b: any) => 
        ['confirmed', 'checked_in', 'checked_out'].includes(b.status)
      )
      // Also check if guest was manually created (bookings have source !== 'website')
      const hasWebsitePendingOnly = guestBookings.every((b: any) => 
        b.status === 'pending' && b.source === 'website'
      )
      return hasAcceptedBooking || !hasWebsitePendingOnly
    })

    // 6) Filter by room type and search query
    let filteredData = validGuests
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

    if (isDemo) {
      const mockData = generateMockData()
      let mockGuests = mockData.guests as Guest[]
      
      // Apply filters to mock data
      mockGuests = mockGuests.filter((guest: any) => {
        const guestBookings = guest.bookings || []
        if (guestBookings.length === 0) return true
        const hasAcceptedBooking = guestBookings.some((b: any) => 
          ['confirmed', 'checked_in', 'checked_out'].includes(b.status)
        )
        return hasAcceptedBooking
      })
      
      if (roomTypeFilter !== "all") {
        mockGuests = mockGuests.filter((guest: any) => 
          guest.bookings?.some((booking:any) => 
            booking.room_type_id === roomTypeFilter
          )
        )
      }
      
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase()
        mockGuests = mockGuests.filter((guest: any) => 
          guest.first_name?.toLowerCase().includes(searchLower) ||
          guest.last_name?.toLowerCase().includes(searchLower) ||
          guest.email?.toLowerCase().includes(searchLower) ||
          guest.phone?.toLowerCase().includes(searchLower)
        )
      }
      
      setAllGuests(mockGuests)
      setLoading(false)
      return
    }

    setAllGuests(filteredData)
    
    // Reset to page 1 if current page is out of bounds
    if (currentPage > 1 && filteredData.length <= (currentPage - 1) * ITEMS_PER_PAGE) {
      setCurrentPage(1)
    }

  } catch (error) {
    logError('GUESTS_LOAD_ERROR', error, { function: 'loadGuests' })
      if (!isDemo) {
      setAllGuests([])
      toast({
        title: "Error",
        description: "Failed to load guests. Please try again.",
        variant: "destructive",
      })
    }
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
        <div>
          <h1 className="text-2xl font-bold">Guests</h1>
          <p className="text-sm text-muted-foreground mt-1">
            View and manage all guest records
          </p>
        </div>
        <Button onClick={() => setAddingGuest(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Guest
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex flex-col md:flex-row gap-2 flex-1">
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
          ) : sortedGuests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No guests found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Guest</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Room</TableHead>
                    <TableHead>Last Stay</TableHead>
                    <TableHead>Total Stays</TableHead>
                    <TableHead>Amount Spent</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedGuests.map((guest, index) => {
                    const lastBooking = getLastBooking(guest)
                    const currentBooking = getCurrentBooking(guest)
                    const activeBooking = currentBooking || lastBooking
                    const room = activeBooking?.room as any
                    const roomType = activeBooking?.room_type as any
                    const roomNumber = room?.room_number || 'N/A'
                    const roomTypeName = roomType?.name || 'N/A'

                    // Calculate total amount spent from all bookings (including current/pending)
                    const bookings = guest.bookings || []
                    const totalAmountSpent = bookings.reduce((sum: number, booking: any) => {
                      // Include amount_total from all bookings (pending, confirmed, checked_in, checked_out)
                      const amount = typeof booking.amount_total === 'string' 
                        ? parseFloat(booking.amount_total) 
                        : (booking.amount_total || 0)
                      return sum + amount
                    }, 0)

                    return (
                      <TableRow key={guest.id} className="animate-slide-up">
                        <TableCell className="font-medium">{startIndex + index + 1}</TableCell>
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
                          <div className="text-sm font-medium">{roomNumber}</div>
                          <div className="text-xs text-muted-foreground">{roomTypeName}</div>
                          {currentBooking && (
                            <div className="text-xs text-green-600 mt-1">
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
                            ₹{totalAmountSpent.toLocaleString('en-IN')}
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
            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={sortedGuests.length}
              />
            )}
          </>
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
