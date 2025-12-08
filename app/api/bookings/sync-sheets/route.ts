// app/api/bookings/sync-sheets/route.ts
import { NextResponse } from "next/server"
import { google } from "googleapis"
import { createClient } from "@/lib/supabase/server"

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
          console.error("GUEST_UPSERT_ERROR", guestError)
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
            console.error("ROOM_TYPE_LOOKUP_ERROR", roomTypeError)
          } else if (roomType) {
            roomTypeId = roomType.id
          }
        }

        // ---- 2.3 Booking data (matches your bookings columns) ----
        const bookingData = {
          Date: row[0] || new Date().toISOString(), // Date
          no_of_people_child: parseInt(row[1] || "0", 10),
          no_of_people_adult: parseInt(row[2] || "1", 10),
          email: row[3] || "",
          time: row[4] || "",
          any_extra_request: row[5] || "",
          no_of_rooms: parseInt(row[6] || "1", 10),
          message_to_us: row[7] || "",
          room_type: row[8] || "",
          checkin: row[9] || null,
          checkout: row[10] || null,
          phone: row[11] || "",
          address: row[12] || "",
          how_did_you_hear_about_us: row[13] || "",
          first_name: row[14] || "",
          last_name: row[15] || "",
          guest_id: guest.id,
          created_at: new Date().toISOString(),
          // extra fields you might use later:
          // status: "pending",
          // room_type_id: roomTypeId,
        }

        const { error: bookingError } = await supabase
          .from("bookings")
          .insert(bookingData)

        if (bookingError) {
          console.error("BOOKING_INSERT_ERROR", bookingError)
          continue // skip this row but keep syncing
        }
      } catch (rowError) {
        console.error("ROW_PROCESS_ERROR", rowError)
        // continue with next row
        continue
      }
    }

    return NextResponse.json({ message: "Sync completed successfully" })
  } catch (error: any) {
    console.error("Error syncing data:", error)
    return NextResponse.json(
      { error: "Failed to sync data", details: error?.message ?? String(error) },
      { status: 500 },
    )
  }
}
