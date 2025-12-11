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
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Search, Edit, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import React from "react"
import { AddRoomDialog } from "@/components/rooms/add-room-dialog"
import { EditRoomDialog } from "@/components/rooms/edit-room-dialog"
import { DeleteRoomDialog } from "@/components/rooms/delete-room-dialog"
import type { Room } from "@/types"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useRealtime } from "@/lib/use-realtime"
import { Pagination } from "@/components/ui/pagination"
import { useUserDemo } from "@/hooks/use-user-demo"

const ITEMS_PER_PAGE = 6

export default function RoomsPage() {
  const { toast } = useToast()
  const { isDemo } = useUserDemo()
  const [allRooms, setAllRooms] = useState<any[]>([])
  const [roomTypes, setRoomTypes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("all")
  const [sortField, setSortField] = useState<keyof Room | "">("")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const [addingRoom, setAddingRoom] = useState(false)
  const [editingRoom, setEditingRoom] = useState<any>(null)
  const [deletingRoom, setDeletingRoom] = useState<any>(null)

  const handleSort = (field: keyof Room) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const SortIcon = ({ field }: { field: keyof Room }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 ml-1" />
    return sortDirection === "asc" ? (
      <ArrowUp className="h-4 w-4 ml-1" />
    ) : (
      <ArrowDown className="h-4 w-4 ml-1" />
    )
  }

  const sortedRooms = useMemo(() => {
    if (!sortField) return allRooms

    const sorted = [...allRooms]
    sorted.sort((a, b) => {
      let aVal = (a as any)[sortField]
      let bVal = (b as any)[sortField]

      // Handle nested room_type
      if (sortField === "room_type_id" && a.room_type && b.room_type) {
        aVal = (a.room_type as any)?.name || ""
        bVal = (b.room_type as any)?.name || ""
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
  }, [allRooms, sortField, sortDirection])

  // Paginate sorted rooms
  const totalPages = Math.ceil(sortedRooms.length / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedRooms = sortedRooms.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, statusFilter, roomTypeFilter])

  useEffect(() => {
    loadRooms()
    loadRoomTypes()
  }, [])

  useEffect(() => {
    // Reload when filters change
    if (!loading) {
      loadRooms()
    }
  }, [statusFilter, roomTypeFilter, searchQuery])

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
      logError('ROOMS_ROOM_TYPES_LOAD_ERROR', error, { function: 'loadRoomTypes' })
    }
  }

  const loadRooms = async () => {
    try {
      setLoading(true)
      
      const supabase = createClient()
      
      // Always load all rooms first, then filter client-side for demo data
      let query = supabase
        .from('rooms')
        .select(`
          *,
          room_type:room_types(*)
        `)
        .order('room_number')

      const { data, error } = await query

      if (isDemo) {
        const mockData = generateMockData()
        let filteredRooms = mockData.rooms as Room[]
        
        if (statusFilter !== "all") {
          filteredRooms = filteredRooms.filter(r => r.status === statusFilter)
        }
        if (roomTypeFilter !== "all") {
          filteredRooms = filteredRooms.filter(r => (r as any).room_type_id === roomTypeFilter)
        }
        if (searchQuery) {
          const searchLower = searchQuery.toLowerCase()
          filteredRooms = filteredRooms.filter(r => r.room_number?.toLowerCase().includes(searchLower))
        }
        
        setAllRooms(filteredRooms)
        setLoading(false)
        return
      }

      if (error) throw error

      let filteredRooms = (data || []) as Room[]

      // Apply filters client-side
      if (statusFilter !== "all") {
        filteredRooms = filteredRooms.filter(r => r.status === statusFilter)
      }

      if (roomTypeFilter !== "all") {
        filteredRooms = filteredRooms.filter(r => {
          const roomTypeId = (r as any).room_type_id || (r.room_type as any)?.id
          return roomTypeId === roomTypeFilter
        })
      }

      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase()
        filteredRooms = filteredRooms.filter(r => 
          r.room_number?.toLowerCase().includes(searchLower)
        )
      }

      setAllRooms(filteredRooms)
      
      // Reset to page 1 if current page is out of bounds
      if (currentPage > 1 && filteredRooms.length <= (currentPage - 1) * ITEMS_PER_PAGE) {
        setCurrentPage(1)
      }
    } catch (error) {
      logError('ROOMS_LOAD_ERROR', error, { function: 'loadRooms' })
      if (!isDemo) {
        setAllRooms([])
        toast({
          title: "Error",
          description: "Failed to load rooms. Please refresh the page.",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadRooms()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, statusFilter, roomTypeFilter])

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      available: "bg-green-500 text-white dark:bg-green-600",
      occupied: "bg-blue-500 text-white dark:bg-blue-600",
      maintenance: "bg-yellow-500 text-white dark:bg-yellow-600",
      dirty: "bg-red-500 text-white dark:bg-red-600",
    }
    return variants[status] || "bg-gray-500 text-white dark:bg-gray-600"
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Rooms</h1>
          <p className="text-muted-foreground">
            Manage room inventory and status
          </p>
        </div>
        <Button onClick={() => setAddingRoom(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Room
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex flex-col md:flex-row gap-2 flex-1">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by room number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="occupied">Occupied</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="dirty">Dirty</SelectItem>
                </SelectContent>
              </Select>
              <Select value={roomTypeFilter} onValueChange={setRoomTypeFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Filter by type" />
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
              Loading rooms...
            </div>
          ) : sortedRooms.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No rooms found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button
                        onClick={() => handleSort("room_number" as keyof Room)}
                        className="flex items-center hover:text-foreground"
                      >
                        Room Number
                        <SortIcon field={"room_number" as keyof Room} />
                      </button>
                    </TableHead>
                    <TableHead>Room Type</TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort("floor" as keyof Room)}
                        className="flex items-center hover:text-foreground"
                      >
                        Floor
                        <SortIcon field={"floor" as keyof Room} />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort("status" as keyof Room)}
                        className="flex items-center hover:text-foreground"
                      >
                        Status
                        <SortIcon field={"status" as keyof Room} />
                      </button>
                    </TableHead>
                    <TableHead>Price/Day</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedRooms.map((room) => (
                    <TableRow key={room.id}>
                      <TableCell className="font-medium">{room.room_number}</TableCell>
                      <TableCell>
                        <span className="text-sm">{(room.room_type as any)?.name || 'N/A'}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{room.floor || 'N/A'}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadge(room.status)}>
                          {room.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-medium">
                          ₹{(room.room_type as any)?.base_price || 0}/day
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
                            <DropdownMenuItem onClick={() => setEditingRoom(room)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingRoom(room)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={sortedRooms.length}
              />
            )}
          </>
          )}
        </CardContent>
      </Card>

      {addingRoom && (
        <AddRoomDialog
          open={addingRoom}
          onOpenChange={setAddingRoom}
          onSuccess={() => {
            setAddingRoom(false)
            loadRooms()
            toast({ title: "Success", description: "Room added successfully." })
          }}
        />
      )}

      {editingRoom && (
        <EditRoomDialog
          room={editingRoom}
          open={!!editingRoom}
          onOpenChange={(open) => !open && setEditingRoom(null)}
          onSuccess={() => {
            setEditingRoom(null)
            loadRooms()
            toast({ title: "Success", description: "Room updated successfully." })
          }}
        />
      )}

      {deletingRoom && (
        <DeleteRoomDialog
          room={deletingRoom}
          open={!!deletingRoom}
          onOpenChange={(open) => !open && setDeletingRoom(null)}
          onSuccess={() => {
            setDeletingRoom(null)
            loadRooms()
            toast({ title: "Success", description: "Room deleted successfully." })
          }}
        />
      )}
    </div>
  )
}
