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

  const checkinShort = new Date(booking.checkin).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  
  const checkoutShort = new Date(booking.checkout).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const roomTypeName = (booking.room_type as any)?.name || 'Room'
  const nights = Math.ceil(
    (new Date(booking.checkout).getTime() - new Date(booking.checkin).getTime()) / (1000 * 60 * 60 * 24)
  )

  let subject = ''
  let headerColor = '#d97706'
  let headerGradient = 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)'
  let headerIcon = '✨'
  let headerText = ''
  let message = ''
  let ctaText = ''
  let ctaLink = ''
  let additionalInfo = ''

  switch (status) {
    case 'confirmed':
      subject = '🎉 Your Booking is Confirmed! Welcome to Sawant Palace'
      headerColor = '#10b981'
      headerGradient = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
      headerIcon = '✅'
      headerText = 'Booking Confirmed!'
      message = `We're absolutely thrilled to confirm your reservation at Sawant Palace! Your stay with us is all set, and we're genuinely excited to welcome you and make your experience truly memorable.`
      ctaText = 'View Booking Details'
      ctaLink = '#'
      additionalInfo = `
              <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border-left: 4px solid #10b981; padding: 20px; margin: 30px 0; border-radius: 8px;">
                <p style="margin: 0; color: #166534; font-size: 15px; line-height: 1.6;">
                  <strong>💡 What's Next?</strong><br>
                  We'll send you a reminder closer to your check-in date. In the meantime, if you have any special requests or questions, please feel free to reach out to us. We're here to ensure your stay is perfect!
                </p>
              </div>
      `
      break
    case 'rejected':
      subject = 'Your Booking Request - Sawant Palace'
      headerColor = '#f59e0b'
      headerGradient = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
      headerIcon = '📋'
      headerText = 'Booking Request Update'
      message = `Thank you so much for your interest in staying with us at Sawant Palace. We truly appreciate you considering us for your accommodation needs.`
      additionalInfo = `
              <div style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border-left: 4px solid #f59e0b; padding: 20px; margin: 30px 0; border-radius: 8px;">
                <p style="margin: 0 0 12px 0; color: #92400e; font-size: 15px; line-height: 1.6;">
                  <strong>We're Sorry</strong><br>
                  Unfortunately, we're unable to confirm your booking for the requested dates due to availability constraints. We sincerely apologize for any inconvenience this may cause.
                </p>
                <p style="margin: 12px 0 0 0; color: #92400e; font-size: 15px; line-height: 1.6;">
                  <strong>💡 Alternative Options</strong><br>
                  We'd love to host you! Please consider booking for alternative dates, or feel free to contact us directly at <a href="tel:+919876543210" style="color: #d97706; text-decoration: none; font-weight: 600;">+91 98765 43210</a> to discuss your requirements. Our team is always happy to help find the perfect accommodation for you.
                </p>
              </div>
      `
      break
    case 'cancelled':
      subject = 'Booking Cancellation Confirmation - Sawant Palace'
      headerColor = '#6b7280'
      headerGradient = 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)'
      headerIcon = 'ℹ️'
      headerText = 'Booking Cancelled'
      message = `We've processed your booking cancellation as requested. We're sorry to see you go, but we understand that plans can change.`
      additionalInfo = `
              <div style="background-color: #f9fafb; border-left: 4px solid #6b7280; padding: 20px; margin: 30px 0; border-radius: 8px;">
                <p style="margin: 0; color: #374151; font-size: 15px; line-height: 1.6;">
                  <strong>We Hope to Welcome You Soon</strong><br>
                  If you have any questions about your cancellation or would like to book again in the future, please don't hesitate to reach out. We'd be delighted to host you when the time is right!
                </p>
              </div>
      `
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
        <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06);">
          <!-- Header with Gradient -->
          <tr>
            <td style="background: ${headerGradient}; padding: 50px 30px; text-align: center; position: relative;">
              <div style="font-size: 48px; margin-bottom: 10px;">${headerIcon}</div>
              <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; letter-spacing: -0.5px;">Sawant Palace</h1>
              <p style="margin: 15px 0 0 0; color: #ffffff; font-size: 20px; font-weight: 500; opacity: 0.98;">${headerText}</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 20px 0; color: #111827; font-size: 18px; line-height: 1.7; font-weight: 500;">
                Dear ${recipientName || 'Valued Guest'},
              </p>
              
              <p style="margin: 0 0 25px 0; color: #374151; font-size: 16px; line-height: 1.7;">
                ${message}
              </p>
              
              ${status === 'confirmed' || status === 'cancelled' ? `
              <!-- Booking Details Card -->
              <div style="background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%); border: 2px solid #e5e7eb; border-radius: 12px; padding: 25px; margin: 30px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <h2 style="margin: 0 0 20px 0; color: #111827; font-size: 20px; font-weight: 600; display: flex; align-items: center;">
                  <span style="margin-right: 10px; font-size: 24px;">📅</span>
                  Booking Details
                </h2>
                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 12px 0; color: #6b7280; font-size: 15px; width: 150px; vertical-align: top;">Check-in Date:</td>
                    <td style="padding: 12px 0; color: #111827; font-size: 15px; font-weight: 600;">${checkinDate}</td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 0; color: #6b7280; font-size: 15px; vertical-align: top;">Check-out Date:</td>
                    <td style="padding: 12px 0; color: #111827; font-size: 15px; font-weight: 600;">${checkoutDate}</td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 0; color: #6b7280; font-size: 15px; vertical-align: top;">Duration:</td>
                    <td style="padding: 12px 0; color: #111827; font-size: 15px; font-weight: 600;">${nights} ${nights === 1 ? 'night' : 'nights'}</td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 0; color: #6b7280; font-size: 15px; vertical-align: top;">Room Type:</td>
                    <td style="padding: 12px 0; color: #111827; font-size: 15px; font-weight: 600;">${roomTypeName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 0; color: #6b7280; font-size: 15px; vertical-align: top;">Number of Rooms:</td>
                    <td style="padding: 12px 0; color: #111827; font-size: 15px; font-weight: 600;">${booking.number_of_rooms}</td>
                  </tr>
                  ${booking.adults ? `
                  <tr>
                    <td style="padding: 12px 0; color: #6b7280; font-size: 15px; vertical-align: top;">Guests:</td>
                    <td style="padding: 12px 0; color: #111827; font-size: 15px; font-weight: 600;">${booking.adults} ${booking.adults === 1 ? 'adult' : 'adults'}${booking.children ? `, ${booking.children} ${booking.children === 1 ? 'child' : 'children'}` : ''}</td>
                  </tr>
                  ` : ''}
                  ${booking.amount_total > 0 ? `
                  <tr style="border-top: 2px solid #e5e7eb; margin-top: 10px;">
                    <td style="padding: 15px 0 5px 0; color: #111827; font-size: 16px; font-weight: 600; vertical-align: top;">Total Amount:</td>
                    <td style="padding: 15px 0 5px 0; color: ${headerColor}; font-size: 18px; font-weight: 700;">₹${booking.amount_total.toLocaleString('en-IN')}</td>
                  </tr>
                  ` : ''}
                  ${booking.extra_request || booking.special_requests ? `
                  <tr>
                    <td style="padding: 12px 0; color: #6b7280; font-size: 15px; vertical-align: top;">Special Requests:</td>
                    <td style="padding: 12px 0; color: #111827; font-size: 15px; line-height: 1.5;">${booking.extra_request || booking.special_requests || ''}</td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              ` : ''}
              
              ${additionalInfo}
              
              ${status === 'confirmed' ? `
              <div style="text-align: center; margin: 35px 0;">
                <p style="margin: 0 0 20px 0; color: #374151; font-size: 16px; line-height: 1.6;">
                  We're here to help! If you have any questions or need assistance, please don't hesitate to reach out.
                </p>
                <p style="margin: 0; color: #6b7280; font-size: 14px;">
                  📞 <a href="tel:+919876543210" style="color: ${headerColor}; text-decoration: none; font-weight: 600;">+91 98765 43210</a> | 
                  ✉️ <a href="mailto:info@sawantpalace.com" style="color: ${headerColor}; text-decoration: none; font-weight: 600;">info@sawantpalace.com</a>
                </p>
              </div>
              ` : ''}
              
              <div style="margin-top: 40px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
                <p style="margin: 0 0 10px 0; color: #374151; font-size: 16px; line-height: 1.7;">
                  Warm regards,<br>
                  <strong style="color: #111827; font-size: 17px;">The Sawant Palace Team</strong>
                </p>
                <p style="margin: 15px 0 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
                  We're committed to making your stay exceptional. Thank you for choosing Sawant Palace! 🙏
                </p>
              </div>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background: linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%); padding: 35px 30px; text-align: center; border-top: 2px solid #e5e7eb;">
              <p style="margin: 0 0 8px 0; color: #374151; font-size: 15px; font-weight: 600;">
                Sawant Palace Hotel
              </p>
              <p style="margin: 0 0 15px 0; color: #6b7280; font-size: 13px; line-height: 1.6;">
                Your comfort is our priority
              </p>
              <div style="margin: 20px 0; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5;">
                  © ${new Date().getFullYear()} Sawant Palace. All rights reserved.<br>
                  This is an automated email. Please do not reply directly to this message.
                </p>
              </div>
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

  let message = ''
  let headerText = ''

  switch (status) {
    case 'confirmed':
      headerText = '✅ Booking Confirmed!'
      message = `We're absolutely thrilled to confirm your reservation at Sawant Palace! Your stay with us is all set, and we're genuinely excited to welcome you and make your experience truly memorable.

BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ Check-in Date: ${checkinDate}
✓ Check-out Date: ${checkoutDate}
✓ Duration: ${nights} ${nights === 1 ? 'night' : 'nights'}
✓ Room Type: ${roomTypeName}
✓ Number of Rooms: ${booking.number_of_rooms}
${booking.adults ? `✓ Guests: ${booking.adults} ${booking.adults === 1 ? 'adult' : 'adults'}${booking.children ? `, ${booking.children} ${booking.children === 1 ? 'child' : 'children'}` : ''}` : ''}
${booking.amount_total > 0 ? `✓ Total Amount: ₹${booking.amount_total.toLocaleString('en-IN')}` : ''}
${booking.extra_request || booking.special_requests ? `✓ Special Requests: ${booking.extra_request || booking.special_requests || ''}` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡 What's Next?
We'll send you a reminder closer to your check-in date. In the meantime, if you have any special requests or questions, please feel free to reach out to us. We're here to ensure your stay is perfect!

📞 Phone: +91 98765 43210
✉️ Email: info@sawantpalace.com`
      break
    case 'rejected':
      headerText = '📋 Booking Request Update'
      message = `Thank you so much for your interest in staying with us at Sawant Palace. We truly appreciate you considering us for your accommodation needs.

We're Sorry
Unfortunately, we're unable to confirm your booking for the requested dates due to availability constraints. We sincerely apologize for any inconvenience this may cause.

💡 Alternative Options
We'd love to host you! Please consider booking for alternative dates, or feel free to contact us directly to discuss your requirements. Our team is always happy to help find the perfect accommodation for you.

📞 Phone: +91 98765 43210
✉️ Email: info@sawantpalace.com`
      break
    case 'cancelled':
      headerText = 'ℹ️ Booking Cancelled'
      message = `We've processed your booking cancellation as requested. We're sorry to see you go, but we understand that plans can change.

BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ Check-in Date: ${checkinDate}
✓ Check-out Date: ${checkoutDate}
✓ Room Type: ${roomTypeName}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

We Hope to Welcome You Soon
If you have any questions about your cancellation or would like to book again in the future, please don't hesitate to reach out. We'd be delighted to host you when the time is right!

📞 Phone: +91 98765 43210
✉️ Email: info@sawantpalace.com`
      break
  }

  return `Dear ${recipientName || 'Valued Guest'},

${headerText}

${message}

Warm regards,
The Sawant Palace Team

We're committed to making your stay exceptional. Thank you for choosing Sawant Palace!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Sawant Palace Hotel
Your comfort is our priority

© ${new Date().getFullYear()} Sawant Palace. All rights reserved.
This is an automated email. Please do not reply directly to this message.`
}

