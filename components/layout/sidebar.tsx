"use client"

import React, { useState, useEffect, useMemo, useCallback } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  UserCog,
  Bed,
  Calendar,
  Wrench,
  BarChart3,
  Star,
  DollarSign,
  Settings,
  CreditCard,
  Menu,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/guests", label: "Guests", icon: Users },
  { href: "/staff", label: "Staff", icon: UserCog },
  { href: "/rooms", label: "Rooms", icon: Bed },
  { href: "/reception", label: "Reception", icon: Calendar },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/service-requests", label: "Service Requests", icon: Wrench },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/reviews", label: "Reviews", icon: Star },
  { href: "/rates", label: "Rates", icon: DollarSign },
  { href: "/settings", label: "Settings", icon: Settings },
]

const BRANDING_CACHE_KEY = 'hotel_branding_cache'
const BRANDING_CACHE_TIMEOUT = 5 * 60 * 1000 // 5 minutes

// Get branding from cache (only call on client side after mount)
function getInitialBranding() {
  if (typeof window === 'undefined') {
    return { name: "Sawant Palace", logoUrl: null }
  }
  
  try {
    const cached = localStorage.getItem(BRANDING_CACHE_KEY)
    if (cached) {
      const parsed = JSON.parse(cached)
      if (parsed.timestamp && Date.now() - parsed.timestamp < BRANDING_CACHE_TIMEOUT) {
        return {
          name: parsed.name || "Sawant Palace",
          logoUrl: parsed.logo_url || null
        }
      }
    }
  } catch (e) {
    // Ignore cache errors
  }
  
  return { name: "Sawant Palace", logoUrl: null }
}

export const Sidebar = React.memo(function Sidebar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(true)
  const [isMobile, setIsMobile] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  
  // Initialize with default values to prevent hydration mismatch
  // Will be updated after mount from cache/API
  const [hotelName, setHotelName] = useState("Sawant Palace")
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  useEffect(() => {
    setMounted(true)
    
    // Load initial branding from cache after mount
    const initialBranding = getInitialBranding()
    setHotelName(initialBranding.name)
    setLogoUrl(initialBranding.logoUrl)
    
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      if (window.innerWidth >= 768) {
        setIsMobileMenuOpen(false)
      }
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const loadBranding = useCallback(async () => {
    try {
      // Check cache first
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem(BRANDING_CACHE_KEY)
          if (cached) {
            const parsed = JSON.parse(cached)
            if (parsed.timestamp && Date.now() - parsed.timestamp < BRANDING_CACHE_TIMEOUT) {
              // Use cached data
              setHotelName(parsed.name || "Sawant Palace")
              setLogoUrl(parsed.logo_url || null)
              return
            }
          }
        } catch (e) {
          // Continue to fetch if cache is invalid
        }
      }

      const supabase = createClient()
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .eq('key', 'hotel_branding')
        .maybeSingle()

      if (!error && data) {
        const branding = data.value as any
        const name = branding.name || "Sawant Palace"
        const logo = branding.logo_url || null
        
        setHotelName(name)
        setLogoUrl(logo)
        
        // Cache the result
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify({
              name,
              logo_url: logo,
              timestamp: Date.now()
            }))
          } catch (e) {
            // Ignore cache write errors
          }
        }
      }
    } catch (error) {
      console.error('Error loading branding:', error)
    }
  }, [])

  useEffect(() => {
    // Load branding in background (cache already used for initial render)
    loadBranding()
    // Refresh branding every 5 minutes
    const interval = setInterval(loadBranding, BRANDING_CACHE_TIMEOUT)
    return () => clearInterval(interval)
  }, [loadBranding])

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      setIsMobileMenuOpen(!isMobileMenuOpen)
    } else {
      setIsOpen(!isOpen)
    }
  }, [isMobile, isMobileMenuOpen, isOpen])

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false)
  }, [])

  if (isMobile) {
    return (
      <>
        {/* Mobile Header */}
        <div className="fixed top-0 left-0 right-0 z-50 h-16 bg-card border-b flex items-center justify-between px-4 md:hidden">
          <div className="flex items-center gap-2">
            {mounted && logoUrl && (
              <img
                src={logoUrl}
                alt={hotelName}
                className="h-8 w-8 object-contain"
                loading="eager"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                }}
              />
            )}
            <h1 className="font-bold text-lg">{hotelName}</h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </Button>
        </div>

        {/* Mobile Sidebar Overlay */}
        {isMobileMenuOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/50 z-40 md:hidden"
              onClick={closeMobileMenu}
            />
            <aside className="fixed left-0 top-16 z-40 h-[calc(100vh-4rem)] w-64 bg-card border-r shadow-lg md:hidden">
              <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={true}
                      onClick={closeMobileMenu}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
              </nav>
            </aside>
          </>
        )}
      </>
    )
  }

  // Desktop Sidebar - memoized navigation items
  const navigationItems = useMemo(() => {
    return navItems.map((item) => {
      const Icon = item.icon
      const isActive = pathname === item.href
      return (
        <Link
          key={item.href}
          href={item.href}
          prefetch={true}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            isActive
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          )}
          title={!isOpen ? item.label : undefined}
        >
          <Icon className="h-5 w-5 flex-shrink-0" />
          {isOpen && <span className="truncate">{item.label}</span>}
        </Link>
      )
    })
  }, [pathname, isOpen])

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-card border-r transition-all duration-200 hidden md:block",
        isOpen ? "w-64" : "w-20"
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex flex-col border-b px-6 py-3 gap-2">
          {mounted && logoUrl && isOpen && (
            <div className="h-12 mb-2">
              <img
                src={logoUrl}
                alt={hotelName}
                className="h-10 w-auto max-w-[120px] object-contain"
                loading="eager"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                }}
              />
            </div>
          )}
          <div className="flex h-10 items-center justify-between">
            {isOpen && (
              <h1 className="font-bold text-lg">
                {hotelName}
              </h1>
            )}
            {!isOpen && !(mounted && logoUrl) && (
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold">
                SP
              </div>
            )}
            {!isOpen && mounted && logoUrl && (
              <div className="w-8 h-8 rounded overflow-hidden flex items-center justify-center">
                <img
                  src={logoUrl}
                  alt={hotelName}
                  className="h-8 w-8 object-contain"
                  loading="eager"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none'
                  }}
                />
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="ml-auto"
              aria-label="Toggle sidebar"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
          {navigationItems}
        </nav>
      </div>
    </aside>
  )
})

