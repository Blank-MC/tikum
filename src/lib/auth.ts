import type { Session, User } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

export async function ensureAnonymousSession(): Promise<{
  session: Session;
  user: User;
}> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  if (data.session?.user) {
    return { session: data.session, user: data.session.user };
  }

  const { data: signInData, error: signInError } =
    await supabase.auth.signInAnonymously();

  if (signInError) {
    throw signInError;
  }

  if (!signInData.session?.user) {
    throw new Error('anonymous_auth_failed');
  }

  return {
    session: signInData.session,
    user: signInData.session.user,
  };
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}
