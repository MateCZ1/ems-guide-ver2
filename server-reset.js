// Nový herní server (Nastavení → Provoz): smaže všechny záznamy ze hry a začne se
// „s novým“ webem. Jen pro majitele webu – Discord ID v tajné proměnné
// OWNER_DISCORD_ID (Cloudflare), nikdo jiný ani jiný super admin.
//   1. přehled: co se smaže, co zůstane (počty),
//   2. potvrzení: fráze „NOVÝ SERVER“ + 6místný kód, který bot pošle majiteli do DM,
//   3. běh po krocích (Cloudflare zdarma = málo dotazů na jeden požadavek):
//      záloha všech tabulek do R2 (reset-backups/<id>/) → odebrání přístupu všem
//      zaměstnancům kromě majitele (jako „Ukončit u EMS“) → smazání souborů v úložišti
//      → smazání záznamů; nakonec se všichni odhlásí.
// Zůstává: materiály, otázky, kurzy (obsah), ceník, předlohy, nastavení, oddělení a jejich
// stránky, oblečení, přihlašovací účty a historie aktivit.

export const RESET_PHRASE = 'NOVÝ SERVER';
const CODE_TTL_MS = 10 * 60 * 1000;
const CODE_MAX_TRIES = 5;
const BACKUP_PER_STEP = 6;
const PEOPLE_PER_STEP = 3;
const WIPE_PER_STEP = 12;

// záznamy ze hry – smaže se všechno
export const WIPE_TABLES = [
  'activity_checks', 'activity_check_acks', 'activity_check_resolutions', 'agency_treatments', 'als_exam_attempts', 'als_progress',
  'announcements', 'announcement_reads', 'announcement_acks', 'announcement_votes', 'bonuses', 'bot_drafts',
  'calendar_events', 'calendar_signups', 'calendar_excuses', 'calendar_attendance', 'call_reports', 'call_records', 'cash_balances',
  'certificates', 'commendation_requests', 'continuation_letters', 'contracts', 'contract_payments', 'coroner_cases', 'coroner_case_history', 'coroner_case_photos',
  'department_accreditation_requests', 'department_deputies', 'department_form_entries', 'department_member_items',
  'department_permission_grants', 'department_postings', 'department_task_progress', 'dept_records', 'discipline_records',
  'duty_shifts', 'duty_bonus_runs', 'emergency_alerts', 'event_agenda_items', 'expenses', 'gov_settlements', 'gov_settlement_versions',
  'gov_settlement_mails', 'leadership_threads', 'leadership_messages', 'leave_notices', 'medical_records', 'msu_requests', 'msu_attempts',
  'msu_certs', 'notifications', 'payouts', 'person_titles', 'promotion_requests', 'promotion_votes', 'public_applications',
  'public_complaints', 'public_form_responses', 'public_messages', 'public_news', 'public_leaders', 'psych_tests', 'license_exams', 'bookings', 'reports', 'rules_acks',
  'rules_revisions', 'sales', 'sales_blocks', 'staff_expenses', 'staff_photos', 'suspensions', 'tests', 'test_questions', 'vehicles', 'vehicle_assignments',
  'vehicle_defects',
];
// smaže se jen část: zaměstnanci kromě majitele, předpisy nemocnice (předpisy oddělení zůstávají)
export const PARTIAL_TABLES = {
  roster_members: 'discord_id != ?1',
  roster_member_departments: 'discord_id != ?1',
  internal_rules: 'department_id IS NULL',
};
// obsah a nastavení – zůstává
export const KEEP_TABLES = [
  'activity_log', 'ai_usage', 'booking_settings', 'bot_config', 'bot_settings', 'certificate_courses', 'changelog_entries', 'content_history', 'content_overrides',
  'contract_templates', 'd1_migrations', 'department_forms', 'department_permissions', 'department_ranks', 'department_section_attachments',
  'department_section_history', 'department_sections', 'department_tasks', 'dept_record_types', 'expense_payees', 'news_editors',
  'practice_choices', 'price_items', 'price_sections', 'public_departments', 'public_forms', 'public_positions', 'public_settings',
  'question_bank_items', 'question_sections', 'read_events', 'roster_departments', 'roster_positions', 'scenarios', 'uniform_images',
  'uniform_ranks', 'uniforms', 'user_highlights', 'users', 'vehicle_kind_images',
];
// soubory v úložišti, které patří k mazaným záznamům
const FILE_COLUMNS = {
  coroner_case_photos: ['r2_key'], department_member_items: ['r2_key'], public_leaders: ['photo_key'], public_news: ['cover_key'],
  staff_photos: ['photo_key', 'pending_key'], vehicles: ['image_key'],
};
// pro přehled na stránce
const GROUPS = [
  ['Služba a peníze', ['duty_shifts', 'duty_bonus_runs', 'bonuses', 'payouts', 'expenses', 'cash_balances', 'staff_expenses', 'agency_treatments', 'gov_settlements', 'sales', 'sales_blocks']],
  ['Zápisy a dokumenty', ['call_reports', 'call_records', 'medical_records', 'coroner_cases', 'dept_records', 'contracts', 'certificates']],
  ['Lidé', ['roster_members', 'staff_photos', 'person_titles', 'discipline_records', 'commendation_requests', 'promotion_requests', 'leave_notices', 'suspensions', 'continuation_letters', 'activity_checks', 'leadership_threads', 'msu_requests', 'msu_attempts', 'msu_certs', 'department_accreditation_requests', 'department_task_progress', 'als_progress', 'als_exam_attempts', 'tests']],
  ['Kalendář a oznámení', ['calendar_events', 'announcements', 'notifications', 'emergency_alerts']],
  ['Vozidla a předpisy', ['vehicles', 'vehicle_defects', 'internal_rules']],
  ['Veřejný web', ['public_applications', 'public_messages', 'public_complaints', 'public_form_responses', 'public_news', 'public_leaders']],
];

