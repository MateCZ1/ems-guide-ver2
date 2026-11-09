// Certifikáty o absolvování kurzu (např. veřejný kurz první pomoci).
//   • druhy kurzů spravuje vedení: název, co kurz obsahoval, volitelná platnost
//     a oddělení, jehož Chief smí certifikáty vystavovat,
//   • certifikát se vystavuje po jednom; podepíše ho ten, kdo ho vystavil
//     (+ razítko SAMS), absolvent nic nepodepisuje,
//   • absolvent ho otevře na odkazu /certifikat/<token> bez přihlášení, nebo
//     ho najde pod svým online ID na stránce „Moje smlouvy a certifikáty“.

import { nextDocNumber } from './doc-numbers.js';

const TOKEN_RE = /^[a-f0-9]{36}$/;
const ONLINE_ID_RE = /^\d{15,22}$/;
// certificates issued by the course system itself (no handwritten signature, only the SAMS stamp)
const AUTO_ISSUER = 'system:courses';

export function createCertificates(h) {
  const esc = h.escapeHtml;
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const text = (value, max) => String(value ?? '').replace(/\r/g, '').trim().slice(0, max);

  function addMonthsYmd(ymd, months) {
    const [y, m, d] = ymd.split('-').map(Number);
    const target = new Date(Date.UTC(y, m - 1 + months, 1));
    const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(d, last));
    return target.toISOString().slice(0, 10);
  }

  function stateOf(row, today = h.pragueDate()) {
    if (row.revoked_at) return 'revoked';
    if (row.valid_to && today > row.valid_to) return 'expired';
    return 'valid';
  }

  const courseView = (row) => ({
    id: row.id, name: row.name, description: row.description || '', validityMonths: Number(row.validity_months) || 0,
    departmentId: row.department_id || '', active: Boolean(row.active), updatedAt: row.updated_at, updatedBy: row.updated_by_name || '',
  });

  function certificateView(row, env, request) {
    return {
      id: row.id, number: row.number, courseId: row.course_id, courseName: row.course_name, courseDescription: row.course_description || '',
      departmentId: row.department_id || '', holderName: row.holder_name, holderOnlineId: row.holder_online_id || '',
      completedOn: row.completed_on, validTo: row.valid_to || null, note: row.note || '',
      issuedByName: row.issued_by_name, issuedByRole: row.issued_by_role || '', issuedById: row.issued_by_id || '', createdAt: row.created_at,
      revokedAt: row.revoked_at || null, revokedBy: row.revoked_by_name || '', revokeReason: row.revoke_reason || '',
      state: stateOf(row), publicUrl: publicUrl(env, row.public_token, request),
    };
  }

  function publicUrl(env, token, request) {
    const base = String(env.SITE_URL || '').trim().replace(/\/+$/, '') || (request ? new URL(request.url).origin : '');
    return `${base}/certifikat/${token}`;
  }

  // who may issue a course's certificates: leadership, or the Chief of the
  // course's department
  async function canIssue(env, session, course) {
    if (h.isAdmin(session)) return true;
    return Boolean(course?.department_id) && h.canEditDepartment(env, session, course.department_id);
  }

  // ---------- the certificate sheet (shared by the intranet and the public page) ----------
  function sheetHtml(c) {
    const state = c.revokedAt ? 'revoked' : c.validTo && h.pragueDate() > c.validTo ? 'expired' : 'valid';
    const stamp = state === 'revoked' ? `Certifikát zrušen dne ${h.czDateLong(h.pragueDate(new Date(c.revokedAt)))}`
      : state === 'expired' ? `Platnost skončila dne ${h.czDateLong(c.validTo)}` : '';
    const surname = h.signatureSurname(c.issuedByName);
    return `<article class="ct-cert${stamp ? ' void' : ''}">
      ${stamp ? `<div class="ct-void" role="note">${esc(stamp.toUpperCase())}</div>` : ''}
      <div class="ct-cert-frame">
        <div class="ct-cert-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Los Santos · licence HC-96</small></div><div class="ct-num">Číslo certifikátu<b>${esc(c.number || 'SAMS-CRT-…')}</b></div></div>
        <p class="ct-cert-kicker">Certifikát</p>
        <p class="ct-cert-sub">o absolvování kurzu</p>
        <p class="ct-cert-lead">San Andreas Medical Services potvrzuje, že</p>
        <p class="ct-cert-name">${esc(c.holderName || 'jméno absolventa')}</p>
        <p class="ct-cert-lead">úspěšně absolvoval/a kurz</p>
        <p class="ct-cert-course">${esc(c.courseName || 'název kurzu')}</p>
        ${c.courseDescription ? `<p class="ct-cert-desc">${esc(c.courseDescription).replace(/\n/g, '<br>')}</p>` : ''}
        ${c.note ? `<p class="ct-cert-desc">${esc(c.note).replace(/\n/g, '<br>')}</p>` : ''}
        <div class="ct-cert-facts">
          <span><small>Datum absolvování</small><b>${esc(h.czDateLong(c.completedOn) || '—')}</b></span>
          <span><small>Platnost</small><b>${c.validTo ? `do ${esc(h.czDateLong(c.validTo))}` : 'bez omezení'}</b></span>
        </div>
        <div class="ct-cert-sign">
          <div class="ct-line">${c.issuedById === AUTO_ISSUER ? '' : `<span class="ct-sig">${esc(surname)}</span>`}${h.SAMS_STAMP_SVG}</div>
          <div class="ct-who"><b>${esc(c.issuedByName || '')}</b><span>${esc(c.issuedByRole || '')}${c.issuedByRole ? '<br>' : ''}${c.issuedById === AUTO_ISSUER ? 'dne' : 'vystavil/a za SAMS dne'} ${esc(h.czDateLong(h.pragueDate(new Date(c.createdAt || Date.now()))))}</span></div>
        </div>
        <div class="ct-foot"><span>Certifikát č. ${esc(c.number || '')}</span><span>Pravost ověříte na odkazu certifikátu v systému San Andreas Medical Services</span></div>
      </div>
    </article>`;
  }

  // ---------- intranet API ----------
  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/certificates') && !path.startsWith('/api/certificate-courses')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'GET' ? {} : await request.json().catch(() => ({}));
    const admin = h.isAdmin(session);

    // courses (leadership)
    if (path === '/api/certificate-courses' && method === 'POST') {
      if (!admin) return h.json({ ok: false, error: 'Druhy kurzů spravuje vedení.' }, 403);
      const name = line(input.name, 150);
      if (name.length < 3) return h.json({ ok: false, error: 'Napiš název kurzu.' }, 400);
      const months = Math.round(Number(input.validityMonths) || 0);
      if (months < 0 || months > 12) return h.json({ ok: false, error: 'Platnost je 1–12 měsíců, nebo bez omezení.' }, 400);
      const departmentId = String(input.departmentId || '').trim();
      if (departmentId && !(await env.DB.prepare('SELECT 1 AS x FROM roster_departments WHERE id = ?1').bind(departmentId).first())) return h.json({ ok: false, error: 'Neznámé oddělení.' }, 400);
      const values = [name, text(input.description, 1500) || null, months, departmentId || null, nowIso(), session.displayName || null];
      if (input.id) {
        const row = await env.DB.prepare('SELECT id FROM certificate_courses WHERE id = ?1').bind(String(input.id)).first();
        if (!row) return h.json({ ok: false, error: 'Kurz nenalezen.' }, 404);
        await env.DB.prepare('UPDATE certificate_courses SET name = ?2, description = ?3, validity_months = ?4, department_id = ?5, updated_at = ?6, updated_by_name = ?7, active = 1 WHERE id = ?1').bind(row.id, ...values).run();
        await h.logActivity(env, session, 'certificate.course_update', name, { id: row.id });
        return h.json({ ok: true, id: row.id });
      }
      const id = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO certificate_courses (id, name, description, validity_months, department_id, updated_at, updated_by_name, created_at, active) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?6, 1)').bind(id, ...values).run();
      await h.logActivity(env, session, 'certificate.course_create', name, { id });
      return h.json({ ok: true, id });
    }
    if (path === '/api/certificate-courses' && method === 'DELETE') {
      if (!admin) return h.json({ ok: false, error: 'Druhy kurzů spravuje vedení.' }, 403);
      const row = await env.DB.prepare('SELECT id, name FROM certificate_courses WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Kurz nenalezen.' }, 404);
      await env.DB.prepare('UPDATE certificate_courses SET active = 0 WHERE id = ?1').bind(row.id).run();
      await h.logActivity(env, session, 'certificate.course_archive', row.name, { id: row.id });
      return h.json({ ok: true });
    }

    // overview: leadership sees everything; a Chief the courses of their department
    if (path === '/api/certificates' && method === 'GET') {
      const departmentId = String(url.searchParams.get('departmentId') || '').trim();
      if (departmentId && !(await h.canEditDepartment(env, session, departmentId))) return h.json({ ok: false, error: 'Certifikáty oddělení spravuje Chief oddělení a vedení.' }, 403);
      if (!departmentId && !admin) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
      const [{ results: courses }, { results: rows }, { results: departments }] = await Promise.all([
        env.DB.prepare(`SELECT * FROM certificate_courses ${departmentId ? 'WHERE department_id = ?1' : ''} ORDER BY active DESC, name ASC`).bind(...(departmentId ? [departmentId] : [])).all(),
        env.DB.prepare(`SELECT * FROM certificates ${departmentId ? 'WHERE department_id = ?1' : ''} ORDER BY created_at DESC LIMIT 500`).bind(...(departmentId ? [departmentId] : [])).all(),
        env.DB.prepare('SELECT id, name FROM roster_departments ORDER BY sort_order ASC, name ASC').all(),
      ]);
      return h.json({
        ok: true, canManageCourses: admin && !departmentId, canDelete: h.isSuperAdmin(session),
        courses: (courses || []).map(courseView), certificates: (rows || []).map((row) => certificateView(row, env, request)),
        departments: (departments || []).map((row) => ({ id: row.id, name: row.name })),
        me: { name: await h.issuerName(env, session), role: await h.issuerRole(env, session) },
      });
    }
    if (path === '/api/certificates/preview' && method === 'POST') {
      const course = await env.DB.prepare('SELECT * FROM certificate_courses WHERE id = ?1').bind(String(input.courseId || '')).first();
      if (course && !(await canIssue(env, session, course))) return h.json({ ok: false, error: 'Tento kurz nemůžeš vystavovat.' }, 403);
      if (!course && !admin && !(await anyChief(env, session))) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
      const completedOn = h.isYmd(input.completedOn) ? input.completedOn : h.pragueDate();
      const months = Number(course?.validity_months) || 0;
      return h.json({ ok: true, html: sheetHtml({
        number: '', courseName: course?.name || '', courseDescription: course?.description || '', holderName: line(input.holderName, 80),
        completedOn, validTo: months ? addMonthsYmd(completedOn, months) : null, note: text(input.note, 600),
        issuedByName: await h.issuerName(env, session), issuedByRole: line(input.issuedByRole, 120) || await h.issuerRole(env, session), createdAt: nowIso(),
      }) });
    }
    if (path === '/api/certificates' && method === 'POST') {
      const course = await env.DB.prepare('SELECT * FROM certificate_courses WHERE id = ?1 AND active = 1').bind(String(input.courseId || '')).first();
      if (!course) return h.json({ ok: false, error: 'Vyber kurz.' }, 400);
      if (!(await canIssue(env, session, course))) return h.json({ ok: false, error: 'Certifikáty tohoto kurzu vystavuje vedení a Chief jeho oddělení.' }, 403);
      const holderName = line(input.holderName, 80);
      if (holderName.length < 3) return h.json({ ok: false, error: 'Napiš jméno a příjmení absolventa.' }, 400);
      const holderOnlineId = String(input.holderOnlineId || '').trim();
      if (holderOnlineId && !ONLINE_ID_RE.test(holderOnlineId)) return h.json({ ok: false, error: 'Online ID absolventa je číslo (Discord ID, 17–19 číslic).' }, 400);
      const completedOn = String(input.completedOn || '');
      if (!h.isYmd(completedOn) || completedOn > h.pragueDate()) return h.json({ ok: false, error: 'Zadej datum absolvování (ne v budoucnu).' }, 400);
      const months = Number(course.validity_months) || 0;
      const year = h.pragueDate().slice(0, 4);
      const id = crypto.randomUUID();
      const token = Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, '0')).join('');
      const issuedByName = await h.issuerName(env, session);
      const issuedByRole = line(input.issuedByRole, 120) || await h.issuerRole(env, session) || null;
      let number = null;
      for (let attempt = 0; attempt < 4 && !number; attempt += 1) {
        const candidate = await nextDocNumber(env, 'certificates', `SAMS-CRT-${year}-`);
        try {
          await env.DB.prepare(`INSERT INTO certificates (id, number, course_id, course_name, course_description, department_id, holder_name, holder_online_id, completed_on, valid_to, note,
              issued_by_id, issued_by_name, issued_by_role, created_at, public_token) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`)
            .bind(id, candidate, course.id, course.name, course.description || null, course.department_id || null, holderName, holderOnlineId || null, completedOn,
              months ? addMonthsYmd(completedOn, months) : null, text(input.note, 600) || null, session.sub, issuedByName, issuedByRole, nowIso(), token).run();
          number = candidate;
        } catch (error) {
          if (!/UNIQUE/i.test(String(error?.message || error))) throw error; // the number was just taken; try again
        }
      }
      if (!number) return h.json({ ok: false, error: 'Certifikát se nepodařilo uložit, zkus to prosím znovu.' }, 500);
      await h.logActivity(env, session, 'certificate.issue', `${number} — ${course.name} (${holderName})`, { id });
      const link = publicUrl(env, token, request);
      // the holder gets the link by DM when we know their online ID (best effort)
      if (holderOnlineId) await h.sendDiscordDm(env, holderOnlineId, `🎓 San Andreas Medical Services ti vystavila certifikát o absolvování kurzu **${course.name}** (č. ${number}).\n${link}`).catch(() => null);
      return h.json({ ok: true, id, number, publicUrl: link });
    }
    if (path === '/api/certificates/detail' && method === 'GET') {
      const row = await env.DB.prepare('SELECT * FROM certificates WHERE id = ?1').bind(String(url.searchParams.get('id') || '')).first();
      if (!row || !(await canSee(env, session, row))) return h.json({ ok: false, error: 'Certifikát nenalezen.' }, 404);
      const certificate = certificateView(row, env, request);
      return h.json({ ok: true, certificate, html: sheetHtml(certificate) });
    }
    if (path === '/api/certificates/revoke' && method === 'POST') {
      const row = await env.DB.prepare('SELECT * FROM certificates WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row || !(await canSee(env, session, row))) return h.json({ ok: false, error: 'Certifikát nenalezen.' }, 404);
      if (row.revoked_at) return h.json({ ok: false, error: 'Certifikát už je zrušený.' }, 400);
      await env.DB.prepare('UPDATE certificates SET revoked_at = ?2, revoked_by_name = ?3, revoke_reason = ?4 WHERE id = ?1')
        .bind(row.id, nowIso(), session.displayName || null, line(input.reason, 300) || null).run();
      await h.logActivity(env, session, 'certificate.revoke', `${row.number} — ${row.holder_name}`, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/certificates' && method === 'DELETE') {
      if (!h.isSuperAdmin(session)) return h.json({ ok: false, error: 'Certifikát může smazat jen super admin. Můžeš ho zrušit.' }, 403);
      const row = await env.DB.prepare('SELECT id, number, holder_name FROM certificates WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Certifikát nenalezen.' }, 404);
      await env.DB.prepare('DELETE FROM certificates WHERE id = ?1').bind(row.id).run();
      await h.logActivity(env, session, 'certificate.delete', `${row.number} — ${row.holder_name}`, { id: row.id });
      return h.json({ ok: true });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  // a passed final test in the intranet courses: one certificate per person and course
  // (a revoked one can be replaced by passing again)
  async function issueForCourse(env, { courseId, holderOnlineId, holderName, completedOn }) {
    const course = await env.DB.prepare('SELECT * FROM certificate_courses WHERE id = ?1 AND active = 1').bind(courseId).first();
    if (!course) return null;
    const existing = await env.DB.prepare('SELECT number, public_token FROM certificates WHERE course_id = ?1 AND holder_online_id = ?2 AND revoked_at IS NULL').bind(course.id, String(holderOnlineId)).first();
    if (existing) return { number: existing.number, publicUrl: publicUrl(env, existing.public_token), existing: true };
    const months = Number(course.validity_months) || 0;
    const year = h.pragueDate().slice(0, 4);
    const id = crypto.randomUUID();
    const token = Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, '0')).join('');
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const number = await nextDocNumber(env, 'certificates', `SAMS-CRT-${year}-`);
      try {
        await env.DB.prepare(`INSERT INTO certificates (id, number, course_id, course_name, course_description, department_id, holder_name, holder_online_id, completed_on, valid_to, note,
            issued_by_id, issued_by_name, issued_by_role, created_at, public_token) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, NULL, ?11, ?12, ?13, ?14, ?15)`)
          .bind(id, number, course.id, course.name, course.description || null, course.department_id || null, line(holderName, 80), String(holderOnlineId), completedOn,
            months ? addMonthsYmd(completedOn, months) : null, AUTO_ISSUER, 'San Andreas Medical Services', 'Vystaveno po složení závěrečného testu kurzu', nowIso(), token).run();
        return { number, publicUrl: publicUrl(env, token) };
      } catch (error) {
        if (!/UNIQUE/i.test(String(error?.message || error))) throw error;
      }
    }
    return null;
  }

  async function canSee(env, session, row) {
    if (h.isAdmin(session)) return true;
    return Boolean(row.department_id) && h.canEditDepartment(env, session, row.department_id);
  }
  async function anyChief(env, session) {
    const row = await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND is_chief = 1').bind(session.sub).first();
    return Boolean(row);
  }

  // departments whose Chief has a course to issue (for the department menu)
  async function departmentHasCourses(env, departmentId) {
    const row = await env.DB.prepare('SELECT 1 AS x FROM certificate_courses WHERE department_id = ?1 AND active = 1').bind(departmentId).first().catch(() => null);
    return Boolean(row);
  }

  // ---------- public ----------
  async function publicPage(request, env, token) {
    const site = h.publicSite();
    const missing = () => site.shell(env, { title: 'Certifikát nenalezen', status: 404, body: '<section class="ph-section ph-wrap ph-narrow"><h1>Certifikát nenalezen</h1><p>Odkaz je neplatný nebo certifikát už neexistuje. Certifikáty vydané na vaše online ID najdete na stránce <a href="/ucet">Můj účet</a>.</p></section>' });
    if (!env.DB || !TOKEN_RE.test(token)) return missing();
    const row = await env.DB.prepare('SELECT * FROM certificates WHERE public_token = ?1').bind(token).first();
    if (!row) return missing();
    const c = certificateView(row, env, request);
    const banner = {
      valid: ['accepted', 'Platný certifikát', c.validTo ? `Platí do ${h.czDateLong(c.validTo)}.` : 'Platí bez omezení.'],
      expired: ['rejected', 'Platnost skončila', `Platnost skončila ${h.czDateLong(c.validTo)}. Pro obnovení absolvujte kurz znovu.`],
      revoked: ['rejected', 'Certifikát byl zrušen', `Zrušen ${h.czDateLong(h.pragueDate(new Date(c.revokedAt)))}${c.revokeReason ? ` — ${c.revokeReason}` : ''}.`],
    }[c.state];
    const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Certifikát č. ${esc(c.number)}</p><h1>${esc(c.courseName)}</h1><p class="ph-lead">Absolvent: ${esc(c.holderName)} · ${esc(h.czDateLong(c.completedOn))}</p></div></section>
<section class="ph-section ph-cert-doc"><div class="ph-wrap">
  <div class="ph-card ph-contract-state"><span class="ph-pill s-${banner[0]}">${esc(banner[1])}</span><span>${esc(banner[2])}</span></div>
  <div class="ct-cert-wrap">${sheetHtml(c)}</div>
  <p class="ph-small ph-contract-note">Certifikát je veden elektronicky v systému San Andreas Medical Services; tento odkaz slouží i k ověření jeho pravosti. Certifikáty vydané na vaše online ID najdete také na stránce <a href="/ucet">Můj účet</a>.</p>
</div></section>`;
    return site.shell(env, { title: `Certifikát ${c.number}`, body, head: `<link rel="stylesheet" href="/contract.css?v=${site.assetVersion()}"><script src="/contract.js?v=${site.assetVersion()}" defer></script>` });
  }

  // "Moje smlouvy a certifikáty": certificates issued to this online ID
  async function visitorCertificates(env, onlineId) {
    if (!ONLINE_ID_RE.test(String(onlineId || '')) || !env.DB) return [];
    const { results } = await env.DB.prepare('SELECT * FROM certificates WHERE holder_online_id = ?1 ORDER BY completed_on DESC LIMIT 100').bind(String(onlineId)).all().catch(() => ({ results: [] }));
    return (results || []).map((row) => ({ number: row.number, courseName: row.course_name, completedOn: row.completed_on, validTo: row.valid_to || null, state: stateOf(row), path: `/certifikat/${row.public_token}` }));
  }

  return { route, publicPage, visitorCertificates, departmentHasCourses, issueForCourse };
}
