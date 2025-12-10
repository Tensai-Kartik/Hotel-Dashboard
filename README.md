# Sawant Palace Admin Dashboard

A comprehensive hotel administration dashboard built with Next.js, TypeScript, Supabase.

## Features

- 🏨 **Complete Hotel Management**: Dashboard, guests, staff, rooms, bookings, and more
- 📊 **Analytics & Reports**: Revenue tracking, occupancy rates, booking trends
- 🔔 **Real-time Notifications**: Supabase Realtime for instant updates
- 📧 **Email & SMS**: Automated notifications via Resend and Twilio
- 🔐 **Secure Authentication**: Google OAuth with role-based access control
- 🎨 **Modern UI**: Built with shadcn/ui, Tailwind CSS, and Recharts

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth (Google OAuth)
- **Charts**: Recharts
- **Email**: Resend
- **SMS**: Twilio

## Prerequisites

- Node.js 18+ and npm/yarn
- Supabase account and project
- Resend account (optional, for email)
- Twilio account (optional, for SMS)

## Setup Instructions

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd hotel
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Email Configuration (Resend) - Optional
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=Sawant Palace <noreply@sawantpalace.com>

# SMS Configuration (Twilio) - Optional
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_FROM_NUMBER=your_twilio_phone_number
```

### 3. Supabase Setup

#### 3.1 Create Tables

Run the following SQL in your Supabase SQL Editor:

```sql
-- Profiles table (linked to auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT DEFAULT 'staff' CHECK (role IN ('owner', 'admin', 'staff')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Allowed users table
CREATE TABLE allowed_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  role TEXT DEFAULT 'staff' CHECK (role IN ('owner', 'admin', 'staff')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert initial allowed users
INSERT INTO allowed_users (email, role) VALUES
  ('sahilthakare772@gmail.com', 'owner'),
  ('kartikvarunsharma2005@gmail.com', 'admin');

-- Room types table
CREATE TABLE room_types (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  base_price DECIMAL(10, 2) NOT NULL,
  max_occupancy INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default room types
INSERT INTO room_types (name, description, base_price, max_occupancy) VALUES
  ('Family Suite', 'Spacious suite perfect for families', 5000, 4),
  ('Junior Suite', 'Comfortable suite with modern amenities', 3500, 2),
  ('Super Deluxe', 'Premium deluxe room', 2500, 2);

-- Rooms table
CREATE TABLE rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_number TEXT UNIQUE NOT NULL,
  room_type_id UUID REFERENCES room_types(id) ON DELETE CASCADE,
  floor TEXT,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance', 'dirty')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Guests table
CREATE TABLE guests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  total_stays INTEGER DEFAULT 0,
  total_spent DECIMAL(10, 2) DEFAULT 0,
  last_checkin_date DATE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bookings table
CREATE TABLE bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  guest_id UUID REFERENCES guests(id) ON DELETE RESTRICT,  -- Must delete bookings before guest
  room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
  room_type_id UUID REFERENCES room_types(id) ON DELETE RESTRICT,
  checkin DATE NOT NULL,
  checkout DATE NOT NULL,
  number_of_rooms INTEGER DEFAULT 1,
  adults INTEGER DEFAULT 1,
  children INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'checked_in', 'checked_out', 'cancelled')),
  base_rate DECIMAL(10, 2) DEFAULT 0,
  extra_services DECIMAL(10, 2) DEFAULT 0,
  taxes DECIMAL(10, 2) DEFAULT 0,
  discount DECIMAL(10, 2) DEFAULT 0,
  amount_total DECIMAL(10, 2) DEFAULT 0,
  amount_paid DECIMAL(10, 2) DEFAULT 0,
  source TEXT,  -- Tracks booking source: 'website', 'manual', etc.
  extra_request TEXT,
  special_requests TEXT,
  cancellation_reason TEXT,
  heard_about TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Staff table
CREATE TABLE staff (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  role TEXT,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Staff attendance table
CREATE TABLE staff_attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status TEXT DEFAULT 'present' CHECK (status IN ('present', 'absent', 'leave')),
  check_in_time TIME,
  check_out_time TIME,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(staff_id, date)
);

-- Service requests table
CREATE TABLE service_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reviews table
CREATE TABLE reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  guest_name TEXT NOT NULL,
  guest_email TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  body TEXT NOT NULL,
  room_type TEXT,
  source TEXT DEFAULT 'manual' CHECK (source IN ('website', 'google', 'manual', 'other')),
  status TEXT DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'archived')),
  is_featured BOOLEAN DEFAULT false,
  reply_text TEXT,
  sheets_row_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rates table
CREATE TABLE rates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  rate_type TEXT NOT NULL CHECK (rate_type IN ('room', 'service', 'package', 'other')),
  room_type_id UUID REFERENCES room_types(id) ON DELETE SET NULL,
  price DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'system' CHECK (type IN ('booking', 'service_request', 'review', 'system')),
  related_id UUID,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- App settings table
