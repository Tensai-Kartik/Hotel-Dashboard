import twilio from 'twilio'
import { logError } from '@/lib/utils'
import type { Booking } from '@/types'

let twilioClient: twilio.Twilio | null = null

function getTwilioClient() {
  try {
    const accountSid = process.env.TWILIO_ACCOUNT_SID
    const authToken = process.env.TWILIO_AUTH_TOKEN

    if (!accountSid || !authToken) {
      return null
    }

    if (!twilioClient) {
      twilioClient = twilio(accountSid, authToken)
    }

    return twilioClient
  } catch (error) {
    logError('TWILIO_CLIENT_CREATE_ERROR', error, {
      function: 'getTwilioClient',
    })
    return null
  }
}

export async function sendBookingStatusSMS(
  booking: Booking,
  status: string,
  recipientPhone: string,
  recipientName: string
) {
  try {
    const client = getTwilioClient()
    if (!client) {
      console.log('SMS_SKIP: Twilio credentials not configured, skipping SMS send')
      return { success: false, error: 'SMS service not configured' }
    }

    const fromNumber = process.env.TWILIO_FROM_NUMBER
    if (!fromNumber) {
      console.log('SMS_SKIP: TWILIO_FROM_NUMBER not configured, skipping SMS send')
      return { success: false, error: 'From number not configured' }
    }

    const statusMessages: Record<string, string> = {
      confirmed: `Hi ${recipientName}, your booking at Sawant Palace is confirmed! Check-in: ${new Date(booking.checkin_date).toLocaleDateString()}, Check-out: ${new Date(booking.checkout_date).toLocaleDateString()}. We look forward to welcoming you!`,
      rejected: `Hi ${recipientName}, we're sorry but we cannot confirm your booking at Sawant Palace at this time. Please contact us for alternatives. Thank you.`,
      cancelled: `Hi ${recipientName}, your booking at Sawant Palace has been cancelled. Check-in: ${new Date(booking.checkin_date).toLocaleDateString()}. If you need assistance, please contact us.`,
    }

    const message = statusMessages[status] || statusMessages.confirmed

    const result = await client.messages.create({
      body: message,
      from: fromNumber,
      to: recipientPhone,
    })

    return { success: true, data: result }
  } catch (error) {
    logError('SMS_SEND_ERROR', error, {
      function: 'sendBookingStatusSMS',
      bookingId: booking.id,
      status,
      recipientPhone,
    })
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}



