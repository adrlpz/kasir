-- Settings table for store configuration
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS settings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    store_name VARCHAR(255) NOT NULL DEFAULT 'Kasir Sembako',
    store_address TEXT,
    store_phone VARCHAR(20),
    store_email VARCHAR(100),
    tax_rate DECIMAL(5, 2) DEFAULT 0,
    currency_symbol VARCHAR(10) DEFAULT 'Rp',
    receipt_footer TEXT DEFAULT 'Terima kasih atas kunjungan Anda!',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to do everything
CREATE POLICY "Authenticated users can do everything on settings"
    ON settings FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Trigger for updated_at
CREATE TRIGGER update_settings_updated_at
    BEFORE UPDATE ON settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default settings if not exists
INSERT INTO settings (id, store_name, store_address, store_phone, receipt_footer)
SELECT 
    '00000000-0000-0000-0000-000000000001',
    'Kasir Sembako',
    'Jl. Contoh No. 123, Kota Anda',
    '0812-3456-7890',
    'Barang yang sudah dibeli tidak dapat dikembalikan'
WHERE NOT EXISTS (SELECT 1 FROM settings);
