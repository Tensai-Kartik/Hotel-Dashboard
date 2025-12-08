import { NextResponse } from 'next/server'
import { appendBookingToSheets } from '@/lib/sheets'
import { logError } from '@/lib/utils'

export const runtime = 'nodejs' // important: ensure Node runtime (not edge)

export async function POST(req: Request) {
  try {
    const body = await req.json()

    // Build an object (Record<string, string>) that matches what appendBookingToSheets expects
    const bookingData: Record<string, string> = {
      // Keys used by appendBookingToSheets
      Date: new Date().toISOString(),                                   // Date
      'Last name': body.last_name ?? '',                                // Last name
      'Phone Number': body.phone ?? '',                                 // Phone Number
      Time: body.time ?? '',                                            // Time
      Checkout: body.checkout ?? '',                                    // Checkout
      Email: body.email ?? '',                                          // Email
      'First Name': body.first_name ?? '',                              // First Name
      'Room Type': body.room_type ?? '',                                // Room Type
      Rooms: String(body.no_of_rooms ?? '1'),                           // Rooms
      Address: body.address ?? '',                                      // Address
      'Any extra request': body.any_extra_request ?? '',                // Any extra request
      Checkin: body.checkin ?? '',                                      // Checkin
      'How did you hear about us?': body.how_did_you_hear_about_us ?? '', // How did you hear
      Status: body.status ?? 'pending',                                 // internal status

      // Extra fields you may want later (Sheets function will just ignore these)
      no_of_people_child: String(body.no_of_people_child ?? ''),        // extra meta
      no_of_people_adult: String(body.no_of_people_adult ?? ''),
      message_to_us: body.message_to_us ?? '',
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
