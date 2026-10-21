// Fotky zaměstnanců — jedna fotka na člověka, kterou si každý nahraje sám
// (Moje → Můj profil). Než ji vedení schválí, leží mimo veřejnou část
// úložiště a neukazuje se nikde. Schválená se pak bere všude: horní lišta
// místo Discord avataru, profil, veřejný web u vedoucího oddělení a ve Vedení.

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const IMAGE_MAX_BYTES = 3 * 1024 * 1024;
const PUBLIC_PREFIX = 'public/';

export function createStaffPhotos(h) {
  const nowIso = () => new Date().toISOString();
  const publicUrl = (key) => (key && key.startsWith(PUBLIC_PREFIX) ? `/media/${key.slice(PUBLIC_PREFIX.length)}` : '');

  // approved photos: discord_id → public URL (one query, used by the public site)
  async function approvedMap(env) {
    if (!env.DB) return new Map();
    const { results } = await env.DB.prepare('SELECT discord_id, photo_key FROM staff_photos WHERE photo_key IS NOT NULL').all().catch(() => ({ results: [] }));
    return new Map((results || []).map((row) => [String(row.discord_id), publicUrl(row.photo_key)]));
  }
  async function approvedUrl(env, discordId) {
    if (!env.DB) return '';
    const row = await env.DB.prepare('SELECT photo_key FROM staff_photos WHERE discord_id = ?1').bind(String(discordId)).first().catch(() => null);
    return publicUrl(row?.photo_key);
  }

  const view = (row) => ({
    photoUrl: publicUrl(row?.photo_key), approvedAt: row?.approved_at || null, approvedBy: row?.approved_by_name || '',
    pending: Boolean(row?.pending_key), pendingAt: row?.pending_at || null, rejectNote: row?.reject_note || '',
  });

  async function readUpload(request) {
    let form;
    try { form = await request.formData(); } catch { return { error: 'Neplatný požadavek.' }; }
    const file = form.get('file');
    if (!(file instanceof File)) return { error: 'Chybí fotka.' };
    if (!IMAGE_TYPES.has(file.type)) return { error: 'Povolené jsou jen fotky PNG, JPEG nebo WEBP.' };
    if (file.size > IMAGE_MAX_BYTES) return { error: 'Fotka je moc velká.' };
    return { file };
  }

  async function route(request, env, session, url) {
    const p = url.pathname; const m = request.method;
    if (!p.startsWith('/api/staff-photos') && !p.startsWith('/api/admin/staff-photos')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const me = String(session.sub);

    // ----- my own photo -----
    if (p === '/api/staff-photos/me' && m === 'GET') {
      const row = await env.DB.prepare('SELECT * FROM staff_photos WHERE discord_id = ?1').bind(me).first();
      return h.json({ ok: true, ...view(row), pendingUrl: row?.pending_key ? `/api/staff-photos/pending?id=${encodeURIComponent(me)}&v=${encodeURIComponent(row.pending_at || '')}` : '' });
    }
    if (p === '/api/staff-photos/me' && m === 'POST') {
      if (!env.DEPT_FILES) return h.json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
      if (!(await env.DB.prepare('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(me).first())) return h.json({ ok: false, error: 'Fotku si nahrávají zaměstnanci ze seznamu zaměstnanců.' }, 403);
      const upload = await readUpload(request);
      if (upload.error) return h.json({ ok: false, error: upload.error }, 400);
      const key = `staff-pending/${me}/${crypto.randomUUID()}`;
      await env.DEPT_FILES.put(key, await upload.file.arrayBuffer(), { httpMetadata: { contentType: upload.file.type } });
      const old = await env.DB.prepare('SELECT pending_key FROM staff_photos WHERE discord_id = ?1').bind(me).first();
      const at = nowIso();
      await env.DB.prepare(`INSERT INTO staff_photos (discord_id, pending_key, pending_at, reject_note, updated_at) VALUES (?1, ?2, ?3, NULL, ?3)
        ON CONFLICT(discord_id) DO UPDATE SET pending_key = ?2, pending_at = ?3, reject_note = NULL, updated_at = ?3`).bind(me, key, at).run();
      if (old?.pending_key) await env.DEPT_FILES.delete(old.pending_key).catch(() => {});
      await h.logActivity(env, session, 'staff_photo.upload', session.displayName || me, null);
      for (const discordId of await h.adminDiscordIds(env)) await h.notify(env, discordId, 'staff_photo', `🖼 ${session.displayName || 'Zaměstnanec'} nahrál/a novou fotku — čeká na schválení.`, 'admin/staffphotos');
      return h.json({ ok: true });
    }
    if (p === '/api/staff-photos/me' && m === 'DELETE') {
      const row = await env.DB.prepare('SELECT * FROM staff_photos WHERE discord_id = ?1').bind(me).first();
      if (row?.pending_key) {
        await env.DB.prepare('UPDATE staff_photos SET pending_key = NULL, pending_at = NULL, updated_at = ?2 WHERE discord_id = ?1').bind(me, nowIso()).run();
        if (env.DEPT_FILES) await env.DEPT_FILES.delete(row.pending_key).catch(() => {});
      }
      return h.json({ ok: true });
    }
    // a photo waiting for approval: only its owner and leadership see it
    if (p === '/api/staff-photos/pending' && m === 'GET') {
      const id = String(url.searchParams.get('id') || '');
      if (id !== me && !h.isAdmin(session)) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
      const row = await env.DB.prepare('SELECT pending_key FROM staff_photos WHERE discord_id = ?1').bind(id).first();
      const object = row?.pending_key && env.DEPT_FILES ? await env.DEPT_FILES.get(row.pending_key) : null;
      if (!object) return new Response('Not found', { status: 404 });
      return new Response(object.body, { headers: { 'Content-Type': object.httpMetadata?.contentType || 'image/webp', 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
    }

    // ----- leadership -----
    if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Fotky zaměstnanců schvaluje vedení.' }, 403);
    if (p === '/api/admin/staff-photos' && m === 'GET') {
      const { results } = await env.DB.prepare(`SELECT s.*, m.tag, m.number, m.full_name FROM staff_photos s LEFT JOIN roster_members m ON m.discord_id = s.discord_id
        WHERE s.photo_key IS NOT NULL OR s.pending_key IS NOT NULL ORDER BY s.pending_key IS NULL, s.pending_at DESC, m.tag, m.number`).all();
      return h.json({ ok: true, people: (results || []).map((row) => ({
        discordId: String(row.discord_id), name: row.full_name ? `${row.tag}-${row.number} ${row.full_name}` : String(row.discord_id), ...view(row),
        pendingUrl: row.pending_key ? `/api/staff-photos/pending?id=${encodeURIComponent(row.discord_id)}&v=${encodeURIComponent(row.pending_at || '')}` : '',
      })) });
    }
    if (p === '/api/admin/staff-photos/review' && m === 'POST') {
      const input = await request.json().catch(() => ({}));
      const id = String(input.discordId || '');
      const row = await env.DB.prepare('SELECT s.*, m.full_name FROM staff_photos s LEFT JOIN roster_members m ON m.discord_id = s.discord_id WHERE s.discord_id = ?1').bind(id).first();
      if (!row?.pending_key) return h.json({ ok: false, error: 'Fotka ke schválení nenalezena.' }, 404);
      const at = nowIso();
      if (input.decision === 'reject') {
        const note = String(input.note || '').slice(0, 300).trim();
        await env.DB.prepare('UPDATE staff_photos SET pending_key = NULL, pending_at = NULL, reject_note = ?2, updated_at = ?3 WHERE discord_id = ?1').bind(id, note || 'Fotka nebyla schválena.', at).run();
        if (env.DEPT_FILES) await env.DEPT_FILES.delete(row.pending_key).catch(() => {});
        await h.notify(env, id, 'staff_photo', `🖼 Vedení neschválilo tvou fotku${note ? `: ${note}` : '.'} Můžeš nahrát jinou v Moje.`, 'me');
      } else {
        // move it to the public part of the storage, then drop the old approved one
        const object = env.DEPT_FILES ? await env.DEPT_FILES.get(row.pending_key) : null;
        if (!object) return h.json({ ok: false, error: 'Soubor fotky se nepodařilo najít.' }, 404);
        const key = `${PUBLIC_PREFIX}staff/${crypto.randomUUID()}`;
        await env.DEPT_FILES.put(key, await new Response(object.body).arrayBuffer(), { httpMetadata: { contentType: object.httpMetadata?.contentType || 'image/webp' } });
        await env.DB.prepare('UPDATE staff_photos SET photo_key = ?2, approved_at = ?3, approved_by_name = ?4, pending_key = NULL, pending_at = NULL, reject_note = NULL, updated_at = ?3 WHERE discord_id = ?1')
          .bind(id, key, at, session.displayName || null).run();
        await env.DEPT_FILES.delete(row.pending_key).catch(() => {});
        if (row.photo_key) await env.DEPT_FILES.delete(row.photo_key).catch(() => {});
        await h.notify(env, id, 'staff_photo', '🖼 Vedení schválilo tvou fotku — teď se ukazuje na webu i v intranetu.', 'me');
      }
      await h.logActivity(env, session, input.decision === 'reject' ? 'staff_photo.reject' : 'staff_photo.approve', row.full_name || id, { discordId: id });
      return h.json({ ok: true });
    }
    if (p === '/api/admin/staff-photos' && m === 'DELETE') {
      const input = await request.json().catch(() => ({}));
      const id = String(input.discordId || '');
      const row = await env.DB.prepare('SELECT * FROM staff_photos WHERE discord_id = ?1').bind(id).first();
      if (!row?.photo_key) return h.json({ ok: false, error: 'Fotka nenalezena.' }, 404);
      await env.DB.prepare('UPDATE staff_photos SET photo_key = NULL, approved_at = NULL, approved_by_name = NULL, updated_at = ?2 WHERE discord_id = ?1').bind(id, nowIso()).run();
      if (env.DEPT_FILES) await env.DEPT_FILES.delete(row.photo_key).catch(() => {});
      await h.logActivity(env, session, 'staff_photo.remove', id, { discordId: id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  return { route, approvedMap, approvedUrl };
}
