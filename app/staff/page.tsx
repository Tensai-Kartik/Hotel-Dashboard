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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, Plus, Search, Edit, Trash2, Calendar } from "lucide-react"
import { AddStaffDialog } from "@/components/staff/add-staff-dialog"
import { EditStaffDialog } from "@/components/staff/edit-staff-dialog"
import { DeleteStaffDialog } from "@/components/staff/delete-staff-dialog"
import { AttendanceDialog } from "@/components/staff/attendance-dialog"
import type { Staff } from "@/types"
import { isDemoMode, generateMockData } from "@/lib/demo-mode"

export default function StaffPage() {
  const { toast } = useToast()
  const [staff, setStaff] = useState<Staff[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [addingStaff, setAddingStaff] = useState(false)
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null)
  const [deletingStaff, setDeletingStaff] = useState<Staff | null>(null)
  const [viewingAttendance, setViewingAttendance] = useState<Staff | null>(null)

  useEffect(() => {
    loadStaff()
  }, [])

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

      const { data, error } = await query

      if (error) throw error
      setStaff(data || [])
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
  }, [searchQuery])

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
            <div>
              <CardTitle>Staff Members</CardTitle>
              <CardDescription>
                View and manage all staff members
              </CardDescription>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search staff..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading staff...
            </div>
          ) : staff.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No staff members found. {searchQuery && "Try adjusting your search."}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Staff Member</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staff.map((member) => (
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
