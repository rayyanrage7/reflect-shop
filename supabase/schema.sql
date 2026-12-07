-- REFLECT Mobile Shop Management System Database Schema
-- Supabase PostgreSQL with RLS, Functions & Triggers

-- 1. Profiles Table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'staff')) DEFAULT 'staff',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Device Conditions Config Table (Admin can add new conditions dynamically)
CREATE TABLE IF NOT EXISTS public.device_conditions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Insert initial device conditions
INSERT INTO public.device_conditions (name, is_default)
VALUES 
    ('Only phone', true),
    ('Phone with charger', true),
    ('Phone full kit', true),
    ('Non Active Box Open', true),
    ('Just Active', true),
    ('Sealed', true)
ON CONFLICT (name) DO NOTHING;

-- 3. Inventory Table
CREATE TABLE IF NOT EXISTS public.inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial_number TEXT UNIQUE NOT NULL,
    model_name TEXT NOT NULL,
    ram_storage TEXT NOT NULL, -- e.g. 8GB/128GB
    imei TEXT UNIQUE,
    condition TEXT NOT NULL,
    purchase_price NUMERIC(12, 2) NOT NULL CHECK (purchase_price >= 0),
    expected_selling_price NUMERIC(12, 2) DEFAULT 0.00 CHECK (expected_selling_price >= 0),
    extra_charges NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (extra_charges >= 0),
    extra_charges_service_type TEXT CHECK (extra_charges_service_type IN ('Display', 'Battery', 'Back panel', 'General service', 'Custom', 'None') OR extra_charges_service_type IS NULL),
    extra_charges_remarks TEXT,
    seller_name TEXT NOT NULL,
    seller_phone TEXT NOT NULL,
    alternate_phone TEXT,
    purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL CHECK (status IN ('Available', 'Sold')) DEFAULT 'Available',
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Purchases Table (Historical Purchase Records)
CREATE TABLE IF NOT EXISTS public.purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inventory_id UUID REFERENCES public.inventory(id) ON DELETE SET NULL,
    serial_number TEXT NOT NULL,
    imei TEXT,
    model_name TEXT NOT NULL,
    ram_storage TEXT NOT NULL,
    condition TEXT NOT NULL,
    purchase_price NUMERIC(12, 2) NOT NULL,
    extra_charges NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    extra_charges_service_type TEXT,
    extra_charges_remarks TEXT,
    seller_name TEXT NOT NULL,
    seller_phone TEXT NOT NULL,
    alternate_phone TEXT,
    purchase_date DATE NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Sales Table
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT UNIQUE NOT NULL,
    inventory_id UUID UNIQUE NOT NULL REFERENCES public.inventory(id) ON DELETE RESTRICT,
    serial_number TEXT NOT NULL,
    model_name TEXT NOT NULL,
    imei TEXT,
    sale_price NUMERIC(12, 2) NOT NULL CHECK (sale_price >= 0),
    purchase_cost NUMERIC(12, 2) NOT NULL,
    extra_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    net_profit NUMERIC(12, 2) NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'Card', 'UPI', 'Bank Transfer')),
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    alternate_phone TEXT,
    sale_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Service / Repair Jobs Table
CREATE TABLE IF NOT EXISTS public.service_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    primary_phone TEXT NOT NULL,
    alternate_phone TEXT,
    device_brand_model TEXT NOT NULL,
    imei TEXT,
    repair_issue TEXT NOT NULL,
    technician_notes TEXT, -- internal note, NOT exposed to public
    estimated_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (estimated_cost >= 0),
    final_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (final_cost >= 0),
    advance_payment NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (advance_payment >= 0),
    remaining_balance NUMERIC(12, 2) GENERATED ALWAYS AS (final_cost - advance_payment) STORED,
    date_received DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_delivery_date DATE,
    actual_delivery_date DATE,
    status TEXT NOT NULL CHECK (status IN ('Created', 'Pending', 'In Repair', 'Hold', 'Completed', 'Delivered', 'Reopened', 'Cancelled')) DEFAULT 'Created',
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. Service Status History
CREATE TABLE IF NOT EXISTS public.service_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_job_id UUID NOT NULL REFERENCES public.service_jobs(id) ON DELETE CASCADE,
    previous_status TEXT,
    new_status TEXT NOT NULL,
    notes TEXT,
    changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Customer OTP Verifications Table (For Public /track-repair portal rate-limiting & auth)
