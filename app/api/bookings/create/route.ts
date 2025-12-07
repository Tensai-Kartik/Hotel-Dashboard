import { NextResponse } from 'next/server'
import { appendBookingToSheet } from '@/lib/sheets'
import { logError } from '@/lib/utils'

export const runtime = 'nodejs' // important: ensure Node runtime (not edge)

export async function POST(req: Request) {
  try {
    const body = await req.json()

    // Map incoming body to sheet row here
    // Adjust fields to match your sheet columns
    const row = [
      new Date().toISOString(),
      body.lastName ?? '',
      body.phoneNumber ?? '',
      body.time ?? '',
      body.checkout ?? '',
      body.email ?? '',
      body.firstName ?? '',
      body.roomType ?? '',
      body.rooms ?? '',
      body.address ?? '',
      body.extraRequest ?? '',
      body.checkin ?? '',
      body.source ?? '',
    ]

    await appendBookingToSheet(row)

    return NextResponse.json({ ok: true })
  } catch (error) {
    logError('CREATE_BOOKING_API_ERROR', error, {
      function: 'POST /api/bookings/create',
    })
    return NextResponse.json({ ok: false, error: 'Failed to create booking' }, { status: 500 })
  }
}