export function createServerReset(h) {
  const nowIso = () => new Date().toISOString();
  const quote = (name) => `"${String(name).replace(/"/g, '""')}"`;
  const ownerId = (env) => String(env.OWNER_DISCORD_ID || '').trim();
  const isOwner = (env, session) => Boolean(ownerId(env)) && h.isSuperAdmin(session) && String(session?.sub) === ownerId(env);

  async function getConfig(env, key) {
    const row = await env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(key).first();
    if (!row) return null;
    try { return JSON.parse(row.value); } catch { return null; }
  }
  const setConfig = (env, key, value) => env.DB.prepare('INSERT INTO bot_config (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3')
    .bind(key, JSON.stringify(value), nowIso()).run();
  const dropConfig = (env, key) => env.DB.prepare('DELETE FROM bot_config WHERE key = ?1').bind(key).run();

  async function existingTables(env) {
    const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name").all();
    return (results || []).map((row) => row.name);
  }

  async function summary(env) {
    const tables = new Set(await existingTables(env));
    const counted = [...new Set(GROUPS.flatMap(([, list]) => list))].filter((name) => tables.has(name));
    const owner = ownerId(env);
    const parts = counted.map((name) => (PARTIAL_TABLES[name]
      ? `(SELECT COUNT(*) FROM ${quote(name)} WHERE ${PARTIAL_TABLES[name].replace('?1', `'${owner.replace(/'/g, "''")}'`)}) AS ${quote(name)}`
      : `(SELECT COUNT(*) FROM ${quote(name)}) AS ${quote(name)}`));
    const counts = {};
    for (let i = 0; i < parts.length; i += 30) Object.assign(counts, await env.DB.prepare(`SELECT ${parts.slice(i, i + 30).join(', ')}`).first());
    const wipeAll = [...WIPE_TABLES, ...Object.keys(PARTIAL_TABLES)].filter((name) => tables.has(name));
    return {
      groups: GROUPS.map(([label, list]) => ({ label, items: list.filter((name) => name in counts).map((name) => ({ table: name, count: counts[name] })) })),
      people: counts.roster_members || 0,
      tablesToWipe: wipeAll.length,
      unclassified: [...tables].filter((name) => !WIPE_TABLES.includes(name) && !(name in PARTIAL_TABLES) && !KEEP_TABLES.includes(name)),
    };
  }

  async function hashCode(code, salt) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${code}`));
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  // ---------- the job, one small chunk per request ----------
  async function step(env, session) {
    const job = await getConfig(env, 'server_reset_job');
    if (!job || job.phase === 'done') return { error: 'Žádný reset neběží.' };
    if (job.phase === 'backup') {
      const chunk = job.backup.slice(job.i, job.i + BACKUP_PER_STEP);
      for (const name of chunk) {
        const { results } = await env.DB.prepare(`SELECT * FROM ${quote(name)}`).all();
        await env.DEPT_FILES.put(`${job.backupPrefix}${name}.json`, JSON.stringify(results || []), { httpMetadata: { contentType: 'application/json' } });
      }
      job.i += chunk.length;
      if (job.i >= job.backup.length) {
        await env.DEPT_FILES.put(`${job.backupPrefix}manifest.json`, JSON.stringify({ id: job.id, label: job.label, at: nowIso(), tables: job.backup }), { httpMetadata: { contentType: 'application/json' } });
        job.phase = 'discord';
      }
    } else if (job.phase === 'discord') {
      const chunk = job.people.slice(job.pi, job.pi + PEOPLE_PER_STEP);
      for (const person of chunk) {
        try {
          const result = await h.offboardDiscord(env, person.id, { tag: person.tag, number: person.number });
          const ok = result.access?.ok !== false && result.notify?.ok !== false;
          if (ok) job.discordOk += 1; else job.discordFailed.push(`${person.name}: ${result.access?.error || result.notify?.error || 'chyba'}`);
        } catch (error) {
          job.discordFailed.push(`${person.name}: ${error?.message || 'chyba'}`);
        }
      }
      job.pi += chunk.length;
      if (job.pi >= job.people.length) job.phase = 'files';
    } else if (job.phase === 'files') {
      const tables = new Set(await existingTables(env));
      const keys = [];
      for (const [table, columns] of Object.entries(FILE_COLUMNS)) {
        if (!tables.has(table)) continue;
        const { results } = await env.DB.prepare(`SELECT ${columns.map(quote).join(', ')} FROM ${quote(table)}`).all();
        for (const row of results || []) for (const column of columns) if (row[column]) keys.push(row[column]);
      }
      for (let i = 0; i < keys.length; i += 1000) await env.DEPT_FILES.delete(keys.slice(i, i + 1000));
      job.files = keys.length;
      job.phase = 'wipe';
    } else if (job.phase === 'wipe') {
      const chunk = job.wipe.slice(job.wi, job.wi + WIPE_PER_STEP);
      await env.DB.batch(chunk.map((name) => (PARTIAL_TABLES[name]
        ? env.DB.prepare(`DELETE FROM ${quote(name)} WHERE ${PARTIAL_TABLES[name]}`).bind(...(PARTIAL_TABLES[name].includes('?1') ? [job.owner] : []))
        : env.DB.prepare(`DELETE FROM ${quote(name)}`))));
      job.wi += chunk.length;
      if (job.wi >= job.wipe.length) {
        // účty zůstávají, ale tituly ze sérií a testů patří ke starému serveru
        await env.DB.prepare('UPDATE users SET daily_bonus_streak = 0, daily_bonus_best_streak = 0, daily_bonus_last_date = NULL, is_test_champion = 0').run();
        job.phase = 'done';
        job.finishedAt = nowIso();
        await h.logActivity(env, session, 'server.reset', `Nový herní server${job.label ? `: ${job.label}` : ''} — smazáno ${job.wipe.length} tabulek, přístup odebrán ${job.discordOk} lidem, záloha ${job.backupPrefix}`, { id: job.id });
        const lines = [`🧹 **Web je připravený pro nový herní server**${job.label ? ` (${job.label})` : ''}.`,
          `• Smazáno: ${job.wipe.length} druhů záznamů, ${job.files} souborů v úložišti.`,
          `• Přístup odebrán: ${job.discordOk} ${job.discordOk === 1 ? 'člověk' : 'lidem'}${job.discordFailed.length ? `, nepodařilo se u ${job.discordFailed.length}: ${job.discordFailed.join('; ').slice(0, 900)}` : ''}.`,
          `• Záloha před smazáním: \`${job.backupPrefix}\` (Nastavení → Provoz → Nový herní server).`];
        await h.sendDiscordDm(env, job.owner, lines.join('\n')).catch(() => null);
      }
    }
    await setConfig(env, 'server_reset_job', job);
    return { job: jobView(job) };
  }

  const PHASES = { backup: 'Záloha', discord: 'Odebírání přístupu', files: 'Mazání souborů', wipe: 'Mazání záznamů', done: 'Hotovo' };
  const jobView = (job) => job && ({
    id: job.id, label: job.label, startedAt: job.startedAt, finishedAt: job.finishedAt || null, phase: job.phase, phaseLabel: PHASES[job.phase] || job.phase,
    progress: { backup: [job.i, job.backup.length], discord: [job.pi, job.people.length], wipe: [job.wi, job.wipe.length] },
    discordOk: job.discordOk, discordFailed: job.discordFailed, files: job.files ?? null, backupPrefix: job.backupPrefix,
  });

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/owner/reset')) return null;
    // to anyone else the feature doesn't exist
    if (!isOwner(env, session)) return h.json({ ok: false, error: 'Nenalezeno.' }, 404);
    if (!env.DB || !env.DEPT_FILES) return h.json({ ok: false, error: 'Databáze nebo úložiště souborů není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'POST' ? await request.json().catch(() => ({})) : {};

    if (path === '/api/owner/reset' && method === 'GET') {
      const [info, job] = await Promise.all([summary(env), getConfig(env, 'server_reset_job')]);
      return h.json({ ok: true, phrase: RESET_PHRASE, ...info, job: jobView(job) });
    }
    if (path === '/api/owner/reset/code' && method === 'POST') {
      const running = await getConfig(env, 'server_reset_job');
      if (running && running.phase !== 'done') return h.json({ ok: false, error: 'Reset už běží – dokonči ho.' }, 400);
      const previous = await getConfig(env, 'server_reset_code');
      if (previous && Date.now() - previous.sentAt < 60 * 1000) return h.json({ ok: false, error: 'Kód už jsi dostal/a – další jde poslat za minutu.' }, 429);
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      const salt = crypto.randomUUID();
      const sent = await h.sendDiscordDm(env, ownerId(env), `🔐 **Kód pro nový herní server: ${code}**\nPlatí 10 minut. Pokud jsi o něj nežádal/a, nic nedělej – bez kódu se web nesmaže.`);
      if (sent?.ok === false) return h.json({ ok: false, error: `Kód se nepodařilo poslat do Discord DM (${sent.error || 'chyba'}).` }, 502);
      await setConfig(env, 'server_reset_code', { hash: await hashCode(code, salt), salt, sentAt: Date.now(), tries: 0 });
      await h.logActivity(env, session, 'server.reset_code', 'Kód pro nový herní server poslán do DM', null);
      return h.json({ ok: true });
    }
    if (path === '/api/owner/reset/start' && method === 'POST') {
      const running = await getConfig(env, 'server_reset_job');
      if (running && running.phase !== 'done') return h.json({ ok: false, error: 'Reset už běží.' }, 400);
      if (String(input.phrase || '').trim().toUpperCase() !== RESET_PHRASE) return h.json({ ok: false, error: `Napiš přesně „${RESET_PHRASE}“.` }, 400);
      const stored = await getConfig(env, 'server_reset_code');
      if (!stored || Date.now() - stored.sentAt > CODE_TTL_MS) return h.json({ ok: false, error: 'Kód vypršel nebo nebyl poslán – nech si poslat nový.' }, 400);
      if (stored.tries >= CODE_MAX_TRIES) return h.json({ ok: false, error: 'Příliš mnoho chybných pokusů – nech si poslat nový kód.' }, 400);
      if (await hashCode(String(input.code || '').trim(), stored.salt) !== stored.hash) {
        await setConfig(env, 'server_reset_code', { ...stored, tries: stored.tries + 1 });
        return h.json({ ok: false, error: 'Kód nesedí.' }, 400);
      }
      await dropConfig(env, 'server_reset_code');
      const tables = await existingTables(env);
      const info = await summary(env);
      if (info.unclassified.length) return h.json({ ok: false, error: `Tabulky bez zařazení (nic se nesmazalo): ${info.unclassified.join(', ')}. Je potřeba upravit server-reset.js.` }, 409);
      const owner = ownerId(env);
      const { results: people } = await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 AND discord_id != ?1 ORDER BY full_name').bind(owner).all();
      const id = `${h.pragueDate()}-${crypto.randomUUID().slice(0, 8)}`;
      const job = {
        id, label: String(input.label || '').trim().slice(0, 80), startedAt: nowIso(), owner, phase: 'backup',
        backupPrefix: `reset-backups/${id}/`, backup: tables, i: 0,
        people: (people || []).map((row) => ({ id: String(row.discord_id), tag: row.tag, number: row.number, name: `${row.tag}-${row.number} ${row.full_name}` })), pi: 0, discordOk: 0, discordFailed: [],
        wipe: [...WIPE_TABLES, ...Object.keys(PARTIAL_TABLES)].filter((name) => tables.includes(name)), wi: 0, files: null,
      };
      await setConfig(env, 'server_reset_job', job);
      await h.logActivity(env, session, 'server.reset_start', `Nový herní server${job.label ? `: ${job.label}` : ''} — spuštěno`, { id });
      return h.json({ ok: true, job: jobView(job) });
    }
    if (path === '/api/owner/reset/step' && method === 'POST') {
      const result = await step(env, session);
      if (result.error) return h.json({ ok: false, error: result.error }, 400);
      return h.json({ ok: true, ...result });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  return { route, isOwner };
}
