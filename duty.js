// Zápis do služby — clock in / clock out from the web (top bar) or Discord
// buttons. People forget to clock out, so:
//   • after `checkHours` without a sign of life the bot asks "still on duty?"
//     (DM with buttons + a prompt on the web),
//   • no answer within `replyMinutes` → the shift ends at the last
//     confirmation and waits for leadership approval (doesn't count until then),
//   • no shift is longer than `maxHours` (ends on its own, also needs approval),
//   • everyone may shorten their own last shift within 24 h ("I ended earlier").
// Shift hours per period (`periodDays`, from `periodStart`) are the base of the
// bonus calculation: hours × rate, optionally × the rank's coefficient. On top of
// that every medical report issued in the period pays `recordRate` to whoever
// issued it and to every doctor who took part (the same amount each), and every
// call report (Zápis výjezdu) pays `callRate` to its author and each crew member.
// A department record (Záznamy oddělení) whose kind a super admin gave a bonus
// pays that amount to its author (the amount is stored on the record when written).

export const DUTY_DEFAULTS = {
  checkHours: 3,
  replyMinutes: 45,
  maxHours: 12,
  periodDays: 14,
  periodStart: '2026-10-19', // a Monday; periods run from here in steps of periodDays
  rate: 0,                   // $ per hour
  timeBands: [],             // [{ from: 'HH:MM', to: 'HH:MM', rate, days: [0..6] }] — hourly rate by time of day (Prague), Monday = 0
  recordRate: 0,             // $ per medical report, for the issuer and each doctor who took part
  callRate: 0,               // $ per call report (Zápis výjezdu), for the author and each crew member
  mode: 'time',              // 'time' | 'time_rank'
  rankCoef: {},              // { tag: coefficient } for 'time_rank'
  role: '',                  // Discord role "Ve službě" on the notification server
  panel: null,               // { channelId, messageId } — the Discord message with the buttons
};
const PREFIX = 'duty:';
const MINUTE = 60e3;
const HOUR = 3600e3;

