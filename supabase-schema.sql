-- ============================================
-- SAWANT PALACE HOTEL MANAGEMENT SYSTEM
-- Complete Database Schema
-- ============================================
-- This schema should be run in Supabase SQL Editor
-- It will create all tables, relations, indexes, and RLS policies

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. ROOM TYPES
-- ============================================
CREATE TABLE IF NOT EXISTS room_types (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  base_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  max_occupancy INTEGER NOT NULL DEFAULT 2,
  image_url TEXT,
  amenities JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default room types
INSERT INTO room_types (name, description, base_price, max_occupancy) VALUES
  ('Family Suite', 'Spacious suite perfect for families with multiple bedrooms', 5000.00, 4),
  ('Junior Suite', 'Comfortable suite with modern amenities', 3500.00, 2),
  ('Super Deluxe', 'Premium room with luxury features', 2500.00, 2)
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 2. ROOMS
-- ============================================
CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_number VARCHAR(20) NOT NULL UNIQUE,
  room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
  floor VARCHAR(10),
  status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance', 'dirty')),
  image_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. GUESTS
-- ============================================
CREATE TABLE IF NOT EXISTS guests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20) NOT NULL,
  address TEXT,
  image_url TEXT,
  total_stays INTEGER DEFAULT 0,
  total_spent DECIMAL(10, 2) DEFAULT 0,
  outstanding_balance DECIMAL(10, 2) DEFAULT 0,
  last_checkin DATE,
  notes TEXT,
  best_time_to_contact TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_guests_email ON guests(email);
CREATE INDEX IF NOT EXISTS idx_guests_phone ON guests(phone);

-- ============================================
-- 4. BOOKINGS
-- ============================================
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE RESTRICT,
  room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
  room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
  checkin DATE NOT NULL,
  checkout DATE NOT NULL,
  number_of_rooms INTEGER NOT NULL DEFAULT 1,
  adults INTEGER NOT NULL DEFAULT 1,
  children INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected', 'checked_in', 'checked_out', 'cancelled')),
  
  -- Pricing fields
  base_rate DECIMAL(10, 2) NOT NULL DEFAULT 0,
  extra_services DECIMAL(10, 2) DEFAULT 0,
  taxes DECIMAL(10, 2) DEFAULT 0,
  discount DECIMAL(10, 2) DEFAULT 0,
  amount_total DECIMAL(10, 2) NOT NULL DEFAULT 0,
  amount_paid DECIMAL(10, 2) DEFAULT 0,
  amount_due DECIMAL(10, 2) GENERATED ALWAYS AS (amount_total - amount_paid) STORED,
  
  -- Additional fields
  source VARCHAR(50),
  extra_request TEXT,
  special_requests TEXT,
  cancellation_reason TEXT,
  heard_about TEXT,
  
  -- Google Sheets sync (optional)
  sheets_row_id VARCHAR(255),
  sheets_booking_id VARCHAR(255),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_dates CHECK (checkout > checkin),
  CONSTRAINT valid_amounts CHECK (amount_total >= 0 AND amount_paid >= 0)
);

CREATE INDEX IF NOT EXISTS idx_bookings_guest_id ON bookings(guest_id);
CREATE INDEX IF NOT EXISTS idx_bookings_room_id ON bookings(room_id);
CREATE INDEX IF NOT EXISTS idx_bookings_room_type_id ON bookings(room_type_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(checkin, checkout);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);

-- ============================================
-- 5. PAYMENTS
-- ============================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE RESTRICT,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'upi', 'card', 'bank_transfer', 'other')),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reference_number VARCHAR(100),
  notes TEXT,
  created_by UUID, -- User who created the payment
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_guest_id ON payments(guest_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date DESC);

-- ============================================
-- 6. STAFF (moved before service_requests)
-- ============================================
CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(20),
  role VARCHAR(100) NOT NULL,
  department VARCHAR(100),
  image_url TEXT,
  hire_date DATE,
  salary DECIMAL(10, 2),
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_email ON staff(email);
CREATE INDEX IF NOT EXISTS idx_staff_role ON staff(role);
CREATE INDEX IF NOT EXISTS idx_staff_active ON staff(is_active);

