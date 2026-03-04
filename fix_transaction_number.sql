-- FINAL FIX: Remove unique constraint and use simple sequence
-- Run this in Supabase SQL Editor

-- 1. Drop the old trigger and function
DROP TRIGGER IF EXISTS before_insert_transaction ON transactions;
DROP FUNCTION IF EXISTS generate_transaction_number();

-- 2. Remove the unique constraint (this is causing the error)
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_transaction_number_key;

-- 3. Create a simple sequence for transaction numbers
CREATE SEQUENCE IF NOT EXISTS transaction_seq START WITH 1;

-- 4. Create simple function that generates transaction numbers
CREATE OR REPLACE FUNCTION generate_transaction_number()
RETURNS TRIGGER AS $$
BEGIN
    -- Generate transaction number with timestamp and sequence
    NEW.transaction_number := 'TRX-' || TO_CHAR(NEW.transaction_date, 'YYYYMMDDHH24MISS') || '-' || LPAD(NEXTVAL('transaction_seq')::TEXT, 6, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Recreate trigger
CREATE TRIGGER before_insert_transaction
    BEFORE INSERT ON transactions
    FOR EACH ROW
    EXECUTE FUNCTION generate_transaction_number();

-- 6. Create index for performance (not unique)
CREATE INDEX IF NOT EXISTS idx_transactions_transaction_number ON transactions(transaction_number);
