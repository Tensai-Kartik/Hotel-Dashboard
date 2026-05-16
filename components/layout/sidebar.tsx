"use client"

import React, { useState, useEffect } from "react"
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

export function Sidebar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(true)
  const [isMobile, setIsMobile] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [hotelName, setHotelName] = useState("Sawant Palace")
  const [logoUrl, setLogoUrl] = useState<string | null>(null)

  useEffect(() => {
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

  useEffect(() => {
    loadBranding()
  }, [])

  const loadBranding = async () => {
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
        setLogoUrl(branding.logo_url || null)
      }
    } catch (error) {
      console.error('Error loading branding:', error)
    }
  }

  const toggleSidebar = () => {
    if (isMobile) {
      setIsMobileMenuOpen(!isMobileMenuOpen)
    } else {
      setIsOpen(!isOpen)
    }
  }

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }

  if (isMobile) {
    return (
      <>
        {/* Mobile Header */}
        <div className="fixed top-0 left-0 right-0 z-50 h-16 bg-card border-b flex items-center justify-between px-4 md:hidden">
          <div className="flex items-center gap-2">
            {logoUrl && (
              <img
                src={logoUrl}
                alt={hotelName}
                className="h-8 w-8 object-contain"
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

  // Desktop Sidebar
  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen bg-card border-r transition-all duration-300 hidden md:block",
        isOpen ? "w-64" : "w-20"
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex flex-col border-b px-6 py-3 gap-2">
          {logoUrl && (
            <div className={cn("transition-all", !isOpen && "opacity-0 h-0 overflow-hidden", isOpen && "h-12 mb-2")}>
              <img
                src={logoUrl}
                alt={hotelName}
                className="h-10 w-auto max-w-[120px] object-contain"
              />
            </div>
          )}
          <div className="flex h-10 items-center justify-between">
            <h1 className={cn("font-bold text-lg transition-opacity", !isOpen && "opacity-0 w-0 overflow-hidden")}>
              {hotelName}
            </h1>
            {!isOpen && !logoUrl && (
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold">
                SP
              </div>
            )}
            {!isOpen && logoUrl && (
              <div className="w-8 h-8 rounded overflow-hidden flex items-center justify-center">
                <img
                  src={logoUrl}
                  alt={hotelName}
                  className="h-8 w-8 object-contain"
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
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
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
          })}
        </nav>
      </div>
    </aside>
  )
}

