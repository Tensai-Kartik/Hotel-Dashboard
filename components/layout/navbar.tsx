"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Bell, Search, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useToast } from "@/hooks/use-toast"
import { logError } from "@/lib/utils"
import { format } from "date-fns"

export function Navbar() {
  const router = useRouter()
  const { toast } = useToast()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    loadUser()
    loadNotifications()
    // Refresh notifications every 30 seconds
    const interval = setInterval(loadNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadUser = async () => {
    try {
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (authUser) {
        setUser(authUser)
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle()
        setProfile(profileData)
      }
    } catch (error) {
      logError('NAVBAR_USER_LOAD_ERROR', error, { function: 'loadUser' })
    }
  }

  const loadNotifications = async () => {
    try {
      const { isDemoMode, generateMockData } = await import('@/lib/demo-mode')
      
      if (isDemoMode()) {
        // In demo mode, show mock notifications including booking requests
        const mockData = generateMockData()
        const pendingBookings = mockData.bookings.filter((b: any) => b.status === 'pending')
        const mockNotifications = pendingBookings.slice(0, 5).map((booking: any) => ({
          id: `demo-notif-${booking.id}`,
          title: 'New Booking Request',
          message: `${booking.guest_id ? 'Guest' : 'New guest'} requested ${booking.room_type_id || 'a room'}`,
          type: 'booking',
          related_id: booking.id,
          is_read: false,
          created_at: booking.created_at,
        }))
        setNotifications(mockNotifications)
        setUnreadCount(mockNotifications.length)
        return
      }

      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return

      // Get notifications and also check for pending bookings
      const [notifsResult, bookingsResult] = await Promise.all([
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', authUser.id)
          .eq('is_read', false)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('bookings')
          .select('id, created_at, guest:guests(first_name, last_name), room_type:room_types(name)')
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(5)
      ])

      const notifs = notifsResult.data || []
      const pendingBookings = bookingsResult.data || []
      
      // Add booking requests as notifications if not already in notifications
      const bookingNotifications = pendingBookings.map((booking: any) => ({
        id: `booking-${booking.id}`,
        title: 'New Booking Request',
        message: `${(booking.guest as any)?.first_name || ''} ${(booking.guest as any)?.last_name || ''} - ${(booking.room_type as any)?.name || 'Room'}`,
        type: 'booking',
        related_id: booking.id,
        is_read: false,
        created_at: booking.created_at,
      }))

      // Combine and deduplicate
      const allNotifications = [...notifs, ...bookingNotifications]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 10)

      setNotifications(allNotifications)
      setUnreadCount(allNotifications.length)
    } catch (error) {
      logError('NAVBAR_NOTIFICATIONS_LOAD_ERROR', error, { function: 'loadNotifications' })
    }
  }

  const handleSignOut = async () => {
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push('/login')
    } catch (error) {
      logError('NAVBAR_SIGNOUT_ERROR', error, { function: 'handleSignOut' })
      toast({
        title: "Error",
        description: "Failed to sign out. Please try again.",
        variant: "destructive",
      })
    }
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase()
    : user?.email?.substring(0, 2).toUpperCase() || 'U'

  return (
    <header className="sticky top-0 z-30 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center gap-4 px-6">
        <div className="flex flex-1 items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search for rooms, guests, bookings..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            {format(currentTime, "PPP 'at' p")}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-xs text-destructive-foreground flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground text-center">
                  No new notifications
                </div>
              ) : (
                notifications.map((notif) => (
                  <DropdownMenuItem 
                    key={notif.id} 
                    className="flex flex-col items-start p-3 cursor-pointer"
                    onClick={() => {
                      if (notif.type === 'booking' && notif.related_id) {
                        router.push('/dashboard')
                      }
                    }}
                  >
                    <div className="font-medium">{notif.title}</div>
                    <div className="text-xs text-muted-foreground">{notif.message}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {format(new Date(notif.created_at), 'MMM dd, hh:mm a')}
                    </div>
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={profile?.avatar_url || user?.user_metadata?.avatar_url} />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {profile?.full_name || user?.email}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

