// Hromadné neštěstí (emergency button): any employee raises an alert from the
// intranet with one confirmation (no form — it has to be fast) when there are many injured — it goes to the web (the bell and a red
// bar with an alarm sound for the first ALARM_MINUTES) and to the Discord channel
// (with the role ping set in Discord oznámení), both with a "Jdu do služby"
// button that clocks the person in on the spot. No DMs.
// One alert runs at a time; it ends by hand (the one who raised it or
// leadership) or on its own after ALERT_HOURS.

const PREFIX = 'sos:';
const ALERT_HOURS = 2;
const ALARM_MINUTES = 5;       // the web rings only this long after the alert is raised
const COOLDOWN_MINUTES = 30;   // one person can't raise alerts in a row (leadership can)

export function createEmergency(h) {
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const since = () => new Date(Date.now() - ALERT_HOURS * 3600e3).toISOString();
  const parse = (text) => { try { const list = JSON.parse(text || '[]'); return Array.isArray(list) ? list : []; } catch { return []; } };

  const view = (row) => row && ({
    id: row.id, place: row.place, injured: row.injured, note: row.note || '', createdById: row.created_by_id, createdBy: row.created_by_name || '',
    createdAt: row.created_at, endsAt: new Date(Date.parse(row.created_at) + ALERT_HOURS * 3600e3).toISOString(),
    alarmUntil: new Date(Date.parse(row.created_at) + ALARM_MINUTES * 60e3).toISOString(),
    endedAt: row.ended_at || null, endedBy: row.ended_by_name || '', falseAlarm: Boolean(row.false_alarm),
    responders: parse(row.responders),
  });
  const activeRow = (env) => env.DB.prepare('SELECT * FROM emergency_alerts WHERE ended_at IS NULL AND created_at > ?1 ORDER BY created_at DESC LIMIT 1').bind(since()).first().catch(() => null);
  async function active(env) { return view(await activeRow(env)); }

  const headline = (row) => `🚨 **HROMADNÉ NEŠTĚSTÍ — potřebujeme co nejvíc lidí ve službě!**\nVyhlásil/a: ${row.created_by_name || 'zaměstnanec'} — podrobnosti v rádiu.`;
  const goButton = (id) => [{ type: 1, components: [{ type: 2, style: 4, label: 'Jdu do služby', emoji: { name: '🚑' }, custom_id: `${PREFIX}go:${id}` }] }];
  const responderLine = (list) => (list.length ? `\n✅ Nastupují (${list.length}): ${list.map((r) => r.name).join(', ')}` : '');

  // the channel message follows the alert: who is coming, and that it ended
  async function refreshChannelMessage(env, row) {
    if (!row.channel_id || !row.message_id || !h.botToken(env)) return;
    const ended = row.ended_at ? `\n\n⏹️ **Poplach ukončen**${row.false_alarm ? ' — planý poplach' : ''}${row.ended_by_name ? ` (${row.ended_by_name})` : ''}.` : '';
    await fetch(`https://discord.com/api/v10/channels/${row.channel_id}/messages/${row.message_id}`, {
      method: 'PATCH', headers: { Authorization: `Bot ${h.botToken(env)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: `${headline(row)}${responderLine(parse(row.responders))}${ended}`.slice(0, 2000), components: row.ended_at ? [] : goButton(row.id) }),
    }).catch(() => null);
  }

  // clock in (unless already on duty) and join the list of who is coming
  async function respond(env, row, discordId) {
    const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(String(discordId)).first();
    if (!member) return { error: 'Do služby se zapisují jen zaměstnanci s volačkou.' };
    const started = await h.startShift(env, discordId, 'emergency');
    if (started.error && !started.open) return { error: started.error };
    const list = parse(row.responders);
    if (!list.some((r) => r.id === String(discordId))) {
      list.push({ id: String(discordId), name: `${member.tag}-${member.number} ${member.full_name}`, at: nowIso() });
      await env.DB.prepare('UPDATE emergency_alerts SET responders = ?2 WHERE id = ?1').bind(row.id, JSON.stringify(list)).run();
      row.responders = JSON.stringify(list);
      await refreshChannelMessage(env, row);
    }
    return { ok: true, alreadyOnDuty: Boolean(started.open), responders: list.length };
  }

  // raising an alert — the same from the web and from the Discord panel button
  async function raise(env, actor, input = {}) {
    const me = String(actor.id);
    const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(me).first();
    if (!member && !actor.admin) return { error: 'Poplach vyhlašují zaměstnanci ze seznamu zaměstnanců.', status: 403 };
    if (await h.activeSuspension(env, me)) return { error: 'Máš suspendaci — poplach vyhlásit nejde.', status: 403 };
    const running = await active(env);
    if (running) return { error: `Poplach už běží (vyhlásil/a ${running.createdBy}). Přidej se tlačítkem „Jdu do služby“.`, active: running, status: 409 };
    if (!actor.admin) {
      const recent = await env.DB.prepare('SELECT 1 FROM emergency_alerts WHERE created_by_id = ?1 AND created_at > ?2').bind(me, new Date(Date.now() - COOLDOWN_MINUTES * 60e3).toISOString()).first();
      if (recent) return { error: `Poplach jsi vyhlásil/a před chvílí. Další můžeš za ${COOLDOWN_MINUTES} minut od toho minulého.`, status: 429 };
    }
    // no form: place and count are told on the radio (the columns stay for an optional note later)
    const place = line(input.place, 120);
    const injured = Math.max(0, Math.min(99, Math.round(Number(input.injured)) || 0));
    const note = line(input.note, 300) || null;
    const name = member ? `${member.tag}-${member.number} ${member.full_name}` : (actor.session?.displayName || 'Vedení');
    const row = { id: crypto.randomUUID(), created_by_id: me, created_by_name: name, place, injured, note, created_at: nowIso(), responders: '[]' };
    await env.DB.prepare('INSERT INTO emergency_alerts (id, created_by_id, created_by_name, place, injured, note, created_at, responders) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
      .bind(row.id, row.created_by_id, row.created_by_name, row.place, row.injured, row.note, row.created_at, row.responders).run();
    await h.logActivity(env, actor.session || { sub: me, displayName: name }, 'emergency.raise', name, { id: row.id, source: actor.session ? 'web' : 'discord' });

    // whoever raised it is there already
    if (member) await respond(env, row, me);
    const { results: roster } = await env.DB.prepare('SELECT discord_id FROM roster_members WHERE active = 1').all();
    const everyone = (roster || []).map((r) => String(r.discord_id)).filter((id) => id !== me);
    const text = `🚨 Hromadné neštěstí (vyhlásil/a ${name}) — nastup do služby, jestli můžeš!`;
    for (const id of everyone) await h.notify(env, id, 'emergency', text, '');
    const posted = await h.botNotify(env, 'emergency_alert', [], headline(row), null, null, goButton(row.id));
    if (posted?.messageId) {
      await env.DB.prepare('UPDATE emergency_alerts SET channel_id = ?2, message_id = ?3 WHERE id = ?1').bind(row.id, posted.channelId, posted.messageId).run();
      row.channel_id = posted.channelId; row.message_id = posted.messageId;
      await refreshChannelMessage(env, row);
    }
    return { alert: view(row), pinged: everyone.length, discord: Boolean(posted?.messageId) };
  }

  // ---------- the Emergency message with its button, in a Discord channel the super admin picks ----------
  async function panelRoute(request, env, session) {
    if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Jen pro super admina.' }, 403);
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const found = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'emergency_panel'").first().catch(() => null);
    let previous = null;
    try { previous = JSON.parse(found?.value || 'null'); } catch { previous = null; }
    const store = (panel) => env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('emergency_panel', ?1, ?2, ?3)
      ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(JSON.stringify(panel), nowIso(), session.displayName || null).run();
    if (request.method === 'GET') return h.json({ ok: true, panel: previous });
    const token = h.botToken(env);
    const headers = { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' };
    const api = 'https://discord.com/api/v10/channels';
    if (request.method === 'DELETE') {
      if (previous?.messageId && token) await fetch(`${api}/${previous.channelId}/messages/${previous.messageId}`, { method: 'DELETE', headers }).catch(() => null);
      await store(null);
      return h.json({ ok: true });
    }
    const input = await request.json().catch(() => ({}));
    const channelId = String(input.channelId || '');
    if (!/^\d{5,25}$/.test(channelId)) return h.json({ ok: false, error: 'Vyber kanál.' }, 400);
    if (!token) return h.json({ ok: false, error: 'Discord bot není na serveru nastavený.' }, 400);
    const message = {
      content: '🚨 **Emergency — hromadné neštěstí**\nKdyž je zraněných víc, než zvládnou lidi ve službě, klikni na **Emergency**. Po potvrzení se všem na webu rozezní alarm a do kanálu poplachů přijde zpráva s tlačítkem „Jdu do služby“.\nPlaný poplach se řeší jako kázeňský přestupek.',
      components: [{ type: 1, components: [raiseButton] }],
      allowed_mentions: { parse: [] },
    };
    let response = previous?.messageId && previous.channelId === channelId
      ? await fetch(`${api}/${channelId}/messages/${previous.messageId}`, { method: 'PATCH', headers, body: JSON.stringify(message) })
      : null;
    if (!response?.ok) {
      response = await fetch(`${api}/${channelId}/messages`, { method: 'POST', headers, body: JSON.stringify(message) });
      if (response.ok && previous?.messageId) await fetch(`${api}/${previous.channelId}/messages/${previous.messageId}`, { method: 'DELETE', headers }).catch(() => null);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return h.json({ ok: false, error: h.discordErrorText(response.status, error?.code) }, 400);
    }
    const panel = { channelId, messageId: String((await response.json())?.id || previous?.messageId || '') };
    await store(panel);
    await h.logActivity(env, session, 'emergency_panel.post', `Tlačítko Emergency v kanálu ${channelId}`, null);
    return h.json({ ok: true, panel });
  }

  async function route(request, env, session, url) {
    const p = url.pathname; const m = request.method;
    if (p === '/api/admin/emergency-panel') return panelRoute(request, env, session);
    if (!p.startsWith('/api/emergency')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const input = m === 'GET' ? {} : await request.json().catch(() => ({}));
    const me = String(session.sub);

    // polled often by every open intranet page (also in the background), so it stays one small query
    if (p === '/api/emergency/active' && m === 'GET') {
      const alert = await active(env);
      return h.json({ ok: true, active: alert ? { ...alert, canEnd: alert.createdById === me || h.isAdmin(session), canMarkFalse: h.isAdmin(session) } : null });
    }
    if (p === '/api/emergency' && m === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM emergency_alerts ORDER BY created_at DESC LIMIT 10').all();
      return h.json({ ok: true, active: await active(env), recent: (results || []).map(view) });
    }
    if (p === '/api/emergency' && m === 'POST') {
      const result = await raise(env, { id: me, admin: h.isAdmin(session), session }, input);
      if (result.error) return h.json({ ok: false, error: result.error, active: result.active }, result.status);
      return h.json({ ok: true, ...result });
    }
    if (p === '/api/emergency/respond' && m === 'POST') {
      const row = await activeRow(env);
      if (!row || row.id !== String(input.id || '')) return h.json({ ok: false, error: 'Poplach už skončil.' }, 404);
      const result = await respond(env, row, me);
      if (result.error) return h.json({ ok: false, error: result.error }, 400);
      return h.json({ ok: true, ...result, alert: view(row) });
    }
    if (p === '/api/emergency/end' && m === 'POST') {
      const row = await activeRow(env);
      if (!row || row.id !== String(input.id || '')) return h.json({ ok: false, error: 'Poplach už skončil.' }, 404);
      if (row.created_by_id !== me && !h.isAdmin(session)) return h.json({ ok: false, error: 'Poplach ukončí ten, kdo ho vyhlásil, nebo vedení.' }, 403);
      const falseAlarm = input.falseAlarm === true && h.isAdmin(session) ? 1 : 0;
      const at = nowIso();
      await env.DB.prepare('UPDATE emergency_alerts SET ended_at = ?2, ended_by_name = ?3, false_alarm = ?4 WHERE id = ?1').bind(row.id, at, session.displayName || null, falseAlarm).run();
      Object.assign(row, { ended_at: at, ended_by_name: session.displayName || null, false_alarm: falseAlarm });
      await refreshChannelMessage(env, row);
      await h.logActivity(env, session, falseAlarm ? 'emergency.false_alarm' : 'emergency.end', row.created_by_name || '', { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // Discord: "Emergency" in its own message (asks first, only the clicker sees it),
  // and "Jdu do služby" under the alert in the alert channel
  const raiseButton = { type: 2, style: 4, label: 'Emergency', emoji: { name: '🚨' }, custom_id: `${PREFIX}raise` };
  async function interaction(env, data) {
    const userId = String(data.member?.user?.id || data.user?.id || '');
    const whisper = (content) => ({ type: 4, data: { content, flags: 64 } });
    const update = (content) => ({ type: 7, data: { content, components: [] } });
    const [, action, id] = String(data.data?.custom_id || '').split(':');
    if (!userId) return whisper('Tohle tlačítko už nefunguje.');
    if (action === 'raise') {
      const running = await active(env);
      if (running) return whisper(`🚨 Poplach už běží (vyhlásil/a ${running.createdBy}). Přidej se tlačítkem „Jdu do služby“ ve zprávě o poplachu.`);
      return { type: 4, data: { flags: 64, content: '🚨 **Vyhlásit hromadné neštěstí?**\nSvolá všechny zaměstnance: na webu se rozezní alarm a do kanálu přijde zpráva s označením. Použij jen při vyšším počtu zraněných — planý poplach se řeší jako kázeňský přestupek.',
        components: [{ type: 1, components: [{ type: 2, style: 4, label: 'Ano, vyhlásit poplach', custom_id: `${PREFIX}confirm` }, { type: 2, style: 2, label: 'Zrušit', custom_id: `${PREFIX}cancel` }] }] } };
    }
    if (action === 'cancel') return update('Zrušeno — poplach nebyl vyhlášen.');
    if (action === 'confirm') {
      const result = await raise(env, { id: userId, admin: false }, {});
      if (result.error) return update(`⚠️ ${result.error}`);
      return update(`🚨 **Poplach vyhlášen.** Upozorněno ${result.pinged} lidí na webu${result.discord ? ' a v kanálu' : ''}. Jsi zapsaný/á ve službě.`);
    }
    if (action !== 'go') return whisper('Tohle tlačítko už nefunguje.');
    const row = await activeRow(env);
    if (!row || row.id !== id) return whisper('⏹️ Tenhle poplach už skončil. Díky!');
    const result = await respond(env, row, userId);
    if (result.error) return whisper(`⚠️ ${result.error}`);
    return whisper(`${result.alreadyOnDuty ? '✅ Ve službě už jsi' : '✅ **Jsi zapsaný/á ve službě.**'} Podrobnosti v rádiu. Nastupujících: ${result.responders}.`);
  }
  const isEmergencyInteraction = (customId) => String(customId || '').startsWith(PREFIX);

  return { route, active, interaction, isEmergencyInteraction };
}
