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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MoreHorizontal, Plus, Search, Edit, Trash2, Calendar, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import React from "react"
import { AddStaffDialog } from "@/components/staff/add-staff-dialog"
import { EditStaffDialog } from "@/components/staff/edit-staff-dialog"
import { DeleteStaffDialog } from "@/components/staff/delete-staff-dialog"
import { AttendanceDialog } from "@/components/staff/attendance-dialog"
import type { Staff } from "@/types"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"
import { useRealtime } from "@/lib/use-realtime"

export default function StaffPage() {
  const { toast } = useToast()
  const [staff, setStaff] = useState<Staff[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [sortField, setSortField] = useState<keyof Staff | "">("")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [addingStaff, setAddingStaff] = useState(false)
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null)
  const [deletingStaff, setDeletingStaff] = useState<Staff | null>(null)
  const [viewingAttendance, setViewingAttendance] = useState<Staff | null>(null)

  const handleSort = (field: keyof Staff) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const SortIcon = ({ field }: { field: keyof Staff }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 ml-1" />
    return sortDirection === "asc" ? (
      <ArrowUp className="h-4 w-4 ml-1" />
    ) : (
      <ArrowDown className="h-4 w-4 ml-1" />
    )
  }

  const sortedStaff = useMemo(() => {
    if (!sortField) return staff

    const sorted = [...staff]
    sorted.sort((a, b) => {
      const aVal = (a as any)[sortField]
      const bVal = (b as any)[sortField]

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
  }, [staff, sortField, sortDirection])

  useEffect(() => {
    loadStaff()
  }, [])

  useEffect(() => {
    // Reload when filters change
    if (!loading) {
      loadStaff()
    }
  }, [statusFilter, searchQuery])

  const loadStaff = async () => {
    try {
      setLoading(true)
      
      if (isDemoMode()) {
        const mockData = generateMockData()
        // Generate mock staff data
        const mockStaff = Array.from({ length: 5 }, (_, i) => ({
          id: `demo-staff-${i + 1}`,
          full_name: ['John Manager', 'Sarah Receptionist', 'Mike Housekeeping', 'Priya Chef', 'Raj Security'][i],
          email: `staff${i + 1}@sawantpalace.com`,
          phone: `+91 98765${43210 + i}`,
          role: ['Manager', 'Receptionist', 'Housekeeping', 'Chef', 'Security'][i],
          department: ['Management', 'Front Desk', 'Housekeeping', 'Kitchen', 'Security'][i],
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }))
        setStaff(mockStaff as Staff[])
        setLoading(false)
        return
      }
      
      const supabase = createClient()
      
      let query = supabase
        .from('staff')
        .select('*')
        .order('created_at', { ascending: false })

      if (searchQuery) {
        query = query.or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%,role.ilike.%${searchQuery}%`)
      }

      if (statusFilter !== "all") {
        if (statusFilter === "active") {
          query = query.eq('is_active', true)
        } else if (statusFilter === "inactive") {
          query = query.eq('is_active', false)
        }
      }

      const { data, error } = await query

      let staffData: Staff[] = []

      if (error || !data || data.length === 0) {
        // If error or no data, try mock data if in demo mode
        if (isDemoMode()) {
          const mockData = generateMockData()
          const mockStaff = Array.from({ length: 5 }, (_, i) => ({
            id: `demo-staff-${i + 1}`,
            full_name: ['John Manager', 'Sarah Receptionist', 'Mike Housekeeping', 'Priya Chef', 'Raj Security'][i],
            email: `staff${i + 1}@sawantpalace.com`,
            phone: `+91 98765${43210 + i}`,
            role: ['Manager', 'Receptionist', 'Housekeeping', 'Chef', 'Security'][i],
            department: ['Management', 'Front Desk', 'Housekeeping', 'Kitchen', 'Security'][i],
            is_active: i < 4, // Make last one inactive for testing
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }))
          staffData = mockStaff as Staff[]
        } else if (data) {
          staffData = data
        }
      } else {
        staffData = data
      }

      // Apply filters client-side (works for both Supabase and mock data)
      let filteredStaff = staffData

      if (statusFilter !== "all") {
        if (statusFilter === "active") {
          filteredStaff = filteredStaff.filter(s => s.is_active === true)
        } else if (statusFilter === "inactive") {
          filteredStaff = filteredStaff.filter(s => s.is_active === false)
        }
      }

      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase()
        filteredStaff = filteredStaff.filter(s => 
          s.full_name?.toLowerCase().includes(searchLower) ||
          s.email?.toLowerCase().includes(searchLower) ||
          s.role?.toLowerCase().includes(searchLower) ||
          s.phone?.toLowerCase().includes(searchLower)
        )
      }

      setStaff(filteredStaff)
    } catch (error) {
      logError('STAFF_LOAD_ERROR', error, { function: 'loadStaff' })
      toast({
        title: "Error",
        description: "Failed to load staff. Please refresh the page.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadStaff()
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, statusFilter])

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Staff</h1>
          <p className="text-muted-foreground">
            Manage staff members and track attendance
          </p>
        </div>
        <Button onClick={() => setAddingStaff(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Staff
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex flex-col md:flex-row gap-2 flex-1">
              <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search staff..."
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
                  <SelectItem value="all">All Staff</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading staff...
            </div>
          ) : sortedStaff.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No staff members found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button
                        onClick={() => handleSort("full_name" as keyof Staff)}
                        className="flex items-center hover:text-foreground"
                      >
                        Staff Member
                        <SortIcon field={"full_name" as keyof Staff} />
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort("role" as keyof Staff)}
                        className="flex items-center hover:text-foreground"
                      >
                        Role
                        <SortIcon field={"role" as keyof Staff} />
                      </button>
                    </TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedStaff.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={member.avatar_url} />
                            <AvatarFallback>
                              {getInitials(member.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{member.full_name}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{member.role || 'N/A'}</span>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{member.email || 'N/A'}</div>
                          <div className="text-muted-foreground">{member.phone || 'N/A'}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {member.is_active ? (
                          <Badge className="bg-green-500 text-white dark:bg-green-600">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setViewingAttendance(member)}>
                              <Calendar className="mr-2 h-4 w-4" />
                              View Attendance
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditingStaff(member)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeletingStaff(member)}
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

      {addingStaff && (
        <AddStaffDialog
          open={addingStaff}
          onOpenChange={setAddingStaff}
          onSuccess={() => {
            setAddingStaff(false)
            loadStaff()
            toast({
              title: "Success",
              description: "Staff member added successfully.",
            })
          }}
        />
      )}

      {editingStaff && (
        <EditStaffDialog
          staff={editingStaff}
          open={!!editingStaff}
          onOpenChange={(open) => !open && setEditingStaff(null)}
          onSuccess={() => {
            setEditingStaff(null)
            loadStaff()
            toast({
              title: "Success",
              description: "Staff member updated successfully.",
            })
          }}
        />
      )}

      {deletingStaff && (
        <DeleteStaffDialog
          staff={deletingStaff}
          open={!!deletingStaff}
          onOpenChange={(open) => !open && setDeletingStaff(null)}
          onSuccess={() => {
            setDeletingStaff(null)
            loadStaff()
            toast({
              title: "Success",
              description: "Staff member deleted successfully.",
            })
          }}
        />
      )}

      {viewingAttendance && (
        <AttendanceDialog
          staff={viewingAttendance}
          open={!!viewingAttendance}
          onOpenChange={(open) => !open && setViewingAttendance(null)}
        />
      )}
    </div>
  )
}
