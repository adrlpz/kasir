-- Add 'unit' column to transaction_details table
-- Run this in Supabase SQL Editor

-- Add the unit column
ALTER TABLE transaction_details 
ADD COLUMN IF NOT EXISTS unit VARCHAR(20) DEFAULT 'pcs';

-- Update existing rows to have default unit
UPDATE transaction_details 
SET unit = 'pcs' 
WHERE unit IS NULL;
