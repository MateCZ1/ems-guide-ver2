// Zápis ošetření složek a nákladů přes Discord, aby se nemuselo chodit na
// web: panel se dvěma tlačítky v kanálu (nastaví super admin v Nastavení →
// Discord) a za každým průvodce krok za krokem, který vidí jen ten, kdo
// zapisuje. Stav mezi kliknutími drží tabulka bot_drafts. Zapisuje se
// stejnou cestou jako na webu (ceny z ceníku, kategorie nákladů, kontroly).

const PREFIX = 'log:';
const DRAFT_HOURS = 24;

export function createDiscordLogging(h) {
  const nowIso = () => new Date().toISOString();
  const money = (amount) => `${Number(amount || 0).toLocaleString('cs-CZ').replace(/[  ]/g, ' ')} $`;
  const cut = (text, max) => { const value = String(text || ''); return value.length > max ? `${value.slice(0, max - 1)}…` : value; };
  const whisper = (content) => ({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } });
  const update = (message) => ({ type: 7, data: { ...message, allowed_mentions: { parse: [] } } });
  const row = (...components) => ({ type: 1, components });
  const button = (label, customId, style = 2, extra = {}) => ({ type: 2, style, label, custom_id: customId, ...extra });
  const select = (customId, placeholder, options, extra = {}) => ({ type: 3, custom_id: customId, placeholder, options: options.slice(0, 25), min_values: 1, max_values: 1, ...extra });
  const modal = (customId, title, fields) => ({ type: 9, data: { custom_id: customId, title: cut(title, 45), components: fields.map((field) => row({ type: 4, style: 1, required: false, ...field, label: cut(field.label, 45) })) } });
  const modalValues = (data) => Object.fromEntries((data.data?.components || []).flatMap((r) => r.components || []).map((c) => [c.custom_id, String(c.value || '').trim()]));

  // ---------- drafts ----------
  async function newDraft(env, userId, kind) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => byte.toString(16).padStart(2, '0')).join('');
    await env.DB.prepare('DELETE FROM bot_drafts WHERE created_at < ?1').bind(new Date(Date.now() - DRAFT_HOURS * 3600e3).toISOString()).run().catch(() => null);
    await env.DB.prepare('INSERT INTO bot_drafts (id, discord_id, kind, data, created_at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(id, userId, kind, '{}', nowIso()).run();
    return { id, kind, data: {} };
  }
  async function loadDraft(env, id, userId) {
    const found = await env.DB.prepare('SELECT * FROM bot_drafts WHERE id = ?1').bind(String(id || '')).first();
    if (!found || String(found.discord_id) !== String(userId)) return null;
    let data = {};
    try { data = JSON.parse(found.data || '{}') || {}; } catch { data = {}; }
    return { id: found.id, kind: found.kind, data };
  }
  const saveDraft = (env, draft) => env.DB.prepare('UPDATE bot_drafts SET data = ?2 WHERE id = ?1').bind(draft.id, JSON.stringify(draft.data)).run();
  const dropDraft = (env, draft) => env.DB.prepare('DELETE FROM bot_drafts WHERE id = ?1').bind(draft.id).run();

  // ---------- 🩺 ošetření složky ----------
  async function priceSections(env) {
    const [{ results: sections }, { results: items }] = await Promise.all([
      env.DB.prepare('SELECT id, name FROM price_sections ORDER BY sort_order ASC, name ASC').all(),
      env.DB.prepare('SELECT id, section_id, name, price FROM price_items ORDER BY sort_order ASC, name ASC').all(),
    ]);
    return (sections || []).map((section) => ({ ...section, items: (items || []).filter((item) => item.section_id === section.id) })).filter((section) => section.items.length);
  }
  async function treatMessage(env, draft, note = '') {
    const settings = await h.agencyTreatments().loadSettings(env);
    const sections = await priceSections(env);
    const itemById = new Map(sections.flatMap((section) => section.items.map((item) => [item.id, item])));
    const agencies = settings.agencies.filter((agency) => agency.active);
    const agency = agencies.find((item) => item.key === draft.data.agency);
    const picked = Object.entries(draft.data.items || {}).map(([id, qty]) => ({ item: itemById.get(id), qty })).filter((entry) => entry.item);
    const total = picked.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);
    const lines = [
      '🩺 **Zápis ošetření složky**',
      agency ? `Složka: **${agency.label}** · složka platí 0 $, vládě se vykáže materiál ${settings.percent} %` : 'Nejdřív vyber složku.',
      ...picked.map((entry) => `• ${entry.item.name}${entry.qty > 1 ? ` ${entry.qty}×` : ''} — ${money(entry.item.price * entry.qty)}`),
      picked.length ? `**Cena ošetření ${money(total)} · materiál k proplacení ${money(Math.round(total * settings.percent / 100))}**` : agency ? 'Vyber kategorii ceníku a v ní úkony (víc najednou). Úkony jde přidávat z víc kategorií.' : '',
      note ? `\n${note}` : '',
    ].filter(Boolean);
    const components = [];
    if (!agency) {
      components.push(row(select(`${PREFIX}t-agency:${draft.id}`, 'Vyber složku', agencies.map((item) => ({ label: cut(item.label, 100), value: item.key })))));
    } else {
      components.push(row(select(`${PREFIX}t-section:${draft.id}`, 'Kategorie ceníku', sections.map((section) => ({ label: cut(section.name, 100), value: section.id, default: section.id === draft.data.section })))));
      const section = sections.find((item) => item.id === draft.data.section);
      if (section) {
        const options = section.items.slice(0, 25).map((item) => ({ label: cut(item.name, 100), value: item.id, description: money(item.price) }));
        components.push(row(select(`${PREFIX}t-items:${draft.id}`, 'Přidat úkony (víc najednou)', options, { min_values: 1, max_values: options.length })));
      }
      components.push(row(
        button('Zapsat — pacient', `${PREFIX}t-finish:${draft.id}`, 3, { disabled: !picked.length, emoji: { name: '✅' } }),
        button('Upravit počty', `${PREFIX}t-qty:${draft.id}`, 2, { disabled: !picked.length }),
        button('Jiná složka', `${PREFIX}t-agencychange:${draft.id}`),
        button('Zrušit', `${PREFIX}cancel:${draft.id}`, 4),
      ));
    }
    if (!agency) components.push(row(button('Zrušit', `${PREFIX}cancel:${draft.id}`, 4)));
    return { content: lines.join('\n').slice(0, 2000), components, picked, agency };
  }

  // ---------- ⛽ náklad ----------
  async function costMessage(env, draft, note = '') {
    const kinds = (await h.staffExpenses().loadKinds(env)).filter((kind) => kind.active && kind.employees);
    const kind = kinds.find((item) => item.key === draft.data.kind);
    const components = [];
    if (!kind) components.push(row(select(`${PREFIX}c-kind:${draft.id}`, 'Co za náklad?', kinds.map((item) => ({ label: cut(item.label, 100), value: item.key })))));
    else if (kind.vehicle && !draft.data.vehicleId) {
      const vehicles = await h.staffExpenses().vehicles(env);
      components.push(row(select(`${PREFIX}c-veh:${draft.id}`, 'Které vozidlo?', vehicles.map((item) => ({ label: cut(item.label, 100), value: item.id })))));
    }
    // with no workshops on the list yet the repair falls back to a note
    const workshops = kind?.workshop ? (await h.staffExpenses().loadWorkshops(env)).filter((item) => item.active !== false) : [];
    const needsShop = workshops.length > 0;
    if (kind && needsShop && (!kind.vehicle || draft.data.vehicleId)) {
      components.push(row(select(`${PREFIX}c-shop:${draft.id}`, 'Který autoservis?', workshops.slice(0, 25).map((item) => ({ label: cut(item.name, 100), value: item.id })))));
    }
    const ready = kind && (!kind.vehicle || draft.data.vehicleId) && (!needsShop || draft.data.workshopId);
    // everything picked (e.g. after a typo in the amount): open the form again
    components.push(row(...(ready ? [button('Vyplnit částku', `${PREFIX}c-form:${draft.id}`, 1)] : []), button('Zrušit', `${PREFIX}cancel:${draft.id}`, 4)));
    const step = !kind ? 'Vyber, o jaký náklad jde.' : kind.vehicle && !draft.data.vehicleId ? `Náklad: **${kind.label}** — vyber vozidlo.` : ready ? `Náklad: **${kind.label}** — doplň částku.` : `Náklad: **${kind.label}** — vyber autoservis.`;
    const intro = kind && kind.billable === false ? 'Tenhle náklad se jen **eviduje** — nic neplatíš a nic se neproplácí; zápis slouží ke kontrole faktur.' : 'Náklad, který jsi zaplatil/a ze svého — vedení ho schválí a po proplacení vládou ti ho vyplatí.';
    const content = ['⛽ **Zápis nákladu**', intro, step, note ? `\n${note}` : ''].filter(Boolean).join('\n');
    return { content, components, kind, kinds, needsShop };
  }
  // the kind's next step is the modal once its vehicle (and workshop) are picked
  const costReady = (draft, message) => message.kind && (!message.kind.vehicle || draft.data.vehicleId) && (!message.needsShop || draft.data.workshopId);
  const costModal = (draft, kind, needsShop) => modal(`${PREFIX}c-save:${draft.id}`, `Náklad: ${kind.label}`, [
    { custom_id: 'amount', label: kind.billable === false ? 'Částka v $ (může být 0)' : 'Částka v $', placeholder: kind.billable === false ? 'např. 0' : 'např. 250', required: true, min_length: 1, max_length: 9 },
    { custom_id: 'note', label: kind.note && !needsShop ? 'Za co (povinné)' : 'Poznámka (nepovinné)', placeholder: 'např. výměna pneumatiky', required: Boolean(kind.note && !needsShop), max_length: 300, style: 2 },
    { custom_id: 'date', label: 'Datum (nepovinné, jinak dnes)', placeholder: 'DD.MM.RRRR', max_length: 10 },
  ]);
  function parseDate(value) {
    const text = String(value || '').trim();
    if (!text) return h.pragueDate();
    let m = text.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/);
    const ymd = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
    if (!ymd) return null;
    // a real calendar day (no 32. 13.)
    const date = new Date(`${ymd}T12:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === ymd ? ymd : null;
  }

  // ---------- the click / select / modal from Discord ----------
  async function interaction(env, data) {
    const customId = String(data.data?.custom_id || '');
    const userId = String(data.member?.user?.id || data.user?.id || '');
    if (!env.DB || !userId) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');
    const [, action, draftId] = customId.split(':');
    // same rules as on the web: no records while suspended or while the web is paused
    if (action === 'treat' || action === 'cost' || action === 't-save' || action === 'c-save') {
      if (await h.activeSuspension?.(env, userId)) return whisper('Máš suspendaci — zapisovat se teď nedá.');
      if (await h.pauseSetting?.(env)) return whisper('Provoz je pozastavený — teď se nic nového nezapisuje.');
    }
    if (action === 'treat' || action === 'cost') {
      const member = await env.DB.prepare('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(userId).first();
      if (!member) return whisper('Zapisovat můžou jen zaměstnanci ze seznamu zaměstnanců na webu.');
      const draft = await newDraft(env, userId, action);
      const message = action === 'treat' ? await treatMessage(env, draft) : await costMessage(env, draft);
      return { type: 4, data: { content: message.content, components: message.components, flags: 64, allowed_mentions: { parse: [] } } };
    }
    const draft = await loadDraft(env, draftId, userId);
    if (!draft) return update({ content: 'Tenhle rozpracovaný zápis už neplatí — začni znovu tlačítkem v panelu.', components: [] });
    if (action === 'cancel') { await dropDraft(env, draft); return update({ content: '✖ Zápis zrušen.', components: [] }); }
    const values = data.data?.values || [];

    // treatment
    if (action === 't-agency') { draft.data.agency = String(values[0] || ''); await saveDraft(env, draft); return update(await treatMessage(env, draft)); }
    if (action === 't-agencychange') { draft.data.agency = null; await saveDraft(env, draft); return update(await treatMessage(env, draft)); }
    if (action === 't-section') { draft.data.section = String(values[0] || ''); await saveDraft(env, draft); return update(await treatMessage(env, draft)); }
    if (action === 't-items') {
      draft.data.items = draft.data.items || {};
      for (const id of values.map(String)) draft.data.items[id] = Math.min(99, (draft.data.items[id] || 0) + 1);
      await saveDraft(env, draft);
      return update(await treatMessage(env, draft));
    }
    if (action === 't-qty') {
      const { picked } = await treatMessage(env, draft);
      if (!picked.length) return update(await treatMessage(env, draft));
      return modal(`${PREFIX}t-qtyset:${draft.id}`, 'Počty úkonů (0 = odebrat)', picked.slice(0, 5).map((entry) => ({ custom_id: entry.item.id, label: entry.item.name, value: String(entry.qty), required: true, max_length: 2 })));
    }
    if (action === 't-qtyset') {
      const given = modalValues(data);
      for (const [id, raw] of Object.entries(given)) {
        const qty = Math.max(0, Math.min(99, Math.round(Number(raw) || 0)));
        if (qty) draft.data.items[id] = qty; else delete draft.data.items[id];
      }
      await saveDraft(env, draft);
      return update(await treatMessage(env, draft));
    }
    if (action === 't-finish') {
      return modal(`${PREFIX}t-save:${draft.id}`, 'Pacient', [
        { custom_id: 'patient', label: 'Jméno a příjmení pacienta', required: true, min_length: 3, max_length: 80 },
        { custom_id: 'badge', label: 'Číslo odznaku (nepovinné)', max_length: 40 },
        { custom_id: 'note', label: 'Poznámka (nepovinné)', max_length: 300, style: 2 },
      ]);
    }
    if (action === 't-save') {
      const given = modalValues(data);
      const result = await h.agencyTreatments().record(env, { id: userId }, {
        agency: draft.data.agency, patientName: given.patient, patientBadge: given.badge, note: given.note,
        items: Object.entries(draft.data.items || {}).map(([id, qty]) => ({ id, qty })),
      }, 'discord');
      if (result.error) return update(await treatMessage(env, draft, `⚠️ ${result.error}`));
      await dropDraft(env, draft);
      const by = await env.DB.prepare('SELECT treated_by_name FROM agency_treatments WHERE id = ?1').bind(result.id).first();
      await h.botNotify(env, 'agency_treatment', [], `🩺 ${by?.treated_by_name || 'Zaměstnanec'} zapsal/a ošetření ${result.agency} (${result.patientName}) — materiál ${money(result.material)} z ${money(result.total)}`);
      return update({ content: `✅ **Ošetření zapsáno.**\n${result.agency} · ${result.patientName}\n${result.items.map((item) => `• ${item.name}${item.qty > 1 ? ` ${item.qty}×` : ''} — ${money(item.price * item.qty)}`).join('\n')}\nCena ${money(result.total)} · materiál k proplacení vládou **${money(result.material)}** · složka platí 0 $`.slice(0, 2000), components: [] });
    }

    // cost
    if (action === 'c-kind') {
      draft.data.kind = String(values[0] || '');
      await saveDraft(env, draft);
      const message = await costMessage(env, draft);
      return costReady(draft, message) ? costModal(draft, message.kind, message.needsShop) : update(message);
    }
    if (action === 'c-form') {
      const message = await costMessage(env, draft);
      return costReady(draft, message) ? costModal(draft, message.kind, message.needsShop) : update(message);
    }
    if (action === 'c-veh' || action === 'c-shop') {
      draft.data[action === 'c-veh' ? 'vehicleId' : 'workshopId'] = String(values[0] || '');
      await saveDraft(env, draft);
      const message = await costMessage(env, draft);
      return costReady(draft, message) ? costModal(draft, message.kind, message.needsShop) : update(message);
    }
    if (action === 'c-save') {
      const given = modalValues(data);
      const spentOn = parseDate(given.date);
      if (!spentOn) return update(await costMessage(env, draft, '⚠️ Datum napiš jako DD.MM.RRRR (nebo nech prázdné = dnes).'));
      const result = await h.staffExpenses().recordMemberCost(env, { id: userId }, {
        kind: draft.data.kind, vehicleId: draft.data.vehicleId, workshopId: draft.data.workshopId, amount: Number(String(given.amount).replace(/[^0-9]/g, '')), spentOn, note: given.note,
      });
      if (result.error) return update(await costMessage(env, draft, `⚠️ ${result.error}`));
      await dropDraft(env, draft);
      await h.botNotify(env, 'staff_expense', [], `🧾 ${result.name || 'Zaměstnanec'} zapsal/a náklad ${money(result.cost.amount)} (${result.cost.label}${result.cost.vehicleLabel ? `, ${result.cost.vehicleLabel}` : ''}) — čeká na schválení`);
      return update({ content: `✅ **Náklad zapsán** — čeká na schválení vedením.\n${result.cost.label}${result.cost.vehicleLabel ? ` · ${result.cost.vehicleLabel}` : ''}${result.cost.workshop ? ` · ${result.cost.workshop}` : ''} · **${money(result.cost.amount)}**${result.cost.note ? `\n${result.cost.note}` : ''}${result.cost.billable ? '' : '\nJen evidence — nic se neproplácí.'}\nStav uvidíš na webu v „Moje náklady“.`, components: [] });
    }
    return whisper('Tohle tlačítko už nefunguje.');
  }
  const isLogInteraction = (customId) => String(customId || '').startsWith(PREFIX);

  // ---------- the panel message (super admin, Nastavení → Discord) ----------
  async function loadPanel(env) {
    const found = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'log_panel'").first().catch(() => null);
    try { return JSON.parse(found?.value || 'null'); } catch { return null; }
  }
  async function storePanel(env, panel, who) {
    await env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('log_panel', ?1, ?2, ?3)
      ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(JSON.stringify(panel), nowIso(), who || null).run();
  }
  async function route(request, env, session, url) {
    if (url.pathname !== '/api/admin/log-panel') return null;
    if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Jen pro super admina.' }, 403);
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const previous = await loadPanel(env);
    if (request.method === 'GET') return h.json({ ok: true, panel: previous });
    const token = h.botToken(env);
    const headers = { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' };
    if (request.method === 'DELETE') {
      if (previous?.messageId && token) await fetch(`https://discord.com/api/v10/channels/${previous.channelId}/messages/${previous.messageId}`, { method: 'DELETE', headers }).catch(() => null);
      await storePanel(env, null, session.displayName);
      return h.json({ ok: true });
    }
    const input = await request.json().catch(() => ({}));
    const channelId = String(input.channelId || '');
    if (!/^\d{5,25}$/.test(channelId)) return h.json({ ok: false, error: 'Vyber kanál.' }, 400);
    if (!token) return h.json({ ok: false, error: 'Discord bot není na serveru nastavený.' }, 400);
    const message = {
      content: '📋 **Zápisy pro vyúčtování**\n🩺 **Ošetření složky** — ošetřil/a jsi policistu, vládu nebo jinou složku? Zapiš úkony z ceníku; složka neplatí nic, vládě se vykáže materiál.\n⛽ **Náklad** — zaplatil/a jsi něco ze svého (tankování, oprava auta…)? Zapiš to a po proplacení vládou to dostaneš zpátky.\nPrůvodce vidíš jen ty.',
      components: [row(
        button('Zapsat ošetření složky', `${PREFIX}treat`, 1, { emoji: { name: '🩺' } }),
        button('Zapsat náklad', `${PREFIX}cost`, 2, { emoji: { name: '⛽' } }),
      )],
      allowed_mentions: { parse: [] },
    };
    let response = previous?.messageId && previous.channelId === channelId
      ? await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${previous.messageId}`, { method: 'PATCH', headers, body: JSON.stringify(message) })
      : null;
    if (!response?.ok) {
      response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, { method: 'POST', headers, body: JSON.stringify(message) });
      if (response.ok && previous?.messageId) await fetch(`https://discord.com/api/v10/channels/${previous.channelId}/messages/${previous.messageId}`, { method: 'DELETE', headers }).catch(() => null);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return h.json({ ok: false, error: h.discordErrorText(response.status, error?.code) }, 400);
    }
    const panel = { channelId, messageId: String((await response.json())?.id || previous?.messageId || '') };
    await storePanel(env, panel, session.displayName);
    await h.logActivity(env, session, 'log_panel.post', `Panel zápisů v kanálu ${channelId}`, null);
    return h.json({ ok: true, panel });
  }

  return { interaction, isLogInteraction, route };
}
