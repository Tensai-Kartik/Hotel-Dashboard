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

  if (!session) {
    redirect("/login")
  }

  // Check if user is allowed
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { data: allowedUser } = await supabase
      .from('allowed_users')
      .select('*')
      .eq('email', user.email)
      .maybeSingle()

    if (!allowedUser) {
      redirect("/login?error=not_authorized")
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden ml-64 w-[calc(100%-16rem)]">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

