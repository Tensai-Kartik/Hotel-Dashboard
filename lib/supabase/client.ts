import { createBrowserClient } from '@supabase/ssr'
import { logError } from '@/lib/utils'

export function createClient() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Missing Supabase environment variables')
    }

    return createBrowserClient(supabaseUrl, supabaseAnonKey)
  } catch (error) {
    logError('SUPABASE_CLIENT_CREATE_ERROR', error, {
      function: 'createClient',
    })
    throw error
  }
}



