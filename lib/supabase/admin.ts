import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { logError } from '@/lib/utils'

export function createAdminClient() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Missing Supabase admin environment variables')
    }

    return createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  } catch (error) {
    logError('SUPABASE_ADMIN_CLIENT_CREATE_ERROR', error, {
      function: 'createAdminClient',
    })
    throw error
  }
}



