"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { logError } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, Plus, Trash2 } from "lucide-react"
import { AddUserDialog } from "@/components/settings/add-user-dialog"
import { ImageUpload } from "@/components/ui/image-upload"
import type { AllowedUser } from "@/types"

export default function SettingsPage() {
  const { toast } = useToast()
  const [allowedUsers, setAllowedUsers] = useState<AllowedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [addingUser, setAddingUser] = useState(false)
  const [hotelName, setHotelName] = useState("Sawant Palace")
  const [copyright, setCopyright] = useState("© Sawant Palace")
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [savingBranding, setSavingBranding] = useState(false)

  useEffect(() => {
    loadSettings()
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      setLoading(true)
      const supabase = createClient()
      const { data, error } = await supabase
        .from('allowed_users')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setAllowedUsers(data || [])
    } catch (error) {
      logError('SETTINGS_USERS_LOAD_ERROR', error, { function: 'loadUsers' })
    } finally {
      setLoading(false)
    }
  }

  const loadSettings = async () => {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .eq('key', 'hotel_branding')
        .maybeSingle()

      if (!error && data) {
        const branding = data.value as any
        setHotelName(branding.name || "Sawant Palace")
        setCopyright(branding.copyright || "© Sawant Palace")
        setLogoUrl(branding.logo_url || null)
      }
    } catch (error) {
      logError('SETTINGS_LOAD_ERROR', error, { function: 'loadSettings' })
    }
  }

  const handleDeleteUser = async (userId: string) => {
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('allowed_users')
        .delete()
        .eq('id', userId)

      if (error) throw error
      loadUsers()
      toast({
        title: "Success",
        description: "User removed successfully.",
      })
    } catch (error) {
      logError('DELETE_USER_ERROR', error, { function: 'handleDeleteUser', userId })
      toast({
        title: "Error",
        description: "Failed to remove user. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleSaveBranding = async () => {
    try {
      setSavingBranding(true)
      const supabase = createClient()
      const { error } = await supabase
        .from('app_settings')
        .upsert({
          key: 'hotel_branding',
          value: {
            name: hotelName,
            copyright: copyright,
            logo_url: logoUrl,
          },
        })

      if (error) throw error
      toast({
        title: "Success",
        description: "Branding settings saved successfully.",
      })
      // Reload the page to update sidebar
      window.location.reload()
    } catch (error) {
      logError('SAVE_BRANDING_ERROR', error, { function: 'handleSaveBranding' })
      toast({
        title: "Error",
        description: "Failed to save branding settings.",
        variant: "destructive",
      })
    } finally {
      setSavingBranding(false)
    }
  }

  const checkIntegrationStatus = () => {
    // Note: These are server-side only env vars, so we can't check them directly in client
    // In production, you'd want to create an API route to check these
    // For now, we'll show a note that they need to be configured server-side
    return {
      email: false, // Checked server-side only
      sms: false, // Checked server-side only
    }
  }

  const integrations = checkIntegrationStatus()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage system settings and configurations
        </p>
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList>
          <TabsTrigger value="users">User Management</TabsTrigger>
          <TabsTrigger value="branding">Hotel Branding</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Allowed Users</CardTitle>
                  <CardDescription>
                    Manage users who can access the admin dashboard
                  </CardDescription>
                </div>
                <Button onClick={() => setAddingUser(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add User
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading users...
                </div>
              ) : allowedUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No allowed users found.
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead className="w-[100px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allowedUsers.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.email}</TableCell>
                          <TableCell>
                            <Badge>{user.role}</Badge>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Remove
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
        </TabsContent>

        <TabsContent value="branding" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Hotel Branding</CardTitle>
              <CardDescription>
                Customize hotel name and copyright text
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="logo">Logo</Label>
                <ImageUpload
                  value={logoUrl}
                  onChange={setLogoUrl}
                  bucket="hotel-logo"
                  label="Hotel Logo"
                  disabled={savingBranding}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Upload your hotel logo. It will appear in the sidebar above the hotel name.
                </p>
              </div>
              <div>
                <Label htmlFor="hotel_name">Hotel Name</Label>
                <Input
                  id="hotel_name"
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="copyright">Copyright Text</Label>
                <Input
                  id="copyright"
                  value={copyright}
                  onChange={(e) => setCopyright(e.target.value)}
                />
              </div>
              <Button onClick={handleSaveBranding} disabled={savingBranding}>
                {savingBranding ? "Saving..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Integration Status</CardTitle>
              <CardDescription>
                View status of connected services
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <div className="font-medium">Email Service</div>
                  <div className="text-sm text-muted-foreground">
                    Booking notifications
                  </div>
                </div>
                <Badge variant="secondary">Check Server Config</Badge>
              </div>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <div className="font-medium">SMS Service</div>
                  <div className="text-sm text-muted-foreground">
                    Booking notifications
                  </div>
                </div>
                <Badge variant="secondary">Check Server Config</Badge>
              </div>
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">
                  To configure integrations, update your environment variables in your deployment platform (e.g., Vercel).
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {addingUser && (
        <AddUserDialog
          open={addingUser}
          onOpenChange={setAddingUser}
          onSuccess={() => {
            setAddingUser(false)
            loadUsers()
            toast({
              title: "Success",
              description: "User added successfully.",
            })
          }}
        />
      )}
    </div>
  )
}
