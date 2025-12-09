-- ============================================
-- MIGRATION: Add new columns and update schema
-- ============================================
-- Run this in Supabase SQL Editor to update existing database
-- This migration adds:
-- 1. heard_about column to bookings table
-- 2. best_time_to_contact column to guests table
-- 3. Replaces number_of_guests with adults and children in bookings table

-- Step 1: Add heard_about to bookings table
ALTER TABLE bookings 
ADD COLUMN IF NOT EXISTS heard_about TEXT;

-- Step 2: Add best_time_to_contact to guests table
ALTER TABLE guests 
ADD COLUMN IF NOT EXISTS best_time_to_contact TEXT;

-- Step 3: Add adults and children columns to bookings table
ALTER TABLE bookings 
ADD COLUMN IF NOT EXISTS adults INTEGER DEFAULT 1;

ALTER TABLE bookings 
ADD COLUMN IF NOT EXISTS children INTEGER DEFAULT 0;

-- Step 4: Migrate existing data from number_of_guests to adults/children
-- This assumes all existing guests are adults (you may want to adjust this)
UPDATE bookings 
SET adults = COALESCE(number_of_guests, 1),
    children = 0
WHERE adults IS NULL OR adults = 1;

-- Step 5: Make adults NOT NULL after data migration
ALTER TABLE bookings 
ALTER COLUMN adults SET NOT NULL,
ALTER COLUMN adults SET DEFAULT 1;

ALTER TABLE bookings 
ALTER COLUMN children SET NOT NULL,
ALTER COLUMN children SET DEFAULT 0;

-- Step 6: Drop the old number_of_guests column (optional - uncomment if you want to remove it)
-- ALTER TABLE bookings DROP COLUMN IF EXISTS number_of_guests;

-- Note: If you want to keep number_of_guests for backward compatibility, 
-- you can create a computed column instead:
-- ALTER TABLE bookings 
-- ADD COLUMN number_of_guests INTEGER GENERATED ALWAYS AS (adults + children) STORED;

