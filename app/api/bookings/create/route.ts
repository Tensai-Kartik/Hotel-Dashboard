import { NextResponse } from 'next/server'
import { appendBookingToSheets } from '@/lib/sheets'
import { logError } from '@/lib/utils'

export const runtime = 'nodejs' // important: ensure Node runtime (not edge)

export async function POST(req: Request) {
  try {
    const body = await req.json()

    // Build an object, not an array
    // Make sure these keys match what you use inside appendBookingToSheets
    const bookingData: Record<string, string> = {
      Date: new Date().toISOString(),
      no_of_people_child: String(body.no_of_people_child ?? ''),
      no_of_people_adult: String(body.no_of_people_adult ?? ''),
      email: body.email ?? '',
      time: body.time ?? '',
      any_extra_request: body.any_extra_request ?? '',
      no_of_rooms: String(body.no_of_rooms ?? ''),
      message_to_us: body.message_to_us ?? '',
      room_type: body.room_type ?? '',
      checkin: body.checkin ?? '',
      checkout: body.checkout ?? '',
      phone: body.phone ?? '',
      address: body.address ?? '',
      how_did_you_hear_about_us: body.how_did_you_hear_about_us ?? '',
      first_name: body.first_name ?? '',
      last_name: body.last_name ?? '',
    }

    await appendBookingToSheets(bookingData)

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
