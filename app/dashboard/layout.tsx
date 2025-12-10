import React from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { Navbar } from "@/components/layout/navbar"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Run auth check in parallel, don't block rendering
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (session) {
    // Check if user is allowed (only if authenticated) - non-blocking
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.email) {
      const { data: allowedUser } = await supabase
        .from('allowed_users')
        .select('*')
        .eq('email', user.email)
        .maybeSingle()

      if (!allowedUser) {
        redirect("/login?error=not_authorized")
      }
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden md:ml-64 md:w-[calc(100%-16rem)] w-full">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pt-16 md:pt-6 animate-page-transition">
          {children}
        </main>
      </div>
    </div>
  )
}

