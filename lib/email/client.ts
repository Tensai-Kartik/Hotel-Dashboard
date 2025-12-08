import { Resend } from 'resend'
import { logError } from '@/lib/utils'

let resend: Resend | null = null

export function getResendClient(): Resend | null {
  try {
    const apiKey = process.env.EMAIL_PROVIDER_API_KEY || process.env.RESEND_API_KEY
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

export function getFromEmail(): string {
  return process.env.EMAIL_FROM || process.env.RESEND_FROM_EMAIL || 'Sawant Palace <noreply@sawantpalace.com>'
}

