// lib/supabase/server.ts
import { createServerClient, type CookieOptions } from "@supabase/ssr"
import { cookies } from "next/headers"
import { logError } from "@/lib/utils"

export function createClient() {
  try {
    const cookieStore = cookies()
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error("Missing Supabase environment variables")
    }

    // IMPORTANT:
    // In Server Components we are *not allowed* to modify cookies.
    // So set/remove are NO-OPs here. They will only be used for reading.
    return createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(_name: string, _value: string, _options: CookieOptions) {
          // no-op here: cookie writes are only allowed in
          // Route Handlers or Server Actions.
        },
        remove(_name: string, _options: CookieOptions) {
          // no-op
        },
      },
    })
  } catch (error) {
    logError("SUPABASE_SERVER_CLIENT_CREATE_ERROR", error, {
      function: "createClient",
    })
    throw error
  }
}
