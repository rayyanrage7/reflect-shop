import { redirect } from 'next/navigation';
import { signOutAction } from '@/app/login/actions';

export async function POST() {
  await signOutAction();
  redirect('/login');
}
