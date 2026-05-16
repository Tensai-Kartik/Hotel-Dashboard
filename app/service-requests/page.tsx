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
import { AddServiceRequestDialog } from "@/components/service-requests/add-service-request-dialog"
import { EditServiceRequestDialog } from "@/components/service-requests/edit-service-request-dialog"
import type { ServiceRequest } from "@/types"
import { format } from "date-fns"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"

export default function ServiceRequestsPage() {
  const { toast } = useToast()
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [priorityFilter, setPriorityFilter] = useState<string>("all")
  const [addingRequest, setAddingRequest] = useState(false)
  const [editingRequest, setEditingRequest] = useState<ServiceRequest | null>(null)

  useEffect(() => {
    loadRequests()
  }, [])

  const loadRequests = async () => {
    try {
      setLoading(true)
      
      if (isDemoMode()) {
        const mockData = generateMockData()
        // Generate mock service requests
        const mockRequests = Array.from({ length: 6 }, (_, i) => ({
          id: `demo-request-${i + 1}`,
          booking_id: `demo-booking-${i + 1}`,
          room_id: `demo-room-${i + 1}`,
          title: ['Room cleaning needed', 'Extra towels', 'WiFi issue', 'Room service', 'Late checkout', 'Maintenance'][i],
          description: ['Please clean the room', 'Need extra towels', 'WiFi not working', 'Order food', 'Request late checkout', 'AC not working'][i],
          priority: ['high', 'medium', 'urgent', 'low', 'medium', 'high'][i] as 'low' | 'medium' | 'high' | 'urgent',
          status: ['open', 'in_progress', 'completed', 'open', 'completed', 'open'][i] as 'open' | 'in_progress' | 'completed',
          created_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        }))
        setRequests(mockRequests as ServiceRequest[])
        setLoading(false)
        return
      }
      
      const supabase = createClient()
      
      let query = supabase
        .from('service_requests')
        .select(`
          *,
          booking:bookings(
            id,
            guest:guests(first_name, last_name)
          ),
          room:rooms(room_number),
          staff:staff(full_name)
        `)
        .order('created_at', { ascending: false })

      if (statusFilter !== "all") {
        query = query.eq('status', statusFilter)
      }

      if (priorityFilter !== "all") {
        query = query.eq('priority', priorityFilter)
      }

      if (searchQuery) {
        query = query.ilike('title', `%${searchQuery}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setRequests(data || [])
    } catch (error) {
      logError('SERVICE_REQUESTS_LOAD_ERROR', error, { function: 'loadRequests' })
      toast({
        title: "Error",
        description: "Failed to load service requests. Please refresh the page.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadRequests()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, statusFilter, priorityFilter])

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-gray-500 text-white dark:bg-gray-600',
      medium: 'bg-blue-500 text-white dark:bg-blue-600',
      high: 'bg-orange-500 text-white dark:bg-orange-600',
      urgent: 'bg-red-500 text-white dark:bg-red-600',
    }
    return colors[priority] || 'bg-gray-500 text-white dark:bg-gray-600'
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      open: 'bg-yellow-500 text-white dark:bg-yellow-600',
      in_progress: 'bg-blue-500 text-white dark:bg-blue-600',
      completed: 'bg-green-500 text-white dark:bg-green-600',
      cancelled: 'bg-red-500 text-white dark:bg-red-600',
    }
    return colors[status] || 'bg-gray-500 text-white dark:bg-gray-600'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Service Requests</h1>
          <p className="text-muted-foreground">
            Manage guest service requests and assign staff
          </p>
        </div>
        <Button onClick={() => setAddingRequest(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Request
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div>
              <CardTitle>Service Requests</CardTitle>
              <CardDescription>
                Active requests requiring attention
              </CardDescription>
            </div>
            <div className="flex flex-col md:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search requests..."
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
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Filter by priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading service requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No service requests found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Room</TableHead>
                    <TableHead>Guest</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((request) => {
                    const booking = request.booking as any
                    const room = request.room as any
                    const staff = request.staff as any

                    return (
                      <TableRow key={request.id}>
                        <TableCell className="font-mono text-xs">
                          {request.id.substring(0, 8)}...
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{request.title}</div>
                          {request.description && (
                            <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                              {request.description}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {room?.room_number || 'N/A'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {booking?.guest
                              ? `${booking.guest.first_name} ${booking.guest.last_name}`
                              : 'N/A'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge className={getPriorityColor(request.priority)}>
                            {request.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(request.status)}>
                            {request.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {staff?.full_name || 'Unassigned'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {format(new Date(request.created_at), 'MMM dd, yyyy')}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {request.due_date
                              ? format(new Date(request.due_date), 'MMM dd, yyyy')
                              : 'N/A'}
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
                              <DropdownMenuItem onClick={() => setEditingRequest(request)}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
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

      {addingRequest && (
        <AddServiceRequestDialog
          open={addingRequest}
          onOpenChange={setAddingRequest}
          onSuccess={() => {
            setAddingRequest(false)
            loadRequests()
            toast({
              title: "Success",
              description: "Service request created successfully.",
            })
          }}
        />
      )}

      {editingRequest && (
        <EditServiceRequestDialog
          request={editingRequest}
          open={!!editingRequest}
          onOpenChange={(open) => !open && setEditingRequest(null)}
          onSuccess={() => {
            setEditingRequest(null)
            loadRequests()
            toast({
              title: "Success",
              description: "Service request updated successfully.",
            })
          }}
        />
      )}
    </div>
  )
}
