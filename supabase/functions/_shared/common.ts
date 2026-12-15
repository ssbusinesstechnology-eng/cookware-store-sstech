import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.86.0';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// Service-role client: bypasses row-level security. Server-side only.
export function serviceClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
}

// Works out who is calling from the signed-in customer's access token.
export async function getCaller(req: Request, db: ReturnType<typeof serviceClient>) {
  const header = req.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

// Sandbox by default; set MPESA_BASE_URL=https://api.safaricom.co.ke for live.
export const mpesaBaseUrl = () =>
  (Deno.env.get('MPESA_BASE_URL') ?? 'https://sandbox.safaricom.co.ke').replace(/\/+$/, '');
