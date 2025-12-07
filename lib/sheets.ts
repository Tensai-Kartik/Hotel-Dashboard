'use server'
import { google } from 'googleapis'
import { logError } from '@/lib/utils'
import type { SheetsBookingRow, SheetsReviewRow } from '@/types'

// Google Sheets API helper
async function getSheetsClient() {
  try {
    const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
    const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY

    if (!serviceAccountEmail || !privateKey) {
      logError('GOOGLE_SHEETS_CLIENT_ERROR', new Error('Missing Google Service Account credentials'), {
        function: 'getSheetsClient',
      })
      return null
    }

    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: serviceAccountEmail,
        private_key: privateKey.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly', 'https://www.googleapis.com/auth/spreadsheets'],
    })

    const sheets = google.sheets({ version: 'v4', auth })
    return sheets
  } catch (error) {
    logError('GOOGLE_SHEETS_CLIENT_CREATE_ERROR', error, {
      function: 'getSheetsClient',
    })
    return null
  }
}

// Fetch bookings from Google Sheets
export async function fetchBookingsFromSheets(spreadsheetId?: string, gid: string | number = 0) {
  try {
    const sheets = await getSheetsClient()
    if (!sheets) {
      return { data: [], error: 'Sheets client not available' }
    }

    const sheetId = spreadsheetId || process.env.GOOGLE_SHEETS_BOOKINGS_ID
    if (!sheetId) {
      throw new Error('Missing GOOGLE_SHEETS_BOOKINGS_ID')
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: `Sheet1!A:M`, // Adjust range based on your sheet structure
      majorDimension: 'ROWS',
    })

    const rows = response.data.values || []
    if (rows.length === 0) {
      return { data: [], error: null }
    }

    // First row is headers
    const headers = rows[0] as string[]
    const data: SheetsBookingRow[] = []

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i]
      const booking: Partial<SheetsBookingRow> = {}
      
      headers.forEach((header, index) => {
        booking[header as keyof SheetsBookingRow] = row[index] || ''
      })

      data.push(booking as SheetsBookingRow)
    }

    return { data, error: null }
  } catch (error) {
    logError('SHEETS_BOOKINGS_FETCH_ERROR', error, {
      function: 'fetchBookingsFromSheets',
      spreadsheetId,
      gid,
    })
    return { data: [], error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

// Fetch reviews from Google Sheets
export async function fetchReviewsFromSheets(spreadsheetId?: string, gid: string | number = 0) {
  try {
    const sheets = await getSheetsClient()
    if (!sheets) {
      return { data: [], error: 'Sheets client not available' }
    }

    const sheetId = spreadsheetId || process.env.GOOGLE_SHEETS_REVIEWS_ID
    if (!sheetId) {
      throw new Error('Missing GOOGLE_SHEETS_REVIEWS_ID')
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: `Sheet1!A:G`, // Adjust range based on your sheet structure
      majorDimension: 'ROWS',
    })

    const rows = response.data.values || []
    if (rows.length === 0) {
      return { data: [], error: null }
    }

    // First row is headers
    const headers = rows[0] as string[]
    const data: SheetsReviewRow[] = []

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i]
      const review: Partial<SheetsReviewRow> = {}
      
      headers.forEach((header, index) => {
        review[header as keyof SheetsReviewRow] = row[index] || ''
      })

      data.push(review as SheetsReviewRow)
    }

    return { data, error: null }
  } catch (error) {
    logError('SHEETS_REVIEWS_FETCH_ERROR', error, {
      function: 'fetchReviewsFromSheets',
      spreadsheetId,
      gid,
    })
    return { data: [], error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

// Append booking to Google Sheets
export async function appendBookingToSheets(bookingData: Record<string, string>) {
  try {
    const sheets = await getSheetsClient()
    if (!sheets) {
      return { success: false, error: 'Sheets client not available' }
    }

    const sheetId = process.env.GOOGLE_SHEETS_BOOKINGS_ID
    if (!sheetId) {
      throw new Error('Missing GOOGLE_SHEETS_BOOKINGS_ID')
    }

    // Define the row values in the order of your sheet columns
    const values = [
      bookingData.Date || new Date().toLocaleDateString(),
      bookingData['Last name'] || '',
      bookingData['Phone Number'] || '',
      bookingData.Time || new Date().toLocaleTimeString(),
      bookingData.Checkout || '',
      bookingData.Email || '',
      bookingData['First Name'] || '',
      bookingData['Room Type'] || '',
      bookingData.Rooms || '1',
      bookingData.Address || '',
      bookingData['Any extra request'] || '',
      bookingData.Checkin || '',
      bookingData['How did you hear about us?'] || '',
      bookingData.Status || 'pending',
    ]

    await sheets.spreadsheets.values.append({
      spreadsheetId: sheetId,
      range: 'Sheet1!A:N',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [values],
      },
    })

    return { success: true, error: null }
  } catch (error) {
    logError('SHEETS_BOOKING_APPEND_ERROR', error, {
      function: 'appendBookingToSheets',
      bookingData,
    })
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

// Update booking status in Google Sheets
export async function updateBookingStatusInSheets(rowIndex: number, status: string) {
  try {
    const sheets = await getSheetsClient()
    if (!sheets) {
      return { success: false, error: 'Sheets client not available' }
    }

    const sheetId = process.env.GOOGLE_SHEETS_BOOKINGS_ID
    if (!sheetId) {
      throw new Error('Missing GOOGLE_SHEETS_BOOKINGS_ID')
    }

    // Find the Status column (assuming it's column N or we need to check headers)
    // For now, assuming Status is in column N (14th column)
    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `Sheet1!N${rowIndex + 1}`, // +1 because Sheets is 1-indexed
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[status]],
      },
    })

    return { success: true, error: null }
  } catch (error) {
    logError('SHEETS_BOOKING_STATUS_UPDATE_ERROR', error, {
      function: 'updateBookingStatusInSheets',
      rowIndex,
      status,
    })
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
  }
}