CREATE TABLE IF NOT EXISTS public.customer_otps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_number TEXT NOT NULL,
    phone TEXT NOT NULL,
    otp_code TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_verified BOOLEAN NOT NULL DEFAULT false,
    attempts INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Notifications Log Table
CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_job_id UUID REFERENCES public.service_jobs(id) ON DELETE SET NULL,
    recipient_phone TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms')),
    message TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'simulated')),
    provider_response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for lightning fast lookups & unique constraints
CREATE INDEX IF NOT EXISTS idx_inventory_serial ON public.inventory(serial_number);
CREATE INDEX IF NOT EXISTS idx_inventory_imei ON public.inventory(imei);
CREATE INDEX IF NOT EXISTS idx_inventory_status ON public.inventory(status);
CREATE INDEX IF NOT EXISTS idx_sales_date ON public.sales(sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_serial ON public.sales(serial_number);
CREATE INDEX IF NOT EXISTS idx_service_jobs_number ON public.service_jobs(service_number);
CREATE INDEX IF NOT EXISTS idx_service_jobs_phone ON public.service_jobs(primary_phone);
CREATE INDEX IF NOT EXISTS idx_service_jobs_status ON public.service_jobs(status);
CREATE INDEX IF NOT EXISTS idx_customer_otps_lookup ON public.customer_otps(service_number, phone);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Helper function: Is caller admin?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin' AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function: Is caller active staff or admin?
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies
-- Profiles: Users can read their own profile; Admins can read & manage all profiles
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
    FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can insert profiles" ON public.profiles
    FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update profiles" ON public.profiles
    FOR UPDATE USING (public.is_admin());

-- Device Conditions: All active staff can view; Admins can add/modify
CREATE POLICY "Staff can view conditions" ON public.device_conditions
    FOR SELECT USING (public.is_staff());

CREATE POLICY "Admins can manage conditions" ON public.device_conditions
    FOR ALL USING (public.is_admin());

-- Inventory: Staff can select, insert, update. Deletion is admin only.
CREATE POLICY "Staff can view inventory" ON public.inventory
    FOR SELECT USING (public.is_staff());

CREATE POLICY "Staff can insert inventory" ON public.inventory
    FOR INSERT WITH CHECK (public.is_staff());

CREATE POLICY "Staff can update inventory" ON public.inventory
    FOR UPDATE USING (public.is_staff());

CREATE POLICY "Admins can delete inventory" ON public.inventory
    FOR DELETE USING (public.is_admin());

-- Purchases: Staff can view and insert
CREATE POLICY "Staff can view purchases" ON public.purchases
    FOR SELECT USING (public.is_staff());

CREATE POLICY "Staff can insert purchases" ON public.purchases
    FOR INSERT WITH CHECK (public.is_staff());

CREATE POLICY "Staff can update purchases" ON public.purchases
    FOR UPDATE USING (public.is_staff());

-- Sales: Staff can view and insert sales
CREATE POLICY "Staff can view sales" ON public.sales
    FOR SELECT USING (public.is_staff());

CREATE POLICY "Staff can insert sales" ON public.sales
    FOR INSERT WITH CHECK (public.is_staff());

-- Service Jobs: Staff can full manage
CREATE POLICY "Staff can view service jobs" ON public.service_jobs
    FOR SELECT USING (public.is_staff());

CREATE POLICY "Staff can insert service jobs" ON public.service_jobs
    FOR INSERT WITH CHECK (public.is_staff());

CREATE POLICY "Staff can update service jobs" ON public.service_jobs
    FOR UPDATE USING (public.is_staff());

-- Service Status History: Staff can view & insert
CREATE POLICY "Staff can view service history" ON public.service_status_history
    FOR SELECT USING (public.is_staff());

CREATE POLICY "Staff can insert service history" ON public.service_status_history
    FOR INSERT WITH CHECK (public.is_staff());

-- Notification Logs: Staff can view & insert
CREATE POLICY "Staff can view notification logs" ON public.notification_logs
    FOR SELECT USING (public.is_staff());

CREATE POLICY "Staff can insert notification logs" ON public.notification_logs
    FOR INSERT WITH CHECK (public.is_staff());

-- Automatically update updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_inventory_timestamp
    BEFORE UPDATE ON public.inventory
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_update_service_jobs_timestamp
    BEFORE UPDATE ON public.service_jobs
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Grant table & schema privileges (required for PostgREST / Supabase API access)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated, service_role;
