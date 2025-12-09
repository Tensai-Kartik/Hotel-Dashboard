// app/api/bookings/sync-sheets/route.ts
import { NextResponse } from "next/server"
import { google } from "googleapis"
import { createClient } from "@/lib/supabase/server"
import { logError } from "@/lib/utils"

// Important: googleapis needs node runtime
export const runtime = "nodejs"

export async function GET() {
  try {
    const supabase = await createClient()

    // 1. Auth with Google Sheets
    const auth = new google.auth.GoogleAuth({
      credentials: {
        // from your service account JSON
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    })

    const sheets = google.sheets({ version: "v4", auth })

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.SPREADSHEET_ID,
      range: "Sheet1!A2:Z", // Adjust if your tab/range is different
    })

    const rows = response.data.values || []

    if (rows.length === 0) {
      return NextResponse.json({ message: "No data found in sheet" })
    }

    // 2. Process each row independently
    for (const row of rows) {
      try {
        // ---- 2.1 Guest data from sheet ----
        const guestData = {
          first_name: row[14] || "", // first_name
          last_name: row[15] || "", // last_name
          email: row[3] || "", // email
          phone: row[11] || "", // phone
          address: row[12] || "", // address
          best_time_to_contact: null, // Can be added from sheet if available
          total_stays: 0,
          total_spent: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }

        // Upsert guest by email (to avoid duplicates)
        const {
          data: guest,
          error: guestError,
        } = await supabase
          .from("guests")
          .upsert(guestData, { onConflict: "email" })
          .select()
          .single()

        if (guestError || !guest) {
          logError("GUEST_UPSERT_ERROR", guestError, { rowIndex: rows.indexOf(row) })
          continue // skip this row
        }

        // ---- 2.2 Optional: resolve room_type_id from room_types ----
        let roomTypeId: string | null = null
        const sheetRoomTypeName = row[8] || "" // e.g. "Family suite"

        if (sheetRoomTypeName) {
          const {
            data: roomType,
            error: roomTypeError,
          } = await supabase
            .from("room_types")
            .select("id")
            .ilike("name", sheetRoomTypeName) // case-insensitive
            .maybeSingle()

          if (roomTypeError) {
            logError("ROOM_TYPE_LOOKUP_ERROR", roomTypeError, { roomTypeName: row[8] })
          } else if (roomType) {
            roomTypeId = roomType.id
          }
        }

        // ---- 2.3 Booking data (matches your bookings columns) ----
        const adults = parseInt(row[2] || "1", 10) // adults column
        const children = parseInt(row[1] || "0", 10) // children column
        const bookingData = {
          guest_id: guest.id,
          room_type_id: roomTypeId || null, // Use resolved room type ID
          checkin: row[9] || null,
          checkout: row[10] || null,
          number_of_rooms: parseInt(row[6] || "1", 10),
          adults: adults,
          children: children,
          status: 'pending', // Default to pending for synced bookings
          base_rate: 0, // Will be calculated later
          extra_services: 0,
          taxes: 0,
          discount: 0,
          amount_total: 0, // Will be calculated later
          amount_paid: 0,
          source: row[13] || 'google_sheets', // how_did_you_hear_about_us
          extra_request: row[5] || null, // any_extra_request
          special_requests: row[7] || null, // message_to_us
          heard_about: row[13] || null, // how_did_you_hear_about_us
          sheets_row_id: String(rows.indexOf(row) + 2), // Row number in sheet (1-indexed, +1 for header)
          created_at: new Date().toISOString(),
        }

        const { error: bookingError } = await supabase
          .from("bookings")
          .insert(bookingData)

        if (bookingError) {
          logError("BOOKING_INSERT_ERROR", bookingError, { rowIndex: rows.indexOf(row), guestId: guest.id })
          continue // skip this row but keep syncing
        }
      } catch (rowError) {
        logError("ROW_PROCESS_ERROR", rowError, { rowIndex: rows.indexOf(row) })
        // continue with next row
        continue
      }
    }

    return NextResponse.json({ message: "Sync completed successfully" })
  } catch (error: any) {
    logError("SYNC_SHEETS_ERROR", error, { function: "GET /api/bookings/sync-sheets" })
    return NextResponse.json(
      { error: "Failed to sync data", details: error?.message ?? String(error) },
      { status: 500 },
    )
  }
}
