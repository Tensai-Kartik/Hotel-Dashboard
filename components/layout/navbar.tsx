"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Bell, Search, LogOut, Moon, Sun, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DeclineBookingDialog } from "@/components/bookings/decline-booking-dialog"
import { AssignRoomDialog } from "@/components/bookings/assign-room-dialog"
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
import { useTheme } from "next-themes"
import { useUserDemo } from "@/hooks/use-user-demo"

export function Navbar() {
  const router = useRouter()
  const { toast } = useToast()
  const { theme, setTheme } = useTheme()
  const { isDemo } = useUserDemo()
  const [mounted, setMounted] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [processingBooking, setProcessingBooking] = useState<string | null>(null)
  const [decliningBooking, setDecliningBooking] = useState<any>(null)
  const [assigningRoom, setAssigningRoom] = useState<any>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    loadUser()
  }, [])

  useEffect(() => {
    // Only load notifications after user is loaded
    if (user?.email) {
      loadNotifications()
      // Refresh notifications every 30 seconds
      const interval = setInterval(loadNotifications, 30000)
      return () => clearInterval(interval)
    } else {
      // Clear notifications if no user
      setNotifications([])
      setUnreadCount(0)
    }
  }, [user?.email]) // Only reload when user email changes, NOT isDemo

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
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) {
        setNotifications([])
        setUnreadCount(0)
        return
      }

      // STRICT CHECK: ONLY show mock data if email is exactly 'demo@sawantpalace.com'
      // Do NOT use isDemoMode() as it checks localStorage which might be set incorrectly
      const userEmail = authUser.email
      const isDemoUser = userEmail === 'demo@sawantpalace.com'
      
      // ONLY show mock data for demo users - for production users, skip mock data entirely
      if (isDemoUser) {
        const { generateMockData } = await import('@/lib/demo-mode')
        // In demo mode, show mock notifications including booking requests
        const mockData = generateMockData()
        const pendingBookings = mockData.bookings.filter((b: any) => b.status === 'pending')
        const mockNotifications = pendingBookings.slice(0, 10).map((booking: any) => ({
          id: `demo-notif-${booking.id}`,
          title: 'New Booking Request',
          message: `${booking.guest_id ? 'Guest' : 'New guest'} requested ${booking.room_type_id || 'a room'}`,
          details: booking.checkin && booking.checkout 
            ? `${format(new Date(booking.checkin), 'MMM dd')} → ${format(new Date(booking.checkout), 'MMM dd')}`
            : '',
          type: 'booking',
          related_id: booking.id,
          is_read: false,
          created_at: booking.created_at,
        }))
        setNotifications(mockNotifications)
        setUnreadCount(mockNotifications.length)
        return
      }
    } catch (error) {
      logError('NAVBAR_NOTIFICATIONS_LOAD_ERROR', error, { function: 'loadNotifications' })
      // On error, clear notifications for non-demo users
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (authUser?.email !== 'demo@sawantpalace.com') {
        setNotifications([])
        setUnreadCount(0)
      }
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

  const handleAcceptBooking = async (bookingId: string) => {
    try {
      setProcessingBooking(bookingId)
      const response = await fetch(`/api/bookings/${bookingId}/accept`, {
        method: 'POST',
      })

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error || 'Failed to accept booking')
      }

      const result = await response.json()

      toast({
        title: "Success",
        description: "Booking has been confirmed.",
      })

      // Remove from notifications
      setNotifications(notifications.filter(n => n.related_id !== bookingId || n.type !== 'booking'))
      loadNotifications()
      
      // Load booking details and show room assignment dialog
      const supabase = createClient()
      const { data: booking } = await supabase
        .from('bookings')
        .select(`
          *,
          guest:guests(*),
          room_type:room_types(*)
        `)
        .eq('id', bookingId)
        .maybeSingle()

      if (booking) {
        setAssigningRoom(booking)
      }

      router.refresh()
    } catch (error) {
      logError('NOTIFICATION_ACCEPT_ERROR', error, { bookingId: bookingId })
      toast({
        title: "Error",
        description: "Failed to accept booking. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessingBooking(null)
    }
  }

  const handleDeclineBookingClick = async (bookingId: string) => {
    try {
      // Check if this is a demo booking - only allow for demo users
      const isDemoBooking = bookingId?.startsWith('demo-')
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (isDemoBooking && authUser?.email === 'demo@sawantpalace.com') {
        toast({
          title: "Demo Mode",
          description: "This is a demo booking. Real bookings will be processed normally.",
        })
        return
      }

      // Load booking details for the dialog
      const { data: booking } = await supabase
        .from('bookings')
        .select(`
          *,
          guest:guests(*),
          room_type:room_types(*)
        `)
        .eq('id', bookingId)
        .maybeSingle()

      if (booking) {
        setDecliningBooking(booking)
      }
    } catch (error) {
      logError('LOAD_BOOKING_FOR_DECLINE_ERROR', error, { bookingId })
      toast({
        title: "Error",
        description: "Failed to load booking details.",
        variant: "destructive",
      })
    }
  }

  const handleDeclineBookingConfirm = async () => {
    if (!decliningBooking) return

    try {
      // Check if this is a demo booking - only allow for demo users
      const isDemoBooking = decliningBooking.id?.startsWith('demo-')
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (isDemoBooking && authUser?.email === 'demo@sawantpalace.com') {
        toast({
          title: "Demo Mode",
          description: "This is a demo booking. Real bookings will be processed normally.",
        })
        setDecliningBooking(null)
        return
      }

      setProcessingBooking(decliningBooking.id)
      const response = await fetch(`/api/bookings/${decliningBooking.id}/decline`, {
        method: 'POST',
      })

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error || 'Failed to decline booking')
      }

      toast({
        title: "Success",
        description: "Booking has been declined and guest has been removed from database.",
      })

      // Remove from notifications
      setNotifications(notifications.filter(n => n.related_id !== decliningBooking.id || n.type !== 'booking'))
      setDecliningBooking(null)
      loadNotifications()
      router.refresh()
    } catch (error) {
      logError('NOTIFICATION_DECLINE_ERROR', error, { bookingId: decliningBooking.id })
      toast({
        title: "Error",
        description: "Failed to decline booking. Please try again.",
        variant: "destructive",
      })
    } finally {
      setProcessingBooking(null)
    }
  }

  const handleRoomAssigned = () => {
    setAssigningRoom(null)
    router.refresh()
  }

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.substring(0, 2).toUpperCase() || 'U'

  // Get avatar URL - try profile avatar first, then user metadata (from OAuth providers like Google)
  // OAuth providers typically provide full URLs, but we'll use whatever is available
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture || undefined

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

        <div className="flex items-center gap-3">
          <div className="text-sm text-muted-foreground">
            {format(currentTime, "PPP 'at' p")}
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
          >
            {mounted && theme === 'dark' ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </Button>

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
                  <div key={notif.id} className="p-3 border-b last:border-b-0">
                    <div className="font-medium">{notif.title}</div>
                    <div className="text-xs text-muted-foreground">{notif.message}</div>
                    {notif.details && (
                      <div className="text-xs text-muted-foreground mt-1">{notif.details}</div>
                    )}
                    <div className="text-xs text-muted-foreground mt-1 mb-2">
                      {format(new Date(notif.created_at), 'MMM dd, hh:mm a')}
                    </div>
                    {notif.type === 'booking' && notif.related_id && (
                      <div className="flex gap-2 mt-2">
                        <Button
                          size="sm"
                          variant="default"
                          className="flex-1 h-7 text-xs"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleAcceptBooking(notif.related_id)
                          }}
                          disabled={processingBooking === notif.related_id}
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="flex-1 h-7 text-xs"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeclineBookingClick(notif.related_id)
                          }}
                          disabled={processingBooking === notif.related_id}
                        >
                          <X className="h-3 w-3 mr-1" />
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={avatarUrl} alt={profile?.full_name || user?.email || 'User'} />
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

      {decliningBooking && (
        <DeclineBookingDialog
          booking={decliningBooking}
          open={!!decliningBooking}
          onOpenChange={(open) => !open && setDecliningBooking(null)}
          onConfirm={handleDeclineBookingConfirm}
        />
      )}

      {assigningRoom && (
        <AssignRoomDialog
          booking={assigningRoom}
          open={!!assigningRoom}
          onOpenChange={(open) => !open && setAssigningRoom(null)}
          onSuccess={handleRoomAssigned}
        />
      )}
    </header>
  )
}