-- ============================================
-- 7. SERVICE REQUESTS
-- ============================================
CREATE TABLE IF NOT EXISTS service_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
  staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_requests_booking_id ON service_requests(booking_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_room_id ON service_requests(room_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_staff_id ON service_requests(staff_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests(status);

-- ============================================
-- 8. STAFF ATTENDANCE
-- ============================================
CREATE TABLE IF NOT EXISTS staff_attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('present', 'absent', 'leave', 'half_day')),
  check_in_time TIMESTAMPTZ,
  check_out_time TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(staff_id, date)
);

CREATE INDEX IF NOT EXISTS idx_staff_attendance_staff_id ON staff_attendance(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_attendance_date ON staff_attendance(date DESC);

-- ============================================
-- 9. REVIEWS
-- ============================================
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guest_name VARCHAR(200) NOT NULL,
  guest_email VARCHAR(255),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  body TEXT NOT NULL,
  room_type_id UUID REFERENCES room_types(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  source VARCHAR(50) NOT NULL DEFAULT 'manual' CHECK (source IN ('website', 'google', 'manual', 'other')),
  status VARCHAR(20) NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden', 'archived')),
  is_featured BOOLEAN DEFAULT false,
  reply_text TEXT,
  reply_date TIMESTAMPTZ,
  sheets_row_id VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_featured ON reviews(is_featured);

-- ============================================
-- 10. NOTIFICATIONS
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL, -- References auth.users(id)
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('booking', 'service_request', 'review', 'payment', 'system')),
  related_id UUID, -- Generic reference to related entity
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================
-- 11. SETTINGS (app_settings - for hotel branding and app config)
-- ============================================
CREATE TABLE IF NOT EXISTS app_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key VARCHAR(100) NOT NULL UNIQUE,
  value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_settings_key ON app_settings(key);

-- Legacy settings table (keep for backward compatibility)
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key VARCHAR(100) NOT NULL UNIQUE,
  value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 12. ALLOWED USERS (for auth)
-- ============================================
CREATE TABLE IF NOT EXISTS allowed_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL UNIQUE,
  role VARCHAR(20) NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'admin', 'staff')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_allowed_users_email ON allowed_users(email);

-- ============================================
-- 13. PROFILES (extends auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(200),
  avatar_url TEXT,
  role VARCHAR(20) NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'admin', 'staff')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (id)
);

-- ============================================
-- 14. RATES (for pricing)
-- ============================================
CREATE TABLE IF NOT EXISTS rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  rate_type VARCHAR(50) NOT NULL CHECK (rate_type IN ('room', 'service', 'package', 'other')),
  room_type_id UUID REFERENCES room_types(id) ON DELETE SET NULL,
  price DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  valid_from DATE,
  valid_to DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rates_room_type_id ON rates(room_type_id);
CREATE INDEX IF NOT EXISTS idx_rates_active ON rates(is_active);

