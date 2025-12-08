import { NextResponse } from 'next/server'
import { appendBookingToSheets } from '@/lib/sheets'
import { logError } from '@/lib/utils'

export const runtime = 'nodejs' // important: ensure Node runtime (not edge)

export async function POST(req: Request) {
  try {
    const body = await req.json()

    // Map incoming body to sheet row here
    // Adjust fields to match your sheet columns
    const row = [
      new Date().toISOString(),
      body.no_of_people_child || 0,  // no_of_people_child
      body.no_of_people_adult || 1,  // no_of_people_adult
      body.email || '',  // email
      body.time || '',  // time
      body.any_extra_request || '',  // any_extra_request
      body.no_of_rooms || 1,  // no_of_rooms
      body.message_to_us || '',  // message_to_us
      body.room_type || '',  // room_type
      body.checkin || '',  // checkin
      body.checkout || '',  // checkout
      body.phone || '',  // phone
      body.address || '',  // address
      body.how_did_you_hear_about_us || '',  // how_did_you_hear_about_us
      body.first_name || '',  // first_name
      body.last_name || ''  // last_name
    ]

    await appendBookingToSheets(row)

    return NextResponse.json({ ok: true })
  } catch (error) {
    logError('CREATE_BOOKING_API_ERROR', error, {
      function: 'POST /api/bookings/create',
    })
    return NextResponse.json({ ok: false, error: 'Failed to create booking' }, { status: 500 })
  }
}
