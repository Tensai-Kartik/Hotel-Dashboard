"use client"

import { Suspense, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { logError } from "@/lib/utils"
import { useRouter, useSearchParams } from "next/navigation"
import { createDemoSession } from "@/lib/demo-mode"

// --- Wrapper needed for Suspense ---
function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)
  const error = searchParams.get("error")

  const handleGoogleLogin = async () => {
    try {
      setLoading(true)
      const supabase = createClient()
      const redirectUrl = process.env.NEXT_PUBLIC_SITE_URL 
        ? `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`
        : `${window.location.origin}/auth/callback`

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
        },
      })

      if (error) router.push("/login?error=auth_failed")
    } catch (error) {
      logError("GOOGLE_LOGIN_ERROR", error, { function: "handleGoogleLogin" })
      router.push("/login?error=unknown")
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    try {
      setDemoLoading(true)
      createDemoSession()
      router.push("/dashboard")
    } catch (error) {
      logError("DEMO_LOGIN_ERROR", error, { function: "handleDemoLogin" })
      router.push("/login?error=demo_failed")
    } finally {
      setDemoLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-3xl font-bold">Sawant Palace</CardTitle>
          <CardDescription className="text-lg">
            Hotel Administration Dashboard
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
              {error === "not_authorized"
                ? "You are not authorized to access this system. Please contact an administrator."
                : error === "auth_failed"
                ? "Authentication failed. Please try again."
                : "An error occurred. Please try again."}
            </div>
          )}

          <Button
            onClick={handleGoogleLogin}
            disabled={loading || demoLoading}
            className="w-full"
            size="lg"
          >
            {loading ? "Signing in..." : "Sign in with Google"}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                Or
              </span>
            </div>
          </div>

          <Button
            onClick={handleDemoLogin}
            disabled={loading || demoLoading}
            variant="outline"
            className="w-full"
            size="lg"
          >
            {demoLoading ? "Entering..." : "Enter as Demo User"}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            {error ? null : "Only authorized users can access this system"}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginContent />
    </Suspense>
  )
}
