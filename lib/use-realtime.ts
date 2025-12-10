/**
 * Custom hook for real-time Supabase subscriptions
 * Automatically updates data when changes occur in the database
 */

import { useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface UseRealtimeOptions {
  table: string
  filter?: string
  onInsert?: (payload: any) => void
  onUpdate?: (payload: any) => void
  onDelete?: (payload: any) => void
  enabled?: boolean
}

export function useRealtime(options: UseRealtimeOptions) {
  const channelRef = useRef<any>(null)
  const callbacksRef = useRef(options)

  // Update callbacks ref when they change
  useEffect(() => {
    callbacksRef.current = options
  }, [options.onInsert, options.onUpdate, options.onDelete])

  useEffect(() => {
    if (options.enabled === false) return

    const supabase = createClient()
    const channelName = `realtime:${options.table}-${Date.now()}`

    // Create a channel for this table
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: options.table,
          ...(options.filter ? { filter: options.filter } : {}),
        },
        (payload: any) => {
          switch (payload.eventType) {
            case 'INSERT':
              callbacksRef.current.onInsert?.(payload)
              break
            case 'UPDATE':
              callbacksRef.current.onUpdate?.(payload)
              break
            case 'DELETE':
              callbacksRef.current.onDelete?.(payload)
              break
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`Subscribed to realtime: ${options.table}`)
        }
      })

    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [options.table, options.filter, options.enabled])

  return channelRef.current
}

