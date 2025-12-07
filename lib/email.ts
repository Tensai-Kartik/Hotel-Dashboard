import { Resend } from 'resend'
import { logError } from '@/lib/utils'
import type { Booking } from '@/types'

let resend: Resend | null = null

function getResendClient() {
  try {
    const apiKey = process.env.EMAIL_PROVIDER_API_KEY
    if (!apiKey) {
      return null
    }
    if (!resend) {
      resend = new Resend(apiKey)
    }
    return resend
  } catch (error) {
    logError('RESEND_CLIENT_CREATE_ERROR', error, {
      function: 'getResendClient',
    })
    return null
  }
}

export async function sendBookingStatusEmail(
  booking: Booking,
  status: string,
  recipientEmail: string,
  recipientName: string
) {
  try {
    const client = getResendClient()
    if (!client) {
      console.log('EMAIL_SKIP: Resend API key not configured, skipping email send')
      return { success: false, error: 'Email service not configured' }
    }

    const fromEmail = process.env.EMAIL_FROM || 'Sawant Palace <noreply@sawantpalace.com>'
    
    const statusMessages: Record<string, { subject: string; message: string }> = {
      confirmed: {
        subject: 'Your booking at Sawant Palace – Confirmed',
        message: `Dear ${recipientName},

We are delighted to confirm your booking at Sawant Palace!

Booking Details:
- Check-in: ${new Date(booking.checkin_date).toLocaleDateString()}
- Check-out: ${new Date(booking.checkout_date).toLocaleDateString()}
- Room Type: ${booking.room_type?.name || 'N/A'}
- Number of Rooms: ${booking.number_of_rooms}
${booking.extra_request ? `- Special Request: ${booking.extra_request}` : ''}

We look forward to welcoming you to Sawant Palace.

If you have any questions or need to make changes, please don't hesitate to contact us.

Best regards,
Sawant Palace Team`,
      },
      rejected: {
        subject: 'Your booking request at Sawant Palace',
        message: `Dear ${recipientName},

Thank you for your interest in staying at Sawant Palace.

Unfortunately, we are unable to confirm your booking at this time due to availability constraints. We apologize for any inconvenience this may cause.

We encourage you to try booking for alternative dates or contact us directly to discuss your requirements.

Thank you for your understanding.

Best regards,
Sawant Palace Team`,
      },
      cancelled: {
        subject: 'Booking cancellation confirmation – Sawant Palace',
        message: `Dear ${recipientName},

Your booking has been cancelled as requested.

Booking Details:
- Check-in: ${new Date(booking.checkin_date).toLocaleDateString()}
- Check-out: ${new Date(booking.checkout_date).toLocaleDateString()}

If you have any questions about your cancellation or would like to book again in the future, please contact us.

Best regards,
Sawant Palace Team`,
      },
    }

    const template = statusMessages[status] || statusMessages.confirmed

    const { data, error } = await client.emails.send({
      from: fromEmail,
      to: recipientEmail,
      subject: template.subject,
      text: template.message,
      html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #d97706;">Sawant Palace</h2>
        <p>${template.message.replace(/\n/g, '<br>')}</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #666; font-size: 12px;">© ${new Date().getFullYear()} Sawant Palace. All rights reserved.</p>
      </div>`,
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



