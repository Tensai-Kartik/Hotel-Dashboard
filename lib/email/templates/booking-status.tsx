import React from 'react'
import type { Booking } from '@/types'

interface BookingStatusEmailProps {
  booking: Booking
  status: 'confirmed' | 'rejected' | 'cancelled'
  recipientName: string
}

export function BookingStatusEmailHTML({ booking, status, recipientName }: BookingStatusEmailProps): string {
  const checkinDate = new Date(booking.checkin).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  
  const checkoutDate = new Date(booking.checkout).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const roomTypeName = (booking.room_type as any)?.name || 'Room'
  const nights = Math.ceil(
    (new Date(booking.checkout).getTime() - new Date(booking.checkin).getTime()) / (1000 * 60 * 60 * 24)
  )

  let subject = ''
  let headerColor = '#d97706'
  let headerText = ''
  let message = ''

  switch (status) {
    case 'confirmed':
      subject = 'Your booking at Sawant Palace – Confirmed'
      headerColor = '#10b981'
      headerText = 'Booking Confirmed!'
      message = `We are delighted to confirm your booking at Sawant Palace! We look forward to welcoming you and ensuring you have a comfortable and memorable stay.`
      break
    case 'rejected':
      subject = 'Your booking request at Sawant Palace'
      headerColor = '#ef4444'
      headerText = 'Booking Request Update'
      message = `Thank you for your interest in staying at Sawant Palace. Unfortunately, we are unable to confirm your booking at this time due to availability constraints. We apologize for any inconvenience this may cause. We encourage you to try booking for alternative dates or contact us directly to discuss your requirements.`
      break
    case 'cancelled':
      subject = 'Booking cancellation confirmation – Sawant Palace'
      headerColor = '#6b7280'
      headerText = 'Booking Cancelled'
      message = `Your booking has been cancelled as requested. If you have any questions about your cancellation or would like to book again in the future, please contact us.`
      break
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
  <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f3f4f6; padding: 20px;">
    <tr>
      <td align="center">
        <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, ${headerColor} 0%, ${headerColor}dd 100%); padding: 40px 30px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">Sawant Palace</h1>
              <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px; opacity: 0.95;">${headerText}</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
                Dear ${recipientName},
              </p>
              
              <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
                ${message}
              </p>
              
              ${status === 'confirmed' || status === 'cancelled' ? `
              <!-- Booking Details Card -->
              <div style="background-color: #f9fafb; border-left: 4px solid ${headerColor}; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h2 style="margin: 0 0 15px 0; color: #111827; font-size: 18px; font-weight: 600;">Booking Details</h2>
                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; width: 140px;">Check-in:</td>
                    <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 500;">${checkinDate}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Check-out:</td>
                    <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 500;">${checkoutDate}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Duration:</td>
                    <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 500;">${nights} ${nights === 1 ? 'night' : 'nights'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Room Type:</td>
                    <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 500;">${roomTypeName}</td>
                  </tr>

                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Number of Rooms:</td>
                    <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 500;">${booking.number_of_rooms}</td>
                  </tr>
                  ${booking.amount_total > 0 ? `
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Total Amount:</td>
                    <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">₹${booking.amount_total.toLocaleString('en-IN')}</td>
                  </tr>
                  ` : ''}
                  ${booking.extra_request ? `
                  <tr>
                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px; vertical-align: top;">Special Request:</td>
                    <td style="padding: 8px 0; color: #111827; font-size: 14px;">${booking.extra_request}</td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              ` : ''}
              
              ${status === 'confirmed' ? `
              <p style="margin: 20px 0 0 0; color: #374151; font-size: 16px; line-height: 1.6;">
                If you have any questions or need to make changes, please don't hesitate to contact us.
              </p>
              ` : ''}
              
              <p style="margin: 30px 0 0 0; color: #374151; font-size: 16px; line-height: 1.6;">
                Best regards,<br>
                <strong>Sawant Palace Team</strong>
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">
                Sawant Palace Hotel
              </p>
              <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                © ${new Date().getFullYear()} Sawant Palace. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

export function BookingStatusEmailText({ booking, status, recipientName }: BookingStatusEmailProps): string {
  const checkinDate = new Date(booking.checkin).toLocaleDateString('en-IN')
  const checkoutDate = new Date(booking.checkout).toLocaleDateString('en-IN')
  const roomTypeName = (booking.room_type as any)?.name || 'Room'

  let message = ''

  switch (status) {
    case 'confirmed':
      message = `We are delighted to confirm your booking at Sawant Palace!

Booking Details:
- Check-in: ${checkinDate}
- Check-out: ${checkoutDate}
- Room Type: ${roomTypeName}
- Number of Rooms: ${booking.number_of_rooms}
${booking.extra_request ? `- Special Request: ${booking.extra_request}` : ''}
${booking.amount_total > 0 ? `- Total Amount: ₹${booking.amount_total.toLocaleString('en-IN')}` : ''}

We look forward to welcoming you to Sawant Palace.

If you have any questions or need to make changes, please don't hesitate to contact us.`
      break
    case 'rejected':
      message = `Thank you for your interest in staying at Sawant Palace.

Unfortunately, we are unable to confirm your booking at this time due to availability constraints. We apologize for any inconvenience this may cause.

We encourage you to try booking for alternative dates or contact us directly to discuss your requirements.`
      break
    case 'cancelled':
      message = `Your booking has been cancelled as requested.

Booking Details:
- Check-in: ${checkinDate}
- Check-out: ${checkoutDate}

If you have any questions about your cancellation or would like to book again in the future, please contact us.`
      break
  }

  return `Dear ${recipientName},

${message}

Best regards,
Sawant Palace Team

---
© ${new Date().getFullYear()} Sawant Palace. All rights reserved.`
}