export function createDuty(h) {
  const nowIso = () => new Date().toISOString();
  const pragueClock = (iso) => new Date(iso).toLocaleTimeString('cs-CZ', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit' });
  const pragueDay = (iso) => h.pragueDate(new Date(iso));
  const minutesBetween = (from, to) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / MINUTE));
  const hoursText = (minutes) => `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;

  // 'HH:MM' on the Prague clock → the latest such moment that isn't in the future
  function pragueClockToIso(hhmm, notBefore) {
    const m = String(hhmm || '').trim().match(/^(\d{1,2})[:.](\d{2})$/);
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    for (const back of [0, 1]) {
      const ymd = h.addDaysYmd(h.pragueDate(), -back);
      const [y, mo, d] = ymd.split('-').map(Number);
      const guess = Date.UTC(y, mo - 1, d, +m[1], +m[2]);
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
      const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
      const iso = new Date(guess - (shown - guess)).toISOString();
      if (iso <= nowIso() && (!notBefore || iso >= notBefore)) return iso;
    }
    return null;
  }

  // ---------- settings ----------
  async function loadSettings(env) {
    const row = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'duty_settings'").first().catch(() => null);
    let saved = {};
    try { saved = JSON.parse(row?.value || '{}') || {}; } catch { saved = {}; }
    return { ...DUTY_DEFAULTS, ...saved, rankCoef: { ...(saved.rankCoef || {}) } };
  }
  async function storeSettings(env, settings, who) {
    await env.DB.prepare(`INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('duty_settings', ?1, ?2, ?3)
      ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(JSON.stringify(settings), nowIso(), who || null).run();
  }

  // ---------- periods (for the bonus calculation) ----------
  function periodOf(settings, ymd) {
    const days = Math.max(1, Math.round(settings.periodDays) || 14);
    const anchor = Date.parse(`${settings.periodStart}T12:00:00Z`);
    const offset = Math.floor((Date.parse(`${ymd}T12:00:00Z`) - anchor) / (days * 86400e3));
    const start = h.addDaysYmd(settings.periodStart, offset * days);
    return { start, end: h.addDaysYmd(start, days - 1) };
  }

  // ---------- shift helpers ----------
  const memberOf = (env, discordId) => env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(String(discordId)).first();
  const memberLabel = (m) => (m ? `${m.tag}-${m.number} ${m.full_name}` : '');
  const openShiftOf = (env, discordId) => env.DB.prepare('SELECT * FROM duty_shifts WHERE discord_id = ?1 AND ended_at IS NULL ORDER BY started_at DESC LIMIT 1').bind(String(discordId)).first();
  // counted minutes: only finished shifts that don't wait for (or failed) approval
  const countedMinutes = (row) => (row.ended_at && (!row.review || row.review === 'approved') ? minutesBetween(row.started_at, row.ended_at) : 0);

  // ----- Sazba podle denní doby -----
  const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const cleanBands = (list) => list.slice(0, 12)
    .filter((band) => band && HHMM_RE.test(String(band.from)) && HHMM_RE.test(String(band.to)))
    .map((band) => ({ from: band.from, to: band.to, rate: Math.round(Math.min(1_000_000, Math.max(0, Number(band.rate) || 0))), days: [...new Set((Array.isArray(band.days) ? band.days : []).map(Number).filter((d) => d >= 0 && d <= 6))].sort() }))
    .filter((band) => band.days.length);
  // A band whose end is before its start runs over midnight (its days are the days it starts on).
  // Time outside every band pays the base rate; where bands overlap, the one higher in the list wins.
  const bandMinute = (hhmm) => { const [hh, mm] = String(hhmm).split(':').map(Number); return hh * 60 + mm; };
  function rateAt(bands, base, dow, minute) {
    for (const band of bands) {
      const from = bandMinute(band.from);
      const to = bandMinute(band.to);
      if (from < to) { if (minute >= from && minute < to && band.days.includes(dow)) return band.rate; }
      else if (from > to) {
        if (minute >= from && band.days.includes(dow)) return band.rate;
        if (minute < to && band.days.includes((dow + 6) % 7)) return band.rate;
      } else if (band.days.includes(dow)) return band.rate; // from = to: the whole day
    }
    return base;
  }
  const offsetCache = new Map();
  const pragueOffset = (t) => {
    const key = Math.floor(t / HOUR);
    if (!offsetCache.has(key)) {
      const probe = new Date(key * HOUR);
      offsetCache.set(key, Date.parse(probe.toLocaleString('en-US', { timeZone: 'Europe/Prague' })) - Date.parse(probe.toLocaleString('en-US', { timeZone: 'UTC' })));
    }
    return offsetCache.get(key);
  };
  // Prague midnight that starts ymd (epoch ms) — taken from the offset AT midnight, so the nights
  // the clocks change (a 23 h or 25 h day) start on time too
  const pragueMidnight = (ymd) => {
    const guess = Date.parse(`${ymd}T00:00:00Z`);
    return guess - pragueOffset(guess - pragueOffset(guess));
  };
  // the pay for the time [a, b) (epoch ms) at the hourly rates, before the rank coefficient,
  // with the minutes spent at each rate (for the breakdown in the bonus reason)
  function payBetween(settings, a, b) {
    const base = Number(settings.rate || 0);
    const bands = Array.isArray(settings.timeBands) ? settings.timeBands : [];
    if (b <= a) return { pay: 0, byRate: {} };
    if (!bands.length) { const m = (b - a) / MINUTE; return { pay: (m / 60) * base, byRate: { [base]: m } }; }
    const edges = [...new Set([0, 1440, ...bands.flatMap((band) => [bandMinute(band.from), bandMinute(band.to)])])].sort((x, y) => x - y);
    let t = a; let pay = 0; const byRate = {};
    while (t < b) {
      const local = new Date(t + pragueOffset(t));
      const minute = local.getUTCHours() * 60 + local.getUTCMinutes() + local.getUTCSeconds() / 60 + local.getUTCMilliseconds() / 60000;
      const dow = (local.getUTCDay() + 6) % 7;
      const next = edges.find((edge) => edge > minute + 1e-9) ?? 1440;
      // never step over the next full hour either, so a change of summer/winter time is caught
      const step = Math.min(b, t + (next - minute) * MINUTE, (Math.floor(t / HOUR) + 1) * HOUR);
      const rate = rateAt(bands, base, dow, Math.floor(minute + 1e-9));
      const m = (step - t) / MINUTE;
      pay += (m / 60) * rate;
      byRate[rate] = (byRate[rate] || 0) + m;
      t = step;
    }
    return { pay, byRate };
  }
  // the pay for a counted shift (ended and not waiting/rejected), before the rank coefficient
  const shiftPay = (settings, row) => (countedMinutes(row) ? payBetween(settings, Date.parse(row.started_at), Date.parse(row.ended_at)) : { pay: 0, byRate: {} });
  const mergeRates = (into, from) => { for (const [rate, m] of Object.entries(from)) into[rate] = (into[rate] || 0) + m; return into; };
  const shiftJson = (row) => ({
    id: row.id, discordId: row.discord_id, name: row.member_name || '', startedAt: row.started_at, endedAt: row.ended_at || null,
    lastConfirmedAt: row.last_confirmed_at, checkPending: Boolean(row.check_sent_at && !row.ended_at), endReason: row.end_reason || null,
    review: row.review || null, originalEndedAt: row.original_ended_at || null, editedBy: row.edited_by_name || '', reviewedBy: row.reviewed_by_name || '',
    minutes: row.ended_at ? minutesBetween(row.started_at, row.ended_at) : minutesBetween(row.started_at, nowIso()), counted: countedMinutes(row), source: row.source || 'web',
  });

  async function setDutyRole(env, discordId, on) {
    const settings = await loadSettings(env);
    if (!/^\d{5,25}$/.test(settings.role || '') || !h.botToken(env)) return;
    const config = await h.loadBotConfig(env);
    const result = await h.changeMemberRole(env, h.notifyGuildId(env, config), discordId, settings.role, on);
    if (!result.ok) console.error('duty role change failed:', result.error);
  }

  async function startShift(env, discordId, source) {
    const member = await memberOf(env, discordId);
    if (!member) return { error: 'Do služby se zapisují jen zaměstnanci s volačkou.' };
    if (await h.activeSuspension(env, discordId)) return { error: 'Máš suspendaci — do služby se teď zapsat nejde.' };
    if (await h.pauseSetting?.(env)) return { error: 'Provoz je pozastavený — do služby se teď nastoupit nedá.' };
    const open = await openShiftOf(env, discordId);
    if (open) return { error: 'Už jsi ve službě.', open: shiftJson(open) };
    const id = crypto.randomUUID();
    const at = nowIso();
    await env.DB.prepare('INSERT INTO duty_shifts (id, discord_id, member_name, started_at, last_confirmed_at, source, created_at) VALUES (?1, ?2, ?3, ?4, ?4, ?5, ?4)')
      .bind(id, String(discordId), memberLabel(member), at, source).run();
    await setDutyRole(env, discordId, true);
    return { shift: shiftJson({ id, discord_id: String(discordId), member_name: memberLabel(member), started_at: at, last_confirmed_at: at, source }) };
  }

  // review: NULL (counts) for a normal end, 'pending' when the system ended it
  async function endShift(env, row, { endedAt = nowIso(), reason = 'manual', review = null, by = null } = {}) {
    const end = endedAt < row.started_at ? row.started_at : endedAt;
    await env.DB.prepare('UPDATE duty_shifts SET ended_at = ?2, end_reason = ?3, review = ?4, check_sent_at = NULL, edited_by_name = COALESCE(?5, edited_by_name) WHERE id = ?1 AND ended_at IS NULL')
      .bind(row.id, end, reason, review, by).run();
    await setDutyRole(env, row.discord_id, false);
    return { ...row, ended_at: end, end_reason: reason, review };
  }

  // Pozastavený provoz: everyone still on duty goes off at the moment of the pause. A normal shift counts as is;
  // one waiting on an unanswered "still on duty?" check or already past maxHours ends the way the check would end it (needs approval).
  async function endAllForPause(env, at = nowIso()) {
    const { results } = await env.DB.prepare('SELECT * FROM duty_shifts WHERE ended_at IS NULL').all();
    const settings = (results || []).length ? await loadSettings(env) : null;
    for (const row of (results || [])) {
      const maxEnd = new Date(Date.parse(row.started_at) + settings.maxHours * HOUR).toISOString();
      if (maxEnd <= at) await endShift(env, row, { endedAt: maxEnd, reason: 'max', review: 'pending' });
      else if (row.check_sent_at) await endShift(env, row, { endedAt: row.last_confirmed_at || row.started_at, reason: 'pause', review: 'pending' });
      else await endShift(env, row, { endedAt: at, reason: 'pause' });
      await h.notify(env, row.discord_id, 'duty_check', '⏸️ Provoz byl pozastaven, tvoje služba se ukončila. Do obnovení provozu se do služby nastoupit nedá.', 'duty');
    }
    return (results || []).length;
  }

  const confirmShift = (env, row) => env.DB.prepare('UPDATE duty_shifts SET last_confirmed_at = ?2, check_sent_at = NULL WHERE id = ?1 AND ended_at IS NULL').bind(row.id, nowIso()).run();

  // ---------- the scheduled check (every 15 minutes) ----------
  function checkButtons(id) {
    return [{ type: 1, components: [
      { type: 2, style: 3, label: 'Ano, pokračuji', custom_id: `${PREFIX}yes:${id}` },
      { type: 2, style: 4, label: 'Ukončit službu', custom_id: `${PREFIX}end:${id}` },
      { type: 2, style: 2, label: 'Skončil/a jsem dřív…', custom_id: `${PREFIX}earlier:${id}` },
    ] }];
  }
  async function cron(env) {
    if (!env.DB) return;
    const settings = await loadSettings(env);
    const now = Date.now();
    const { results } = await env.DB.prepare('SELECT * FROM duty_shifts WHERE ended_at IS NULL ORDER BY started_at ASC LIMIT 60').all();
    for (const row of (results || [])) {
      try {
        const started = Date.parse(row.started_at);
        // the safety net: never longer than maxHours
        if (now - started >= settings.maxHours * HOUR) {
          const ended = await endShift(env, row, { endedAt: new Date(started + settings.maxHours * HOUR).toISOString(), reason: 'max', review: 'pending' });
          await tellEnded(env, ended, `Služba trvala ${settings.maxHours} hodin, proto se sama ukončila.`);
          continue;
        }
        if (row.check_sent_at) {
          // no answer in time → ends at the last confirmation, waits for approval
          if (now - Date.parse(row.check_sent_at) >= settings.replyMinutes * MINUTE) {
            const ended = await endShift(env, row, { endedAt: row.last_confirmed_at, reason: 'timeout', review: 'pending' });
            await tellEnded(env, ended, `Na otázku, jestli jsi pořád ve službě, nepřišla odpověď, proto se služba ukončila k ${pragueClock(row.last_confirmed_at)} (poslední potvrzení).`);
          }
          continue;
        }
        if (now - Date.parse(row.last_confirmed_at) >= settings.checkHours * HOUR) {
          await env.DB.prepare('UPDATE duty_shifts SET check_sent_at = ?2 WHERE id = ?1').bind(row.id, nowIso()).run();
          await h.notify(env, row.discord_id, 'duty_check', `⏱️ Jsi pořád ve službě? Potvrď to do ${settings.replyMinutes} minut, jinak se služba ukončí.`, 'duty');
          await h.sendDiscordDm(env, row.discord_id, [
            '⏱️ **Jsi pořád ve službě?**',
            `Ve službě jsi od ${pragueClock(row.started_at)}. Potvrď to prosím do ${settings.replyMinutes} minut — jinak se služba ukončí k ${pragueClock(row.last_confirmed_at)} a bude čekat na schválení vedením.`,
          ].join('\n'), checkButtons(row.id));
        }
      } catch (error) {
        console.error('duty check failed:', error?.message || error);
      }
    }
  }
  async function tellEnded(env, row, why) {
    await h.notify(env, row.discord_id, 'duty_check', `⏹️ ${why} Než se započítá, schválí ji vedení. Pokud jsi skončil/a dřív, uprav si konec v Moje → Služby.`, 'duty');
    await h.sendDiscordDm(env, row.discord_id, `⏹️ **Služba ukončena automaticky.** ${why}\nNež se započítá, schválí ji vedení. Pokud jsi skončil/a dřív, uprav si konec na webu v Moje → Služby.`);
  }

  // ---------- Discord buttons: the panel (start / stop) and the DM check ----------
  async function interaction(env, data) {
    const whisper = (content) => ({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } });
    const customId = String(data.data?.custom_id || '');
    const userId = String(data.member?.user?.id || data.user?.id || '');
    const [, kind, id] = customId.split(':');
    if (!env.DB || !userId) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');
    if (kind === 'start') {
      const result = await startShift(env, userId, 'discord');
      if (result.error) return whisper(result.open ? `Už jsi ve službě od ${pragueClock(result.open.startedAt)}.` : result.error);
      return whisper(`✅ **Jsi ve službě** od ${pragueClock(result.shift.startedAt)}. Až skončíš, klikni na „Ukončit službu“.`);
    }
    if (kind === 'stop') {
      const open = await openShiftOf(env, userId);
      if (!open) return whisper('Teď ve službě nejsi.');
      const ended = await endShift(env, open, { reason: 'discord' });
      return whisper(`⏹️ **Služba ukončena.** ${pragueClock(open.started_at)}–${pragueClock(ended.ended_at)} (${hoursText(minutesBetween(open.started_at, ended.ended_at))}).`);
    }
    // the DM check
    const row = id ? await env.DB.prepare('SELECT * FROM duty_shifts WHERE id = ?1').bind(id).first() : null;
    if (!row || row.discord_id !== userId) return whisper('Tahle otázka už neplatí.');
    const base = String(data.message?.content || '');
    const done = (line) => ({ type: 7, data: { content: `${base}\n\n${line}`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } });
    if (row.ended_at) return done(`Služba už je ukončená (${pragueClock(row.ended_at)}).`);
    if (kind === 'yes') { await confirmShift(env, row); return done('✅ **Díky, pokračuješ ve službě.**'); }
    if (kind === 'end') {
      const ended = await endShift(env, row, { reason: 'discord' });
      return done(`⏹️ **Služba ukončena** v ${pragueClock(ended.ended_at)} (${hoursText(minutesBetween(row.started_at, ended.ended_at))}).`);
    }
    if (kind === 'earlier') {
      return { type: 9, data: { custom_id: `${PREFIX}time:${row.id}`, title: 'Kdy jsi skončil/a?', components: [{ type: 1, components: [
        { type: 4, custom_id: 'time', style: 1, label: 'Čas konce (HH:MM)', placeholder: 'např. 21:30', min_length: 4, max_length: 5, required: true },
      ] }] } };
    }
    if (kind === 'time') {
      const at = pragueClockToIso(data.data?.components?.[0]?.components?.[0]?.value, row.started_at);
      if (!at) return whisper(`Tenhle čas nesedí — musí být mezi začátkem služby (${pragueClock(row.started_at)}) a teď.`);
      const ended = await endShift(env, row, { endedAt: at, reason: 'earlier' });
      return done(`⏹️ **Služba ukončena** k ${pragueClock(ended.ended_at)} (${hoursText(minutesBetween(row.started_at, ended.ended_at))}).`);
    }
    return whisper('Tohle tlačítko už nefunguje.');
  }
  const isDutyInteraction = (customId) => String(customId || '').startsWith(PREFIX);

  async function postPanel(env, settings, channelId) {
    const message = {
      content: '🚑 **Zápis do služby**\nKdyž nastupuješ do služby, klikni na **Nastoupit**. Až končíš, klikni na **Ukončit**. Hodiny se počítají do prémií.\nKaždé 3 hodiny se tě bot zeptá, jestli jsi pořád ve službě.'.replace('3 hodiny', `${settings.checkHours} ${settings.checkHours === 1 ? 'hodinu' : settings.checkHours < 5 ? 'hodiny' : 'hodin'}`),
      components: [{ type: 1, components: [
        { type: 2, style: 3, label: 'Nastoupit do služby', emoji: { name: '🟢' }, custom_id: `${PREFIX}start` },
        { type: 2, style: 4, label: 'Ukončit službu', emoji: { name: '⏹️' }, custom_id: `${PREFIX}stop` },
      ] }],
      allowed_mentions: { parse: [] },
    };
    const headers = { Authorization: `Bot ${h.botToken(env)}`, 'Content-Type': 'application/json' };
    const previous = settings.panel;
    let response = previous?.messageId && previous.channelId === channelId
      ? await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${previous.messageId}`, { method: 'PATCH', headers, body: JSON.stringify(message) })
      : null;
    if (!response?.ok) {
      response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, { method: 'POST', headers, body: JSON.stringify(message) });
      if (response.ok && previous?.messageId) await fetch(`https://discord.com/api/v10/channels/${previous.channelId}/messages/${previous.messageId}`, { method: 'DELETE', headers }).catch(() => null);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return { error: h.discordErrorText(response.status, error?.code) };
    }
    return { panel: { channelId, messageId: String((await response.json())?.id || previous?.messageId || '') } };
  }

  // ---------- bonus calculation for a period ----------
  async function periodSummary(env, settings, period) {
    const from = `${period.start}T00:00:00.000Z`;
    const to = `${h.addDaysYmd(period.end, 2)}T00:00:00.000Z`; // a little wider; filtered by the Prague day below
    const [{ results: shifts }, { results: members }, run, { results: reports }, { results: calls }, { results: deptRecords }] = await Promise.all([
      env.DB.prepare('SELECT * FROM duty_shifts WHERE started_at >= ?1 AND started_at < ?2 ORDER BY started_at ASC').bind(h.addDaysYmd(period.start, -1) + 'T00:00:00.000Z', to).all(),
      env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1').all(),
      // with the state of its government claim, when the run made one (gone = deleted since)
      env.DB.prepare('SELECT r.*, e.status AS gov_status FROM duty_bonus_runs r LEFT JOIN staff_expenses e ON e.id = r.gov_expense_id WHERE r.period_start = ?1').bind(period.start).first(),
      // medical reports (incl. the older operation reports, now part of them); cancelled ones don't count
      env.DB.prepare("SELECT issued_by_id, issued_by_name, fields_json, created_at FROM medical_records WHERE kind IN ('report', 'surgery') AND cancelled_at IS NULL AND bonus_excluded = 0 AND created_at >= ?1 AND created_at < ?2")
        .bind(h.addDaysYmd(period.start, -1) + 'T00:00:00.000Z', to).all().catch(() => ({ results: [] })),
      // call reports (not the XABCDE guide's records); cancelled ones don't count
      env.DB.prepare('SELECT author_id, author_name, team_json, created_at FROM call_reports WHERE cancelled_at IS NULL AND bonus_excluded = 0 AND created_at >= ?1 AND created_at < ?2')
        .bind(h.addDaysYmd(period.start, -1) + 'T00:00:00.000Z', to).all().catch(() => ({ results: [] })),
      // department records of a kind with a bonus (the amount as it was when written)
      env.DB.prepare('SELECT author_id, author_name, bonus_amount, created_at FROM dept_records WHERE bonus_amount > 0 AND cancelled_at IS NULL AND bonus_excluded = 0 AND created_at >= ?1 AND created_at < ?2')
        .bind(h.addDaysYmd(period.start, -1) + 'T00:00:00.000Z', to).all().catch(() => ({ results: [] })),
    ]);
    void from;
    const inPeriod = (shifts || []).filter((row) => { const day = pragueDay(row.started_at); return day >= period.start && day <= period.end; });
    const byMember = new Map();
    for (const row of inPeriod) {
      const entry = byMember.get(row.discord_id) || { discordId: row.discord_id, name: row.member_name || '', minutes: 0, shifts: 0, pending: 0, open: false };
      entry.minutes += countedMinutes(row);
      const paid = shiftPay(settings, row);
      entry.dutyPay = (entry.dutyPay || 0) + paid.pay;
      entry.byRate = mergeRates(entry.byRate || {}, paid.byRate);
      entry.shifts += 1;
      if (row.review === 'pending') entry.pending += 1;
      if (!row.ended_at) entry.open = true;
      byMember.set(row.discord_id, entry);
    }
    // each report counts once per person: its issuer and the doctors who took part
    for (const report of (reports || [])) {
      const day = pragueDay(report.created_at);
      if (day < period.start || day > period.end) continue;
      let team = [];
      try { team = JSON.parse(report.fields_json || '{}')._team || []; } catch { team = []; }
      const people = new Map([[String(report.issued_by_id), report.issued_by_name || ''], ...team.map((m) => [String(m.id), m.name || ''])]);
      for (const [discordId, name] of people) {
        const entry = byMember.get(discordId) || { discordId, name, minutes: 0, shifts: 0, pending: 0, open: false };
        entry.records = (entry.records || 0) + 1;
        byMember.set(discordId, entry);
      }
    }
    // each call counts once per person: its author and the crew they picked
    for (const call of (calls || [])) {
      const day = pragueDay(call.created_at);
      if (day < period.start || day > period.end) continue;
      let team = [];
      try { team = JSON.parse(call.team_json || '[]'); } catch { team = []; }
      const people = new Map([[String(call.author_id), call.author_name || ''], ...(Array.isArray(team) ? team : []).map((m) => [String(m.id), m.name || ''])]);
      for (const [discordId, name] of people) {
        const entry = byMember.get(discordId) || { discordId, name, minutes: 0, shifts: 0, pending: 0, open: false };
        entry.calls = (entry.calls || 0) + 1;
        byMember.set(discordId, entry);
      }
    }
    for (const record of (deptRecords || [])) {
      const day = pragueDay(record.created_at);
      if (day < period.start || day > period.end) continue;
      const discordId = String(record.author_id);
      const entry = byMember.get(discordId) || { discordId, name: record.author_name || '', minutes: 0, shifts: 0, pending: 0, open: false };
      entry.deptRecords = (entry.deptRecords || 0) + 1;
      entry.deptAmount = (entry.deptAmount || 0) + Number(record.bonus_amount || 0);
      byMember.set(discordId, entry);
    }
    const memberById = new Map((members || []).map((m) => [String(m.discord_id), m]));
    const recordRate = Number(settings.recordRate || 0);
    const callRate = Number(settings.callRate || 0);
    const rows = [...byMember.values()].map((entry) => {
      const member = memberById.get(entry.discordId);
      const tag = member?.tag || '';
      const coef = settings.mode === 'time_rank' ? Number(settings.rankCoef[tag] ?? 1) : 1;
      const dutyAmount = Math.round((entry.dutyPay || 0) * coef);
      const byRate = Object.entries(entry.byRate || {}).filter(([, m]) => m >= 1).map(([rate, m]) => ({ rate: Number(rate), minutes: Math.round(m) })).sort((x, y) => y.rate - x.rate);
      const records = entry.records || 0;
      const recordAmount = records * recordRate;
      const callsCount = entry.calls || 0;
      const callAmount = callsCount * callRate;
      const rest = { ...entry };
      delete rest.dutyPay; // internal sum; the rounded dutyAmount goes out
      const deptAmount = Math.round(entry.deptAmount || 0);
      return { ...rest, byRate, records, calls: callsCount, deptRecords: entry.deptRecords || 0, name: member ? memberLabel(member) : entry.name, tag, coef, dutyAmount, recordAmount, callAmount, deptAmount, amount: dutyAmount + recordAmount + callAmount + deptAmount };
    }).sort((a, b) => b.amount - a.amount || b.minutes - a.minutes);
    return { period, rows, total: rows.reduce((sum, row) => sum + row.amount, 0), pending: rows.reduce((sum, row) => sum + row.pending, 0), applied: run ? { at: run.created_at, by: run.created_by_name || '', total: run.total, government: run.gov_status || null,
      // older runs didn't store the service part: today's numbers stand in for it
      dutyTotal: Math.min(run.total, run.duty_total ?? rows.filter((row) => row.amount > 0).reduce((sum, row) => sum + row.dutyAmount, 0)) } : null };
  }

  // Every record of the period that pays a bonus, flagged when it looks off:
  //   offduty — written while its author wasn't on duty (an hour after the end still counts),
  //   thin    — a call without any survey, injury or care / a report with almost no text,
  //   many    — more than MANY_PER_DAY records by one person on one day,
  //   twin    — a call for the same patient within 45 minutes of another one.
  const MANY_PER_DAY = 6;
  async function recordReview(env, period) {
    const from = `${h.addDaysYmd(period.start, -1)}T00:00:00.000Z`;
    const to = `${h.addDaysYmd(period.end, 2)}T00:00:00.000Z`;
    const [{ results: records }, { results: calls }, { results: shifts }, { results: deptRecords }] = await Promise.all([
      env.DB.prepare("SELECT id, number, patient_name, issued_by_id, issued_by_name, fields_json, created_at, bonus_excluded, bonus_note FROM medical_records WHERE kind IN ('report', 'surgery') AND cancelled_at IS NULL AND created_at >= ?1 AND created_at < ?2").bind(from, to).all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT id, number, patient_name, author_id, author_name, team_json, answers_json, created_at, bonus_excluded, bonus_note FROM call_reports WHERE cancelled_at IS NULL AND created_at >= ?1 AND created_at < ?2').bind(from, to).all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT discord_id, started_at, ended_at FROM duty_shifts WHERE started_at < ?2 AND (ended_at IS NULL OR ended_at >= ?1)').bind(`${h.addDaysYmd(period.start, -2)}T00:00:00.000Z`, to).all(),
      env.DB.prepare('SELECT id, department_id, number, subject_name, author_id, author_name, values_json, created_at, bonus_excluded, bonus_note FROM dept_records WHERE bonus_amount > 0 AND cancelled_at IS NULL AND created_at >= ?1 AND created_at < ?2').bind(from, to).all().catch(() => ({ results: [] })),
    ]);
    const json = (text, fallback) => { try { return JSON.parse(text || '') ?? fallback; } catch { return fallback; } };
    const inPeriod = (row) => { const day = pragueDay(row.created_at); return day >= period.start && day <= period.end; };
    const items = [
      ...(records || []).filter(inPeriod).map((row) => {
        const fields = json(row.fields_json, {});
        const text = Object.entries(fields).filter(([key, value]) => !key.startsWith('_') && typeof value === 'string').reduce((sum, [, value]) => sum + value.trim().length, 0);
        return { kind: 'record', id: row.id, number: row.number, patient: row.patient_name, authorId: String(row.issued_by_id), authorName: row.issued_by_name, crew: 1 + (fields._team || []).length, createdAt: row.created_at, excluded: Boolean(row.bonus_excluded), note: row.bonus_note || '', thin: text < 150 };
      }),
      ...(calls || []).filter(inPeriod).map((row) => {
        const a = json(row.answers_json, {});
        const empty = !Object.keys(a.survey || {}).length && !(a.injuries || []).length && !(a.care || []).length && !(a.meds || []).length;
        return { kind: 'call', id: row.id, number: row.number, patient: row.patient_name, authorId: String(row.author_id), authorName: row.author_name, crew: 1 + json(row.team_json, []).length, createdAt: row.created_at, excluded: Boolean(row.bonus_excluded), note: row.bonus_note || '', thin: empty };
      }),
      ...(deptRecords || []).filter(inPeriod).map((row) => {
        const text = Object.values(json(row.values_json, {})).filter((value) => typeof value === 'string').reduce((sum, value) => sum + value.trim().length, 0);
        return { kind: 'dept', id: row.id, departmentId: row.department_id, number: row.number, patient: row.subject_name, authorId: String(row.author_id), authorName: row.author_name, crew: 1, createdAt: row.created_at, excluded: Boolean(row.bonus_excluded), note: row.bonus_note || '', thin: text < 80 };
      }),
    ].sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)));
    const shiftsBy = new Map();
    for (const shift of (shifts || [])) { if (!shiftsBy.has(shift.discord_id)) shiftsBy.set(shift.discord_id, []); shiftsBy.get(shift.discord_id).push(shift); }
    const onDuty = (id, at) => (shiftsBy.get(id) || []).some((shift) => shift.started_at <= at && (!shift.ended_at || Date.parse(shift.ended_at) + HOUR >= Date.parse(at)));
    const perDay = new Map();
    for (const item of items) { const key = `${item.authorId}|${pragueDay(item.createdAt)}`; perDay.set(key, (perDay.get(key) || 0) + 1); }
    const fold = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    for (const item of items) {
      item.flags = [];
      if (!onDuty(item.authorId, item.createdAt)) item.flags.push({ key: 'offduty', label: 'mimo službu' });
      if (item.thin) item.flags.push({ key: 'thin', label: item.kind === 'call' ? 'bez vyšetření a ošetření' : 'skoro bez textu' });
      const sameDay = perDay.get(`${item.authorId}|${pragueDay(item.createdAt)}`);
      if (sameDay > MANY_PER_DAY) item.flags.push({ key: 'many', label: `${sameDay} zápisů za den` });
      if (item.kind === 'call' && item.patient && items.some((other) => other !== item && other.kind === 'call' && fold(other.patient) === fold(item.patient) && Math.abs(Date.parse(other.createdAt) - Date.parse(item.createdAt)) < 45 * MINUTE)) item.flags.push({ key: 'twin', label: 'stejný pacient do 45 min' });
      delete item.thin;
    }
    return { items, flagged: items.filter((item) => item.flags.length && !item.excluded).length, excluded: items.filter((item) => item.excluded).length };
  }

  // "Období 05.10.–18.10.: služba 12 h 30 min ($450) + 4 lékařské zprávy ($200)"
  function bonusReason(row, range, settings) {
    const parts = [];
    // with time-of-day rates: "služba 11 h (5 h × $200, 6 h × $500) × 2 ($8000)"
    const rates = (row.byRate || []).length > 1 ? ` (${row.byRate.map((r) => `${hoursText(r.minutes)} × $${r.rate}`).join(', ')})` : '';
    if (row.dutyAmount > 0) parts.push(`služba ${hoursText(row.minutes)}${rates}${settings.mode === 'time_rank' ? ` × ${row.coef}` : ''} ($${row.dutyAmount})`);
    if (row.recordAmount > 0) parts.push(`${row.records} ${row.records === 1 ? 'lékařská zpráva' : row.records < 5 ? 'lékařské zprávy' : 'lékařských zpráv'} ($${row.recordAmount})`);
    if (row.callAmount > 0) parts.push(`${row.calls} ${row.calls === 1 ? 'výjezd' : row.calls < 5 ? 'výjezdy' : 'výjezdů'} ($${row.callAmount})`);
    if (row.deptAmount > 0) parts.push(`${row.deptRecords} ${row.deptRecords === 1 ? 'záznam oddělení' : row.deptRecords < 5 ? 'záznamy oddělení' : 'záznamů oddělení'} ($${row.deptAmount})`);
    return `Období ${range}: ${parts.join(' + ')}`;
  }

  // ---------- HTTP API ----------
  const readJson = async (request) => { try { return await request.json(); } catch { return {}; } };
  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/duty') && !path.startsWith('/api/admin/duty')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const me = String(session.sub);

    // a department's Chief (and leadership) reads how the department's people
    // are doing with duty — read only, approvals stay with leadership
    if (path === '/api/duty/department' && method === 'GET') {
      const departmentId = String(url.searchParams.get('id') || '').trim();
      const department = departmentId ? await env.DB.prepare('SELECT id, name FROM roster_departments WHERE id = ?1').bind(departmentId).first() : null;
      if (!department) return h.json({ ok: false, error: 'Neznámé oddělení.' }, 404);
      if (!(await h.canEditDepartment(env, session, departmentId))) return h.json({ ok: false, error: 'Přehled služeb oddělení vidí jen Chief oddělení a vedení.' }, 403);
      const settings = await loadSettings(env);
      const asked = url.searchParams.get('period');
      const period = periodOf(settings, h.isYmd(asked) ? asked : h.pragueDate());
      const [{ results: people }, { results: shifts }, { results: live }] = await Promise.all([
        env.DB.prepare(`SELECT m.discord_id, m.tag, m.number, m.full_name, md.is_chief FROM roster_member_departments md
          JOIN roster_members m ON m.discord_id = md.discord_id WHERE md.department_id = ?1 AND m.active = 1`).bind(departmentId).all(),
        env.DB.prepare(`SELECT s.* FROM duty_shifts s JOIN roster_member_departments md ON md.discord_id = s.discord_id AND md.department_id = ?1
          WHERE s.started_at >= ?2 AND s.started_at < ?3 ORDER BY s.started_at DESC LIMIT 1000`).bind(departmentId, `${h.addDaysYmd(period.start, -1)}T00:00:00.000Z`, `${h.addDaysYmd(period.end, 2)}T00:00:00.000Z`).all(),
        env.DB.prepare('SELECT s.* FROM duty_shifts s JOIN roster_member_departments md ON md.discord_id = s.discord_id AND md.department_id = ?1 WHERE s.ended_at IS NULL ORDER BY s.started_at ASC').bind(departmentId).all(),
      ]);
      const inPeriod = (shifts || []).filter((row) => { const day = pragueDay(row.started_at); return day >= period.start && day <= period.end; });
      const members = (people || []).map((m) => {
        const mine = inPeriod.filter((row) => String(row.discord_id) === String(m.discord_id));
        return {
          discordId: String(m.discord_id), name: memberLabel(m), chief: Boolean(m.is_chief),
          minutes: mine.reduce((sum, row) => sum + countedMinutes(row), 0), shifts: mine.length,
          pending: mine.filter((row) => row.review === 'pending').length, open: (live || []).some((row) => String(row.discord_id) === String(m.discord_id)),
        };
      }).sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'cs'));
      const nameOf = new Map(members.map((m) => [m.discordId, m.name]));
      const view = (row) => ({ ...shiftJson(row), name: nameOf.get(String(row.discord_id)) || row.member_name || '' });
      return h.json({
        ok: true, department: { id: department.id, name: department.name }, period, current: periodOf(settings, h.pragueDate()).start === period.start,
        prev: h.addDaysYmd(period.start, -1), next: h.addDaysYmd(period.end, 1), periodDays: settings.periodDays,
        members, total: members.reduce((sum, m) => sum + m.minutes, 0),
        shifts: inPeriod.map(view), live: (live || []).map(view),
      });
    }

    // Moje → Můj přehled: my own hours and records (never money — the rates are still being tuned)
    if (path === '/api/duty/stats' && method === 'GET') {
      const settings = await loadSettings(env);
      const today = h.pragueDate();
      const heatFrom = h.addDaysYmd(today, -90);
      const period = periodOf(settings, today);
      const previous = periodOf(settings, h.addDaysYmd(period.start, -1));
      const from = previous.start < heatFrom ? previous.start : heatFrom;
      const recordsFrom = `${h.addDaysYmd(today, -56)}T00:00:00.000Z`;
      const mine = `%"id":"${String(me).replace(/[%_"]/g, '')}"%`;
      const [{ results: shifts }, { results: calls }, { results: records }] = await Promise.all([
        env.DB.prepare('SELECT * FROM duty_shifts WHERE discord_id = ?1 AND started_at >= ?2 ORDER BY started_at ASC').bind(me, `${h.addDaysYmd(from, -1)}T00:00:00.000Z`).all(),
        env.DB.prepare('SELECT created_at FROM call_reports WHERE cancelled_at IS NULL AND created_at >= ?1 AND (author_id = ?2 OR team_json LIKE ?3)').bind(recordsFrom, me, mine).all().catch(() => ({ results: [] })),
        env.DB.prepare("SELECT created_at FROM medical_records WHERE cancelled_at IS NULL AND kind IN ('report', 'surgery') AND created_at >= ?1 AND (issued_by_id = ?2 OR fields_json LIKE ?3)").bind(recordsFrom, me, mine).all().catch(() => ({ results: [] })),
      ]);
      const perDay = new Map();
      for (const row of shifts || []) { const day = pragueDay(row.started_at); perDay.set(day, (perDay.get(day) || 0) + countedMinutes(row)); }
      const sum = (a, b) => [...perDay].filter(([day]) => day >= a && day <= b).reduce((total, [, minutes]) => total + minutes, 0);
      const elapsed = Math.round((Date.parse(today) - Date.parse(period.start)) / 864e5);
      const days = (n) => Array.from({ length: n }, (_, i) => h.addDaysYmd(today, i - n + 1));
      // eight 7-day weeks, the last one ending today
      const weeks = Array.from({ length: 8 }, (_, i) => ({ start: h.addDaysYmd(today, (i - 7) * 7 - 6), calls: 0, records: 0 }));
      const bucket = (iso, key) => { const back = Math.floor((Date.parse(today) - Date.parse(pragueDay(iso))) / (7 * 864e5)); if (back >= 0 && back < 8) weeks[7 - back][key] += 1; };
      for (const row of calls || []) bucket(row.created_at, 'calls');
      for (const row of records || []) bucket(row.created_at, 'records');
      const monthAgo = h.addDaysYmd(today, -29);
      return h.json({
        ok: true, period, minutes: sum(period.start, today), previousSoFar: sum(previous.start, h.addDaysYmd(previous.start, elapsed)),
        daily: days(28).map((day) => ({ day, minutes: perDay.get(day) || 0 })),
        heat: days(91).map((day) => ({ day, minutes: perDay.get(day) || 0 })),
        weeks,
        month: {
          minutes: sum(monthAgo, today), days: [...perDay].filter(([day, minutes]) => day >= monthAgo && minutes > 0).length,
          calls: (calls || []).filter((row) => pragueDay(row.created_at) >= monthAgo).length, records: (records || []).filter((row) => pragueDay(row.created_at) >= monthAgo).length,
        },
      });
    }
    if (path === '/api/duty' && method === 'GET') {
      const settings = await loadSettings(env);
      const [member, open, { results: recent }, { results: live }] = await Promise.all([
        memberOf(env, me),
        openShiftOf(env, me),
        env.DB.prepare('SELECT * FROM duty_shifts WHERE discord_id = ?1 ORDER BY started_at DESC LIMIT 60').bind(me).all(),
        env.DB.prepare('SELECT discord_id, member_name, started_at FROM duty_shifts WHERE ended_at IS NULL ORDER BY started_at ASC').all(),
      ]);
      const period = periodOf(settings, h.pragueDate());
      const mine = (recent || []).filter((row) => { const day = pragueDay(row.started_at); return day >= period.start && day <= period.end; });
      return h.json({
        ok: true, member: Boolean(member), open: open ? shiftJson(open) : null, shifts: (recent || []).map(shiftJson),
        period: { ...period, minutes: mine.reduce((sum, row) => sum + countedMinutes(row), 0), pending: mine.filter((row) => row.review === 'pending').length },
        live: (live || []).map((row) => ({ discordId: row.discord_id, name: row.member_name || '', since: row.started_at })),
        settings: { checkHours: settings.checkHours, replyMinutes: settings.replyMinutes, maxHours: settings.maxHours },
      });
    }
    if (path === '/api/duty/start' && method === 'POST') {
      const result = await startShift(env, me, 'web');
      return result.error ? h.json({ ok: false, error: result.error, open: result.open || null }, 400) : h.json({ ok: true, shift: result.shift });
    }
    if (path === '/api/duty/end' && method === 'POST') {
      const input = await readJson(request);
      const open = await openShiftOf(env, me);
      if (!open) return h.json({ ok: false, error: 'Teď ve službě nejsi.' }, 400);
      let endedAt = nowIso();
      let reason = 'manual';
      if (input.endedAt) {
        const at = new Date(String(input.endedAt));
        if (Number.isNaN(at.getTime()) || at.toISOString() < open.started_at || at.toISOString() > nowIso()) return h.json({ ok: false, error: 'Konec musí být mezi začátkem služby a teď.' }, 400);
        endedAt = at.toISOString();
        reason = 'earlier';
      }
      const ended = await endShift(env, open, { endedAt, reason });
      return h.json({ ok: true, shift: shiftJson(ended) });
    }
    if (path === '/api/duty/confirm' && method === 'POST') {
      const open = await openShiftOf(env, me);
      if (open) await confirmShift(env, open);
      return h.json({ ok: true });
    }
    // "I forgot to clock out": shorten your own finished shift, within 24 h of its end
    if (path === '/api/duty/correct' && method === 'POST') {
      const input = await readJson(request);
      const row = await env.DB.prepare('SELECT * FROM duty_shifts WHERE id = ?1 AND discord_id = ?2').bind(String(input.id || ''), me).first();
      if (!row || !row.ended_at) return h.json({ ok: false, error: 'Služba nenalezena.' }, 404);
      // a super admin may fix their own shift any time (start and end, also longer)
      if (h.isSuperAdmin(session)) {
        const started = new Date(String(input.startedAt || row.started_at));
        const ended = new Date(String(input.endedAt || ''));
        if (Number.isNaN(started.getTime()) || Number.isNaN(ended.getTime()) || ended <= started) return h.json({ ok: false, error: 'Konec musí být po začátku služby.' }, 400);
        if (ended.toISOString() > nowIso()) return h.json({ ok: false, error: 'Čas nemůže být v budoucnu.' }, 400);
        await env.DB.prepare('UPDATE duty_shifts SET started_at = ?2, original_ended_at = COALESCE(original_ended_at, ended_at), ended_at = ?3, edited_by_name = ?4, edited_at = ?5 WHERE id = ?1')
          .bind(row.id, started.toISOString(), ended.toISOString(), session.displayName || null, nowIso()).run();
        await h.logActivity(env, session, 'duty.edit', `${row.member_name}: ${pragueDay(started.toISOString())} (vlastní služba)`, { id: row.id });
        return h.json({ ok: true });
      }
      if (Date.now() - Date.parse(row.ended_at) > 24 * HOUR && !row.review) return h.json({ ok: false, error: 'Službu jde opravit jen do 24 hodin od jejího konce. Napiš vedení.' }, 400);
      if (row.review === 'approved' || row.review === 'rejected') return h.json({ ok: false, error: 'Tuhle službu už vedení posoudilo.' }, 400);
      const at = new Date(String(input.endedAt || ''));
      if (Number.isNaN(at.getTime()) || at.toISOString() <= row.started_at) return h.json({ ok: false, error: 'Konec musí být po začátku služby.' }, 400);
      if (at.toISOString() > row.ended_at) return h.json({ ok: false, error: 'Sám/sama si službu můžeš jen zkrátit — prodloužit ji může vedení.' }, 400);
      await env.DB.prepare('UPDATE duty_shifts SET original_ended_at = COALESCE(original_ended_at, ended_at), ended_at = ?2, edited_by_name = ?3, edited_at = ?4 WHERE id = ?1')
        .bind(row.id, at.toISOString(), session.displayName || null, nowIso()).run();
      return h.json({ ok: true });
    }

    // ----- leadership -----
    if (!path.startsWith('/api/admin/duty')) return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
    if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Jen pro správce.' }, 403);
    const settings = await loadSettings(env);
    if (path === '/api/admin/duty' && method === 'GET') {
      const asked = url.searchParams.get('period');
      const period = periodOf(settings, h.isYmd(asked) ? asked : h.pragueDate());
      const [summary, { results: pending }, { results: live }, { results: shifts }, { results: tags }] = await Promise.all([
        periodSummary(env, settings, period),
        env.DB.prepare("SELECT * FROM duty_shifts WHERE review = 'pending' ORDER BY started_at DESC LIMIT 200").all(),
        env.DB.prepare('SELECT * FROM duty_shifts WHERE ended_at IS NULL ORDER BY started_at ASC').all(),
        env.DB.prepare('SELECT * FROM duty_shifts WHERE started_at >= ?1 AND started_at < ?2 ORDER BY started_at DESC LIMIT 500').bind(`${h.addDaysYmd(period.start, -1)}T00:00:00.000Z`, `${h.addDaysYmd(period.end, 2)}T00:00:00.000Z`).all(),
        env.DB.prepare('SELECT DISTINCT tag FROM roster_positions ORDER BY sort_order ASC').all(),
      ]);
      const current = periodOf(settings, h.pragueDate());
      return h.json({
        ok: true, ...summary, current: current.start === period.start,
        prev: h.addDaysYmd(period.start, -1), next: h.addDaysYmd(period.end, 1),
        pendingShifts: (pending || []).map(shiftJson), live: (live || []).map(shiftJson),
        shifts: (shifts || []).filter((row) => { const day = pragueDay(row.started_at); return day >= period.start && day <= period.end; }).map(shiftJson),
        settings: { ...settings }, canConfigure: h.isSuperAdmin(session), canClose: h.isAdmin(session), ranks: (tags || []).map((row) => row.tag),
      });
    }
    // ----- Kontrola zápisů: records that pay a bonus, with what looks off -----
    if (path === '/api/admin/duty/records' && method === 'GET') {
      const asked = url.searchParams.get('period');
      const period = periodOf(settings, h.isYmd(asked) ? asked : h.pragueDate());
      return h.json({ ok: true, period, prev: h.addDaysYmd(period.start, -1), next: h.addDaysYmd(period.end, 1), current: periodOf(settings, h.pragueDate()).start === period.start, ...await recordReview(env, period) });
    }
    if (path === '/api/admin/duty/exclude' && method === 'POST') {
      const input = await readJson(request);
      const table = input.kind === 'call' ? 'call_reports' : input.kind === 'record' ? 'medical_records' : input.kind === 'dept' ? 'dept_records' : '';
      if (!table) return h.json({ ok: false, error: 'Neznámý druh zápisu.' }, 400);
      const row = await env.DB.prepare(`SELECT id, number FROM ${table} WHERE id = ?1`).bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Zápis nenalezen.' }, 404);
      const excluded = input.excluded === true;
      const note = excluded ? `${String(input.note || '').replace(/\s+/g, ' ').trim().slice(0, 200) || 'bez udání důvodu'} (${session.displayName || 'vedení'}, ${pragueDay(nowIso())})` : null;
      await env.DB.prepare(`UPDATE ${table} SET bonus_excluded = ?2, bonus_note = ?3 WHERE id = ?1`).bind(row.id, excluded ? 1 : 0, note).run();
      await h.logActivity(env, session, excluded ? 'duty.record_exclude' : 'duty.record_include', `${row.number}${excluded ? ` — ${note}` : ''}`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/admin/duty/review' && method === 'POST') {
      const input = await readJson(request);
      const row = await env.DB.prepare('SELECT * FROM duty_shifts WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row || !row.ended_at) return h.json({ ok: false, error: 'Služba nenalezena.' }, 404);
      const decision = input.decision === 'reject' ? 'rejected' : 'approved';
      let endedAt = row.ended_at;
      if (input.endedAt) {
        const at = new Date(String(input.endedAt));
        if (Number.isNaN(at.getTime()) || at.toISOString() <= row.started_at || at.toISOString() > nowIso()) return h.json({ ok: false, error: 'Konec musí být po začátku služby a ne v budoucnu.' }, 400);
        endedAt = at.toISOString();
      }
      await env.DB.prepare('UPDATE duty_shifts SET review = ?2, ended_at = ?3, original_ended_at = CASE WHEN ?3 != ended_at THEN COALESCE(original_ended_at, ended_at) ELSE original_ended_at END, reviewed_by_name = ?4, reviewed_at = ?5 WHERE id = ?1')
        .bind(row.id, decision, endedAt, session.displayName || null, nowIso()).run();
      await h.logActivity(env, session, `duty.${decision === 'approved' ? 'approve' : 'reject'}`, `${row.member_name}: ${pragueDay(row.started_at)} ${pragueClock(row.started_at)}–${pragueClock(endedAt)}`, { id: row.id });
      await h.notify(env, row.discord_id, 'duty_check', decision === 'approved' ? `✅ Vedení schválilo tvou automaticky ukončenou službu (${pragueDay(row.started_at)}, ${hoursText(minutesBetween(row.started_at, endedAt))}).` : `❌ Vedení nezapočítalo tvou automaticky ukončenou službu z ${pragueDay(row.started_at)}.`, 'duty');
      return h.json({ ok: true });
    }
    if (path === '/api/admin/duty/edit' && method === 'POST') {
      const input = await readJson(request);
      const row = await env.DB.prepare('SELECT * FROM duty_shifts WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Služba nenalezena.' }, 404);
      if (input.delete) {
        await env.DB.prepare('DELETE FROM duty_shifts WHERE id = ?1').bind(row.id).run();
        if (!row.ended_at) await setDutyRole(env, row.discord_id, false);
        await h.logActivity(env, session, 'duty.delete', `${row.member_name}: ${pragueDay(row.started_at)} ${pragueClock(row.started_at)}`, { id: row.id });
        return h.json({ ok: true });
      }
      if (!row.ended_at && input.end) {
        await endShift(env, row, { reason: 'admin', by: session.displayName || null });
        await h.logActivity(env, session, 'duty.end', `${row.member_name} — ukončeno vedením`, { id: row.id });
        return h.json({ ok: true });
      }
      const started = new Date(String(input.startedAt || row.started_at));
      const ended = input.endedAt ? new Date(String(input.endedAt)) : null;
      if (Number.isNaN(started.getTime()) || (ended && (Number.isNaN(ended.getTime()) || ended <= started))) return h.json({ ok: false, error: 'Konec musí být po začátku.' }, 400);
      if (started.toISOString() > nowIso() || (ended && ended.toISOString() > nowIso())) return h.json({ ok: false, error: 'Čas nemůže být v budoucnu.' }, 400);
      await env.DB.prepare('UPDATE duty_shifts SET started_at = ?2, ended_at = COALESCE(?3, ended_at), original_ended_at = COALESCE(original_ended_at, ended_at), edited_by_name = ?4, edited_at = ?5 WHERE id = ?1')
        .bind(row.id, started.toISOString(), ended ? ended.toISOString() : null, session.displayName || null, nowIso()).run();
      await h.logActivity(env, session, 'duty.edit', `${row.member_name}: ${pragueDay(started.toISOString())}`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/admin/duty/settings' && method === 'POST') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Nastavení služeb mění jen super admin.' }, 403);
      const input = await readJson(request);
      const num = (value, min, max, fallback) => { const n = Number(value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback; };
      const next = {
        ...settings,
        checkHours: num(input.checkHours, 0.5, 24, settings.checkHours),
        replyMinutes: Math.round(num(input.replyMinutes, 5, 240, settings.replyMinutes)),
        maxHours: num(input.maxHours, 1, 48, settings.maxHours),
        periodDays: Math.round(num(input.periodDays, 1, 62, settings.periodDays)),
        periodStart: h.isYmd(input.periodStart) ? input.periodStart : settings.periodStart,
        rate: Math.round(num(input.rate, 0, 1_000_000, settings.rate)),
        timeBands: Array.isArray(input.timeBands) ? cleanBands(input.timeBands) : (settings.timeBands || []),
        recordRate: Math.round(num(input.recordRate, 0, 1_000_000, settings.recordRate || 0)),
        callRate: Math.round(num(input.callRate, 0, 1_000_000, settings.callRate || 0)),
        // the rates live in Prémie → Sazby, the rest in Docházka → Nastavení: what isn't sent stays as it was
        mode: input.mode === 'time_rank' ? 'time_rank' : input.mode === 'time' ? 'time' : settings.mode,
        rankCoef: Object.fromEntries(Object.entries(input.rankCoef && typeof input.rankCoef === 'object' ? input.rankCoef : settings.rankCoef)
          .map(([tag, coef]) => [String(tag).slice(0, 20), Math.round(num(coef, 0, 100, 1) * 100) / 100])),
        role: 'role' in input ? (/^\d{5,25}$/.test(String(input.role || '')) ? String(input.role) : '') : settings.role,
      };
      if (next.checkHours >= next.maxHours) return h.json({ ok: false, error: 'Kontrola „jsi pořád ve službě?“ musí přijít dřív, než služba dosáhne maximální délky.' }, 400);
      await storeSettings(env, next, session.displayName);
      await h.logActivity(env, session, 'duty.settings', `Služby: kontrola ${next.checkHours} h, max ${next.maxHours} h, období ${next.periodDays} dní, $${next.rate}/h (${next.mode === 'time_rank' ? 'čas + hodnost' : 'čas'}), $${next.recordRate} za lékařskou zprávu, $${next.callRate} za výjezd`, null);
      return h.json({ ok: true });
    }
    if (path === '/api/admin/duty/panel' && (method === 'POST' || method === 'DELETE')) {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Jen pro super admina.' }, 403);
      if (method === 'DELETE') {
        if (settings.panel?.messageId && h.botToken(env)) await fetch(`https://discord.com/api/v10/channels/${settings.panel.channelId}/messages/${settings.panel.messageId}`, { method: 'DELETE', headers: { Authorization: `Bot ${h.botToken(env)}` } }).catch(() => null);
        await storeSettings(env, { ...settings, panel: null }, session.displayName);
        return h.json({ ok: true });
      }
      const input = await readJson(request);
      if (!/^\d{5,25}$/.test(String(input.channelId || ''))) return h.json({ ok: false, error: 'Vyber kanál.' }, 400);
      if (!h.botToken(env)) return h.json({ ok: false, error: 'Discord bot není na serveru nastavený.' }, 400);
      const result = await postPanel(env, settings, String(input.channelId));
      if (result.error) return h.json({ ok: false, error: result.error }, 400);
      await storeSettings(env, { ...settings, panel: result.panel }, session.displayName);
      await h.logActivity(env, session, 'duty.panel', `Tlačítka služby v kanálu ${input.channelId}`, null);
      return h.json({ ok: true, panel: result.panel });
    }
    // turn a finished period's hours into bonuses (once per period)
    if (path === '/api/admin/duty/bonuses' && method === 'POST') {
      // admins (the whole /api/admin/duty is admin-only) close a period and claim it from the government
      const input = await readJson(request);
      if (!h.isYmd(input.period)) return h.json({ ok: false, error: 'Chybí období.' }, 400);
      const period = periodOf(settings, input.period);
      if (period.end >= h.pragueDate()) return h.json({ ok: false, error: 'Období ještě neskončilo.' }, 400);
      if (!(Number(settings.rate) > 0) && !(Number(settings.recordRate) > 0) && !(Number(settings.callRate) > 0)) return h.json({ ok: false, error: 'Nejdřív nastav sazbu za hodinu, za lékařskou zprávu nebo za výjezd.' }, 400);
      const summary = await periodSummary(env, settings, period);
      if (summary.applied) return h.json({ ok: false, error: 'Za tohle období už prémie vytvořené jsou.' }, 400);
      if (summary.pending && !input.ignorePending) return h.json({ ok: false, error: `V období čeká ${summary.pending} služeb na schválení. Nejdřív je vyřiď, nebo potvrď, že je chceš vynechat.`, pending: summary.pending }, 409);
      const rows = summary.rows.filter((row) => row.amount > 0);
      const at = nowIso();
      const range = `${period.start.slice(8, 10)}.${period.start.slice(5, 7)}.–${period.end.slice(8, 10)}.${period.end.slice(5, 7)}.`;
      const statements = rows.map((row) => env.DB.prepare('INSERT INTO bonuses (id, discord_id, member_name, amount, reason, awarded_on, created_by_id, created_by_name, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)')
        .bind(crypto.randomUUID(), row.discordId, row.name, row.amount, bonusReason(row, range, settings), period.end, me, session.displayName || null, at));
      statements.push(env.DB.prepare('INSERT INTO duty_bonus_runs (period_start, period_end, total, bonus_count, created_by_name, created_at, duty_total) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
        .bind(period.start, period.end, rows.reduce((sum, row) => sum + row.amount, 0), rows.length, session.displayName || null, at, rows.reduce((sum, row) => sum + row.dutyAmount, 0)));
      await env.DB.batch(statements);
      await h.logActivity(env, session, 'duty.bonuses', `Prémie za službu ${range}: ${rows.length} lidí, $${rows.reduce((sum, row) => sum + row.amount, 0)}`, null);
      const government = input.forGovernment === true ? await claimFromGovernment(env, session, period, { records: input.includeRecords !== false }) : null;
      return h.json({ ok: true, count: rows.length, government: Boolean(government) });
    }
    // bonuses created without it can still be claimed from the government later
    if (path === '/api/admin/duty/bonuses/government' && method === 'POST') {
      const input = await readJson(request);
      if (!h.isYmd(input.period)) return h.json({ ok: false, error: 'Chybí období.' }, 400);
      const result = await claimFromGovernment(env, session, periodOf(settings, input.period), { records: input.includeRecords !== false });
      if (result?.error) return h.json({ ok: false, error: result.error }, 400);
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // a period's bonuses as one hospital cost to claim from the government ("Prémie zaměstnancům"):
  // approved right away, so the next settlement picks it up; the hospital pays the bonuses
  // itself (Prémie → Finance), so nothing here is paid out to anyone.
  // records: false → only the bonuses for service (hours), without those for written records
  async function claimFromGovernment(env, session, period, { records = true } = {}) {
    const run = await env.DB.prepare('SELECT r.*, e.id AS claim_id FROM duty_bonus_runs r LEFT JOIN staff_expenses e ON e.id = r.gov_expense_id WHERE r.period_start = ?1').bind(period.start).first();
    if (!run) return { error: 'Za tohle období ještě prémie vytvořené nejsou.' };
    if (run.claim_id) return { error: 'Prémie za tohle období už jsou vládě vykázané.' };
    if (!(run.total > 0)) return { error: 'Za tohle období nejsou žádné prémie.' };
    let amount = run.total;
    if (!records) {
      amount = run.duty_total ?? (await periodSummary(env, await loadSettings(env), period)).applied?.dutyTotal ?? 0;
      amount = Math.min(run.total, amount);
      if (!(amount > 0)) return { error: 'Za službu v tomhle období nejsou žádné prémie — jsou jen za zápisy.' };
    }
    const id = crypto.randomUUID();
    const at = nowIso();
    const range = `${period.start.slice(8, 10)}.${period.start.slice(5, 7)}.–${period.end.slice(8, 10)}.${period.end.slice(5, 7)}.`;
    const people = run.bonus_count === 1 ? '1 zaměstnanec' : run.bonus_count < 5 ? `${run.bonus_count} zaměstnanci` : `${run.bonus_count} zaměstnanců`;
    const note = records && amount > (run.duty_total ?? amount) ? `Prémie za službu a zápisy ${range} (${people})` : records ? `Prémie za službu ${range} (${people})` : `Prémie za službu ${range} (${people}, bez prémií za zápisy)`;
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO staff_expenses (id, discord_id, member_name, kind, amount, spent_on, note, status, created_by_id, created_by_name, created_at, reviewed_by_name, reviewed_at, updated_at, billable)
        VALUES (?1, NULL, NULL, 'bonus', ?2, ?3, ?4, 'approved', ?5, ?6, ?7, ?6, ?7, ?7, 1)`)
        .bind(id, amount, period.end, note, String(session.sub), session.displayName || null, at),
      env.DB.prepare('UPDATE duty_bonus_runs SET gov_expense_id = ?2 WHERE period_start = ?1').bind(period.start, id),
    ]);
    await h.logActivity(env, session, 'duty.bonuses_government', `Prémie ${range} vykázané vládě: $${amount}${records ? '' : ' (bez prémií za zápisy)'}`, { id });
    return { id };
  }

  // a call record (XABCDE) is a sign of life: counts as "still on duty"
  async function activity(env, discordId) {
    try {
      await env.DB.prepare('UPDATE duty_shifts SET last_confirmed_at = ?2, check_sent_at = NULL WHERE discord_id = ?1 AND ended_at IS NULL').bind(String(discordId), nowIso()).run();
    } catch (error) {
      console.error('duty activity failed:', error?.message || error);
    }
  }

  // Přehled správy (dashboard): hours in this and the previous period, who served most, hours per day
  async function dashboard(env, days = 28) {
    const settings = await loadSettings(env);
    const today = h.pragueDate();
    const period = periodOf(settings, today);
    const previous = periodOf(settings, h.addDaysYmd(period.start, -1));
    // whole days only: today is still running and would read as a sudden drop
    const since = h.addDaysYmd(today, -days);
    const loadFrom = since < previous.start ? since : previous.start;
    const [current, before, { results: recent }, { results: live }] = await Promise.all([
      periodSummary(env, settings, period),
      periodSummary(env, settings, previous),
      env.DB.prepare('SELECT * FROM duty_shifts WHERE started_at >= ?1 ORDER BY started_at ASC').bind(`${h.addDaysYmd(loadFrom, -1)}T00:00:00.000Z`).all(),
      env.DB.prepare('SELECT COUNT(*) AS n FROM duty_shifts WHERE ended_at IS NULL').all(),
    ]);
    // the previous period up to the same day, so a half-finished period compares fairly
    const elapsed = Math.round((Date.parse(today) - Date.parse(period.start)) / 864e5);
    const previousCutoff = h.addDaysYmd(previous.start, elapsed);
    let previousSoFar = 0;
    const perDay = new Map();
    for (let i = 0; i < days; i += 1) perDay.set(h.addDaysYmd(since, i), 0);
    for (const row of (recent || [])) {
      const day = pragueDay(row.started_at);
      if (perDay.has(day)) perDay.set(day, perDay.get(day) + countedMinutes(row));
      if (day >= previous.start && day <= previousCutoff && day <= previous.end) previousSoFar += countedMinutes(row);
    }
    // when people serve: minutes per Prague weekday (0 = Monday) × hour over the same days
    const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
    const slot = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', weekday: 'short', hour: '2-digit', hourCycle: 'h23' });
    const WEEKDAY = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    for (const row of (recent || [])) {
      if (!countedMinutes(row) || pragueDay(row.started_at) < since) continue;
      const end = Date.parse(row.ended_at);
      for (let t = Date.parse(row.started_at); t < end;) {
        const next = Math.min(end, (Math.floor(t / 36e5) + 1) * 36e5);
        const parts = Object.fromEntries(slot.formatToParts(new Date(t)).map((p) => [p.type, p.value]));
        heat[WEEKDAY[parts.weekday]][Number(parts.hour)] += (next - t) / 6e4;
        t = next;
      }
    }
    const minutes = (summary) => summary.rows.reduce((sum, row) => sum + row.minutes, 0);
    return {
      period, previousPeriod: previous,
      minutes: minutes(current), previousMinutes: minutes(before), previousSoFar, elapsedDays: elapsed + 1,
      people: current.rows.filter((row) => row.minutes > 0).length,
      top: current.rows.slice(0, 8).map((row) => ({ name: row.name, minutes: row.minutes })),
      daily: [...perDay].map(([day, value]) => ({ day, minutes: value })),
      heat: heat.map((day) => day.map(Math.round)),
      onDuty: live?.[0]?.n || 0, pendingReview: current.pending,
      // what Prémie → Výpočet za období would pay out if the period ended today
      bonuses: {
        total: current.rows.reduce((sum, row) => sum + row.amount, 0),
        duty: current.rows.reduce((sum, row) => sum + row.dutyAmount, 0),
        records: current.rows.reduce((sum, row) => sum + row.recordAmount, 0),
        calls: current.rows.reduce((sum, row) => sum + row.callAmount, 0),
        dept: current.rows.reduce((sum, row) => sum + (row.deptAmount || 0), 0),
        people: current.rows.filter((row) => row.amount > 0).length,
        previous: before.rows.reduce((sum, row) => sum + row.amount, 0),
        configured: Number(settings.rate || 0) > 0 || Number(settings.recordRate || 0) > 0 || Number(settings.callRate || 0) > 0,
      },
    };
  }

  // the current bonus period and every member's counted minutes in it (Personál dashboard)
  async function periodMinutes(env) {
    const settings = await loadSettings(env);
    const period = periodOf(settings, h.pragueDate());
    const { results } = await env.DB.prepare('SELECT * FROM duty_shifts WHERE started_at >= ?1').bind(`${h.addDaysYmd(period.start, -1)}T00:00:00.000Z`).all();
    const minutes = new Map();
    for (const row of results || []) { const day = pragueDay(row.started_at); if (day >= period.start && day <= period.end) minutes.set(String(row.discord_id), (minutes.get(String(row.discord_id)) || 0) + countedMinutes(row)); }
    return { period, minutes };
  }

  // Monitor → Výdaje dnes: an ESTIMATE of what one day of service costs at the bonus rates —
  // not what will really be paid. Every minute served that day counts (a running shift up to
  // now, shifts still waiting for approval; only rejected ones don't), and every medical report
  // and call report that isn't cancelled, for everyone on it.
  async function accruedOn(env, ymd) {
    return (await accruedRange(env, ymd, ymd))[ymd];
  }
  // the same for several days at once — one set of queries, not one per day (the Monitor refreshes often)
  async function accruedRange(env, firstYmd, lastYmd) {
    const settings = await loadSettings(env);
    const from = `${h.addDaysYmd(firstYmd, -2)}T00:00:00.000Z`;
    const to = `${h.addDaysYmd(lastYmd, 2)}T00:00:00.000Z`;
    const [{ results: shifts }, { results: members }, { results: reports }, { results: calls }, { results: deptRecords }] = await Promise.all([
      env.DB.prepare('SELECT discord_id, started_at, ended_at, review FROM duty_shifts WHERE started_at < ?2 AND (ended_at IS NULL OR ended_at >= ?1)').bind(from, to).all(),
      env.DB.prepare('SELECT discord_id, tag FROM roster_members').all(),
      env.DB.prepare("SELECT issued_by_id, fields_json, created_at FROM medical_records WHERE kind IN ('report', 'surgery') AND cancelled_at IS NULL AND created_at >= ?1 AND created_at < ?2").bind(from, to).all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT author_id, team_json, created_at FROM call_reports WHERE cancelled_at IS NULL AND created_at >= ?1 AND created_at < ?2').bind(from, to).all().catch(() => ({ results: [] })),
      env.DB.prepare('SELECT bonus_amount, created_at FROM dept_records WHERE bonus_amount > 0 AND cancelled_at IS NULL AND created_at >= ?1 AND created_at < ?2').bind(from, to).all().catch(() => ({ results: [] })),
    ]);
    const tagOf = new Map((members || []).map((m) => [String(m.discord_id), m.tag || '']));
    const coef = (id) => (settings.mode === 'time_rank' ? Number(settings.rankCoef[tagOf.get(String(id))] ?? 1) : 1);
    const json = (text, fallback) => { try { return JSON.parse(text || '') ?? fallback; } catch { return fallback; } };
    const people = (author, team) => new Set([String(author), ...(Array.isArray(team) ? team : []).map((m) => String(m.id))]).size;
    const now = Date.now();
    const out = {};
    for (let ymd = firstYmd; ymd <= lastYmd; ymd = h.addDaysYmd(ymd, 1)) {
      // the day's bounds in Prague time (summer or winter)
      const dayStart = pragueMidnight(ymd);
      const dayEnd = pragueMidnight(h.addDaysYmd(ymd, 1));
      let minutes = 0;
      let duty = 0;
      for (const row of shifts || []) {
        if (row.review === 'rejected') continue;
        const a = Math.max(Date.parse(row.started_at), dayStart);
        const b = Math.min(row.ended_at ? Date.parse(row.ended_at) : now, dayEnd);
        if (b <= a) continue;
        minutes += (b - a) / MINUTE;
        duty += payBetween(settings, a, b).pay * coef(row.discord_id);
      }
      const records = (reports || []).filter((row) => pragueDay(row.created_at) === ymd).reduce((sum, row) => sum + people(row.issued_by_id, json(row.fields_json, {})._team) * Number(settings.recordRate || 0), 0);
      const callsTotal = (calls || []).filter((row) => pragueDay(row.created_at) === ymd).reduce((sum, row) => sum + people(row.author_id, json(row.team_json, [])) * Number(settings.callRate || 0), 0);
      const dept = (deptRecords || []).filter((row) => pragueDay(row.created_at) === ymd).reduce((sum, row) => sum + Number(row.bonus_amount || 0), 0);
      out[ymd] = { duty: Math.round(duty), records: Math.round(records), calls: Math.round(callsTotal), dept: Math.round(dept), total: Math.round(duty) + Math.round(records) + Math.round(callsTotal) + Math.round(dept), minutes: Math.round(minutes) };
    }
    return out;
  }

  return { endAllForPause, route, cron, interaction, isDutyInteraction, activity, loadSettings, dashboard, periodMinutes, accruedOn, accruedRange, pragueMidnight, startShift };
}
