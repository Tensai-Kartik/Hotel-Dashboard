import { getResendClient, getFromEmail } from './email/client'
import { BookingStatusEmailHTML, BookingStatusEmailText } from './email/templates/booking-status'
import { logError } from '@/lib/utils'
import type { Booking } from '@/types'

export async function sendBookingStatusEmail(
  booking: Booking,
  status: 'confirmed' | 'rejected' | 'cancelled',
  recipientEmail: string,
  recipientName: string
) {
  try {
    const client = getResendClient()
    if (!client) {
      console.log('EMAIL_SKIP: Resend API key not configured, skipping email send')
      return { success: false, error: 'Email service not configured' }
    }

    const fromEmail = getFromEmail()
    
    const subjects: Record<string, string> = {
      confirmed: '🎉 Your Booking is Confirmed! Welcome to Sawant Palace',
      rejected: 'Your Booking Request - Sawant Palace',
      cancelled: 'Booking Cancellation Confirmation - Sawant Palace',
    }

    const subject = subjects[status] || subjects.confirmed
    const html = BookingStatusEmailHTML({ booking, status, recipientName })
    const text = BookingStatusEmailText({ booking, status, recipientName })

    const { data, error } = await client.emails.send({
      from: fromEmail,
      to: recipientEmail,
      subject,
      html,
      text,
    })

    if (error) {
      logError('EMAIL_SEND_ERROR', error, {
        function: 'sendBookingStatusEmail',
        bookingId: booking.id,
        status,
        recipientEmail,
      })
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } catch (error) {
    logError('EMAIL_SEND_ERROR', error, {
      function: 'sendBookingStatusEmail',
      bookingId: booking.id,
      status,
    })
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}