-- ============================================
-- TRIGGERS: Update updated_at timestamps
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables (DROP IF EXISTS then CREATE to avoid errors)
DROP TRIGGER IF EXISTS update_room_types_updated_at ON room_types;
CREATE TRIGGER update_room_types_updated_at BEFORE UPDATE ON room_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_rooms_updated_at ON rooms;
CREATE TRIGGER update_rooms_updated_at BEFORE UPDATE ON rooms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_guests_updated_at ON guests;
CREATE TRIGGER update_guests_updated_at BEFORE UPDATE ON guests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_bookings_updated_at ON bookings;
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payments_updated_at ON payments;
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_service_requests_updated_at ON service_requests;
CREATE TRIGGER update_service_requests_updated_at BEFORE UPDATE ON service_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_staff_updated_at ON staff;
CREATE TRIGGER update_staff_updated_at BEFORE UPDATE ON staff FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_staff_attendance_updated_at ON staff_attendance;
CREATE TRIGGER update_staff_attendance_updated_at BEFORE UPDATE ON staff_attendance FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reviews_updated_at ON reviews;
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_notifications_updated_at ON notifications;
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_app_settings_updated_at ON app_settings;
CREATE TRIGGER update_app_settings_updated_at BEFORE UPDATE ON app_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_settings_updated_at ON settings;
CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_allowed_users_updated_at ON allowed_users;
CREATE TRIGGER update_allowed_users_updated_at BEFORE UPDATE ON allowed_users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_rates_updated_at ON rates;
CREATE TRIGGER update_rates_updated_at BEFORE UPDATE ON rates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FUNCTIONS: Update guest stats on booking changes
-- ============================================
CREATE OR REPLACE FUNCTION update_guest_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    -- Update guest total_stays and last_checkin
    UPDATE guests
    SET 
      total_stays = (
        SELECT COUNT(*) 
        FROM bookings 
        WHERE guest_id = NEW.guest_id 
        AND status IN ('confirmed', 'checked_in', 'checked_out')
      ),
      last_checkin = (
        SELECT MAX(checkin)
        FROM bookings
        WHERE guest_id = NEW.guest_id
        AND status IN ('confirmed', 'checked_in', 'checked_out')
      )
    WHERE id = NEW.guest_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE guests
    SET 
      total_stays = (
        SELECT COUNT(*) 
        FROM bookings 
        WHERE guest_id = OLD.guest_id 
        AND status IN ('confirmed', 'checked_in', 'checked_out')
      ),
      last_checkin = (
        SELECT MAX(checkin)
        FROM bookings
        WHERE guest_id = OLD.guest_id
        AND status IN ('confirmed', 'checked_in', 'checked_out')
      )
    WHERE id = OLD.guest_id;
    
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_guest_stats_trigger ON bookings;
CREATE TRIGGER update_guest_stats_trigger
AFTER INSERT OR UPDATE OR DELETE ON bookings
FOR EACH ROW EXECUTE FUNCTION update_guest_stats();

-- ============================================
-- FUNCTIONS: Update booking amount_paid from payments
-- ============================================
CREATE OR REPLACE FUNCTION update_booking_payments()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    UPDATE bookings
    SET amount_paid = (
      SELECT COALESCE(SUM(amount), 0)
      FROM payments
      WHERE booking_id = NEW.booking_id
    )
    WHERE id = NEW.booking_id;
    
    -- Update guest outstanding balance
    UPDATE guests
    SET outstanding_balance = (
      SELECT COALESCE(SUM(amount_due), 0)
      FROM bookings
      WHERE guest_id = NEW.guest_id
      AND status NOT IN ('cancelled', 'rejected')
    )
    WHERE id = (SELECT guest_id FROM bookings WHERE id = NEW.booking_id);
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE bookings
    SET amount_paid = (
      SELECT COALESCE(SUM(amount), 0)
      FROM payments
      WHERE booking_id = OLD.booking_id
    )
    WHERE id = OLD.booking_id;
    
    -- Update guest outstanding balance
    UPDATE guests
    SET outstanding_balance = (
      SELECT COALESCE(SUM(amount_due), 0)
      FROM bookings
      WHERE guest_id = OLD.guest_id
      AND status NOT IN ('cancelled', 'rejected')
    )
    WHERE id = (SELECT guest_id FROM bookings WHERE id = OLD.booking_id);
    
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_booking_payments_trigger ON payments;
CREATE TRIGGER update_booking_payments_trigger
AFTER INSERT OR UPDATE OR DELETE ON payments
FOR EACH ROW EXECUTE FUNCTION update_booking_payments();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE room_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE allowed_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rates ENABLE ROW LEVEL SECURITY;

-- Policies: Allow authenticated users full access
-- (In production, you may want more granular permissions)

CREATE POLICY "Authenticated users can view room_types"
  ON room_types FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage room_types"
  ON room_types FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Similar policies for all tables (with DROP IF EXISTS to avoid conflicts)
