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
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Plus, Search, Edit, Trash2 } from "lucide-react"
import { AddRoomDialog } from "@/components/rooms/add-room-dialog"
import { EditRoomDialog } from "@/components/rooms/edit-room-dialog"
import { DeleteRoomDialog } from "@/components/rooms/delete-room-dialog"
import type { Room } from "@/types"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"

export default function RoomsPage() {
  const { toast } = useToast()
  const [rooms, setRooms] = useState<any[]>([])
  const [roomTypes, setRoomTypes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("all")
  const [addingRoom, setAddingRoom] = useState(false)
  const [editingRoom, setEditingRoom] = useState<any>(null)
  const [deletingRoom, setDeletingRoom] = useState<any>(null)

  useEffect(() => {
    loadRooms()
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
      logError('ROOMS_ROOM_TYPES_LOAD_ERROR', error, { function: 'loadRoomTypes' })
    }
  }

  const loadRooms = async () => {
    try {
      setLoading(true)
      
      if (isDemoMode()) {
        const mockData = generateMockData()
        setRooms(mockData.rooms as Room[])
        setLoading(false)
        return
      }
      
      const supabase = createClient()
      
      let query = supabase
        .from('rooms')
        .select(`
          *,
          room_type:room_types(*)
        `)
        .order('room_number')

      if (statusFilter !== "all") {
        query = query.eq('status', statusFilter)
      }

      if (roomTypeFilter !== "all") {
        query = query.eq('room_type_id', roomTypeFilter)
      }

      if (searchQuery) {
        query = query.ilike('room_number', `%${searchQuery}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setRooms(data || [])
    } catch (error) {
      logError('ROOMS_LOAD_ERROR', error, { function: 'loadRooms' })
      toast({
        title: "Error",
        description: "Failed to load rooms. Please refresh the page.",
        variant: "destructive",
      })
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
          <div className="flex flex-col gap-4">
            <div>
              <CardTitle>Room Inventory</CardTitle>
              <CardDescription>
                View and manage all rooms
              </CardDescription>
            </div>
            <div className="flex flex-col md:flex-row gap-2">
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
          ) : rooms.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No rooms found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Room Number</TableHead>
                    <TableHead>Room Type</TableHead>
                    <TableHead>Floor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Price/Day</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rooms.map((room) => (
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
