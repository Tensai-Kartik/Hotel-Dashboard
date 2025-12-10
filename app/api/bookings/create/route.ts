import { NextResponse } from 'next/server'
import { logError } from '@/lib/utils'

export const runtime = 'nodejs' // important: ensure Node runtime (not edge)

export async function POST(req: Request) {
  try {
    const body = await req.json()

    // Booking creation logic is handled in the create-booking-dialog component
    // This endpoint is kept for backward compatibility if needed

    return NextResponse.json({ ok: true })
  } catch (error) {
    logError('CREATE_BOOKING_API_ERROR', error, {
      function: 'POST /api/bookings/create',
    })
    return NextResponse.json(
      { ok: false, error: 'Failed to create booking' },
      { status: 500 },
    )
  }
}
