"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { isDemoMode } from "@/lib/demo-mode"

export function useUserDemo() {
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined)
  const [isDemo, setIsDemo] = useState(false)

  useEffect(() => {
    const loadUser = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        const email = user?.email
        setUserEmail(email)
        setIsDemo(isDemoMode(email))
      } catch (error) {
        setUserEmail(undefined)
        setIsDemo(false)
      }
    }
    loadUser()
  }, [])

  return { userEmail, isDemo }
}

