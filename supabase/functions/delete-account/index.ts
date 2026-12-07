// Deletes the calling user's account. Runs server-side with the service role,
// which is provided by the Supabase Edge runtime and never shipped to the app.
import { createClient } from 'npm:@supabase/supabase-js@2';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const BUCKET = 'receipts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!jwt) return json({ error: 'unauthorized' }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.getUser(jwt);
  if (error || !data.user) return json({ error: 'unauthorized' }, 401);
  const userId = data.user.id;

  try {
    // Storage objects are not removed by FK cascades: delete {userId}/{receiptId}/* first.
    // shortcut: lists up to 1000 folders/files per level, paginate once users can exceed that.
    const { data: folders, error: listErr } = await admin.storage.from(BUCKET).list(userId, { limit: 1000 });
    if (listErr) throw listErr;
    for (const folder of folders ?? []) {
      const prefix = `${userId}/${folder.name}`;
      const { data: files, error: filesErr } = await admin.storage.from(BUCKET).list(prefix, { limit: 1000 });
      if (filesErr) throw filesErr;
      const paths = (files ?? []).map((f) => `${prefix}/${f.name}`);
      if (paths.length) {
        const { error: rmErr } = await admin.storage.from(BUCKET).remove(paths);
        if (rmErr) throw rmErr;
      }
    }
    // Cascades to profiles, settings, receipts, items, files metadata.
    const { error: delErr } = await admin.auth.admin.deleteUser(userId);
    if (delErr) throw delErr;
    return json({ ok: true }, 200);
  } catch {
    // No user data in logs.
    console.error('delete-account failed');
    return json({ error: 'delete_failed' }, 500);
  }
});

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}
