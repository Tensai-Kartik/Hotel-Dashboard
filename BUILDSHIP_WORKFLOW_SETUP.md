# BuildShip Workflow Setup Guide

## IMPORTANT: Update Workflow Step 4

In Step 4 (HTTP POST → Supabase Insert Booking), change:
- `"message": "{{validated.message}}"` 
- TO: `"special_requests": "{{validated.message}}"`

This matches your Supabase schema which uses `special_requests` instead of `message`.

---

## Complete BuildShip Workflow Configuration

### 1. TRIGGER NODE
- **Type**: HTTP POST Webhook
- **Path**: `/framer-booking`
- **Expose**: Headers + Body

---

### 2. JS TRANSFORM NODE (Validation & Price Calculation)

**Code to paste:**

```javascript
const SECRET = "KJH87asd98ASDkjh78sd89";

if (input.headers["x-build-secret"] !== SECRET &&
    input.headers["X-BUILD-SECRET"] !== SECRET) {
  throw { status: 401, message: "Invalid secret" };
}

const b = input.body;

// Required fields check
if (!b.guest?.first_name) throw { status: 400, message: "Missing first_name" };
if (!b.guest?.last_name) throw { status: 400, message: "Missing last_name" };
if (!b.guest?.email) throw { status: 400, message: "Missing email" };
if (!b.checkin || !b.checkout) throw { status: 400, message: "Missing dates" };

// Calculate nights
const checkinDate = new Date(b.checkin);
const checkoutDate = new Date(b.checkout);
if (checkoutDate <= checkinDate) {
  throw { status: 400, message: "Check-out must be after check-in" };
}
const nights = Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24));

// Price calculation function
function calculatePrice(room_type_id, adults, children, number_of_rooms, nights) {
  const SUPER_DELUXE = "super-deluxe-uuid";
  const FAMILY_SUITE = "family-suite-uuid";
  const JUNIOR_SUITE = "junior-suite-uuid";
  
  const TAX_RATE = 18;
  let basePricePerRoom = 0;
  
  if (room_type_id === SUPER_DELUXE) {
    if (adults > 2 || children > 0) {
      throw { status: 400, message: "Super Deluxe allows max 2 adults, no children" };
    }
    basePricePerRoom = 2500;
  } else if (room_type_id === FAMILY_SUITE) {
    if (adults > 2 || children > 2) {
      throw { status: 400, message: "Family Suite allows max 2 adults + 2 children" };
    }
    basePricePerRoom = 5000;
  } else if (room_type_id === JUNIOR_SUITE) {
    if (adults > 2 || children > 0) {
      throw { status: 400, message: "Junior Suite allows max 2 adults, no children" };
    }
    basePricePerRoom = 3500;
  } else {
    throw { status: 400, message: "Invalid room type ID" };
  }
  
  const baseCost = basePricePerRoom * number_of_rooms * nights;
  const taxAmount = (baseCost * TAX_RATE) / 100;
  const total = baseCost + taxAmount;
  
  return Math.round(total * 100) / 100;
}

const serverAmount = calculatePrice(
  b.room_type_id,
  Number(b.adults),
  Number(b.children),
  Number(b.number_of_rooms),
  nights
);

return {
  validated: {
    ...b,
    server_amount_total: serverAmount,
    nights: nights
  }
};
```

---

### 3. HTTP POST → Supabase (Insert Guest)

- **Method**: POST
- **URL**: `https://bqkjmqflxwjsgedeihpr.supabase.co/rest/v1/guests`
- **Headers**:
  ```
  apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxa2ptcWZseHdqc2dlZGVpaHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUwNTQ3NTUsImV4cCI6MjA4MDYzMDc1NX0.AA884RcoL8H7asKSbZVfKCvblShHSIOdhGlapDiY8EU
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxa2ptcWZseHdqc2dlZGVpaHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUwNTQ3NTUsImV4cCI6MjA4MDYzMDc1NX0.AA884RcoL8H7asKSbZVfKCvblShHSIOdhGlapDiY8EU
  Content-Type: application/json
  Prefer: return=representation
  ```
- **Body**:
  ```json
  {
    "first_name": "{{validated.guest.first_name}}",
    "last_name": "{{validated.guest.last_name}}",
    "email": "{{validated.guest.email}}",
    "phone": "{{validated.guest.phone}}",
    "address": "{{validated.guest.address}}",
    "best_time_to_contact": "{{validated.guest.best_time_to_contact}}"
  }
  ```
- **Capture**: `GUEST_ID = response[0].id`

---

### 4. HTTP POST → Supabase (Insert Booking)

- **Method**: POST
- **URL**: `https://bqkjmqflxwjsgedeihpr.supabase.co/rest/v1/bookings`
- **Headers**: Same as Step 3
- **Body**:
  ```json
  {
    "guest_id": "{{GUEST_ID}}",
    "room_type_id": "{{validated.room_type_id}}",
    "checkin": "{{validated.checkin}}",
    "checkout": "{{validated.checkout}}",
    "number_of_rooms": "{{validated.number_of_rooms}}",
    "adults": "{{validated.adults}}",
    "children": "{{validated.children}}",
    "special_requests": "{{validated.message}}",
    "extra_request": "{{validated.extra_request}}",
    "heard_about": "{{validated.heard_about}}",
    "amount_total": "{{validated.server_amount_total}}",
    "source": "framer",
    "status": "pending"
  }
  ```

**NOTE**: Using `special_requests` (not `message`) to match your Supabase schema.

---

### 5. RETURN RESPONSE NODE

**Return**:
```json
{
  "status": "success",
  "guest_id": "{{GUEST_ID}}",
  "amount": "{{validated.server_amount_total}}"
}
```

---

## Additional Notes

### SPAM PROTECTION
- Add a hidden honeypot field in the form OR add Framer reCAPTCHA
- Reject if honeypot is filled

### SECRET ROTATION
- Change `X-BUILD-SECRET` every 30–60 days
- Update in both:
  - React component fetch() headers
  - BuildShip JS transform node

### PHONE FIELD
- Your schema has `phone VARCHAR(20) NOT NULL`
- Ensure the form always sends a phone value (it's marked as required in the form)

---

## Supabase Table Status

✅ **All required columns exist:**
- `guests.best_time_to_contact` ✓
- `bookings.heard_about` ✓
- `bookings.adults` ✓
- `bookings.children` ✓
- `bookings.checkin` ✓
- `bookings.checkout` ✓
- `bookings.amount_total` ✓
- `bookings.special_requests` ✓ (used instead of `message`)
- `bookings.extra_request` ✓
- `bookings.source` ✓
- `bookings.status` ✓

**No database modifications needed!** Just run the migration if you haven't already.

