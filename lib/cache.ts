import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

/**
 * Cached Supabase client for server components
 * React cache ensures the same request gets the same client instance
 */
export const getCachedSupabase = cache(async () => {
  return await createClient()
})

/**
 * Cached room types fetch
 */
export const getCachedRoomTypes = cache(async () => {
  const supabase = await getCachedSupabase()
  const { data, error } = await supabase
    .from('room_types')
    .select('*')
    .eq('is_active', true)
    .order('name')
  
  if (error) throw error
  return data || []
})