CREATE TABLE app_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default hotel branding
INSERT INTO app_settings (key, value) VALUES
  ('hotel_branding', '{"name": "Sawant Palace", "copyright": "© Sawant Palace", "logo_url": null}')
ON CONFLICT (key) DO NOTHING;

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE allowed_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (adjust based on your security needs)
-- For now, allow all operations for authenticated users
-- In production, you should create more restrictive policies

CREATE POLICY "Allow all for authenticated users" ON profiles
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON allowed_users
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON bookings
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON guests
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON rooms
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON room_types
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON staff
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON staff_attendance
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON service_requests
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON reviews
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON rates
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow users to see own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Allow users to update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Allow all for authenticated users" ON app_settings
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all for authenticated users" ON payments
  FOR ALL USING (auth.role() = 'authenticated');
```

**Important Notes:**
- For guest deletion to work properly, delete in this order: payments → bookings → guest
- Booking requests from website have `status = 'pending'` and `source = 'website'`
- Only guests with accepted bookings (confirmed, checked_in, checked_out) appear on guests page
- Website bookings are deleted when declined if the guest has no other accepted bookings

#### 3.2 Enable Google OAuth

1. Go to Supabase Dashboard > Authentication > Providers
2. Enable Google provider
3. Add your Google OAuth credentials (Client ID and Client Secret)
4. Add redirect URL: `https://your-project-url.supabase.co/auth/v1/callback`

#### 3.3 Enable Realtime

1. Go to Database > Replication
2. Enable replication for tables: `bookings`, `notifications`, `service_requests`


### 4. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` and sign in with Google.

## Project Structure

```
/
├── app/                    # Next.js app directory
│   ├── auth/              # Auth routes
│   ├── dashboard/         # Dashboard pages
│   ├── guests/            # Guest management
│   ├── staff/             # Staff management
│   ├── rooms/             # Room management
│   ├── reception/         # Front desk
│   ├── service-requests/  # Service requests
│   ├── reports/           # Reports & analytics
│   ├── reviews/           # Reviews management
│   ├── rates/             # Rates management
│   └── settings/          # Settings
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── layout/           # Layout components
│   └── dashboard/        # Dashboard components
├── lib/                  # Utilities and helpers
│   ├── supabase/         # Supabase clients
│   ├── sheets.ts         # Google Sheets integration
│   ├── email.ts          # Email utilities
│   └── sms.ts            # SMS utilities
├── types/                # TypeScript types
└── hooks/                # React hooks
```

## Key Features Documentation

### Booking Management

- **Manual Bookings**: Create bookings directly from the dashboard
- **Website Bookings**: Accept or decline booking requests from website
- **Room Assignment**: Assign rooms to confirmed bookings with room status filtering
- **Booking Status**: Track pending, confirmed, checked-in, checked-out, rejected, cancelled
- **Email & SMS**: Automated notifications via Resend and Twilio on status changes

### Guest Management

- **Add Guests**: Manually add guest records with full details
- **Guest Listing**: View all guests with booking history and spending
- **Filtering**: Filter guests by room type and search by name, email, phone
- **Guest Deletion**: Delete guests with automatic cleanup of associated bookings and payments
- **Amount Spent**: Automatically calculated from all bookings (pending, confirmed, checked-in, checked-out)

### Room Management

- **Room Status**: Track available, occupied, maintenance, dirty
- **Room Assignment**: Assign rooms to bookings with status awareness
- **Real-time Updates**: Live status updates using Supabase Realtime

### Notifications

- **Real-time Updates**: Supabase Realtime for instant notifications
- **Booking Requests**: Accept/decline booking requests directly from notification bell
- **Email Notifications**: Professional emails via Resend API (optional)
- **SMS Notifications**: SMS alerts via Twilio (optional)
- **Global Bell**: Notification bell in navbar with unread count

### Hotel Branding

- **Custom Logo**: Upload hotel logo via Settings page
- **Hotel Name**: Customize hotel name displayed in sidebar
- **Storage**: Logo stored in Supabase Storage bucket `hotel-logo`
- **Cache**: Branding cached locally for fast loading

### Error Handling

All async operations are wrapped in try-catch blocks with detailed logging:
- Error context and function name
- Original error details
- Safe fallbacks for missing credentials

## Troubleshooting

### Email/SMS not sending

- Check environment variables are set
- Verify API keys are correct
- Check console logs for specific errors
- Services gracefully handle missing credentials

### Authentication issues

- Verify Google OAuth is configured in Supabase
- Check redirect URLs are correct
- Ensure user email is in `allowed_users` table

## Contributing

This is a private project. For issues or feature requests, contact the development team.

## License

Proprietary - All rights reserved

## Support

For support, email tensai.kartik@gmail.com
#   H o t e l 
 
 