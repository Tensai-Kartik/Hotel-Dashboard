import { createClient } from '@/lib/supabase/server'
import { updateBookingStatusInSheets } from '@/lib/sheets'
import { sendBookingStatusEmail } from '@/lib/email'
import { sendBookingStatusSMS } from '@/lib/sms'
import { logError } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    const bookingId = params.id

    // Get booking with guest and room type
    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select(`
        *,
        guest:guests(*),
        room_type:room_types(*)
      `)
      .eq('id', bookingId)
      .maybeSingle()

    if (fetchError || !booking) {
      logError('BOOKING_DECLINE_FETCH_ERROR', fetchError, {
        function: 'POST /api/bookings/[id]/decline',
        bookingId,
      })
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      )
    }

    // Update booking status
    const { error: updateError } = await supabase
      .from('bookings')
      .update({
        status: 'rejected',
        updated_at: new Date().toISOString(),
      })
      .eq('id', bookingId)

    if (updateError) {
      logError('BOOKING_DECLINE_UPDATE_ERROR', updateError, {
        function: 'POST /api/bookings/[id]/decline',
        bookingId,
      })
      return NextResponse.json(
        { error: 'Failed to update booking' },
        { status: 500 }
      )
    }

    // Update Google Sheets if sheets_row_id exists
    if (booking.sheets_row_id) {
      try {
        const rowIndex = parseInt(booking.sheets_row_id) || 0
        if (rowIndex > 0) {
          await updateBookingStatusInSheets(rowIndex, 'rejected')
        }
      } catch (sheetsError) {
        logError('BOOKING_DECLINE_SHEETS_ERROR', sheetsError, {
          function: 'POST /api/bookings/[id]/decline',
          bookingId,
          sheets_row_id: booking.sheets_row_id,
        })
      }
    }

    // Send email and SMS notifications
    const guest = booking.guest as any
    if (guest?.email) {
      try {
        await sendBookingStatusEmail(
          booking as any,
          'rejected',
          guest.email,
          `${guest.first_name || ''} ${guest.last_name || ''}`.trim()
        )
      } catch (emailError) {
        logError('BOOKING_DECLINE_EMAIL_ERROR', emailError, {
          function: 'POST /api/bookings/[id]/decline',
          bookingId,
        })
      }
    }

    if (guest?.phone) {
      try {
        await sendBookingStatusSMS(
          booking as any,
          'rejected',
          guest.phone,
          `${guest.first_name || ''} ${guest.last_name || ''}`.trim()
        )
      } catch (smsError) {
        logError('BOOKING_DECLINE_SMS_ERROR', smsError, {
          function: 'POST /api/bookings/[id]/decline',
          bookingId,
        })
      }
    }

    // Create notification
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('notifications').insert({
        user_id: user.id,
        title: 'Booking Declined',
        message: `Booking for ${guest?.first_name} ${guest?.last_name} has been declined`,
        type: 'booking',
        related_id: bookingId,
      })
    }

    return NextResponse.json({ success: true, booking })
  } catch (error) {
    logError('BOOKING_DECLINE_ERROR', error, {
      function: 'POST /api/bookings/[id]/decline',
    })
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}



