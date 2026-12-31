// Online objednání pacientů. Veřejnost: /objednani a stav přes /stav; oddělení: kdo objednávky
// vyřizuje, určí chief (bez vybraných lidí je vyřizuje sám). Potvrzený termín jde do kalendáře
// vyřizujícího, takže hodinu předem přijde běžná připomínka akce.

const SLOT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DAYS_AHEAD = 14;
const STATUS = { new: 'Čeká na potvrzení', offered: 'Navrhli jsme jiný termín', confirmed: 'Termín potvrzen', rejected: 'Odmítnuto', cancelled: 'Zrušeno', done: 'Proběhlo', noshow: 'Nedostavil(a) se' };

export function createBookings(h) {
  const esc = h.escapeHtml;
  const site = () => h.publicSite();
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const parse = (json) => { try { const list = JSON.parse(json || '[]'); return Array.isArray(list) ? list : []; } catch { return []; } };
  const fail = (error, status = 400) => h.json({ ok: false, error }, status);
  const when = (slot) => (SLOT_RE.test(String(slot)) ? new Date(site().pragueToIso(slot)).toLocaleString('cs-CZ', { timeZone: 'Europe/Prague', weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
  const slotError = (slot) => {
    const iso = SLOT_RE.test(slot) ? site().pragueToIso(slot) : null;
    if (!iso || Number.isNaN(Date.parse(iso))) return 'Vyberte platný termín.';
    if (iso <= nowIso()) return 'Termín musí být v budoucnu.';
    if (Date.parse(iso) > Date.now() + DAYS_AHEAD * 864e5) return `Termín může být nejdál za ${DAYS_AHEAD} dní.`;
    return null;
  };

  const openDepartments = async (env) => (await env.DB.prepare(`SELECT d.id, COALESCE(NULLIF(p.name_cs, ''), d.name) AS name FROM booking_settings b
    JOIN roster_departments d ON d.id = b.department_id LEFT JOIN public_departments p ON p.department_id = d.id WHERE b.enabled = 1 ORDER BY d.sort_order, d.name`).all()).results || [];

  async function handlerIds(env, departmentId) {
    const row = await env.DB.prepare('SELECT handlers FROM booking_settings WHERE department_id = ?1').bind(departmentId).first();
    const picked = parse(row?.handlers);
    if (picked.length) {
      // someone who left the department no longer handles anything
      const { results } = await env.DB.prepare('SELECT discord_id FROM roster_member_departments WHERE department_id = ?1').bind(departmentId).all();
      const members = new Set((results || []).map((r) => String(r.discord_id)));
      const still = picked.filter((id) => members.has(id));
      if (still.length) return still;
    }
    const { results } = await env.DB.prepare('SELECT discord_id FROM roster_member_departments WHERE department_id = ?1 AND is_chief = 1').bind(departmentId).all();
    return (results || []).map((r) => String(r.discord_id));
  }
  async function tellHandlers(env, row, message) {
    const ids = row.handler_id ? [row.handler_id] : await handlerIds(env, row.department_id);
    for (const id of ids) await h.notify(env, id, 'department_form', message, `department/${row.department_id}/bookings`);
  }
  const canHandle = async (env, session, departmentId) => (await h.canEditDepartment(env, session, departmentId)) || (await handlerIds(env, departmentId)).includes(String(session.sub));

  const removeEvent = async (env, row) => {
    if (!row.event_id) return;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM calendar_signups WHERE event_id = ?1').bind(row.event_id),
      env.DB.prepare('DELETE FROM calendar_events WHERE id = ?1').bind(row.event_id),
    ]);
  };
  // the agreed time goes into the handler's calendar
  async function confirm(env, row, slot, handler) {
    const startsAt = site().pragueToIso(slot);
    const eventId = crypto.randomUUID();
    const at = nowIso();
    const changed = await env.DB.prepare("UPDATE bookings SET status = 'confirmed', slot = ?2, handler_id = ?3, handler_name = ?4, event_id = ?5, updated_at = ?6 WHERE id = ?1 AND status IN ('new', 'offered')")
      .bind(row.id, slot, handler.id, handler.name, eventId, at).run();
    if (!changed.meta.changes) return false;
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO calendar_events (id, title, description, location, starts_at, ends_at, department_id, capacity, created_by_id, created_by_name, created_at, audience, audience_label, mandatory)
        VALUES (?1, ?2, ?3, NULL, ?4, ?5, ?6, NULL, ?7, ?8, ?9, ?10, ?11, 0)`).bind(eventId, `Objednaný pacient: ${row.patient_name}`.slice(0, 120), `Online objednání ${row.code}. Důvod: ${row.reason}`, startsAt,
        new Date(Date.parse(startsAt) + 1800e3).toISOString(), row.department_id, handler.id, handler.name, at, JSON.stringify({ tags: [], departments: [], chiefs: [], people: [handler.id] }), handler.name || 'vyřizujícího'),
      env.DB.prepare('INSERT OR IGNORE INTO calendar_signups (event_id, discord_id, member_name, created_at) VALUES (?1, ?2, ?3, ?4)').bind(eventId, handler.id, handler.name, at),
    ]);
    return true;
  }
  async function tellPatient(env, row, text) {
    if (!row.contact_id) return;
    await h.sendDiscordDm(env, row.contact_id, `🏥 **Pillbox Hill Medical Center — objednání**\n${text}\n${String(env.SITE_URL || '').replace(/\/+$/, '')}/stav?kod=${row.code}`).catch(() => {});
  }

  // ---------- public ----------
  async function page(request, env, { error = '', sent = null, values = {} } = {}) {
    const departments = await openDepartments(env);
    const visitor = await h.readVisitor(request, env);
    const field = (label, control) => `<label class="ph-field"><span>${label}</span>${control}</label>`;
    let body;
    if (sent) body = `<div class="ph-card ph-status"><h2>Objednávku jsme přijali</h2><p>Termín ještě není potvrzený — ozveme se.</p>${site().requestIdBox(sent, 'objednávky')}</div>`;
    else if (!departments.length) body = '<div class="ph-card"><p>Online objednání teď žádné oddělení nenabízí.</p></div>';
    else {
      body = `${error ? `<div class="ph-error" role="alert">${esc(error)}</div>` : ''}
  <form method="post" action="/objednani" class="ph-card ph-form">
    ${site().optionalLogin(visitor, '/objednani')}
    ${field('Oddělení', `<select name="oddeleni" required><option value="">— vyberte —</option>${departments.map((d) => `<option value="${esc(d.id)}"${values.oddeleni === d.id ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select>`)}
    ${field('Jméno a příjmení', `<input name="jmeno" required minlength="3" maxlength="80" value="${esc(values.jmeno || '')}">`)}
    ${field('S čím přijdete', `<textarea name="duvod" required minlength="5" maxlength="600" rows="3">${esc(values.duvod || '')}</textarea>`)}
    ${[1, 2, 3].map((n) => field(n === 1 ? 'Termín, který se vám hodí' : `Náhradní termín ${n - 1} (nepovinný)`, `<input type="datetime-local" name="t${n}"${n === 1 ? ' required' : ''} value="${esc(values[`t${n}`] || '')}">`)).join('')}
    ${await site().protectFields(env, 'booking')}
    <button class="ph-btn" type="submit">Odeslat objednávku</button>
  </form>`;
    }
    const html = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Pro pacienty</p><h1>Objednání</h1><p class="ph-lead">Při ohrožení života se neobjednávejte a volejte 911.</p></div></section>
<section class="ph-section"><div class="ph-wrap ph-narrow">${body}</div></section>`;
    return site().shell(env, { title: 'Objednání', body: html });
  }

  async function post(request, env) {
    const data = await site().readForm(request);
    const values = Object.fromEntries(['oddeleni', 'jmeno', 'duvod', 't1', 't2', 't3'].map((k) => [k, String(data.get(k) || '').trim()]));
    const again = (error) => page(request, env, { error, values });
    const guard = await site().guardForm(request, env, 'booking', data);
    if (guard === 'spam') return page(request, env);
    if (guard) return again(guard);
    const department = (await openDepartments(env)).find((d) => d.id === values.oddeleni);
    if (!department) return again('Vyberte oddělení.');
    const name = line(values.jmeno, 80);
    const reason = line(values.duvod, 600);
    if (name.length < 3 || reason.length < 5) return again('Vyplňte jméno a důvod návštěvy.');
    const slots = [...new Set([values.t1, values.t2, values.t3].filter(Boolean))];
    const bad = slots.length ? slots.map(slotError).find(Boolean) : 'Vyberte termín.';
    if (bad) return again(bad);
    const visitor = await h.readVisitor(request, env);
    const contact = String(visitor?.id || visitor?.sub || '');
    const key = contact || h.foldText(name);
    const { results: open } = await env.DB.prepare("SELECT status, slot FROM bookings WHERE person_key = ?1 AND department_id = ?2 AND status IN ('new', 'offered', 'confirmed')").bind(key, department.id).all();
    if ((open || []).some((r) => r.status !== 'confirmed' || site().pragueToIso(r.slot) > nowIso())) return again('U tohoto oddělení už jednu otevřenou objednávku máte. Stav najdete pod jejím ID, kde ji můžete i zrušit.');
    const code = site().randomCode();
    const at = nowIso();
    await env.DB.prepare('INSERT INTO bookings (id, code, department_id, patient_name, person_key, contact_id, reason, slots, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)')
      .bind(crypto.randomUUID(), code, department.id, name, key, contact, reason, JSON.stringify(slots), at).run();
    await tellHandlers(env, { department_id: department.id }, `🗓️ Nová objednávka pacienta: ${name}`);
    return page(request, env, { sent: code });
  }

  // what /stav shows for a booking's request ID
  async function findByCode(env, code) {
    const row = await env.DB.prepare('SELECT b.*, d.name AS department_name FROM bookings b LEFT JOIN roster_departments d ON d.id = b.department_id WHERE b.code = ?1').bind(code).first();
    if (!row) return null;
    return { what: 'Objednání', detail: row.department_name || '', status: { confirmed: 'accepted', offered: 'interview', new: 'progress', done: 'done', rejected: 'rejected', cancelled: 'rejected', noshow: 'rejected' }[row.status], label: STATUS[row.status], row, kind: 'booking' };
  }
  async function statusBlock(env, row) {
    const open = ['new', 'offered', 'confirmed'].includes(row.status);
    const time = row.status === 'new' ? `<p>Navržené termíny: <b>${parse(row.slots).map((s) => esc(when(s))).join(', ')}</b></p>` : row.slot ? `<p><b>${esc(when(row.slot))}</b>${row.handler_name ? ` · ${esc(row.handler_name)}` : ''}</p>` : '';
    if (!open) return time;
    const token = await site().protectFields(env, 'meeting');
    const button = (action, label, ghost) => `<form method="post" action="/stav/objednavka"><input type="hidden" name="kod" value="${esc(row.code)}"><input type="hidden" name="akce" value="${action}">${token}<button class="ph-btn${ghost ? ' ghost' : ''}" type="submit">${label}</button></form>`;
    return `<div class="ph-meeting">${time}<div class="ph-slots">${row.status === 'offered' ? button('prijmout', 'Termín mi vyhovuje') : ''}${button('zrusit', 'Zrušit objednávku', true)}</div></div>`;
  }
  async function postStatus(request, env) {
    const data = await site().readForm(request);
    const code = String(data.get('kod') || '').trim().toUpperCase().slice(0, 12);
    const url = new URL(`/stav?kod=${encodeURIComponent(code)}`, request.url);
    const guard = await site().guardForm(request, env, 'meeting', data);
    const row = !guard ? await env.DB.prepare('SELECT * FROM bookings WHERE code = ?1').bind(code).first() : null;
    if (guard && guard !== 'spam') url.searchParams.set('chyba', guard);
    else if (row && data.get('akce') === 'prijmout' && row.status === 'offered') {
      if (site().pragueToIso(row.slot) <= nowIso()) url.searchParams.set('chyba', 'Tenhle termín už proběhl.');
      else if (await confirm(env, row, row.slot, { id: row.handler_id, name: row.handler_name })) await tellHandlers(env, row, `📅 ${row.patient_name} přijal/a termín ${when(row.slot)}. Je v tvém kalendáři.`);
    } else if (row && data.get('akce') === 'zrusit' && ['new', 'offered', 'confirmed'].includes(row.status)) {
      await removeEvent(env, row);
      await env.DB.prepare("UPDATE bookings SET status = 'cancelled', event_id = NULL, updated_at = ?2 WHERE id = ?1").bind(row.id, nowIso()).run();
      await tellHandlers(env, row, `✖️ ${row.patient_name} zrušil/a objednávku.`);
    }
    return new Response(null, { status: 303, headers: { Location: `${url.pathname}${url.search}`, 'Cache-Control': 'no-store' } });
  }

  // ---------- intranet ----------
  const view = (row) => ({
    id: row.id, patientName: row.patient_name, reason: row.reason, status: row.status, statusLabel: STATUS[row.status],
    slots: parse(row.slots).map((value) => ({ value, label: when(value), past: site().pragueToIso(value) <= nowIso() })),
    slot: row.slot ? when(row.slot) : '', handlerName: row.handler_name || '', reply: row.reply || '', createdAt: row.created_at, online: Boolean(row.contact_id),
  });

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/bookings')) return null;
    if (!env.DB) return fail('Úložiště zatím není na serveru nastavené.', 503);
    const input = request.method === 'GET' ? {} : await request.json().catch(() => ({}));
    let row = null;
    if (path === '/api/bookings/action') {
      row = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return fail('Objednávka nenalezena.', 404);
    }
    const departmentId = row?.department_id || String(url.searchParams.get('departmentId') || input.departmentId || '');
    if (!departmentId || !(await h.canViewDepartment(env, session, departmentId)) || !(await canHandle(env, session, departmentId))) return fail('Objednávky vyřizují jen lidé, které určil chief.', 403);
    const chief = await h.canEditDepartment(env, session, departmentId);

    if (path === '/api/bookings' && request.method === 'GET') {
      const [{ results }, settings, { results: members }] = await Promise.all([
        env.DB.prepare("SELECT * FROM bookings WHERE department_id = ?1 ORDER BY CASE WHEN status IN ('new', 'offered', 'confirmed') THEN 0 ELSE 1 END, created_at DESC LIMIT 150").bind(departmentId).all(),
        env.DB.prepare('SELECT enabled, handlers FROM booking_settings WHERE department_id = ?1').bind(departmentId).first(),
        env.DB.prepare('SELECT m.discord_id, m.full_name FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.department_id = ?1 ORDER BY m.full_name COLLATE NOCASE').bind(departmentId).all(),
      ]);
      return h.json({
        ok: true, bookings: (results || []).map(view), enabled: Boolean(settings?.enabled), canManage: chief,
        handlers: chief ? parse(settings?.handlers) : [], members: chief ? (members || []).map((m) => ({ id: String(m.discord_id), name: m.full_name })) : [],
      });
    }
    if (request.method !== 'POST') return fail('Neznámý požadavek.', 404);

    if (path === '/api/bookings/settings') {
      if (!chief) return fail('Nastavení objednávání mění chief oddělení.', 403);
      const handlers = (Array.isArray(input.handlers) ? input.handlers : []).map(String).slice(0, 50);
      await env.DB.prepare(`INSERT INTO booking_settings (department_id, enabled, handlers, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4, ?5)
        ON CONFLICT(department_id) DO UPDATE SET enabled = ?2, handlers = ?3, updated_at = ?4, updated_by_name = ?5`)
        .bind(departmentId, input.enabled === true ? 1 : 0, JSON.stringify(handlers), nowIso(), session.displayName || null).run();
      await h.logActivity(env, session, 'bookings.settings', `${departmentId}: ${input.enabled === true ? 'zapnuto' : 'vypnuto'}, vyřizují ${handlers.length || 'chief'}`, { departmentId });
      return h.json({ ok: true });
    }

    if (path !== '/api/bookings/action') return fail('Neznámý požadavek.', 404);
    const me = { id: String(session.sub), name: await h.issuerName(env, session) };
    const action = String(input.action || '');
    const reply = line(input.reply, 300);
    const open = ['new', 'offered', 'confirmed'].includes(row.status);
    if (action === 'confirm') {
      const slot = parse(row.slots)[Number(input.slot)];
      if (!slot || row.status !== 'new') return fail('Tenhle termín potvrdit nejde.');
      if (site().pragueToIso(slot) <= nowIso()) return fail('Tenhle termín už proběhl, navrhněte jiný.');
      if (!(await confirm(env, row, slot, me))) return fail('Objednávku už někdo vyřídil.');
      await tellPatient(env, row, `Termín potvrzen: **${when(slot)}** (${me.name}).`);
    } else if (action === 'offer') {
      const slot = String(input.slot || '');
      const bad = slotError(slot);
      if (bad) return fail(bad);
      if (!open) return fail('Objednávka už je uzavřená.');
      await removeEvent(env, row);
      await env.DB.prepare("UPDATE bookings SET status = 'offered', slot = ?2, handler_id = ?3, handler_name = ?4, event_id = NULL, reply = ?5, updated_at = ?6 WHERE id = ?1").bind(row.id, slot, me.id, me.name, reply || null, nowIso()).run();
      await tellPatient(env, row, `Navrhujeme jiný termín: **${when(slot)}**. Potvrďte ho prosím na stránce se stavem.${reply ? `\n${reply}` : ''}`);
    } else if (action === 'reject') {
      if (!open) return fail('Objednávka už je uzavřená.');
      if (reply.length < 3) return fail('Napište pacientovi důvod.');
      await removeEvent(env, row);
      await env.DB.prepare("UPDATE bookings SET status = 'rejected', handler_name = ?2, event_id = NULL, reply = ?3, updated_at = ?4 WHERE id = ?1").bind(row.id, me.name, reply, nowIso()).run();
      await tellPatient(env, row, `Objednávku jsme bohužel nemohli přijmout: ${reply}`);
    } else if (action === 'done' || action === 'noshow') {
      if (row.status !== 'confirmed') return fail('Tohle jde jen u potvrzeného termínu.');
      await env.DB.prepare('UPDATE bookings SET status = ?2, updated_at = ?3 WHERE id = ?1').bind(row.id, action, nowIso()).run();
    } else return fail('Neznámý požadavek.', 404);
    await h.logActivity(env, session, `bookings.${action}`, `${row.patient_name} (${row.code})`, { id: row.id });
    return h.json({ ok: true });
  }

  return { route, page, post, findByCode, statusBlock, postStatus, openDepartments, handlerIds };
}
