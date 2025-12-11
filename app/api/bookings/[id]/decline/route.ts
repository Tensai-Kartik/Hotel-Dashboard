import { createClient } from '@/lib/supabase/server'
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

    const guest = booking.guest as any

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

    // Check if this was a website booking - if so, check if guest has other bookings
    // If guest only has this pending/rejected booking from website, remove the guest
    if (booking.source === 'website') {
      const { data: otherBookings } = await supabase
        .from('bookings')
        .select('id, status')
        .eq('guest_id', guest.id)
        .neq('id', bookingId)

      // If guest has no other accepted bookings, delete the guest
      const hasAcceptedBookings = otherBookings?.some(b => 
        ['confirmed', 'checked_in', 'checked_out'].includes(b.status)
      )
      
      if (!hasAcceptedBookings && (!otherBookings || otherBookings.length === 0 || 
          otherBookings.every(b => ['pending', 'rejected', 'cancelled'].includes(b.status)))) {
        // Delete guest as they were only created for this website booking
        await supabase
          .from('guests')
          .delete()
          .eq('id', guest.id)
      }
    }


    // Send email and SMS notifications
    if (guest?.email) {
      try {
        const emailResult = await sendBookingStatusEmail(
          booking as any,
          'rejected',
          guest.email,
          `${guest.first_name || ''} ${guest.last_name || ''}`.trim() || 'Valued Guest'
        )
        if (!emailResult.success) {
          logError('BOOKING_DECLINE_EMAIL_FAILED', emailResult.error, {
            function: 'POST /api/bookings/[id]/decline',
            bookingId,
            recipientEmail: guest.email,
          })
        }
      } catch (emailError) {
        logError('BOOKING_DECLINE_EMAIL_ERROR', emailError, {
          function: 'POST /api/bookings/[id]/decline',
          bookingId,
          recipientEmail: guest.email,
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



