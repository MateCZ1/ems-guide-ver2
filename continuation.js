// Dotaz na pokračování (dopis vedení jednomu zaměstnanci kvůli delší neaktivitě).
//   • vedení (admin a výš) pošle z Personálu formální dopis jednomu člověku,
//   • ten ho dostane soukromou zprávou na Discord (tlačítka Ano / Ne) a na web (pruh nahoře + #letter/<id>),
//   • lhůta 3 dny; den před koncem připomínka, po lhůtě se bere jako NE,
//   • NE nebo bez odpovědi → položka ve frontě Ke schválení (Propustit / Ponechat); nikdo se nepropouští sám,
//   • jeden otevřený dopis na člověka; nevyřízený dopis jde stáhnout.

import { nextDocNumber } from './doc-numbers.js';

const DEADLINE_HOURS = 72;
const REMIND_BEFORE_HOURS = 24;
const PREFIX = 'letter:';
const ANSWER_LABEL = { yes: 'Pokračuje', no: 'Končí', expired: 'Nevyjádřil/a se' };

export function createContinuation(h) {
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const esc = h.escapeHtml;
  const czDate = (iso) => new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(iso));
  const czWhen = (iso) => new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

  // the answer as it stands right now: an unanswered letter past its deadline counts as NO
  // while the web is paused the deadline clock stands still at the moment the pause began
  let pausedSince = null;
  const syncClock = async (env) => { pausedSince = (await h.pauseSetting?.(env).catch(() => null))?.since || null; };
  const clockIso = () => pausedSince || nowIso();
  const answerOf = (row, at = clockIso()) => row.answer || (!row.cancelled_at && row.deadline <= at ? 'expired' : null);
  const isOpen = (row, at = clockIso()) => !row.cancelled_at && !answerOf(row, at);
  const female = (row) => row.salutation === 'f';
  const a = (row, base) => `${base}${female(row) ? 'a' : ''}`;

  function letterJson(row, { withAdmin = false } = {}) {
    const answer = answerOf(row);
    return {
      id: row.id, number: row.number, discordId: row.discord_id, memberName: row.member_name, callsign: row.member_callsign || '',
      createdAt: row.created_at, createdByName: row.created_by_name || '', deadline: row.deadline,
      answer, answerLabel: answer ? ANSWER_LABEL[answer] : (row.cancelled_at ? 'Staženo' : 'Čeká na odpověď'),
      answerNote: row.answer_note || '', answeredAt: row.answered_at || (answer === 'expired' ? row.deadline : null), answeredVia: row.answered_via || '',
      cancelledAt: row.cancelled_at || null, cancelledByName: row.cancelled_by_name || '',
      open: isOpen(row),
      ...(withAdmin ? {
        dmOk: row.dm_status === 'sent', dmError: row.dm_error || '', note: row.note || '', salutation: row.salutation,
        resolution: row.resolution || null, resolvedAt: row.resolved_at || null, resolvedByName: row.resolved_by_name || '',
        waitsForLeadership: Boolean(['no', 'expired'].includes(answer) && !row.resolution),
      } : {}),
    };
  }

  // ---------- the letter as a sheet of paper ----------
  function sheetHtml(row, { admin = false } = {}) {
    const answer = answerOf(row);
    const lastDuty = row.last_duty_at
      ? `naposledy jste ${a(row, 'byl')} ve službě dne ${czDate(row.last_duty_at)}`
      : 'v systému nemáme záznam o Vaší službě';
    const note = String(row.note || '').trim();
    // HTML, each part already escaped
    const paragraphs = [
      esc(`vedení Emergency Medical Services eviduje Vaši delší neaktivitu ve službě – ${lastDuty}. Z tohoto důvodu Vás žádáme o vyjádření, zda máte zájem v pracovním poměru u EMS nadále pokračovat.`),
      ...note.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean).map((part) => esc(part).replace(/\n/g, '<br>')),
      `Svou odpověď prosím potvrďte tlačítkem pod tímto dopisem, a to <b>nejpozději do ${esc(czWhen(row.deadline))}</b>. Pokud se v uvedené lhůtě nevyjádříte, bude to považováno za odpověď <b>NE</b> a Váš pracovní poměr u EMS bude ukončen.`,
      'Děkujeme Vám za dosavadní práci a těšíme se na Vaši odpověď.',
    ];
    const reply = answer === 'yes'
      ? `<b>${esc(a(row, 'Vyjádřil'))} se: POKRAČUJE</b> v pracovním poměru · ${esc(czWhen(row.answered_at))}`
      : answer === 'no'
        ? `<b>${esc(a(row, 'Vyjádřil'))} se: KONČÍ</b> pracovní poměr · ${esc(czWhen(row.answered_at))}`
        : answer === 'expired'
          ? `<b>V lhůtě se ${esc(a(row, 'nevyjádřil'))}</b> – bráno jako odpověď NE · lhůta uplynula ${esc(czWhen(row.deadline))}`
          : '';
    const resolved = admin && row.resolution
      ? `<br>Vyřízeno vedením: <b>${row.resolution === 'offboarded' ? 'pracovní poměr ukončen' : 'ponechán/a v EMS'}</b> · ${esc(row.resolved_by_name || 'vedení')}, ${esc(czWhen(row.resolved_at))}`
      : '';
    return `<article class="ct-paper lt-paper${row.cancelled_at ? ' void' : ''}" data-doc="Dopis">
    ${row.cancelled_at ? `<div class="ct-void" role="note">DOPIS STAŽEN</div>` : ''}
    <div class="ct-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Emergency Medical Services · Los Santos</small></div><div class="ct-num">Číslo dopisu<b>${esc(row.number || 'SAMS-DV-…')}</b></div></div>
    <div class="lt-head">
      <div class="lt-to"><span>Adresát</span><b>${esc(row.member_name)}</b>${row.member_callsign ? `<small>Služební číslo ${esc(row.member_callsign)}</small>` : ''}<small>Emergency Medical Services</small></div>
      <div class="lt-date">V Los Santos dne ${esc(czDate(row.created_at))}</div>
    </div>
    <p class="lt-subject"><span>Věc:</span> Dotaz na pokračování pracovního poměru</p>
    <div class="ct-body lt-body">
      <p>${female(row) ? 'Vážená paní' : 'Vážený pane'},</p>
      ${paragraphs.map((html) => `<p>${html}</p>`).join('')}
      <p class="lt-regards">S pozdravem</p>
    </div>
    <div class="ct-signs lt-signs"><div></div>
      <div class="ct-sign">
        <div class="ct-line"><span class="ct-sig">${esc(h.signatureSurname(row.created_by_name))}</span>${h.SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${esc(row.created_by_name || 'Vedení EMS')}</b><span>za vedení Emergency Medical Services</span></div>
      </div>
    </div>
    <div class="ct-foot"><span>Dopis č. ${esc(row.number || '')}</span><span>Vedeno elektronicky v systému San Andreas Medical Services</span></div>
    ${reply || resolved ? `<div class="ct-current lt-reply${answer === 'yes' ? ' ok' : answer ? ' ct-ending' : ''}">${reply}${resolved}</div>` : ''}
  </article>`;
  }

  // ---------- the Discord message ----------
  const dmText = (row, env) => [
    `📨 **Dopis od vedení EMS — Dotaz na pokračování pracovního poměru** (č. j. ${row.number})`,
    '',
    `Vedení eviduje tvou delší neaktivitu ve službě${row.last_duty_at ? ` (naposledy ${czDate(row.last_duty_at)})` : ''}. Chceš u EMS pokračovat?`,
    `Odpověz tlačítkem **nejpozději do ${czWhen(row.deadline)}**. **Bez odpovědi do té doby se to bere jako NE** a pracovní poměr bude ukončen.`,
    '',
    `Celý dopis: ${h.siteLink(env, `letter/${row.id}`)}`,
  ].join('\n');
  const dmButtons = (row) => [{ type: 1, components: [
    { type: 2, style: 3, label: 'Ano, pokračuji', custom_id: `${PREFIX}yes:${row.id}` },
    { type: 2, style: 4, label: 'Ne, končím', custom_id: `${PREFIX}no:${row.id}` },
  ] }];

  async function lastDutyAt(env, discordId) {
    const row = await env.DB.prepare('SELECT MAX(started_at) AS at FROM duty_shifts WHERE discord_id = ?1').bind(discordId).first().catch(() => null);
    return row?.at || null;
  }

  // ---------- leadership: what a person's panel in Personál shows ----------
  async function personInfo(env, session, discordId) {
    const member = await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(discordId).first();
    if (!member) return h.json({ ok: false, error: 'Tenhle člověk mezi zaměstnanci není.' }, 404);
    const today = h.pragueDate();
    const [{ results }, last, onLeave, suspension] = await Promise.all([
      env.DB.prepare('SELECT * FROM continuation_letters WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 10').bind(discordId).all(),
      lastDutyAt(env, discordId),
      h.membersOnLeave(env, today, today),
      h.activeSuspension(env, discordId).catch(() => null),
    ]);
    return h.json({
      ok: true,
      member: { discordId, name: member.full_name, callsign: `${member.tag}-${member.number}` },
      lastDutyAt: last, onLeave: onLeave.has(discordId), suspended: Boolean(suspension),
      letters: (results || []).map((row) => letterJson(row, { withAdmin: true })),
      deadlineHours: DEADLINE_HOURS,
    });
  }

  function draftRow(session, member, body, last) {
    const created = nowIso();
    return {
      id: crypto.randomUUID(), number: '', discord_id: member.discord_id, member_name: member.full_name, member_callsign: `${member.tag}-${member.number}`,
      salutation: body?.salutation === 'f' ? 'f' : 'm', note: String(body?.note ?? '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1200),
      last_duty_at: last, created_by_id: session.sub, created_by_name: session.displayName || null, created_at: created,
      deadline: new Date(Date.parse(created) + DEADLINE_HOURS * 3600e3).toISOString(),
    };
  }

  async function loadTarget(env, session, body) {
    const discordId = String(body?.discordId || '').trim();
    if (!discordId) return { error: h.json({ ok: false, error: 'Chybí zaměstnanec.' }, 400) };
    if (discordId === session.sub) return { error: h.json({ ok: false, error: 'Sám sobě dopis neposíláš.' }, 400) };
    if (!['m', 'f'].includes(body?.salutation)) return { error: h.json({ ok: false, error: 'Vyber oslovení (pan / paní).' }, 400) };
    const member = await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(discordId).first();
    if (!member) return { error: h.json({ ok: false, error: 'Tenhle člověk mezi zaměstnanci není.' }, 404) };
    return { member };
  }

  async function preview(request, env, session) {
    const body = await h.readBody(request);
    const { member, error } = await loadTarget(env, session, body);
    if (error) return error;
    const row = draftRow(session, member, body, await lastDutyAt(env, member.discord_id));
    return h.json({ ok: true, html: sheetHtml(row) });
  }

  async function send(request, env, session) {
    const body = await h.readBody(request);
    const { member, error } = await loadTarget(env, session, body);
    if (error) return error;
    const open = await env.DB.prepare('SELECT * FROM continuation_letters WHERE discord_id = ?1 AND cancelled_at IS NULL AND answer IS NULL AND deadline > ?2 LIMIT 1').bind(member.discord_id, clockIso()).first();
    if (open) return h.json({ ok: false, error: `${member.full_name} už má otevřený dotaz (${open.number}) s lhůtou do ${czWhen(open.deadline)}.` }, 409);
    const row = draftRow(session, member, body, await lastDutyAt(env, member.discord_id));
    const prefix = `SAMS-DV-${h.pragueDate().slice(0, 4)}-`;
    for (let attempt = 0; attempt < 4 && !row.number; attempt += 1) {
      const candidate = await nextDocNumber(env, 'continuation_letters', prefix);
      try {
        await env.DB.prepare(
          `INSERT INTO continuation_letters (id, number, discord_id, member_name, member_callsign, salutation, note, last_duty_at, created_by_id, created_by_name, created_at, deadline)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`
        ).bind(row.id, candidate, row.discord_id, row.member_name, row.member_callsign, row.salutation, row.note || null, row.last_duty_at, row.created_by_id, row.created_by_name, row.created_at, row.deadline).run();
        row.number = candidate;
      } catch (insertError) {
        if (!/UNIQUE/i.test(String(insertError?.message || insertError))) throw insertError;
      }
    }
    if (!row.number) return h.json({ ok: false, error: 'Číslo dopisu se nepodařilo přidělit, zkus to znovu.' }, 500);
    const dm = await h.sendDiscordDm(env, row.discord_id, dmText(row, env), dmButtons(row));
    await env.DB.prepare('UPDATE continuation_letters SET dm_status = ?2, dm_error = ?3 WHERE id = ?1').bind(row.id, dm.ok ? 'sent' : 'failed', dm.ok ? null : String(dm.error || 'neznámá chyba').slice(0, 200)).run();
    await h.notify(env, row.discord_id, 'continuation_letter', `📨 Dopis od vedení: odpověz do ${czWhen(row.deadline)}, jestli chceš u EMS pokračovat.`, `letter/${row.id}`);
    await h.logActivity(env, session, 'continuation.send', `${row.member_callsign} ${row.member_name} (${row.number})`, { id: row.id });
    return h.json({ ok: true, id: row.id, number: row.number, dm: dm.ok ? { ok: true } : { ok: false, error: dm.error || '' } });
  }

  async function cancel(request, env, session) {
    const body = await h.readBody(request);
    const row = await env.DB.prepare('SELECT * FROM continuation_letters WHERE id = ?1').bind(String(body?.id || '')).first();
    if (!row) return h.json({ ok: false, error: 'Dopis nenalezen.' }, 404);
    if (!isOpen(row)) return h.json({ ok: false, error: 'Stáhnout jde jen dopis, na který ještě nikdo neodpověděl a nevypršel.' }, 409);
    const at = nowIso();
    const done = await env.DB.prepare('UPDATE continuation_letters SET cancelled_at = ?2, cancelled_by_name = ?3 WHERE id = ?1 AND cancelled_at IS NULL AND answer IS NULL').bind(row.id, at, session.displayName || null).run();
    if (!done?.meta?.changes) return h.json({ ok: false, error: 'Mezitím na dopis někdo odpověděl.' }, 409);
    await h.sendDiscordDm(env, row.discord_id, `ℹ️ Vedení **stáhlo dopis ${row.number}** (dotaz na pokračování). Nemusíš na něj odpovídat.`);
    await h.logActivity(env, session, 'continuation.cancel', `${row.member_callsign} ${row.member_name} (${row.number})`, { id: row.id });
    return h.json({ ok: true });
  }

  async function listAll(env) {
    const [{ results }, { results: people }] = await Promise.all([
      env.DB.prepare('SELECT * FROM continuation_letters ORDER BY created_at DESC LIMIT 200').all(),
      env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name').all(),
    ]);
    return h.json({
      ok: true, letters: (results || []).map((row) => letterJson(row, { withAdmin: true })),
      people: (people || []).map((m) => ({ discordId: String(m.discord_id), name: `${m.tag}-${m.number} ${m.full_name}` })),
    });
  }

  // ---------- the employee: reading and answering ----------
  async function getLetter(env, session, id) {
    const row = await env.DB.prepare('SELECT * FROM continuation_letters WHERE id = ?1').bind(id).first();
    const admin = h.isAdmin(session);
    if (!row || (row.discord_id !== session.sub && !admin)) return h.json({ ok: false, error: 'Dopis nenalezen.' }, 404);
    return h.json({ ok: true, letter: letterJson(row, { withAdmin: admin }), mine: row.discord_id === session.sub, canAnswer: row.discord_id === session.sub && isOpen(row), html: sheetHtml(row, { admin }) });
  }

  async function tellLeadership(env, row, answer, note) {
    const label = `${row.member_callsign} ${row.member_name}`;
    const text = answer === 'yes'
      ? `✅ ${label} odpověděl/a na dotaz ${row.number}: **pokračuje** v EMS.${note ? ` Poznámka: „${note}“` : ''}`
      : answer === 'no'
        ? `🚪 ${label} odpověděl/a na dotaz ${row.number}: **končí** v EMS.${note ? ` Důvod: „${note}“` : ''} Propuštění čeká v Ke schválení.`
        : `⌛ ${label} se do konce lhůty nevyjádřil/a k dotazu ${row.number} — bráno jako NE. Propuštění čeká v Ke schválení.`;
    const link = answer === 'yes' ? `letter/${row.id}` : 'admin/approvals';
    const admins = await h.adminDiscordIds(env).catch(() => []);
    for (const adminId of admins) await h.notify(env, adminId, 'continuation_answer', text, link);
    await h.botNotify(env, 'continuation_answer', admins, `${text}\n${h.siteLink(env, link)}`);
  }

  // shared by the web and the Discord buttons
  async function recordAnswer(env, id, discordId, answer, note, via) {
    const row = await env.DB.prepare('SELECT * FROM continuation_letters WHERE id = ?1').bind(id).first();
    if (!row || row.discord_id !== discordId) return { error: 'Dopis nenalezen.', status: 404 };
    if (row.cancelled_at) return { error: 'Vedení tenhle dopis stáhlo, odpovídat na něj nemusíš.', status: 409 };
    const current = answerOf(row);
    if (current === 'expired') return { error: 'Lhůta na odpověď už uplynula — bere se jako NE. Kdyby šlo o omyl, napiš vedení.', status: 409 };
    if (current) return { error: `Už jsi ${current === 'yes' ? 'odpověděl/a, že pokračuješ' : 'odpověděl/a, že končíš'}.`, status: 409, row };
    const at = nowIso();
    const done = await env.DB.prepare('UPDATE continuation_letters SET answer = ?2, answer_note = ?3, answered_at = ?4, answered_via = ?5 WHERE id = ?1 AND answer IS NULL AND cancelled_at IS NULL')
      .bind(row.id, answer, note || null, at, via).run();
    if (!done?.meta?.changes) return { error: 'Na dopis už bylo odpovězeno.', status: 409 };
    await tellLeadership(env, row, answer, note);
    await h.logActivity(env, { sub: discordId, displayName: row.member_name }, `continuation.${answer}`, `${row.member_callsign} ${row.member_name} (${row.number})${note ? ` — ${note}` : ''}`, { id: row.id, via });
    return { row: { ...row, answer, answer_note: note || null, answered_at: at, answered_via: via } };
  }

  async function answerFromWeb(request, env, session) {
    const body = await h.readBody(request);
    const answer = body?.answer === 'yes' ? 'yes' : body?.answer === 'no' ? 'no' : '';
    if (!answer) return h.json({ ok: false, error: 'Vyber Ano, nebo Ne.' }, 400);
    const result = await recordAnswer(env, String(body?.id || ''), session.sub, answer, line(body?.note, 300), 'web');
    if (result.error) return h.json({ ok: false, error: result.error }, result.status);
    return h.json({ ok: true, answer, html: sheetHtml(result.row) });
  }

  async function pendingFor(env, session) {
    await syncClock(env);
    const { results } = await env.DB.prepare('SELECT id, number, deadline FROM continuation_letters WHERE discord_id = ?1 AND cancelled_at IS NULL AND answer IS NULL AND deadline > ?2 ORDER BY created_at DESC').bind(session.sub, clockIso()).all().catch(() => ({ results: [] }));
    return (results || []).map((row) => ({ id: row.id, number: row.number, deadline: row.deadline }));
  }

  // ---------- Ke schválení: a NO or no answer waits for leadership ----------
  async function approvalItems(env) {
    await syncClock(env);
    const { results } = await env.DB.prepare(
      `SELECT * FROM continuation_letters WHERE cancelled_at IS NULL AND resolution IS NULL
         AND (answer = 'no' OR (answer IS NULL AND deadline <= ?1)) ORDER BY deadline ASC LIMIT 50`
    ).bind(clockIso()).all().catch(() => ({ results: [] }));
    return (results || []).map((row) => {
      const answer = answerOf(row);
      return {
        kind: 'letter', id: row.id, at: row.answered_at || row.deadline,
        title: `${row.member_callsign} ${row.member_name} · ${answer === 'no' ? 'chce skončit' : 'nevyjádřil/a se do lhůty'}`,
        sub: answer === 'no' ? `Dotaz ${row.number}${row.answer_note ? ` · „${row.answer_note}“` : ' · bez udaného důvodu'}` : `Dotaz ${row.number} · lhůta uplynula ${czWhen(row.deadline)} — bráno jako NE`,
        letter: `letter/${row.id}`, actions: ['offboard', 'keep'],
      };
    });
  }

  async function resolve(request, env, session) {
    const body = await h.readBody(request);
    const resolution = body?.resolution === 'offboard' ? 'offboarded' : body?.resolution === 'keep' ? 'kept' : '';
    if (!resolution) return h.json({ ok: false, error: 'Neznámé rozhodnutí.' }, 400);
    const row = await env.DB.prepare('SELECT * FROM continuation_letters WHERE id = ?1').bind(String(body?.id || '')).first();
    if (!row || row.cancelled_at) return h.json({ ok: false, error: 'Dopis nenalezen.' }, 404);
    const answer = answerOf(row);
    if (!['no', 'expired'].includes(answer)) return h.json({ ok: false, error: 'Rozhoduje se jen o dopisech s odpovědí NE nebo bez odpovědi.' }, 409);
    if (row.resolution) return h.json({ ok: false, error: 'Už je vyřízeno.' }, 409);
    let offboard = null;
    if (resolution === 'offboarded') {
      const reason = answer === 'no' ? `Dotaz na pokračování ${row.number}: odpověděl/a NE` : `Dotaz na pokračování ${row.number}: bez odpovědi ve lhůtě`;
      offboard = await h.offboard(env, session, row.discord_id, reason);
      // already gone from the roster (left another way) — the letter is still settled
      if (!offboard.ok && offboard.status !== 404) return h.json({ ok: false, error: offboard.error || 'Ukončení se nepovedlo.' }, offboard.status || 500);
    }
    const at = nowIso();
    await env.DB.prepare('UPDATE continuation_letters SET resolution = ?2, resolved_at = ?3, resolved_by_name = ?4, answer = COALESCE(answer, ?5), answered_at = COALESCE(answered_at, deadline) WHERE id = ?1 AND resolution IS NULL')
      .bind(row.id, resolution, at, session.displayName || null, answer === 'expired' ? 'expired' : null).run();
    await h.logActivity(env, session, `continuation.${resolution === 'offboarded' ? 'offboard' : 'keep'}`, `${row.member_callsign} ${row.member_name} (${row.number})`, { id: row.id });
    return h.json({ ok: true, resolution, name: row.member_name, discord: offboard?.discord || null });
  }

  // ---------- hourly: a reminder a day before the end, and closing letters that ran out ----------
  async function hourly(env, now = new Date()) {
    const at = now.toISOString();
    const remindFrom = new Date(now.getTime() + REMIND_BEFORE_HOURS * 3600e3).toISOString();
    const { results: due } = await env.DB.prepare(
      'SELECT * FROM continuation_letters WHERE cancelled_at IS NULL AND answer IS NULL AND reminded_at IS NULL AND deadline > ?1 AND deadline <= ?2 LIMIT 20'
    ).bind(at, remindFrom).all();
    for (const row of due || []) {
      const claimed = await env.DB.prepare('UPDATE continuation_letters SET reminded_at = ?2 WHERE id = ?1 AND reminded_at IS NULL').bind(row.id, at).run();
      if (!claimed?.meta?.changes) continue;
      await h.sendDiscordDm(env, row.discord_id, `⏰ **Připomínka:** na dopis vedení ${row.number} (dotaz na pokračování) jsi ještě neodpověděl/a. Lhůta končí **${czWhen(row.deadline)}** — bez odpovědi se to bere jako NE.\n${h.siteLink(env, `letter/${row.id}`)}`, dmButtons(row));
      await h.notify(env, row.discord_id, 'continuation_letter', `⏰ Dopis od vedení čeká na odpověď — lhůta končí ${czWhen(row.deadline)}.`, `letter/${row.id}`);
    }
    const { results: expired } = await env.DB.prepare(
      'SELECT * FROM continuation_letters WHERE cancelled_at IS NULL AND answer IS NULL AND deadline <= ?1 LIMIT 20'
    ).bind(at).all();
    for (const row of expired || []) {
      const claimed = await env.DB.prepare("UPDATE continuation_letters SET answer = 'expired', answered_at = deadline WHERE id = ?1 AND answer IS NULL").bind(row.id).run();
      if (!claimed?.meta?.changes) continue;
      await tellLeadership(env, row, 'expired', '');
      await h.sendDiscordDm(env, row.discord_id, `⌛ Lhůta na odpověď na dopis vedení ${row.number} uplynula — bere se jako NE. O ukončení rozhodne vedení; kdyby šlo o omyl, napiš mu co nejdřív.`);
    }
  }

  // ---------- the Discord buttons in the DM ----------
  const isLetterInteraction = (customId) => customId.startsWith(PREFIX);
  async function interaction(env, data) {
    await syncClock(env);
    const whisper = (content) => ({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } });
    const customId = String(data.data?.custom_id || '');
    const userId = String(data.member?.user?.id || data.user?.id || '');
    const [, kind, id] = customId.split(':');
    if (!env.DB || !userId) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');
    const row = id ? await env.DB.prepare('SELECT * FROM continuation_letters WHERE id = ?1').bind(id).first() : null;
    if (!row || row.discord_id !== userId) return whisper('Tenhle dopis už neplatí.');
    // "Ne, končím" first asks in a small form (with an optional reason) — a misclick costs nothing
    if (data.type === 3 && kind === 'no') {
      if (!isOpen(row)) return whisper(row.cancelled_at ? 'Vedení tenhle dopis stáhlo.' : 'Na tenhle dopis už je odpověď.');
      return { type: 9, data: { custom_id: `${PREFIX}noconfirm:${row.id}`, title: 'Opravdu u EMS končíš?', components: [{ type: 1, components: [
        { type: 4, custom_id: 'reason', style: 2, label: 'Důvod (nepovinné) — odesláním potvrdíš konec', placeholder: 'např. nemám teď čas hrát', required: false, max_length: 300 },
      ] }] } };
    }
    let answer = '';
    let note = '';
    if (data.type === 3 && kind === 'yes') answer = 'yes';
    if (data.type === 5 && kind === 'noconfirm') {
      answer = 'no';
      note = line(data.data?.components?.[0]?.components?.[0]?.value, 300);
    }
    if (!answer) return whisper('Tohle tlačítko už nefunguje.');
    const result = await recordAnswer(env, row.id, userId, answer, note, 'discord');
    const base = String(data.message?.content || '');
    const done = (text) => (base ? { type: 7, data: { content: `${base}\n\n${text}`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } } : whisper(text));
    if (result.error) return done(`ℹ️ ${result.error}`);
    return done(answer === 'yes' ? '✅ **Díky, odpověděl/a jsi: pokračuji.** Vedení to ví.' : '🚪 **Odpověděl/a jsi: končím.** Vedení to ví a ukončení vyřídí. Díky za dosavadní práci.');
  }

  // ---------- routes ----------
  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/letters') && !path.startsWith('/api/admin/letters')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    await syncClock(env);
    if (path === '/api/letters/answer' && request.method === 'POST') return answerFromWeb(request, env, session);
    const own = path.match(/^\/api\/letters\/([\w-]{8,64})$/);
    if (own && request.method === 'GET') return getLetter(env, session, own[1]);
    if (!path.startsWith('/api/admin/letters')) return null;
    if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
    if (path === '/api/admin/letters' && request.method === 'GET') {
      const discordId = url.searchParams.get('discordId');
      return discordId ? personInfo(env, session, discordId) : listAll(env);
    }
    if (path === '/api/admin/letters' && request.method === 'POST') return send(request, env, session);
    if (path === '/api/admin/letters/preview' && request.method === 'POST') return preview(request, env, session);
    if (path === '/api/admin/letters/cancel' && request.method === 'POST') return cancel(request, env, session);
    if (path === '/api/admin/letters/resolve' && request.method === 'POST') return resolve(request, env, session);
    return null;
  }

  return { route, pendingFor, approvalItems, hourly, isLetterInteraction, interaction, sheetHtml, answerOf };
}