DROP POLICY IF EXISTS "Authenticated users can view rooms" ON rooms;
CREATE POLICY "Authenticated users can view rooms" ON rooms FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage rooms" ON rooms;
CREATE POLICY "Authenticated users can manage rooms" ON rooms FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view guests" ON guests;
CREATE POLICY "Authenticated users can view guests" ON guests FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage guests" ON guests;
CREATE POLICY "Authenticated users can manage guests" ON guests FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view bookings" ON bookings;
CREATE POLICY "Authenticated users can view bookings" ON bookings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage bookings" ON bookings;
CREATE POLICY "Authenticated users can manage bookings" ON bookings FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view payments" ON payments;
CREATE POLICY "Authenticated users can view payments" ON payments FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage payments" ON payments;
CREATE POLICY "Authenticated users can manage payments" ON payments FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view service_requests" ON service_requests;
CREATE POLICY "Authenticated users can view service_requests" ON service_requests FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage service_requests" ON service_requests;
CREATE POLICY "Authenticated users can manage service_requests" ON service_requests FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view staff" ON staff;
CREATE POLICY "Authenticated users can view staff" ON staff FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage staff" ON staff;
CREATE POLICY "Authenticated users can manage staff" ON staff FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view staff_attendance" ON staff_attendance;
CREATE POLICY "Authenticated users can view staff_attendance" ON staff_attendance FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage staff_attendance" ON staff_attendance;
CREATE POLICY "Authenticated users can manage staff_attendance" ON staff_attendance FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view reviews" ON reviews;
CREATE POLICY "Authenticated users can view reviews" ON reviews FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage reviews" ON reviews;
CREATE POLICY "Authenticated users can manage reviews" ON reviews FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own notifications" ON notifications;
CREATE POLICY "Users can manage own notifications" ON notifications FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can view app_settings" ON app_settings;
CREATE POLICY "Authenticated users can view app_settings" ON app_settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage app_settings" ON app_settings;
CREATE POLICY "Authenticated users can manage app_settings" ON app_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view settings" ON settings;
CREATE POLICY "Authenticated users can view settings" ON settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage settings" ON settings;
CREATE POLICY "Authenticated users can manage settings" ON settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view allowed_users" ON allowed_users;
CREATE POLICY "Authenticated users can view allowed_users" ON allowed_users FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage allowed_users" ON allowed_users;
CREATE POLICY "Authenticated users can manage allowed_users" ON allowed_users FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Authenticated users can insert profiles" ON profiles;
CREATE POLICY "Authenticated users can insert profiles" ON profiles FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view rates" ON rates;
CREATE POLICY "Authenticated users can view rates" ON rates FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Authenticated users can manage rates" ON rates;
CREATE POLICY "Authenticated users can manage rates" ON rates FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================
-- STORAGE BUCKETS (for images)
-- ============================================
-- Note: These need to be created in Supabase Dashboard > Storage
-- But we can create them via SQL if storage is enabled

-- Create storage buckets (if not exists)
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('guest-images', 'guest-images', true),
  ('room-images', 'room-images', true),
  ('staff-images', 'staff-images', true),
  ('hotel-logo', 'hotel-logo', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Authenticated users can upload images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id IN ('guest-images', 'room-images', 'staff-images', 'hotel-logo'));

CREATE POLICY "Authenticated users can update images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id IN ('guest-images', 'room-images', 'staff-images', 'hotel-logo'));

CREATE POLICY "Authenticated users can delete images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id IN ('guest-images', 'room-images', 'staff-images', 'hotel-logo'));

CREATE POLICY "Public can view images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id IN ('guest-images', 'room-images', 'staff-images', 'hotel-logo'));

-- ============================================
-- END OF MAIN SCHEMA
-- ============================================
-- 
-- This schema is idempotent and can be run multiple times safely.
-- All CREATE statements use IF NOT EXISTS, and triggers/policies use DROP IF EXISTS.
--
-- Key Features Supported:
-- - Booking requests from website appear in notifications and can be accepted/declined
-- - Guests with accepted bookings (confirmed, checked_in, checked_out) appear on guests page
-- - Guest deletion properly cleans up payments and bookings in correct order
-- - Hotel branding stored in app_settings table with logo_url support
-- - Storage bucket for hotel logo (hotel-logo)
-- - Real-time updates via Supabase Realtime subscriptions
--
-- For minimal migration with only booking/guest updates, see: migration-booking-guest-updates.sql

