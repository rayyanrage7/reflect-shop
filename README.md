# REFLECT – Mobile Shop Inventory & Business Management System

REFLECT is a production-oriented mobile shop management system designed for phone inventory tracking, point-of-sale billing, repair service workflows, and public customer tracking.

Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase (PostgreSQL & Auth)**.

---

## Features

- **Staff Authentication & RBAC**: Admin and Staff role-based access control. Dynamic staff user creation, activation/deactivation, and password resets via Supabase Auth Admin.
- **Minimal, Clean UI/UX**: Professional muted blue palette, light background, clear tabular layouts, and distraction-free operational screens.
- **Stock Purchase & Inwarding**: Auto-generates serial numbers, enforces 15-digit IMEI uniqueness, dynamic condition tagging, extra charges tracking (Display, Battery, Back panel, etc.).
- **Inventory Management**: Real-time stock status (`Available`, `Sold`), multi-parameter searching (Serial, IMEI, Model, Seller), price filters, condition filtering, detail inspection, and safe editing.
- **Sales & POS Billing**: Instant inventory lookup by serial, availability verification, payment mode capture (Cash, Card, UPI, Bank Transfer), true profit calculations, and printable tax receipts/invoices.
- **Service & Repair Management**: Auto-generated job numbers (`SRV-YYMM-XXXX`), repair issue logging, internal technician notes (restricted from customer view), advance & balance calculations, and 8 lifecycle stages (`Created`, `Pending`, `In Repair`, `Hold`, `Completed`, `Delivered`, `Reopened`, `Cancelled`).
- **Customer Repair Tracking Portal (`/track-repair`)**: Publicly accessible progress portal without customer login. Secured by 6-digit OTP verification to the registered phone number. Displays customer-safe progress timeline.
- **Automated Customer Notifications**: WhatsApp & SMS notification triggers on status updates with direct tracking links and non-blocking fallback simulation.
- **Reports & Business Analytics**: Date-range filtered sales reports, actual net profit computation (Sale Price − Purchase Cost − Extra Costs), active inventory valuation, repair revenue, and CSV export.

---

## Project Structure

```
reflect/
├── app/
│   ├── (dashboard)/
│   │   ├── layout.tsx         # Dashboard layout with Sidebar & Header
│   │   ├── dashboard/         # Real-time metrics dashboard
│   │   ├── purchase/          # Purchase & stock inward with auto serial
│   │   ├── inventory/         # Searchable inventory table & modal controls
│   │   ├── sales/             # POS billing & printable invoice generator
│   │   ├── service/           # Repair management & lifecycle state transitions
│   │   ├── reports/           # Financial analytics, true profit & CSV export
│   │   └── staff/             # Admin staff provisioning & RBAC management
│   ├── track-repair/          # Public customer OTP tracking portal
│   ├── login/                 # Staff secure sign-in
│   └── auth/signout/          # Server-side session termination
├── components/                # Reusable UI components (Sidebar, Header)
├── lib/
│   ├── supabase/              # Client, server, admin, & middleware helpers
│   ├── auth.ts                # Server-side auth & RBAC guards
│   ├── notifications.ts       # WhatsApp & SMS notification dispatcher
│   └── utils.ts               # Currency formatting, serial generators, IMEI validator
├── types/                     # Shared TypeScript database & UI models
├── supabase/
│   └── schema.sql             # PostgreSQL schema, indexes, and RLS policies
└── public/
```

---

## Setup Instructions

### 1. Prerequisites
- Node.js 18+ installed
- A Supabase project (free tier available at [supabase.com](https://supabase.com))

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and add your Supabase credentials:

```bash
cp .env.example .env.local
```

Fill in:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
```

### 3. Initialize Supabase Database
1. Go to your Supabase Project Dashboard -> **SQL Editor**.
2. Open `supabase/schema.sql` from this repository.
3. Run the script. This will create:
   - `profiles` table with RBAC checks
   - `device_conditions`
   - `inventory`
   - `purchases`
   - `sales`
   - `service_jobs` & `service_status_history`
   - `customer_otps`
   - `notification_logs`
   - Row Level Security (RLS) policies and indexing

### 4. Create Initial Admin User
In your Supabase Auth dashboard:
1. Create a user (e.g. `admin@reflect.com`).
2. In the SQL Editor, insert the corresponding admin profile:
```sql
INSERT INTO public.profiles (id, email, full_name, role, is_active)
VALUES ('<USER_UUID_FROM_AUTH>', 'admin@reflect.com', 'Admin User', 'admin', true);
```

### 5. Run the Application
```bash
npm run build
npm run start
```
Or for local development:
```bash
npm run dev
```

Visit `http://localhost:3000` to log in, or `http://localhost:3000/track-repair` for the customer portal.

---

## Deployment to Vercel

1. Push this repository to GitHub or GitLab.
2. In [Vercel](https://vercel.com), click **Import Project**.
3. Add the environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL`
4. Deploy.
