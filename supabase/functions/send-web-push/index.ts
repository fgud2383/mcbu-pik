// Supabase Edge Function: send-web-push
// Gerçek Mobil Web Push Bildirimleri (VAPID) — Site kapalıyken telefona bildirim gönderir.
// Yalnızca oturum açmış (geçerli JWT'li) kulüp üyeleri tarafından çağrılabilir;
// toplu bildirim (user_ids boş) yalnızca yetkili/yönetim tarafından gönderilebilir.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY');
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:mcbuprojeveinovasyon@gmail.com';

    if (!vapidPublic || !vapidPrivate) {
      return new Response(
        JSON.stringify({ error: 'VAPID_PUBLIC_KEY ve VAPID_PRIVATE_KEY secrets ayarlanmamış.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(JSON.stringify({ error: 'Yetkisiz istek' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: userData, error: userErr } = await adminClient.auth.getUser(jwt);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Geçersiz oturum' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const callerId = userData.user.id;
    const { user_ids, target, title, body, url } = await req.json();

    const isLeadershipTarget = target === 'leadership';
    const isBroadcast = !isLeadershipTarget && (!Array.isArray(user_ids) || user_ids.length === 0);

    // Toplu bildirim (herkese) yalnızca kulüp yetkilisi/yönetimi gönderebilir
    if (isBroadcast) {
      const { data: isStaff } = await adminClient.rpc('is_club_staff', { p_uid: callerId });
      if (!isStaff) {
        return new Response(JSON.stringify({ error: 'Toplu bildirim yetkiniz yok' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    let query = adminClient.from('push_subscriptions').select('*');
    if (isLeadershipTarget) {
      const { data: fullRoles } = await adminClient
        .from('roles')
        .select('id')
        .eq('full_access', true);
      const leaderRoleIds = Array.from(
        new Set([
          'role-admin',
          'role-baskan',
          'role-baskan-yardimcisi',
          ...(fullRoles || []).map((r: any) => r.id),
        ])
      );
      const { data: leaders } = await adminClient
        .from('profiles')
        .select('id')
        .overlaps('role_ids', leaderRoleIds);
      const leaderIds = (leaders || [])
        .map((p: any) => p.id)
        .filter((id: string) => id && id !== callerId);
      if (!leaderIds.length) {
        return new Response(JSON.stringify({ ok: true, sent: 0, cleaned: 0 }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      query = query.in('user_id', leaderIds);
    } else if (!isBroadcast) {
      const targetIds = user_ids.filter((id: string) => id && id !== callerId);
      if (!targetIds.length) {
        return new Response(JSON.stringify({ ok: true, sent: 0, cleaned: 0 }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      query = query.in('user_id', targetIds);
    } else {
      query = query.neq('user_id', callerId);
    }

    const { data: subs, error } = await query;
    if (error) throw error;

    const payload = JSON.stringify({
      title: String(title || 'MCBÜ PİK Bildirimi').slice(0, 100),
      body: String(body || '').slice(0, 240),
      url: String(url || './index.html?portal=1').slice(0, 200),
    });

    let sent = 0;
    const staleIds: string[] = [];

    await Promise.all(
      (subs || []).map(async (s) => {
        try {
          const authSecret = s.auth_key || s.auth || '';
          if (!s.p256dh || !authSecret) return;
          await webpush.sendNotification(
            {
              endpoint: s.endpoint,
              keys: { p256dh: s.p256dh, auth: authSecret },
            },
            payload
          );
          sent++;
        } catch (err: any) {
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            staleIds.push(s.id);
          }
        }
      })
    );

    if (staleIds.length) {
      await adminClient.from('push_subscriptions').delete().in('id', staleIds);
    }

    return new Response(
      JSON.stringify({ ok: true, sent, cleaned: staleIds.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Push gönderim hatası' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
