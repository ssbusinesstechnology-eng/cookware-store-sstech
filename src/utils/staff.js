import { supabase } from './supabaseClient';

// Asks the database whether the signed-in user is staff (listed in the
// employees table with a confirmed email). The rule lives in the database
// (is_staff), so it cannot be bypassed from the browser.
export async function checkIsStaff() {
  const { data, error } = await supabase.rpc('is_staff');
  if (error) {
    console.error('Staff check failed:', error);
    return false;
  }
  return data === true;
}
