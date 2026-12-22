/* ==========================================================================
   MCBÜ PİK — Supabase İstemci Bağlantısı (Yalnızca Public URL & Publishable Key)
   ========================================================================== */

(function (global) {
  const SUPABASE_URL = 'https://nguesxkhvtvdthjplnua.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_lkJTREHb-9PnMkRbIGm1kQ_KlR_6uMO';
  const SITE_REDIRECT_URL = 'https://fgud2383.github.io/mcbu-pik/';

  const client = global.supabase
    ? global.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    : null;

  global.PikSupabase = {
    url: SUPABASE_URL,
    redirectUrl: SITE_REDIRECT_URL,
    client
  };
})(window);
