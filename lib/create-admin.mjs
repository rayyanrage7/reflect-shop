import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

// Read .env.local if present
if (fs.existsSync('.env.local')) {
  const content = fs.readFileSync('.env.local', 'utf8');
  content.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        process.env[key] = val;
      }
    }
  });
}

async function createAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const email = process.argv[2] || 'admin@reflect.com';
  const password = process.argv[3] || 'Admin@123456';
  const fullName = process.argv[4] || 'Admin Manager';

  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('placeholder')) {
    console.log('----------------------------------------------------');
    console.log('⚠️  SUPABASE CREDENTIALS NOT CONFIGURED YET');
    console.log('----------------------------------------------------');
    console.log('Please add your real Supabase credentials to .env.local first:');
    console.log('  NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co');
    console.log('  NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key');
    console.log('  SUPABASE_SERVICE_ROLE_KEY=your-service-role-key');
    console.log('----------------------------------------------------');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log(`Creating Admin user: ${email}...`);

  const { data: existingUsers } = await supabase.auth.admin.listUsers();
  const existing = existingUsers?.users?.find((u) => u.email === email);

  let userId;

  if (existing) {
    console.log(`User ${email} already exists in auth. Updating password...`);
    const { data: updated, error: updateErr } = await supabase.auth.admin.updateUserById(existing.id, {
      password: password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role: 'admin' },
    });
    if (updateErr) {
      console.error('Failed to update user:', updateErr.message);
      process.exit(1);
    }
    userId = existing.id;
  } else {
    const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role: 'admin' },
    });

    if (createErr || !newUser.user) {
      console.error('Failed to create user:', createErr?.message);
      process.exit(1);
    }
    userId = newUser.user.id;
  }

  const { error: profileErr } = await supabase.from('profiles').upsert({
    id: userId,
    email: email,
    full_name: fullName,
    role: 'admin',
    is_active: true,
  });

  if (profileErr) {
    console.error('Failed to set admin role in profiles table:', profileErr.message);
    process.exit(1);
  }

  console.log('----------------------------------------------------');
  console.log('✅ ADMIN USER CREATED / UPDATED SUCCESSFULLY!');
  console.log(`   Email:    ${email}`);
  console.log(`   Password: ${password}`);
  console.log(`   Role:     admin`);
  console.log('----------------------------------------------------');
}

createAdmin().catch(console.error);
