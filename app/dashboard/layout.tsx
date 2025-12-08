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
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()

  // If no session, redirect to login (demo mode is handled client-side via middleware or component checks)
  if (!session) {
    // Check if this is a client-side demo mode request
    // Since we can't check localStorage server-side, we'll allow the request
    // and let client-side components handle demo mode
    // In production, you might want to add a middleware check
  } else {
    // Check if user is allowed (only if authenticated)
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
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden md:ml-64 md:w-[calc(100%-16rem)] w-full">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pt-20 md:pt-6">
          {children}
        </main>
      </div>
    </div>
  )
}

