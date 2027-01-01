import { nextDocNumber } from './doc-numbers.js';
import { createPublicSite } from './public-site.js';
import { createDuty } from './duty.js';
import { createCertificates } from './certificates.js';
import { createMedicalRecords } from './medical-records.js';
import { createCallReports } from './call-reports.js';
import { createDeptRecords } from './dept-records.js';
import { createPsychTests } from './psych-tests.js';
import { createLicenseExams } from './license-exams.js';
import { createBookings } from './bookings.js';
import { createAls } from './als.js';
import { createEmergency } from './emergency.js';
import { createFieldMeds } from './field-meds.js';
import { createStaffPhotos } from './staff-photos.js';
import { createStaffExpenses } from './staff-expenses.js';
import { createPayouts } from './payouts.js';
import { createServerReset } from './server-reset.js';
import { createSales } from './sales.js';
import { createContinuation } from './continuation.js';
import { createAgencyTreatments } from './agency-treatments.js';
import { createGovSettlements } from './gov-settlements.js';
import { createDiscordLogging } from './discord-logging.js';
const API = 'https://discord.com/api/v10';
const AUTHORIZE_URL = 'https://discord.com/oauth2/authorize';
const TOKEN_URL = 'https://discord.com/api/oauth2/token';
const SESSION_COOKIE = 'ems_session';
const STATE_COOKIE = 'ems_oauth_state';

const REALM_ROLES = {
  '1588145090419761162': 'field',
  '1588145233403580476': 'hospital',
  '1588145285417271388': 'psychiatry',
  '1588145350827450459': 'training',
};
const ALL_ACCESS_ROLE = '1588144827831165153';
const SUPER_ADMIN_ROLE = '1588145033268170894';

// The public hospital website (no login) lives in public-site.js; it gets the
// worker's helpers on first use.
let publicSiteInstance = null;
let dutyInstance = null;
// Zápis do služby (duty.js)
let certificatesInstance = null;
let medicalRecordsInstance = null;
let callReportsInstance = null;
let deptRecordsInstance = null;
let psychTestsInstance = null;
let licenseExamsInstance = null;
let bookingsInstance = null;
const bookings = () => (bookingsInstance ||= createBookings({ publicSite: () => publicSite(), json, escapeHtml, foldText, notify, sendDiscordDm, readVisitor, logActivity, issuerName, canViewDepartment, canEditDepartment }));
const licenseExams = () => (licenseExamsInstance ||= createLicenseExams({ psychTests: () => psychTests(), deptRecords: () => deptRecords(), agencyTreatments: () => agencyTreatments(), json, foldText, issuerName, logActivity, pragueDate, dutyActivity: (env, id) => duty().activity(env, id) }));
const psychTests = () => (psychTestsInstance ||= createPsychTests({ deptRecords: () => deptRecords(), agencyTreatments: () => agencyTreatments(), json, escapeHtml, foldText, issuerName, logActivity, pragueDate, czDateTime, czDateLong, publicSite, dutyActivity: (env, id) => duty().activity(env, id) }));
let emergencyInstance = null;
let fieldMedsInstance = null;
let staffPhotosInstance = null;
let staffExpensesInstance = null;
let payoutsInstance = null;
let serverResetInstance = null;
let salesInstance = null;
let continuationInstance = null;
let agencyTreatmentsInstance = null;
let discordLoggingInstance = null;
let govSettlementsInstance = null;
const govSettlements = () => (govSettlementsInstance ||= createGovSettlements({ json, escapeHtml, isAdmin, logActivity, notify, botNotify, sendDiscordDm, rateLimited, siteLink, pragueDate, pragueHour, addDaysYmd, isYmd, czDateLong, czDateTime, formatMoney, issuerName, issuerRole, signatureSurname, publicSite, staffExpenses: () => staffExpenses(), get SAMS_STAMP_SVG() { return SAMS_STAMP_SVG; } }));
const discordLogging = () => (discordLoggingInstance ||= createDiscordLogging({ json, isSuperAdmin, logActivity, botNotify, pragueDate, botToken, discordErrorText, agencyTreatments: () => agencyTreatments(), staffExpenses: () => staffExpenses(), activeSuspension, pauseSetting }));
const agencyTreatments = () => (agencyTreatmentsInstance ||= createAgencyTreatments({ json, isAdmin, isSuperAdmin, logActivity, pragueDate, addDaysYmd, isYmd }));
const staffExpenses = () => (staffExpensesInstance ||= createStaffExpenses({ json, isAdmin, isSuperAdmin, logActivity, notify, adminDiscordIds, pragueDate, isYmd, periodSettings: (env) => govSettlements().loadSettings(env) }));
const payouts = () => (payoutsInstance ||= createPayouts({ json, isAdmin, isSuperAdmin, logActivity, notify, sendDiscordDm, pragueDate, staffExpenses: () => staffExpenses() }));
// dotaz na pokračování: offboarding goes through the same endpoint as Personál → Ukončit
async function offboardForLetter(env, session, discordId, reason) {
  const response = await offboardRosterMember(new Request('https://internal/offboard', { method: 'POST', body: JSON.stringify({ discordId, reason }) }), env, session);
  const body = await response.json().catch(() => ({}));
  return { ...body, status: response.status };
}
const continuation = () => (continuationInstance ||= createContinuation({ json, isAdmin, logActivity, pragueDate, readBody, escapeHtml, signatureSurname, SAMS_STAMP_SVG, siteLink, sendDiscordDm, notify, botNotify, adminDiscordIds, membersOnLeave, activeSuspension, offboard: offboardForLetter, pauseSetting }));
const sales = () => (salesInstance ||= createSales({ json, isAdmin, isSuperAdmin, logActivity, pragueDate, isYmd, addDaysYmd, foldText, loadRosterPositions }));
const serverReset = () => (serverResetInstance ||= createServerReset({ json, isSuperAdmin, logActivity, sendDiscordDm, pragueDate, offboardDiscord }));
const staffPhotos = () => (staffPhotosInstance ||= createStaffPhotos({ json, isAdmin, logActivity, notify, adminDiscordIds }));
const certificates = () => (certificatesInstance ||= createCertificates({ json, escapeHtml, isAdmin, isSuperAdmin, canEditDepartment, logActivity, sendDiscordDm, pragueDate, isYmd, czDateLong, issuerName, issuerRole, signatureSurname, publicSite, get SAMS_STAMP_SVG() { return SAMS_STAMP_SVG; } }));
const medicalRecords = () => (medicalRecordsInstance ||= createMedicalRecords({ agencyTreatments: () => agencyTreatments(), json, escapeHtml, isAdmin, isSuperAdmin, logActivity, rateLimited, pragueDate, isYmd, czDateLong, czDateTime, issuerName, issuerRole, signatureSurname, loadRosterPositions, publicSite, get SAMS_STAMP_SVG() { return SAMS_STAMP_SVG; } }));
const callReports = () => (callReportsInstance ||= createCallReports({ agencyTreatments: () => agencyTreatments(), canMeds: (env, session) => fieldMeds().allowed(env, session), json, escapeHtml, isAdmin, isSuperAdmin, logActivity, pragueDate, isYmd, czDateLong, czDateTime, issuerName, signatureSurname, publicSite, foldText, dutyActivity: (env, id) => duty().activity(env, id), get SAMS_STAMP_SVG() { return SAMS_STAMP_SVG; } }));
const deptRecords = () => (deptRecordsInstance ||= createDeptRecords({ agencyTreatments: () => agencyTreatments(), json, escapeHtml, isAdmin, isSuperAdmin, logActivity, pragueDate, pragueHour, addDaysYmd, notify, botNotify, siteLink, departmentLeaders, czDateLong, czDateTime, issuerName, signatureSurname, publicSite, foldText, canViewDepartment, canDepartment, rankScope, rankAllows, dutyActivity: (env, id) => duty().activity(env, id), get SAMS_STAMP_SVG() { return SAMS_STAMP_SVG; } }));
let alsInstance = null;
const als = () => (alsInstance ||= createAls({ json, isSuperAdmin, loadRosterPositions, logActivity, pragueDate,
  addCredentials: (env, discordId, codes, byName, options) => publicSite().addCredentials(env, discordId, codes, byName, options),
  issueCourseCertificate: (env, args) => certificates().issueForCourse(env, args) }));
const fieldMeds = () => (fieldMedsInstance ||= createFieldMeds({ json, isAdmin, loadRosterPositions }));
const emergency = () => (emergencyInstance ||= createEmergency({ json, isAdmin, isSuperAdmin, discordErrorText, logActivity, notify, botNotify, botToken, activeSuspension, startShift: (env, id, source) => duty().startShift(env, id, source) }));
const duty = () => (dutyInstance ||= createDuty({ pauseSetting, json, isAdmin, isSuperAdmin, canEditDepartment, logActivity, notify, sendDiscordDm, botToken, loadBotConfig, notifyGuildId, changeMemberRole, activeSuspension, pragueDate, addDaysYmd, isYmd, discordErrorText }));
const publicSite = () => (publicSiteInstance ||= createPublicSite({ bookings: () => bookings(), json, escapeHtml, isAdmin, logActivity, notify, adminDiscordIds, botNotify, rateLimited, siteLink, readVisitor, fetchGuildRoles, fetchAllGuildMembers, changeMemberRole, isSuperAdmin, notifyGuild: async (env) => notifyGuildId(env, await loadBotConfig(env)), staffPhotoMap: (env) => staffPhotos().approvedMap(env), visitorContracts, visitorCertificates: (env, id) => certificates().visitorCertificates(env, id), departmentLeaders, sendDiscordDm, fetchBotGuilds, canEditDepartment, canDepartment }));

async function rateLimited(env, binding, key) {
  if (!env[binding]) return false;
  try {
    const { success } = await env[binding].limit({ key: String(key) });
    return !success;
  } catch (error) {
    console.error(`rate limit check failed (${binding}):`, error?.message || error);
    return false;
  }
}

function resolveRealms(roles) {
  if (roles.includes(ALL_ACCESS_ROLE)) return ['all'];
  const realms = new Set();
  for (const roleId of roles) {
    const realm = REALM_ROLES[roleId];
    if (realm) realms.add(realm);
  }
  return [...realms];
}

export default {
  async fetch(request, env) {
    try {
      const response = await route(request, env);
      // a login renewed on the way in gets its new cookie on the way out
      const renewed = pendingSessionCookies.get(request);
      if (!renewed) return response;
      const copy = new Response(response.body, response);
      copy.headers.append('Set-Cookie', renewed);
      return copy;
    } catch (error) {
      const { pathname } = new URL(request.url);
      console.error(`EMS error (${request.method} ${pathname}):`, error?.message || error);
      if (pathname.startsWith('/api/')) {
        return json({ ok: false, error: 'Na serveru nastala neočekávaná chyba. Zkus to prosím znovu, případně kontaktuj správce.' }, 500);
      }
      if (pathname.startsWith('/auth/')) {
        return messagePage('Přihlášení se nepodařilo', 'Nastala technická chyba. Zkus přihlášení znovu nebo kontaktuj správce.', 500);
      }
      return messagePage('Nastala chyba', 'Stránku se nepodařilo načíst. Zkus ji obnovit nebo kontaktuj správce.', 500, false);
    }
  },
  async scheduled(event, env, ctx) {
    // every 15 minutes: "still on duty?" checks and forgotten shifts
    if (event.cron === '*/15 * * * *') {
      ctx.waitUntil((async () => { if (!(await pauseSetting(env))) await duty().cron(env); })().catch((error) => console.error('duty check failed:', error?.message || error)));
      return;
    }
    if (event.cron === '0 23 * * *') {
      ctx.waitUntil(
        fullRosterResync(env).catch((error) => console.error('nightly roster resync failed:', error?.message || error))
      );
      return;
    }
    ctx.waitUntil(hourlyJobs(env, new Date(event.scheduledTime || Date.now())));
  },
};

// Only these routes behave differently while a test is in progress, so only
// they pay for the D1 lookup (not every image, stylesheet and API call).
const ACTIVE_TEST_PATHS = new Set([
  '/api/session', '/api/test', '/api/test/submit', '/api/questions',
  '/api/practice', '/api/practice/answer', '/api/scenarios', '/data.js',
]);

async function route(request, env) {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    // other *.workers.dev sites count as "same site" for the cookie, so check the exact origin
    const fetchSite = request.headers.get('Sec-Fetch-Site');
    const origin = request.headers.get('Origin');
    if ((fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') || (!fetchSite && origin && origin !== url.origin)) {
      return new Response(JSON.stringify({ ok: false, error: 'Požadavek nepřišel z tohoto webu.' }), { status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    }
  }

  if (url.pathname === '/robots.txt') {
    // the public hospital site may be indexed; the intranet and everything behind it not
    return new Response('User-agent: *\nAllow: /$\nAllow: /aktuality\nAllow: /oddeleni\nAllow: /vedeni\nAllow: /kariera\nAllow: /stiznosti\nAllow: /kontakt\nAllow: /cenik\nAllow: /stav$\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  // a visitor of the public website signs in with Discord only to fill in a
  // department's form (e.g. a psychotest request) — no intranet access
  if (url.pathname === '/prihlaseni' && request.method === 'GET') {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await rateLimited(env, 'LOGIN_LIMITER', ip)) return htmlPage(messagePageHtml('Příliš mnoho pokusů', 'Zkuste to znovu za chvíli.'), 429);
    return beginVisitorLogin(request, env);
  }
  if (url.pathname === '/odhlaseni' && request.method === 'GET') {
    const headers = new Headers({ Location: visitorReturnPath(url.searchParams.get('next')), 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', cookie(VISITOR_COOKIE, '', 0, request));
    return new Response(null, { status: 302, headers });
  }
  // the public hospital website: no login, its own pages, forms and pictures
  const publicResponse = await publicSite().route(request, env);
  if (publicResponse) return publicResponse;
  // the logo, and the snowdrift of the Christmas decorations, are on the public website too
  if (['/assets/server-icon.png', '/assets/xmas-drift-corner.webp', '/assets/xmas-drift-strip.webp', '/assets/xmas-tree.webp', '/assets/xmas-bauble.webp', '/assets/xmas-gifts.webp', '/assets/xmas-jehlici.webp', '/assets/xmas-namraza.webp', '/assets/xmas-palmy.webp', '/assets/xmas-svetla.webp'].includes(url.pathname) || /^\/assets\/web\/[a-z-]+\.jpg$/.test(url.pathname)) return secure(await env.ASSETS.fetch(request), false);
  // contracts are readable (and signable) by the other party without a login
  if (['/contract.css', '/contract.js', '/look.js', '/glass.css', '/glass.js', '/season.js'].includes(url.pathname)) {
    // revalidated every time (ETag), so a deploy never leaves an old pager in the browser
    const asset = secure(await env.ASSETS.fetch(request), false);
    asset.headers.set('Cache-Control', 'public, no-cache');
    return asset;
  }
  const certificateRoute = url.pathname.match(/^\/certifikat\/([^/]+)$/);
  if (certificateRoute && ['GET', 'HEAD'].includes(request.method)) return certificates().publicPage(request, env, certificateRoute[1]);
  // lékařské záznamy: bez přihlášení na odkazu, nebo podle ID záznamu
  if (url.pathname === '/zaznam' && ['GET', 'HEAD'].includes(request.method)) return medicalRecords().lookupPage(request, env, url);
  const callReportRoute = url.pathname.match(/^\/vyjezd\/([^/]+)$/);
  if (callReportRoute && ['GET', 'HEAD'].includes(request.method)) return callReports().publicPage(request, env, callReportRoute[1]);
  if (url.pathname === '/overeni-psychotestu' && ['GET', 'HEAD'].includes(request.method)) return psychTests().verifyPage(request, env, url);
  const deptRecordRoute = url.pathname.match(/^\/dokument\/([^/]+)$/);
  if (deptRecordRoute && ['GET', 'HEAD'].includes(request.method)) return deptRecords().publicPage(request, env, deptRecordRoute[1]);
  const medicalRecordRoute = url.pathname.match(/^\/zaznam\/([^/]+)$/);
  if (medicalRecordRoute && ['GET', 'HEAD'].includes(request.method)) return medicalRecords().publicPage(request, env, medicalRecordRoute[1]);
  // vyúčtování pro vládu: čte kdokoli s odkazem, rozhoduje ověřená odpovědná osoba
  const settlementRoute = url.pathname.match(/^\/vyuctovani\/([^/]+)$/);
  if (settlementRoute && ['GET', 'HEAD', 'POST'].includes(request.method)) {
    const raw = cookies(request)[SETTLEMENT_SIGNER_COOKIE];
    const checked = raw ? await verify(raw, env.SESSION_SECRET, 'signer') : null;
    return govSettlements().publicPage(request, env, settlementRoute[1], checked && checked.settlement === settlementRoute[1] ? checked : null);
  }
  const settlementVerify = url.pathname.match(/^\/vyuctovani\/([a-f0-9]{36})\/overit$/);
  if (settlementVerify && request.method === 'GET') {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await rateLimited(env, 'LOGIN_LIMITER', ip)) return htmlPage(messagePageHtml('Příliš mnoho pokusů', 'Zkus to znovu za chvíli.'), 429);
    return beginOnlineIdCheck(request, env, { purpose: 'settlement', settlement: settlementVerify[1] });
  }
  const contractRoute = url.pathname.match(/^\/smlouva\/([^/]+)$/);
  if (contractRoute && ['GET', 'HEAD', 'POST'].includes(request.method)) return publicContract(request, env, contractRoute[1]);
  const contractVerify = url.pathname.match(/^\/smlouva\/([a-f0-9]{36})\/overit$/);
  if (contractVerify && request.method === 'GET') {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await rateLimited(env, 'LOGIN_LIMITER', ip)) return htmlPage(messagePageHtml('Příliš mnoho pokusů', 'Zkus to znovu za chvíli.'), 429);
    return beginContractVerification(request, env, contractVerify[1]);
  }

  if (url.pathname === '/auth/login' || url.pathname === '/auth/callback') {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (await rateLimited(env, 'LOGIN_LIMITER', ip)) {
      return new Response('Příliš mnoho pokusů o přihlášení. Zkus to znovu za chvíli.', {
        status: 429,
        headers: securityHeaders('text/plain; charset=utf-8'),
      });
    }
  }
  if (url.pathname === '/auth/login' && request.method === 'GET') return beginLogin(request, env);
  if (url.pathname === '/auth/callback' && request.method === 'GET') return finishLogin(request, env);
  if (url.pathname === '/auth/logout') {
    if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { ...securityHeaders('text/plain; charset=utf-8'), Allow: 'POST' } });
    // A cross-site form could still POST here (the response just clears the
    // cookie, it needs none), so only accept requests from this site itself.
    // Our own plain <form> posts (e.g. on the "no section" page) arrive with
    // "Origin: null" because every page sets Referrer-Policy: no-referrer, so
    // the browser's Sec-Fetch-Site decides when it's there.
    const origin = request.headers.get('Origin');
    const fetchSite = request.headers.get('Sec-Fetch-Site');
    const crossSite = fetchSite
      ? !['same-origin', 'none'].includes(fetchSite)
      : Boolean(origin && origin !== 'null' && origin !== url.origin);
    if (crossSite) return new Response('Forbidden', { status: 403, headers: securityHeaders('text/plain; charset=utf-8') });
    return logout(request);
  }

  // Button clicks from Discord: signed by Discord, no web login involved.
  if (url.pathname === '/discord/interactions' && request.method === 'POST') return discordInteraction(request, env);

  let session = await readSession(request, env);
  if (session?.stale) session = await renewStaleSession(request, env, session);
  if (!session) {
    if (url.pathname === '/api/session') return json({ authenticated: false }, 401);
    if (url.pathname.startsWith('/api/')) {
      return json({ ok: false, sessionExpired: true, error: 'Přihlášení vypršelo. Přihlas se prosím znovu.' }, 401);
    }
    if (isPage(url)) return loginPage(request, env);
    return new Response('Přístup vyžaduje přihlášení přes Discord.', {
      status: 401,
      headers: securityHeaders('text/plain; charset=utf-8'),
    });
  }

  if (!['GET', 'HEAD'].includes(request.method) && await rateLimited(env, 'WRITE_LIMITER', session.sub)) {
    return json({ ok: false, error: 'Příliš mnoho požadavků za sebou, zkus to za chvíli.' }, 429);
  }

  // suspended: only the page with the reason, the one appeal and logging out
  // (plain static files — styles, scripts, images — skip the lookup)
  const guarded = url.pathname.startsWith('/api/') || isPage(url) || url.pathname === '/data.js' || url.pathname === '/suspendace/odvolani';
  const suspension = !guarded || isSuperAdmin(session) ? null : await activeSuspension(env, session.sub);
  if (suspension) {
    if (url.pathname === '/suspendace/odvolani' && request.method === 'POST') return appealSuspension(request, env, session, suspension);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, suspended: true, error: `Máš suspendaci ${suspensionEndText(suspension)}.` }, 403);
    if (isPage(url)) return htmlPage(suspendedPageHtml(suspension), 403);
    return new Response('Máš suspendaci.', { status: 403, headers: securityHeaders('text/plain; charset=utf-8') });
  }

  // the internal app (single page) lives at /intranet; its files sit next to it at the root
  if (url.pathname === '/intranet' || url.pathname === '/intranet/') {
    if (url.pathname === '/intranet/') return Response.redirect(`${url.origin}/intranet${url.search}`, 301);
    return intranetPage(request, env, url);
  }

  if (session.needsProfile && url.pathname.startsWith('/api/') && !PROFILE_GATE_ALLOWED_PATHS.has(url.pathname)) {
    return json({ ok: false, needsProfile: true, error: 'Nejdřív si nastav IC jméno a volačku.' }, 403);
  }
  // Pozastavený provoz: nothing new that counts in the statistics (duty, call and medical records, sales, costs…)
  if (request.method === 'POST' && PAUSE_BLOCKED_PATHS.has(url.pathname) && await pauseSetting(env)) {
    return json({ ok: false, paused: true, error: 'Provoz je pozastavený — teď se nic nového nezapisuje (služba, výjezdy, záznamy, prodej, náklady). Půjde to zase po obnovení provozu.' }, 423);
  }
  if (url.pathname === '/api/profile/options' && request.method === 'GET') return getProfileOptions(env, session);
  if (url.pathname === '/api/profile/setup' && request.method === 'POST') return setupProfile(request, env, session);

  // "Zobrazit jako": leadership previews the site as an employee or as a
  // department's Chief (for trainings) without touching Discord roles. The
  // real login stays as it is; only this request's permissions change.
  const realSession = session;
  if (url.pathname === '/api/view-as' && request.method === 'POST') return setViewAs(request, env, realSession);
  session = await applyViewAs(request, env, session);
  const publicAdmin = await publicSite().adminRoute(request, env, session, url);
  if (publicAdmin) return publicAdmin;

  const activeTestId = ACTIVE_TEST_PATHS.has(url.pathname) ? await getActiveTestId(env, session.sub) : null;

  if (url.pathname === '/api/session') {
    let avatarUrl = null;
    if (session.avatar) {
      const [kind, hash] = String(session.avatar).split(':');
      if (kind === 'guild' && env.DISCORD_GUILD_ID) {
        avatarUrl = `https://cdn.discordapp.com/guild-avatars/${env.DISCORD_GUILD_ID.trim()}/${session.sub}/${hash}.png?size=64`;
      } else if (kind === 'user') {
        avatarUrl = `https://cdn.discordapp.com/avatars/${session.sub}/${hash}.png?size=64`;
      }
    }
    // an approved staff photo replaces the Discord avatar
    avatarUrl = (await staffPhotos().approvedUrl(env, session.sub)) || avatarUrl;
    return json({
      authenticated: true,
      user: { id: session.sub, username: session.username, displayName: session.displayName, avatarUrl },
      realms: session.realms,
      isAdmin: isAdmin(session),
      isSuperAdmin: isSuperAdmin(session),
      activeTest: Boolean(activeTestId),
      expiresAt: new Date(session.exp * 1000).toISOString(),
      myDepartments: await getMyDepartments(env, session),
      needsProfile: Boolean(session.needsProfile),
      rulesPending: await pendingRulesRevision(env, session),
      newsEditor: await publicSite().isNewsEditor(env, session),
      // drugs only from Paramedic up (EMT may not give them)
      canMeds: await fieldMeds().allowed(env, session),
      alsAccess: await als().hasAccess(env, session), owner: serverReset().isOwner(env, session), canSell: await sales().canSell(env, session).catch(() => false),
      viewAs: session.viewAs || null,
      canViewAs: isAdmin(realSession),
      viewAsDepartments: isAdmin(realSession) ? (await loadRosterDepartments(env)).map((department) => ({ id: department.id, name: department.name })) : [],
    });
  }
  if (url.pathname === '/api/session/refresh' && request.method === 'POST') return refreshSession(request, env, realSession);
  if (url.pathname === '/api/admin/sessions/logout-all' && request.method === 'POST') return logoutEveryone(request, env, session);
  if (url.pathname === '/api/test' && request.method === 'GET') return getActiveTest(env, session, activeTestId);
  if (url.pathname === '/api/test/submit' && request.method === 'POST') return submitActiveTest(request, env, session, activeTestId);
  if (url.pathname === '/api/report' && request.method === 'POST') {
    return reportInaccuracy(request, env, session);
  }
  if (url.pathname === '/api/userdata' && request.method === 'GET') return getUserData(env, session);
  if (url.pathname === '/api/highlights' && request.method === 'GET') return listHighlights(url, env, session);
  if (url.pathname === '/api/highlights' && request.method === 'POST') return saveHighlight(request, env, session);
  if (url.pathname === '/api/highlights' && request.method === 'DELETE') return deleteHighlight(request, env, session);
  if (url.pathname === '/api/userdata' && request.method === 'POST') return saveUserData(request, env, session);
  if (url.pathname === '/api/questions' && request.method === 'GET') return getTopicQuestions(request, env, session, activeTestId);
  if (url.pathname === '/api/practice' && request.method === 'GET') return getPracticeQuestions(request, env, session, activeTestId);
  if (url.pathname === '/api/practice/answer' && request.method === 'POST') return answerPracticeQuestion(request, env, session, activeTestId);
  if (url.pathname === '/api/scenarios' && request.method === 'GET') {
    const scenarioId = url.searchParams.get('id');
    return scenarioId ? getScenarioPublic(env, session, scenarioId, activeTestId) : listScenariosPublic(env, session, activeTestId);
  }
  if (url.pathname === '/api/admin/scenarios' && request.method === 'GET') return listScenariosAdmin(env, session);
  if (url.pathname === '/api/admin/scenarios' && request.method === 'POST') return saveScenario(request, env, session);
  if (url.pathname === '/api/admin/scenarios' && request.method === 'DELETE') return deleteScenario(request, env, session);
  if (url.pathname === '/api/admin/users' && request.method === 'GET') {
    const discordId = url.searchParams.get('discordId');
    return discordId ? getStoredUserDetail(env, session, discordId) : listStoredUsers(env, session);
  }
  if (url.pathname === '/api/admin/progress' && request.method === 'GET') return listProgress(env, session);
  if (url.pathname === '/api/admin/users' && request.method === 'DELETE') return deleteStoredUser(request, env, session);
  if (url.pathname === '/api/admin/reports' && request.method === 'GET') {
    const id = url.searchParams.get('id');
    return id ? getReport(env, session, id) : listReports(env, session);
  }
  if (url.pathname === '/api/admin/reports' && request.method === 'POST') return updateReport(request, env, session);
  if (url.pathname === '/api/admin/reports' && request.method === 'DELETE') return deleteReport(request, env, session);
  if (url.pathname === '/api/admin/reports/bulk' && request.method === 'POST') return bulkUpdateReports(request, env, session);
  if (url.pathname === '/api/text-check' && request.method === 'POST') return checkText(request, env, session);
  if (url.pathname === '/api/admin/questions' && request.method === 'GET') return listQuestionBanks(env, session);
  if (url.pathname === '/api/admin/questions' && request.method === 'POST') return saveQuestionBank(request, env, session);
  if (url.pathname === '/api/admin/question-sections' && request.method === 'POST') return saveQuestionSection(request, env, session);
  if (url.pathname === '/api/admin/question-sections' && request.method === 'DELETE') return deleteQuestionSection(request, env, session);
  if (url.pathname === '/api/admin/test/assign' && request.method === 'POST') return assignTest(request, env, session);
  if (url.pathname === '/api/admin/test/preview' && request.method === 'POST') return previewTestContent(request, env, session);
  if (url.pathname === '/api/admin/test/assign/bulk' && request.method === 'POST') return bulkAssignTest(request, env, session);
  if (url.pathname === '/api/admin/announcements' && request.method === 'GET') return listAnnouncements(env, session);
  if (url.pathname === '/api/admin/announcements' && request.method === 'POST') return createAnnouncement(request, env, session);
  if (url.pathname === '/api/admin/announcements' && request.method === 'DELETE') return deleteAnnouncement(request, env, session);
  if (url.pathname === '/api/admin/announcements/close' && request.method === 'POST') return closeMandatoryAnnouncement(request, env, session);
  if (url.pathname === '/api/admin/announcements/remind' && request.method === 'POST') return remindMandatoryAnnouncement(request, env, session);
  if (url.pathname === '/api/announcements/ack' && request.method === 'POST') return ackAnnouncement(request, env, session);
  if (url.pathname === '/api/announcements/vote' && request.method === 'POST') return voteAnnouncement(request, env, session);
  if (url.pathname === '/api/admin/announcements/poll-close' && request.method === 'POST') return closeAnnouncementPoll(request, env, session);
  if (url.pathname === '/api/pending' && request.method === 'GET') return getPendingAcks(env, session);
  if (url.pathname === '/api/activity-check/ack' && request.method === 'POST') return ackActivityCheck(request, env, session);
  if (url.pathname === '/api/admin/activity-checks' && request.method === 'GET') return listActivityChecks(env, session);
  if (url.pathname === '/api/admin/activity-checks' && request.method === 'POST') return startActivityCheck(request, env, session);
  if (url.pathname === '/api/admin/activity-checks/resolve' && request.method === 'POST') return resolveActivityCheck(request, env, session);
  if (url.pathname === '/api/admin/absences' && request.method === 'GET') return listUnexcusedAbsences(env, session);
  if (url.pathname === '/api/admin/test/cancel' && request.method === 'POST') return cancelTest(request, env, session);
  if (url.pathname === '/api/admin/tests' && request.method === 'GET') {
    const discordId = url.searchParams.get('discordId');
    const id = url.searchParams.get('id');
    return (discordId && id) ? getTestDetail(env, session, discordId, id) : listTests(env, session);
  }
  if (url.pathname === '/api/admin/test/grade' && request.method === 'POST') return gradeTest(request, env, session);
  if (url.pathname === '/api/admin/test/mark' && request.method === 'POST') return markTestQuestion(request, env, session);
  if (url.pathname === '/api/admin/tests' && request.method === 'DELETE') return deleteTestRecord(request, env, session);
  if (url.pathname === '/api/admin/tests/bulk' && request.method === 'POST') return bulkDeleteTests(request, env, session);
  if (url.pathname === '/api/admin/overview' && request.method === 'GET') return getAdminOverview(env, session);
  if (url.pathname === '/api/admin/dashboard' && request.method === 'GET') return getAdminDashboard(env, session);
  if (url.pathname === '/api/admin/staff-dashboard' && request.method === 'GET') return getStaffDashboard(env, session);
  if (url.pathname === '/api/monitor' && request.method === 'GET') return getMonitor(env, session);
  if (url.pathname === '/api/admin/approvals' && request.method === 'GET') return getApprovals(env, session);
  if (url.pathname === '/api/mytests' && request.method === 'GET') {
    const id = url.searchParams.get('id');
    return id ? getMyTest(env, session, id) : listMyTests(env, session);
  }
  if (url.pathname === '/api/leaderboard' && request.method === 'GET') return getLeaderboard(env, session, request);
  if (url.pathname === '/api/test-leaderboard' && request.method === 'GET') return getTestLeaderboard(env, session);
  if (url.pathname === '/api/my-stats' && request.method === 'GET') return getMyStats(env, session);
  if (url.pathname === '/api/daily-question' && request.method === 'GET') return getDailyQuestion(env, session, request);
  if (url.pathname === '/api/daily-question/answer' && request.method === 'POST') return answerDailyQuestion(request, env, session);
  if (url.pathname === '/api/season' && request.method === 'GET') return getSeasonInfo(env, session);
  if (url.pathname === '/api/daily-streak-leaderboard' && request.method === 'GET') return getDailyStreakLeaderboard(env);
  if (url.pathname === '/api/season/archives' && request.method === 'GET') return listSeasonArchives(env);
  if (url.pathname === '/api/my-season-badges' && request.method === 'GET') return getMySeasonAchievements(env, session);
  if (url.pathname === '/api/admin/season/reset' && request.method === 'POST') return resetSeason(request, env, session);
  if (url.pathname === '/api/admin/test-champion' && request.method === 'POST') return setTestChampionByAdmin(request, env, session);
  if (url.pathname === '/api/admin/reset-streaks' && request.method === 'POST') return resetAllStreaks(env, session);
  if (url.pathname === '/api/champion' && request.method === 'GET') return getChampionInfo(env);
  if (url.pathname === '/api/legend-champion' && request.method === 'GET') return getLegendChampionInfo(env);
  if (url.pathname === '/api/test-champion' && request.method === 'GET') return getTestChampionInfo(env);
  if (url.pathname === '/api/specialists' && request.method === 'GET') return getSpecialistsInfo(env);
  if (url.pathname === '/api/my-category-badges' && request.method === 'GET') return getMyCategoryBadges(env, session);
  if (url.pathname === '/api/my-weak-topics' && request.method === 'GET') return getMyWeakTopics(env, session);
  if (url.pathname === '/api/my-season-trend' && request.method === 'GET') return getMySeasonTrend(env, session);
  if (url.pathname === '/api/admin/topic-accuracy' && request.method === 'GET') return getTopicAccuracyReport(env, session);
  if (url.pathname === '/api/admin/activity-log' && request.method === 'GET') return listActivityLog(env, session, request);
  if (url.pathname === '/api/my-activity' && request.method === 'GET') return getMyActivity(env, session);
  if (url.pathname === '/api/admin/content' && request.method === 'POST') return saveContentOverride(request, env, session);
  if (url.pathname === '/api/admin/content' && request.method === 'DELETE') return revertContentOverride(request, env, session);
  if (url.pathname === '/api/admin/content/history' && request.method === 'GET') return getContentHistory(request, env, session);
  if (url.pathname === '/api/roster' && request.method === 'GET') return getRoster(env, session);
  if (url.pathname === '/api/roster/me' && request.method === 'POST') return updateRosterSelf(request, env, session);
  if (url.pathname === '/api/admin/roster/override' && request.method === 'POST') return overrideRosterMember(request, env, session);
  if (url.pathname === '/api/admin/roster/positions' && request.method === 'GET') return listRosterPositions(env, session);
  if (url.pathname === '/api/admin/roster/positions' && request.method === 'POST') return saveRosterPosition(request, env, session);
  if (url.pathname === '/api/admin/roster/positions' && request.method === 'DELETE') return deleteRosterPosition(request, env, session);
  if (url.pathname === '/api/admin/roster/department' && request.method === 'POST') return assignRosterDepartment(request, env, session);
  if (url.pathname === '/api/admin/roster/offboard' && request.method === 'POST') return offboardRosterMember(request, env, session);
  if (url.pathname === '/api/admin/roster/department' && request.method === 'DELETE') return removeRosterDepartment(request, env, session);
  if (url.pathname === '/api/admin/roster/departments' && request.method === 'GET') return listRosterDepartments(env, session);
  if (url.pathname === '/api/admin/roster/departments' && request.method === 'POST') return saveRosterDepartment(request, env, session);
  if (url.pathname === '/api/admin/roster/departments' && request.method === 'DELETE') return deleteRosterDepartment(request, env, session);
  if (url.pathname === '/api/admin/roster/resync' && request.method === 'POST') return triggerRosterResync(env, session);
  if (url.pathname === '/api/admin/roster/fix-nicks' && request.method === 'POST') return fixRosterNicknames(env, session);
  if (url.pathname === '/api/admin/bot-test' && request.method === 'POST') return testDiscordBot(request, env, session);
  if (url.pathname === '/api/admin/backups' && request.method === 'GET') return getBackups(env, session);
  if (url.pathname === '/api/admin/backups/download' && request.method === 'GET') return downloadBackup(request, env, session);
  // zápis do služby
  const dutyResponse = await duty().route(request, env, session, url);
  if (dutyResponse) return dutyResponse;
  // certifikáty o absolvování kurzu
  const certificateResponse = await certificates().route(request, env, session, url);
  if (certificateResponse) return certificateResponse;
  // lékařské záznamy (vystavují lékaři od nastavené hodnosti, číst může každý zaměstnanec)
  const medicalRecordResponse = await medicalRecords().route(request, env, session, url);
  if (medicalRecordResponse) return medicalRecordResponse;
  const fieldMedsResponse = await fieldMeds().route(request, env, session, url);
  if (fieldMedsResponse) return fieldMedsResponse;
  const emergencyResponse = await emergency().route(request, env, session, url);
  if (emergencyResponse) return emergencyResponse;
  const deptRecordResponse = await deptRecords().route(request, env, session, url);
  if (deptRecordResponse) return deptRecordResponse;
  const psychResponse = await psychTests().route(request, env, session, url);
  if (psychResponse) return psychResponse;
  const examResponse = await licenseExams().route(request, env, session, url);
  if (examResponse) return examResponse;
  const bookingResponse = await bookings().route(request, env, session, url);
  if (bookingResponse) return bookingResponse;
  // kurz ALS (pokročilá péče v terénu)
  const alsResponse = await als().route(request, env, session, url);
  if (alsResponse) return alsResponse;
  const callReportResponse = await callReports().route(request, env, session, url);
  if (callReportResponse) return callReportResponse;
  const patientsResponse = await callReports().patients(request, env, session, url);
  if (patientsResponse) return patientsResponse;
  // fotky zaměstnanců (nahraje každý sám, schvaluje vedení)
  const staffPhotoResponse = await staffPhotos().route(request, env, session, url);
  if (staffPhotoResponse) return staffPhotoResponse;
  // náklady zaměstnanců (opravy, tankování, průkazy)
  const staffExpenseResponse = await staffExpenses().route(request, env, session, url);
  if (staffExpenseResponse) return staffExpenseResponse;
  // dotaz vedení na pokračování (dopis jednomu zaměstnanci, Ano / Ne, lhůta 3 dny)
  const letterResponse = await continuation().route(request, env, session, url);
  if (letterResponse) return letterResponse;
  // prodej léků na bolest a bandáží (denní limit na osobu)
  const salesResponse = await sales().route(request, env, session, url);
  if (salesResponse) return salesResponse;
  // nový herní server: smazání záznamů ze hry (jen majitel webu, OWNER_DISCORD_ID)
  const serverResetResponse = await serverReset().route(request, env, session, url);
  if (serverResetResponse) return serverResetResponse;
  // výplaty zaměstnancům: prémie + proplacené náklady na jednom místě
  const payoutResponse = await payouts().route(request, env, session, url);
  if (payoutResponse) return payoutResponse;
  // ošetření složek (PD, GOV…) — materiál k proplacení vládou
  const agencyResponse = await agencyTreatments().route(request, env, session, url);
  if (agencyResponse) return agencyResponse;
  // panel zápisů na Discordu (ošetření složek, náklady)
  const logPanelResponse = await discordLogging().route(request, env, session, url);
  if (logPanelResponse) return logPanelResponse;
  // vyúčtování pro vládu
  const settlementResponse = await govSettlements().route(request, env, session, url);
  if (settlementResponse) return settlementResponse;
  // aktuality na veřejný web: redaktoři (Discord role) + vedení
  const newsroom = await publicSite().newsroomRoute(request, env, session, url);
  if (newsroom) return newsroom;
  // a department's public forms (Google-form style, filled on the public website)
  const publicForms = await publicSite().departmentRoute(request, env, session, url);
  if (publicForms) return publicForms;
  if (url.pathname === '/api/department' && request.method === 'GET') return getDepartmentPage(request, env, session);
  if (url.pathname === '/api/department/folders' && request.method === 'GET') return listDepartmentFolders(request, env, session);
  if (url.pathname === '/api/department/forms' && request.method === 'GET') return listDepartmentForms(request, env, session);
  if (url.pathname === '/api/department/deputies' && request.method === 'GET') return listDepartmentDeputies(request, env, session);
  if (url.pathname === '/api/department/ranks' && request.method === 'POST') return saveDepartmentRanks(request, env, session);
  if (url.pathname === '/api/department/rank' && request.method === 'POST') return assignDepartmentRank(request, env, session);
  if (url.pathname === '/api/department/deputies' && request.method === 'POST') return saveDepartmentDeputy(request, env, session);
  if (url.pathname === '/api/department/deputies' && request.method === 'DELETE') return removeDepartmentDeputy(request, env, session);
  if (url.pathname === '/api/department/forms' && request.method === 'POST') return saveDepartmentForm(request, env, session);
  if (url.pathname === '/api/department/forms' && request.method === 'DELETE') return deleteDepartmentForm(request, env, session);
  if (url.pathname === '/api/department/form-entries' && request.method === 'GET') return listDepartmentFormEntries(request, env, session);
  if (url.pathname === '/api/department/form-entries' && request.method === 'POST') return saveDepartmentFormEntry(request, env, session);
  if (url.pathname === '/api/department/form-entries' && request.method === 'DELETE') return deleteDepartmentFormEntry(request, env, session);
  if (url.pathname === '/api/department/form-entries/review' && request.method === 'POST') return reviewDepartmentFormEntry(request, env, session);
  if (url.pathname === '/api/admin/departments/overview' && request.method === 'GET') return departmentsOverview(env, session);
  if (url.pathname === '/api/department/messages' && request.method === 'GET') return listDepartmentMessages(request, env, session);
  if (url.pathname === '/api/department/activity-checks' && request.method === 'GET') return listDepartmentActivityChecks(request, env, session);
  if (url.pathname === '/api/department/activity-checks' && request.method === 'POST') return startDepartmentActivityCheck(request, env, session);
  if (url.pathname === '/api/department/activity-checks/resolve' && request.method === 'POST') return resolveDepartmentActivityCheck(request, env, session);
  if (url.pathname === '/api/department/permissions' && request.method === 'GET') return getDepartmentPermissions(request, env, session);
  if (url.pathname === '/api/department/permissions' && request.method === 'POST') return saveDepartmentPermission(request, env, session);
  if (url.pathname === '/api/department/permissions' && request.method === 'DELETE') return deleteDepartmentPermission(request, env, session);
  if (url.pathname === '/api/department/permissions/grant' && request.method === 'POST') return grantDepartmentPermission(request, env, session);
  if (url.pathname === '/api/department/permissions/grant' && request.method === 'DELETE') return revokeDepartmentPermission(request, env, session);
  if (url.pathname === '/api/department/folder' && request.method === 'GET') return getDepartmentFolder(request, env, session);
  if (url.pathname === '/api/department/folder' && request.method === 'POST') return saveDepartmentFolderNote(request, env, session);
  if (url.pathname === '/api/department/folder' && request.method === 'DELETE') return deleteDepartmentFolderItem(request, env, session);
  if (url.pathname === '/api/department/folder/file' && request.method === 'POST') return uploadDepartmentFolderFile(request, env, session);
  if (url.pathname === '/api/department/folder/file' && request.method === 'GET') return getDepartmentFolderFile(request, env, session);
  if (url.pathname === '/api/department/logo' && request.method === 'GET') return getDepartmentLogo(request, env);
  if (url.pathname === '/api/department/logo' && request.method === 'POST') return uploadDepartmentLogo(request, env, session);
  if (url.pathname === '/api/department/logo' && request.method === 'DELETE') return deleteDepartmentLogo(request, env, session);
  if (url.pathname === '/api/department/checklist' && request.method === 'GET') return getDepartmentChecklist(request, env, session);
  if (url.pathname === '/api/department/checklist/tasks' && request.method === 'POST') return saveDepartmentTasks(request, env, session);
  if (url.pathname === '/api/department/checklist/progress' && request.method === 'POST') return setDepartmentTaskProgress(request, env, session);
  if (url.pathname === '/api/department/questions' && request.method === 'GET') return getDepartmentQuestions(request, env, session);
  if (url.pathname === '/api/department/questions' && request.method === 'POST') return saveDepartmentQuestions(request, env, session);
  if (url.pathname === '/api/department/question-sections' && request.method === 'POST') return saveDepartmentQuestionSection(request, env, session);
  if (url.pathname === '/api/department/question-sections' && request.method === 'DELETE') return deleteDepartmentQuestionSection(request, env, session);
  if (url.pathname === '/api/department/tests' && request.method === 'GET') return listDepartmentTests(request, env, session);
  if (url.pathname === '/api/department/announcements' && request.method === 'GET') return listDepartmentAnnouncements(request, env, session);
  if (url.pathname === '/api/department/announcements' && request.method === 'POST') return createDepartmentAnnouncement(request, env, session);
  if (url.pathname === '/api/department/announcements' && request.method === 'DELETE') return deleteDepartmentAnnouncement(request, env, session);
  if (url.pathname === '/api/department/announcements/close' && request.method === 'POST') return closeDepartmentAnnouncement(request, env, session);
  if (url.pathname === '/api/department/announcements/remind' && request.method === 'POST') return remindDepartmentAnnouncement(request, env, session);
  if (url.pathname === '/api/department/tests' && request.method === 'POST') return assignDepartmentTest(request, env, session);
  if (url.pathname === '/api/department/sections' && request.method === 'POST') return saveDepartmentSection(request, env, session);
  if (url.pathname === '/api/department/sections' && request.method === 'DELETE') return deleteDepartmentSection(request, env, session);
  if (url.pathname === '/api/department/settings' && request.method === 'POST') return saveDepartmentSettings(request, env, session);
  if (url.pathname === '/api/coroner/cases' && request.method === 'GET') return listCoronerCases(url, env, session);
  if (url.pathname === '/api/coroner/case' && request.method === 'GET') return getCoronerCase(url, env, session);
  if (url.pathname === '/api/coroner/case' && request.method === 'POST') return createCoronerCase(request, env, session);
  if (url.pathname === '/api/coroner/case' && request.method === 'PUT') return saveCoronerCase(request, env, session);
  if (url.pathname === '/api/coroner/case' && request.method === 'DELETE') return deleteCoronerCase(request, env, session);
  if (url.pathname === '/api/coroner/case/close' && request.method === 'POST') return closeCoronerCase(request, env, session);
  if (url.pathname === '/api/coroner/photo' && request.method === 'POST') return uploadCoronerPhoto(request, env, session);
  if (url.pathname === '/api/coroner/photo' && request.method === 'GET') return getCoronerPhoto(url, env, session);
  if (url.pathname === '/api/coroner/photo' && request.method === 'DELETE') return deleteCoronerPhoto(request, env, session);
  if (url.pathname === '/api/department/sections/attachments' && request.method === 'POST') return uploadDepartmentSectionAttachment(request, env, session);
  if (url.pathname === '/api/department/sections/attachments' && request.method === 'GET') return getDepartmentSectionAttachment(request, env, session);
  if (url.pathname === '/api/department/sections/attachments' && request.method === 'DELETE') return deleteDepartmentSectionAttachment(request, env, session);
  if (url.pathname === '/api/department/logs' && request.method === 'GET') return getDepartmentLogs(request, env, session);
  if (url.pathname === '/api/department/manage' && request.method === 'GET') return departmentManageOverview(request, env, session);
  if (url.pathname === '/api/department/commendations' && request.method === 'GET') return listCommendationProposals(request, env, session);
  if (url.pathname === '/api/department/commendations' && request.method === 'POST') return proposeCommendation(request, env, session);
  if (url.pathname === '/api/admin/commendations/decide' && request.method === 'POST') return decideCommendation(request, env, session);
  if (url.pathname === '/api/department-board' && request.method === 'GET') return getDepartmentBoard(request, env, session);
  if (url.pathname === '/api/department-board/postings' && request.method === 'POST') return createDepartmentPosting(request, env, session);
  if (url.pathname === '/api/department-board/postings' && request.method === 'DELETE') return deleteDepartmentPosting(request, env, session);
  if (url.pathname === '/api/department-board/requests' && request.method === 'POST') return requestDepartmentAccreditation(request, env, session);
  if (url.pathname === '/api/department-board/requests/decide' && request.method === 'POST') return decideDepartmentAccreditation(request, env, session);
  if (url.pathname === '/api/promotions' && request.method === 'GET') return getPromotionRequests(env, session);
  if (url.pathname === '/api/promotions' && request.method === 'POST') return createPromotionRequest(request, env, session);
  if (url.pathname === '/api/promotions/vote' && request.method === 'POST') return votePromotionRequest(request, env, session);
  if (url.pathname === '/api/promotions/execute' && request.method === 'POST') return executePromotionRequest(request, env, session);
  if (url.pathname === '/api/promotions/delete' && request.method === 'POST') return deletePromotionRequest(request, env, session);
  if (url.pathname === '/api/contracts' && request.method === 'GET') return listContracts(request, env, session);
  if (url.pathname === '/api/contracts' && request.method === 'POST') return issueContract(request, env, session);
  if (url.pathname === '/api/contracts' && request.method === 'DELETE') return deleteContract(request, env, session);
  if (url.pathname === '/api/contracts/detail' && request.method === 'GET') return getContractDetail(url, env, session, request);
  if (url.pathname === '/api/contracts/preview' && request.method === 'POST') return previewContract(request, env, session);
  if (url.pathname === '/api/contracts/cancel' && request.method === 'POST') return cancelContract(request, env, session);
  if (url.pathname === '/api/contracts/end' && request.method === 'POST') return endEmployment(request, env, session);
  if (url.pathname === '/api/contracts/end' && request.method === 'DELETE') return undoEmploymentEnd(request, env, session);
  if (url.pathname === '/api/contracts/payments' && request.method === 'POST') return addContractPayment(request, env, session);
  if (url.pathname === '/api/contracts/payments' && request.method === 'DELETE') return deleteContractPayment(request, env, session);
  if (url.pathname === '/api/contract-templates' && request.method === 'GET') return listContractTemplates(env, session);
  if (url.pathname === '/api/contract-templates' && request.method === 'POST') return saveContractTemplate(request, env, session);
  if (url.pathname === '/api/contract-templates' && request.method === 'DELETE') return archiveContractTemplate(request, env, session);
  if (url.pathname === '/api/rules' && request.method === 'GET') return getInternalRules(env, session, request);
  if (url.pathname === '/api/rules' && request.method === 'POST') return saveInternalRule(request, env, session);
  if (url.pathname === '/api/rules' && request.method === 'DELETE') return deleteInternalRule(request, env, session);
  if (url.pathname === '/api/rules/move' && request.method === 'POST') return moveInternalRule(request, env, session);
  if (url.pathname === '/api/rules/publish' && request.method === 'POST') return publishRulesRevision(request, env, session);
  if (url.pathname === '/api/rules/ack' && request.method === 'POST') return acknowledgeRules(request, env, session);
  if (url.pathname === '/api/changelog' && request.method === 'GET') return getChangelog(env, session);
  if (url.pathname === '/api/changelog' && request.method === 'POST') return createChangelogEntry(request, env, session);
  if (url.pathname === '/api/changelog' && request.method === 'DELETE') return deleteChangelogEntry(request, env, session);
  if (url.pathname === '/api/call-records' && request.method === 'GET') return listCallRecords(request, env, session);
  if (url.pathname === '/api/call-records' && request.method === 'POST') return saveCallRecord(request, env, session);
  if (url.pathname === '/api/call-records' && request.method === 'DELETE') return deleteCallRecord(request, env, session);
  if (url.pathname === '/api/call-records/detail' && request.method === 'GET') return getCallRecord(request, env, session);
  if (url.pathname === '/api/pricing' && request.method === 'GET') return getPricing(env, session);
  if (url.pathname === '/api/admin/pricing/section' && request.method === 'POST') return savePriceSection(request, env, session);
  if (url.pathname === '/api/admin/pricing/section' && request.method === 'DELETE') return deletePriceSection(request, env, session);
  if (url.pathname === '/api/admin/pricing/item' && request.method === 'POST') return savePriceItem(request, env, session);
  if (url.pathname === '/api/admin/expenses' && request.method === 'GET') return listExpenses(url, env, session);
  if (url.pathname === '/api/msu' && request.method === 'GET') return getMsuOverview(env, session);
  if (url.pathname === '/api/msu/request' && request.method === 'POST') return requestMsuExam(request, env, session);
  if (url.pathname === '/api/msu/request' && request.method === 'DELETE') return cancelMsuRequest(request, env, session);
  if (url.pathname === '/api/admin/msu/attempt' && request.method === 'POST') return recordMsuAttempt(request, env, session);
  if (url.pathname === '/api/admin/msu/revoke' && request.method === 'POST') return revokeMsu(request, env, session);
  if (url.pathname === '/api/admin/msu/settings' && request.method === 'POST') return saveMsuSettings(request, env, session);
  if (url.pathname === '/api/admin/expenses' && request.method === 'POST') return saveExpense(request, env, session);
  if (url.pathname === '/api/admin/expenses' && request.method === 'DELETE') return deleteExpense(request, env, session);
  if (url.pathname === '/api/admin/expenses/payees' && request.method === 'POST') return saveExpensePayee(request, env, session);
  if (url.pathname === '/api/admin/bonuses' && request.method === 'GET') return listBonuses(url, env, session);
  if (url.pathname === '/api/admin/cash' && request.method === 'GET') return getCashReport(env, session);
  if (url.pathname === '/api/admin/cash/status' && request.method === 'GET') return getCashStatus(env, session);
  if (url.pathname === '/api/admin/cash/settings' && request.method === 'GET') return getCashSettings(env, session);
  if (url.pathname === '/api/admin/cash/settings' && request.method === 'POST') return saveCashSettings(request, env, session);
  if (url.pathname === '/api/admin/cash' && request.method === 'POST') return saveCashBalance(request, env, session);
  if (url.pathname === '/api/admin/cash' && request.method === 'DELETE') return deleteCashBalance(request, env, session);
  if (url.pathname === '/api/bonuses/mine' && request.method === 'GET') return listMyBonuses(env, session);
  if (url.pathname === '/api/admin/bonuses' && request.method === 'POST') return saveBonus(request, env, session);
  if (url.pathname === '/api/admin/bonuses' && request.method === 'DELETE') return deleteBonus(request, env, session);
  if (url.pathname === '/api/admin/bonuses/paid' && request.method === 'POST') return setBonusPaid(request, env, session);
  if (url.pathname === '/api/admin/bonuses/settings' && request.method === 'POST') return saveBonusSettings(request, env, session);
  if (url.pathname === '/api/admin/expenses/settings' && request.method === 'POST') return saveBonusSettings(request, env, session, 'finance_week_start', 'financí');
  if (url.pathname === '/api/admin/pricing/item' && request.method === 'DELETE') return deletePriceItem(request, env, session);
  if (url.pathname === '/api/admin/pricing/move' && request.method === 'POST') return movePriceEntry(request, env, session);
  // Smuteční režim: a few days in memory of a colleague — muted colours, a black ribbon, a quiet strip with the name
  if (url.pathname === '/api/admin/mourning' && request.method === 'GET') {
    if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
    return json({ ok: true, mourning: await mourningSetting(env), canEdit: isSuperAdmin(session), maxDays: MOURNING_MAX_DAYS });
  }
  if (url.pathname === '/api/admin/mourning' && request.method === 'POST') {
    if (!isSuperAdmin(session)) return json({ ok: false, error: 'Smuteční režim zapíná super admin.' }, 403);
    const body = await readJsonBody(request);
    let value = '';
    if (!body?.off) {
      const clean = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
      const name = clean(body?.name, 80);
      if (!name) return json({ ok: false, error: 'Napiš jméno.' }, 400);
      const link = clean(body?.link, 200);
      if (link && !/^\/[\w\-/?=&%.]*$/.test(link)) return json({ ok: false, error: 'Odkaz zadej jako adresu na webu, např. /aktuality/rozlouceni.' }, 400);
      const days = Math.min(MOURNING_MAX_DAYS, Math.max(1, Math.round(Number(body?.days) || 3)));
      value = JSON.stringify({ name, rank: clean(body?.rank, 60), dates: clean(body?.dates, 60), link, until: new Date(Date.now() + days * 86400e3).toISOString() });
    }
    await env.DB.prepare(`INSERT INTO public_settings (key, value, updated_at, updated_by_name) VALUES ('mourning', ?1, ?2, ?3)
      ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(value, new Date().toISOString(), session.displayName || null).run();
    await logActivity(env, session, 'mourning.set', value ? `Smuteční režim zapnut: ${JSON.parse(value).name}` : 'Smuteční režim vypnut', null);
    return json({ ok: true, mourning: value ? JSON.parse(value) : null });
  }
  // Pozastavený režim: no reminders or nagging while the game server is down
  if (url.pathname === '/api/admin/pause' && request.method === 'GET') {
    if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
    return json({ ok: true, paused: await pauseSetting(env), canEdit: isSuperAdmin(session) });
  }
  if (url.pathname === '/api/admin/pause' && request.method === 'POST') {
    if (!isSuperAdmin(session)) return json({ ok: false, error: 'Pozastavený režim zapíná super admin.' }, 403);
    const body = await readJsonBody(request);
    const current = await pauseSetting(env);
    const nowIso = new Date().toISOString();
    let value = '';
    let shiftedDays = 0;
    if (body?.off) {
      if (!current) return json({ ok: true, paused: null, shiftedDays: 0 });
      // only the request that actually flips the setting shifts the deadlines (two clicks must not shift twice)
      const flipped = await env.DB.prepare("UPDATE public_settings SET value = '', updated_at = ?1, updated_by_name = ?2 WHERE key = 'paused' AND value != ''")
        .bind(nowIso, session.displayName || null).run();
      if (flipped?.meta?.changes) shiftedDays = await shiftDeadlinesAfterPause(env, current.since);
    } else {
      if (current) return json({ ok: true, paused: current });
      const note = String(body?.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
      value = JSON.stringify({ since: nowIso, by: session.displayName || '', note });
      // the switch first, so no shift can start between ending the open ones and pausing
      await env.DB.prepare(`INSERT INTO public_settings (key, value, updated_at, updated_by_name) VALUES ('paused', ?1, ?2, ?3)
        ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(value, nowIso, session.displayName || null).run();
      await duty().endAllForPause(env, nowIso);
    }
    await logActivity(env, session, 'pause.set', value ? 'Web pozastaven (upozornění a lhůty stojí)' : `Pozastavení ukončeno, lhůty posunuty o ${shiftedDays} dne`, null);
    return json({ ok: true, paused: value ? JSON.parse(value) : null, shiftedDays });
  }
  // Úložiště: what takes space in R2, and files nothing in the database points at any more
  if (url.pathname === '/api/admin/storage' && request.method === 'GET') {
    if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
    return json({ ok: true, ...(await storageAudit(env)) });
  }
  if (url.pathname === '/api/admin/storage/clean' && request.method === 'POST') {
    if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
    const audit = await storageAudit(env);
    const keys = audit.orphans.filter((item) => item.deletable).map((item) => item.key);
    for (let i = 0; i < keys.length; i += 1000) await env.DEPT_FILES.delete(keys.slice(i, i + 1000));
    const bytes = audit.orphans.filter((item) => item.deletable).reduce((sum, item) => sum + item.size, 0);
    await logActivity(env, session, 'storage.clean', `Úklid úložiště: smazáno ${keys.length} nepoužívaných souborů (${Math.round(bytes / 1024)} kB)`, null);
    return json({ ok: true, deleted: keys.length, bytes });
  }
  // Vánoční výzdoba (season.js) on the website and the intranet — off unless the super admin turns it on
  if (url.pathname === '/api/admin/season' && request.method === 'GET') {
    if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
    return json({ ok: true, season: await seasonSetting(env), canEdit: isSuperAdmin(session) });
  }
  if (url.pathname === '/api/admin/season' && request.method === 'POST') {
    if (!isSuperAdmin(session)) return json({ ok: false, error: 'Výzdobu zapíná super admin.' }, 403);
    const body = await readJsonBody(request);
    const season = body?.season === 'xmas' ? 'xmas' : '';
    await env.DB.prepare(`INSERT INTO public_settings (key, value, updated_at, updated_by_name) VALUES ('season', ?1, ?2, ?3)
      ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`).bind(season, new Date().toISOString(), session.displayName || null).run();
    await logActivity(env, session, 'season.set', season ? 'Vánoční výzdoba zapnuta' : 'Vánoční výzdoba vypnuta', null);
    return json({ ok: true, season });
  }
  // the price list changed → bring the prices in already written records up to date (preview, then apply)
  if (url.pathname === '/api/admin/pricing/reprice' && ['GET', 'POST'].includes(request.method)) {
    if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
    if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const apply = request.method === 'POST';
    const result = await agencyTreatments().repriceRecords(env, { apply });
    if (apply && result.count) await logActivity(env, session, 'pricing.reprice', `Přepočítáno ${result.count} záznamů podle ceníku: ${result.before} $ → ${result.after} $`, {});
    return json({ ok: true, applied: apply, ...result });
  }
  if (url.pathname === '/api/uniforms' && request.method === 'GET') return getUniforms(request, env, session);
  if (url.pathname === '/api/uniforms' && request.method === 'POST') return saveUniform(request, env, session);
  if (url.pathname === '/api/uniforms' && request.method === 'DELETE') return deleteUniform(request, env, session);
  if (url.pathname === '/api/uniforms/images' && request.method === 'GET') return getUniformImage(request, env, session);
  if (url.pathname === '/api/uniforms/images' && request.method === 'POST') return uploadUniformImage(request, env, session);
  if (url.pathname === '/api/uniforms/images' && request.method === 'DELETE') return deleteUniformImage(request, env, session);
  if (url.pathname === '/api/leave' && request.method === 'GET') return getLeaves(env, session);
  if (url.pathname === '/api/leave' && request.method === 'POST') return createLeave(request, env, session);
  if (url.pathname === '/api/leave/end' && request.method === 'POST') return endLeave(request, env, session);
  if (url.pathname === '/api/leadership' && request.method === 'GET') return listLeadershipThreads(env, session);
  if (url.pathname === '/api/leadership' && request.method === 'POST') return createLeadershipThread(request, env, session);
  if (url.pathname === '/api/leadership/thread' && request.method === 'GET') return getLeadershipThread(url, env, session);
  if (url.pathname === '/api/leadership/reply' && request.method === 'POST') return replyLeadershipThread(request, env, session);
  if (url.pathname === '/api/leadership/status' && request.method === 'POST') return setLeadershipThreadStatus(request, env, session);
  if (url.pathname === '/api/leave/acknowledge' && request.method === 'POST') return acknowledgeLeave(request, env, session);
  if (url.pathname === '/api/admin/discipline' && request.method === 'GET') return getDisciplineRecords(request, env, session);
  if (url.pathname === '/api/admin/discipline' && request.method === 'POST') return createDisciplineRecord(request, env, session);
  if (url.pathname === '/api/admin/discipline/revoke' && request.method === 'POST') return revokeDisciplineRecord(request, env, session);
  if (url.pathname === '/api/admin/suspensions' && request.method === 'GET') return listSuspensions(env, session);
  if (url.pathname === '/api/admin/suspensions' && request.method === 'POST') return createSuspension(request, env, session);
  if (url.pathname === '/api/admin/suspensions/lift' && request.method === 'POST') return liftSuspension(request, env, session);
  if (url.pathname === '/api/calendar' && request.method === 'GET') return getCalendar(request, env, session);
  if (url.pathname === '/api/calendar' && request.method === 'POST') return saveCalendarEvent(request, env, session);
  if (url.pathname === '/api/calendar' && request.method === 'DELETE') return deleteCalendarEvent(request, env, session);
  if (url.pathname === '/api/calendar/signup' && request.method === 'POST') return signUpCalendarEvent(request, env, session);
  if (url.pathname === '/api/calendar/excuse' && request.method === 'POST') return excuseCalendarEvent(request, env, session);
  if (url.pathname === '/api/calendar/attendance' && request.method === 'GET') return getEventAttendance(url, env, session);
  if (url.pathname === '/api/calendar/attendance' && request.method === 'POST') return saveEventAttendance(request, env, session);
  if (url.pathname.startsWith('/api/calendar/agenda')) return eventAgendaRoute(request, env, session, url);
  if (url.pathname === '/api/admin/bot-settings' && request.method === 'GET') return getBotSettings(env, session);
  if (url.pathname === '/api/admin/role-button' && request.method === 'POST') return saveRoleButton(request, env, session);
  if (url.pathname === '/api/admin/role-button' && request.method === 'DELETE') return removeRoleButton(env, session);
  if (url.pathname === '/api/admin/bot-settings' && request.method === 'POST') return saveBotSettings(request, env, session);
  if (url.pathname === '/api/admin/bot-settings/test' && request.method === 'POST') return testBotSetting(request, env, session);
  if (url.pathname === '/api/admin/role-sync' && request.method === 'GET') return getRoleSyncPlan(env, session);
  if (url.pathname === '/api/admin/role-sync' && request.method === 'POST') return applyRoleSyncPlan(env, session);
  if (url.pathname === '/api/discord/ping-options' && request.method === 'GET') return getPingOptions(request, env, session);
  if (url.pathname === '/api/vehicles' && request.method === 'GET') return getVehicles(env, session);
  if (url.pathname === '/api/vehicles' && request.method === 'POST') return saveVehicle(request, env, session);
  if (url.pathname === '/api/vehicles' && request.method === 'DELETE') return deleteVehicle(request, env, session);
  if (url.pathname === '/api/vehicles/assign' && request.method === 'POST') return assignVehicle(request, env, session);
  if (url.pathname === '/api/vehicles/assign' && request.method === 'DELETE') return unassignVehicle(request, env, session);
  if (url.pathname === '/api/vehicles/image' && request.method === 'GET') return getVehicleImage(request, env, session);
  if (url.pathname === '/api/vehicles/image' && request.method === 'POST') return uploadVehicleImage(request, env, session);
  if (url.pathname === '/api/vehicles/image' && request.method === 'DELETE') return deleteVehicleImage(request, env, session);
  if (url.pathname === '/api/vehicles/kind-image' && request.method === 'GET') return getVehicleKindImage(request, env);
  if (url.pathname === '/api/vehicles/kind-image' && request.method === 'POST') return uploadVehicleKindImage(request, env, session);
  if (url.pathname === '/api/vehicles/kind-image' && request.method === 'DELETE') return deleteVehicleKindImage(request, env, session);
  if (url.pathname === '/api/vehicles/notice' && request.method === 'POST') return sendVehicleNotice(request, env, session);
  if (url.pathname === '/api/vehicles/defects' && request.method === 'POST') return reportVehicleDefect(request, env, session);
  if (url.pathname === '/api/vehicles/defects/fix' && request.method === 'POST') return fixVehicleDefect(request, env, session);
  if (url.pathname === '/api/me' && request.method === 'GET') return getMe(env, session);
  if (url.pathname === '/api/look') return userLook(request, env, session);
  if (url.pathname === '/api/requests' && request.method === 'GET') return getMyRequests(env, session);
  if (url.pathname === '/api/search' && request.method === 'GET') return searchEverything(request, env, session);
  if (url.pathname === '/api/notifications' && request.method === 'GET') return listNotifications(env, session);
  if (url.pathname === '/api/notifications/read' && request.method === 'POST') return markNotificationsRead(request, env, session);
  if (session.realms.length === 0 && !isAdmin(session) && isPage(url)) return noAccessPage(request);
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response('Method Not Allowed', { status: 405, headers: securityHeaders('text/plain; charset=utf-8') });
  }
  if (url.pathname === '/data.js') return secure(await personalizedData(request, env, session, activeTestId), true, 'revalidate');
  return secure(await env.ASSETS.fetch(request), true, /\.(webp|png|jpe?g|gif|svg|ico)$/i.test(url.pathname) ? 'images' : 'revalidate');
}

const ROLE_NAMES = {
  '1588144759560740884': 'web access',
  '1588144827831165153': 'správce',
  '1588145090419761162': 'terénní péče',
  '1588145233403580476': 'interní péče',
  '1588145285417271388': 'psychiatrie',
  '1588145350827450459': 'instruktor',
  '1588145033268170894': 'super admin',
};

function describeRoles(roles) {
  if (!roles.length) return '_žádné role_';
  return roles.map((id) => (ROLE_NAMES[id] ? `**${ROLE_NAMES[id]}**` : `\`${id}\``)).join('\n');
}

async function logLoginAttempt(env, user, roles, allowed) {
  await botNotify(env, 'login_log', [], [
    allowed ? '✅ **Přihlášení povoleno**' : '⛔ **Přihlášení odmítnuto — chybí role**',
    `${user.global_name || user.username} (@${user.username}) · \`${user.id}\``,
    describeRoles(roles),
  ].join('\n'));
}

async function reportInaccuracy(request, env, session) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }

  const topicId = String(body?.topicId || '').slice(0, 200).trim();
  const topicTitle = String(body?.topicTitle || '').slice(0, 200).trim();
  const note = String(body?.note || '').slice(0, 500).trim();
  if (!topicId) return json({ ok: false, error: 'Chybí téma, ke kterému hlášení patří.' }, 400);

  const nowIso = new Date().toISOString();
  const ticket = {
    id: crypto.randomUUID(),
    topicId,
    topicTitle,
    note,
    reporterId: session.sub,
    reporterName: session.displayName,
    status: 'new',
    assignedTo: null,
    adminNote: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO reports (id, topic_id, topic_title, note, reporter_id, reporter_name, status, admin_note, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
      ).bind(ticket.id, ticket.topicId, ticket.topicTitle, ticket.note, ticket.reporterId, ticket.reporterName, ticket.status, ticket.adminNote, ticket.createdAt, ticket.updatedAt).run();
    } catch (error) {
      console.error('report ticket save failed:', error?.message || error);
    }
  }

  await botNotify(env, 'inaccuracy_report', [], [
    '🚩 **Nahlášena nepřesnost**',
    `Téma: ${topicTitle || topicId} (\`${topicId}\`)`,
    `Nahlásil: ${session.displayName} (@${session.username})`,
    `Poznámka: ${note || '_bez poznámky_'}`,
  ].join('\n'));

  return json({ ok: true });
}

function reportFromRow(row) {
  return {
    id: row.id,
    topicId: row.topic_id,
    topicTitle: row.topic_title,
    note: row.note,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name,
    status: row.status,
    assignedTo: row.assigned_to_id ? { id: row.assigned_to_id, name: row.assigned_to_name } : null,
    adminNote: row.admin_note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listReports(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště hlášení zatím není na serveru nastavené.' }, 503);

  const { results } = await env.DB.prepare(
    'SELECT id, topic_id, topic_title, status, reporter_name, assigned_to_name, created_at, updated_at FROM reports ORDER BY created_at DESC'
  ).all();

  const reports = results.map((row) => ({
    id: row.id,
    topicId: row.topic_id || '',
    topicTitle: row.topic_title || '',
    status: row.status || 'new',
    reporterName: row.reporter_name || '',
    assignedToName: row.assigned_to_name || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }));

  return json({ ok: true, reports });
}

async function getReport(env, session, id) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště hlášení zatím není na serveru nastavené.' }, 503);
  const row = await env.DB.prepare('SELECT * FROM reports WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Hlášení nenalezeno.' }, 404);
  return json({ ok: true, report: reportFromRow(row) });
}

async function updateReport(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště hlášení zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí ID hlášení.' }, 400);

  const row = await env.DB.prepare('SELECT * FROM reports WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Hlášení nenalezeno.' }, 404);
  const ticket = reportFromRow(row);

  const validStatuses = ['new', 'in_progress', 'done'];
  if (typeof body.status === 'string' && validStatuses.includes(body.status)) {
    ticket.status = body.status;
  }
  if (typeof body.adminNote === 'string') {
    ticket.adminNote = body.adminNote.slice(0, 2000);
  }
  if (body.claim === true) {
    ticket.assignedTo = { id: session.sub, name: session.displayName };
  } else if (body.release === true) {
    ticket.assignedTo = null;
  }
  ticket.updatedAt = new Date().toISOString();

  await env.DB.prepare(
    'UPDATE reports SET status = ?1, admin_note = ?2, assigned_to_id = ?3, assigned_to_name = ?4, updated_at = ?5 WHERE id = ?6'
  ).bind(ticket.status, ticket.adminNote, ticket.assignedTo?.id || null, ticket.assignedTo?.name || null, ticket.updatedAt, id).run();

  await logActivity(env, session, 'report.update', ticket.topicTitle || id, { status: ticket.status, claim: body.claim === true, release: body.release === true });
  if (row.status !== 'done' && ticket.status === 'done' && ticket.reporterId && ticket.reporterId !== session.sub) {
    await notify(env, ticket.reporterId, 'report_resolved', `Tvoje nahlášení „${ticket.topicTitle || 'téma'}“ bylo vyřešeno.`, ticket.topicId ? `topic/${ticket.topicId}` : null);
    await botNotify(env, 'report_resolved', [ticket.reporterId], `✅ Tvoje nahlášení chyby v „${ticket.topicTitle || 'téma'}“ bylo vyřešeno. Díky!`);
  }
  return json({ ok: true, report: ticket });
}

async function bulkUpdateReports(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště hlášení zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const ids = Array.isArray(body?.ids) ? [...new Set(body.ids.map((v) => String(v).trim()).filter(Boolean))].slice(0, 200) : [];
  const validStatuses = ['new', 'in_progress', 'done'];
  const status = validStatuses.includes(body?.status) ? body.status : null;
  if (!ids.length) return json({ ok: false, error: 'Nevybral jsi žádná hlášení.' }, 400);
  if (!status) return json({ ok: false, error: 'Chybí platný stav.' }, 400);

  const nowIso = new Date().toISOString();
  const statements = ids.map((id) =>
    env.DB.prepare('UPDATE reports SET status = ?1, updated_at = ?2 WHERE id = ?3').bind(status, nowIso, id)
  );
  const results = await env.DB.batch(statements);
  const updated = results.reduce((sum, r) => sum + (r.meta?.changes || 0), 0);

  await logActivity(env, session, 'report.bulk_update', `${updated} hlášení → ${status}`, { ids, status });
  return json({ ok: true, updated });
}

async function deleteReport(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště hlášení zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí ID hlášení.' }, 400);

  const row = await env.DB.prepare('SELECT id, topic_title FROM reports WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Hlášení nenalezeno.' }, 404);

  await env.DB.prepare('DELETE FROM reports WHERE id = ?1').bind(id).run();
  await logActivity(env, session, 'report.delete', row.topic_title || id, null);
  return json({ ok: true });
}

async function logActivity(env, session, action, targetLabel, details) {
  if (!env.DB) return;
  try {
    await env.DB.prepare(
      'INSERT INTO activity_log (id, actor_id, actor_name, action, target_label, details, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
    ).bind(
      crypto.randomUUID(), session.sub, session.displayName || null, action,
      targetLabel || null, details ? JSON.stringify(details) : null, new Date().toISOString()
    ).run();
  } catch (error) {
    console.error('logActivity failed:', error?.message || error);
  }
}

async function getMyActivity(env, session) {
  if (!env.DB) return json({ ok: true, entries: [] });
  const { results: readRows } = await env.DB.prepare(
    'SELECT topic_id, read_at FROM read_events WHERE discord_id = ?1 ORDER BY read_at DESC LIMIT 50'
  ).bind(session.sub).all();
  const { results: testRows } = await env.DB.prepare(
    'SELECT id, grade, assigned_at, submitted_at FROM tests WHERE discord_id = ?1 ORDER BY assigned_at DESC LIMIT 50'
  ).bind(session.sub).all();

  const entries = [];
  for (const row of readRows) entries.push({ kind: 'read', topicId: row.topic_id, at: row.read_at });
  for (const row of testRows) {
    entries.push({ kind: 'test_assigned', testId: row.id, at: row.assigned_at });
    if (row.submitted_at) entries.push({ kind: 'test_submitted', testId: row.id, grade: row.grade, at: row.submitted_at });
  }
  entries.sort((a, b) => new Date(b.at) - new Date(a.at));

  return json({ ok: true, entries: entries.slice(0, 60) });
}

async function notify(env, discordId, kind, message, link) {
  if (!env.DB || !discordId) return;
  try {
    await env.DB.prepare(
      'INSERT INTO notifications (id, discord_id, kind, message, link, read, created_at) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)'
    ).bind(crypto.randomUUID(), discordId, kind, message, link || null, new Date().toISOString()).run();
  } catch (error) {
    console.error('notify failed:', error?.message || error);
  }
}

// Site-wide announcements (Administrace → Oznámení) show at the top of
// everyone's bell while they're valid; reads are tracked per person.
const ANNOUNCEMENT_ID_PREFIX = 'announcement:';

// ---------- potvrzování: povinná oznámení, docházka, kontrola aktivity ----------
// All active members as "viewers" (rank tag + departments) in two queries, so
// audiences can be resolved for everyone at once without a lookup per person.
async function activeMemberViewers(env) {
  const [{ results: members }, { results: memberships }] = await Promise.all([
    env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all(),
    env.DB.prepare('SELECT discord_id, department_id, is_chief, rank_id FROM roster_member_departments').all(),
  ]);
  const viewers = new Map((members || []).map((row) => [row.discord_id, {
    id: row.discord_id, tag: row.tag, name: row.full_name, label: `${row.tag}-${row.number} ${row.full_name}`, departments: new Set(), chiefOf: new Set(), ranks: new Set(),
  }]));
  for (const row of (memberships || [])) {
    const viewer = viewers.get(row.discord_id);
    if (!viewer) continue;
    viewer.departments.add(row.department_id);
    if (row.is_chief) viewer.chiefOf.add(row.department_id);
    if (row.rank_id) viewer.ranks.add(row.rank_id);
  }
  return viewers;
}

// who is on leave on any day of [fromYmd, toYmd]
// people away on those days: a leave notice, or a suspension (they can't take
// part either) — `.suspended` tells the two apart
async function membersOnLeave(env, fromYmd, toYmd) {
  const [{ results }, suspended] = await Promise.all([
    env.DB.prepare('SELECT DISTINCT discord_id FROM leave_notices WHERE cancelled_at IS NULL AND starts_on <= ?2 AND ends_on >= ?1').bind(fromYmd, toYmd).all(),
    suspendedBetween(env, `${fromYmd}T00:00:00.000Z`, `${toYmd}T23:59:59.999Z`),
  ]);
  const away = new Set((results || []).map((row) => row.discord_id));
  for (const id of suspended) if (!away.has(id)) away.add(id);
  away.suspended = new Set([...suspended].filter((id) => !(results || []).some((row) => row.discord_id === id)));
  return away;
}

const readBody = async (request) => {
  try { return await request.json(); } catch { return null; }
};

// --- 1) povinná oznámení ---
async function pendingMandatoryAnnouncements(env, session) {
  const nowIso = new Date().toISOString();
  const [{ results }, viewer] = await Promise.all([
    env.DB.prepare(
      `SELECT a.* FROM announcements a WHERE a.requires_ack = 1 AND a.closed_at IS NULL AND a.expires_at > ?2
         AND NOT EXISTS (SELECT 1 FROM announcement_acks k WHERE k.announcement_id = a.id AND k.discord_id = ?1)
       ORDER BY a.created_at ASC`
    ).bind(session.sub, nowIso).all(),
    announcementViewer(env, session),
  ]);
  return (results || [])
    .filter((row) => row.created_by_id !== session.sub && announcementVisibleTo(row, viewer))
    .map((row) => ({ id: row.id, message: row.message, author: row.created_by_name || '', createdAt: row.created_at, departmentId: row.department_id || null }));
}

async function ackAnnouncement(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT id, requires_ack FROM announcements WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row || !row.requires_ack) return json({ ok: false, error: 'Oznámení nenalezeno.' }, 404);
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  await env.DB.prepare('INSERT INTO announcement_acks (announcement_id, discord_id, member_name, acked_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(announcement_id, discord_id) DO NOTHING')
    .bind(row.id, session.sub, member?.full_name || session.displayName || null, new Date().toISOString()).run();
  return json({ ok: true });
}

// confirmed / still missing among the active members the announcement is for
async function announcementAckStats(env, rows) {
  const mandatory = rows.filter((row) => row.requires_ack);
  if (!mandatory.length) return new Map();
  const viewers = await activeMemberViewers(env);
  const placeholders = mandatory.map((_, i) => `?${i + 1}`).join(',');
  const { results } = await env.DB.prepare(`SELECT announcement_id, discord_id FROM announcement_acks WHERE announcement_id IN (${placeholders})`).bind(...mandatory.map((row) => row.id)).all();
  const acked = new Map(mandatory.map((row) => [row.id, new Set()]));
  for (const row of (results || [])) acked.get(row.announcement_id)?.add(row.discord_id);
  const stats = new Map();
  for (const row of mandatory) {
    const audience = [...viewers.values()].filter((viewer) => viewer.id !== row.created_by_id && announcementVisibleTo({ audience: row.audience }, viewer));
    const done = acked.get(row.id);
    stats.set(row.id, { confirmed: audience.filter((viewer) => done.has(viewer.id)).length, total: audience.length, pending: audience.filter((viewer) => !done.has(viewer.id)).map((viewer) => ({ id: viewer.id, label: viewer.label })) });
  }
  return stats;
}

async function closeMandatoryAnnouncement(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?1 AND requires_ack = 1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Oznámení nenalezeno.' }, 404);
  const nowIso = new Date().toISOString();
  // closing ends the announcement too (it was open-ended while it had to be confirmed)
  await env.DB.prepare('UPDATE announcements SET closed_at = ?2, expires_at = ?2, poll_closed_at = COALESCE(poll_closed_at, ?2) WHERE id = ?1').bind(row.id, nowIso).run();
  if (row.poll_json) await syncPollDiscordPost(env, { ...row, closed_at: nowIso, expires_at: nowIso, poll_closed_at: row.poll_closed_at || nowIso });
  await logActivity(env, session, 'announcement.close', row.message.slice(0, 80), { id: row.id });
  return json({ ok: true });
}

// ---------- hlasování v oznámení ----------
// An announcement can carry a poll: 2–6 options, one vote per active member it
// is for, changeable while it's open. Votes come from the web (pending bar,
// bell) and from buttons on the Discord post; the buttons show live counts.
const POLL_PREFIX = 'poll:';
const POLL_MAX_OPTIONS = 6;

function cleanPoll(raw) {
  if (!raw || raw === false) return null;
  const options = [...new Set((Array.isArray(raw.options) ? raw.options : []).map((option) => String(option || '').replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean))];
  if (options.length < 2) return { error: 'Hlasování potřebuje aspoň 2 různé možnosti.' };
  if (options.length > POLL_MAX_OPTIONS) return { error: `Hlasování může mít nejvýš ${POLL_MAX_OPTIONS} možností.` };
  return { options, anonymous: raw.anonymous === true };
}

function parsePoll(row) {
  if (!row?.poll_json) return null;
  try {
    const poll = JSON.parse(row.poll_json);
    return Array.isArray(poll?.options) && poll.options.length >= 2 ? poll : null;
  } catch {
    return null;
  }
}

const pollIsOpen = (row) => !row.poll_closed_at && !row.closed_at && row.expires_at > new Date().toISOString();

async function pollVotesFor(env, ids) {
  const votes = new Map(ids.map((id) => [id, []]));
  if (!ids.length) return votes;
  const { results } = await env.DB.prepare(`SELECT announcement_id, discord_id, member_name, option_index FROM announcement_votes WHERE announcement_id IN (${ids.map((_, i) => `?${i + 1}`).join(',')}) ORDER BY voted_at`).bind(...ids).all();
  for (const row of (results || [])) votes.get(row.announcement_id)?.push(row);
  return votes;
}

const pollCounts = (poll, votes) => poll.options.map((_, index) => votes.filter((vote) => vote.option_index === index).length);

function pollDiscordComponents(id, poll, counts) {
  const buttons = poll.options.map((option, index) => ({
    type: 2, style: 2, label: `${option} · ${counts[index] || 0}`.slice(0, 80), custom_id: `${POLL_PREFIX}${id}:${index}`,
  }));
  const rows = [];
  for (let i = 0; i < buttons.length; i += 5) rows.push({ type: 1, components: buttons.slice(i, i + 5) });
  return rows;
}

function pollResultLine(poll, counts) {
  const total = counts.reduce((sum, n) => sum + n, 0);
  return `🗳 **Hlasování skončilo** — ${poll.options.map((option, index) => `${option}: **${counts[index]}**`).join(' · ')} (celkem ${total})`;
}

// the Discord post: live counts on the buttons while open, the result line once it ends
async function syncPollDiscordPost(env, row) {
  const poll = parsePoll(row);
  let post = null;
  try { post = row.discord_post ? JSON.parse(row.discord_post) : null; } catch { /* ignore */ }
  if (!poll || !post?.channelId || !post?.messageId || !botToken(env)) return;
  const counts = pollCounts(poll, (await pollVotesFor(env, [row.id])).get(row.id));
  const open = pollIsOpen(row);
  const body = open
    ? { components: pollDiscordComponents(row.id, poll, counts) }
    : { content: `${String(post.text || '').replace(/\n🗳 \*\*Hlasování\*\*[^\n]*/, '')}\n${pollResultLine(poll, counts)}`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } };
  try {
    const response = await fetch(`${API}/channels/${encodeURIComponent(post.channelId)}/messages/${encodeURIComponent(post.messageId)}`, {
      method: 'PATCH', headers: { Authorization: `Bot ${botToken(env)}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!response.ok) console.error('poll post update failed:', response.status);
  } catch (error) {
    console.error('poll post update failed:', error?.message || error);
  }
}

// one vote of an active member the announcement is for; `null` error = done
async function castPollVote(env, row, voterId, option) {
  const poll = parsePoll(row);
  if (!poll) return { error: 'Tohle oznámení nemá hlasování.' };
  if (!pollIsOpen(row)) return { error: 'Hlasování už skončilo.', closed: true };
  if (!Number.isInteger(option) || option < 0 || option >= poll.options.length) return { error: 'Neplatná možnost.' };
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(String(voterId)).first();
  if (!member) return { error: 'Hlasovat můžou jen aktivní zaměstnanci EMS ze seznamu personálu.' };
  if (!announcementVisibleTo(row, await announcementViewer(env, { sub: String(voterId) }))) return { error: 'Tohle hlasování není určené pro tebe.' };
  await env.DB.prepare(
    `INSERT INTO announcement_votes (announcement_id, discord_id, member_name, option_index, voted_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(announcement_id, discord_id) DO UPDATE SET option_index = ?4, member_name = ?3, voted_at = ?5`
  ).bind(row.id, String(voterId), member.full_name, option, new Date().toISOString()).run();
  return { error: null, poll, choice: poll.options[option] };
}

async function voteAnnouncement(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Oznámení nenalezeno.' }, 404);
  const result = await castPollVote(env, row, session.sub, Number(body?.option));
  if (result.error) return json({ ok: false, error: result.error }, result.closed ? 409 : 400);
  await syncPollDiscordPost(env, row);
  return json({ ok: true, choice: result.choice });
}

async function closeAnnouncementPoll(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?1 AND poll_json IS NOT NULL').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Hlasování nenalezeno.' }, 404);
  const nowIso = new Date().toISOString();
  if (!row.poll_closed_at) await env.DB.prepare('UPDATE announcements SET poll_closed_at = ?2 WHERE id = ?1').bind(row.id, nowIso).run();
  await syncPollDiscordPost(env, { ...row, poll_closed_at: row.poll_closed_at || nowIso });
  await logActivity(env, session, 'announcement.poll_close', row.message.slice(0, 80), { id: row.id });
  return json({ ok: true });
}

// open polls this member hasn't voted in yet (the bar on top of the page)
async function pendingPolls(env, session) {
  const nowIso = new Date().toISOString();
  const [{ results }, member, viewer] = await Promise.all([
    env.DB.prepare(
      `SELECT a.* FROM announcements a WHERE a.poll_json IS NOT NULL AND a.poll_closed_at IS NULL AND a.closed_at IS NULL AND a.expires_at > ?2
         AND NOT EXISTS (SELECT 1 FROM announcement_votes v WHERE v.announcement_id = a.id AND v.discord_id = ?1)
       ORDER BY a.created_at ASC`
    ).bind(session.sub, nowIso).all(),
    env.DB.prepare('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first(),
    announcementViewer(env, session),
  ]);
  if (!member) return [];
  return (results || []).filter((row) => announcementVisibleTo(row, viewer)).map((row) => ({
    id: row.id, message: row.message, author: row.created_by_name || '', options: parsePoll(row)?.options || [], expiresAt: row.expires_at,
  })).filter((entry) => entry.options.length);
}

// what a member sees in the bell: their vote, and the counts once they've voted (or it ended)
function pollForMember(row, votes, memberId) {
  const poll = parsePoll(row);
  if (!poll) return null;
  const mine = votes.find((vote) => vote.discord_id === memberId);
  const open = pollIsOpen(row);
  return { options: poll.options, open, myVote: mine ? mine.option_index : null, counts: mine || !open ? pollCounts(poll, votes) : null };
}

async function remindMandatoryAnnouncement(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?1 AND requires_ack = 1 AND closed_at IS NULL').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Oznámení nenalezeno nebo už je uzavřené.' }, 404);
  const pending = (await announcementAckStats(env, [row])).get(row.id)?.pending || [];
  const text = `Ještě jsi nepotvrdil/a povinné oznámení od ${row.created_by_name || 'vedení'}. Potvrď ho na webu tlačítkem „Beru na vědomí“.`;
  for (const person of pending) await notify(env, person.id, 'announcement_ack_reminder', text, 'home');
  await botNotify(env, 'announcement_ack_reminder', pending.map((person) => person.id), `📣 ${text}\n${siteLink(env, 'home')}`);
  await logActivity(env, session, 'announcement.remind', row.message.slice(0, 80), { id: row.id, count: pending.length });
  return json({ ok: true, reminded: pending.length });
}

// --- 2) docházka na povinných akcích ---
function eventInvitees(event, viewers) {
  return [...viewers.values()].filter((viewer) => (event.audience
    ? announcementVisibleTo({ audience: event.audience }, viewer)
    : !event.department_id || viewer.departments.has(event.department_id)));
}

const eventDay = (event) => pragueDate(new Date(event.starts_at));

async function excuseCalendarEvent(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readBody(request);
  const event = await env.DB.prepare('SELECT * FROM calendar_events WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!event || !event.mandatory) return json({ ok: false, error: 'Akce nenalezena.' }, 404);
  if (body?.withdraw === true) {
    await env.DB.prepare('DELETE FROM calendar_excuses WHERE event_id = ?1 AND discord_id = ?2').bind(event.id, session.sub).run();
    return json({ ok: true });
  }
  if ((event.ends_at || event.starts_at) < new Date().toISOString()) return json({ ok: false, error: 'Akce už proběhla.' }, 400);
  const viewers = await activeMemberViewers(env);
  if (!eventInvitees(event, viewers).some((viewer) => viewer.id === session.sub)) return json({ ok: false, error: 'Tahle akce pro tebe není povinná.' }, 403);
  const reason = String(body?.reason || '').slice(0, 500).trim();
  if (reason.length < 3) return json({ ok: false, error: 'Napiš důvod omluvy.' }, 400);
  // the rules ask for an excuse by the day before the event
  const late = pragueDate() >= eventDay(event) ? 1 : 0;
  await env.DB.prepare(
    `INSERT INTO calendar_excuses (event_id, discord_id, member_name, reason, late, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(event_id, discord_id) DO UPDATE SET reason = ?4, late = ?5, created_at = ?6`
  ).bind(event.id, session.sub, viewers.get(session.sub)?.name || session.displayName || null, reason, late, new Date().toISOString()).run();
  if (event.created_by_id && event.created_by_id !== session.sub) {
    await notify(env, event.created_by_id, 'calendar_excuse', `${viewers.get(session.sub)?.name || 'Někdo'} se omluvil/a z akce „${event.title}“${late ? ' (pozdě)' : ''}.`, `calendar/${event.id}`);
  }
  return json({ ok: true, late: Boolean(late) });
}

async function getEventAttendance(url, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const event = await env.DB.prepare('SELECT * FROM calendar_events WHERE id = ?1').bind(String(url.searchParams.get('id') || '')).first();
  if (!event || !event.mandatory) return json({ ok: false, error: 'Akce nenalezena.' }, 404);
  if (event.created_by_id !== session.sub) return json({ ok: false, error: 'Docházku zapisuje ten, kdo akci vyhlásil.' }, 403);
  const day = eventDay(event);
  const [viewers, { results: excuses }, { results: recorded }, onLeave, { results: signups }] = await Promise.all([
    activeMemberViewers(env),
    env.DB.prepare('SELECT discord_id, reason, late FROM calendar_excuses WHERE event_id = ?1').bind(event.id).all(),
    env.DB.prepare('SELECT discord_id, status, note FROM calendar_attendance WHERE event_id = ?1').bind(event.id).all(),
    membersOnLeave(env, day, day),
    env.DB.prepare('SELECT discord_id FROM calendar_signups WHERE event_id = ?1').bind(event.id).all(),
  ]);
  const excuseBy = new Map((excuses || []).map((row) => [row.discord_id, row]));
  const recordBy = new Map((recorded || []).map((row) => [row.discord_id, row]));
  const signed = new Set((signups || []).map((row) => row.discord_id));
  const people = eventInvitees(event, viewers).map((viewer) => {
    const excuse = excuseBy.get(viewer.id);
    const leave = onLeave.has(viewer.id);
    const saved = recordBy.get(viewer.id);
    return {
      id: viewer.id, label: viewer.label,
      excuse: excuse ? { reason: excuse.reason, late: Boolean(excuse.late) } : leave ? { reason: onLeave.suspended?.has(viewer.id) ? 'Suspendace' : 'Omluvenka (nepřítomnost)', late: false } : null,
      signedUp: signed.has(viewer.id),
      status: saved?.status || (excuse || leave ? 'excused' : 'present'),
      note: saved?.note || '',
    };
  });
  return json({ ok: true, event: { id: event.id, title: event.title, startsAt: event.starts_at, attendanceTakenAt: event.attendance_taken_at || null }, started: event.starts_at <= new Date().toISOString(), people });
}

async function saveEventAttendance(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readBody(request);
  const event = await env.DB.prepare('SELECT * FROM calendar_events WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!event || !event.mandatory) return json({ ok: false, error: 'Akce nenalezena.' }, 404);
  if (event.created_by_id !== session.sub) return json({ ok: false, error: 'Docházku zapisuje ten, kdo akci vyhlásil.' }, 403);
  if (event.starts_at > new Date().toISOString()) return json({ ok: false, error: 'Docházku jde zapsat až po začátku akce.' }, 400);
  const viewers = await activeMemberViewers(env);
  const invited = new Map(eventInvitees(event, viewers).map((viewer) => [viewer.id, viewer]));
  const entries = (Array.isArray(body?.entries) ? body.entries : []).filter((entry) => invited.has(String(entry?.discordId)) && ['present', 'excused', 'absent'].includes(entry?.status));
  if (!entries.length) return json({ ok: false, error: 'Není co uložit.' }, 400);
  const nowIso = new Date().toISOString();
  await env.DB.batch([
    ...entries.map((entry) => env.DB.prepare(
      `INSERT INTO calendar_attendance (event_id, discord_id, member_name, status, note, recorded_by_name, recorded_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
       ON CONFLICT(event_id, discord_id) DO UPDATE SET status = ?4, note = ?5, recorded_by_name = ?6, recorded_at = ?7`
    ).bind(event.id, String(entry.discordId), invited.get(String(entry.discordId)).name, entry.status, String(entry.note || '').slice(0, 200) || null, session.displayName || null, nowIso)),
    env.DB.prepare('UPDATE calendar_events SET attendance_taken_at = ?2 WHERE id = ?1').bind(event.id, nowIso),
  ]);
  const absent = entries.filter((entry) => entry.status === 'absent').length;
  await logActivity(env, session, 'calendar.attendance', `${event.title}: ${entries.length - absent} přítomno/omluveno, ${absent} neomluveno`, { id: event.id });
  return json({ ok: true });
}

// leadership overview: unexcused absences in the last 60 days
async function listUnexcusedAbsences(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const since = new Date(Date.now() - 60 * 86400e3).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT a.event_id, a.discord_id, a.member_name, a.note, a.recorded_by_name, e.title, e.starts_at
     FROM calendar_attendance a JOIN calendar_events e ON e.id = a.event_id
     WHERE a.status = 'absent' AND e.starts_at >= ?1 ORDER BY e.starts_at DESC LIMIT 200`
  ).bind(since).all();
  return json({ ok: true, absences: (results || []).map((row) => ({ eventId: row.event_id, eventTitle: row.title, startsAt: row.starts_at, discordId: row.discord_id, name: row.member_name || '', note: row.note || '', recordedBy: row.recorded_by_name || '' })) });
}

// --- 3) kontrola aktivity ---
const ACTIVITY_CHECK_MAX_DAYS = 30;

async function currentActivityCheck(env, departmentId = null) {
  return env.DB.prepare('SELECT * FROM activity_checks WHERE deadline > ?1 AND department_id IS ?2 ORDER BY created_at DESC LIMIT 1').bind(await deadlineClock(env), departmentId).first();
}

// department members as the "viewers" activityCheckStatus counts
async function departmentViewers(env, departmentId) {
  return new Map((await departmentMembers(env, departmentId)).map((member) => [member.discordId, { id: member.discordId, label: `${member.callsign} ${member.fullName}` }]));
}

// members a check applies to: active then, not on leave during it
async function activityCheckStatus(env, check, viewers) {
  const [{ results: acks }, onLeave, { results: resolutions }] = await Promise.all([
    env.DB.prepare('SELECT discord_id, acked_at FROM activity_check_acks WHERE check_id = ?1').bind(check.id).all(),
    membersOnLeave(env, pragueDate(new Date(check.created_at)), pragueDate(new Date(check.deadline))),
    env.DB.prepare('SELECT discord_id, resolution, resolved_by_name FROM activity_check_resolutions WHERE check_id = ?1').bind(check.id).all(),
  ]);
  const acked = new Set((acks || []).map((row) => row.discord_id));
  const resolvedBy = new Map((resolutions || []).map((row) => [row.discord_id, row]));
  const members = [...viewers.values()];
  const missing = members.filter((viewer) => !acked.has(viewer.id) && !onLeave.has(viewer.id));
  return {
    id: check.id, message: check.message || '', createdAt: check.created_at, deadline: check.deadline, createdBy: check.created_by_name || '',
    open: check.deadline > new Date().toISOString(),
    confirmed: members.filter((viewer) => acked.has(viewer.id)).length,
    onLeave: members.filter((viewer) => !acked.has(viewer.id) && onLeave.has(viewer.id)).length,
    total: members.length,
    missing: missing.map((viewer) => ({ id: viewer.id, label: viewer.label, resolution: resolvedBy.get(viewer.id)?.resolution || null, resolvedBy: resolvedBy.get(viewer.id)?.resolved_by_name || '' })),
  };
}

async function startActivityCheck(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const days = Number(body?.days ?? 7);
  if (!Number.isInteger(days) || days < 1 || days > ACTIVITY_CHECK_MAX_DAYS) return json({ ok: false, error: `Termín musí být 1 až ${ACTIVITY_CHECK_MAX_DAYS} dní.` }, 400);
  if (await currentActivityCheck(env)) return json({ ok: false, error: 'Jedna kontrola aktivity už běží. Počkej, až skončí.' }, 400);
  const message = String(body?.message || '').slice(0, 500).trim();
  const id = crypto.randomUUID();
  const now = new Date();
  // ends at the end of the chosen day (Prague)
  const deadlineDay = addDaysYmd(pragueDate(now), days);
  const deadline = new Date(`${deadlineDay}T21:59:59Z`).toISOString();
  await env.DB.prepare('INSERT INTO activity_checks (id, message, created_by_id, created_by_name, created_at, deadline) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
    .bind(id, message || null, session.sub, session.displayName || null, now.toISOString(), deadline).run();
  const viewers = await activeMemberViewers(env);
  const text = `Kontrola aktivity: potvrď do ${czDay(deadlineDay)} na webu tlačítkem „Jsem aktivní“.${message ? ` ${message}` : ''}`;
  const ids = [...viewers.keys()];
  for (let i = 0; i < ids.length; i += 50) {
    await env.DB.batch(ids.slice(i, i + 50).map((discordId) => env.DB.prepare(
      'INSERT INTO notifications (id, discord_id, kind, message, link, read, created_at) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)'
    ).bind(crypto.randomUUID(), discordId, 'activity_check', text, 'home', now.toISOString())));
  }
  const employeeRole = (await loadBotConfig(env)).employeeRole;
  const ping = /^\d{5,25}$/.test(employeeRole || '') ? { send: true, roles: [employeeRole], users: [], everyone: null } : null;
  await botNotify(env, 'activity_check', [], `🟢 **Kontrola aktivity** — každý potvrďte do ${czDay(deadlineDay)} na webu tlačítkem „Jsem aktivní“.${message ? `\n${message}` : ''}\n${siteLink(env, 'home')}`, null, ping);
  await logActivity(env, session, 'activity_check.start', `do ${czDay(deadlineDay)}`, { id });
  return json({ ok: true, id, deadline });
}

async function ackActivityCheck(request, env, session) {
  const body = await readBody(request);
  const check = body?.id
    ? await env.DB.prepare('SELECT * FROM activity_checks WHERE id = ?1 AND deadline > ?2').bind(String(body.id), await deadlineClock(env)).first()
    : await currentActivityCheck(env);
  if (!check) return json({ ok: false, error: 'Žádná kontrola aktivity teď neběží.' }, 404);
  if (check.department_id && !(await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(session.sub, check.department_id).first())) {
    return json({ ok: false, error: 'Tahle kontrola je pro jiné oddělení.' }, 403);
  }
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  await env.DB.prepare('INSERT INTO activity_check_acks (check_id, discord_id, member_name, acked_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(check_id, discord_id) DO NOTHING')
    .bind(check.id, session.sub, member?.full_name || session.displayName || null, new Date().toISOString()).run();
  return json({ ok: true });
}

async function listActivityChecks(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const [{ results }, viewers] = await Promise.all([
    env.DB.prepare('SELECT * FROM activity_checks WHERE department_id IS NULL ORDER BY created_at DESC LIMIT 6').all(),
    activeMemberViewers(env),
  ]);
  const checks = [];
  for (const check of (results || [])) checks.push(await activityCheckStatus(env, check, viewers));
  return json({ ok: true, checks, maxDays: ACTIVITY_CHECK_MAX_DAYS });
}

async function resolveActivityCheck(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const resolution = String(body?.resolution || '');
  if (!['resolved', 'discipline', 'offboarded'].includes(resolution)) return json({ ok: false, error: 'Neznámé řešení.' }, 400);
  const check = await env.DB.prepare('SELECT id FROM activity_checks WHERE id = ?1').bind(String(body?.checkId || '')).first();
  if (!check) return json({ ok: false, error: 'Kontrola nenalezena.' }, 404);
  const discordId = String(body?.discordId || '').trim();
  if (!discordId) return json({ ok: false, error: 'Chybí člověk.' }, 400);
  await env.DB.prepare(
    `INSERT INTO activity_check_resolutions (check_id, discord_id, resolution, resolved_by_name, resolved_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(check_id, discord_id) DO UPDATE SET resolution = ?3, resolved_by_name = ?4, resolved_at = ?5`
  ).bind(check.id, discordId, resolution, session.displayName || null, new Date().toISOString()).run();
  return json({ ok: true });
}

// day before the deadline, 18:00 Prague: nudge whoever hasn't confirmed
async function remindActivityCheck(env, now) {
  if (pragueHour(now) !== 18) return;
  const { results: due } = await env.DB.prepare('SELECT * FROM activity_checks WHERE deadline > ?1 AND reminded_at IS NULL ORDER BY created_at DESC LIMIT 5').bind(now.toISOString()).all();
  for (const check of (due || [])) {
    if (pragueDate(new Date(check.deadline)) !== addDaysYmd(pragueDate(now), 1)) continue;
    const claimed = await env.DB.prepare('UPDATE activity_checks SET reminded_at = ?2 WHERE id = ?1 AND reminded_at IS NULL').bind(check.id, now.toISOString()).run();
    if (!claimed?.meta?.changes) continue;
    await remindOneActivityCheck(env, check, now);
  }
}

async function remindOneActivityCheck(env, check, now) {
  const status = await activityCheckStatus(env, check, check.department_id ? await departmentViewers(env, check.department_id) : await activeMemberViewers(env));
  const ids = status.missing.map((person) => person.id);
  if (!ids.length) return;
  const text = `Zítra končí kontrola aktivity${check.department_id ? ' oddělení' : ''} a ty jsi ještě nepotvrdil/a. Klikni na webu na „Jsem aktivní“.`;
  for (let i = 0; i < ids.length; i += 50) {
    await env.DB.batch(ids.slice(i, i + 50).map((discordId) => env.DB.prepare(
      'INSERT INTO notifications (id, discord_id, kind, message, link, read, created_at) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)'
    ).bind(crypto.randomUUID(), discordId, 'activity_check', text, 'home', now.toISOString())));
  }
  await botNotify(env, 'activity_check_reminder', ids, `🟢 ${text}\n${siteLink(env, 'home')}`);
}

// everything a member still has to confirm, for the bar on top of the page
async function getPendingAcks(env, session) {
  if (!env.DB) return json({ ok: true, announcements: [], activityCheck: null });
  if (await pauseSetting(env)) return json({ ok: true, paused: true, announcements: [], activityCheck: null, departmentRules: [], departmentChecks: [], polls: [], letters: [] });
  const [announcements, check, departmentRules, departmentChecks, polls, letters] = await Promise.all([pendingMandatoryAnnouncements(env, session), currentActivityCheck(env), pendingDepartmentRules(env, session), pendingDepartmentChecks(env, session), pendingPolls(env, session), continuation().pendingFor(env, session)]);
  let activityCheck = null;
  if (check) {
    const [acked, member, onLeave] = await Promise.all([
      env.DB.prepare('SELECT 1 AS x FROM activity_check_acks WHERE check_id = ?1 AND discord_id = ?2').bind(check.id, session.sub).first(),
      env.DB.prepare('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first(),
      membersOnLeave(env, pragueDate(new Date(check.created_at)), pragueDate(new Date(check.deadline))),
    ]);
    if (!acked && member && !onLeave.has(session.sub)) activityCheck = { id: check.id, deadline: check.deadline, message: check.message || '' };
  }
  return json({ ok: true, announcements, activityCheck, departmentRules, departmentChecks, polls, letters });
}

async function listNotifications(env, session) {
  if (!env.DB) return json({ ok: true, unreadCount: 0, entries: [] });
  const [{ results }, unreadRow, { results: announcementRows }, viewer] = await Promise.all([
    env.DB.prepare('SELECT id, kind, message, link, read, created_at FROM notifications WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 30').bind(session.sub).all(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM notifications WHERE discord_id = ?1 AND read = 0').bind(session.sub).first(),
    env.DB.prepare(
      `SELECT a.id, a.message, a.created_by_id, a.created_by_name, a.created_at, a.expires_at, a.audience, a.audience_label, a.poll_json, a.poll_closed_at, a.closed_at,
              EXISTS (SELECT 1 FROM announcement_reads r WHERE r.announcement_id = a.id AND r.discord_id = ?1) AS is_read
       FROM announcements a WHERE a.expires_at > ?2 ORDER BY a.created_at DESC LIMIT 20`
    ).bind(session.sub, new Date().toISOString()).all(),
    announcementViewer(env, session),
  ]);
  const emergencyAlert = await emergency().active(env);
  const visibleAnnouncements = (announcementRows || []).filter((row) => announcementVisibleTo(row, viewer)).slice(0, 10);
  const pollVotes = await pollVotesFor(env, visibleAnnouncements.filter((row) => row.poll_json).map((row) => row.id));
  const announcements = visibleAnnouncements.map((row) => ({
    id: `${ANNOUNCEMENT_ID_PREFIX}${row.id}`, kind: 'announcement', message: row.message, link: null,
    read: Boolean(row.is_read), createdAt: row.created_at, expiresAt: row.expires_at, author: row.created_by_name || '',
    audienceLabel: row.audience ? (row.audience_label || '') : '',
    poll: row.poll_json ? pollForMember(row, pollVotes.get(row.id) || [], String(session.sub)) : null,
  }));
  return json({
    ok: true,
    unreadCount: (unreadRow?.n || 0) + announcements.filter((entry) => !entry.read).length,
    // a running mass-casualty alert: the red bar on every page
    emergency: emergencyAlert ? { ...emergencyAlert, canEnd: emergencyAlert.createdById === String(session.sub) || isAdmin(session), canMarkFalse: isAdmin(session) } : null,
    entries: [
      ...announcements,
      ...results.map((row) => ({ id: row.id, kind: row.kind, message: row.message, link: row.link, read: Boolean(row.read), createdAt: row.created_at })),
    ],
  });
}

async function markNotificationsRead(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Notifikace zatím nejsou na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const nowIso = new Date().toISOString();
  if (body?.all === true) {
    await env.DB.batch([
      env.DB.prepare('UPDATE notifications SET read = 1 WHERE discord_id = ?1 AND read = 0').bind(session.sub),
      env.DB.prepare(
        'INSERT INTO announcement_reads (announcement_id, discord_id, read_at) SELECT id, ?1, ?2 FROM announcements WHERE expires_at > ?2 ON CONFLICT(announcement_id, discord_id) DO NOTHING'
      ).bind(session.sub, nowIso),
    ]);
    return json({ ok: true });
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí ID.' }, 400);
  if (id.startsWith(ANNOUNCEMENT_ID_PREFIX)) {
    await env.DB.prepare('INSERT INTO announcement_reads (announcement_id, discord_id, read_at) VALUES (?1, ?2, ?3) ON CONFLICT(announcement_id, discord_id) DO NOTHING')
      .bind(id.slice(ANNOUNCEMENT_ID_PREFIX.length), session.sub, nowIso).run();
    return json({ ok: true });
  }
  await env.DB.prepare('UPDATE notifications SET read = 1 WHERE id = ?1 AND discord_id = ?2').bind(id, session.sub).run();
  return json({ ok: true });
}

async function listAnnouncements(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: true, announcements: [] });
  const { results } = await env.DB.prepare(
    'SELECT id, message, created_by_id, created_by_name, created_at, expires_at, audience, audience_label, requires_ack, closed_at, poll_json, poll_closed_at FROM announcements ORDER BY created_at DESC LIMIT 30'
  ).all();
  const nowIso = new Date().toISOString();
  const ackStats = await announcementAckStats(env, results.filter((row) => !row.closed_at));
  const pollRows = results.filter((row) => row.poll_json);
  const [pollVotes, viewers] = pollRows.length ? await Promise.all([pollVotesFor(env, pollRows.map((row) => row.id)), activeMemberViewers(env)]) : [new Map(), new Map()];
  const pollResults = (row) => {
    const poll = parsePoll(row);
    if (!poll) return null;
    const votes = pollVotes.get(row.id) || [];
    const voted = new Set(votes.map((vote) => vote.discord_id));
    const audience = [...viewers.values()].filter((viewer) => announcementVisibleTo({ audience: row.audience }, viewer));
    return {
      options: poll.options, anonymous: Boolean(poll.anonymous), open: pollIsOpen(row),
      counts: pollCounts(poll, votes), total: votes.length, eligible: audience.length,
      voters: poll.anonymous ? null : poll.options.map((_, index) => votes.filter((vote) => vote.option_index === index).map((vote) => vote.member_name || '?')),
      notVoted: audience.filter((viewer) => !voted.has(viewer.id)).map((viewer) => viewer.label),
    };
  };
  return json({
    ok: true,
    announcements: results.map((row) => ({
      requiresAck: Boolean(row.requires_ack),
      closed: Boolean(row.closed_at),
      acks: ackStats.get(row.id) || null,
      id: row.id,
      message: row.message,
      createdByName: row.created_by_name,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      active: row.expires_at > nowIso,
      audienceLabel: row.audience ? (row.audience_label || '') : '',
      poll: row.poll_json ? pollResults(row) : null,
    })),
  });
}

// an announcement fits one Discord message (2000) with its header and link
const ANNOUNCEMENT_MAX = 1000;
async function createAnnouncement(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště oznámení zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const message = String(body?.message || '').slice(0, ANNOUNCEMENT_MAX).trim();
  if (!message) return json({ ok: false, error: 'Napiš text oznámení.' }, 400);

  // a mandatory one stays until an admin closes it (capped at a year)
  const requireAck = body?.requireAck === true;
  const expiresAt = requireAck ? new Date(Date.now() + 365 * 86400000) : body?.expiresAt ? new Date(body.expiresAt) : null;
  if (!expiresAt || Number.isNaN(expiresAt.getTime())) return json({ ok: false, error: 'Neplatné datum konce platnosti.' }, 400);
  if (expiresAt.getTime() <= Date.now()) return json({ ok: false, error: 'Konec platnosti musí být v budoucnu.' }, 400);
  if (!requireAck && expiresAt.getTime() > Date.now() + 90 * 86400000) return json({ ok: false, error: 'Nejdéle 90 dní dopředu.' }, 400);
  const poll = cleanPoll(body?.poll);
  if (poll?.error) return json({ ok: false, error: poll.error }, 400);
  const ping = await resolveAuthorPing(env, session, body?.discordPing);
  if (ping?.error) return json({ ok: false, error: ping.error }, 403);

  const target = await announcementAudience(env, ping);
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    'INSERT INTO announcements (id, message, created_by_id, created_by_name, created_at, expires_at, audience, audience_label, requires_ack, poll_json) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)'
  ).bind(id, message, session.sub, session.displayName, nowIso, expiresAt.toISOString(), target ? JSON.stringify(target.audience) : null, target ? target.label : null, requireAck ? 1 : 0, poll ? JSON.stringify(poll) : null).run();

  await logActivity(env, session, 'announcement.create', message.slice(0, 80), { expiresAt: expiresAt.toISOString(), audience: target?.label || 'všichni' });
  // "Cenzura": the Discord post only says there's something new on the web.
  const discordText = ping?.hideText
    ? `📣 Na webu je nové oznámení${target ? ' pro vás' : ''}${poll ? ' s hlasováním' : ''} — přečti si ho ve zvonečku: ${siteLink(env, 'home')}`
    : `📣 **${requireAck ? 'Povinné oznámení' : 'Oznámení'}:** ${message}\n— ${session.displayName || 'vedení'}${requireAck ? `\nPotvrď ho na webu tlačítkem „Beru na vědomí“: ${siteLink(env, 'home')}` : ''}${poll ? `\n🗳 **Hlasování** — klikni na jednu z možností níž (hlas můžeš změnit), nebo hlasuj na webu ve zvonečku.` : ''}`;
  // the options as buttons — not when the text is hidden (they'd give it away)
  const components = poll && !ping?.hideText ? pollDiscordComponents(id, poll, poll.options.map(() => 0)) : null;
  const posted = await botNotify(env, 'announcement_created', [], discordText, null, ping, components);
  if (posted && components) {
    await env.DB.prepare('UPDATE announcements SET discord_post = ?2 WHERE id = ?1').bind(id, JSON.stringify({ ...posted, text: discordText })).run();
  }
  return json({
    ok: true,
    announcement: { id, message, createdByName: session.displayName, createdAt: nowIso, expiresAt: expiresAt.toISOString(), active: true },
  });
}

async function deleteAnnouncement(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště oznámení zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí ID.' }, 400);

  const existing = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?1').bind(id).first();
  if (existing?.poll_json) {
    // with a poll it only ends, so the results stay in the history
    const nowIso = new Date().toISOString();
    await env.DB.prepare('UPDATE announcements SET expires_at = ?2, poll_closed_at = COALESCE(poll_closed_at, ?2) WHERE id = ?1').bind(id, nowIso).run();
    await syncPollDiscordPost(env, { ...existing, expires_at: nowIso, poll_closed_at: existing.poll_closed_at || nowIso });
  } else {
    await env.DB.prepare('DELETE FROM announcements WHERE id = ?1').bind(id).run();
  }
  await logActivity(env, session, 'announcement.delete', id, null);
  return json({ ok: true });
}

async function listActivityLog(env, session, request) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Log aktivity zatím není na serveru nastavený.' }, 503);

  const url = new URL(request.url);
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit'), 10) || 200, 1), 500);

  const { results } = await env.DB.prepare(
    'SELECT id, actor_id, actor_name, action, target_label, details, created_at FROM activity_log ORDER BY created_at DESC LIMIT ?1'
  ).bind(limit).all();

  const entries = results.map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name,
    action: row.action,
    targetLabel: row.target_label,
    details: row.details ? JSON.parse(row.details) : null,
    createdAt: row.created_at,
  }));

  return json({ ok: true, entries });
}

const TIME_BADGE_IDS = new Set(['night-owl', 'early-bird', 'halloween', 'christmas', 'new-year', 'weekend', 'benge-easter-egg']);
const SECRET_BADGE_IDS = new Set([
  'night-owl', 'early-bird', 'halloween', 'christmas', 'new-year', 'weekend',
  'reader-25', 'reader-75', 'reader-all', 'bookmarks-10', 'notes-5',
  'scenarios-10', 'scenarios-40', 'scenarios-all', 'hard-5', 'easy-all',
  'perfect-test', 'sharpshooter', 'first-test', 'week-streak', 'month-streak',
  'first-daily', 'contributor', 'quality', 'all-realms', 'reader-first',
  'scenario-first', 'medium-5', 'all-difficulties', 'half-chapters', 'tests-5',
  'notes-15', 'bookmarks-25', 'daily-total-30', 'quiz-streak-5', 'day-and-night',
  'holiday-trio', 'streak-50', 'benge-easter-egg',
]);

async function setTestChampionFlag(env, discordId, isTestChampion) {
  if (!discordId || !env.DB) return;
  await env.DB.prepare('UPDATE users SET is_test_champion = ?1, updated_at = ?2 WHERE discord_id = ?3')
    .bind(isTestChampion ? 1 : 0, new Date().toISOString(), discordId).run();
}

// Clears the isTestChampion flag on every user except keepDiscordId (if given).
// D1 is strongly consistent, so — unlike the old KV version — there's no
// "self-heal" step needed here; a plain UPDATE can't drift out of sync.
async function clearAllTestChampionFlagsExcept(env, keepDiscordId) {
  if (!env.DB) return;
  if (keepDiscordId) {
    await env.DB.prepare('UPDATE users SET is_test_champion = 0 WHERE is_test_champion = 1 AND discord_id != ?1').bind(keepDiscordId).run();
  } else {
    await env.DB.prepare('UPDATE users SET is_test_champion = 0 WHERE is_test_champion = 1').run();
  }
}

async function touchUserRecord(env, session) {
  if (!env.DB) return;
  try {
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO users (discord_id, username, display_name, realms, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(discord_id) DO UPDATE SET username = excluded.username, display_name = excluded.display_name, realms = excluded.realms, updated_at = excluded.updated_at`
    ).bind(session.sub, session.username, session.displayName, JSON.stringify(session.realms || []), nowIso).run();
  } catch (error) {
    console.error('touchUserRecord failed:', error?.message || error);
  }
}

async function getActiveTestId(env, discordId) {
  if (!env.DB) return null;
  try {
    const row = await env.DB.prepare('SELECT id FROM tests WHERE discord_id = ?1 AND status = ?2 LIMIT 1').bind(discordId, 'in_progress').first();
    return row?.id || null;
  } catch {
    return null;
  }
}

// Rebuilds the legacy nested test-record JSON shape (what the frontend and
// every other test-related function already expect) from the relational
// tests/test_questions rows, so nothing downstream needs to change.
function testRecordFromRows(testRow, questionRows) {
  const answers = {};
  const questions = questionRows.map((q) => {
    const markedCorrect = q.marked_correct === null ? null : Boolean(q.marked_correct);
    if (q.type === 'scenario') {
      if (q.submitted_outcome) {
        answers[q.id] = { outcome: q.submitted_outcome, path: q.submitted_path ? JSON.parse(q.submitted_path) : [] };
      }
      return { id: q.id, type: 'scenario', scenarioId: q.scenario_id, scenarioTitle: q.scenario_title, markedCorrect };
    }
    if (q.submitted_answer !== null && q.submitted_answer !== undefined) answers[q.id] = q.submitted_answer;
    return { id: q.id, type: 'question', text: q.text, answer: q.answer, topicId: q.topic_id, markedCorrect };
  });
  return {
    id: testRow.id,
    discordId: testRow.discord_id,
    userName: testRow.user_name,
    assignedBy: testRow.assigned_by_id ? { id: testRow.assigned_by_id, name: testRow.assigned_by_name } : null,
    sourceTopics: JSON.parse(testRow.source_topics || '[]'),
    questions,
    answers,
    status: testRow.status,
    assignedAt: testRow.assigned_at,
    submittedAt: testRow.submitted_at || null,
    grade: testRow.grade || null,
    gradedAt: testRow.graded_at || null,
    gradedBy: testRow.graded_by_id ? { id: testRow.graded_by_id, name: testRow.graded_by_name } : null,
  };
}

async function getTestQuestionRows(env, testId) {
  const { results } = await env.DB.prepare('SELECT * FROM test_questions WHERE test_id = ?1 ORDER BY position ASC').bind(testId).all();
  return results;
}

async function getActiveTest(env, session, activeTestId) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);
  if (!activeTestId) return json({ ok: false, error: 'Nemáš žádný aktivní test.' }, 404);
  const testRow = await env.DB.prepare('SELECT * FROM tests WHERE id = ?1 AND discord_id = ?2').bind(activeTestId, session.sub).first();
  if (!testRow) return json({ ok: false, error: 'Test nenalezen.' }, 404);
  const questionRows = await getTestQuestionRows(env, activeTestId);

  const questions = [];
  for (const q of questionRows) {
    if (q.type === 'scenario') {
      const scenarioRow = await env.DB.prepare('SELECT * FROM scenarios WHERE id = ?1').bind(q.scenario_id).first();
      questions.push({ id: q.id, type: 'scenario', scenario: scenarioRow ? scenarioFromRow(scenarioRow) : null, scenarioTitle: q.scenario_title });
    } else {
      questions.push({ id: q.id, type: 'question', text: q.text });
    }
  }

  return json({
    ok: true,
    test: {
      id: testRow.id,
      questions,
      assignedAt: testRow.assigned_at,
    },
  });
}

async function submitActiveTest(request, env, session, activeTestId) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);
  if (!activeTestId) return json({ ok: false, error: 'Nemáš žádný aktivní test.' }, 404);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }

  const testRow = await env.DB.prepare('SELECT id FROM tests WHERE id = ?1 AND discord_id = ?2').bind(activeTestId, session.sub).first();
  if (!testRow) return json({ ok: false, error: 'Test nenalezen.' }, 404);
  const questionRows = await getTestQuestionRows(env, activeTestId);
  const itemsById = new Map(questionRows.map((q) => [q.id, q]));

  const OUTCOME_VALUES = new Set(['good', 'neutral', 'bad']);
  const answersInput = body && typeof body.answers === 'object' && body.answers !== null && !Array.isArray(body.answers) ? body.answers : {};
  const statements = [];
  for (const [questionId, value] of Object.entries(answersInput)) {
    const item = itemsById.get(questionId);
    if (!item) continue;
    if (item.type === 'scenario') {
      const outcome = OUTCOME_VALUES.has(value?.outcome) ? value.outcome : null;
      if (!outcome) continue;
      const path = Array.isArray(value?.path)
        ? value.path.map((step) => String(step || '').slice(0, 200)).slice(0, 20)
        : [];
      statements.push(env.DB.prepare('UPDATE test_questions SET submitted_outcome = ?1, submitted_path = ?2 WHERE id = ?3 AND test_id = ?4').bind(outcome, JSON.stringify(path), questionId, activeTestId));
    } else {
      const text = String(value || '').slice(0, 4000).trim();
      statements.push(env.DB.prepare('UPDATE test_questions SET submitted_answer = ?1 WHERE id = ?2 AND test_id = ?3').bind(text, questionId, activeTestId));
    }
  }

  const nowIso = new Date().toISOString();
  statements.push(env.DB.prepare('UPDATE tests SET status = ?1, submitted_at = ?2 WHERE id = ?3').bind('submitted', nowIso, activeTestId));
  await env.DB.batch(statements);

  return json({ ok: true });
}

function parseUserRow(row) {
  if (!row) return null;
  return {
    ...row,
    realms: JSON.parse(row.realms || '[]'),
    favorites: JSON.parse(row.favorites || '[]'),
    notes: JSON.parse(row.notes || '{}'),
    recent: JSON.parse(row.recent || '[]'),
    read: JSON.parse(row.read || '[]'),
    completedScenarios: JSON.parse(row.completed_scenarios || '[]'),
    timeBadges: JSON.parse(row.time_badges || '[]'),
    seenSecretBadges: row.seen_secret_badges === null ? null : JSON.parse(row.seen_secret_badges),
    dailyBonusStreak: row.daily_bonus_streak || 0,
    dailyBonusBestStreak: row.daily_bonus_best_streak || 0,
    dailyBonusCount: row.daily_bonus_count || 0,
    dailyBonusCorrectCount: row.daily_bonus_correct_count || 0,
    dailyBonusCorrectStreak: row.daily_bonus_correct_streak || 0,
    dailyBonusBestCorrectStreak: row.daily_bonus_best_correct_streak || 0,
    dailyBonusMonthlyBestStreak: row.daily_bonus_monthly_best_streak || 0,
    dailyBonusMonthlyBestMonthKey: row.daily_bonus_monthly_best_month_key || null,
    dailyBonusLastCorrect: row.daily_bonus_last_correct === null ? null : Boolean(row.daily_bonus_last_correct),
    dailyBonusLastDate: row.daily_bonus_last_date || null,
    isTestChampion: Boolean(row.is_test_champion),
  };
}

// The stored daily_bonus_streak column is only corrected lazily, inside
// answerDailyQuestion, when the user actually answers again — it is NOT
// reset the moment a day is missed. Any endpoint that just reads and
// displays the streak (rather than updating it) must apply this same
// "is it still alive" check itself, or it will keep showing an already-
// broken streak as current until the user's next answer silently fixes it.
function effectiveDailyStreak(stored) {
  if (!stored?.dailyBonusLastDate) return 0;
  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterdayKey = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (stored.dailyBonusLastDate === todayKey || stored.dailyBonusLastDate === yesterdayKey) {
    return stored.dailyBonusStreak || 0;
  }
  return 0;
}

async function getUserData(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště poznámek zatím není na serveru nastavené.' }, 503);
  const row = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?1').bind(session.sub).first();
  const stored = parseUserRow(row);
  return json({
    favorites: stored?.favorites || [],
    notes: stored?.notes || {},
    recent: stored?.recent || [],
    read: stored?.read || [],
    completedScenarios: stored?.completedScenarios || [],
    timeBadges: stored?.timeBadges || [],
    dailyBonusStreak: effectiveDailyStreak(stored),
    dailyBonusBestStreak: stored?.dailyBonusBestStreak || 0,
    dailyBonusCount: stored?.dailyBonusCount || 0,
    dailyBonusCorrectCount: stored?.dailyBonusCorrectCount || 0,
    dailyBonusBestCorrectStreak: stored?.dailyBonusBestCorrectStreak || 0,
    dailyBonusMonthlyBestStreak: stored?.dailyBonusMonthlyBestStreak || 0,
    dailyBonusMonthlyBestMonthKey: stored?.dailyBonusMonthlyBestMonthKey || null,
    dailyBonusLastDate: stored?.dailyBonusLastDate || null,
    seenSecretBadges: stored?.seenSecretBadges ?? null,
    isTestChampion: Boolean(stored?.isTestChampion),
  });
}

async function saveUserData(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště poznámek zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }

  const favorites = Array.isArray(body?.favorites)
    ? [...new Set(body.favorites.map((value) => String(value).slice(0, 200)))].slice(0, 500)
    : [];

  const notesInput = body && typeof body.notes === 'object' && body.notes !== null && !Array.isArray(body.notes) ? body.notes : {};
  const notes = {};
  let count = 0;
  for (const [topicId, text] of Object.entries(notesInput)) {
    if (count >= 500) break;
    const trimmed = String(text || '').slice(0, 2000).trim();
    if (!trimmed) continue;
    notes[String(topicId).slice(0, 200)] = trimmed;
    count += 1;
  }

  const recent = Array.isArray(body?.recent)
    ? [...new Set(body.recent.map((value) => String(value).slice(0, 200)))].slice(0, 15)
    : [];

  const read = Array.isArray(body?.read)
    ? [...new Set(body.read.map((value) => String(value).slice(0, 200)))].slice(0, 500)
    : [];

  const completedScenarios = Array.isArray(body?.completedScenarios)
    ? [...new Set(body.completedScenarios.map((value) => String(value).slice(0, 200)))].slice(0, 200)
    : [];

  const timeBadges = Array.isArray(body?.timeBadges)
    ? [...new Set(body.timeBadges.map((value) => String(value).slice(0, 40)))].filter((id) => TIME_BADGE_IDS.has(id)).slice(0, 10)
    : [];

  const existingRow = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?1').bind(session.sub).first();
  const existing = parseUserRow(existingRow);

  const seenSecretBadges = Array.isArray(body?.seenSecretBadges)
    ? [...new Set(body.seenSecretBadges.map((value) => String(value).slice(0, 40)))].filter((id) => SECRET_BADGE_IDS.has(id)).slice(0, 40)
    : (existing?.seenSecretBadges ?? null);

  await env.DB.prepare(
    `INSERT INTO users (discord_id, username, display_name, realms, favorites, notes, recent, read, completed_scenarios, time_badges, seen_secret_badges,
       daily_bonus_streak, daily_bonus_best_streak, daily_bonus_count, daily_bonus_correct_count, daily_bonus_correct_streak, daily_bonus_best_correct_streak,
       daily_bonus_monthly_best_streak, daily_bonus_monthly_best_month_key, daily_bonus_last_correct, daily_bonus_last_date, is_test_champion, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23)
     ON CONFLICT(discord_id) DO UPDATE SET
       username = excluded.username, display_name = excluded.display_name, realms = excluded.realms,
       favorites = excluded.favorites, notes = excluded.notes, recent = excluded.recent, read = excluded.read,
       completed_scenarios = excluded.completed_scenarios, time_badges = excluded.time_badges, seen_secret_badges = excluded.seen_secret_badges,
       updated_at = excluded.updated_at`
  ).bind(
    session.sub, session.username, session.displayName, JSON.stringify(session.realms || []),
    JSON.stringify(favorites), JSON.stringify(notes), JSON.stringify(recent), JSON.stringify(read),
    JSON.stringify(completedScenarios), JSON.stringify(timeBadges), seenSecretBadges === null ? null : JSON.stringify(seenSecretBadges),
    existing?.dailyBonusStreak || 0, existing?.dailyBonusBestStreak || 0, existing?.dailyBonusCount || 0, existing?.dailyBonusCorrectCount || 0,
    existing?.dailyBonusCorrectStreak || 0, existing?.dailyBonusBestCorrectStreak || 0, existing?.dailyBonusMonthlyBestStreak || 0,
    existing?.dailyBonusMonthlyBestMonthKey || null, existing?.dailyBonusLastCorrect === null || existing?.dailyBonusLastCorrect === undefined ? null : (existing.dailyBonusLastCorrect ? 1 : 0),
    existing?.dailyBonusLastDate || null, existing?.isTestChampion ? 1 : 0, new Date().toISOString()
  ).run();

  const previouslyRead = new Set(existing?.read || []);
  const newlyRead = read.filter((topicId) => !previouslyRead.has(topicId));
  if (newlyRead.length) {
    const nowIso = new Date().toISOString();
    await env.DB.batch(newlyRead.map((topicId) =>
      env.DB.prepare('INSERT INTO read_events (discord_id, topic_id, read_at) VALUES (?1, ?2, ?3)').bind(session.sub, topicId, nowIso)
    ));
  }

  return json({ ok: true });
}

async function getTopicQuestions(request, env, session, activeTestId) {
  if (activeTestId) return json({ ok: false, error: 'Nejdřív dokonči přiřazený test.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště otázek zatím není na serveru nastavené.' }, 503);

  const url = new URL(request.url);
  const topicId = String(url.searchParams.get('topicId') || '').trim();
  if (!topicId) return json({ ok: false, error: 'Chybí téma.' }, 400);

  let data;
  try {
    const dataUrl = new URL('/data.js', request.url);
    const assetResponse = await env.ASSETS.fetch(new Request(dataUrl));
    const raw = await assetResponse.text();
    data = JSON.parse(raw.replace(/^window\.EMS_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
  } catch {
    return json({ ok: false, error: 'Nepodařilo se načíst materiály.' }, 500);
  }

  const realms = Array.isArray(session.realms) ? session.realms : [];
  const hasAllAccess = realms.includes('all');
  let topic = null;
  for (const category of data.categories) {
    if (!hasAllAccess && !realms.includes(category.realm)) continue;
    const match = category.topics.find((item) => item.id === topicId);
    if (match) { topic = match; break; }
  }
  if (!topic) return json({ ok: false, error: 'Téma nenalezeno nebo k němu nemáš přístup.' }, 404);

  const { results } = await env.DB.prepare('SELECT id, text, answer FROM question_bank_items WHERE topic_id = ?1 ORDER BY position ASC').bind(topicId).all();
  const questions = results.map((q) => ({ id: q.id, text: q.text, answer: q.answer || '' }));
  return json({ ok: true, topicTitle: topic.title, questions });
}

const PRACTICE_CATEGORY_KEYS = [
  'basics', 'equipment', 'medicbag', 'procedures', 'trauma', 'traumaAdvanced',
  'acute', 'special', 'hospital', 'surgery', 'psychiatry', 'training',
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Turns a practice_choices row into a client-facing question: 4 options in a
// freshly randomized order, WITHOUT revealing which one is correct — grading
// happens server-side in answerPracticeQuestion, same posture as the daily
// quiz (getDailyQuestion never sends correctIndex before an answer either).
function practiceQuestionForClient(row) {
  const options = shuffleArray([row.correct_answer, row.similar_wrong, row.other_topic_wrong, row.joke_wrong]);
  return { id: row.id, topicId: row.topic_id, question: row.question, options };
}

async function practicePoolForCategory(env, categoryKey, session, request) {
  const realms = Array.isArray(session.realms) ? session.realms : [];
  const hasAllAccess = realms.includes('all');

  if (categoryKey === 'weak') {
    const { results: weak } = await env.DB.prepare(
      `SELECT q.topic_id AS topicId,
              SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
              SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
       FROM test_questions q JOIN tests t ON t.id = q.test_id
       WHERE t.discord_id = ?1 AND q.marked_correct IS NOT NULL AND q.topic_id IS NOT NULL
       GROUP BY q.topic_id
       HAVING marked >= 2
       ORDER BY (CAST(correct AS REAL) / marked) ASC
       LIMIT 5`
    ).bind(session.sub).all();
    const topicIds = weak.map((row) => row.topicId);
    if (!topicIds.length) {
      return { error: 'Zatím nemáš dost vyhodnocených testových otázek na to, aby šlo určit slabá témata.', status: 400 };
    }
    const placeholders = topicIds.map((_, i) => `?${i + 1}`).join(',');
    const { results: rows } = await env.DB.prepare(
      `SELECT * FROM practice_choices WHERE topic_id IN (${placeholders})`
    ).bind(...topicIds).all();
    if (!rows.length) return { error: 'Pro tahle témata zatím nejsou v bance žádné otázky.', status: 404 };
    return { rows, categoryTitle: 'Nejslabší témata' };
  }

  if (!PRACTICE_CATEGORY_KEYS.includes(categoryKey)) return { error: 'Neplatná kategorie.', status: 400 };

  let data;
  try {
    const dataUrl = new URL('/data.js', request.url);
    const assetResponse = await env.ASSETS.fetch(new Request(dataUrl));
    const raw = await assetResponse.text();
    data = JSON.parse(raw.replace(/^window\.EMS_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
  } catch {
    return { error: 'Nepodařilo se načíst materiály.', status: 500 };
  }
  const category = data.categories.find((c) => c.key === categoryKey);
  if (!category) return { error: 'Kategorie nenalezena.', status: 404 };
  if (!hasAllAccess && !realms.includes(category.realm)) return { error: 'K téhle kategorii nemáš přístup.', status: 403 };

  const { results: rows } = await env.DB.prepare(
    'SELECT * FROM practice_choices WHERE topic_id LIKE ?1'
  ).bind(`${categoryKey}/%`).all();
  if (!rows.length) return { error: 'Pro tuhle kategorii zatím nejsou žádné otázky.', status: 404 };

  return { rows, categoryTitle: category.title };
}

// Self-serve practice drills — auto-graded, ephemeral A-D multiple choice
// over the existing question bank. Unlike /api/test this never writes to the
// tests/test_questions tables: nothing here is a formal assessment. Options
// are re-shuffled server-side on every request so the correct answer never
// sits in a predictable position.
async function getPracticeQuestions(request, env, session, activeTestId) {
  if (activeTestId) return json({ ok: false, error: 'Nejdřív dokonči přiřazený test.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště otázek zatím není na serveru nastavené.' }, 503);

  const url = new URL(request.url);
  const categoryKey = String(url.searchParams.get('category') || '').trim();
  const count = Math.min(Math.max(Number(url.searchParams.get('count')) || 10, 5), 20);

  const pool = await practicePoolForCategory(env, categoryKey, session, request);
  if (pool.error) return json({ ok: false, error: pool.error }, pool.status);

  const selected = shuffleArray(pool.rows).slice(0, count);
  return json({ ok: true, categoryTitle: pool.categoryTitle, questions: selected.map(practiceQuestionForClient) });
}

// Grades one practice answer server-side by comparing the submitted option
// text against the stored correct_answer — never persisted anywhere.
async function answerPracticeQuestion(request, env, session, activeTestId) {
  if (activeTestId) return json({ ok: false, error: 'Nejdřív dokonči přiřazený test.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště otázek zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const selected = String(body?.selected || '');
  if (!id) return json({ ok: false, error: 'Chybí otázka.' }, 400);

  const row = await env.DB.prepare('SELECT topic_id, correct_answer FROM practice_choices WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Otázka nenalezena.' }, 404);
  const realms = Array.isArray(session.realms) ? session.realms : [];
  const questionRealm = CATEGORY_REALM[String(row.topic_id || '').split('/')[0]];
  if (!realms.includes('all') && !realms.includes(questionRealm)) return json({ ok: false, error: 'K téhle otázce nemáš přístup.' }, 403);

  const correct = selected.trim() === String(row.correct_answer).trim();
  return json({ ok: true, correct, correctAnswer: row.correct_answer });
}

const SCENARIO_REALMS = ['field', 'hospital', 'psychiatry', 'training'];

function scenarioFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    realm: row.realm,
    intro: row.intro || '',
    startNode: row.start_node,
    nodes: JSON.parse(row.nodes || '{}'),
    updatedAt: row.updated_at,
  };
}

async function listScenariosPublic(env, session, activeTestId) {
  if (activeTestId) return json({ ok: false, error: 'Nejdřív dokonči přiřazený test.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště situací zatím není na serveru nastavené.' }, 503);

  const realms = Array.isArray(session.realms) ? session.realms : [];
  const hasAllAccess = realms.includes('all');
  const { results } = await env.DB.prepare('SELECT id, title, realm, intro FROM scenarios ORDER BY title COLLATE NOCASE ASC').all();
  const scenarios = results
    .filter((row) => hasAllAccess || realms.includes(row.realm))
    .map((row) => ({ id: row.id, title: row.title, realm: row.realm, intro: row.intro }));

  return json({ ok: true, scenarios });
}

async function getScenarioPublic(env, session, id, activeTestId) {
  if (activeTestId) return json({ ok: false, error: 'Nejdřív dokonči přiřazený test.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště situací zatím není na serveru nastavené.' }, 503);

  const row = await env.DB.prepare('SELECT * FROM scenarios WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Situace nenalezena.' }, 404);

  const realms = Array.isArray(session.realms) ? session.realms : [];
  const hasAllAccess = realms.includes('all');
  if (!hasAllAccess && !realms.includes(row.realm)) return json({ ok: false, error: 'K této situaci nemáš přístup.' }, 403);

  return json({ ok: true, scenario: scenarioFromRow(row) });
}

async function listScenariosAdmin(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště situací zatím není na serveru nastavené.' }, 503);

  const { results } = await env.DB.prepare('SELECT * FROM scenarios ORDER BY title COLLATE NOCASE ASC').all();
  const scenarios = results.map(scenarioFromRow);

  return json({ ok: true, scenarios });
}

async function saveScenario(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště situací zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }

  const title = String(body?.title || '').slice(0, 200).trim();
  const realm = SCENARIO_REALMS.includes(body?.realm) ? body.realm : null;
  const intro = String(body?.intro || '').slice(0, 500).trim();
  const nodesInput = Array.isArray(body?.nodes) ? body.nodes : [];

  if (!title) return json({ ok: false, error: 'Chybí název situace.' }, 400);
  if (!realm) return json({ ok: false, error: 'Vyber platnou oblast.' }, 400);
  if (nodesInput.length < 2) return json({ ok: false, error: 'Situace potřebuje alespoň 2 uzly (začátek a konec).' }, 400);
  if (nodesInput.length > 12) return json({ ok: false, error: 'Nejvýše 12 uzlů na situaci.' }, 400);

  const nodeIds = new Set();
  for (const raw of nodesInput) {
    const id = String(raw?.id || '').trim();
    if (!id || nodeIds.has(id)) return json({ ok: false, error: 'Neplatné nebo duplicitní ID uzlu.' }, 400);
    nodeIds.add(id);
  }

  const nodes = {};
  for (const raw of nodesInput) {
    const id = String(raw.id).trim();
    const prompt = String(raw?.prompt || '').slice(0, 800).trim();
    if (!prompt) return json({ ok: false, error: 'Každý uzel potřebuje text.' }, 400);
    const terminal = Boolean(raw?.terminal);
    if (terminal) {
      const outcome = ['good', 'neutral', 'bad'].includes(raw?.outcome) ? raw.outcome : 'neutral';
      const debrief = String(raw?.debrief || '').slice(0, 800).trim();
      if (!debrief) return json({ ok: false, error: `Konec "${prompt.slice(0, 30)}" potřebuje shrnutí.` }, 400);
      nodes[id] = { prompt, terminal: true, outcome, debrief };
    } else {
      const choicesInput = Array.isArray(raw?.choices) ? raw.choices : [];
      const choices = choicesInput
        .map((choice) => ({
          label: String(choice?.label || '').slice(0, 200).trim(),
          next: String(choice?.next || '').trim(),
          feedback: String(choice?.feedback || '').slice(0, 300).trim(),
        }))
        .filter((choice) => choice.label && choice.next)
        .slice(0, 4);
      if (choices.length < 2) return json({ ok: false, error: `Uzel "${prompt.slice(0, 30)}" potřebuje alespoň 2 možnosti.` }, 400);
      for (const choice of choices) {
        if (!nodeIds.has(choice.next)) return json({ ok: false, error: `Možnost "${choice.label}" vede na neexistující uzel.` }, 400);
      }
      nodes[id] = { prompt, terminal: false, choices };
    }
  }

  const hasTerminal = Object.values(nodes).some((node) => node.terminal);
  if (!hasTerminal) return json({ ok: false, error: 'Situace potřebuje alespoň jeden konec.' }, 400);

  const startNode = String(nodesInput[0].id).trim();
  const id = body?.id ? String(body.id).trim().slice(0, 100) : `s-${crypto.randomUUID().slice(0, 8)}`;

  const record = { id, title, realm, intro, startNode, nodes, updatedAt: new Date().toISOString() };
  await env.DB.prepare(
    `INSERT INTO scenarios (id, title, realm, intro, start_node, nodes, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
     ON CONFLICT(id) DO UPDATE SET title = excluded.title, realm = excluded.realm, intro = excluded.intro,
       start_node = excluded.start_node, nodes = excluded.nodes, updated_at = excluded.updated_at`
  ).bind(record.id, record.title, record.realm, record.intro, record.startNode, JSON.stringify(record.nodes), record.updatedAt).run();
  await logActivity(env, session, 'scenario.save', record.title, { id: record.id, realm: record.realm });
  return json({ ok: true, scenario: record });
}

async function deleteScenario(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště situací zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí ID situace.' }, 400);

  const row = await env.DB.prepare('SELECT title FROM scenarios WHERE id = ?1').bind(id).first();
  await env.DB.prepare('DELETE FROM scenarios WHERE id = ?1').bind(id).run();
  await logActivity(env, session, 'scenario.delete', row?.title || id, null);
  return json({ ok: true });
}

function isAdmin(session) {
  return (Array.isArray(session.realms) && session.realms.includes('all')) || isSuperAdmin(session);
}

function isSuperAdmin(session) {
  return Boolean(session.superAdmin);
}

async function getAdminOverview(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);

  const userCount = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
  const totalUsers = userCount?.n || 0;
  const reportCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE status = 'new' OR status = 'in_progress'").first();
  const unresolvedReports = reportCount?.n || 0;
  const counts = await env.DB.prepare(
    `SELECT
       SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS inProgress,
       SUM(CASE WHEN status = 'submitted' AND grade IS NULL THEN 1 ELSE 0 END) AS pendingGrade
     FROM tests`
  ).first();
  const inProgressTests = counts?.inProgress || 0;
  const pendingGradeTests = counts?.pendingGrade || 0;
  const scenarioCount = await env.DB.prepare('SELECT COUNT(*) AS n FROM scenarios').first();
  const totalScenarios = scenarioCount?.n || 0;

  return json({ ok: true, totalUsers, unresolvedReports, inProgressTests, pendingGradeTests, totalScenarios });
}

// Přehled správy jako dashboard: what leadership checks first — who is on duty, hours,
// money this week, what waits for a decision — plus 8-week trends.
async function getAdminDashboard(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const today = pragueDate();
  const startDay = await financeWeekStartDay(env);
  const thisWeek = weekStartOn(today, startDay);
  const weeks = Array.from({ length: 8 }, (_, i) => addDaysYmd(thisWeek, (i - 7) * 7));
  const from = weeks[0];
  const weekOf = (ymd) => weekStartOn(ymd, startDay);
  const isoFrom = `${addDaysYmd(from, -1)}T00:00:00.000Z`;
  const all = (sql, ...args) => env.DB.prepare(sql).bind(...args).all().then((r) => r?.results || []).catch(() => []);
  const one = (sql, ...args) => env.DB.prepare(sql).bind(...args).first().catch(() => null);
  const [dutyStats, money, calls, treatments, applications, positions, staff, absent, owed, approvals, medical, runs, agencyEarned] = await Promise.all([
    duty().dashboard(env).catch(() => null),
    all("SELECT spent_on, COALESCE(direction, 'out') AS direction, amount, category FROM expenses WHERE spent_on >= ?1", from),
    Promise.resolve([]), // (call_records: the old XABCDE table, no longer on the dashboard)
    all("SELECT treated_on FROM agency_treatments WHERE treated_on >= ?1 AND status != 'cancelled'", from),
    all('SELECT created_at, status FROM public_applications WHERE created_at >= ?1', isoFrom),
    all('SELECT name, tag, sort_order FROM roster_positions ORDER BY sort_order ASC, name ASC'),
    all('SELECT tag, COUNT(*) AS n FROM roster_members WHERE active = 1 GROUP BY tag'),
    one('SELECT COUNT(*) AS n FROM leave_notices WHERE cancelled_at IS NULL AND starts_on <= ?1 AND ends_on >= ?1', today),
    // what the government owes: the issued (sent / returned) settlements not paid yet — their issued totals,
    // so agency treatments count with their material only; and what waits for the next settlement
    one(`SELECT (SELECT COALESCE(SUM(v.total), 0) FROM gov_settlements s JOIN gov_settlement_versions v ON v.settlement_id = s.id AND v.version = s.version WHERE s.status IN ('sent', 'returned')) AS n,
      (SELECT COALESCE(SUM(amount), 0) FROM staff_expenses WHERE status = 'approved' AND settlement_id IS NULL AND billable = 1) + (SELECT COALESCE(SUM(material), 0) FROM agency_treatments WHERE status = 'recorded' AND settlement_id IS NULL) AS waiting`),
    getApprovals(env, session).then((r) => r.json()).catch(() => null),
    all("SELECT kind, created_at FROM medical_records WHERE created_at >= ?1 AND cancelled_at IS NULL UNION ALL SELECT 'call' AS kind, created_at FROM call_reports WHERE created_at >= ?1 AND cancelled_at IS NULL", isoFrom),
    all('SELECT created_at, occurred_at, reason, answers_json FROM call_reports WHERE created_at >= ?1 AND cancelled_at IS NULL', isoFrom),
    // what treating agency members earned: the material the government reimburses, per agency and day
    all('SELECT agency_key AS key, agency_label AS label, treated_on, material FROM agency_treatments WHERE treated_on >= ?1', from),
  ]);

  const bucket = () => new Map(weeks.map((w) => [w, 0]));
  const income = bucket(); const spent = bucket(); const callCount = bucket(); const treatCount = bucket(); const appCount = bucket(); const recordCount = bucket();
  const recordKinds = {};
  const add = (map, ymd, value = 1) => { const w = weekOf(ymd); if (map.has(w)) map.set(w, map.get(w) + value); };
  for (const row of money) add(row.direction === 'in' ? income : spent, row.spent_on, Number(row.amount) || 0);
  const byCategory = (direction) => {
    const sums = new Map();
    for (const row of money) if (row.direction === direction) sums.set(row.category, (sums.get(row.category) || 0) + (Number(row.amount) || 0));
    return [...sums].map(([key, total]) => ({ key, label: FINANCE_LABELS[key] || key || 'Jiné', total })).sort((a, b) => b.total - a.total);
  };
  for (const row of calls) add(callCount, pragueDate(new Date(row.started_at || row.created_at)));
  for (const row of treatments) add(treatCount, row.treated_on);
  for (const row of applications) add(appCount, pragueDate(new Date(row.created_at)));
  for (const row of medical) {
    const day = pragueDate(new Date(row.created_at));
    add(recordCount, day);
    if (weekOf(day) === thisWeek) recordKinds[row.kind] = (recordKinds[row.kind] || 0) + 1;
  }
  const series = (map) => weeks.map((w) => map.get(w));

  // Zápisy výjezdů: per week, the typical response time (median call → on scene), and
  // over the last 28 days why the crews went and how serious it was (triage)
  const B = globalThis.EMS_CALL_BUILDER;
  const runCount = bucket(); const medicalCount = bucket(); const responseBy = new Map(weeks.map((w) => [w, []]));
  const reasons = new Map(); const triage = new Map();
  const monthAgo = new Date(Date.now() - 28 * 86400e3).toISOString();
  for (const row of medical) if (row.kind !== 'call') add(medicalCount, pragueDate(new Date(row.created_at)));
  for (const row of runs) {
    const week = weekOf(pragueDate(new Date(row.created_at)));
    if (runCount.has(week)) runCount.set(week, runCount.get(week) + 1);
    let answers = {};
    try { answers = JSON.parse(row.answers_json || '{}') || {}; } catch { answers = {}; }
    const call = /T(\d{2}):(\d{2})/.exec(row.occurred_at || '');
    const at = /^(\d{2}):(\d{2})$/.exec(answers.times?.arrived || '');
    if (call && at && responseBy.has(week)) {
      const diff = (Number(at[1]) * 60 + Number(at[2]) - Number(call[1]) * 60 - Number(call[2]) + 1440) % 1440;
      if (diff <= 120) responseBy.get(week).push(diff);
    }
    if (row.created_at >= monthAgo) {
      const reason = B?.REASONS.find((r) => r.key === row.reason)?.label || 'Jiné';
      reasons.set(reason, (reasons.get(reason) || 0) + 1);
      if (B) { const t = B.triage(answers); triage.set(t, (triage.get(t) || 0) + 1); }
    }
  }
  const median = (list) => { if (list.length < 3) return null; const sorted = [...list].sort((x, y) => x - y); return sorted[Math.floor(sorted.length / 2)]; };
  const TRIAGE_ORDER = [['red', 'Kritický'], ['yellow', 'Závažný'], ['green', 'Lehký'], ['black', 'Bez známek života']];

  // members carry only a tag (several positions can share one), so count per tag in position order
  const countByTag = new Map(staff.map((row) => [row.tag || '', row.n]));
  const ranks = [];
  for (const p of positions) if (countByTag.has(p.tag) && !ranks.some((r) => r.tag === p.tag)) ranks.push({ name: p.tag, tag: p.tag, count: countByTag.get(p.tag) });
  const known = new Set(positions.map((p) => p.tag));
  const other = staff.filter((row) => !known.has(row.tag || '')).reduce((sum, row) => sum + row.n, 0);
  if (other) ranks.push({ name: 'Bez hodnosti', tag: '', count: other });

  return json({
    ok: true, today, weeks,
    duty: dutyStats,
    staff: { active: staff.reduce((sum, row) => sum + row.n, 0), absentToday: absent?.n || 0, ranks },
    finance: {
      income: series(income), expenses: series(spent), govOwed: owed?.n || 0, govWaiting: owed?.waiting || 0, incomeByCategory: byCategory('in'), expensesByCategory: byCategory('out'),
      // what the counter sold per week (Prodej léků a bandáží — the day's takings are one Finance row)
      sales: (() => {
        const sold = bucket();
        for (const row of money) if (row.direction === 'in' && row.category === 'sales') add(sold, row.spent_on, Number(row.amount) || 0);
        return series(sold);
      })(),
      // what treatments earned per week: ordinary citizens (their prices, in Finance) and each agency's
      // material the government reimburses (on the day of the treatment, paid or not yet)
      treatments: (() => {
        const citizens = bucket();
        for (const row of money) if (row.direction === 'in' && row.category === 'treatment') add(citizens, row.spent_on, Number(row.amount) || 0);
        const agencies = new Map();
        for (const row of agencyEarned) {
          if (!agencies.has(row.key)) agencies.set(row.key, { name: row.label, map: bucket() });
          add(agencies.get(row.key).map, row.treated_on, Number(row.material) || 0);
        }
        return [{ name: 'Běžní občané', values: series(citizens) }, ...[...agencies.values()].map((a) => ({ name: a.name, values: series(a.map) }))]
          .filter((s) => s.values.some((v) => v > 0));
      })(),
    },
    activity: {
      treatments: series(treatCount), applications: series(appCount), records: series(recordCount), recordKinds,
      runs: series(runCount), medical: series(medicalCount), response: weeks.map((w) => median(responseBy.get(w))),
      reasons: [...reasons].map(([label, value]) => ({ label, value })).sort((x, y) => y.value - x.value),
      triage: TRIAGE_ORDER.filter(([key]) => triage.get(key)).map(([key, label]) => ({ key, label, value: triage.get(key) })),
    },
    setup: await setupMissing(env),
    approvals: { total: approvals?.total || 0, alerts: approvals?.alerts || [], byKind: (approvals?.items || []).reduce((acc, item) => { acc[item.kind] = (acc[item.kind] || 0) + 1; return acc; }, {}) },
  });
}

// What is still empty after a fresh start (Přehled správy shows only what is missing).
async function setupMissing(env) {
  const row = await env.DB.prepare(`SELECT
      (SELECT COUNT(*) FROM roster_members WHERE active = 1) AS members,
      (SELECT COUNT(*) FROM roster_departments WHERE id NOT IN (SELECT department_id FROM roster_member_departments WHERE is_chief = 1)) AS chiefless,
      (SELECT COUNT(*) FROM price_items) AS prices,
      (SELECT value FROM bot_config WHERE key = 'sales_settings') AS sales,
      (SELECT value FROM bot_config WHERE key = 'gov_settlement_settings') AS gov,
      (SELECT COUNT(*) FROM public_leaders) AS leaders,
      (SELECT COUNT(*) FROM public_positions WHERE open = 1) AS positions`).first().catch(() => null);
  if (!row) return [];
  const read = (text) => { try { return JSON.parse(text || '{}') || {}; } catch { return {}; } };
  const unpriced = !read(row.sales).products?.some((p) => Number(p.price) > 0);
  return [
    row.members < 2 && ['Zaměstnanci v sestavě', 'staff'],
    row.chiefless > 0 && [`Chiefové oddělení (chybí ${row.chiefless})`, 'staff'],
    !row.prices && ['Ceník úkonů', 'settings/pricing'],
    unpriced && ['Ceny léků a bandáží', 'admin/sales/settings'],
    !read(row.gov).responsible?.length && ['Odpovědné osoby za vládu', 'admin/govsettlements/settings'],
    !row.leaders && ['Vedení na veřejném webu', 'admin/web/people'],
    !row.positions && ['Volná místa na veřejném webu', 'admin/web/positions'],
  ].filter(Boolean).map(([label, link]) => ({ label, link }));
}

// Správa → Personál: how the team changes over time — who joins and leaves, promotions,
// discipline, absences, activity checks and who barely serves this period.
async function getStaffDashboard(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const today = pragueDate();
  const startDay = await financeWeekStartDay(env);
  const thisWeek = weekStartOn(today, startDay);
  const weeks = Array.from({ length: 12 }, (_, i) => addDaysYmd(thisWeek, (i - 11) * 7));
  const isoFrom = `${addDaysYmd(weeks[0], -1)}T00:00:00.000Z`;
  const monthAgo = addDaysYmd(today, -29);
  const all = (sql, ...args) => env.DB.prepare(sql).bind(...args).all().then((r) => r?.results || []).catch(() => []);
  const [members, promotions, discipline, leaves, checks, acks, period] = await Promise.all([
    all('SELECT discord_id, tag, number, full_name, active, assigned_at, updated_at FROM roster_members'),
    all("SELECT executed_at FROM promotion_requests WHERE executed_at IS NOT NULL AND executed_at >= ?1", isoFrom),
    all('SELECT kind, created_at FROM discipline_records WHERE revoked_at IS NULL AND created_at >= ?1', isoFrom),
    all('SELECT discord_id, starts_on, ends_on FROM leave_notices WHERE cancelled_at IS NULL AND ends_on >= ?1', addDaysYmd(today, -40)),
    all('SELECT id, created_at, deadline FROM activity_checks WHERE department_id IS NULL ORDER BY created_at DESC LIMIT 6'),
    all('SELECT a.check_id, a.discord_id FROM activity_check_acks a JOIN activity_checks c ON c.id = a.check_id WHERE c.department_id IS NULL'),
    duty().periodMinutes(env).catch(() => null),
  ]);
  const day = (iso) => pragueDate(new Date(iso));
  const bucket = () => new Map(weeks.map((w) => [w, 0]));
  const add = (map, ymd) => { const w = weekStartOn(ymd, startDay); if (map.has(w)) map.set(w, map.get(w) + 1); };
  const series = (map) => weeks.map((w) => map.get(w));
  const joins = bucket(); const departures = bucket(); const promoted = bucket(); const warned = bucket(); const praised = bucket();
  for (const m of members) {
    add(joins, day(m.assigned_at));
    if (!m.active) add(departures, day(m.updated_at)); // when the member was taken off the roster
  }
  for (const p of promotions) add(promoted, day(p.executed_at));
  for (const r of discipline) { if (r.kind === 'commendation') add(praised, day(r.created_at)); else if (r.kind !== 'note') add(warned, day(r.created_at)); }
  const active = members.filter((m) => m.active);
  const onLeave = (id, ymd) => leaves.some((l) => String(l.discord_id) === String(id) && l.starts_on <= ymd && l.ends_on >= ymd);
  const leaveDays = Array.from({ length: 28 }, (_, i) => addDaysYmd(today, i - 27)).map((ymd) => ({ day: ymd, people: new Set(leaves.filter((l) => l.starts_on <= ymd && l.ends_on >= ymd).map((l) => String(l.discord_id))).size }));
  // activity checks: who answered; who repeatedly didn't (not counting anyone on leave that day)
  const ackedBy = new Map();
  for (const a of acks) { if (!ackedBy.has(a.check_id)) ackedBy.set(a.check_id, new Set()); ackedBy.get(a.check_id).add(String(a.discord_id)); }
  const finished = checks.filter((c) => c.deadline <= new Date().toISOString());
  const missed = new Map();
  for (const c of finished.slice(0, 5)) {
    const when = day(c.created_at);
    for (const m of active) {
      if (day(m.assigned_at) > when || onLeave(m.discord_id, when)) continue;
      if (!ackedBy.get(c.id)?.has(String(m.discord_id))) missed.set(String(m.discord_id), (missed.get(String(m.discord_id)) || 0) + 1);
    }
  }
  const label = (m) => `${m.tag ? `${m.tag}-${m.number} ` : ''}${m.full_name}`;
  const months = (m) => (Date.now() - Date.parse(m.assigned_at)) / (30.44 * 864e5);
  const TENURE = [['do 1 měsíce', 0, 1], ['1–3 měsíce', 1, 3], ['3–6 měsíců', 3, 6], ['6–12 měsíců', 6, 12], ['přes rok', 12, Infinity]];
  return json({
    ok: true, today, weeks,
    now: {
      active: active.length, absentToday: active.filter((m) => onLeave(m.discord_id, today)).length,
      joins30: members.filter((m) => day(m.assigned_at) >= monthAgo).length, departures30: members.filter((m) => !m.active && day(m.updated_at) >= monthAgo).length,
      promotions30: promotions.filter((p) => day(p.executed_at) >= monthAgo).length,
      warnings30: discipline.filter((r) => r.kind !== 'note' && r.kind !== 'commendation' && day(r.created_at) >= monthAgo).length,
      commendations30: discipline.filter((r) => r.kind === 'commendation' && day(r.created_at) >= monthAgo).length,
    },
    flow: { joins: series(joins), departures: series(departures) },
    conduct: { promotions: series(promoted), warnings: series(warned), commendations: series(praised) },
    leaveDays,
    checks: checks.map((c) => ({ id: c.id, createdAt: c.created_at, open: c.deadline > new Date().toISOString(), acked: ackedBy.get(c.id)?.size || 0, of: active.filter((m) => day(m.assigned_at) <= day(c.created_at)).length })).reverse(),
    nonResponders: [...missed].filter(([, n]) => n >= 2).map(([id, n]) => ({ discordId: id, name: label(active.find((m) => String(m.discord_id) === id)), missed: n, of: Math.min(5, finished.length) })).sort((a, b) => b.missed - a.missed),
    lowHours: period ? { period: period.period, rows: active.filter((m) => !onLeave(m.discord_id, today)).map((m) => ({ discordId: String(m.discord_id), name: label(m), minutes: period.minutes.get(String(m.discord_id)) || 0 })).sort((a, b) => a.minutes - b.minutes).slice(0, 10) } : null,
    tenure: TENURE.map(([name, from, to]) => ({ label: name, value: active.filter((m) => months(m) >= from && months(m) < to).length })),
    ranks: await (async () => {
      const positions = await loadRosterPositions(env).catch(() => []);
      const countByTag = new Map();
      for (const m of active) countByTag.set(m.tag || '', (countByTag.get(m.tag || '') || 0) + 1);
      const ranks = [];
      for (const pos of positions) if (countByTag.has(pos.tag) && !ranks.some((r) => r.tag === pos.tag)) ranks.push({ label: pos.tag, tag: pos.tag, value: countByTag.get(pos.tag) });
      const known = new Set(positions.map((pos) => pos.tag));
      const other = active.filter((m) => !known.has(m.tag || '')).length;
      if (other) ranks.push({ label: 'Bez hodnosti', tag: '', value: other });
      return ranks;
    })(),
  });
}

// Monitor: a full-screen operations board for a second screen or a stream — who's on
// duty, today's numbers, the latest records (never patient names) and the next events.
async function getMonitor(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Monitor je pro vedení.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const today = pragueDate();
  const dayStart = `${addDaysYmd(today, -1)}T00:00:00.000Z`;
  const weekAgo = new Date(Date.now() - 7 * 86400e3).toISOString();
  const all = (sql, ...args) => env.DB.prepare(sql).bind(...args).all().then((r) => r?.results || []).catch(() => []);
  const [onDuty, calls, records, events, shiftsToday, dutyDepartments, spendToday, spendWeek, staffToday, staffWeek, kinds, bonusToday, bonusWeek, accruedDays, citizenEarned, agencyEarned, salesEarned] = await Promise.all([
    all('SELECT s.discord_id, s.started_at, m.tag, m.number, m.full_name FROM duty_shifts s LEFT JOIN roster_members m ON m.discord_id = s.discord_id WHERE s.ended_at IS NULL ORDER BY s.started_at ASC'),
    all('SELECT id, number, reason, outcome, occurred_at, answers_json, author_callsign, team_json, created_at FROM call_reports WHERE cancelled_at IS NULL AND created_at >= ?1 ORDER BY created_at DESC', weekAgo),
    all("SELECT id, number, kind, fields_json, issued_by_name, created_at FROM medical_records WHERE cancelled_at IS NULL AND created_at >= ?1 ORDER BY created_at DESC", dayStart),
    all("SELECT id, title, location, starts_at FROM calendar_events WHERE department_id IS NULL AND starts_at >= ?1 AND starts_at <= ?2 ORDER BY starts_at ASC LIMIT 4", new Date(Date.now() - 3600e3).toISOString(), new Date(Date.now() + 36 * 3600e3).toISOString()),
    all('SELECT started_at, ended_at, review FROM duty_shifts WHERE started_at >= ?1 OR ended_at IS NULL', dayStart),
    all(`SELECT COALESCE(p.name_cs, d.name) AS name, COUNT(DISTINCT s.discord_id) AS n FROM duty_shifts s JOIN roster_member_departments md ON md.discord_id = s.discord_id
         JOIN roster_departments d ON d.id = md.department_id LEFT JOIN public_departments p ON p.department_id = d.id WHERE s.ended_at IS NULL GROUP BY d.id ORDER BY n DESC`),
    // Výdaje dnes = every cost that arose today, each counted once, on the day it arose:
    //   Finance out-rows, except the payouts of something counted already — employee reimbursements
    //   (the cost counts the day they spent) and bonuses from the Prémie list (they count the day awarded),
    //   + bonuses awarded today (paid or not),
    //   + employee costs (Náklady zaměstnanců) not yet in Finance — one paid from the till already has its Finance row
    all("SELECT category, SUM(amount) AS total, COUNT(*) AS n FROM expenses WHERE COALESCE(direction, 'out') = 'out' AND category != 'reimbursement' AND id NOT IN (SELECT expense_id FROM bonuses WHERE expense_id IS NOT NULL) AND spent_on = ?1 GROUP BY category ORDER BY total DESC", today),
    all("SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE COALESCE(direction, 'out') = 'out' AND category != 'reimbursement' AND id NOT IN (SELECT expense_id FROM bonuses WHERE expense_id IS NOT NULL) AND spent_on >= ?1 AND spent_on < ?2", addDaysYmd(today, -7), today),
    all("SELECT kind, SUM(amount) AS total, COUNT(*) AS n FROM staff_expenses WHERE spent_on = ?1 AND status != 'rejected' AND billable = 1 AND kind != 'bonus' AND NOT (discord_id IS NULL AND expense_id IS NOT NULL) GROUP BY kind", today),
    all("SELECT COALESCE(SUM(amount), 0) AS total FROM staff_expenses WHERE spent_on >= ?1 AND spent_on < ?2 AND status != 'rejected' AND billable = 1 AND kind != 'bonus' AND NOT (discord_id IS NULL AND expense_id IS NOT NULL)", addDaysYmd(today, -7), today),
    staffExpenses().loadKinds(env).catch(() => []),
    // bonuses written by hand; the ones the period calculation creates ("Období …") already count day by day below
    all("SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS n FROM bonuses WHERE awarded_on = ?1 AND reason NOT LIKE 'Období %'", today),
    all("SELECT COALESCE(SUM(amount), 0) AS total FROM bonuses WHERE awarded_on >= ?1 AND awarded_on < ?2 AND reason NOT LIKE 'Období %'", addDaysYmd(today, -7), today),
    // today and the 7 days before (for the average) in one go
    duty().accruedRange(env, addDaysYmd(today, -7), today).catch(() => ({})),
    // Příjmy dnes (odhad): what the treatments written in records earned — citizens' prices
    // (Finance "Ošetření občanů") and the material the government reimburses for agency members;
    // today and the 7 days before (for the average)
    all("SELECT spent_on AS day, SUM(amount) AS total, COUNT(*) AS n FROM expenses WHERE direction = 'in' AND category = 'treatment' AND spent_on >= ?1 AND spent_on <= ?2 GROUP BY spent_on", addDaysYmd(today, -7), today),
    all('SELECT treated_on AS day, agency_label AS label, SUM(material) AS total, COUNT(*) AS n FROM agency_treatments WHERE treated_on >= ?1 AND treated_on <= ?2 GROUP BY treated_on, agency_key', addDaysYmd(today, -7), today),
    // + what the counter sold (Prodej léků a bandáží)
    all('SELECT sold_on AS day, SUM(total) AS total, COUNT(*) AS n FROM sales WHERE cancelled_at IS NULL AND sold_on >= ?1 AND sold_on <= ?2 GROUP BY sold_on', addDaysYmd(today, -7), today).catch(() => []),
  ]);
  const accrued = accruedDays[today] || { duty: 0, records: 0, calls: 0, total: 0 };
  const accruedWeek = Object.entries(accruedDays).filter(([ymd]) => ymd < today).map(([, a]) => a.total);
  const B = globalThis.EMS_CALL_BUILDER;
  const parse = (text, fallback) => { try { return JSON.parse(text || '') ?? fallback; } catch { return fallback; } };
  const isToday = (iso) => pragueDate(new Date(iso)) === today;
  // hours served today, the running shifts up to now
  const now = Date.now();
  const midnight = duty().pragueMidnight(today); // Prague midnight, also on the nights the clocks change
  let minutes = 0;
  for (const s of shiftsToday) {
    if (s.review === 'rejected') continue;
    const from = Math.max(Date.parse(s.started_at), midnight);
    const to = s.ended_at ? Date.parse(s.ended_at) : now;
    if (to > from) minutes += (to - from) / 6e4;
  }
  const responses = calls.map((row) => {
    const a = parse(row.answers_json, {});
    const call = /T(\d{2}):(\d{2})/.exec(row.occurred_at || '');
    const at = /^(\d{2}):(\d{2})$/.exec(a.times?.arrived || '');
    if (!call || !at) return null;
    const diff = (Number(at[1]) * 60 + Number(at[2]) - Number(call[1]) * 60 - Number(call[2]) + 1440) % 1440;
    return diff <= 120 ? diff : null;
  }).filter((v) => v !== null).sort((x, y) => x - y);
  const KIND = { report: 'Lékařská zpráva', surgery: 'Operační protokol', discharge: 'Propouštěcí zpráva', sickleave: 'Pracovní neschopnost' };
  const recent = [
    ...calls.filter((row) => isToday(row.created_at)).map((row) => {
      const a = parse(row.answers_json, {});
      const team = parse(row.team_json, []);
      return { kind: 'call', at: row.created_at, title: B?.REASONS.find((r) => r.key === row.reason)?.label || 'Výjezd', detail: B?.OUTCOMES.find((o) => o[0] === row.outcome)?.[1] || '', triage: B ? B.triage(a) : '', crew: [row.author_callsign, ...team.map((m) => m.callsign)].filter(Boolean) };
    }),
    ...records.filter((row) => isToday(row.created_at)).map((row) => {
      const f = parse(row.fields_json, {});
      const dx = f.mainDx || f.preDx;
      return { kind: 'record', at: row.created_at, title: KIND[row.kind] || 'Lékařský záznam', detail: dx?.code ? `${dx.code} ${dx.name || ''}`.trim() : '', triage: '', crew: [row.issued_by_name].filter(Boolean) };
    }),
  ].sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 8);
  // the pie charts: last 7 days of calls — why, how serious, how they ended
  const tally = (pick) => { const m = new Map(); for (const row of calls) { const k = pick(row); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].map(([label, value]) => ({ label, value })).sort((x, y) => y.value - x.value); };
  const TRIAGE = { red: 'Kritický', yellow: 'Závažný', green: 'Lehký', black: 'Bez známek života' };
  const triageOf = (row) => (B ? B.triage(parse(row.answers_json, {})) : '');
  // today's records hour by hour (Prague time)
  const hourOf = (iso) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', hourCycle: 'h23' }).format(new Date(iso)));
  const hourly = Array.from({ length: 24 }, () => ({ calls: 0, records: 0 }));
  for (const row of calls) if (isToday(row.created_at)) hourly[hourOf(row.created_at)].calls += 1;
  for (const row of records) if (isToday(row.created_at)) hourly[hourOf(row.created_at)].records += 1;
  const withoutDepartment = onDuty.length - dutyDepartments.reduce((sum, row) => sum + row.n, 0);
  return json({
    ok: true, now: new Date().toISOString(),
    earn: (() => {
      const todayRows = [
        ...citizenEarned.filter((row) => row.day === today).map((row) => ({ label: 'Běžní občané', value: Number(row.total) || 0, n: row.n })),
        ...agencyEarned.filter((row) => row.day === today).map((row) => ({ label: row.label, value: Number(row.total) || 0, n: row.n })),
        ...(salesEarned || []).filter((row) => row.day === today).map((row) => ({ label: 'Prodej léků a bandáží', value: Number(row.total) || 0, n: row.n })),
      ].filter((row) => row.value > 0).sort((x, y) => y.value - x.value);
      const before = [...citizenEarned, ...agencyEarned, ...(salesEarned || [])].filter((row) => row.day < today).reduce((sum, row) => sum + (Number(row.total) || 0), 0);
      return {
        total: todayRows.reduce((sum, row) => sum + row.value, 0),
        citizens: todayRows.find((row) => row.label === 'Běžní občané')?.value || 0,
        agencies: todayRows.filter((row) => row.label !== 'Běžní občané' && row.label !== 'Prodej léků a bandáží').reduce((sum, row) => sum + row.value, 0),
        sales: todayRows.find((row) => row.label === 'Prodej léků a bandáží')?.value || 0,
        items: todayRows.reduce((sum, row) => sum + row.n, 0),
        byCategory: todayRows.map(({ label, value }) => ({ label, value })),
        weekAverage: Math.round(before / 7),
      };
    })(),
    spend: (() => {
      const kindLabel = (key) => kinds.find((k) => k.key === key)?.label || 'Náklad zaměstnance';
      const rows = [
        ...spendToday.map((row) => ({ label: FINANCE_LABELS[row.category] || row.category || 'Jiné', value: Number(row.total) || 0, n: row.n })),
        ...staffToday.map((row) => ({ label: kindLabel(row.kind), value: Number(row.total) || 0, n: row.n })),
        ...(Number(bonusToday[0]?.total) ? [{ label: FINANCE_LABELS.bonus, value: Number(bonusToday[0].total), n: Number(bonusToday[0].n) || 0 }] : []),
        ...(accrued.duty ? [{ label: 'Služba (odhad)', value: accrued.duty, n: 0 }] : []),
        ...(accrued.records ? [{ label: 'Lékařské zprávy (odhad)', value: accrued.records, n: 0 }] : []),
        ...(accrued.calls ? [{ label: 'Výjezdy (odhad)', value: accrued.calls, n: 0 }] : []),
        ...(accrued.dept ? [{ label: 'Záznamy oddělení (odhad)', value: accrued.dept, n: 0 }] : []),
      ];
      // one slice per label (an employee's "Jiný náklad" and Finance "Jiné" stay apart by name)
      const merged = new Map();
      for (const row of rows) { const e = merged.get(row.label) || { label: row.label, value: 0, n: 0 }; e.value += row.value; e.n += row.n; merged.set(row.label, e); }
      const byCategory = [...merged.values()].sort((x, y) => y.value - x.value);
      return {
        total: byCategory.reduce((sum, row) => sum + row.value, 0),
        items: byCategory.reduce((sum, row) => sum + row.n, 0),
        byCategory: byCategory.map(({ label, value }) => ({ label, value })),
        weekAverage: Math.round(((Number(spendWeek[0]?.total) || 0) + (Number(staffWeek[0]?.total) || 0) + (Number(bonusWeek[0]?.total) || 0) + accruedWeek.reduce((sum, v) => sum + v, 0)) / 7),
        bonuses: Number(bonusToday[0]?.total) || 0,
        accrued,
        staff: { total: staffToday.reduce((sum, row) => sum + (Number(row.total) || 0), 0), items: staffToday.reduce((sum, row) => sum + row.n, 0) },
      };
    })(),
    charts: {
      reasons: tally((row) => B?.REASONS.find((r) => r.key === row.reason)?.label || 'Jiné'),
      triage: ['red', 'yellow', 'green', 'black'].map((key) => ({ key, label: TRIAGE[key], value: calls.filter((row) => triageOf(row) === key).length })).filter((t) => t.value),
      outcomes: tally((row) => B?.OUTCOMES.find((o) => o[0] === row.outcome)?.[1] || ''),
      departments: [...dutyDepartments.map((row) => ({ label: row.name, value: row.n })), ...(withoutDepartment > 0 ? [{ label: 'Bez oddělení', value: withoutDepartment }] : [])],
      hourly,
    },
    onDuty: onDuty.map((row) => ({ callsign: row.tag ? `${row.tag}-${row.number}` : '', name: row.full_name || '', since: row.started_at })),
    today: { calls: calls.filter((row) => isToday(row.created_at)).length, records: records.filter((row) => isToday(row.created_at)).length, minutes: Math.round(minutes) },
    week: { calls: calls.length, response: responses.length >= 3 ? responses[Math.floor(responses.length / 2)] : null },
    recent,
    events: events.map((row) => ({ title: row.title, location: row.location || '', startsAt: row.starts_at })),
  });
}

async function fetchRawEmsData(env, request) {
  try {
    const dataUrl = new URL('/data.js', request.url);
    const assetResponse = await env.ASSETS.fetch(new Request(dataUrl));
    const raw = await assetResponse.text();
    const jsonText = raw.replace(/^window\.EMS_DATA\s*=\s*/, '').replace(/;\s*$/, '');
    return JSON.parse(jsonText);
  } catch (error) {
    console.error('fetchRawEmsData failed:', error?.message || error);
    return null;
  }
}

async function computeRawBadgeStats(env, request) {
  const data = await fetchRawEmsData(env, request);
  const categoriesByRealm = new Map();
  if (data && Array.isArray(data.categories)) {
    for (const category of data.categories) {
      const ids = (category.topics || []).filter((topic) => !topic.reference).map((topic) => topic.id);
      if (!ids.length) continue;
      if (!categoriesByRealm.has(category.realm)) categoriesByRealm.set(category.realm, []);
      categoriesByRealm.get(category.realm).push(ids);
    }
  }

  const stats = new Map();
  if (!env.DB) return stats;
  const { results } = await env.DB.prepare('SELECT discord_id, username, display_name, read, completed_scenarios FROM users').all();
  for (const row of results) {
    const readSet = new Set(JSON.parse(row.read || '[]'));
    let chapterBadges = 0;
    let realmBadges = 0;
    for (const categoryList of categoriesByRealm.values()) {
      let realmComplete = true;
      for (const ids of categoryList) {
        if (ids.every((id) => readSet.has(id))) chapterBadges += 1;
        else realmComplete = false;
      }
      if (realmComplete) realmBadges += 1;
    }
    const scenarioBadges = JSON.parse(row.completed_scenarios || '[]').length;
    stats.set(row.discord_id, {
      displayName: row.display_name || row.username || 'Neznámý uživatel',
      chapterBadges,
      realmBadges,
      scenarioBadges,
    });
  }
  return stats;
}

async function computeRawTestStats(env) {
  const stats = new Map();
  if (!env.DB) return stats;
  const { results } = await env.DB.prepare(
    `SELECT t.discord_id AS discordId,
            SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
            SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
     FROM test_questions q JOIN tests t ON t.id = q.test_id
     WHERE t.department_id IS NULL
     GROUP BY t.discord_id`
  ).all();
  for (const row of results) {
    stats.set(row.discordId, { marked: row.marked, correct: row.correct });
  }
  return stats;
}

async function buildDisplayNameMap(env) {
  const map = new Map();
  if (!env.DB) return map;
  const { results } = await env.DB.prepare('SELECT discord_id, username, display_name, is_test_champion FROM users').all();
  for (const row of results) {
    map.set(row.discord_id, {
      displayName: row.display_name || row.username || 'Neznámý uživatel',
      isTestChampion: Boolean(row.is_test_champion),
    });
  }
  return map;
}

// "Specialista" system: 4 competitive realm-level titles (live, top-1 each)
// plus 12 personal, non-exclusive category badges. Category ids already
// encode their realm as the topicId prefix (e.g. "trauma/xyz" -> "trauma"),
// which itself belongs to one of the 4 realms — mirrors data.js exactly.
const CATEGORY_REALM = {
  basics: 'field', equipment: 'field', medicbag: 'field', procedures: 'field',
  trauma: 'field', traumaAdvanced: 'field', acute: 'field', special: 'field',
  hospital: 'hospital', surgery: 'hospital',
  psychiatry: 'psychiatry',
  training: 'training',
};
const REALM_KEYS = ['field', 'hospital', 'psychiatry', 'training'];
const SPECIALIST_REALM_MIN_MARKED = 15;
const SPECIALIST_CATEGORY_MIN_MARKED = 10;
const SPECIALIST_CATEGORY_THRESHOLD = 0.8;

// Scans every test record and buckets marked/correct counts per user per
// category, derived from each question's topicId. Feeds the realm titles.
async function computeCategoryTestStatsAll(env) {
  const stats = new Map();
  if (!env.DB) return stats;
  const { results } = await env.DB.prepare(
    `SELECT t.discord_id AS discordId, q.topic_id AS topicId,
            SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
            SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
     FROM test_questions q JOIN tests t ON t.id = q.test_id
     WHERE q.marked_correct IS NOT NULL AND q.topic_id IS NOT NULL
     GROUP BY t.discord_id, q.topic_id`
  ).all();
  for (const row of results) {
    const categoryKey = String(row.topicId || '').split('/')[0];
    if (!CATEGORY_REALM[categoryKey]) continue;
    let byCategory = stats.get(row.discordId);
    if (!byCategory) {
      byCategory = {};
      stats.set(row.discordId, byCategory);
    }
    if (!byCategory[categoryKey]) byCategory[categoryKey] = { marked: 0, correct: 0 };
    byCategory[categoryKey].marked += row.marked;
    byCategory[categoryKey].correct += row.correct;
  }
  return stats;
}

// Realm "Specialista" titles — live, no persistence, one winner per realm.
// Requires SPECIALIST_REALM_MIN_MARKED graded questions in the realm so a
// single lucky answer can't win it.
async function getRealmSpecialists(env) {
  if (!env.DB) return {};
  const byUser = await computeCategoryTestStatsAll(env);
  const displayNames = await buildDisplayNameMap(env);
  const best = {};
  for (const [discordId, byCategory] of byUser) {
    const perRealm = {};
    for (const [categoryKey, s] of Object.entries(byCategory)) {
      const realm = CATEGORY_REALM[categoryKey];
      if (!perRealm[realm]) perRealm[realm] = { marked: 0, correct: 0 };
      perRealm[realm].marked += s.marked;
      perRealm[realm].correct += s.correct;
    }
    const displayName = displayNames.get(discordId)?.displayName || 'Neznámý uživatel';
    for (const realm of REALM_KEYS) {
      const s = perRealm[realm];
      if (!s || s.marked < SPECIALIST_REALM_MIN_MARKED) continue;
      const accuracy = s.correct / s.marked;
      const current = best[realm];
      if (!current || accuracy > current.accuracy || (accuracy === current.accuracy && displayName.localeCompare(current.displayName, 'cs') < 0)) {
        best[realm] = { discordId, displayName, accuracy, marked: s.marked };
      }
    }
  }
  return best;
}

async function getSpecialistsInfo(env) {
  const specialists = await getRealmSpecialists(env);
  return json({ ok: true, specialists });
}

// Personal category badges ("Specialista: <kategorie>") — non-exclusive:
// everyone who clears their own accuracy bar keeps it, it's not a
// leaderboard. Scoped to just the requesting user's own test records.
async function computeUserCategoryStats(env, discordId) {
  const byCategory = {};
  if (!env.DB) return byCategory;
  const { results } = await env.DB.prepare(
    `SELECT q.topic_id AS topicId,
            SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
            SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
     FROM test_questions q JOIN tests t ON t.id = q.test_id
     WHERE t.discord_id = ?1 AND q.marked_correct IS NOT NULL AND q.topic_id IS NOT NULL
     GROUP BY q.topic_id`
  ).bind(discordId).all();
  for (const row of results) {
    const categoryKey = String(row.topicId || '').split('/')[0];
    if (!CATEGORY_REALM[categoryKey]) continue;
    if (!byCategory[categoryKey]) byCategory[categoryKey] = { marked: 0, correct: 0 };
    byCategory[categoryKey].marked += row.marked;
    byCategory[categoryKey].correct += row.correct;
  }
  return byCategory;
}

async function getMyCategoryBadges(env, session) {
  if (!env.DB) return json({ ok: true, badges: [] });
  const byCategory = await computeUserCategoryStats(env, session.sub);
  const badges = [];
  for (const [categoryKey, s] of Object.entries(byCategory)) {
    if (s.marked >= SPECIALIST_CATEGORY_MIN_MARKED && s.correct / s.marked >= SPECIALIST_CATEGORY_THRESHOLD) {
      badges.push(categoryKey);
    }
  }
  return json({ ok: true, badges });
}

const SEASON_KEY = 'season:current';
const TEST_LEADERBOARD_MIN_MARKED = 5;

async function getCurrentSeason(env) {
  if (!env.USER_DATA) return null;
  return await env.USER_DATA.get(SEASON_KEY, 'json');
}

// Gold title: "aktuální šampion" — a live, no-season title. Whoever has the
// highest currently-active daily-question streak (still alive as of today or
// yesterday) holds it. Nothing is persisted for this — it's recomputed fresh
// on every request, so there's nothing to keep in sync or self-heal.
async function getLiveStreakChampion(env) {
  if (!env.DB) return null;
  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterdayKey = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const { results } = await env.DB.prepare(
    'SELECT discord_id, username, display_name, daily_bonus_streak FROM users WHERE daily_bonus_last_date = ?1 OR daily_bonus_last_date = ?2'
  ).bind(todayKey, yesterdayKey).all();
  let best = null;
  for (const row of results) {
    const streak = row.daily_bonus_streak || 0;
    if (streak <= 0) continue;
    const displayName = row.display_name || row.username || 'Neznámý uživatel';
    if (!best || streak > best.streak || (streak === best.streak && displayName.localeCompare(best.displayName, 'cs') < 0)) {
      best = { discordId: row.discord_id, displayName, streak };
    }
  }
  return best;
}

async function getChampionInfo(env) {
  const champion = await getLiveStreakChampion(env);
  return json({ ok: true, champion });
}

// Purple title: "Legenda série" — the highest daily-question streak anyone
// has EVER reached, since ever. Live and no-season like gold, but based on
// dailyBonusBestStreak instead of the current active streak, so it survives
// the holder's current streak dropping to 0 and isn't touched by season
// resets or the "reset all streaks" admin tool (which deliberately leaves
// dailyBonusBestStreak untouched).
async function getAllTimeStreakChampion(env) {
  if (!env.DB) return null;
  const { results } = await env.DB.prepare('SELECT discord_id, username, display_name, daily_bonus_best_streak FROM users WHERE daily_bonus_best_streak > 0').all();
  let best = null;
  for (const row of results) {
    const streak = row.daily_bonus_best_streak || 0;
    if (streak <= 0) continue;
    const displayName = row.display_name || row.username || 'Neznámý uživatel';
    if (!best || streak > best.streak || (streak === best.streak && displayName.localeCompare(best.displayName, 'cs') < 0)) {
      best = { discordId: row.discord_id, displayName, streak };
    }
  }
  return best;
}

async function getLegendChampionInfo(env) {
  const champion = await getAllTimeStreakChampion(env);
  return json({ ok: true, champion });
}

// Wipes only the *current* daily-question streak (and its last-answered-date
// marker) for every user, so the live gold title becomes vacant and everyone
// starts the streak race fresh. Deliberately leaves dailyBonusBestStreak,
// dailyBonusCorrectStreak/BestCorrectStreak, dailyBonusMonthlyBestStreak, and
// the lifetime answered/correct counts untouched — those feed permanent
// secret badges and history that shouldn't be erased by this.
async function resetAllStreaks(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);

  const result = await env.DB.prepare(
    `UPDATE users SET daily_bonus_streak = 0, daily_bonus_last_date = NULL, updated_at = ?1
     WHERE daily_bonus_streak != 0 OR daily_bonus_last_date IS NOT NULL`
  ).bind(new Date().toISOString()).run();

  await logActivity(env, session, 'streaks.reset', null, { count: result.meta?.changes || 0 });
  return json({ ok: true, count: result.meta?.changes || 0 });
}

// Red title: "testovací šampion" — season-based, exactly like the gold title
// used to work before it was switched to the live streak above. Crowned at
// season reset from the test-accuracy leaderboard's #1. D1 is strongly
// consistent, so the flag on the users row is queried directly — no cached
// pointer, no self-heal needed (that whole dance was only ever needed
// because KV list() could lag behind a recent write).
async function getTestChampionInfo(env) {
  if (!env.DB) return json({ ok: true, champion: null });
  const row = await env.DB.prepare('SELECT discord_id, username, display_name FROM users WHERE is_test_champion = 1 LIMIT 1').first();
  const champion = row ? { discordId: row.discord_id, displayName: row.display_name || row.username || null } : null;
  return json({ ok: true, champion });
}

function seasonSummary(season) {
  return season
    ? {
      number: season.number,
      startedAt: season.startedAt,
      testChampionDiscordId: season.testChampionDiscordId || null,
      testChampionDisplayName: season.testChampionDisplayName || null,
    }
    : null;
}

async function getLeaderboard(env, session, request) {
  if (!env.DB) return json({ ok: false, error: 'Systém odznaků zatím není na serveru nastavené.' }, 503);

  const raw = await computeRawBadgeStats(env, request);
  const season = await getCurrentSeason(env);
  const baselines = season?.badgeBaselines || {};
  const liveChampion = await getLiveStreakChampion(env);
  const legendChampion = await getAllTimeStreakChampion(env);

  const leaderboard = [];
  for (const [discordId, entry] of raw) {
    const base = baselines[discordId] || { chapterBadges: 0, realmBadges: 0, scenarioBadges: 0 };
    const chapterBadges = Math.max(0, entry.chapterBadges - base.chapterBadges);
    const realmBadges = Math.max(0, entry.realmBadges - base.realmBadges);
    const scenarioBadges = Math.max(0, entry.scenarioBadges - base.scenarioBadges);
    const totalBadges = chapterBadges + realmBadges + scenarioBadges;
    if (totalBadges === 0) continue;
    leaderboard.push({
      discordId,
      displayName: entry.displayName,
      chapterBadges,
      realmBadges,
      scenarioBadges,
      totalBadges,
      isChampion: Boolean(liveChampion && liveChampion.discordId === discordId),
      isLegendChampion: Boolean(legendChampion && legendChampion.discordId === discordId),
    });
  }

  leaderboard.sort((a, b) => b.totalBadges - a.totalBadges || a.displayName.localeCompare(b.displayName, 'cs'));
  return json({ ok: true, season: seasonSummary(season), leaderboard });
}

async function getTestLeaderboard(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  const raw = await computeRawTestStats(env);
  const season = await getCurrentSeason(env);
  const baselines = season?.testBaselines || {};
  const displayNames = await buildDisplayNameMap(env);

  const leaderboard = [];
  for (const [discordId, entry] of raw) {
    const base = baselines[discordId] || { marked: 0, correct: 0 };
    const marked = Math.max(0, entry.marked - base.marked);
    const correct = Math.max(0, entry.correct - base.correct);
    if (marked < TEST_LEADERBOARD_MIN_MARKED) continue;
    const who = displayNames.get(discordId);
    leaderboard.push({
      discordId,
      displayName: who?.displayName || 'Neznámý uživatel',
      marked,
      correct,
      accuracy: Math.round((correct / marked) * 100),
      isTestChampion: Boolean(who?.isTestChampion),
    });
  }

  leaderboard.sort((a, b) => b.accuracy - a.accuracy || b.marked - a.marked || a.displayName.localeCompare(b.displayName, 'cs'));
  return json({ ok: true, minMarked: TEST_LEADERBOARD_MIN_MARKED, season: seasonSummary(season), leaderboard });
}

async function getDailyStreakLeaderboard(env) {
  if (!env.DB) return json({ ok: true, leaderboard: [] });

  const monthKey = new Date().toISOString().slice(0, 7);
  const liveChampion = await getLiveStreakChampion(env);
  const legendChampion = await getAllTimeStreakChampion(env);

  const { results } = await env.DB.prepare(
    'SELECT discord_id, username, display_name, daily_bonus_monthly_best_streak, daily_bonus_monthly_best_month_key FROM users WHERE daily_bonus_monthly_best_month_key = ?1 AND daily_bonus_monthly_best_streak > 0'
  ).bind(monthKey).all();

  const leaderboard = results.map((row) => ({
    discordId: row.discord_id,
    displayName: row.display_name || row.username || 'Neznámý uživatel',
    streak: row.daily_bonus_monthly_best_streak || 0,
    isChampion: Boolean(liveChampion && liveChampion.discordId === row.discord_id),
    isLegendChampion: Boolean(legendChampion && legendChampion.discordId === row.discord_id),
  }));

  leaderboard.sort((a, b) => b.streak - a.streak || a.displayName.localeCompare(b.displayName, 'cs'));
  return json({ ok: true, leaderboard: leaderboard.slice(0, 5) });
}

async function getSeasonInfo(env, session) {
  const season = await getCurrentSeason(env);
  return json({ ok: true, season: seasonSummary(season), canReset: isSuperAdmin(session) });
}

async function listSeasonArchives(env) {
  if (!env.USER_DATA) return json({ ok: true, archives: [] });
  const archives = [];
  let cursor;
  do {
    const page = await env.USER_DATA.list({ prefix: 'season:archive:', cursor });
    for (const key of page.keys) {
      const record = await env.USER_DATA.get(key.name, 'json');
      if (record) archives.push(record);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  archives.sort((a, b) => b.number - a.number);
  return json({ ok: true, archives });
}

async function getMySeasonAchievements(env, session) {
  if (!env.USER_DATA) return json({ ok: true, achievements: [] });

  const achievements = [];
  let cursor;
  do {
    const page = await env.USER_DATA.list({ prefix: 'season:archive:', cursor });
    for (const key of page.keys) {
      const record = await env.USER_DATA.get(key.name, 'json');
      if (!record) continue;
      const badgeRank = (record.topBadges || []).findIndex((entry) => entry.discordId === session.sub);
      if (badgeRank >= 0 && badgeRank < 3) {
        achievements.push({ season: record.number, category: 'badges', rank: badgeRank + 1 });
      }
      const testRank = (record.topTests || []).findIndex((entry) => entry.discordId === session.sub);
      if (testRank >= 0 && testRank < 3) {
        achievements.push({ season: record.number, category: 'tests', rank: testRank + 1 });
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  achievements.sort((a, b) => b.season - a.season || a.rank - b.rank);
  return json({ ok: true, achievements });
}

async function announceSeasonEnd(env, seasonNumber, topBadges, topTests) {
  const medal = (rank) => ['🥇', '🥈', '🥉'][rank] || '';
  const badgeLines = topBadges.length
    ? topBadges.map((entry, index) => `${medal(index)} ${entry.displayName} — ${entry.totalBadges} odznaků`).join('\n')
    : '_nikdo se nekvalifikoval_';
  const testLines = topTests.length
    ? topTests.map((entry, index) => `${medal(index)} ${entry.displayName} — ${entry.accuracy} % (${entry.correct}/${entry.marked})`).join('\n')
    : '_nikdo se nekvalifikoval_';

  await botNotify(env, 'season_end', [], [
    `🏆 **Sezóna ${seasonNumber} skončila!**`,
    '**🏅 Top 3 — odznaky**', badgeLines,
    '**🎯 Top 3 — přesnost testů**', testLines,
  ].join('\n'));
}

async function setTestChampionByAdmin(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super správce.' }, 403);
  if (!env.USER_DATA || !env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = body?.discordId ? String(body.discordId).trim().slice(0, 64) : null;

  await clearAllTestChampionFlagsExcept(env, discordId);

  let championDisplayName = null;
  if (discordId) {
    await setTestChampionFlag(env, discordId, true);
    const displayNames = await buildDisplayNameMap(env);
    championDisplayName = displayNames.get(discordId)?.displayName || null;
  }

  const season = await getCurrentSeason(env);
  if (season) {
    season.testChampionDiscordId = discordId;
    season.testChampionDisplayName = championDisplayName;
    await env.USER_DATA.put(SEASON_KEY, JSON.stringify(season));
  }

  await logActivity(env, session, 'champion.set', discordId ? (championDisplayName || discordId) : 'zrušeno', null);
  return json({ ok: true });
}

async function resetSeason(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super správce.' }, 403);
  if (!env.USER_DATA || !env.DB) return json({ ok: false, error: 'Úložiště sezón zatím není na serveru nastavené.' }, 503);

  const previous = await getCurrentSeason(env);
  const rawBadges = await computeRawBadgeStats(env, request);
  const rawTests = await computeRawTestStats(env);
  let newChampionId = null;
  let newChampionDisplayName = null;

  if (previous) {
    const prevBadgeBase = previous.badgeBaselines || {};
    const prevTestBase = previous.testBaselines || {};
    const finalBadges = [];
    for (const [discordId, entry] of rawBadges) {
      const base = prevBadgeBase[discordId] || { chapterBadges: 0, realmBadges: 0, scenarioBadges: 0 };
      const totalBadges = Math.max(0, entry.chapterBadges - base.chapterBadges)
        + Math.max(0, entry.realmBadges - base.realmBadges)
        + Math.max(0, entry.scenarioBadges - base.scenarioBadges);
      if (totalBadges > 0) finalBadges.push({ discordId, displayName: entry.displayName, totalBadges });
    }
    finalBadges.sort((a, b) => b.totalBadges - a.totalBadges);

    const finalTests = [];
    for (const [discordId, entry] of rawTests) {
      const base = prevTestBase[discordId] || { marked: 0, correct: 0 };
      const marked = Math.max(0, entry.marked - base.marked);
      const correct = Math.max(0, entry.correct - base.correct);
      if (marked >= TEST_LEADERBOARD_MIN_MARKED) finalTests.push({ discordId, marked, correct, accuracy: Math.round((correct / marked) * 100) });
    }
    finalTests.sort((a, b) => b.accuracy - a.accuracy);

    const displayNames = await buildDisplayNameMap(env);
    for (const entry of finalTests) entry.displayName = displayNames.get(entry.discordId)?.displayName || 'Neznámý uživatel';

    await env.USER_DATA.put(`season:archive:${previous.number}`, JSON.stringify({
      number: previous.number,
      startedAt: previous.startedAt,
      endedAt: new Date().toISOString(),
      topBadges: finalBadges.slice(0, 20),
      topTests: finalTests.slice(0, 20),
    }));

    await announceSeasonEnd(env, previous.number, finalBadges.slice(0, 3), finalTests.slice(0, 3));

    newChampionId = finalTests[0]?.discordId || null;
    newChampionDisplayName = finalTests[0]?.displayName || null;
    await clearAllTestChampionFlagsExcept(env, newChampionId);
    if (newChampionId) {
      await setTestChampionFlag(env, newChampionId, true);
    }
  }

  const badgeBaselines = {};
  for (const [discordId, entry] of rawBadges) {
    badgeBaselines[discordId] = { chapterBadges: entry.chapterBadges, realmBadges: entry.realmBadges, scenarioBadges: entry.scenarioBadges };
  }
  const testBaselines = {};
  for (const [discordId, entry] of rawTests) {
    testBaselines[discordId] = { marked: entry.marked, correct: entry.correct };
  }

  const nextSeason = {
    number: (previous?.number || 0) + 1,
    startedAt: new Date().toISOString(),
    badgeBaselines,
    testBaselines,
    testChampionDiscordId: newChampionId,
    testChampionDisplayName: newChampionDisplayName,
  };
  await env.USER_DATA.put(SEASON_KEY, JSON.stringify(nextSeason));
  await logActivity(env, session, 'season.reset', `Sezóna #${nextSeason.number}`, { previousNumber: previous?.number || null, newChampionId });
  return json({ ok: true, season: seasonSummary(nextSeason) });
}

function simpleHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

// Today's question for this user (depends on their realms). Shared by the
// read and answer endpoints so an answer can only ever target this exact one.
async function pickDailyQuestion(env, session, request, todayKey) {
  const bank = await env.USER_DATA.get('dailyquiz:bank', 'json');
  if (!Array.isArray(bank) || !bank.length) return null;

  const data = await fetchRawEmsData(env, request);
  const topicRealm = new Map();
  if (data && Array.isArray(data.categories)) {
    for (const category of data.categories) {
      for (const topic of category.topics || []) {
        topicRealm.set(topic.id, category.realm);
      }
    }
  }

  const realms = Array.isArray(session.realms) ? session.realms : [];
  const hasAllAccess = realms.includes('all');
  const candidates = bank
    .filter((q) => {
      const realm = topicRealm.get(q.topicId);
      return realm && (hasAllAccess || realms.includes(realm));
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  if (!candidates.length) return null;
  return candidates[simpleHash(todayKey) % candidates.length];
}

function dailyAlreadyAnsweredResponse(stored, picked, todayKey) {
  return json({
    ok: true,
    alreadyAnswered: true,
    correct: stored.dailyBonusLastCorrect ?? null,
    correctIndex: picked.correctIndex,
    streak: stored.dailyBonusStreak || 0,
    bestStreak: stored.dailyBonusBestStreak || 0,
    totalAnswered: stored.dailyBonusCount || 0,
    totalCorrect: stored.dailyBonusCorrectCount || 0,
    bestCorrectStreak: stored.dailyBonusBestCorrectStreak || 0,
    monthlyBestStreak: stored.dailyBonusMonthlyBestMonthKey === todayKey.slice(0, 7) ? (stored.dailyBonusMonthlyBestStreak || 0) : 0,
  });
}

async function getDailyQuestion(env, session, request) {
  if (!env.USER_DATA || !env.DB) return json({ ok: false, error: 'Systém denní otázky zatím není na serveru nastavený.' }, 503);

  const todayKey = new Date().toISOString().slice(0, 10);
  const picked = await pickDailyQuestion(env, session, request, todayKey);
  if (!picked) return json({ ok: true, question: null });

  const row = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?1').bind(session.sub).first();
  const stored = parseUserRow(row);
  const answeredToday = stored?.dailyBonusLastDate === todayKey;

  return json({
    ok: true,
    question: {
      id: picked.id,
      question: picked.question,
      options: picked.options,
      topicId: picked.topicId,
      topicTitle: picked.topicTitle,
      dateKey: todayKey,
    },
    answeredToday,
    lastAnswerCorrect: answeredToday ? (stored?.dailyBonusLastCorrect ?? null) : null,
    lastAnswerCorrectIndex: answeredToday ? picked.correctIndex : null,
    streak: effectiveDailyStreak(stored),
    bestStreak: stored?.dailyBonusBestStreak || 0,
    totalAnswered: stored?.dailyBonusCount || 0,
    totalCorrect: stored?.dailyBonusCorrectCount || 0,
  });
}

async function answerDailyQuestion(request, env, session) {
  if (!env.USER_DATA || !env.DB) return json({ ok: false, error: 'Systém denní otázky zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const dateKey = String(body?.dateKey || '').slice(0, 10);
  const todayKey = new Date().toISOString().slice(0, 10);
  if (dateKey !== todayKey) return json({ ok: false, error: 'Otázka dne už vypršela, načti si novou.' }, 400);

  const questionId = String(body?.questionId || '').trim();
  const selectedIndex = Number.isInteger(body?.selectedIndex) ? body.selectedIndex : -1;
  if (!questionId || selectedIndex < 0 || selectedIndex > 3) return json({ ok: false, error: 'Chybí platná odpověď.' }, 400);

  const picked = await pickDailyQuestion(env, session, request, todayKey);
  if (!picked) return json({ ok: false, error: 'Otázka nenalezena.' }, 404);
  if (picked.id !== questionId) return json({ ok: false, error: 'Tohle není dnešní otázka — načti si stránku znovu.' }, 400);

  const existingRow = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?1').bind(session.sub).first();
  const stored = parseUserRow(existingRow) || {};
  if (stored.dailyBonusLastDate === todayKey) return dailyAlreadyAnsweredResponse(stored, picked, todayKey);

  const correct = selectedIndex === picked.correctIndex;
  const yesterdayKey = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const continuedStreak = stored.dailyBonusLastDate === yesterdayKey;
  // Day is only "saved" (kept alive) by answering at all; the streak itself only
  // grows on a correct answer — a wrong answer keeps the streak but adds nothing,
  // skipping a day entirely resets it.
  const streak = continuedStreak ? (stored.dailyBonusStreak || 0) + (correct ? 1 : 0) : (correct ? 1 : 0);
  const totalAnswered = (stored.dailyBonusCount || 0) + 1;
  const totalCorrect = (stored.dailyBonusCorrectCount || 0) + (correct ? 1 : 0);
  const bestStreak = Math.max(stored.dailyBonusBestStreak || 0, streak);
  // Same day-continuity requirement as the main streak above — a correct
  // answer only extends this if yesterday was also answered; across a day
  // gap it restarts at 1 (or 0 if wrong), it never just "continues" from
  // whatever the last answer happened to be regardless of when that was.
  const correctStreak = continuedStreak
    ? (correct ? (stored.dailyBonusCorrectStreak || 0) + 1 : 0)
    : (correct ? 1 : 0);
  const bestCorrectStreak = Math.max(stored.dailyBonusBestCorrectStreak || 0, correctStreak);
  const monthKey = todayKey.slice(0, 7);
  const monthlyBaseline = stored.dailyBonusMonthlyBestMonthKey === monthKey ? (stored.dailyBonusMonthlyBestStreak || 0) : 0;
  const monthlyBestStreak = Math.max(monthlyBaseline, streak);

  // The trailing WHERE makes this a no-op if another request already recorded
  // an answer for today in the meantime (parallel submits), so only the first
  // answer of the day ever counts.
  const writeResult = await env.DB.prepare(
    `INSERT INTO users (discord_id, username, display_name, daily_bonus_last_date, daily_bonus_streak, daily_bonus_best_streak,
       daily_bonus_correct_streak, daily_bonus_best_correct_streak, daily_bonus_monthly_best_streak, daily_bonus_monthly_best_month_key,
       daily_bonus_count, daily_bonus_correct_count, daily_bonus_last_correct, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
     ON CONFLICT(discord_id) DO UPDATE SET
       username = excluded.username, display_name = excluded.display_name,
       daily_bonus_last_date = excluded.daily_bonus_last_date, daily_bonus_streak = excluded.daily_bonus_streak,
       daily_bonus_best_streak = excluded.daily_bonus_best_streak, daily_bonus_correct_streak = excluded.daily_bonus_correct_streak,
       daily_bonus_best_correct_streak = excluded.daily_bonus_best_correct_streak, daily_bonus_monthly_best_streak = excluded.daily_bonus_monthly_best_streak,
       daily_bonus_monthly_best_month_key = excluded.daily_bonus_monthly_best_month_key, daily_bonus_count = excluded.daily_bonus_count,
       daily_bonus_correct_count = excluded.daily_bonus_correct_count, daily_bonus_last_correct = excluded.daily_bonus_last_correct,
       updated_at = excluded.updated_at
     WHERE users.daily_bonus_last_date IS NULL OR users.daily_bonus_last_date != excluded.daily_bonus_last_date`
  ).bind(
    session.sub, session.username, session.displayName, todayKey, streak, bestStreak,
    correctStreak, bestCorrectStreak, monthlyBestStreak, monthKey,
    totalAnswered, totalCorrect, correct ? 1 : 0, new Date().toISOString()
  ).run();

  if (!writeResult?.meta?.changes) {
    const latest = parseUserRow(await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?1').bind(session.sub).first()) || {};
    return dailyAlreadyAnsweredResponse(latest, picked, todayKey);
  }

  return json({ ok: true, alreadyAnswered: false, correct, correctIndex: picked.correctIndex, streak, bestStreak, totalAnswered, totalCorrect, bestCorrectStreak, monthlyBestStreak });
}

async function getMyStats(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Systém statistik zatím není na serveru nastavený.' }, 503);

  let testsCompleted = 0;
  let hadPerfectTest = false;
  let testMarked = 0;
  let testCorrect = 0;
  if (env.DB) {
    const { results } = await env.DB.prepare(
      `SELECT t.id AS testId, t.status AS status, COUNT(q.id) AS totalQuestions,
              SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
              SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
       FROM tests t LEFT JOIN test_questions q ON q.test_id = t.id
       WHERE t.discord_id = ?1
       GROUP BY t.id`
    ).bind(session.sub).all();
    for (const row of results) {
      if (row.status === 'submitted') testsCompleted += 1;
      testMarked += row.marked;
      testCorrect += row.correct;
      if (row.totalQuestions && row.marked === row.totalQuestions && row.correct === row.marked) hadPerfectTest = true;
    }
  }

  const reportCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE reporter_id = ?1 AND status = 'done'").bind(session.sub).first();
  const acceptedReports = reportCount?.n || 0;

  return json({
    ok: true,
    testsCompleted,
    hadPerfectTest,
    testMarked,
    testCorrect,
    testAccuracy: testMarked > 0 ? Math.round((testCorrect / testMarked) * 100) : null,
    acceptedReports,
  });
}

async function listStoredUsers(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště poznámek zatím není na serveru nastavené.' }, 503);

  const liveChampion = await getLiveStreakChampion(env);
  const legendChampion = await getAllTimeStreakChampion(env);

  const { results } = await env.DB.prepare(
    'SELECT discord_id, username, display_name, updated_at, favorites, notes, read, is_test_champion FROM users'
  ).all();

  const users = results.map((row) => ({
    discordId: row.discord_id,
    username: row.username || null,
    displayName: row.display_name || null,
    updatedAt: row.updated_at || null,
    favorites: JSON.parse(row.favorites || '[]').length,
    notes: Object.keys(JSON.parse(row.notes || '{}')).length,
    read: JSON.parse(row.read || '[]').length,
    isTestChampion: Boolean(row.is_test_champion),
    isChampion: Boolean(liveChampion && liveChampion.discordId === row.discord_id),
    isLegendChampion: Boolean(legendChampion && legendChampion.discordId === row.discord_id),
  }));

  users.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return json({ ok: true, users });
}

async function listProgress(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště poznámek zatím není na serveru nastavené.' }, 503);

  const { results } = await env.DB.prepare('SELECT discord_id, realms, read FROM users').all();
  const users = results.map((row) => ({
    discordId: row.discord_id,
    realms: JSON.parse(row.realms || '[]'),
    read: JSON.parse(row.read || '[]'),
  }));

  return json({ ok: true, users });
}

async function getStoredUserDetail(env, session, discordId) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště poznámek zatím není na serveru nastavené.' }, 503);
  const row = await env.DB.prepare('SELECT * FROM users WHERE discord_id = ?1').bind(discordId).first();
  const stored = parseUserRow(row);
  if (!stored) return json({ ok: false, error: 'Uživatel nemá žádná uložená data.' }, 404);
  return json({
    ok: true,
    favorites: stored.favorites || [],
    notes: stored.notes || {},
    recent: stored.recent || [],
    read: stored.read || [],
  });
}

async function deleteStoredUser(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.USER_DATA || !env.DB) return json({ ok: false, error: 'Úložiště poznámek zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  if (!discordId) return json({ ok: false, error: 'Chybí ID uživatele.' }, 400);

  const season = await getCurrentSeason(env);
  if (season?.testChampionDiscordId === discordId) {
    season.testChampionDiscordId = null;
    season.testChampionDisplayName = null;
    await env.USER_DATA.put(SEASON_KEY, JSON.stringify(season));
  }

  await env.DB.prepare('DELETE FROM users WHERE discord_id = ?1').bind(discordId).run();
  await logActivity(env, session, 'user.delete', discordId, null);
  return json({ ok: true });
}

async function listQuestionBanks(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště otázek zatím není na serveru nastavené.' }, 503);

  const { results } = await env.DB.prepare('SELECT id, topic_id, text, answer FROM question_bank_items ORDER BY topic_id ASC, position ASC').all();
  const banks = {};
  for (const row of results) {
    if (!banks[row.topic_id]) banks[row.topic_id] = [];
    banks[row.topic_id].push({ id: row.id, text: row.text, answer: row.answer });
  }

  return json({ ok: true, banks, sections: await loadQuestionSections(env) });
}

const OWN_SECTION_QUESTION_CAP = 500;

function cleanQuestionInput(input, cap) {
  return (Array.isArray(input) ? input : [])
    .map((item) => ({ text: String(item?.text || '').slice(0, 500).trim(), answer: String(item?.answer || '').slice(0, 1000).trim() }))
    .filter((item) => item.text)
    .slice(0, cap)
    .map((item) => ({ id: crypto.randomUUID(), text: item.text, answer: item.answer }));
}

// 20 rows per INSERT (5 bound values each, D1 allows 100 per query) so a
// big section stays well under the per-request query limit
async function writeQuestionBank(env, topicId, questions) {
  const inserts = [];
  for (let start = 0; start < questions.length; start += 20) {
    const chunk = questions.slice(start, start + 20);
    inserts.push(env.DB.prepare(
      `INSERT INTO question_bank_items (id, topic_id, position, text, answer) VALUES ${chunk.map((_, i) => `(?${i * 5 + 1}, ?${i * 5 + 2}, ?${i * 5 + 3}, ?${i * 5 + 4}, ?${i * 5 + 5})`).join(', ')}`
    ).bind(...chunk.flatMap((q, i) => [q.id, topicId, start + i, q.text, q.answer])));
  }
  await env.DB.batch([env.DB.prepare('DELETE FROM question_bank_items WHERE topic_id = ?1').bind(topicId), ...inserts]);
}

// ---------- AI text check ----------
// "✓ Zkontrolovat text" next to editors and member requests. Workers AI on the
// free plan has a daily allocation (~80 checks of this size), so every person
// has a daily limit and the whole site a daily ceiling below the allocation.
const TEXT_CHECK_MODEL = '@cf/openai/gpt-oss-120b';
const TEXT_CHECK_LIMIT_ADMIN = 15;
const TEXT_CHECK_LIMIT_MEMBER = 5;
// Free allocation is 10 000 neurons a day; the site stops at 9 000 measured
// (the model reports what each check used; long texts cost more).
const TEXT_CHECK_NEURON_BUDGET = 9000;
const TEXT_CHECK_NEURON_ROW = '__neurons';
const TEXT_CHECK_MAX_CHARS = 5000;
const TEXT_CHECK_PROMPT = `Jsi korektor českých textů pro interní systém záchranné služby (RP komunita). Najdi v textu chyby v pravopisu, gramatice, interpunkci (hlavně čárky), překlepy a velmi nesrozumitelné formulace.
Pravidla:
- Neměň význam, obsah ani tón. Nehodnoť obsah.
- Nesahej na značky formátování (#, **, __, ~~, -, čísla seznamů, odkazy).
- Odborné výrazy, zkratky, jména, volací znaky a anglické názvy (EMS, SAMS, SASP, Paramedic…) nech být.
- Každá oprava: "original" = přesný úsek z textu (doslova, co nejkratší, ale jednoznačný), "replacement" = opravené znění, "reason" = 1–3 slova česky (pravopis, čárka, překlep, gramatika, srozumitelnost).
- Když je text v pořádku, vrať prázdný seznam.
Odpověz POUZE jako JSON: {"suggestions":[{"original":"...","replacement":"...","reason":"..."}]}`;

function parseTextCheckOutput(output) {
  const content = output?.choices?.[0]?.message?.content ?? output?.response ?? '';
  if (content && typeof content === 'object') return content;
  const raw = String(content).replace(/^\s*```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(raw); } catch { /* fall through */ }
  const match = raw.match(/\{[\s\S]*\}/);
  if (match) { try { return JSON.parse(match[0]); } catch { /* ignore */ } }
  return null;
}

// Keep only suggestions that point at real text and change something.
function cleanTextCheckSuggestions(text, parsed) {
  // the same fix may repeat as many times as the text has that spot
  const seen = new Map();
  const occurrences = (needle) => text.split(needle).length - 1;
  const list = Array.isArray(parsed?.suggestions) ? parsed.suggestions : [];
  return list.map((item) => ({
    original: String(item?.original ?? ''),
    replacement: String(item?.replacement ?? ''),
    reason: String(item?.reason ?? '').trim().slice(0, 40) || 'oprava',
  })).filter((item) => {
    if (!item.original.trim() || item.original.length > 400 || item.replacement.length > 600) return false;
    if (item.original === item.replacement || !text.includes(item.original)) return false;
    const key = `${item.original}\u0000${item.replacement}`;
    const count = (seen.get(key) || 0) + 1;
    if (count > occurrences(item.original)) return false;
    seen.set(key, count);
    return true;
  }).slice(0, 40);
}

async function checkText(request, env, session) {
  if (!env.AI) return json({ ok: false, error: 'Kontrola textu teď není dostupná.' }, 503);
  const body = await readBody(request);
  const text = String(body?.text ?? '');
  if (text.trim().length < 3) return json({ ok: false, error: 'Není co kontrolovat.' }, 400);
  if (text.length > TEXT_CHECK_MAX_CHARS) return json({ ok: false, error: `Text je na kontrolu moc dlouhý (nejvýš ${TEXT_CHECK_MAX_CHARS} znaků). Zkontroluj ho po částech.` }, 400);
  const day = pragueDate();
  const limit = isAdmin(session) ? TEXT_CHECK_LIMIT_ADMIN : TEXT_CHECK_LIMIT_MEMBER;
  const [mine, site] = await Promise.all([
    env.DB.prepare('SELECT count FROM ai_usage WHERE day = ?1 AND discord_id = ?2').bind(day, session.sub).first(),
    env.DB.prepare('SELECT count FROM ai_usage WHERE day = ?1 AND discord_id = ?2').bind(day, TEXT_CHECK_NEURON_ROW).first(),
  ]);
  const used = mine?.count || 0;
  if (used >= limit) return json({ ok: false, error: `Dnešní kontroly už máš vyčerpané (${limit} denně). Zítra to půjde zase.`, remaining: 0 }, 429);
  if ((site?.count || 0) >= TEXT_CHECK_NEURON_BUDGET) return json({ ok: false, error: 'Kontrola textu má na dnešek vyčerpaný limit celého webu. Zítra to půjde zase.', remaining: 0 }, 429);
  // count the check before running it, so parallel clicks can't go over
  await env.DB.prepare('INSERT INTO ai_usage (day, discord_id, count) VALUES (?1, ?2, 1) ON CONFLICT(day, discord_id) DO UPDATE SET count = count + 1').bind(day, session.sub).run();
  let output;
  try {
    output = await env.AI.run(TEXT_CHECK_MODEL, {
      messages: [{ role: 'system', content: TEXT_CHECK_PROMPT }, { role: 'user', content: text }],
      max_tokens: 3000, temperature: 0.1, reasoning: { effort: 'low' },
    });
  } catch (error) {
    console.error('text check AI failed:', error?.message || error);
    await env.DB.prepare('UPDATE ai_usage SET count = MAX(count - 1, 0) WHERE day = ?1 AND discord_id = ?2').bind(day, session.sub).run();
    return json({ ok: false, error: 'Kontrola se teď nepovedla. Zkus to za chvíli.' }, 502);
  }
  const neurons = Math.ceil(Number(output?.usage?.neurons) || 0);
  if (neurons) await env.DB.prepare('INSERT INTO ai_usage (day, discord_id, count) VALUES (?1, ?2, ?3) ON CONFLICT(day, discord_id) DO UPDATE SET count = count + ?3').bind(day, TEXT_CHECK_NEURON_ROW, neurons).run();
  const parsed = parseTextCheckOutput(output);
  if (!parsed) return json({ ok: false, error: 'Kontrola vrátila nečitelnou odpověď. Zkus to prosím znovu.', remaining: limit - used - 1 }, 502);
  return json({ ok: true, suggestions: cleanTextCheckSuggestions(text, parsed), remaining: limit - used - 1 });
}

async function loadQuestionSections(env) {
  try {
    const { results } = await env.DB.prepare('SELECT * FROM question_sections WHERE department_id IS NULL ORDER BY category_key ASC, title ASC').all();
    return (results || []).map((row) => ({ id: row.id, categoryKey: row.category_key, title: row.title, createdAt: row.created_at, createdBy: row.created_by_name || '' }));
  } catch (error) {
    console.error('question sections load failed:', error?.message || error);
    return [];
  }
}

// Own question sections live under one of the material chapters. Moving one
// to another chapter re-keys its questions and its test history, because
// the chapter is part of the id (stats, realm access and badges read it).
async function saveQuestionSection(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const title = String(body?.title || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const categoryKey = String(body?.categoryKey || '');
  if (title.length < 2) return json({ ok: false, error: 'Napiš název sekce.' }, 400);
  if (!Object.hasOwn(CATEGORY_REALM, categoryKey)) return json({ ok: false, error: 'Vyber, kam sekce patří.' }, 400);
  const nowIso = new Date().toISOString();
  const id = String(body?.id || '');
  if (!id) {
    const newId = `${categoryKey}/vlastni-${crypto.randomUUID().slice(0, 8)}`;
    await env.DB.prepare('INSERT INTO question_sections (id, category_key, title, created_at, created_by_name, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?4)')
      .bind(newId, categoryKey, title, nowIso, session.displayName || null).run();
    await logActivity(env, session, 'questions.section_create', title, { id: newId });
    return json({ ok: true, section: { id: newId, categoryKey, title } });
  }
  const row = await env.DB.prepare('SELECT * FROM question_sections WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  if (categoryKey === row.category_key) {
    await env.DB.prepare('UPDATE question_sections SET title = ?2, updated_at = ?3 WHERE id = ?1').bind(id, title, nowIso).run();
    await logActivity(env, session, 'questions.section_update', title, { id });
    return json({ ok: true, section: { id, categoryKey, title } });
  }
  const newId = `${categoryKey}/${id.split('/').slice(1).join('/')}`;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO question_sections (id, category_key, title, created_at, created_by_name, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
      .bind(newId, categoryKey, title, row.created_at, row.created_by_name, nowIso),
    env.DB.prepare('DELETE FROM question_sections WHERE id = ?1').bind(id),
    env.DB.prepare('UPDATE question_bank_items SET topic_id = ?2 WHERE topic_id = ?1').bind(id, newId),
    env.DB.prepare('UPDATE test_questions SET topic_id = ?2 WHERE topic_id = ?1').bind(id, newId),
  ]);
  await logActivity(env, session, 'questions.section_move', title, { from: id, to: newId });
  return json({ ok: true, section: { id: newId, categoryKey, title } });
}

async function deleteQuestionSection(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM question_sections WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  // the questions go; tests already taken keep their own copies
  await env.DB.batch([
    env.DB.prepare('DELETE FROM question_bank_items WHERE topic_id = ?1').bind(row.id),
    env.DB.prepare('DELETE FROM question_sections WHERE id = ?1').bind(row.id),
  ]);
  await logActivity(env, session, 'questions.section_delete', row.title, { id: row.id });
  return json({ ok: true });
}

async function saveQuestionBank(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště otázek zatím není na serveru nastavené.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const topicId = String(body?.topicId || '').trim();
  if (!topicId) return json({ ok: false, error: 'Chybí téma.' }, 400);
  // material topics keep 2–10 questions; own question sections have no upper
  // limit (OWN_SECTION_QUESTION_CAP only guards the request size)
  const ownSection = await env.DB.prepare('SELECT id, department_id FROM question_sections WHERE id = ?1').bind(topicId).first();

  if (ownSection?.department_id) return json({ ok: false, error: 'Otázky oddělení upravuje jeho Chief v oddělení.' }, 400);
  const questions = cleanQuestionInput(body?.questions, ownSection ? OWN_SECTION_QUESTION_CAP : 10);

  if (questions.length < 2) return json({ ok: false, error: 'Potřeba jsou minimálně 2 otázky.' }, 400);

  await writeQuestionBank(env, topicId, questions);
  await logActivity(env, session, 'questions.save', topicId, { count: questions.length });
  return json({ ok: true, questions });
}

async function previewTestContent(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const topicIds = Array.isArray(body?.topicIds) ? [...new Set(body.topicIds.map((v) => String(v).slice(0, 200)))].slice(0, 50) : [];
  const scenarioId = body?.scenarioId ? String(body.scenarioId).trim().slice(0, 100) : null;

  const topicResults = [];
  for (const topicId of topicIds) {
    const { results } = await env.DB.prepare('SELECT text, answer FROM question_bank_items WHERE topic_id = ?1 ORDER BY position ASC').bind(topicId).all();
    topicResults.push({ topicId, questions: results.map((q) => ({ text: q.text, answer: q.answer || '' })) });
  }

  let scenario = null;
  if (scenarioId) {
    const row = await env.DB.prepare('SELECT * FROM scenarios WHERE id = ?1').bind(scenarioId).first();
    if (row) scenario = scenarioFromRow(row);
  }

  return json({ ok: true, topics: topicResults, scenario });
}

async function assignTestCore(env, session, discordId, userName, topicIds, scenarioId) {
  if (!discordId) return { ok: false, error: 'Chybí uživatel.', status: 400 };
  if (topicIds.length < 5) return { ok: false, error: 'Vyber minimálně 5 témat.', status: 400 };

  const existingActive = await env.DB.prepare('SELECT id FROM tests WHERE discord_id = ?1 AND status = ?2').bind(discordId, 'in_progress').first();
  if (existingActive) return { ok: false, error: 'Uživatel už má aktivní test — nejdřív ho zruš nebo počkej na odevzdání.', status: 409 };

  let scenarioItem = null;
  if (scenarioId) {
    const scenario = await env.DB.prepare('SELECT title FROM scenarios WHERE id = ?1').bind(scenarioId).first();
    if (!scenario) return { ok: false, error: 'Vybraná modelová situace nebyla nalezena.', status: 400 };
    scenarioItem = { id: crypto.randomUUID(), type: 'scenario', scenarioId, scenarioTitle: scenario.title };
  }

  const pool = [];
  const missing = [];
  for (const topicId of topicIds) {
    const { results } = await env.DB.prepare('SELECT id, text, answer FROM question_bank_items WHERE topic_id = ?1').bind(topicId).all();
    if (results.length < 2) {
      missing.push(topicId);
      continue;
    }
    // Fresh id per test row: test_questions.id is a PRIMARY KEY, so reusing the
    // bank item's id would make any later test that draws the same question fail.
    for (const q of results) pool.push({ id: crypto.randomUUID(), type: 'question', text: q.text, answer: q.answer || '', topicId });
  }
  if (missing.length) {
    return { ok: false, error: `Tato témata ještě nemají otázky (potřeba min. 2): ${missing.join(', ')}`, status: 400 };
  }
  if (pool.length < 10) {
    return { ok: false, error: 'Vybraná témata dohromady nemají dost otázek (potřeba alespoň 10).', status: 400 };
  }

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const selected = pool.slice(0, 10);
  if (scenarioItem) selected.push(scenarioItem);

  const testId = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  const statements = [
    env.DB.prepare(
      `INSERT INTO tests (id, discord_id, user_name, assigned_by_id, assigned_by_name, source_topics, status, assigned_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
    ).bind(testId, discordId, userName, session.sub, session.displayName, JSON.stringify(topicIds), 'in_progress', nowIso),
    ...selected.map((q, idx) => env.DB.prepare(
      `INSERT INTO test_questions (id, test_id, position, type, text, answer, topic_id, scenario_id, scenario_title)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
    ).bind(q.id, testId, idx, q.type, q.text || null, q.answer || null, q.topicId || null, q.scenarioId || null, q.scenarioTitle || null)),
  ];
  await env.DB.batch(statements);
  await logActivity(env, session, 'test.assign', userName || discordId, { topicIds, scenarioId });
  await notify(env, discordId, 'test_assigned', `${session.displayName || 'Správce'} ti zadal/a nový test.`, null);
  await botNotify(env, 'test_assigned', [discordId], `📝 ${session.displayName || 'Správce'} ti zadal/a nový test. Najdeš ho na webu: ${siteLink(env, 'mytests')}`);

  const record = {
    id: testId,
    discordId,
    userName,
    assignedBy: { id: session.sub, name: session.displayName },
    sourceTopics: topicIds,
    questions: selected,
    answers: {},
    status: 'in_progress',
    assignedAt: nowIso,
    submittedAt: null,
    grade: null,
    gradedAt: null,
    gradedBy: null,
  };
  return { ok: true, record };
}

async function assignTest(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const userName = body?.userName ? String(body.userName).slice(0, 200) : null;
  const topicIds = Array.isArray(body?.topicIds) ? [...new Set(body.topicIds.map((v) => String(v).slice(0, 200)))] : [];
  const scenarioId = body?.scenarioId ? String(body.scenarioId).trim().slice(0, 100) : null;

  const outcome = await assignTestCore(env, session, discordId, userName, topicIds, scenarioId);
  if (!outcome.ok) return json({ ok: false, error: outcome.error }, outcome.status);
  const record = outcome.record;

  return json({ ok: true, test: record });
}

async function bulkAssignTest(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const users = Array.isArray(body?.users)
    ? body.users
        .map((u) => ({ discordId: String(u?.discordId || '').trim(), userName: u?.userName ? String(u.userName).slice(0, 200) : null }))
        .filter((u) => u.discordId)
        .slice(0, 100)
    : [];
  const topicIds = Array.isArray(body?.topicIds) ? [...new Set(body.topicIds.map((v) => String(v).slice(0, 200)))] : [];
  const scenarioId = body?.scenarioId ? String(body.scenarioId).trim().slice(0, 100) : null;

  if (!users.length) return json({ ok: false, error: 'Nevybral jsi žádné uživatele.' }, 400);

  const assigned = [];
  const skipped = [];
  for (const user of users) {
    const outcome = await assignTestCore(env, session, user.discordId, user.userName, topicIds, scenarioId);
    if (outcome.ok) assigned.push(user.discordId);
    else skipped.push({ discordId: user.discordId, userName: user.userName, reason: outcome.error });
  }

  return json({ ok: true, assigned: assigned.length, skipped });
}

async function cancelTest(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  if (!discordId) return json({ ok: false, error: 'Chybí uživatel.' }, 400);

  const testRow = await env.DB.prepare('SELECT id, department_id FROM tests WHERE discord_id = ?1 AND status = ?2').bind(discordId, 'in_progress').first();
  if (!(await canManageTest(env, session, testRow))) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!testRow) return json({ ok: false, error: 'Uživatel nemá aktivní test.' }, 404);

  await env.DB.prepare('UPDATE tests SET status = ?1, submitted_at = ?2 WHERE id = ?3')
    .bind('cancelled', new Date().toISOString(), testRow.id).run();

  await logActivity(env, session, 'test.cancel', discordId, null);
  return json({ ok: true });
}

async function listTests(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  const { results } = await env.DB.prepare(
    `SELECT t.id, t.discord_id, t.user_name, t.assigned_by_name, t.status, t.grade, t.assigned_at, t.submitted_at,
            COUNT(q.id) AS question_count, rd.name AS department_name
     FROM tests t LEFT JOIN test_questions q ON q.test_id = t.id
     LEFT JOIN roster_departments rd ON rd.id = t.department_id
     GROUP BY t.id
     ORDER BY t.assigned_at DESC`
  ).all();

  const tests = results.map((row) => ({
    discordId: row.discord_id,
    id: row.id,
    userName: row.user_name,
    assignedByName: row.assigned_by_name,
    status: row.status,
    grade: row.grade,
    questionCount: row.question_count,
    assignedAt: row.assigned_at,
    submittedAt: row.submitted_at,
    departmentName: row.department_name || '',
  }));

  return json({ ok: true, tests });
}

async function getTestDetail(env, session, discordId, testId) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);
  const testRow = await env.DB.prepare('SELECT * FROM tests WHERE id = ?1 AND discord_id = ?2').bind(testId, discordId).first();
  if (!(await canManageTest(env, session, testRow))) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!testRow) return json({ ok: false, error: 'Test nenalezen.' }, 404);
  const questionRows = await getTestQuestionRows(env, testId);
  return json({ ok: true, test: testRecordFromRows(testRow, questionRows) });
}

async function deleteTestRecord(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const testId = String(body?.testId || '').trim();
  if (!discordId || !testId) return json({ ok: false, error: 'Chybí identifikace testu.' }, 400);

  const testRow = await env.DB.prepare('SELECT id FROM tests WHERE id = ?1 AND discord_id = ?2').bind(testId, discordId).first();
  if (!testRow) return json({ ok: false, error: 'Test nenalezen.' }, 404);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM test_questions WHERE test_id = ?1').bind(testId),
    env.DB.prepare('DELETE FROM tests WHERE id = ?1').bind(testId),
  ]);

  await logActivity(env, session, 'test.delete', discordId, { testId });
  return json({ ok: true });
}

async function bulkDeleteTests(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const items = Array.isArray(body?.items)
    ? body.items
        .map((item) => ({ discordId: String(item?.discordId || '').trim(), testId: String(item?.testId || '').trim() }))
        .filter((item) => item.discordId && item.testId)
        .slice(0, 200)
    : [];
  if (!items.length) return json({ ok: false, error: 'Nevybral jsi žádné testy.' }, 400);

  let deleted = 0;
  for (const { discordId, testId } of items) {
    const testRow = await env.DB.prepare('SELECT id FROM tests WHERE id = ?1 AND discord_id = ?2').bind(testId, discordId).first();
    if (!testRow) continue;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM test_questions WHERE test_id = ?1').bind(testId),
      env.DB.prepare('DELETE FROM tests WHERE id = ?1').bind(testId),
    ]);
    deleted += 1;
  }
  await logActivity(env, session, 'test.bulk_delete', `${deleted} testů`, { count: deleted });
  return json({ ok: true, deleted });
}

async function gradeTest(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const testId = String(body?.testId || '').trim();
  const grade = body?.grade === 'passed' || body?.grade === 'failed' ? body.grade : null;
  if (!discordId || !testId) return json({ ok: false, error: 'Chybí identifikace testu.' }, 400);

  const testRow = await env.DB.prepare('SELECT * FROM tests WHERE id = ?1 AND discord_id = ?2').bind(testId, discordId).first();
  if (!(await canManageTest(env, session, testRow))) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!testRow) return json({ ok: false, error: 'Test nenalezen.' }, 404);
  if (testRow.status !== 'submitted') return json({ ok: false, error: 'Test ještě nebyl odevzdán.' }, 400);

  const gradedAt = grade ? new Date().toISOString() : null;
  const gradedById = grade ? session.sub : null;
  const gradedByName = grade ? session.displayName : null;
  await env.DB.prepare('UPDATE tests SET grade = ?1, graded_at = ?2, graded_by_id = ?3, graded_by_name = ?4 WHERE id = ?5')
    .bind(grade, gradedAt, gradedById, gradedByName, testId).run();

  const updatedRow = { ...testRow, grade, graded_at: gradedAt, graded_by_id: gradedById, graded_by_name: gradedByName };
  const questionRows = await getTestQuestionRows(env, testId);
  await logActivity(env, session, 'test.grade', `${discordId} → ${grade || 'zrušeno'}`, { testId });
  return json({ ok: true, test: testRecordFromRows(updatedRow, questionRows) });
}

async function markTestQuestion(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const testId = String(body?.testId || '').trim();
  const questionId = String(body?.questionId || '').trim();
  const correct = body?.correct === true ? true : body?.correct === false ? false : null;
  if (!discordId || !testId || !questionId) return json({ ok: false, error: 'Chybí identifikace otázky.' }, 400);

  const testRow = await env.DB.prepare('SELECT * FROM tests WHERE id = ?1 AND discord_id = ?2').bind(testId, discordId).first();
  if (!(await canManageTest(env, session, testRow))) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!testRow) return json({ ok: false, error: 'Test nenalezen.' }, 404);

  const question = await env.DB.prepare('SELECT id FROM test_questions WHERE id = ?1 AND test_id = ?2').bind(questionId, testId).first();
  if (!question) return json({ ok: false, error: 'Otázka nenalezena.' }, 404);

  const markedCorrect = correct === true ? 1 : correct === false ? 0 : null;
  await env.DB.prepare('UPDATE test_questions SET marked_correct = ?1 WHERE id = ?2 AND test_id = ?3').bind(markedCorrect, questionId, testId).run();

  const questionRows = await getTestQuestionRows(env, testId);
  return json({ ok: true, test: testRecordFromRows(testRow, questionRows) });
}

async function listMyTests(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);
  const { results } = await env.DB.prepare(
    `SELECT t.id, t.assigned_by_name, t.status, t.grade, t.assigned_at, t.submitted_at, t.source_topics,
            COUNT(q.id) AS question_count,
            SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
            SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
     FROM tests t LEFT JOIN test_questions q ON q.test_id = t.id
     WHERE t.discord_id = ?1
     GROUP BY t.id
     ORDER BY t.assigned_at DESC`
  ).bind(session.sub).all();

  const tests = results.map((row) => ({
    id: row.id,
    assignedByName: row.assigned_by_name,
    status: row.status,
    grade: row.grade,
    questionCount: row.question_count,
    assignedAt: row.assigned_at,
    submittedAt: row.submitted_at,
    sourceTopics: JSON.parse(row.source_topics || '[]'),
    marked: row.marked || 0,
    correct: row.correct || 0,
    accuracy: row.marked > 0 ? Math.round((row.correct / row.marked) * 100) : null,
  }));

  return json({ ok: true, tests });
}

// Wave 4: personal per-topic weak spots, based only on this user's own
// graded test-question history — a genuine "what should I review" signal,
// not a ranking against anyone else.
async function getMyWeakTopics(env, session) {
  if (!env.DB) return json({ ok: true, topics: [] });
  const { results } = await env.DB.prepare(
    `SELECT q.topic_id AS topicId,
            SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
            SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
     FROM test_questions q JOIN tests t ON t.id = q.test_id
     WHERE t.discord_id = ?1 AND q.marked_correct IS NOT NULL AND q.topic_id IS NOT NULL
     GROUP BY q.topic_id
     HAVING marked >= 2
     ORDER BY (CAST(correct AS REAL) / marked) ASC
     LIMIT 5`
  ).bind(session.sub).all();

  const sectionTitles = new Map((await loadQuestionSections(env)).map((section) => [section.id, section.title]));
  const topics = results.map((row) => ({
    topicId: row.topicId,
    sectionTitle: sectionTitles.get(row.topicId) || undefined,
    marked: row.marked,
    correct: row.correct,
    accuracy: Math.round((row.correct / row.marked) * 100),
  }));

  return json({ ok: true, topics });
}

// Wave 4: this user's own test accuracy per season, reconstructed from test
// timestamps against each season's [startedAt, endedAt) window — works even
// for seasons where they didn't place in the top-20 snapshot.
async function getMySeasonTrend(env, session) {
  if (!env.DB || !env.USER_DATA) return json({ ok: true, seasons: [] });

  const windows = [];
  const current = await getCurrentSeason(env);
  if (current) windows.push({ number: current.number, startedAt: current.startedAt, endedAt: null });

  let cursor;
  do {
    const page = await env.USER_DATA.list({ prefix: 'season:archive:', cursor });
    for (const key of page.keys) {
      const record = await env.USER_DATA.get(key.name, 'json');
      if (record) windows.push({ number: record.number, startedAt: record.startedAt, endedAt: record.endedAt });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  windows.sort((a, b) => b.number - a.number);

  const seasons = [];
  for (const w of windows) {
    const row = w.endedAt
      ? await env.DB.prepare(
          `SELECT SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
                  SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
           FROM test_questions q JOIN tests t ON t.id = q.test_id
           WHERE t.discord_id = ?1 AND t.assigned_at >= ?2 AND t.assigned_at < ?3`
        ).bind(session.sub, w.startedAt, w.endedAt).first()
      : await env.DB.prepare(
          `SELECT SUM(CASE WHEN q.marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
                  SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
           FROM test_questions q JOIN tests t ON t.id = q.test_id
           WHERE t.discord_id = ?1 AND t.assigned_at >= ?2`
        ).bind(session.sub, w.startedAt).first();
    const marked = row?.marked || 0;
    const correct = row?.correct || 0;
    if (marked === 0) continue;
    seasons.push({ number: w.number, current: !w.endedAt, marked, correct, accuracy: Math.round((correct / marked) * 100) });
  }

  return json({ ok: true, seasons });
}

// Wave 4: "where people get things wrong most" — a content-quality signal
// for whoever maintains the material, not a leaderboard. Sorted worst
// accuracy first; a minimum sample size keeps a single unlucky answer from
// making a topic look broken.
const TOPIC_ACCURACY_MIN_MARKED = 3;
async function getTopicAccuracyReport(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: true, topics: [] });
  const { results } = await env.DB.prepare(
    `SELECT topic_id AS topicId,
            SUM(CASE WHEN marked_correct IS NOT NULL THEN 1 ELSE 0 END) AS marked,
            SUM(CASE WHEN marked_correct = 1 THEN 1 ELSE 0 END) AS correct
     FROM test_questions
     WHERE marked_correct IS NOT NULL AND topic_id IS NOT NULL
     GROUP BY topic_id
     HAVING marked >= ?1
     ORDER BY (CAST(correct AS REAL) / marked) ASC`
  ).bind(TOPIC_ACCURACY_MIN_MARKED).all();

  const sectionTitles = new Map((await loadQuestionSections(env)).map((section) => [section.id, section.title]));
  const topics = results.map((row) => ({
    topicId: row.topicId,
    sectionTitle: sectionTitles.get(row.topicId) || undefined,
    marked: row.marked,
    correct: row.correct,
    accuracy: Math.round((row.correct / row.marked) * 100),
  }));

  return json({ ok: true, minMarked: TOPIC_ACCURACY_MIN_MARKED, topics });
}

async function getMyTest(env, session, testId) {
  if (!env.DB) return json({ ok: false, error: 'Testovací systém zatím není na serveru nastavený.' }, 503);
  const testRow = await env.DB.prepare('SELECT * FROM tests WHERE id = ?1 AND discord_id = ?2').bind(testId, session.sub).first();
  if (!testRow) return json({ ok: false, error: 'Test nenalezen.' }, 404);
  const questionRows = await getTestQuestionRows(env, testId);
  const record = testRecordFromRows(testRow, questionRows);
  return json({
    ok: true,
    test: {
      ...record,
      questions: record.questions.map((q) => ({
        id: q.id,
        type: q.type === 'scenario' ? 'scenario' : 'question',
        text: q.text,
        scenarioTitle: q.scenarioTitle,
        markedCorrect: q.markedCorrect ?? null,
      })),
    },
  });
}

const CONTENT_MAX_LENGTH = 40000;
const CONTENT_HISTORY_KEEP = 20;

function isValidContentTarget(target) {
  return target === 'field:simple' || /^msg:\d{1,4}$/.test(target);
}

async function loadContentOverrides(env) {
  if (!env.DB) return [];
  try {
    const { results } = await env.DB.prepare('SELECT topic_id, target, value FROM content_overrides').all();
    return results || [];
  } catch (error) {
    console.error('content overrides load failed:', error?.message || error);
    return [];
  }
}

function findContentTarget(data, topicId, target) {
  for (const category of data.categories || []) {
    for (const topic of category.topics || []) {
      if (topic.id !== topicId) continue;
      if (target === 'field:simple') return { topic, original: topic.simple };
      const message = topic.messages?.[Number(target.slice(4))];
      if (!message || message.kind === 'image' || typeof message.content !== 'string') return null;
      return { topic, message, original: message.content };
    }
  }
  return null;
}

function applyContentOverrides(data, overrides, markEdited) {
  for (const override of overrides) {
    if (!isValidContentTarget(override.target)) continue;
    const found = findContentTarget(data, override.topic_id, override.target);
    if (!found) continue;
    if (override.target === 'field:simple') {
      found.topic.simple = override.value;
      if (markEdited) found.topic.simpleEdited = true;
    } else {
      found.message.content = override.value;
      if (markEdited) found.message.edited = true;
    }
  }
}

async function readOriginalData(request, env) {
  const response = await env.ASSETS.fetch(new Request(new URL('/data.js', request.url)));
  const raw = await response.text();
  return JSON.parse(raw.replace(/^window\.EMS_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
}

async function readContentTarget(request, env, body) {
  const topicId = String(body?.topicId || '').slice(0, 200).trim();
  const target = String(body?.target || '');
  if (!topicId || !isValidContentTarget(target)) return { error: json({ ok: false, error: 'Neplatný cíl úpravy.' }, 400) };
  let data;
  try {
    data = await readOriginalData(request, env);
  } catch (error) {
    console.error('content original read failed:', error?.message || error);
    return { error: json({ ok: false, error: 'Nepodařilo se načíst původní obsah.' }, 500) };
  }
  const found = findContentTarget(data, topicId, target);
  if (!found) return { error: json({ ok: false, error: 'Tento blok už neexistuje.' }, 404) };
  return { topicId, target, found };
}

async function recordContentHistory(env, session, topicId, target, action, value) {
  await env.DB.prepare(
    'INSERT INTO content_history (topic_id, target, action, value, updated_by_id, updated_by_name, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
  ).bind(topicId, target, action, value, session.sub, session.displayName || null, new Date().toISOString()).run();
  await env.DB.prepare(
    'DELETE FROM content_history WHERE topic_id = ?1 AND target = ?2 AND id NOT IN (SELECT id FROM content_history WHERE topic_id = ?1 AND target = ?2 ORDER BY id DESC LIMIT ?3)'
  ).bind(topicId, target, CONTENT_HISTORY_KEEP).run();
}

async function saveContentOverride(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  if (typeof body?.value !== 'string') return json({ ok: false, error: 'Chybí text.' }, 400);
  const value = body.value.replace(/\r\n/g, '\n').trim();
  if (!value) return json({ ok: false, error: 'Text nesmí být prázdný.' }, 400);
  if (value.length > CONTENT_MAX_LENGTH) return json({ ok: false, error: `Text je moc dlouhý (max ${CONTENT_MAX_LENGTH} znaků).` }, 400);

  const resolved = await readContentTarget(request, env, body);
  if (resolved.error) return resolved.error;
  const { topicId, target, found } = resolved;
  const label = `${found.topic.title} (${target})`;

  if (value === String(found.original).trim()) {
    await env.DB.prepare('DELETE FROM content_overrides WHERE topic_id = ?1 AND target = ?2').bind(topicId, target).run();
    await recordContentHistory(env, session, topicId, target, 'revert', '');
    await logActivity(env, session, 'content.revert', label, { topicId, target });
    return json({ ok: true, reverted: true, original: found.original });
  }

  await env.DB.prepare(
    `INSERT INTO content_overrides (topic_id, target, value, updated_by_id, updated_by_name, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(topic_id, target) DO UPDATE SET value = ?3, updated_by_id = ?4, updated_by_name = ?5, updated_at = ?6`
  ).bind(topicId, target, value, session.sub, session.displayName || null, new Date().toISOString()).run();
  await recordContentHistory(env, session, topicId, target, 'save', value);
  await logActivity(env, session, 'content.save', label, { topicId, target });
  return json({ ok: true, reverted: false, value });
}

async function revertContentOverride(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const resolved = await readContentTarget(request, env, body);
  if (resolved.error) return resolved.error;
  const { topicId, target, found } = resolved;
  await env.DB.prepare('DELETE FROM content_overrides WHERE topic_id = ?1 AND target = ?2').bind(topicId, target).run();
  await recordContentHistory(env, session, topicId, target, 'revert', '');
  await logActivity(env, session, 'content.revert', `${found.topic.title} (${target})`, { topicId, target });
  return json({ ok: true, original: found.original });
}

async function getContentHistory(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const url = new URL(request.url);
  const resolved = await readContentTarget(request, env, { topicId: url.searchParams.get('topicId'), target: url.searchParams.get('target') });
  if (resolved.error) return resolved.error;
  const { topicId, target, found } = resolved;
  const { results } = await env.DB.prepare(
    'SELECT id, action, value, updated_by_name, updated_at FROM content_history WHERE topic_id = ?1 AND target = ?2 ORDER BY id DESC LIMIT ?3'
  ).bind(topicId, target, CONTENT_HISTORY_KEEP).all();
  return json({
    ok: true,
    original: found.original,
    entries: (results || []).map((row) => ({ id: row.id, action: row.action, value: row.value, by: row.updated_by_name || '', at: row.updated_at })),
  });
}

// ---------- staff roster: auto-synced from Discord nicknames ----------
// A nickname like "[EMT] Benjamin Walker" assigns the person the first
// unused number within that tag's pool (EMT-1, EMT-2, ...). Once assigned,
// a number is kept for as long as the person keeps that tag — it is never
// reshuffled to "fill gaps" left by someone who moved on or left; a freed
// number just becomes available for the next new person in that tag.
// What the web shows as a person's name: their Discord nickname without the
// "[EMT]" callsign prefix — "Jan Novák", not "[EMT] Jan Novák".
function nameFromNick(nick, fallback) {
  const name = String(nick || '').replace(/^\[[^\]]*\]\s*/, '').trim();
  return name || String(fallback || '').trim() || 'Discord uživatel';
}

function parseRosterNick(nick) {
  if (!nick) return null;
  const match = String(nick).match(/^\[([^\]]+)\]\s*(.+)$/);
  if (!match) return null;
  const tag = match[1].trim();
  const name = match[2].trim();
  if (!tag || !name) return null;
  return { tag, name };
}

async function loadRosterPositions(env) {
  if (!env.DB) return [];
  try {
    const { results } = await env.DB.prepare('SELECT id, name, tag, sort_order FROM roster_positions ORDER BY sort_order ASC, name ASC').all();
    return results || [];
  } catch (error) {
    console.error('roster positions load failed:', error?.message || error);
    return [];
  }
}

async function loadRosterDepartments(env) {
  if (!env.DB) return [];
  try {
    const { results } = await env.DB.prepare('SELECT id, name, sort_order FROM roster_departments ORDER BY sort_order ASC, name ASC').all();
    return results || [];
  } catch (error) {
    console.error('roster departments load failed:', error?.message || error);
    return [];
  }
}

// Tags retired by the 2026-11 position restructure → their new tag. Only used
// while a nickname still carries the old tag (e.g. the bot could not rename
// someone above its role), so the nightly resync neither drops nor demotes them.
// AP is not here: it still exists (old AP people became SP).
const RETIRED_TAG_ALIASES = { director: 'Angel', deputy: 'Angel', head: 'Angel', md: 'AP', amt: 'PM', spm: 'LPM' };

async function canonicalRosterTag(env, rawTag) {
  const positions = await loadRosterPositions(env);
  const find = (tag) => positions.find((position) => position.tag.toLowerCase() === String(tag).toLowerCase());
  const match = find(rawTag) || (RETIRED_TAG_ALIASES[String(rawTag).toLowerCase()] ? find(RETIRED_TAG_ALIASES[String(rawTag).toLowerCase()]) : null);
  return match ? match.tag : null;
}

async function nextRosterNumber(env, tag, excludeDiscordId) {
  const { results } = await env.DB.prepare('SELECT discord_id, number FROM roster_members WHERE tag = ?1 AND active = 1').bind(tag).all();
  const used = new Set((results || []).filter((row) => row.discord_id !== excludeDiscordId).map((row) => row.number));
  let candidate = 1;
  while (used.has(candidate)) candidate += 1;
  return candidate;
}

async function syncRosterMember(env, discordId, nick, fallbackName, discordUsername) {
  if (!env.DB) return;
  const parsed = parseRosterNick(nick);
  if (!parsed) return;
  const canonicalTag = await canonicalRosterTag(env, parsed.tag);
  if (!canonicalTag) return;
  const nowIso = new Date().toISOString();
  const username = discordUsername || '';
  const existing = await env.DB.prepare('SELECT tag, number, full_name, active FROM roster_members WHERE discord_id = ?1').bind(discordId).first();
  // Someone returning after being deactivated only gets their old number back
  // if nobody else was given it in the meantime — freed numbers are reused.
  const numberTakenByOther = existing && !existing.active && existing.tag === canonicalTag
    ? await env.DB.prepare('SELECT discord_id FROM roster_members WHERE tag = ?1 AND number = ?2 AND active = 1 AND discord_id != ?3')
      .bind(canonicalTag, existing.number, discordId).first()
    : null;
  if (existing && existing.tag === canonicalTag && !numberTakenByOther) {
    await env.DB.prepare('UPDATE roster_members SET full_name = ?2, discord_username = ?3, active = 1, updated_at = ?4 WHERE discord_id = ?1')
      .bind(discordId, parsed.name || fallbackName, username, nowIso).run();
    if (existing.full_name !== (parsed.name || fallbackName) || !existing.active) await syncDiscordRoles(env, [discordId]);
    return;
  }
  const number = await nextRosterNumber(env, canonicalTag, discordId);
  await env.DB.prepare(
    `INSERT INTO roster_members (discord_id, tag, number, full_name, discord_username, active, assigned_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?6)
     ON CONFLICT(discord_id) DO UPDATE SET tag = ?2, number = ?3, full_name = ?4, discord_username = ?5, active = 1, updated_at = ?6`
  ).bind(discordId, canonicalTag, number, parsed.name || fallbackName, username, nowIso).run();
  // New to the roster or a different rank (renamed on Discord by hand).
  await syncDiscordRoles(env, [discordId]);
}

async function getRoster(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const [positions, departments] = await Promise.all([loadRosterPositions(env), loadRosterDepartments(env)]);
  const departmentById = new Map(departments.map((department) => [department.id, department.name]));
  const [{ results }, { results: deptRows }] = await Promise.all([
    env.DB.prepare(
      'SELECT discord_id, tag, number, full_name, phone, discord_username, updated_at FROM roster_members WHERE active = 1 ORDER BY tag ASC, number ASC'
    ).all(),
    env.DB.prepare('SELECT discord_id, department_id, is_chief FROM roster_member_departments').all(),
  ]);
  const departmentsByMember = new Map();
  for (const row of (deptRows || [])) {
    const list = departmentsByMember.get(row.discord_id) || [];
    list.push({ id: row.department_id, name: departmentById.get(row.department_id) || row.department_id, isChief: Boolean(row.is_chief) });
    departmentsByMember.set(row.discord_id, list);
  }
  const absentUntil = await activeLeaveMap(env);
  const msuCertified = await msuCertifiedIds(env);
  const discipline = isAdmin(session) ? await disciplineCounts(env) : null;
  // admins see who is suspended right now and until when
  const suspendedUntil = new Map();
  if (isAdmin(session)) {
    try {
      const nowIso = new Date().toISOString();
      const { results: suspRows } = await env.DB.prepare('SELECT discord_id, ends_at FROM suspensions WHERE lifted_at IS NULL AND starts_at <= ?1 AND (ends_at IS NULL OR ends_at > ?1)').bind(nowIso).all();
      for (const row of (suspRows || [])) suspendedUntil.set(row.discord_id, row.ends_at || 'indefinite');
    } catch { /* before the migration */ }
  }
  // valid department permissions ("Oprávnění") shown next to people
  const permissionsByMember = new Map();
  try {
    const { results: grantRows } = await env.DB.prepare(
      `SELECT g.discord_id, p.name, g.department_id, g.expires_at FROM department_permission_grants g
       JOIN department_permissions p ON p.id = g.permission_id
       WHERE g.expires_at IS NULL OR g.expires_at > ?1 ORDER BY p.sort_order ASC, p.name ASC`
    ).bind(new Date().toISOString()).all();
    for (const row of (grantRows || [])) {
      const list = permissionsByMember.get(row.discord_id) || [];
      list.push({ name: row.name, department: departmentById.get(row.department_id) || '', expiresAt: row.expires_at || null });
      permissionsByMember.set(row.discord_id, list);
    }
  } catch (error) {
    console.error('roster permissions failed:', error?.message || error);
  }
  const tagOrder = new Map();
  positions.forEach((position) => { if (!tagOrder.has(position.tag)) tagOrder.set(position.tag, position.sort_order); });
  const tags = [...tagOrder.entries()].sort((a, b) => a[1] - b[1]).map(([tag]) => tag);
  const members = (results || []).map((row) => ({
    discordId: row.discord_id,
    tag: row.tag,
    number: row.number,
    callsign: `${row.tag}-${row.number}`,
    fullName: row.full_name,
    phone: row.phone || '',
    discordUsername: row.discord_username || '',
    departments: (departmentsByMember.get(row.discord_id) || []).sort((a, b) => (b.isChief - a.isChief) || a.name.localeCompare(b.name, 'cs')),
    isYou: row.discord_id === session.sub,
    updatedAt: row.updated_at,
    absentUntil: absentUntil.get(row.discord_id) || null,
    msu: msuCertified.has(row.discord_id),
    permissions: permissionsByMember.get(row.discord_id) || [],
    ...(discipline ? { discipline: discipline.get(row.discord_id) || emptyDisciplineCounts(), suspendedUntil: suspendedUntil.get(row.discord_id) || null } : {}),
  }));
  return json({
    ok: true,
    tags,
    members,
    positions: positions.map((position) => ({ id: position.id, name: position.name, tag: position.tag, order: position.sort_order })),
    departments: departments.map((department) => ({ id: department.id, name: department.name, order: department.sort_order })),
  });
}

async function updateRosterSelf(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const row = await env.DB.prepare('SELECT discord_id FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  if (!row) return json({ ok: false, error: 'Nemáš v seznamu zaměstnanců přiřazenou volačku.' }, 404);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const phone = String(body?.phone || '').slice(0, 40).trim();
  await env.DB.prepare('UPDATE roster_members SET phone = ?2, updated_at = ?3 WHERE discord_id = ?1')
    .bind(session.sub, phone, new Date().toISOString()).run();
  return json({ ok: true });
}

async function overrideRosterMember(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const fullName = String(body?.fullName || '').slice(0, 120).trim();
  const rawTag = String(body?.tag || '').trim();
  if (!discordId || !fullName || !rawTag) return json({ ok: false, error: 'Vyplň Discord ID, jméno a hodnost.' }, 400);
  const canonicalTag = await canonicalRosterTag(env, rawTag);
  if (!canonicalTag) return json({ ok: false, error: 'Neznámá hodnost — nejdřív ji přidej do seznamu hodností.' }, 400);
  let number = Number(body?.number);
  if (!Number.isInteger(number) || number < 1) number = null;
  if (number) {
    const clash = await env.DB.prepare('SELECT discord_id FROM roster_members WHERE tag = ?1 AND number = ?2 AND active = 1 AND discord_id != ?3')
      .bind(canonicalTag, number, discordId).first();
    if (clash) return json({ ok: false, error: `Volačku ${canonicalTag}-${number} už má někdo jiný.` }, 409);
  } else {
    number = await nextRosterNumber(env, canonicalTag, discordId);
  }

  // The roster mirrors Discord nicknames (login + nightly sync), so a manual
  // fix is pushed to Discord first — otherwise the next sync would undo it.
  // If Discord refuses, nothing is saved unless the admin opts to save the
  // roster only (skipDiscord) and rename the member by hand.
  const skipDiscord = body?.skipDiscord === true;
  const nick = `[${canonicalTag}] ${fullName}`;
  if (!skipDiscord) {
    if (nick.length > DISCORD_NICK_MAX) return json({ ok: false, discordFailed: true, error: `Přezdívka „${nick}“ by měla přes ${DISCORD_NICK_MAX} znaků, což Discord nedovolí.` }, 400);
    const renamed = await setDiscordNickname(env, discordId, nick);
    if (!renamed.ok) return json({ ok: false, discordFailed: true, error: renamed.error }, 502);
  }

  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO roster_members (discord_id, tag, number, full_name, active, assigned_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, 1, ?5, ?5)
     ON CONFLICT(discord_id) DO UPDATE SET tag = ?2, number = ?3, full_name = ?4, active = 1, updated_at = ?5`
  ).bind(discordId, canonicalTag, number, fullName, nowIso).run();
  await syncDiscordRoles(env, [discordId]);
  await logActivity(env, session, 'roster.override', `${fullName} → ${canonicalTag}-${number}`, { discordId, nick: skipDiscord ? null : nick });
  return json({ ok: true, callsign: `${canonicalTag}-${number}`, nick: skipDiscord ? null : nick, discordUpdated: !skipDiscord });
}

async function listRosterPositions(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const positions = await loadRosterPositions(env);
  return json({ ok: true, positions: positions.map((position) => ({ id: position.id, name: position.name, tag: position.tag, order: position.sort_order })) });
}

async function saveRosterPosition(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const name = String(body?.name || '').slice(0, 80).trim();
  const tag = String(body?.tag || '').slice(0, 24).trim();
  if (!name || !tag) return json({ ok: false, error: 'Vyplň název i volačku.' }, 400);
  let order = Number(body?.order);
  if (!Number.isFinite(order)) {
    const max = await env.DB.prepare('SELECT MAX(sort_order) AS m FROM roster_positions').first();
    order = (max?.m || 0) + 10;
  }
  const id = body?.id ? String(body.id) : crypto.randomUUID();
  const nowIso = new Date().toISOString();
  if (body?.id) {
    await env.DB.prepare('UPDATE roster_positions SET name = ?2, tag = ?3, sort_order = ?4 WHERE id = ?1').bind(id, name, tag, order).run();
  } else {
    await env.DB.prepare('INSERT INTO roster_positions (id, name, tag, sort_order, created_at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(id, name, tag, order, nowIso).run();
  }
  await logActivity(env, session, 'roster.position_save', `${name} (${tag})`, null);
  return json({ ok: true, id });
}

async function deleteRosterPosition(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí ID hodnosti.' }, 400);
  const row = await env.DB.prepare('SELECT name, tag FROM roster_positions WHERE id = ?1').bind(id).first();
  await env.DB.prepare('DELETE FROM roster_positions WHERE id = ?1').bind(id).run();
  if (row) await logActivity(env, session, 'roster.position_delete', `${row.name} (${row.tag})`, null);
  return json({ ok: true });
}

async function assignRosterDepartment(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const departmentId = String(body?.departmentId || '').trim();
  if (!discordId || !departmentId) return json({ ok: false, error: 'Chybí Discord ID nebo oddělení.' }, 400);
  // A department's own Chief may assign/unassign members of just that
  // department (canEditDepartment already covers isAdmin too); granting
  // or revoking Chief status itself stays admin-only, checked below.
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const isChief = Boolean(body?.isChief);
  if (isChief && !isAdmin(session)) return json({ ok: false, error: 'Nastavit Chiefa smí jen správce.' }, 403);
  const member = await env.DB.prepare('SELECT discord_id, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(discordId).first();
  if (!member) return json({ ok: false, error: 'Tenhle člověk zatím nemá volačku — nejdřív mu ji přiřaď.' }, 404);
  const department = await env.DB.prepare('SELECT id, name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 400);

  const already = await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first();
  await upsertMemberDepartment(env, discordId, departmentId, isChief);
  if (!already) await welcomeDepartmentMember(env, session, department, discordId, 'přidáním do oddělení');

  await logActivity(env, session, 'roster.department_assign',
    `${member.full_name} → ${department.name}${isChief ? ' (Chief)' : ''}`, { discordId, departmentId });
  return json({ ok: true, departmentId, departmentName: department.name, isChief });
}

// Shared by assignRosterDepartment and the accreditation-approval flow below —
// both ultimately just want "make this person a (possibly chief) member of
// this department", the only difference is who's allowed to call it and why.
async function upsertMemberDepartment(env, discordId, departmentId, isChief) {
  const nowIso = new Date().toISOString();
  // A new Chief replaces the old one, whose Chief role then has to go too.
  const { results: previousChiefs } = isChief
    ? await env.DB.prepare('SELECT discord_id FROM roster_member_departments WHERE department_id = ?1 AND is_chief = 1 AND discord_id != ?2').bind(departmentId, discordId).all()
    : { results: [] };
  if (isChief) {
    await env.DB.prepare('UPDATE roster_member_departments SET is_chief = 0 WHERE department_id = ?1 AND discord_id != ?2')
      .bind(departmentId, discordId).run();
  }
  await env.DB.prepare(
    `INSERT INTO roster_member_departments (discord_id, department_id, is_chief, assigned_at)
     VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(discord_id, department_id) DO UPDATE SET is_chief = MAX(is_chief, ?3)`
  ).bind(discordId, departmentId, isChief ? 1 : 0, nowIso).run();
  await syncDiscordRoles(env, [discordId, ...(previousChiefs || []).map((row) => row.discord_id)]);
}

async function removeRosterDepartment(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const departmentId = String(body?.departmentId || '').trim();
  if (!discordId || !departmentId) return json({ ok: false, error: 'Chybí Discord ID nebo oddělení.' }, 400);
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const [member, department] = await Promise.all([
    env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(discordId).first(),
    env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first(),
  ]);
  await env.DB.prepare('DELETE FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).run();
  await syncDiscordRoles(env, [discordId]);
  await logActivity(env, session, 'roster.department_remove',
    `${member?.full_name || discordId} ⟵ ${department?.name || departmentId}`, { discordId, departmentId });
  return json({ ok: true });
}

// The Discord part of "Ukončit u EMS": the web-access role on the access server, every role the
// web manages on the notification server and our callsign nickname there. Also used by the
// server reset (server-reset.js), for everyone at once.
async function offboardDiscord(env, discordId, member) {
  const discord = { access: null, notify: null };
  const live = await fetchLiveGuildMember(env, discordId);
  const liveRoles = live.status === 'ok' ? (live.member.roles || []).map(String) : [];
  const token = botToken(env);
  // 1) access server: the web-access role
  const requiredRole = String(env.DISCORD_REQUIRED_ROLE_ID || '').trim();
  if (!token) discord.access = { ok: false, error: 'Discord bot není nastavený — roli pro přístup odeber ručně.' };
  else if (!requiredRole) discord.access = { ok: true, skipped: true };
  else if (live.status === 'gone') discord.access = { ok: true, note: 'Na serveru už není.' };
  else if (live.status === 'ok' && !liveRoles.includes(requiredRole)) discord.access = { ok: true, note: 'Roli pro přístup už neměl/a.' };
  else {
    const removed = await changeMemberRole(env, env.DISCORD_GUILD_ID.trim(), discordId, requiredRole, false);
    discord.access = removed.ok ? { ok: true } : { ok: false, error: removed.error };
  }

  // 2) notification server: every role the web manages + the callsign nickname
  if (token) {
    const config = await loadBotConfig(env);
    const guildId = notifyGuildId(env, config);
    const targets = await roleSyncTargets(env, config);
    try {
      const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordId)}`, { headers: { Authorization: `Bot ${token}` } });
      if (response.status === 404) discord.notify = { ok: true, note: 'Na oznamovacím serveru není.' };
      else if (!response.ok) discord.notify = { ok: false, error: `Údaje se nepodařilo načíst z Discordu (chyba ${response.status}).` };
      else {
        const notifyMember = await response.json();
        const toRemove = (notifyMember.roles || []).map(String).filter((roleId) => targets.managed.has(roleId));
        let removedCount = 0;
        let error = null;
        for (const roleId of toRemove) {
          const result = await changeMemberRole(env, guildId, discordId, roleId, false);
          if (result.ok) removedCount += 1; else { error = result.error; break; }
        }
        const ourNick = String(notifyMember.nick || '').startsWith(`[${member.tag}-${member.number}]`);
        if (!error && ourNick) {
          const reset = await setNotifyNick(env, guildId, discordId, null);
          if (!reset.ok) error = reset.error;
        }
        discord.notify = error ? { ok: false, error, removed: removedCount } : { ok: true, removed: removedCount, nickReset: ourNick };
      }
    } catch (error) {
      console.error('offboard notify server failed:', error?.message || error);
      discord.notify = { ok: false, error: 'Discord teď neodpovídá.' };
    }
  }

  return discord;
}

// ---------- "Ukončit u EMS": one click when someone leaves ----------
// Takes away the web-access role on the access server (granting it stays
// manual), every role the web manages on the notification server plus the
// callsign nickname there, and clears them out of departments, vehicles,
// upcoming events and open requests. History (records, leaves, tests) stays.
async function offboardRosterMember(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const reason = String(body?.reason || '').slice(0, 500).trim();
  if (!discordId) return json({ ok: false, error: 'Chybí Discord ID.' }, 400);
  if (discordId === session.sub) return json({ ok: false, error: 'Sám sebe ukončit nemůžeš.' }, 400);
  const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(discordId).first();
  if (!member) return json({ ok: false, error: 'Tenhle člověk už mezi zaměstnanci není.' }, 404);

  // An admin can't remove another admin — that's for a super admin.
  const live = await fetchLiveGuildMember(env, discordId);
  const liveRoles = live.status === 'ok' ? (live.member.roles || []).map(String) : [];
  if (!isSuperAdmin(session) && (liveRoles.includes(ALL_ACCESS_ROLE) || liveRoles.includes(SUPER_ADMIN_ROLE))) {
    return json({ ok: false, error: 'Správce nebo super admina může ukončit jen super admin.' }, 403);
  }

  const discord = await offboardDiscord(env, discordId, member);

  // 3) the web
  const nowIso = new Date().toISOString();
  const { results: openPromotions } = await env.DB.prepare('SELECT id FROM promotion_requests WHERE discord_id = ?1 AND executed_at IS NULL').bind(discordId).all();
  await env.DB.batch([
    env.DB.prepare('UPDATE roster_members SET active = 0, updated_at = ?2 WHERE discord_id = ?1').bind(discordId, nowIso),
    env.DB.prepare('DELETE FROM roster_member_departments WHERE discord_id = ?1').bind(discordId),
    env.DB.prepare("DELETE FROM vehicle_assignments WHERE scope = 'person' AND ref = ?1").bind(discordId),
    env.DB.prepare('DELETE FROM calendar_signups WHERE discord_id = ?1 AND event_id IN (SELECT id FROM calendar_events WHERE starts_at > ?2)').bind(discordId, nowIso),
    env.DB.prepare("UPDATE department_accreditation_requests SET status = 'rejected', decided_at = ?2, decided_by_id = ?3, decided_by_name = ?4 WHERE discord_id = ?1 AND status = 'pending'").bind(discordId, nowIso, session.sub, session.displayName || null),
    ...(openPromotions || []).flatMap((row) => [
      env.DB.prepare('DELETE FROM promotion_votes WHERE request_id = ?1').bind(row.id),
      env.DB.prepare('DELETE FROM promotion_requests WHERE id = ?1').bind(row.id),
    ]),
  ]);
  await logActivity(env, session, 'roster.offboard', `${member.tag}-${member.number} ${member.full_name}${reason ? ` — ${reason}` : ''}`, { discordId, discord });
  return json({ ok: true, name: member.full_name, discord });
}

async function listRosterDepartments(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const departments = await loadRosterDepartments(env);
  return json({ ok: true, departments: departments.map((department) => ({ id: department.id, name: department.name, order: department.sort_order })) });
}

async function saveRosterDepartment(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const name = String(body?.name || '').slice(0, 80).trim();
  if (!name) return json({ ok: false, error: 'Vyplň název oddělení.' }, 400);
  let order = Number(body?.order);
  if (!Number.isFinite(order)) {
    const max = await env.DB.prepare('SELECT MAX(sort_order) AS m FROM roster_departments').first();
    order = (max?.m || 0) + 10;
  }
  const id = body?.id ? String(body.id) : crypto.randomUUID();
  const nowIso = new Date().toISOString();
  if (body?.id) {
    await env.DB.prepare('UPDATE roster_departments SET name = ?2, sort_order = ?3 WHERE id = ?1').bind(id, name, order).run();
  } else {
    await env.DB.prepare('INSERT INTO roster_departments (id, name, sort_order, created_at) VALUES (?1, ?2, ?3, ?4)').bind(id, name, order, nowIso).run();
    await seedDefaultDepartmentSections(env, id);
  }
  await logActivity(env, session, 'roster.department_save', name, null);
  return json({ ok: true, id });
}

async function deleteRosterDepartment(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí ID oddělení.' }, 400);
  const row = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(id).first();
  // Death records are official documents — they never disappear as a side
  // effect of deleting the department that wrote them.
  const cases = await env.DB.prepare('SELECT COUNT(*) AS n FROM coroner_cases WHERE department_id = ?1').bind(id).first();
  if (cases?.n) return json({ ok: false, error: `Oddělení má ${cases.n} záznamů o úmrtí — nejdřív je smaž (admin u každého případu), pak půjde smazat i oddělení.` }, 400);
  const { results: attachmentRows } = await env.DB.prepare('SELECT r2_key FROM department_section_attachments WHERE department_id = ?1').bind(id).all();
  const { results: uniformImageRows } = await env.DB.prepare('SELECT i.r2_key FROM uniform_images i JOIN uniforms u ON u.id = i.uniform_id WHERE u.department_id = ?1').bind(id).all();
  const formerMembers = await dropDepartmentRoles(env, id);
  // Everything that only exists for this department goes with it — nothing
  // else can reach these rows (or the R2 files) once the department is gone.
  await env.DB.batch([
    env.DB.prepare('DELETE FROM roster_departments WHERE id = ?1').bind(id),
    env.DB.prepare('DELETE FROM roster_member_departments WHERE department_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM department_sections WHERE department_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM department_section_history WHERE department_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM department_section_attachments WHERE department_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM department_postings WHERE department_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM department_ranks WHERE department_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM department_accreditation_requests WHERE department_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM uniform_images WHERE uniform_id IN (SELECT id FROM uniforms WHERE department_id = ?1)').bind(id),
    env.DB.prepare('DELETE FROM uniforms WHERE department_id = ?1').bind(id),
  ]);
  if (env.DEPT_FILES) {
    for (const file of attachmentRows || []) await env.DEPT_FILES.delete(file.r2_key).catch(() => {});
    // a copied uniform elsewhere can share the same photo — delete only files nothing uses any more
    for (const file of uniformImageRows || []) await deleteUniformObject(env, file.r2_key);
  }
  // Anyone left without a department also loses the divider line.
  if (formerMembers?.length) await syncDiscordRoles(env, formerMembers.slice(0, 8));
  if (row) await logActivity(env, session, 'roster.department_delete', row.name, null);
  return json({ ok: true });
}

// Superadmin diagnostic for the Discord bot: can it list the server members
// (needed for promotion votes and the roster sync) and rename someone
// (needed for promotions and the first-login form)? The rename is a round
// trip — a temporary " (test)" nickname, immediately restored.
async function testDiscordBot(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  if (!discordId) return json({ ok: false, error: 'Vyber, komu se má přezdívka na zkoušku změnit.' }, 400);
  if (discordId === session.sub) return json({ ok: false, error: 'Vyber někoho jiného než sebe.' }, 400);

  const steps = [];
  const members = await fetchAllGuildMembers(env);
  steps.push({ label: 'Načtení seznamu členů serveru', ok: members !== null, detail: members ? `${members.length} členů` : 'Bot nemá token nebo oprávnění „Server Members Intent“.' });

  const live = await fetchLiveGuildMember(env, discordId);
  if (live.status !== 'ok') {
    steps.push({ label: 'Načtení vybraného člena', ok: false, detail: live.status === 'gone' ? 'Na serveru už není.' : 'Discord neodpověděl.' });
    return json({ ok: false, steps });
  }
  const original = live.member.nick || null;
  const base = original || live.member.user?.global_name || live.member.user?.username || 'Test';
  const testNick = `${base.slice(0, DISCORD_NICK_MAX - 7)} (test)`;
  steps.push({ label: 'Načtení vybraného člena', ok: true, detail: original ? `Přezdívka: ${original}` : 'Nemá přezdívku (zobrazuje se jménem účtu).' });

  const changed = await setDiscordNickname(env, discordId, testNick);
  steps.push({ label: 'Změna přezdívky', ok: changed.ok, detail: changed.ok ? `Nastaveno na „${testNick}“` : changed.error });
  if (changed.ok) {
    const restored = await setDiscordNickname(env, discordId, original);
    steps.push({ label: 'Vrácení původní přezdívky', ok: restored.ok, detail: restored.ok ? (original ? `Zpět na „${original}“` : 'Přezdívka zase odebrána') : `${restored.error} Vrať ji prosím ručně na „${original || 'bez přezdívky'}“.` });
  }
  const ok = steps.every((step) => step.ok);
  await logActivity(env, session, 'bot.test', ok ? 'v pořádku' : 'chyba', { discordId, steps: steps.map((step) => step.ok) });
  return json({ ok, steps });
}

// ---------- first-login profile gate ----------
// Someone without an active roster row (no "[TAG] Name" nickname the system
// recognises) is let in only as far as this form: they type their IC name and
// pick a starting callsign, the bot sets their Discord nickname to
// "[TAG] Name", and the roster picks it up exactly like a normal login would.
// Newcomers may only start as EMT — higher ranks come through promotions.
const PROFILE_GATE_ALLOWED_PATHS = new Set(['/api/session', '/api/session/refresh', '/api/profile/options', '/api/profile/setup', '/api/look']);
const PROFILE_NAME_PATTERN = /^[\p{L}][\p{L}\p{M} .'-]*$/u;
const PROFILE_STARTING_TAGS = ['EMT'];

function isStartingTag(tag) {
  return PROFILE_STARTING_TAGS.some((allowed) => allowed.toLowerCase() === String(tag || '').toLowerCase());
}

async function getProfileOptions(env, session) {
  const positions = (await loadRosterPositions(env)).filter((position) => isStartingTag(position.tag));
  const suggestedName = nameFromNick(session.displayName, '');
  return json({ ok: true, ranks: rankOptionsFromPositions(positions), suggestedName, maxNickLength: DISCORD_NICK_MAX });
}

async function setupProfile(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const fullName = String(body?.fullName || '').replace(/\s+/g, ' ').trim();
  const tag = await canonicalRosterTag(env, String(body?.tag || '').trim());
  if (!tag) return json({ ok: false, error: 'Vyber volačku ze seznamu.' }, 400);
  if (!isStartingTag(tag)) return json({ ok: false, error: `Noví členové začínají jako ${PROFILE_STARTING_TAGS.join(' / ')} — vyšší hodnost se získává povýšením.` }, 400);
  if (fullName.length < 2 || !PROFILE_NAME_PATTERN.test(fullName)) return json({ ok: false, error: 'Zadej IC jméno — jen písmena, mezery, tečka, apostrof nebo pomlčka.' }, 400);
  const nick = `[${tag}] ${fullName}`;
  if (nick.length > DISCORD_NICK_MAX) return json({ ok: false, error: `Přezdívka „${nick}“ je delší než ${DISCORD_NICK_MAX} znaků, což Discord nedovolí. Zkrať jméno.` }, 400);

  const renamed = await setDiscordNickname(env, session.sub, nick);
  if (!renamed.ok) return json({ ok: false, error: `${renamed.error} Nastav si přezdívku „${nick}“ na Discordu ručně a přihlas se znovu.` }, 502);
  await syncRosterMember(env, session.sub, nick, fullName, session.username);
  if (!(await hasActiveRosterRow(env, session.sub))) return json({ ok: false, error: 'Volačku se nepodařilo uložit, zkus to prosím znovu.' }, 500);

  const hours = sessionHours(env.SESSION_TTL_HOURS);
  const payload = { ...session, displayName: nameFromNick(nick, session.displayName), needsProfile: false, exp: now() + hours * 3600 };
  const token = await sign(payload, env.SESSION_SECRET);
  await logActivity(env, payload, 'profile.setup', nick, null);
  const headers = new Headers(securityHeaders('application/json; charset=utf-8'));
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, token, REMEMBER_SECONDS, request));
  return new Response(JSON.stringify({ ok: true, nick }), { status: 200, headers });
}

// ---------- staff roster: full nightly resync via a Discord bot ----------
// Unlike the OAuth login flow (which only ever sees the logged-in user's
// own member object), a full resync needs every member's current
// nickname, which Discord only hands out to a bot with the privileged
// "Server Members Intent" — env.DISCORD_BOT_TOKEN. Until that's set up,
// this quietly no-ops instead of failing the whole cron run.
async function fetchAllGuildMembers(env, guildId = env.DISCORD_GUILD_ID.trim()) {
  const token = String(env.DISCORD_BOT_TOKEN || '').trim();
  if (!token) return null;
  const members = [];
  let after = '0';
  for (;;) {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/members?limit=1000&after=${encodeURIComponent(after)}`, {
      headers: { Authorization: `Bot ${token}` },
    });
    if (!response.ok) {
      console.error('roster resync: guild members fetch failed', response.status);
      return null;
    }
    const batch = await response.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    members.push(...batch);
    if (batch.length < 1000) break;
    after = batch[batch.length - 1]?.user?.id;
    if (!after) break;
  }
  return members;
}

async function fullRosterResync(env) {
  if (!env.DB) return { ok: false, error: 'Úložiště zatím není na serveru nastavené.' };
  const members = await fetchAllGuildMembers(env);
  if (members === null) {
    return { ok: false, error: 'Discord bot ještě není nastavený (chybí DISCORD_BOT_TOKEN), nebo se seznam členů nepodařilo načíst.' };
  }

  // Only people who still have the web-access role count as staff — someone
  // whose access was taken away (e.g. "Ukončit u EMS") keeps their [TAG]
  // nickname on the server but must not come back into the roster.
  const requiredRole = String(env.DISCORD_REQUIRED_ROLE_ID || '').trim();
  const seenIds = new Set();
  for (const member of members) {
    const discordId = String(member.user?.id || '');
    if (!discordId) continue;
    if (requiredRole && !(member.roles || []).map(String).includes(requiredRole)) continue;
    const parsed = parseRosterNick(member.nick);
    if (!parsed) continue;
    const canonicalTag = await canonicalRosterTag(env, parsed.tag);
    if (!canonicalTag) continue;
    seenIds.add(discordId);
  }

  // Free anyone who left (or dropped their bracket tag) before assigning
  // numbers, so a slot vacated this run is immediately reusable this run
  // instead of sitting empty until the next pull.
  const { results: activeRows } = await env.DB.prepare('SELECT discord_id FROM roster_members WHERE active = 1').all();
  let freed = 0;
  const nowIso = new Date().toISOString();
  for (const row of (activeRows || [])) {
    if (!seenIds.has(row.discord_id)) {
      await env.DB.prepare('UPDATE roster_members SET active = 0, updated_at = ?2 WHERE discord_id = ?1').bind(row.discord_id, nowIso).run();
      freed += 1;
    }
  }

  let updated = 0;
  for (const member of members) {
    const discordId = String(member.user?.id || '');
    if (!discordId || !seenIds.has(discordId)) continue;
    await syncRosterMember(env, discordId, member.nick, member.user.global_name || member.user.username, member.user.username);
    updated += 1;
  }
  const votersRemoved = await prunePromotionVoters(env, members);
  return { ok: true, totalMembers: members.length, updated, freed, votersRemoved };
}

// Puts every active member's main-server nickname in line with their roster
// tag ("[AP] Jméno" → "[SP] Jméno"), keeping the name part as it is. Whoever
// the bot cannot rename (a role above the bot, the server owner) comes back in
// a list to rename by hand. The notification server follows via role sync.
async function fixRosterNicknames(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const members = await fetchAllGuildMembers(env);
  if (members === null) return json({ ok: false, error: 'Seznam členů Discord serveru se nepodařilo načíst.' }, 503);
  const byId = new Map(members.map((member) => [String(member.user?.id || ''), member]));
  const { results } = await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag, number').all();
  const renamed = [];
  const failed = [];
  for (const row of (results || [])) {
    const member = byId.get(String(row.discord_id));
    if (!member) continue;
    if (parseRosterNick(member.nick)?.tag === row.tag) continue;
    const nick = nickWithTag(member.nick, row.full_name, row.tag).slice(0, DISCORD_NICK_MAX);
    const result = await setDiscordNickname(env, row.discord_id, nick);
    const item = { name: row.full_name, callsign: `${row.tag}-${row.number}`, from: member.nick || '', to: nick };
    if (result.ok) renamed.push(item); else failed.push({ ...item, error: result.error });
  }
  if (renamed.length) await syncDiscordRoles(env, (results || []).map((row) => row.discord_id));
  await logActivity(env, session, 'roster.fix_nicks', `Přezdívky srovnané s volačkami: ${renamed.length} přejmenováno, ${failed.length} ručně`, { failed: failed.map((item) => item.name) });
  return json({ ok: true, renamed, failed });
}

async function triggerRosterResync(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  const result = await fullRosterResync(env);
  if (!result.ok) return json(result, 503);
  await logActivity(env, session, 'roster.resync', `${result.updated} aktualizováno z ${result.totalMembers}, ${result.freed} uvolněno`, null);
  return json(result);
}

// ---------- department pages ----------
// Visible to admins/superadmins always, and to anyone who has that
// department assigned in the roster (chief or plain member); editable by
// admins/superadmins and by that department's chief specifically. Chief
// status is per (person, department), not a site-wide role, so these
// checks always take a departmentId.

// How many past versions of a section to keep in department_section_history —
// mirrors CONTENT_HISTORY_KEEP's cap for material content-override history.
const DEPARTMENT_SECTION_HISTORY_KEEP = 20;

// Department pages are a two-level tree: sections (parent_id NULL, shown as
// tiles on the department home) holding pages. Every newly created department
// gets this template; migration 0023 converted the pre-existing departments to
// exactly the same shape, so old and new departments look alike. Placeholder
// text a Chief is expected to replace — not real content.
const DEFAULT_DEPARTMENT_SECTIONS = [
  { title: 'O oddělení', pages: [{ title: 'Základní informace', content: 'Stručně popište, čím se oddělení zabývá a kdy je vhodné se na něj obrátit.' }] },
  { title: 'Protokoly oddělení', pages: [{ title: 'Obecné postupy', content: 'Sem doplňte postupy specifické pro toto oddělení.' }] },
];

// Widgets a Chief can show on the department home, in this default order.
// NULL in roster_departments.widgets means "use DEFAULT_DEPARTMENT_WIDGETS".
const DEPARTMENT_WIDGET_KEYS = ['announcement', 'members', 'recent', 'recruitment', 'chief', 'links', 'files'];
const DEFAULT_DEPARTMENT_WIDGETS = ['announcement', 'members', 'recent', 'recruitment'];
const DEPARTMENT_PINNED_MAX = 8;

async function seedDefaultDepartmentSections(env, departmentId) {
  const nowIso = new Date().toISOString();
  const insert = (id, parentId, title, content, order) => env.DB.prepare(
    'INSERT INTO department_sections (id, department_id, parent_id, title, content, sort_order, created_by_id, created_by_name, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)'
  ).bind(id, departmentId, parentId, title, content, order, null, 'Výchozí šablona', nowIso);
  const statements = [];
  DEFAULT_DEPARTMENT_SECTIONS.forEach((section, sectionIndex) => {
    const sectionId = crypto.randomUUID();
    statements.push(insert(sectionId, null, section.title, '', (sectionIndex + 1) * 10));
    section.pages.forEach((page, pageIndex) => statements.push(insert(crypto.randomUUID(), sectionId, page.title, page.content, (pageIndex + 1) * 10)));
  });
  await env.DB.batch(statements);
}

function parseJsonList(raw) {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.map(String) : null;
  } catch {
    return null;
  }
}

async function getMyDepartments(env, session) {
  if (!env.DB) return [];
  try {
    if (isAdmin(session)) {
      // Admins/superadmins have view+edit rights on every department, so the nav
      // should list all of them, not just ones they personally happen to be a member of.
      const { results } = await env.DB.prepare(
        `SELECT rd.id AS department_id, rd.name,
                COALESCE((SELECT is_chief FROM roster_member_departments WHERE discord_id = ?1 AND department_id = rd.id), 0) AS is_chief
         FROM roster_departments rd
         ORDER BY rd.name ASC`
      ).bind(session.sub).all();
      return (results || []).map((row) => ({ id: row.department_id, name: row.name, isChief: Boolean(row.is_chief) }));
    }
    if (session.viewAs) {
      const [rows, departments] = await Promise.all([myMemberships(env, session), loadRosterDepartments(env)]);
      const nameOf = new Map(departments.map((department) => [department.id, department.name]));
      return rows.filter((row) => nameOf.has(row.department_id)).map((row) => ({ id: row.department_id, name: nameOf.get(row.department_id), isChief: Boolean(row.is_chief) }))
        .sort((a, b) => a.name.localeCompare(b.name, 'cs'));
    }
    const { results } = await env.DB.prepare(
      `SELECT rmd.department_id, rmd.is_chief, rd.name
       FROM roster_member_departments rmd
       JOIN roster_departments rd ON rd.id = rmd.department_id
       WHERE rmd.discord_id = ?1
       ORDER BY rd.name ASC`
    ).bind(session.sub).all();
    return (results || []).map((row) => ({ id: row.department_id, name: row.name, isChief: Boolean(row.is_chief) }));
  } catch (error) {
    console.error('getMyDepartments failed:', error?.message || error);
    return [];
  }
}

// ---------- "Zobrazit jako" (view as) ----------
const VIEW_AS_COOKIE = 'ems_view_as';
const VIEW_AS_SECONDS = 12 * 3600;
const ALL_REALMS = [...new Set(Object.values(REALM_ROLES))];
async function applyViewAs(request, env, session) {
  if (!isAdmin(session)) return session;
  const raw = cookies(request)[VIEW_AS_COOKIE];
  const view = raw ? await verify(raw, env.SESSION_SECRET, 'viewas') : null;
  if (!view || String(view.sub) !== String(session.sub) || !['member', 'chief'].includes(view.mode)) return session;
  const departmentId = view.mode === 'chief' ? String(view.departmentId || '') : '';
  if (view.mode === 'chief' && !departmentId) return session;
  // an ordinary employee: no leadership rights, every study realm, no Chief/deputy roles
  return { ...session, realms: ALL_REALMS, superAdmin: false, viewAs: { mode: view.mode, departmentId: departmentId || null } };
}
async function setViewAs(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro vedení.' }, 403);
  const body = await readBody(request);
  const mode = ['member', 'chief'].includes(body?.mode) ? body.mode : 'off';
  const departmentId = String(body?.departmentId || '').trim();
  if (mode === 'chief' && !(env.DB && await env.DB.prepare('SELECT 1 AS x FROM roster_departments WHERE id = ?1').bind(departmentId).first())) return json({ ok: false, error: 'Vyber oddělení.' }, 400);
  const headers = new Headers(securityHeaders('application/json; charset=utf-8'));
  if (mode === 'off') headers.append('Set-Cookie', cookie(VIEW_AS_COOKIE, '', 0, request));
  else headers.append('Set-Cookie', cookie(VIEW_AS_COOKIE, await sign({ kind: 'viewas', sub: String(session.sub), mode, departmentId: mode === 'chief' ? departmentId : null, exp: now() + VIEW_AS_SECONDS }, env.SESSION_SECRET), VIEW_AS_SECONDS, request));
  return new Response(JSON.stringify({ ok: true, mode }), { status: 200, headers });
}

// my department memberships — while previewing ("Zobrazit jako") nobody is a
// Chief except of the one department picked for the Chief preview
async function myMemberships(env, session) {
  if (!env.DB) return [];
  const { results } = await env.DB.prepare('SELECT department_id, is_chief, rank_id FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all();
  const rows = (results || []).map((row) => ({ department_id: row.department_id, is_chief: session.viewAs ? 0 : row.is_chief, rank_id: row.rank_id }));
  const chiefOf = session.viewAs?.mode === 'chief' ? session.viewAs.departmentId : null;
  if (chiefOf) {
    const own = rows.find((row) => row.department_id === chiefOf);
    if (own) own.is_chief = 1; else rows.push({ department_id: chiefOf, is_chief: 1, rank_id: null });
  }
  return rows;
}

async function canViewDepartment(env, session, departmentId) {
  if (isAdmin(session)) return true;
  if (!env.DB) return false;
  if (session.viewAs) return (await myMemberships(env, session)).some((row) => row.department_id === departmentId);
  const row = await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(session.sub, departmentId).first();
  return Boolean(row);
}

async function canEditDepartment(env, session, departmentId) {
  if (isAdmin(session)) return true;
  if (!env.DB) return false;
  if (session.viewAs) return (await myMemberships(env, session)).some((row) => row.department_id === departmentId && row.is_chief);
  const row = await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2 AND is_chief = 1').bind(session.sub, departmentId).first();
  return Boolean(row);
}

async function getDepartmentPage(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const url = new URL(request.url);
  const departmentId = String(url.searchParams.get('id') || '').trim();
  if (!departmentId) return json({ ok: false, error: 'Chybí oddělení.' }, 400);
  const department = await env.DB.prepare('SELECT id, name, widgets, announcement, pinned_pages, uniforms_enabled, coroner_enabled, logo_key, logo_updated_at, ranks_enabled FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const canEdit = await canEditDepartment(env, session, departmentId);
  const [myDeputy, { results: deputyRows }, scope, ranks, recordTypes] = await Promise.all([
    canEdit || session.viewAs ? null : deputyRights(env, session.sub, departmentId),
    env.DB.prepare('SELECT discord_id FROM department_deputies WHERE department_id = ?1').bind(departmentId).all(),
    rankScope(env, session, departmentId),
    department.ranks_enabled ? departmentRanks(env, departmentId) : [],
    env.DB.prepare('SELECT COUNT(*) AS n FROM dept_record_types WHERE department_id = ?1 AND archived = 0').bind(departmentId).first().catch(() => null),
  ]);
  const deputyIds = new Set((deputyRows || []).map((row) => row.discord_id));

  const [{ results: memberRows }, { results: sectionRows }, { results: attachmentRows }, { results: postingRows }, pendingRow] = await Promise.all([
    env.DB.prepare(
      `SELECT rm.discord_id, rm.tag, rm.number, rm.full_name, rm.phone, rmd.is_chief, rmd.rank_id
       FROM roster_member_departments rmd
       JOIN roster_members rm ON rm.discord_id = rmd.discord_id AND rm.active = 1
       WHERE rmd.department_id = ?1
       ORDER BY rmd.is_chief DESC, rm.full_name ASC`
    ).bind(departmentId).all(),
    env.DB.prepare('SELECT id, parent_id, title, content, sort_order, created_by_name, updated_at, visible_ranks FROM department_sections WHERE department_id = ?1 ORDER BY sort_order ASC, updated_at ASC').bind(departmentId).all(),
    env.DB.prepare('SELECT id, section_id, filename, content_type, size, uploaded_by_name, uploaded_at FROM department_section_attachments WHERE department_id = ?1 ORDER BY uploaded_at ASC').bind(departmentId).all(),
    env.DB.prepare('SELECT id, title, created_at FROM department_postings WHERE department_id = ?1 ORDER BY created_at DESC LIMIT 5').bind(departmentId).all(),
    canEdit
      ? env.DB.prepare("SELECT COUNT(*) AS n FROM department_accreditation_requests WHERE department_id = ?1 AND status = 'pending'").bind(departmentId).first()
      : null,
  ]);

  const visibleSections = visibleDepartmentSections(sectionRows || [], scope);
  const pageIds = new Set(visibleSections.filter((row) => row.parent_id).map((row) => row.id));
  const storedWidgets = parseJsonList(department.widgets);
  const widgets = storedWidgets
    ? [...new Set(storedWidgets.filter((key) => DEPARTMENT_WIDGET_KEYS.includes(key)))]
    : DEFAULT_DEPARTMENT_WIDGETS;
  const pinned = (parseJsonList(department.pinned_pages) || []).filter((id) => pageIds.has(id));

  const attachmentsBySection = new Map();
  for (const row of (attachmentRows || [])) {
    const list = attachmentsBySection.get(row.section_id) || [];
    list.push({
      id: row.id, filename: row.filename, contentType: row.content_type, size: row.size,
      uploadedBy: row.uploaded_by_name || '', uploadedAt: row.uploaded_at,
    });
    attachmentsBySection.set(row.section_id, list);
  }

  return json({
    ok: true,
    department: { id: department.id, name: department.name, announcement: department.announcement || '', widgets, pinned, uniformsEnabled: Boolean(department.uniforms_enabled), coronerEnabled: Boolean(department.coroner_enabled), logoUrl: departmentLogoUrl(department), ranksEnabled: Boolean(department.ranks_enabled), certificates: canEdit && await certificates().departmentHasCourses(env, department.id), recordTypes: recordTypes?.n || 0 },
    ranks,
    canEdit,
    // what this person may do here: everything for the Chief/admin, the picked rights for a deputy
    myRights: canEdit ? Object.keys(DEPUTY_RIGHTS) : [...(myDeputy || [])],
    isDeputy: !canEdit && Boolean(myDeputy?.size),
    // picked by the Chief to handle the answers of some public form (Veřejné formuláře)
    bookingHandler: !canEdit && (await bookings().handlerIds(env, departmentId)).includes(String(session.sub)),
    publicFormHandler: !canEdit && Boolean(await env.DB.prepare('SELECT 1 FROM public_forms WHERE department_id = ?1 AND handlers LIKE ?2').bind(departmentId, `%"${session.sub}"%`).first()),
    members: (memberRows || []).map((row) => ({
      discordId: row.discord_id,
      callsign: `${row.tag}-${row.number}`,
      fullName: row.full_name,
      phone: row.phone || '',
      isChief: Boolean(row.is_chief),
      isDeputy: deputyIds.has(row.discord_id),
      rankId: department.ranks_enabled ? row.rank_id || null : null,
    })),
    recruitment: {
      postings: (postingRows || []).map((row) => ({ id: row.id, title: row.title, createdAt: row.created_at })),
      pendingCount: pendingRow ? (pendingRow.n || 0) : null,
    },
    sections: visibleSections.map((row) => ({
      id: row.id,
      parentId: row.parent_id || null,
      title: row.title,
      visibleRanks: department.ranks_enabled ? parseRankList(row.visible_ranks) : null,
      content: row.content,
      order: row.sort_order,
      updatedBy: row.created_by_name || '',
      updatedAt: row.updated_at,
      attachments: attachmentsBySection.get(row.id) || [],
    })),
  });
}

// A page is hidden whenever its section is.
function visibleDepartmentSections(rows, scope) {
  const allowed = new Set(rows.filter((row) => !row.parent_id && rankAllows(scope, row.visible_ranks)).map((row) => row.id));
  return rows.filter((row) => (row.parent_id ? allowed.has(row.parent_id) && rankAllows(scope, row.visible_ranks) : allowed.has(row.id)));
}

const DEPARTMENT_SECTION_MAX_CHARS = 100000;

async function saveDepartmentSection(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '').trim();
  const title = String(body?.title || '').slice(0, 100).trim();
  const content = String(body?.content || '').trim();
  const parentId = body?.parentId ? String(body.parentId).trim() : null;
  if (!departmentId || !title) return json({ ok: false, error: 'Vyplň název.' }, 400);
  // too long is refused, never cut off (a cut-off page silently loses its end)
  if (content.length > DEPARTMENT_SECTION_MAX_CHARS) return json({ ok: false, error: `Text je moc dlouhý (${content.length.toLocaleString('cs-CZ')} znaků, nejvýš ${DEPARTMENT_SECTION_MAX_CHARS.toLocaleString('cs-CZ')}). Rozděl ho na víc stránek.` }, 400);
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 400);

  const nowIso = new Date().toISOString();
  const id = body?.id ? String(body.id) : crypto.randomUUID();
  const visibleRanks = await cleanVisibleRanks(env, departmentId, body?.visibleRanks);
  if (body?.id) {
    // Editing never moves a node in the tree — only its title/text change.
    const existing = await env.DB.prepare('SELECT department_id FROM department_sections WHERE id = ?1').bind(id).first();
    if (!existing || existing.department_id !== departmentId) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
    await env.DB.prepare('UPDATE department_sections SET title = ?2, content = ?3, created_by_id = ?4, created_by_name = ?5, updated_at = ?6, visible_ranks = ?7 WHERE id = ?1')
      .bind(id, title, content, session.sub, session.displayName || null, nowIso, visibleRanks).run();
  } else {
    if (parentId) {
      // Two levels only: a page's parent must be a top-level section of this department.
      const parent = await env.DB.prepare('SELECT department_id, parent_id FROM department_sections WHERE id = ?1').bind(parentId).first();
      if (!parent || parent.department_id !== departmentId) return json({ ok: false, error: 'Nadřazená sekce nenalezena.' }, 404);
      if (parent.parent_id) return json({ ok: false, error: 'Stránky jde vkládat jen do sekce, ne do jiné stránky.' }, 400);
    }
    const max = await env.DB.prepare('SELECT MAX(sort_order) AS m FROM department_sections WHERE department_id = ?1 AND parent_id IS ?2').bind(departmentId, parentId).first();
    const order = (max?.m || 0) + 10;
    await env.DB.prepare(
      'INSERT INTO department_sections (id, department_id, parent_id, title, content, sort_order, created_by_id, created_by_name, updated_at, visible_ranks) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)'
    ).bind(id, departmentId, parentId, title, content, order, session.sub, session.displayName || null, nowIso, visibleRanks).run();
  }
  await recordDepartmentSectionHistory(env, session, id, departmentId, title, content, nowIso);
  await logActivity(env, session, 'department.section_save', `${department.name} — ${title}`, { departmentId });
  return json({ ok: true, id });
}

async function recordDepartmentSectionHistory(env, session, sectionId, departmentId, title, content, nowIso) {
  await env.DB.prepare(
    'INSERT INTO department_section_history (section_id, department_id, title, content, updated_by_id, updated_by_name, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
  ).bind(sectionId, departmentId, title, content, session.sub, session.displayName || null, nowIso).run();
  await env.DB.prepare(
    'DELETE FROM department_section_history WHERE section_id = ?1 AND id NOT IN (SELECT id FROM department_section_history WHERE section_id = ?1 ORDER BY id DESC LIMIT ?2)'
  ).bind(sectionId, DEPARTMENT_SECTION_HISTORY_KEEP).run();
}

// Aggregate log across every section of one department (not per-section) —
// Chief/admin only, since this is their management tool, not something
// ordinary members browse. DEPARTMENT_LOGS_LIMIT is the aggregate view's
// own cap, separate from DEPARTMENT_SECTION_HISTORY_KEEP's per-section
// retention cap (with several sections, the table can hold more rows than
// one page of logs should show at once).
const DEPARTMENT_LOGS_LIMIT = 50;

async function getDepartmentLogs(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const url = new URL(request.url);
  const departmentId = String(url.searchParams.get('departmentId') || '').trim();
  if (!departmentId) return json({ ok: false, error: 'Chybí oddělení.' }, 400);
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const { results } = await env.DB.prepare(
    'SELECT id, section_id, title, content, updated_by_name, updated_at FROM department_section_history WHERE department_id = ?1 ORDER BY id DESC LIMIT ?2'
  ).bind(departmentId, DEPARTMENT_LOGS_LIMIT).all();
  return json({
    ok: true,
    entries: (results || []).map((row) => ({ id: row.id, sectionId: row.section_id, title: row.title, content: row.content, by: row.updated_by_name || '', at: row.updated_at })),
  });
}

async function deleteDepartmentSection(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '').trim();
  const id = String(body?.id || '').trim();
  if (!departmentId || !id) return json({ ok: false, error: 'Chybí sekce.' }, 400);
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const row = await env.DB.prepare('SELECT title FROM department_sections WHERE id = ?1 AND department_id = ?2').bind(id, departmentId).first();
  if (!row) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  // Deleting a section takes its pages (and their files) with it.
  const { results: childRows } = await env.DB.prepare('SELECT id FROM department_sections WHERE parent_id = ?1').bind(id).all();
  for (const child of (childRows || [])) {
    await env.DB.prepare('DELETE FROM department_sections WHERE id = ?1').bind(child.id).run();
    await deleteAttachmentsForSection(env, child.id);
  }
  await env.DB.prepare('DELETE FROM department_sections WHERE id = ?1').bind(id).run();
  await deleteAttachmentsForSection(env, id);
  await logActivity(env, session, 'department.section_delete', row.title, { departmentId, pages: (childRows || []).length });
  return json({ ok: true });
}

// Chief/admin choose which widgets the department home shows (and in which
// order), the short announcement, and the pages pinned in "Rychlé odkazy".
async function saveDepartmentSettings(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '').trim();
  if (!departmentId) return json({ ok: false, error: 'Chybí oddělení.' }, 400);
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);

  const widgets = Array.isArray(body?.widgets) ? [...new Set(body.widgets.map(String))] : [];
  const unknown = widgets.filter((key) => !DEPARTMENT_WIDGET_KEYS.includes(key));
  if (unknown.length) return json({ ok: false, error: `Neznámý widget: ${unknown.join(', ')}` }, 400);
  const announcement = String(body?.announcement || '').slice(0, 500).trim();
  const requestedPinned = Array.isArray(body?.pinned) ? [...new Set(body.pinned.map(String))] : [];
  if (requestedPinned.length > DEPARTMENT_PINNED_MAX) return json({ ok: false, error: `Připnout jde nejvýš ${DEPARTMENT_PINNED_MAX} stránek.` }, 400);
  const { results: pageRows } = await env.DB.prepare('SELECT id FROM department_sections WHERE department_id = ?1 AND parent_id IS NOT NULL').bind(departmentId).all();
  const pageIds = new Set((pageRows || []).map((row) => row.id));
  if (requestedPinned.some((id) => !pageIds.has(id))) return json({ ok: false, error: 'Připnout jde jen stránky tohoto oddělení.' }, 400);

  const current = await env.DB.prepare('SELECT uniforms_enabled, coroner_enabled, ranks_enabled FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  const uniformsEnabled = typeof body?.uniformsEnabled === 'boolean' ? body.uniformsEnabled : Boolean(current?.uniforms_enabled);
  const ranksEnabled = typeof body?.ranksEnabled === 'boolean' ? body.ranksEnabled : Boolean(current?.ranks_enabled);
  // Death records are sensitive: only an admin decides which department keeps them.
  const coronerEnabled = typeof body?.coronerEnabled === 'boolean' && isAdmin(session) ? body.coronerEnabled : Boolean(current?.coroner_enabled);
  await env.DB.prepare('UPDATE roster_departments SET widgets = ?2, announcement = ?3, pinned_pages = ?4, uniforms_enabled = ?5, coroner_enabled = ?6, ranks_enabled = ?7 WHERE id = ?1')
    .bind(departmentId, JSON.stringify(widgets), announcement, JSON.stringify(requestedPinned), uniformsEnabled ? 1 : 0, coronerEnabled ? 1 : 0, ranksEnabled ? 1 : 0).run();
  await logActivity(env, session, 'department.settings_save', department.name, { departmentId, widgets, ranksEnabled });
  return json({ ok: true, widgets, announcement, pinned: requestedPinned, uniformsEnabled, coronerEnabled, ranksEnabled });
}

// ---------- deputies of a department's Chief (optional) ----------
// A Chief may appoint deputies and pick, per deputy, which of these they may
// do. Department settings, pages, building forms, the Postup task list,
// creating permissions and appointing deputies stay with the Chief.
const DEPUTY_RIGHTS = {
  messages: 'Odpovídat na zprávy od členů',
  news: 'Psát oznámení oddělení',
  progress: 'Potvrzovat úkoly v Postupu',
  tests: 'Spravovat testy oddělení (otázky, zadávání, hodnocení)',
  forms: 'Kontrolovat vyplněné formuláře',
  permissions: 'Udělovat a odebírat oprávnění',
  people: 'Vést složky zaměstnanců',
  activity: 'Vyhlašovat kontroly aktivity',
  rules: 'Upravovat a zveřejňovat předpisy oddělení',
  accreditations: 'Vyřizovat žádosti o akreditaci',
  ranks: 'Přidělovat hodnosti členům',
  records: 'Spravovat druhy záznamů a zveřejňovat záznamy',
};

function parseDeputyRights(raw) {
  try { return new Set((JSON.parse(raw || '[]') || []).filter((right) => Object.hasOwn(DEPUTY_RIGHTS, right))); } catch { return new Set(); }
}

async function deputyRights(env, discordId, departmentId) {
  const row = await env.DB.prepare(
    `SELECT d.rights FROM department_deputies d JOIN roster_member_departments m ON m.department_id = d.department_id AND m.discord_id = d.discord_id
     WHERE d.department_id = ?1 AND d.discord_id = ?2`
  ).bind(departmentId, discordId).first();
  return parseDeputyRights(row?.rights);
}

// Chief/admin, or a deputy who was given this right.
async function canDepartment(env, session, departmentId, right) {
  if (!departmentId) return false;
  if (await canEditDepartment(env, session, departmentId)) return true;
  if (session.viewAs) return false; // previewing: no deputy rights
  return (await deputyRights(env, session.sub, departmentId)).has(right);
}

async function deputyDepartmentIds(env, discordId, right) {
  const { results } = await env.DB.prepare('SELECT department_id, rights FROM department_deputies WHERE discord_id = ?1').bind(discordId).all();
  return (results || []).filter((row) => parseDeputyRights(row.rights).has(right)).map((row) => row.department_id);
}

// who to tell about something in a department: its Chiefs + deputies with that right
async function departmentLeaders(env, departmentId, right) {
  const [chiefs, { results }] = await Promise.all([
    departmentChiefIds(env, [departmentId]),
    env.DB.prepare('SELECT d.discord_id, d.rights FROM department_deputies d JOIN roster_member_departments m ON m.department_id = d.department_id AND m.discord_id = d.discord_id WHERE d.department_id = ?1').bind(departmentId).all(),
  ]);
  return [...new Set([...chiefs, ...(results || []).filter((row) => parseDeputyRights(row.rights).has(right)).map((row) => row.discord_id)])];
}

// ---------- department ranks ("Hodnosti") ----------
// Optional, per department. Plain labels with no order and no rights: the
// Chief creates them, the Chief (or a deputy with the right) hands them out
// and a Postup phase can hand one out on its own. Sections, forms,
// announcements and rule chapters can be limited to some ranks; a member
// without a rank sees only what is for everyone. The Chief, deputies and
// admins always see everything. When ranks are off, nothing is limited.
const DEPARTMENT_RANKS_MAX = 20;

// visible_ranks: NULL = everyone; a JSON list of rank ids; '[]' (all its
// ranks were deleted) = only the department's leaders.
function parseRankList(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.map(String) : null;
  } catch { return null; }
}

// visibleRanks from a request → what to store (null = everyone)
async function cleanVisibleRanks(env, departmentId, input) {
  if (!departmentId || !Array.isArray(input) || !input.length) return null;
  const [department, { results }] = await Promise.all([
    env.DB.prepare('SELECT ranks_enabled FROM roster_departments WHERE id = ?1').bind(departmentId).first(),
    env.DB.prepare('SELECT id FROM department_ranks WHERE department_id = ?1').bind(departmentId).all(),
  ]);
  if (!department?.ranks_enabled) return null;
  const known = new Set((results || []).map((row) => row.id));
  const ids = [...new Set(input.map(String))].filter((id) => known.has(id));
  return ids.length ? JSON.stringify(ids) : null;
}

// For one viewer: (departmentId) => { all: true } where they see everything,
// otherwise { all: false, rankId } (rankId null = no rank).
async function rankScopes(env, session) {
  const [{ results: enabledRows }, { results: mine }, { results: deputies }] = await Promise.all([
    env.DB.prepare('SELECT id, ranks_enabled FROM roster_departments WHERE ranks_enabled = 1').all(),
    session.viewAs ? myMemberships(env, session).then((results) => ({ results })) : env.DB.prepare('SELECT department_id, rank_id, is_chief FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all(),
    session.viewAs ? { results: [] } : env.DB.prepare('SELECT department_id FROM department_deputies WHERE discord_id = ?1').bind(session.sub).all(),
  ]);
  const enabled = new Set((enabledRows || []).filter((row) => row.ranks_enabled).map((row) => row.id));
  const membership = new Map((mine || []).map((row) => [row.department_id, row]));
  const deputyOf = new Set((deputies || []).map((row) => row.department_id));
  const admin = isAdmin(session);
  return (departmentId) => {
    const row = membership.get(departmentId);
    if (!departmentId || !enabled.has(departmentId) || admin || row?.is_chief || deputyOf.has(departmentId)) return { all: true };
    return { all: false, rankId: row?.rank_id || null };
  };
}

async function rankScope(env, session, departmentId) {
  return (await rankScopes(env, session))(departmentId);
}

function rankAllows(scope, raw) {
  if (scope.all) return true;
  const list = parseRankList(raw);
  return list === null || (Boolean(scope.rankId) && list.includes(scope.rankId));
}

async function departmentRanks(env, departmentId) {
  const { results } = await env.DB.prepare('SELECT id, name, stage FROM department_ranks WHERE department_id = ?1 ORDER BY sort_order ASC, name ASC').bind(departmentId).all();
  return (results || []).map((row) => ({ id: row.id, name: row.name, stage: row.stage || '' }));
}

// The Chief saves the whole list at once; a removed rank is taken off its
// holders and out of every "visible to" list (an item left with no rank
// becomes visible to the leaders only, never to everyone).
async function saveDepartmentRanks(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Hodnosti spravuje Chief oddělení.' }, 403);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  const input = Array.isArray(body?.ranks) ? body.ranks : [];
  if (input.length > DEPARTMENT_RANKS_MAX) return json({ ok: false, error: `Nejvýš ${DEPARTMENT_RANKS_MAX} hodností.` }, 400);
  const existing = new Set((await departmentRanks(env, departmentId)).map((rank) => rank.id));
  const ranks = input.map((rank) => ({
    id: existing.has(String(rank?.id || '')) ? String(rank.id) : crypto.randomUUID(),
    name: String(rank?.name || '').replace(/\s+/g, ' ').trim().slice(0, 40),
    stage: String(rank?.stage || '').replace(/\s+/g, ' ').trim().slice(0, 80) || null,
  })).filter((rank) => rank.name);
  const names = new Set(ranks.map((rank) => rank.name.toLowerCase()));
  if (names.size !== ranks.length) return json({ ok: false, error: 'Dvě hodnosti nemůžou mít stejný název.' }, 400);
  const keep = new Set(ranks.map((rank) => rank.id));
  const removed = [...existing].filter((id) => !keep.has(id));
  const nowIso = new Date().toISOString();
  const statements = [
    ...ranks.map((rank, index) => env.DB.prepare(
      `INSERT INTO department_ranks (id, department_id, name, stage, sort_order, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(id) DO UPDATE SET name = ?3, stage = ?4, sort_order = ?5`
    ).bind(rank.id, departmentId, rank.name, rank.stage, index, nowIso)),
    ...(await forgetRankStatements(env, departmentId, removed)),
  ];
  for (let start = 0; start < statements.length; start += 40) await env.DB.batch(statements.slice(start, start + 40));
  await logActivity(env, session, 'department.ranks_save', department.name, { departmentId, count: ranks.length, removed: removed.length });
  return json({ ok: true, ranks: await departmentRanks(env, departmentId) });
}

async function forgetRankStatements(env, departmentId, removedIds) {
  if (!removedIds.length) return [];
  const removed = new Set(removedIds);
  const statements = [
    ...removedIds.map((id) => env.DB.prepare('DELETE FROM department_ranks WHERE id = ?1 AND department_id = ?2').bind(id, departmentId)),
    ...removedIds.map((id) => env.DB.prepare('UPDATE roster_member_departments SET rank_id = NULL WHERE department_id = ?1 AND rank_id = ?2').bind(departmentId, id)),
  ];
  for (const table of ['department_sections', 'department_forms', 'announcements', 'internal_rules']) {
    const { results } = await env.DB.prepare(`SELECT id, visible_ranks FROM ${table} WHERE department_id = ?1 AND visible_ranks IS NOT NULL`).bind(departmentId).all();
    for (const row of (results || [])) {
      const list = parseRankList(row.visible_ranks) || [];
      if (!list.some((id) => removed.has(id))) continue;
      statements.push(env.DB.prepare(`UPDATE ${table} SET visible_ranks = ?2 WHERE id = ?1`).bind(row.id, JSON.stringify(list.filter((id) => !removed.has(id)))));
    }
  }
  return statements;
}

async function setMemberRank(env, departmentId, discordId, rank, by) {
  await env.DB.prepare('UPDATE roster_member_departments SET rank_id = ?3 WHERE department_id = ?1 AND discord_id = ?2').bind(departmentId, discordId, rank?.id || null).run();
  if (!rank) return;
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  await notify(env, discordId, 'department_rank', `🏷 Tvoje hodnost v oddělení ${department?.name || ''} je teď „${rank.name}“${by ? ` (${by})` : ''}.`, `department/${departmentId}`);
}

async function assignDepartmentRank(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'ranks'))) return json({ ok: false, error: 'Hodnosti přiděluje Chief oddělení.' }, 403);
  const discordId = String(body?.discordId || '');
  const rankId = body?.rankId ? String(body.rankId) : null;
  const [department, member, rank] = await Promise.all([
    env.DB.prepare('SELECT name, ranks_enabled FROM roster_departments WHERE id = ?1').bind(departmentId).first(),
    env.DB.prepare('SELECT rank_id FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first(),
    rankId ? env.DB.prepare('SELECT id, name FROM department_ranks WHERE id = ?1 AND department_id = ?2').bind(rankId, departmentId).first() : null,
  ]);
  if (!department?.ranks_enabled) return json({ ok: false, error: 'Hodnosti má oddělení vypnuté.' }, 400);
  if (!member) return json({ ok: false, error: 'Člověk není v tomhle oddělení.' }, 404);
  if (rankId && !rank) return json({ ok: false, error: 'Hodnost nenalezena.' }, 404);
  if ((member.rank_id || null) === (rank?.id || null)) return json({ ok: true, rankId: rank?.id || null });
  await setMemberRank(env, departmentId, discordId, rank, discordId === session.sub ? null : session.displayName || null);
  await logActivity(env, session, 'department.rank_assign', `${department.name} — ${rank?.name || 'bez hodnosti'}`, { departmentId, discordId });
  return json({ ok: true, rankId: rank?.id || null });
}

async function listDepartmentDeputies(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Zástupce spravuje Chief oddělení.' }, 403);
  const { results } = await env.DB.prepare(
    `SELECT d.*, m.tag, m.number, m.full_name FROM department_deputies d
     JOIN roster_member_departments x ON x.department_id = d.department_id AND x.discord_id = d.discord_id
     LEFT JOIN roster_members m ON m.discord_id = d.discord_id
     WHERE d.department_id = ?1 ORDER BY m.full_name ASC`
  ).bind(departmentId).all();
  return json({
    ok: true,
    rights: Object.entries(DEPUTY_RIGHTS).map(([key, label]) => ({ key, label })),
    deputies: (results || []).map((row) => ({
      discordId: row.discord_id, fullName: row.full_name || row.discord_id, callsign: row.tag ? `${row.tag}-${row.number}` : '',
      rights: [...parseDeputyRights(row.rights)], appointedAt: row.appointed_at, appointedBy: row.appointed_by_name || '',
    })),
  });
}

async function saveDepartmentDeputy(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Zástupce jmenuje Chief oddělení.' }, 403);
  const discordId = String(body?.discordId || '');
  const member = await env.DB.prepare('SELECT is_chief FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first();
  if (!member) return json({ ok: false, error: 'Zástupcem může být jen člen oddělení.' }, 404);
  if (member.is_chief) return json({ ok: false, error: 'Chief zástupce nepotřebuje — smí všechno.' }, 400);
  const rights = [...new Set((Array.isArray(body?.rights) ? body.rights : []).map(String).filter((right) => Object.hasOwn(DEPUTY_RIGHTS, right)))];
  if (!rights.length) return json({ ok: false, error: 'Vyber aspoň jednu věc, kterou zástupce smí.' }, 400);
  const existing = await env.DB.prepare('SELECT 1 AS x FROM department_deputies WHERE department_id = ?1 AND discord_id = ?2').bind(departmentId, discordId).first();
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO department_deputies (department_id, discord_id, rights, appointed_at, appointed_by_name) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(department_id, discord_id) DO UPDATE SET rights = ?3`
  ).bind(departmentId, discordId, JSON.stringify(rights), nowIso, session.displayName || null).run();
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!existing) await notify(env, discordId, 'department_deputy', `⭐ Jsi zástupce chiefa oddělení ${department?.name || ''}. Co smíš, najdeš v menu oddělení.`, `department/${departmentId}`);
  await logActivity(env, session, existing ? 'department.deputy_update' : 'department.deputy_appoint', department?.name || departmentId, { departmentId, discordId, rights });
  return json({ ok: true });
}

async function removeDepartmentDeputy(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Zástupce spravuje Chief oddělení.' }, 403);
  const result = await env.DB.prepare('DELETE FROM department_deputies WHERE department_id = ?1 AND discord_id = ?2').bind(departmentId, String(body?.discordId || '')).run();
  if (!result?.meta?.changes) return json({ ok: false, error: 'Zástupce nenalezen.' }, 404);
  await logActivity(env, session, 'department.deputy_remove', departmentId, { departmentId, discordId: body?.discordId });
  return json({ ok: true });
}

// ---------- department activity checks ----------
// A Chief calls a check for their department; members confirm it in the bar
// on top of the page like the site-wide one.
async function pendingDepartmentChecks(env, session) {
  const nowIso = new Date().toISOString();
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.deadline, c.message, c.created_at, c.department_id, d.name
     FROM activity_checks c
     JOIN roster_member_departments m ON m.department_id = c.department_id AND m.discord_id = ?1
     JOIN roster_departments d ON d.id = c.department_id
     WHERE c.deadline > ?2 AND NOT EXISTS (SELECT 1 FROM activity_check_acks a WHERE a.check_id = c.id AND a.discord_id = ?1)`
  ).bind(session.sub, nowIso).all();
  if (!(results || []).length) return [];
  const onLeave = await membersOnLeave(env, pragueDate(), pragueDate());
  if (onLeave.has(session.sub)) return [];
  return results.map((row) => ({ id: row.id, departmentId: row.department_id, departmentName: row.name, deadline: row.deadline, message: row.message || '' }));
}

async function listDepartmentActivityChecks(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canDepartment(env, session, departmentId, 'activity'))) return json({ ok: false, error: 'Kontroly aktivity oddělení vidí jeho Chief.' }, 403);
  const [{ results }, viewers] = await Promise.all([
    env.DB.prepare('SELECT * FROM activity_checks WHERE department_id = ?1 ORDER BY created_at DESC LIMIT 6').bind(departmentId).all(),
    departmentViewers(env, departmentId),
  ]);
  const checks = [];
  for (const check of (results || [])) checks.push(await activityCheckStatus(env, check, viewers));
  return json({ ok: true, checks, maxDays: ACTIVITY_CHECK_MAX_DAYS });
}

async function startDepartmentActivityCheck(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'activity'))) return json({ ok: false, error: 'Kontrolu aktivity oddělení vyhlašuje jeho Chief.' }, 403);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  const days = Number(body?.days ?? 7);
  if (!Number.isInteger(days) || days < 1 || days > ACTIVITY_CHECK_MAX_DAYS) return json({ ok: false, error: `Termín musí být 1 až ${ACTIVITY_CHECK_MAX_DAYS} dní.` }, 400);
  if (await currentActivityCheck(env, departmentId)) return json({ ok: false, error: 'V oddělení už jedna kontrola běží. Počkej, až skončí.' }, 400);
  const message = String(body?.message || '').slice(0, 500).trim();
  const id = crypto.randomUUID();
  const now = new Date();
  const deadlineDay = addDaysYmd(pragueDate(now), days);
  const deadline = new Date(`${deadlineDay}T21:59:59Z`).toISOString();
  await env.DB.prepare('INSERT INTO activity_checks (id, message, created_by_id, created_by_name, created_at, deadline, department_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(id, message || null, session.sub, session.displayName || null, now.toISOString(), deadline, departmentId).run();
  const members = (await departmentMembers(env, departmentId)).map((member) => member.discordId).filter((discordId) => discordId !== session.sub);
  const text = `Kontrola aktivity oddělení ${department.name}: potvrď do ${czDay(deadlineDay)} na webu tlačítkem „Jsem aktivní“.${message ? ` ${message}` : ''}`;
  for (let i = 0; i < members.length; i += 40) {
    await env.DB.batch(members.slice(i, i + 40).map((discordId) => env.DB.prepare(
      'INSERT INTO notifications (id, discord_id, kind, message, link, read, created_at) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)'
    ).bind(crypto.randomUUID(), discordId, 'activity_check', text, 'home', now.toISOString())));
  }
  await botNotify(env, 'department_notice', members, `🟢 ${text}\n${siteLink(env, 'home')}`);
  await logActivity(env, session, 'department.activity_check_start', `${department.name} do ${czDay(deadlineDay)}`, { id, departmentId });
  return json({ ok: true, id, deadline });
}

async function resolveDepartmentActivityCheck(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'activity'))) return json({ ok: false, error: 'Jen Chief oddělení.' }, 403);
  const resolution = String(body?.resolution || '');
  if (!['resolved', 'discipline', 'offboarded'].includes(resolution)) return json({ ok: false, error: 'Neznámé řešení.' }, 400);
  const check = await env.DB.prepare('SELECT id FROM activity_checks WHERE id = ?1 AND department_id = ?2').bind(String(body?.checkId || ''), departmentId).first();
  if (!check) return json({ ok: false, error: 'Kontrola nenalezena.' }, 404);
  const discordId = String(body?.discordId || '').trim();
  if (!discordId) return json({ ok: false, error: 'Chybí člověk.' }, 400);
  await env.DB.prepare(
    `INSERT INTO activity_check_resolutions (check_id, discord_id, resolution, resolved_by_name, resolved_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(check_id, discord_id) DO UPDATE SET resolution = ?3, resolved_by_name = ?4, resolved_at = ?5`
  ).bind(check.id, discordId, resolution, session.displayName || null, new Date().toISOString()).run();
  return json({ ok: true });
}

// ---------- department messages ("Zpráva chiefovi") list ----------
async function listDepartmentMessages(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const leads = await canDepartment(env, session, departmentId, 'messages');
  const [{ results: mine }, all] = await Promise.all([
    env.DB.prepare(`${LEADERSHIP_LIST_SQL} WHERE t.department_id = ?1 AND t.author_id = ?2 ORDER BY t.updated_at DESC LIMIT 100`).bind(departmentId, session.sub).all(),
    leads ? env.DB.prepare(`${LEADERSHIP_LIST_SQL} WHERE t.department_id = ?1 ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'answered' THEN 1 ELSE 2 END, t.updated_at DESC LIMIT 200`).bind(departmentId).all() : null,
  ]);
  return json({
    ok: true,
    leads,
    mine: (mine || []).map(leadershipThreadView),
    all: leads ? (all.results || []).map(leadershipThreadView) : null,
    waiting: leads ? (all.results || []).filter((row) => row.status === 'open').length : 0,
  });
}

// ---------- department permissions ("Oprávnění") ----------
// The Chief defines what members of the department may do on their own (e.g.
// "Samostatná anestezie"), optionally valid for N days, and grants it. Valid
// permissions also show next to the person in the staff list.
async function departmentPermissionRows(env, departmentId) {
  const [{ results: permissions }, { results: grants }] = await Promise.all([
    env.DB.prepare('SELECT * FROM department_permissions WHERE department_id = ?1 ORDER BY sort_order ASC, name ASC').bind(departmentId).all(),
    env.DB.prepare(
      `SELECT g.*, rm.tag, rm.number, rm.full_name FROM department_permission_grants g LEFT JOIN roster_members rm ON rm.discord_id = g.discord_id
       WHERE g.department_id = ?1 ORDER BY rm.full_name ASC`
    ).bind(departmentId).all(),
  ]);
  return { permissions: permissions || [], grants: grants || [] };
}

function permissionGrantView(row, nowIso) {
  return {
    permissionId: row.permission_id, discordId: row.discord_id, fullName: row.full_name || row.discord_id, callsign: row.tag ? `${row.tag}-${row.number}` : '',
    grantedAt: row.granted_at, grantedBy: row.granted_by_name || '', expiresAt: row.expires_at || null, note: row.note || '',
    expired: Boolean(row.expires_at && row.expires_at <= nowIso),
  };
}

async function getDepartmentPermissions(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const canManage = await canEditDepartment(env, session, departmentId);
  const canEdit = canManage || (await canDepartment(env, session, departmentId, 'permissions'));
  const { permissions, grants } = await departmentPermissionRows(env, departmentId);
  const nowIso = new Date().toISOString();
  const visible = canEdit ? grants : grants.filter((row) => row.discord_id === session.sub);
  return json({
    ok: true,
    canEdit,
    canManage,
    permissions: permissions.map((row) => ({ id: row.id, name: row.name, description: row.description || '', validDays: row.valid_days || null, stage: row.stage || '' })),
    grants: visible.map((row) => permissionGrantView(row, nowIso)),
  });
}

async function saveDepartmentPermission(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Oprávnění spravuje Chief oddělení.' }, 403);
  const name = String(body?.name || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  const description = String(body?.description || '').trim().slice(0, 600);
  const validDays = body?.validDays ? Math.round(Number(body.validDays)) : null;
  const stage = String(body?.stage || '').replace(/\s+/g, ' ').trim().slice(0, 80) || null;
  if (name.length < 2) return json({ ok: false, error: 'Napiš název oprávnění.' }, 400);
  if (validDays !== null && (!Number.isFinite(validDays) || validDays < 1 || validDays > 730)) return json({ ok: false, error: 'Platnost musí být 1 až 730 dní, nebo bez omezení.' }, 400);
  const nowIso = new Date().toISOString();
  if (body?.id) {
    const row = await env.DB.prepare('SELECT id FROM department_permissions WHERE id = ?1 AND department_id = ?2').bind(String(body.id), departmentId).first();
    if (!row) return json({ ok: false, error: 'Oprávnění nenalezeno.' }, 404);
    await env.DB.prepare('UPDATE department_permissions SET name = ?2, description = ?3, valid_days = ?4, stage = ?5 WHERE id = ?1').bind(row.id, name, description || null, validDays, stage).run();
    await logActivity(env, session, 'department.permission_update', name, { departmentId });
    return json({ ok: true, id: row.id });
  }
  const last = await env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS n FROM department_permissions WHERE department_id = ?1').bind(departmentId).first();
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO department_permissions (id, department_id, name, description, valid_days, sort_order, created_at, created_by_name, stage) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)')
    .bind(id, departmentId, name, description || null, validDays, (last?.n || 0) + 10, nowIso, session.displayName || null, stage).run();
  await logActivity(env, session, 'department.permission_create', name, { departmentId });
  return json({ ok: true, id });
}

async function deleteDepartmentPermission(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Oprávnění spravuje Chief oddělení.' }, 403);
  const row = await env.DB.prepare('SELECT id, name FROM department_permissions WHERE id = ?1 AND department_id = ?2').bind(String(body?.id || ''), departmentId).first();
  if (!row) return json({ ok: false, error: 'Oprávnění nenalezeno.' }, 404);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM department_permission_grants WHERE permission_id = ?1').bind(row.id),
    env.DB.prepare('DELETE FROM department_permissions WHERE id = ?1').bind(row.id),
  ]);
  await logActivity(env, session, 'department.permission_delete', row.name, { departmentId });
  return json({ ok: true });
}

async function grantDepartmentPermission(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'permissions'))) return json({ ok: false, error: 'Oprávnění uděluje Chief oddělení.' }, 403);
  const discordId = String(body?.discordId || '');
  const [permission, member] = await Promise.all([
    env.DB.prepare('SELECT * FROM department_permissions WHERE id = ?1 AND department_id = ?2').bind(String(body?.permissionId || ''), departmentId).first(),
    env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first(),
  ]);
  if (!permission) return json({ ok: false, error: 'Oprávnění nenalezeno.' }, 404);
  if (!member) return json({ ok: false, error: 'Oprávnění jde udělit jen členovi oddělení.' }, 404);
  const expiresAt = await givePermission(env, permission, discordId, session.displayName || null, String(body?.note || '').trim().slice(0, 300), discordId !== session.sub);
  await logActivity(env, session, 'department.permission_grant', permission.name, { departmentId, discordId });
  return json({ ok: true, expiresAt });
}

async function givePermission(env, permission, discordId, grantedBy, note, tell = true) {
  const now = new Date();
  const expiresAt = permission.valid_days ? new Date(now.getTime() + permission.valid_days * 86400e3).toISOString() : null;
  await env.DB.prepare(
    `INSERT INTO department_permission_grants (permission_id, discord_id, department_id, granted_at, granted_by_name, expires_at, note) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
     ON CONFLICT(permission_id, discord_id) DO UPDATE SET granted_at = ?4, granted_by_name = ?5, expires_at = ?6, note = ?7, reminded_at = NULL`
  ).bind(permission.id, discordId, permission.department_id, now.toISOString(), grantedBy, expiresAt, note || null).run();
  if (tell) {
    const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(permission.department_id).first();
    await notify(env, discordId, 'department_permission', `🎖 Získal/a jsi oprávnění „${permission.name}“ (${department?.name || 'oddělení'})${expiresAt ? ` do ${czDateLong(pragueDate(new Date(expiresAt)))}` : ''}.`, `department/${permission.department_id}/permissions`);
  }
  return expiresAt;
}

// Postup → Oprávnění: when every task of a phase is ticked for a member, the
// permissions tied to that phase are granted (unless they already hold a valid one).
// A phase is complete for a member when every task of it that applies to them is done.
async function completedStageOf(env, departmentId, discordId, taskId) {
  const state = await memberTaskState(env, departmentId, discordId);
  const stage = state.allTasks.find((task) => task.id === taskId)?.stage;
  if (!stage) return null;
  const tasks = state.tasks.filter((task) => task.stage === stage);
  return tasks.length && tasks.every((task) => state.done.has(task.id)) ? stage : null;
}

async function grantStagePermissions(env, departmentId, discordId, taskId) {
  const task = { stage: await completedStageOf(env, departmentId, discordId, taskId) };
  if (!task.stage) return [];
  const nowIso = new Date().toISOString();
  const { results } = await env.DB.prepare(
    `SELECT p.* FROM department_permissions p WHERE p.department_id = ?1 AND p.stage = ?2
       AND NOT EXISTS (SELECT 1 FROM department_permission_grants g WHERE g.permission_id = p.id AND g.discord_id = ?3 AND (g.expires_at IS NULL OR g.expires_at > ?4))`
  ).bind(departmentId, task.stage, discordId, nowIso).all();
  for (const permission of (results || [])) await givePermission(env, permission, discordId, `automaticky (fáze ${task.stage})`, '', true);
  return (results || []).map((permission) => permission.name);
}

// Postup → Hodnost: completing a phase hands out the rank tied to it — but
// never takes someone back to the rank of an earlier phase.
async function grantStageRank(env, departmentId, discordId, taskId) {
  const stage = await completedStageOf(env, departmentId, discordId, taskId);
  if (!stage) return null;
  const [department, { results: rankRows }, member, { results: taskRows }] = await Promise.all([
    env.DB.prepare('SELECT ranks_enabled FROM roster_departments WHERE id = ?1').bind(departmentId).first(),
    env.DB.prepare('SELECT id, name, stage FROM department_ranks WHERE department_id = ?1 AND stage IS NOT NULL ORDER BY sort_order ASC').bind(departmentId).all(),
    env.DB.prepare('SELECT rank_id FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first(),
    env.DB.prepare('SELECT stage FROM department_tasks WHERE department_id = ?1 ORDER BY sort_order ASC').bind(departmentId).all(),
  ]);
  const rank = (rankRows || []).find((row) => row.stage === stage);
  if (!department?.ranks_enabled || !rank || !member || member.rank_id === rank.id) return null;
  const stageOrder = [...new Set((taskRows || []).map((row) => row.stage).filter(Boolean))];
  const current = (rankRows || []).find((row) => row.id === member.rank_id);
  if (current && stageOrder.indexOf(current.stage) > stageOrder.indexOf(stage)) return null;
  await setMemberRank(env, departmentId, discordId, rank, `automaticky, fáze ${stage}`);
  return rank.name;
}

async function revokeDepartmentPermission(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'permissions'))) return json({ ok: false, error: 'Oprávnění odebírá Chief oddělení.' }, 403);
  const result = await env.DB.prepare('DELETE FROM department_permission_grants WHERE permission_id = ?1 AND discord_id = ?2 AND department_id = ?3')
    .bind(String(body?.permissionId || ''), String(body?.discordId || ''), departmentId).run();
  if (!result?.meta?.changes) return json({ ok: false, error: 'Udělení nenalezeno.' }, 404);
  await logActivity(env, session, 'department.permission_revoke', String(body?.permissionId || ''), { departmentId, discordId: body?.discordId });
  return json({ ok: true });
}

// ---------- department forms ("Formuláře") ----------
// The Chief builds a form (e.g. operation protocol); members fill it in; the
// Chief reviews entries (checked / returned with a note). An entry keeps a
// copy of the fields it was filled against, so editing a form never breaks
// old entries.
const FORM_FIELD_TYPES = new Set(['heading', 'text', 'textarea', 'number', 'date', 'select', 'checkbox']);

function cleanFormFields(input) {
  const used = new Set();
  return (Array.isArray(input) ? input : []).slice(0, 40).map((field, index) => {
    const type = FORM_FIELD_TYPES.has(field?.type) ? field.type : 'text';
    let key = String(field?.key || '').replace(/[^a-z0-9_]/gi, '').slice(0, 24) || `f${index + 1}`;
    while (used.has(key)) key = `${key}_${index}`;
    used.add(key);
    return {
      key, type,
      label: String(field?.label || '').replace(/\s+/g, ' ').trim().slice(0, 120),
      required: type !== 'heading' && field?.required === true,
      options: type === 'select' ? (Array.isArray(field?.options) ? field.options : String(field?.options || '').split('\n')).map((option) => String(option).trim().slice(0, 100)).filter(Boolean).slice(0, 20) : undefined,
    };
  }).filter((field) => field.label && (field.type !== 'select' || field.options.length));
}

function formView(row, counts) {
  let fields = [];
  try { fields = JSON.parse(row.fields || '[]'); } catch { fields = []; }
  return { id: row.id, title: row.title, description: row.description || '', fields, active: Boolean(row.active), updatedAt: row.updated_at, entries: counts?.n || 0, waiting: counts?.waiting || 0, visibleRanks: parseRankList(row.visible_ranks) };
}

function formEntryView(row) {
  let fields = [];
  let answers = {};
  try { fields = JSON.parse(row.fields || '[]'); } catch { fields = []; }
  try { answers = JSON.parse(row.answers || '{}'); } catch { answers = {}; }
  return {
    id: row.id, formId: row.form_id, formTitle: row.form_title, authorId: row.author_id, authorName: row.author_name || '', fields, answers,
    status: row.status, reviewNote: row.review_note || '', reviewedBy: row.reviewed_by_name || '', reviewedAt: row.reviewed_at || null,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

async function listDepartmentForms(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const canBuild = await canEditDepartment(env, session, departmentId);
  const canEdit = canBuild || (await canDepartment(env, session, departmentId, 'forms'));
  const [{ results: forms }, { results: counts }] = await Promise.all([
    env.DB.prepare(`SELECT * FROM department_forms WHERE department_id = ?1 ${canEdit ? '' : 'AND active = 1'} ORDER BY sort_order ASC, title ASC`).bind(departmentId).all(),
    env.DB.prepare(`SELECT form_id, COUNT(*) AS n, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS waiting FROM department_form_entries WHERE department_id = ?1 ${canEdit ? '' : 'AND author_id = ?2'} GROUP BY form_id`)
      .bind(...(canEdit ? [departmentId] : [departmentId, session.sub])).all(),
  ]);
  const byForm = new Map((counts || []).map((row) => [row.form_id, row]));
  const scope = await rankScope(env, session, departmentId);
  return json({ ok: true, canEdit, canBuild, forms: (forms || []).filter((row) => rankAllows(scope, row.visible_ranks)).map((row) => formView(row, byForm.get(row.id))) });
}

async function saveDepartmentForm(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Formuláře spravuje Chief oddělení.' }, 403);
  const title = String(body?.title || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const description = String(body?.description || '').trim().slice(0, 1000);
  const fields = cleanFormFields(body?.fields);
  if (title.length < 2) return json({ ok: false, error: 'Dej formuláři název.' }, 400);
  if (!fields.some((field) => field.type !== 'heading')) return json({ ok: false, error: 'Formulář potřebuje aspoň jedno pole k vyplnění.' }, 400);
  const nowIso = new Date().toISOString();
  const active = body?.active === false ? 0 : 1;
  const visibleRanks = await cleanVisibleRanks(env, departmentId, body?.visibleRanks);
  if (body?.id) {
    const row = await env.DB.prepare('SELECT id FROM department_forms WHERE id = ?1 AND department_id = ?2').bind(String(body.id), departmentId).first();
    if (!row) return json({ ok: false, error: 'Formulář nenalezen.' }, 404);
    await env.DB.prepare('UPDATE department_forms SET title = ?2, description = ?3, fields = ?4, active = ?5, updated_at = ?6, visible_ranks = ?7 WHERE id = ?1')
      .bind(row.id, title, description || null, JSON.stringify(fields), active, nowIso, visibleRanks).run();
    await logActivity(env, session, 'department.form_update', title, { departmentId });
    return json({ ok: true, id: row.id });
  }
  const last = await env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS n FROM department_forms WHERE department_id = ?1').bind(departmentId).first();
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO department_forms (id, department_id, title, description, fields, active, sort_order, created_at, created_by_name, updated_at, visible_ranks) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?8, ?10)')
    .bind(id, departmentId, title, description || null, JSON.stringify(fields), active, (last?.n || 0) + 10, nowIso, session.displayName || null, visibleRanks).run();
  await logActivity(env, session, 'department.form_create', title, { departmentId });
  return json({ ok: true, id });
}

async function deleteDepartmentForm(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Formuláře spravuje Chief oddělení.' }, 403);
  const row = await env.DB.prepare('SELECT id, title FROM department_forms WHERE id = ?1 AND department_id = ?2').bind(String(body?.id || ''), departmentId).first();
  if (!row) return json({ ok: false, error: 'Formulář nenalezen.' }, 404);
  // filled-in entries are records: they stay (with their own copy of the fields)
  await env.DB.prepare('DELETE FROM department_forms WHERE id = ?1').bind(row.id).run();
  await logActivity(env, session, 'department.form_delete', row.title, { departmentId });
  return json({ ok: true });
}

async function listDepartmentFormEntries(request, env, session) {
  const url = new URL(request.url);
  const departmentId = String(url.searchParams.get('departmentId') || '');
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const canEdit = await canDepartment(env, session, departmentId, 'forms');
  const formId = String(url.searchParams.get('formId') || '');
  const id = String(url.searchParams.get('id') || '');
  const where = ['department_id = ?1'];
  const args = [departmentId];
  if (!canEdit) { args.push(session.sub); where.push(`author_id = ?${args.length}`); }
  if (formId) { args.push(formId); where.push(`form_id = ?${args.length}`); }
  if (id) { args.push(id); where.push(`id = ?${args.length}`); }
  const { results } = await env.DB.prepare(`SELECT * FROM department_form_entries WHERE ${where.join(' AND ')} ORDER BY CASE status WHEN 'new' THEN 0 ELSE 1 END, created_at DESC LIMIT 200`).bind(...args).all();
  return json({ ok: true, canEdit, entries: (results || []).map(formEntryView) });
}

function cleanFormAnswers(fields, input) {
  const answers = {};
  const missing = [];
  for (const field of fields) {
    if (field.type === 'heading') continue;
    const raw = input?.[field.key];
    let value;
    if (field.type === 'checkbox') value = raw === true;
    else if (field.type === 'number') value = raw === '' || raw === null || raw === undefined || !Number.isFinite(Number(raw)) ? '' : String(Number(raw));
    else if (field.type === 'date') value = isYmd(String(raw || '')) ? String(raw) : '';
    else if (field.type === 'select') value = field.options.includes(String(raw || '')) ? String(raw) : '';
    else value = String(raw ?? '').trim().slice(0, field.type === 'textarea' ? 6000 : 300);
    if (field.required && (value === '' || value === false)) missing.push(field.label);
    answers[field.key] = value;
  }
  return { answers, missing };
}

async function saveDepartmentFormEntry(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const nowIso = new Date().toISOString();
  if (body?.id) {
    const entry = await env.DB.prepare('SELECT * FROM department_form_entries WHERE id = ?1 AND department_id = ?2').bind(String(body.id), departmentId).first();
    if (!entry || entry.author_id !== session.sub) return json({ ok: false, error: 'Záznam nenalezen.' }, 404);
    if (entry.status === 'checked') return json({ ok: false, error: 'Zkontrolovaný záznam už upravit nejde.' }, 400);
    const { answers, missing } = cleanFormAnswers(JSON.parse(entry.fields || '[]'), body?.answers);
    if (missing.length) return json({ ok: false, error: `Vyplň: ${missing.join(', ')}.` }, 400);
    await env.DB.prepare("UPDATE department_form_entries SET answers = ?2, status = 'new', updated_at = ?3 WHERE id = ?1").bind(entry.id, JSON.stringify(answers), nowIso).run();
    return json({ ok: true, id: entry.id });
  }
  const form = await env.DB.prepare('SELECT * FROM department_forms WHERE id = ?1 AND department_id = ?2 AND active = 1').bind(String(body?.formId || ''), departmentId).first();
  if (!form || !rankAllows(await rankScope(env, session, departmentId), form.visible_ranks)) return json({ ok: false, error: 'Formulář nenalezen.' }, 404);
  const fields = JSON.parse(form.fields || '[]');
  const { answers, missing } = cleanFormAnswers(fields, body?.answers);
  if (missing.length) return json({ ok: false, error: `Vyplň: ${missing.join(', ')}.` }, 400);
  const member = await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  const authorName = member ? `${member.tag}-${member.number} ${member.full_name}` : session.displayName || '';
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO department_form_entries (id, form_id, department_id, author_id, author_name, form_title, fields, answers, status, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 'new', ?9, ?9)`
  ).bind(id, form.id, departmentId, session.sub, authorName, form.title, form.fields, JSON.stringify(answers), nowIso).run();
  const chiefs = (await departmentLeaders(env, departmentId, 'forms')).filter((discordId) => discordId !== session.sub);
  for (const discordId of chiefs) await notify(env, discordId, 'department_form', `📋 ${authorName} vyplnil/a formulář „${form.title}“.`, `department/${departmentId}/forms/entry-${id}`);
  return json({ ok: true, id });
}

async function reviewDepartmentFormEntry(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'forms'))) return json({ ok: false, error: 'Záznamy kontroluje Chief oddělení.' }, 403);
  const status = String(body?.status || '');
  if (!['checked', 'returned', 'new'].includes(status)) return json({ ok: false, error: 'Neznámý stav.' }, 400);
  const entry = await env.DB.prepare('SELECT * FROM department_form_entries WHERE id = ?1 AND department_id = ?2').bind(String(body?.id || ''), departmentId).first();
  if (!entry) return json({ ok: false, error: 'Záznam nenalezen.' }, 404);
  const note = String(body?.note || '').trim().slice(0, 1000);
  if (status === 'returned' && note.length < 3) return json({ ok: false, error: 'Napiš, co je potřeba opravit.' }, 400);
  const nowIso = new Date().toISOString();
  await env.DB.prepare('UPDATE department_form_entries SET status = ?2, review_note = ?3, reviewed_by_name = ?4, reviewed_at = ?5, updated_at = ?5 WHERE id = ?1')
    .bind(entry.id, status, note || null, status === 'new' ? null : session.displayName || null, nowIso).run();
  if (status !== 'new' && entry.author_id !== session.sub) {
    await notify(env, entry.author_id, 'department_form', status === 'checked' ? `✅ Tvůj záznam „${entry.form_title}“ byl zkontrolován.` : `↩️ Tvůj záznam „${entry.form_title}“ je vrácený k opravě: ${note}`, `department/${departmentId}/forms/entry-${entry.id}`);
  }
  return json({ ok: true });
}

async function deleteDepartmentFormEntry(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  const entry = await env.DB.prepare('SELECT * FROM department_form_entries WHERE id = ?1 AND department_id = ?2').bind(String(body?.id || ''), departmentId).first();
  if (!entry) return json({ ok: false, error: 'Záznam nenalezen.' }, 404);
  const chief = await canDepartment(env, session, departmentId, 'forms');
  if (!chief && !(entry.author_id === session.sub && entry.status !== 'checked')) return json({ ok: false, error: 'Tenhle záznam smazat nemůžeš.' }, 403);
  await env.DB.prepare('DELETE FROM department_form_entries WHERE id = ?1').bind(entry.id).run();
  await logActivity(env, session, 'department.form_entry_delete', entry.form_title, { departmentId });
  return json({ ok: true });
}

// ---------- Návrhy na pochvalu: Chief → vedení ----------
// Only members of the Chief's own department can be proposed; leadership decides in Ke schválení.
async function listCommendationProposals(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canDepartment(env, session, departmentId, 'people'))) return json({ ok: false, error: 'Navrhnout pochvalu může chief oddělení (nebo zástupce s oprávněním vést složky).' }, 403);
  const [{ results: members }, { results: proposals }] = await Promise.all([
    env.DB.prepare('SELECT m.discord_id, m.tag, m.number, m.full_name FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.department_id = ?1 ORDER BY m.full_name COLLATE NOCASE').bind(departmentId).all(),
    env.DB.prepare('SELECT * FROM commendation_requests WHERE department_id = ?1 ORDER BY created_at DESC LIMIT 50').bind(departmentId).all(),
  ]);
  return json({
    ok: true,
    members: (members || []).filter((m) => String(m.discord_id) !== String(session.sub)).map((m) => ({ discordId: String(m.discord_id), name: m.full_name, callsign: m.tag ? `${m.tag}-${m.number}` : '' })),
    proposals: (proposals || []).map((r) => ({ id: r.id, memberName: r.member_name, reason: r.reason, proposedBy: r.proposed_by_name || '', status: r.status, createdAt: r.created_at, decidedAt: r.decided_at, decidedBy: r.decided_by_name || '', note: r.decision_note || '' })),
  });
}

async function proposeCommendation(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readJsonBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'people'))) return json({ ok: false, error: 'Navrhnout pochvalu může chief oddělení (nebo zástupce s oprávněním vést složky).' }, 403);
  const discordId = String(body?.discordId || '');
  const reason = String(body?.reason || '').replace(/\r/g, '').trim().slice(0, 1500);
  if (!reason || reason.length < 10) return json({ ok: false, error: 'Napiš, za co pochvalu navrhuješ (aspoň pár slov).' }, 400);
  if (discordId === String(session.sub)) return json({ ok: false, error: 'Sám sebe na pochvalu navrhnout nejde.' }, 400);
  const member = await env.DB.prepare('SELECT m.full_name, m.tag, m.number FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.department_id = ?1 AND d.discord_id = ?2').bind(departmentId, discordId).first();
  if (!member) return json({ ok: false, error: 'Navrhnout jde jen člena tohoto oddělení.' }, 400);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  const id = crypto.randomUUID();
  const label = `${member.tag}-${member.number} ${member.full_name}`;
  await env.DB.prepare('INSERT INTO commendation_requests (id, department_id, department_name, discord_id, member_name, reason, proposed_by_id, proposed_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)')
    .bind(id, departmentId, department?.name || null, discordId, label, reason, session.sub, session.displayName || null, new Date().toISOString()).run();
  await logActivity(env, session, 'commendation.propose', `${label} (${department?.name || 'oddělení'})`, { id, departmentId });
  const admins = await adminDiscordIds(env);
  for (const adminId of admins) await notify(env, adminId, 'commendation_request', `🏅 ${session.displayName || 'Chief'} navrhuje pochvalu pro ${label} (${department?.name || 'oddělení'}).`, 'admin/approvals');
  await botNotify(env, 'commendation_request', admins, `🏅 **Návrh na pochvalu** — ${label} (${department?.name || 'oddělení'})\nNavrhuje: ${session.displayName || 'chief'}\n„${reason.slice(0, 300)}${reason.length > 300 ? '…' : ''}“\n${siteLink(env, 'admin/approvals')}`);
  return json({ ok: true, id });
}

async function decideCommendation(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Pochvalu schvaluje vedení.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readJsonBody(request);
  const row = await env.DB.prepare('SELECT * FROM commendation_requests WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Návrh nenalezen.' }, 404);
  if (row.status !== 'pending') return json({ ok: false, error: 'O návrhu už je rozhodnuto.' }, 400);
  const at = new Date().toISOString();
  const note = String(body?.note || '').trim().slice(0, 500) || null;
  if (body?.approve) {
    const disciplineId = crypto.randomUUID();
    const reason = `${row.reason}\n\n(Návrh: ${row.proposed_by_name || 'chief'}, ${row.department_name || 'oddělení'})`;
    await env.DB.batch([
      env.DB.prepare('INSERT INTO discipline_records (id, discord_id, member_name, kind, reason, created_by_id, created_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
        .bind(disciplineId, row.discord_id, row.member_name.replace(/^[^ ]+ /, ''), 'commendation', reason, session.sub, session.displayName || null, at),
      env.DB.prepare("UPDATE commendation_requests SET status = 'approved', decided_at = ?2, decided_by_name = ?3, decision_note = ?4, discipline_id = ?5 WHERE id = ?1").bind(row.id, at, session.displayName || null, note, disciplineId),
    ]);
    await notify(env, row.discord_id, 'commendation', `🏅 Dostal/a jsi pochvalu od vedení: ${row.reason.slice(0, 180)}`, 'me');
    await notify(env, row.proposed_by_id, 'commendation_result', `✅ Vedení schválilo tvůj návrh na pochvalu pro ${row.member_name}.`, `department/${row.department_id}/commendations`);
    await botNotify(env, 'commendation_received', [row.discord_id], `🏅 **Dostal/a jsi pochvalu od vedení nemocnice!**\n„${row.reason.slice(0, 400)}${row.reason.length > 400 ? '…' : ''}“\nNavrhl/a: ${row.proposed_by_name || 'chief'} (${row.department_name || 'oddělení'})`);
    await botNotify(env, 'commendation_result', [row.proposed_by_id], `✅ Vedení schválilo tvůj návrh na pochvalu pro **${row.member_name}**.`);
  } else {
    await env.DB.prepare("UPDATE commendation_requests SET status = 'rejected', decided_at = ?2, decided_by_name = ?3, decision_note = ?4 WHERE id = ?1").bind(row.id, at, session.displayName || null, note).run();
    await notify(env, row.proposed_by_id, 'commendation_result', `❌ Vedení neschválilo návrh na pochvalu pro ${row.member_name}${note ? `: ${note}` : '.'}`, `department/${row.department_id}/commendations`);
    await botNotify(env, 'commendation_result', [row.proposed_by_id], `❌ Vedení neschválilo návrh na pochvalu pro **${row.member_name}**${note ? `\nDůvod: ${note}` : '.'}\n${siteLink(env, `department/${row.department_id}/commendations`)}`);
  }
  await logActivity(env, session, body?.approve ? 'commendation.approve' : 'commendation.reject', row.member_name, { id: row.id });
  return json({ ok: true });
}

// ---------- Správa oddělení: what waits for the Chief (and deputies, per their rights) ----------
async function departmentManageOverview(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  const may = async (right) => canDepartment(env, session, departmentId, right);
  const [chief, messages, accreditations, forms, tests] = await Promise.all([
    canEditDepartment(env, session, departmentId), may('messages'), may('accreditations'), may('forms'), may('tests'),
  ]);
  const handler = !chief && Boolean(await env.DB.prepare('SELECT 1 FROM public_forms WHERE department_id = ?1 AND handlers LIKE ?2').bind(departmentId, `%"${session.sub}"%`).first());
  if (!chief && !messages && !accreditations && !forms && !tests && !handler) return json({ ok: false, error: 'Správu oddělení vidí chief, jeho zástupci a vedení.' }, 403);
  const count = (sql) => env.DB.prepare(sql).bind(departmentId).first().then((row) => row?.n || 0).catch(() => 0);
  const [openMessages, pendingAccreditations, formsWaiting, publicWaiting, testsToGrade, onDuty, members] = await Promise.all([
    messages ? count("SELECT COUNT(*) AS n FROM leadership_threads WHERE department_id = ?1 AND status = 'open'") : null,
    accreditations ? count("SELECT COUNT(*) AS n FROM department_accreditation_requests WHERE department_id = ?1 AND status = 'pending'") : null,
    forms ? count("SELECT COUNT(*) AS n FROM department_form_entries WHERE department_id = ?1 AND status = 'new'") : null,
    forms || handler ? count("SELECT COUNT(*) AS n FROM public_form_responses WHERE department_id = ?1 AND status = 'new'") : null,
    tests ? count("SELECT COUNT(*) AS n FROM tests WHERE department_id = ?1 AND status = 'submitted' AND grade IS NULL") : null,
    env.DB.prepare(`SELECT m.tag, m.number, m.full_name FROM duty_shifts s JOIN roster_member_departments d ON d.discord_id = s.discord_id AND d.department_id = ?1
                    JOIN roster_members m ON m.discord_id = s.discord_id WHERE s.ended_at IS NULL ORDER BY s.started_at ASC`).bind(departmentId).all().then((r) => r.results || []).catch(() => []),
    count('SELECT COUNT(*) AS n FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.department_id = ?1'),
  ]);
  // who of the department wrote what in the last 7 days (as author or crew / team)
  const since = new Date(Date.now() - 7 * 86400e3).toISOString();
  const [{ results: people }, { results: weekCalls }, { results: weekRecords }] = await Promise.all([
    env.DB.prepare('SELECT m.discord_id, m.tag, m.number, m.full_name FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.department_id = ?1 ORDER BY m.full_name COLLATE NOCASE').bind(departmentId).all(),
    env.DB.prepare('SELECT author_id, team_json FROM call_reports WHERE created_at >= ?1 AND cancelled_at IS NULL').bind(since).all().catch(() => ({ results: [] })),
    env.DB.prepare("SELECT issued_by_id, fields_json FROM medical_records WHERE created_at >= ?1 AND cancelled_at IS NULL AND kind IN ('report', 'surgery')").bind(since).all().catch(() => ({ results: [] })),
  ]);
  const tally = new Map((people || []).map((row) => [String(row.discord_id), { calls: 0, records: 0 }]));
  const bump = (id, key) => { const entry = tally.get(String(id)); if (entry) entry[key] += 1; };
  const parse = (text, fallback) => { try { return JSON.parse(text || '') ?? fallback; } catch { return fallback; } };
  for (const row of weekCalls || []) for (const id of new Set([row.author_id, ...parse(row.team_json, []).map((m) => m.id)])) bump(id, 'calls');
  for (const row of weekRecords || []) for (const id of new Set([row.issued_by_id, ...(parse(row.fields_json, {})._team || []).map((m) => m.id)])) bump(id, 'records');
  return json({
    ok: true, members, openMessages, pendingAccreditations, formsWaiting, publicWaiting, testsToGrade,
    onDuty: onDuty.map((row) => ({ callsign: row.tag ? `${row.tag}-${row.number}` : '', name: row.full_name })),
    week: (people || []).map((row) => ({ callsign: row.tag ? `${row.tag}-${row.number}` : '', name: row.full_name, ...tally.get(String(row.discord_id)) }))
      .sort((x, y) => (y.calls + y.records) - (x.calls + x.records) || x.name.localeCompare(y.name, 'cs')),
  });
}

// ---------- Administrace → Přehled oddělení ----------
async function departmentsOverview(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const nowIso = new Date().toISOString();
  const [departments, { results: links }, { results: messages }, { results: checks }, completion, , { results: accreditations }, { results: forms }, { results: news }] = await Promise.all([
    loadRosterDepartments(env),
    env.DB.prepare('SELECT d.department_id, d.discord_id, d.is_chief, m.full_name, m.tag, m.number FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1').all(),
    env.DB.prepare("SELECT department_id, COUNT(*) AS n, MIN(updated_at) AS oldest FROM leadership_threads WHERE department_id IS NOT NULL AND status = 'open' GROUP BY department_id").all(),
    env.DB.prepare(`SELECT c.department_id, c.id, c.created_at, c.deadline, (SELECT COUNT(*) FROM activity_check_acks a WHERE a.check_id = c.id) AS acked
                    FROM activity_checks c WHERE c.department_id IS NOT NULL AND c.created_at = (SELECT MAX(x.created_at) FROM activity_checks x WHERE x.department_id = c.department_id)`).all(),
    departmentCompletion(env),
    null,
    env.DB.prepare("SELECT department_id, COUNT(*) AS n FROM department_accreditation_requests WHERE status = 'pending' GROUP BY department_id").all(),
    env.DB.prepare("SELECT department_id, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS waiting FROM department_form_entries GROUP BY department_id").all(),
    env.DB.prepare('SELECT department_id, MAX(created_at) AS last FROM announcements WHERE department_id IS NOT NULL GROUP BY department_id').all(),
  ]);
  const by = (rows, key = 'department_id') => new Map((rows || []).map((row) => [row[key], row]));
  const messageBy = by(messages);
  const checkBy = by(checks);
  const accBy = by(accreditations);
  const formBy = by(forms);
  const newsBy = by(news);
  return json({
    ok: true,
    departments: departments.map((department) => {
      const people = (links || []).filter((row) => row.department_id === department.id);
      const { tasks: taskTotal, finished: finishedPeople } = completion(department.id);
      const finished = finishedPeople.length;
      const check = checkBy.get(department.id);
      return {
        id: department.id,
        name: department.name,
        members: people.length,
        chiefs: people.filter((row) => row.is_chief).map((row) => `${row.tag}-${row.number} ${row.full_name}`),
        openMessages: messageBy.get(department.id)?.n || 0,
        oldestOpenMessage: messageBy.get(department.id)?.oldest || null,
        lastCheck: check ? { createdAt: check.created_at, deadline: check.deadline, open: check.deadline > nowIso, acked: check.acked } : null,
        progress: taskTotal ? { tasks: taskTotal, finished } : null,
        pendingAccreditations: accBy.get(department.id)?.n || 0,
        formsWaiting: formBy.get(department.id)?.waiting || 0,
        lastAnnouncement: newsBy.get(department.id)?.last || null,
      };
    }),
  });
}

// ---------- "Zaměstnanci": a folder per member, kept by the Chief ----------
// Notes and files about a member. Private to the Chief/admins unless shared,
// then the member sees the item in "Moje složka". Folders outlive membership
// (a former member's folder stays for the record).
const DEPT_FOLDER_FILE_MAX_BYTES = 5 * 1024 * 1024;
// a department's Chief (and leadership) may upload bigger files — mostly PDFs
const DEPT_CHIEF_FILE_MAX_BYTES = 20 * 1024 * 1024;

function folderItemView(row) {
  return {
    id: row.id, kind: row.kind, title: row.title, content: row.content || '', filename: row.filename || '', contentType: row.content_type || '',
    size: row.size || 0, shared: Boolean(row.shared), createdAt: row.created_at, createdBy: row.created_by_name || '', updatedAt: row.updated_at,
    url: row.kind === 'file' ? `/api/department/folder/file?id=${encodeURIComponent(row.id)}` : '',
  };
}

async function listDepartmentFolders(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canDepartment(env, session, departmentId, 'people'))) return json({ ok: false, error: 'Složky zaměstnanců vidí jen Chief oddělení.' }, 403);
  const [members, { results }] = await Promise.all([
    departmentMembers(env, departmentId),
    env.DB.prepare(
      `SELECT i.discord_id, COUNT(*) AS n, MAX(i.updated_at) AS last, rm.tag, rm.number, rm.full_name
       FROM department_member_items i LEFT JOIN roster_members rm ON rm.discord_id = i.discord_id
       WHERE i.department_id = ?1 GROUP BY i.discord_id`
    ).bind(departmentId).all(),
  ]);
  const counts = new Map((results || []).map((row) => [row.discord_id, row]));
  const current = new Set(members.map((member) => member.discordId));
  return json({
    ok: true,
    members: members.map((member) => ({ ...member, items: counts.get(member.discordId)?.n || 0, lastAt: counts.get(member.discordId)?.last || null })),
    former: (results || []).filter((row) => !current.has(row.discord_id)).map((row) => ({
      discordId: row.discord_id, fullName: row.full_name || row.discord_id, callsign: row.tag ? `${row.tag}-${row.number}` : '', items: row.n, lastAt: row.last,
    })),
  });
}

async function getDepartmentFolder(request, env, session) {
  const url = new URL(request.url);
  const departmentId = String(url.searchParams.get('departmentId') || '');
  const discordId = String(url.searchParams.get('discordId') || session.sub);
  const canEdit = await canDepartment(env, session, departmentId, 'people');
  if (!canEdit && (discordId !== session.sub || !(await canViewDepartment(env, session, departmentId)))) return json({ ok: false, error: 'Tuhle složku nevidíš.' }, 403);
  const [person, { results }] = await Promise.all([
    env.DB.prepare('SELECT tag, number, full_name, phone, active FROM roster_members WHERE discord_id = ?1').bind(discordId).first(),
    env.DB.prepare(`SELECT * FROM department_member_items WHERE department_id = ?1 AND discord_id = ?2 ${canEdit ? '' : 'AND shared = 1'} ORDER BY created_at DESC`).bind(departmentId, discordId).all(),
  ]);
  return json({
    ok: true,
    canEdit,
    person: { discordId, fullName: person?.full_name || discordId, callsign: person ? `${person.tag}-${person.number}` : '', phone: person?.phone || '', active: Boolean(person?.active) },
    items: (results || []).map(folderItemView),
  });
}

async function saveDepartmentFolderNote(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'people'))) return json({ ok: false, error: 'Do složek zaměstnanců píše jen Chief oddělení.' }, 403);
  const title = String(body?.title || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const content = String(body?.content || '').trim().slice(0, 20000);
  if (!title) return json({ ok: false, error: 'Dej poznámce název.' }, 400);
  const shared = body?.shared === true ? 1 : 0;
  const nowIso = new Date().toISOString();
  if (body?.id) {
    const row = await env.DB.prepare('SELECT id, kind FROM department_member_items WHERE id = ?1 AND department_id = ?2').bind(String(body.id), departmentId).first();
    if (!row) return json({ ok: false, error: 'Položka nenalezena.' }, 404);
    if (row.kind === 'note') {
      await env.DB.prepare('UPDATE department_member_items SET title = ?2, content = ?3, shared = ?4, updated_at = ?5 WHERE id = ?1').bind(row.id, title, content || null, shared, nowIso).run();
    } else {
      await env.DB.prepare('UPDATE department_member_items SET title = ?2, shared = ?3, updated_at = ?4 WHERE id = ?1').bind(row.id, title, shared, nowIso).run();
    }
    return json({ ok: true, id: row.id });
  }
  const discordId = String(body?.discordId || '');
  const known = await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first();
  if (!known) return json({ ok: false, error: 'Člověk není v tomhle oddělení.' }, 404);
  const id = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO department_member_items (id, department_id, discord_id, kind, title, content, shared, created_at, created_by_name, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?8)'
  ).bind(id, departmentId, discordId, 'note', title, content || null, shared, nowIso, session.displayName || null).run();
  await logActivity(env, session, 'department.folder_note', title, { departmentId, discordId });
  if (shared && discordId !== session.sub) await notify(env, discordId, 'department_folder', `📁 Do tvé složky v oddělení přibylo: „${title}“.`, `department/${departmentId}/people`);
  return json({ ok: true, id });
}

async function uploadDepartmentFolderFile(request, env, session) {
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: 'Neplatný požadavek.' }, 400); }
  const departmentId = String(form.get('departmentId') || '');
  const discordId = String(form.get('discordId') || '');
  const file = form.get('file');
  if (!(await canDepartment(env, session, departmentId, 'people'))) return json({ ok: false, error: 'Do složek zaměstnanců přidává jen Chief oddělení.' }, 403);
  if (!(file instanceof File)) return json({ ok: false, error: 'Chybí soubor.' }, 400);
  if (!DEPT_ATTACHMENT_ALLOWED_TYPES.has(file.type)) return json({ ok: false, error: 'Povolené jsou jen obrázky (PNG/JPEG/WEBP/GIF) nebo PDF.' }, 400);
  const chief = await canEditDepartment(env, session, departmentId);
  if (file.size > (chief ? DEPT_CHIEF_FILE_MAX_BYTES : DEPT_FOLDER_FILE_MAX_BYTES)) return json({ ok: false, error: `Soubor je moc velký (max ${chief ? 20 : 5} MB).` }, 400);
  const known = await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first();
  if (!known) return json({ ok: false, error: 'Člověk není v tomhle oddělení.' }, 404);
  const id = crypto.randomUUID();
  const filename = String(file.name || 'soubor').slice(0, 180);
  const title = String(form.get('title') || '').replace(/\s+/g, ' ').trim().slice(0, 160) || filename;
  const shared = form.get('shared') === '1' ? 1 : 0;
  const key = `dept-folder/${departmentId}/${discordId}/${id}`;
  await env.DEPT_FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO department_member_items (id, department_id, discord_id, kind, title, r2_key, filename, content_type, size, shared, created_at, created_by_name, updated_at)
     VALUES (?1, ?2, ?3, 'file', ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?10)`
  ).bind(id, departmentId, discordId, title, key, filename, file.type, file.size, shared, nowIso, session.displayName || null).run();
  await logActivity(env, session, 'department.folder_file', filename, { departmentId, discordId });
  if (shared && discordId !== session.sub) await notify(env, discordId, 'department_folder', `📁 Do tvé složky v oddělení přibylo: „${title}“.`, `department/${departmentId}/people`);
  return json({ ok: true, id });
}

async function getDepartmentFolderFile(request, env, session) {
  const row = await env.DB.prepare('SELECT * FROM department_member_items WHERE id = ?1 AND kind = ?2').bind(String(new URL(request.url).searchParams.get('id') || ''), 'file').first();
  if (!row) return json({ ok: false, error: 'Soubor nenalezen.' }, 404);
  const allowed = (await canDepartment(env, session, row.department_id, 'people')) || (row.shared && row.discord_id === session.sub);
  if (!allowed) return json({ ok: false, error: 'Tenhle soubor nevidíš.' }, 403);
  const object = env.DEPT_FILES ? await env.DEPT_FILES.get(row.r2_key) : null;
  if (!object) return json({ ok: false, error: 'Soubor nenalezen v úložišti.' }, 404);
  return new Response(object.body, { headers: { ...securityHeaders(row.content_type), 'Content-Disposition': contentDisposition(row.filename) } });
}

async function deleteDepartmentFolderItem(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'people'))) return json({ ok: false, error: 'Ze složek maže jen Chief oddělení.' }, 403);
  const row = await env.DB.prepare('SELECT * FROM department_member_items WHERE id = ?1 AND department_id = ?2').bind(String(body?.id || ''), departmentId).first();
  if (!row) return json({ ok: false, error: 'Položka nenalezena.' }, 404);
  await env.DB.prepare('DELETE FROM department_member_items WHERE id = ?1').bind(row.id).run();
  if (row.r2_key && env.DEPT_FILES) await env.DEPT_FILES.delete(row.r2_key).catch(() => {});
  await logActivity(env, session, 'department.folder_delete', row.title, { departmentId, discordId: row.discord_id });
  return json({ ok: true });
}

// ---------- department logo ----------
// The client crops and shrinks the picture to a 256 px square before upload,
// so 512 KB is plenty. Logos are not sensitive: any signed-in person may load one.
const DEPT_LOGO_MAX_BYTES = 512 * 1024;
const DEPT_LOGO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function departmentLogoUrl(row) {
  return row?.logo_key ? `/api/department/logo?id=${encodeURIComponent(row.id)}&v=${encodeURIComponent(row.logo_updated_at || '')}` : '';
}

async function getDepartmentLogo(request, env) {
  if (!env.DEPT_FILES) return new Response('Not found', { status: 404 });
  const row = await env.DB.prepare('SELECT logo_key FROM roster_departments WHERE id = ?1').bind(String(new URL(request.url).searchParams.get('id') || '')).first();
  const object = row?.logo_key ? await env.DEPT_FILES.get(row.logo_key) : null;
  if (!object) return new Response('Not found', { status: 404 });
  return new Response(object.body, {
    headers: { ...securityHeaders(object.httpMetadata?.contentType || 'image/webp'), 'Cache-Control': 'private, max-age=86400' },
  });
}

async function uploadDepartmentLogo(request, env, session) {
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: 'Neplatný požadavek.' }, 400); }
  const departmentId = String(form.get('departmentId') || '');
  const file = form.get('file');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Logo mění Chief oddělení.' }, 403);
  if (!(file instanceof File)) return json({ ok: false, error: 'Chybí obrázek.' }, 400);
  if (!DEPT_LOGO_TYPES.has(file.type)) return json({ ok: false, error: 'Logo musí být obrázek PNG, JPEG, WEBP nebo GIF.' }, 400);
  if (file.size > DEPT_LOGO_MAX_BYTES) return json({ ok: false, error: 'Obrázek je moc velký.' }, 400);
  const row = await env.DB.prepare('SELECT id, name, logo_key FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!row) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  const key = `dept-logo/${departmentId}/${crypto.randomUUID()}`;
  await env.DEPT_FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  const nowIso = new Date().toISOString();
  await env.DB.prepare('UPDATE roster_departments SET logo_key = ?2, logo_updated_at = ?3 WHERE id = ?1').bind(departmentId, key, nowIso).run();
  if (row.logo_key) await env.DEPT_FILES.delete(row.logo_key).catch(() => {});
  await logActivity(env, session, 'department.logo_upload', row.name, { departmentId });
  return json({ ok: true, logoUrl: departmentLogoUrl({ id: departmentId, logo_key: key, logo_updated_at: nowIso }) });
}

async function deleteDepartmentLogo(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Logo mění Chief oddělení.' }, 403);
  const row = await env.DB.prepare('SELECT name, logo_key FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!row) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  await env.DB.prepare('UPDATE roster_departments SET logo_key = NULL, logo_updated_at = NULL WHERE id = ?1').bind(departmentId).run();
  if (row.logo_key && env.DEPT_FILES) await env.DEPT_FILES.delete(row.logo_key).catch(() => {});
  await logActivity(env, session, 'department.logo_delete', row.name, { departmentId });
  return json({ ok: true });
}

// ---------- joining a department ----------
// A new member gets a welcome (web + Discord) pointing at the department's
// rules, Postup and forms; their folder gets a "joined" note for the Chief.
// The rules bar and Postup then show up on their own.
async function welcomeDepartmentMember(env, session, department, discordId, how) {
  const [rules, tasks, forms] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS n FROM rules_revisions WHERE department_id = ?1').bind(department.id).first(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM department_tasks WHERE department_id = ?1').bind(department.id).first(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM department_forms WHERE department_id = ?1 AND active = 1').bind(department.id).first(),
  ]);
  const steps = [
    ...(rules?.n ? [`přečti a potvrď Předpisy oddělení: ${siteLink(env, `department/${department.id}/rules`)}`] : []),
    ...(tasks?.n ? [`podívej se na svůj Postup (úkoly, které tě čekají): ${siteLink(env, `department/${department.id}/progress`)}`] : []),
    ...(forms?.n ? [`formuláře oddělení najdeš tady: ${siteLink(env, `department/${department.id}/forms`)}`] : []),
  ];
  const text = how.includes('akreditac') ? `Tvoje žádost o akreditaci na ${department.name} byla schválena. Vítej v oddělení!` : `Vítej v oddělení ${department.name}!`;
  await notify(env, discordId, 'accreditation_approved', `🎉 ${text}${steps.length ? ' Začni Předpisy a Postupem oddělení.' : ''}`, `department/${department.id}`);
  await botNotify(env, 'accreditation_decided', [discordId], `🎉 **${text}**${steps.length ? `\n${steps.map((step) => `• ${step}`).join('\n')}` : `\n${siteLink(env, `department/${department.id}`)}`}`);
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO department_member_items (id, department_id, discord_id, kind, title, content, shared, created_at, created_by_name, updated_at) VALUES (?1, ?2, ?3, 'note', ?4, ?5, 0, ?6, ?7, ?6)"
  ).bind(crypto.randomUUID(), department.id, discordId, `Přijetí do oddělení ${czDateLong(pragueDate())}`, `Přijat/a ${how} (${session.displayName || 'vedení'}).`, nowIso, session.displayName || null).run();
}

// ---------- reminders: permissions about to expire ----------
async function remindExpiringPermissions(env, now) {
  const { results } = await env.DB.prepare(
    `SELECT g.*, p.name, d.name AS department_name FROM department_permission_grants g
     JOIN department_permissions p ON p.id = g.permission_id JOIN roster_departments d ON d.id = g.department_id
     WHERE g.reminded_at IS NULL AND g.expires_at IS NOT NULL AND g.expires_at > ?1 AND g.expires_at <= ?2 ORDER BY g.expires_at ASC LIMIT 10`
  ).bind(now.toISOString(), new Date(now.getTime() + 7 * 86400e3).toISOString()).all();
  for (const row of (results || [])) {
    const claimed = await env.DB.prepare('UPDATE department_permission_grants SET reminded_at = ?3 WHERE permission_id = ?1 AND discord_id = ?2 AND reminded_at IS NULL').bind(row.permission_id, row.discord_id, now.toISOString()).run();
    if (!claimed?.meta?.changes) continue;
    const until = czDateLong(pragueDate(new Date(row.expires_at)));
    const link = `department/${row.department_id}/permissions`;
    await notify(env, row.discord_id, 'department_permission', `⌛ Tvoje oprávnění „${row.name}“ (${row.department_name}) končí ${until}.`, link);
    const chiefs = (await departmentLeaders(env, row.department_id, 'permissions')).filter((id) => id !== row.discord_id);
    const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(row.discord_id).first();
    for (const chiefId of chiefs) await notify(env, chiefId, 'department_permission', `⌛ ${member?.full_name || 'Členovi'} končí ${until} oprávnění „${row.name}“ — prodloužit?`, link);
    await botNotify(env, 'department_notice', [row.discord_id], `⌛ Tvoje oprávnění „${row.name}“ (${row.department_name}) končí ${until}. ${siteLink(env, link)}`);
  }
}

// ---------- weekly digest for Chiefs (Sunday 20:00 Prague) ----------
async function sendDepartmentDigests(env, now) {
  const today = pragueDate(now);
  if (pragueHour(now) !== 20 || new Date(`${today}T12:00:00Z`).getUTCDay() !== 0) return;
  // one digest per Sunday, even if the hourly job runs twice
  const claimed = await env.DB.prepare(
    "INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('department_digest_sent', ?1, ?2, NULL) ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2 WHERE bot_config.value != ?1"
  ).bind(today, now.toISOString()).run();
  if (!claimed?.meta?.changes) return;
  const nowIso = now.toISOString();
  const weekAgo = new Date(now.getTime() - 7 * 86400e3).toISOString();
  const soon = new Date(now.getTime() + 7 * 86400e3).toISOString();
  const [departments, { results: chiefs }, { results: messages }, { results: forms }, { results: expiring }, { results: ticks }, completion, { results: rules }, { results: checks }] = await Promise.all([
    loadRosterDepartments(env),
    env.DB.prepare('SELECT department_id, discord_id FROM roster_member_departments WHERE is_chief = 1').all(),
    env.DB.prepare("SELECT department_id, COUNT(*) AS n FROM leadership_threads WHERE department_id IS NOT NULL AND status = 'open' GROUP BY department_id").all(),
    env.DB.prepare("SELECT department_id, COUNT(*) AS n FROM department_form_entries WHERE status = 'new' GROUP BY department_id").all(),
    env.DB.prepare('SELECT department_id, COUNT(*) AS n FROM department_permission_grants WHERE expires_at > ?1 AND expires_at <= ?2 GROUP BY department_id').bind(nowIso, soon).all(),
    env.DB.prepare('SELECT department_id, COUNT(*) AS n, COUNT(DISTINCT discord_id) AS people FROM department_task_progress WHERE done_at >= ?1 GROUP BY department_id').bind(weekAgo).all(),
    departmentCompletion(env),
    env.DB.prepare(
      `SELECT r.department_id, COUNT(m.discord_id) AS pending FROM rules_revisions r
       JOIN roster_member_departments m ON m.department_id = r.department_id
       WHERE r.department_id IS NOT NULL AND r.published_at = (SELECT MAX(x.published_at) FROM rules_revisions x WHERE x.department_id = r.department_id)
         AND NOT EXISTS (SELECT 1 FROM rules_acks a WHERE a.revision_id = r.id AND a.discord_id = m.discord_id)
       GROUP BY r.department_id`
    ).all(),
    env.DB.prepare(
      `SELECT c.department_id, c.deadline, (SELECT COUNT(*) FROM activity_check_acks a WHERE a.check_id = c.id) AS acked,
              (SELECT COUNT(*) FROM roster_member_departments m WHERE m.department_id = c.department_id) AS members
       FROM activity_checks c WHERE c.department_id IS NOT NULL AND c.deadline >= ?1`
    ).bind(weekAgo).all(),
  ]);
  const by = (rows) => new Map((rows || []).map((row) => [row.department_id, row]));
  const finished = departments.map((department) => ({ department_id: department.id, n: completion(department.id).finished.filter((person) => person.last >= weekAgo).length }));
  const maps = { messages: by(messages), forms: by(forms), expiring: by(expiring), ticks: by(ticks), finished: by(finished), rules: by(rules), checks: by(checks) };
  for (const department of departments) {
    const recipients = (chiefs || []).filter((row) => row.department_id === department.id).map((row) => row.discord_id);
    if (!recipients.length) continue;
    const get = (key, field = 'n') => maps[key].get(department.id)?.[field] || 0;
    const check = maps.checks.get(department.id);
    const lines = [
      `✉️ Zprávy čekající na odpověď: **${get('messages')}**`,
      `📋 Formuláře ke kontrole: **${get('forms')}**`,
      ...(get('rules', 'pending') ? [`📜 Nové předpisy zatím nepotvrdilo: **${get('rules', 'pending')}**`] : []),
      ...(check ? [`🟢 Kontrola aktivity: potvrdilo **${check.acked} z ${check.members}**${check.deadline > nowIso ? ' (běží)' : ''}`] : []),
      ...(get('expiring') ? [`⌛ Oprávnění končící do 7 dní: **${get('expiring')}**`] : []),
      `📈 Postup za týden: **${get('ticks')}** splněných úkolů u ${czechCountWorker(get('ticks', 'people'), 'člověka', 'lidí', 'lidí')}${get('finished') ? `, celý postup dokončilo ${get('finished')}` : ''}`,
    ];
    const link = `department/${department.id}`;
    for (const chiefId of recipients) await notify(env, chiefId, 'department_digest', `📊 Týdenní souhrn oddělení ${department.name}: ${get('messages')} zpráv a ${get('forms')} formulářů čeká.`, link);
    await botNotify(env, 'department_digest', recipients, `📊 **Týdenní souhrn — ${department.name}**\n${lines.join('\n')}\n${siteLink(env, link)}`);
  }
}

function czechCountWorker(count, one, few, many) {
  return `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;
}

// ---------- department "Postup" checklist ----------
// The Chief keeps one list of tasks (optionally grouped into phases) and
// ticks them off per member; members see only their own progress.
const DEPT_TASKS_MAX = 120;

async function departmentMembers(env, departmentId) {
  const { results } = await env.DB.prepare(
    `SELECT rm.discord_id, rm.tag, rm.number, rm.full_name, rmd.is_chief, rmd.rank_id
     FROM roster_member_departments rmd
     JOIN roster_members rm ON rm.discord_id = rmd.discord_id AND rm.active = 1
     WHERE rmd.department_id = ?1
     ORDER BY rmd.is_chief DESC, rm.full_name ASC`
  ).bind(departmentId).all();
  return (results || []).map((row) => ({ discordId: row.discord_id, callsign: `${row.tag}-${row.number}`, fullName: row.full_name, isChief: Boolean(row.is_chief), rankId: row.rank_id || null }));
}

// A Postup task is for everyone, or only for some ranks and/or people.
function parseTaskAssignment(raw) {
  try {
    const value = JSON.parse(raw || 'null');
    if (!value) return null;
    const ranks = Array.isArray(value.ranks) ? value.ranks.map(String) : [];
    const people = Array.isArray(value.people) ? value.people.map(String) : [];
    return ranks.length || people.length ? { ranks, people } : null;
  } catch { return null; }
}

function taskAppliesTo(task, member) {
  const assigned = parseTaskAssignment(task.assigned_to);
  return !assigned || assigned.people.includes(member.discordId) || (Boolean(member.rankId) && assigned.ranks.includes(member.rankId));
}

// The tasks that apply to one member and which of them are done.
async function memberTaskState(env, departmentId, discordId) {
  const [{ results: taskRows }, member, { results: doneRows }] = await Promise.all([
    env.DB.prepare('SELECT id, stage, assigned_to FROM department_tasks WHERE department_id = ?1 ORDER BY sort_order ASC').bind(departmentId).all(),
    env.DB.prepare('SELECT rank_id FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first(),
    env.DB.prepare('SELECT task_id FROM department_task_progress WHERE department_id = ?1 AND discord_id = ?2').bind(departmentId, discordId).all(),
  ]);
  const tasks = (taskRows || []).filter((task) => taskAppliesTo(task, { discordId, rankId: member?.rank_id || null }));
  return { tasks, allTasks: taskRows || [], done: new Set((doneRows || []).map((row) => row.task_id)) };
}

// Who has every task that applies to them done (and when the last one was), per department.
async function departmentCompletion(env) {
  const [{ results: tasks }, { results: links }, { results: progress }] = await Promise.all([
    env.DB.prepare('SELECT id, department_id, assigned_to FROM department_tasks').all(),
    env.DB.prepare('SELECT d.department_id, d.discord_id, d.rank_id FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1').all(),
    env.DB.prepare('SELECT task_id, discord_id, done_at FROM department_task_progress').all(),
  ]);
  const doneAt = new Map((progress || []).map((row) => [`${row.task_id}|${row.discord_id}`, row.done_at]));
  return (departmentId) => {
    const departmentTasks = (tasks || []).filter((task) => task.department_id === departmentId);
    const finished = [];
    for (const link of (links || []).filter((row) => row.department_id === departmentId)) {
      const mine = departmentTasks.filter((task) => taskAppliesTo(task, { discordId: link.discord_id, rankId: link.rank_id }));
      if (!mine.length || !mine.every((task) => doneAt.has(`${task.id}|${link.discord_id}`))) continue;
      finished.push({ discordId: link.discord_id, last: mine.map((task) => doneAt.get(`${task.id}|${link.discord_id}`)).sort().at(-1) });
    }
    return { tasks: departmentTasks.length, finished };
  };
}

async function getDepartmentChecklist(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const canManage = await canEditDepartment(env, session, departmentId);
  const canEdit = canManage || (await canDepartment(env, session, departmentId, 'progress'));
  const [{ results: taskRows }, { results: doneRows }, members] = await Promise.all([
    env.DB.prepare('SELECT id, stage, title, description, assigned_to FROM department_tasks WHERE department_id = ?1 ORDER BY sort_order ASC').bind(departmentId).all(),
    canEdit
      ? env.DB.prepare('SELECT task_id, discord_id, done_at, done_by_name, note FROM department_task_progress WHERE department_id = ?1').bind(departmentId).all()
      : env.DB.prepare('SELECT task_id, discord_id, done_at, done_by_name, note FROM department_task_progress WHERE department_id = ?1 AND discord_id = ?2').bind(departmentId, session.sub).all(),
    departmentMembers(env, departmentId),
  ]);
  const done = new Map();
  for (const row of (doneRows || [])) {
    if (!done.has(row.discord_id)) done.set(row.discord_id, {});
    done.get(row.discord_id)[row.task_id] = { at: row.done_at, by: row.done_by_name || '', note: row.note || '' };
  }
  const visible = canEdit ? members : members.filter((member) => member.discordId === session.sub);
  // a member only learns about the tasks that are theirs
  const shown = canEdit ? (taskRows || []) : (taskRows || []).filter((row) => visible.some((member) => taskAppliesTo(row, member)));
  return json({
    ok: true,
    canEdit,
    canManage,
    tasks: shown.map((row) => ({ id: row.id, stage: row.stage || '', title: row.title, description: row.description || '', ...(canEdit ? { assignedTo: parseTaskAssignment(row.assigned_to) } : {}) })),
    members: visible.map((member) => ({ ...member, done: done.get(member.discordId) || {}, taskIds: (taskRows || []).filter((row) => taskAppliesTo(row, member)).map((row) => row.id) })),
  });
}

// The whole list is saved at once (like the question editor); tasks that
// disappear take their ticks with them.
async function saveDepartmentTasks(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const input = Array.isArray(body?.tasks) ? body.tasks : [];
  if (input.length > DEPT_TASKS_MAX) return json({ ok: false, error: `Nejvýš ${DEPT_TASKS_MAX} úkolů.` }, 400);
  const [{ results: existingRows }, ranks, members] = await Promise.all([
    env.DB.prepare('SELECT id FROM department_tasks WHERE department_id = ?1').bind(departmentId).all(),
    departmentRanks(env, departmentId),
    departmentMembers(env, departmentId),
  ]);
  const existing = new Set((existingRows || []).map((row) => row.id));
  const knownRanks = new Set(ranks.map((rank) => rank.id));
  const knownPeople = new Set(members.map((member) => member.discordId));
  const cleanAssignment = (input) => {
    const assigned = {
      ranks: [...new Set((Array.isArray(input?.ranks) ? input.ranks : []).map(String))].filter((id) => knownRanks.has(id)),
      people: [...new Set((Array.isArray(input?.people) ? input.people : []).map(String))].filter((id) => knownPeople.has(id)),
    };
    return assigned.ranks.length || assigned.people.length ? assigned : null;
  };
  const nowIso = new Date().toISOString();
  const tasks = input.map((task) => ({
    id: existing.has(String(task?.id || '')) ? String(task.id) : crypto.randomUUID(),
    stage: String(task?.stage || '').replace(/\s+/g, ' ').trim().slice(0, 80),
    title: String(task?.title || '').replace(/\s+/g, ' ').trim().slice(0, 200),
    description: String(task?.description || '').trim().slice(0, 1000),
    assignedTo: cleanAssignment(task?.assignedTo),
  })).filter((task) => task.title);
  const keep = new Set(tasks.map((task) => task.id));
  const removed = [...existing].filter((id) => !keep.has(id));
  const statements = [
    ...removed.map((id) => env.DB.prepare('DELETE FROM department_task_progress WHERE task_id = ?1').bind(id)),
    ...removed.map((id) => env.DB.prepare('DELETE FROM department_tasks WHERE id = ?1').bind(id)),
    ...tasks.map((task, index) => env.DB.prepare(
      `INSERT INTO department_tasks (id, department_id, stage, title, description, sort_order, created_at, created_by_name, assigned_to)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
       ON CONFLICT(id) DO UPDATE SET stage = ?3, title = ?4, description = ?5, sort_order = ?6, assigned_to = ?9`
    ).bind(task.id, departmentId, task.stage, task.title, task.description || null, index, nowIso, session.displayName || null, task.assignedTo ? JSON.stringify(task.assignedTo) : null)),
  ];
  // D1 allows ~50 statements per request on the free plan: big lists go in chunks
  for (let start = 0; start < statements.length; start += 40) await env.DB.batch(statements.slice(start, start + 40));
  await logActivity(env, session, 'department.tasks_save', departmentId, { count: tasks.length, removed: removed.length });
  return json({ ok: true, tasks });
}

async function setDepartmentTaskProgress(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'progress'))) return json({ ok: false, error: 'Úkoly potvrzuje Chief oddělení.' }, 403);
  const discordId = String(body?.discordId || '');
  const taskId = String(body?.taskId || '');
  const [task, member] = await Promise.all([
    env.DB.prepare('SELECT id, title, assigned_to FROM department_tasks WHERE id = ?1 AND department_id = ?2').bind(taskId, departmentId).first(),
    env.DB.prepare('SELECT rank_id FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(discordId, departmentId).first(),
  ]);
  if (!task) return json({ ok: false, error: 'Úkol nenalezen.' }, 404);
  if (!member) return json({ ok: false, error: 'Člověk není v tomhle oddělení.' }, 404);
  if (body?.done !== false && !taskAppliesTo(task, { discordId, rankId: member.rank_id || null })) return json({ ok: false, error: 'Tenhle úkol se tohoto člena netýká.' }, 400);
  if (body?.done === false) {
    await env.DB.prepare('DELETE FROM department_task_progress WHERE task_id = ?1 AND discord_id = ?2').bind(taskId, discordId).run();
    return json({ ok: true, done: null });
  }
  const done = { at: new Date().toISOString(), by: session.displayName || '', note: String(body?.note || '').trim().slice(0, 300) };
  await env.DB.prepare(
    `INSERT INTO department_task_progress (task_id, discord_id, department_id, done_at, done_by_name, note) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(task_id, discord_id) DO UPDATE SET done_at = ?4, done_by_name = ?5, note = ?6`
  ).bind(taskId, discordId, departmentId, done.at, done.by || null, done.note || null).run();
  const granted = await grantStagePermissions(env, departmentId, discordId, taskId);
  const rankGranted = await grantStageRank(env, departmentId, discordId, taskId);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  const state = await memberTaskState(env, departmentId, discordId);
  const all = state.tasks.length > 0 && state.tasks.every((item) => state.done.has(item.id));
  if (discordId !== session.sub) {
    await notify(env, discordId, 'department_task', all
      ? `🎉 Splnil/a jsi všechny úkoly v oddělení ${department?.name || ''}.`
      : `✅ ${session.displayName || 'Chief'} ti potvrdil/a úkol „${task.title}“ (${department?.name || 'oddělení'}).`, `department/${departmentId}/progress`);
  }
  return json({ ok: true, done, allDone: Boolean(all), granted, rankGranted });
}

// ---------- department announcements ----------
// A Chief writes to the members of their department: it is a normal
// announcement whose audience is the department (bell, ack bar, ack stats all
// work as for site-wide ones) and members also get it on Discord.
const DEPT_ANNOUNCEMENT_MAX = 1000;

async function departmentAnnouncementRow(env, session, body) {
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'news'))) return { error: json({ ok: false, error: 'Oznámení oddělení posílá jeho Chief.' }, 403) };
  const row = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?1 AND department_id = ?2').bind(String(body?.id || ''), departmentId).first();
  if (!row) return { error: json({ ok: false, error: 'Oznámení nenalezeno.' }, 404) };
  return { row, departmentId };
}

async function listDepartmentAnnouncements(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const canEdit = await canDepartment(env, session, departmentId, 'news');
  const nowIso = new Date().toISOString();
  const { results } = await env.DB.prepare(
    `SELECT a.*, EXISTS (SELECT 1 FROM announcement_acks k WHERE k.announcement_id = a.id AND k.discord_id = ?2) AS my_ack
     FROM announcements a WHERE a.department_id = ?1 ${canEdit ? '' : 'AND a.expires_at > ?3 AND a.closed_at IS NULL'}
     ORDER BY a.created_at DESC LIMIT 30`
  ).bind(departmentId, session.sub, ...(canEdit ? [] : [nowIso])).all();
  const scope = await rankScope(env, session, departmentId);
  const rows = (results || []).filter((row) => rankAllows(scope, row.visible_ranks));
  const stats = canEdit ? await announcementAckStats(env, rows.filter((row) => !row.closed_at && row.expires_at > nowIso)) : new Map();
  return json({
    ok: true,
    canEdit,
    announcements: rows.map((row) => ({
      id: row.id, message: row.message, author: row.created_by_name || '', createdAt: row.created_at, expiresAt: row.expires_at,
      requiresAck: Boolean(row.requires_ack), closed: Boolean(row.closed_at), active: !row.closed_at && row.expires_at > nowIso,
      acked: Boolean(row.my_ack) || row.created_by_id === session.sub, acks: stats.get(row.id) || null,
      visibleRanks: parseRankList(row.visible_ranks),
    })),
  });
}

async function createDepartmentAnnouncement(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'news'))) return json({ ok: false, error: 'Oznámení oddělení posílá jeho Chief.' }, 403);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  const message = String(body?.message || '').trim().slice(0, DEPT_ANNOUNCEMENT_MAX);
  if (message.length < 3) return json({ ok: false, error: 'Napiš text oznámení.' }, 400);
  const requireAck = body?.requireAck === true;
  const days = Math.max(1, Math.min(Number(body?.days) || 14, 60));
  // a mandatory one stays until the Chief closes it (capped at a year)
  const expiresAt = new Date(Date.now() + (requireAck ? 365 : days) * 86400000).toISOString();
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  // limited to some ranks: the audience is the holders of those ranks (so the
  // bell, ack bar and ack stats follow whoever holds the rank at the time)
  const visibleRanks = await cleanVisibleRanks(env, departmentId, body?.visibleRanks);
  const rankIds = parseRankList(visibleRanks);
  const audience = rankIds ? { tags: [], departments: [], chiefs: [], people: [], ranks: rankIds } : { tags: [], departments: [departmentId], chiefs: [], people: [] };
  await env.DB.prepare(
    'INSERT INTO announcements (id, message, created_by_id, created_by_name, created_at, expires_at, audience, audience_label, requires_ack, department_id, visible_ranks) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)'
  ).bind(id, message, session.sub, session.displayName || null, nowIso, expiresAt, JSON.stringify(audience), department.name, requireAck ? 1 : 0, departmentId, visibleRanks).run();
  await logActivity(env, session, 'department.announcement_create', message.slice(0, 80), { departmentId, requireAck, ranks: rankIds?.length || 0 });
  await postToAnnouncementChannel(env, departmentId, `📣 **${requireAck ? 'Povinné oznámení' : 'Oznámení'} oddělení ${department.name}**\n${message}\n— ${session.displayName || 'Chief'}${requireAck ? `\nPotvrď ho na webu tlačítkem „Beru na vědomí“: ${siteLink(env, `department/${departmentId}/news`)}` : ''}`, session.sub, rankIds);
  return json({ ok: true, id });
}

// Department announcements and new department rules go to the same Discord
// channel as site-wide announcements and ping the department's role there
// (members by name when the department has no role), not the whole EMS.
// Limited to some ranks (ranks have no Discord roles): their holders by name.
async function postToAnnouncementChannel(env, departmentId, text, authorId = null, rankIds = null) {
  const row = await env.DB.prepare('SELECT discord_role_id FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  const role = !rankIds && /^\d{5,25}$/.test(row?.discord_role_id || '') ? row.discord_role_id : null;
  const members = role ? [] : rankIds
    ? ((await env.DB.prepare(`SELECT rmd.discord_id AS discordId FROM roster_member_departments rmd JOIN roster_members rm ON rm.discord_id = rmd.discord_id AND rm.active = 1
         WHERE rmd.department_id = ?1 AND rmd.rank_id IN (${rankIds.map((_, i) => `?${i + 2}`).join(', ')})`).bind(departmentId, ...rankIds).all()).results || [])
    : await departmentMembers(env, departmentId);
  const users = members.map((member) => member.discordId).filter((memberId) => memberId !== authorId).slice(0, 50);
  await botNotify(env, 'announcement_created', [], text, null, { send: true, roles: role ? [role] : [], users, everyone: null }, null, departmentId);
}

async function closeDepartmentAnnouncement(request, env, session) {
  const { row, error } = await departmentAnnouncementRow(env, session, await readBody(request));
  if (error) return error;
  await env.DB.prepare('UPDATE announcements SET closed_at = ?2, expires_at = ?2 WHERE id = ?1').bind(row.id, new Date().toISOString()).run();
  await logActivity(env, session, 'department.announcement_close', row.message.slice(0, 80), { id: row.id });
  return json({ ok: true });
}

async function deleteDepartmentAnnouncement(request, env, session) {
  const { row, error } = await departmentAnnouncementRow(env, session, await readBody(request));
  if (error) return error;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM announcement_acks WHERE announcement_id = ?1').bind(row.id),
    env.DB.prepare('DELETE FROM announcements WHERE id = ?1').bind(row.id),
  ]);
  await logActivity(env, session, 'department.announcement_delete', row.message.slice(0, 80), { id: row.id });
  return json({ ok: true });
}

async function remindDepartmentAnnouncement(request, env, session) {
  const { row, error, departmentId } = await departmentAnnouncementRow(env, session, await readBody(request));
  if (error) return error;
  if (!row.requires_ack || row.closed_at) return json({ ok: false, error: 'Připomenout jde jen otevřené povinné oznámení.' }, 400);
  const stats = (await announcementAckStats(env, [row])).get(row.id);
  const pending = (stats?.pending || []).map((item) => item.id);
  if (!pending.length) return json({ ok: true, reminded: 0 });
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  await botNotify(env, 'announcement_ack_reminder', pending, `⏰ Ještě jsi nepotvrdil/a oznámení oddělení ${department?.name || ''}: „${row.message.slice(0, 200)}“ — potvrď ho na webu: ${siteLink(env, `department/${departmentId}/news`)}`);
  return json({ ok: true, reminded: pending.length });
}

// ---------- department tests ----------
// Own question sections of a department ("dept/<id>") and tests the Chief
// assigns to the department's members and grades in the usual test dialog.
async function getDepartmentQuestions(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canDepartment(env, session, departmentId, 'tests'))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const { results: sectionRows } = await env.DB.prepare('SELECT * FROM question_sections WHERE department_id = ?1 ORDER BY title ASC').bind(departmentId).all();
  const ids = (sectionRows || []).map((row) => row.id);
  const banks = {};
  if (ids.length) {
    const { results } = await env.DB.prepare(`SELECT id, topic_id, text, answer FROM question_bank_items WHERE topic_id IN (${ids.map((_, i) => `?${i + 1}`).join(', ')}) ORDER BY topic_id ASC, position ASC`).bind(...ids).all();
    for (const row of (results || [])) (banks[row.topic_id] ||= []).push({ id: row.id, text: row.text, answer: row.answer });
  }
  return json({ ok: true, sections: (sectionRows || []).map((row) => ({ id: row.id, title: row.title, createdBy: row.created_by_name || '' })), banks });
}

async function saveDepartmentQuestionSection(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'tests'))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const title = String(body?.title || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (title.length < 2) return json({ ok: false, error: 'Napiš název sekce.' }, 400);
  const nowIso = new Date().toISOString();
  if (body?.id) {
    const row = await env.DB.prepare('SELECT id FROM question_sections WHERE id = ?1 AND department_id = ?2').bind(String(body.id), departmentId).first();
    if (!row) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
    await env.DB.prepare('UPDATE question_sections SET title = ?2, updated_at = ?3 WHERE id = ?1').bind(row.id, title, nowIso).run();
    return json({ ok: true, section: { id: row.id, title } });
  }
  const id = `dept/${crypto.randomUUID().slice(0, 12)}`;
  await env.DB.prepare('INSERT INTO question_sections (id, category_key, title, created_at, created_by_name, updated_at, department_id) VALUES (?1, ?2, ?3, ?4, ?5, ?4, ?6)')
    .bind(id, 'dept', title, nowIso, session.displayName || null, departmentId).run();
  await logActivity(env, session, 'department.question_section_create', title, { departmentId, id });
  return json({ ok: true, section: { id, title } });
}

async function deleteDepartmentQuestionSection(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'tests'))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const row = await env.DB.prepare('SELECT id, title FROM question_sections WHERE id = ?1 AND department_id = ?2').bind(String(body?.id || ''), departmentId).first();
  if (!row) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM question_bank_items WHERE topic_id = ?1').bind(row.id),
    env.DB.prepare('DELETE FROM question_sections WHERE id = ?1').bind(row.id),
  ]);
  await logActivity(env, session, 'department.question_section_delete', row.title, { departmentId, id: row.id });
  return json({ ok: true });
}

async function saveDepartmentQuestions(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'tests'))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const topicId = String(body?.topicId || '');
  const row = await env.DB.prepare('SELECT id FROM question_sections WHERE id = ?1 AND department_id = ?2').bind(topicId, departmentId).first();
  if (!row) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  const questions = cleanQuestionInput(body?.questions, OWN_SECTION_QUESTION_CAP);
  if (questions.length < 2) return json({ ok: false, error: 'Potřeba jsou minimálně 2 otázky.' }, 400);
  await writeQuestionBank(env, topicId, questions);
  await logActivity(env, session, 'department.questions_save', topicId, { departmentId, count: questions.length });
  return json({ ok: true, questions });
}

async function listDepartmentTests(request, env, session) {
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '');
  if (!(await canDepartment(env, session, departmentId, 'tests'))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const { results } = await env.DB.prepare(
    `SELECT t.id, t.discord_id, t.user_name, t.assigned_by_name, t.status, t.grade, t.assigned_at, t.submitted_at,
            COUNT(q.id) AS question_count, SUM(CASE WHEN q.marked_correct = 1 THEN 1 ELSE 0 END) AS correct
     FROM tests t LEFT JOIN test_questions q ON q.test_id = t.id
     WHERE t.department_id = ?1
     GROUP BY t.id ORDER BY t.assigned_at DESC LIMIT 200`
  ).bind(departmentId).all();
  return json({ ok: true, tests: (results || []).map((row) => ({
    id: row.id, discordId: row.discord_id, userName: row.user_name, assignedByName: row.assigned_by_name, status: row.status, grade: row.grade,
    questionCount: row.question_count, correct: row.correct || 0, assignedAt: row.assigned_at, submittedAt: row.submitted_at,
  })) });
}

async function assignDepartmentTest(request, env, session) {
  const body = await readBody(request);
  const departmentId = String(body?.departmentId || '');
  if (!(await canDepartment(env, session, departmentId, 'tests'))) return json({ ok: false, error: 'Testy oddělení zadává jeho Chief.' }, 403);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  const memberIds = Array.isArray(body?.discordIds) ? [...new Set(body.discordIds.map(String))].slice(0, 50) : [];
  const sectionIds = Array.isArray(body?.sectionIds) ? [...new Set(body.sectionIds.map(String))].slice(0, 50) : [];
  if (!memberIds.length) return json({ ok: false, error: 'Vyber, komu test zadáváš.' }, 400);
  if (!sectionIds.length) return json({ ok: false, error: 'Vyber aspoň jednu sekci otázek.' }, 400);
  const marks = sectionIds.map((_, i) => `?${i + 2}`).join(', ');
  const { results: sectionRows } = await env.DB.prepare(`SELECT id FROM question_sections WHERE department_id = ?1 AND id IN (${marks})`).bind(departmentId, ...sectionIds).all();
  if ((sectionRows || []).length !== sectionIds.length) return json({ ok: false, error: 'Některá sekce nepatří tomuhle oddělení.' }, 400);
  const { results: bankRows } = await env.DB.prepare(`SELECT text, answer, topic_id FROM question_bank_items WHERE topic_id IN (${sectionIds.map((_, i) => `?${i + 1}`).join(', ')})`).bind(...sectionIds).all();
  const pool = bankRows || [];
  const count = Math.max(1, Math.min(Number(body?.count) || 10, 50));
  if (pool.length < count) return json({ ok: false, error: `Vybrané sekce mají dohromady ${pool.length} otázek, test jich má mít ${count}.` }, 400);
  const marksMembers = memberIds.map((_, i) => `?${i + 2}`).join(', ');
  const { results: memberRows } = await env.DB.prepare(
    `SELECT rm.discord_id, rm.tag, rm.number, rm.full_name FROM roster_member_departments rmd JOIN roster_members rm ON rm.discord_id = rmd.discord_id AND rm.active = 1
     WHERE rmd.department_id = ?1 AND rmd.discord_id IN (${marksMembers})`
  ).bind(departmentId, ...memberIds).all();
  if ((memberRows || []).length !== memberIds.length) return json({ ok: false, error: 'Test jde zadat jen členům tohoto oddělení.' }, 400);
  const { results: activeRows } = await env.DB.prepare(`SELECT discord_id FROM tests WHERE status = 'in_progress' AND discord_id IN (${memberIds.map((_, i) => `?${i + 1}`).join(', ')})`).bind(...memberIds).all();
  const busy = new Set((activeRows || []).map((row) => row.discord_id));
  const takers = memberRows.filter((member) => !busy.has(member.discord_id));
  const skipped = memberRows.filter((member) => busy.has(member.discord_id)).map((member) => `${member.tag}-${member.number} ${member.full_name}`);
  if (takers.length * count > 400) return json({ ok: false, error: 'Na jedno zadání je to moc otázek. Zadej test menší skupině nebo s menším počtem otázek.' }, 400);
  const nowIso = new Date().toISOString();
  const testRows = [];
  const questionRows = [];
  for (const member of takers) {
    const picked = [...pool];
    for (let i = picked.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [picked[i], picked[j]] = [picked[j], picked[i]]; }
    const testId = crypto.randomUUID();
    testRows.push([testId, member.discord_id, `${member.tag}-${member.number} ${member.full_name}`, session.sub, session.displayName || null, JSON.stringify(sectionIds), 'in_progress', nowIso, departmentId]);
    picked.slice(0, count).forEach((q, index) => questionRows.push([crypto.randomUUID(), testId, index, 'question', q.text, q.answer || null, q.topic_id]));
  }
  // Multi-row INSERTs (D1: 100 bound values per query, ~50 queries per request on the free plan)
  const multiInsert = (table, columns, rows) => {
    const perQuery = Math.floor(100 / columns.length);
    const statements = [];
    for (let start = 0; start < rows.length; start += perQuery) {
      const chunk = rows.slice(start, start + perQuery);
      statements.push(env.DB.prepare(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${chunk.map((_, i) => `(${columns.map((__, k) => `?${i * columns.length + k + 1}`).join(', ')})`).join(', ')}`
      ).bind(...chunk.flat()));
    }
    return statements;
  };
  if (takers.length) {
    const message = `${session.displayName || 'Chief'} ti zadal/a test oddělení ${department?.name || ''}.`;
    await env.DB.batch([
      ...multiInsert('tests', ['id', 'discord_id', 'user_name', 'assigned_by_id', 'assigned_by_name', 'source_topics', 'status', 'assigned_at', 'department_id'], testRows),
      ...multiInsert('test_questions', ['id', 'test_id', 'position', 'type', 'text', 'answer', 'topic_id'], questionRows),
      ...multiInsert('notifications', ['id', 'discord_id', 'kind', 'message', 'link', 'read', 'created_at'], takers.map((member) => [crypto.randomUUID(), member.discord_id, 'test_assigned', message, 'mytests', 0, nowIso])),
    ]);
    await botNotify(env, 'test_assigned', takers.map((member) => member.discord_id), `📝 ${session.displayName || 'Chief'} ti zadal/a test oddělení ${department?.name || ''}. Najdeš ho na webu: ${siteLink(env, 'mytests')}`);
    await logActivity(env, session, 'department.test_assign', department?.name || departmentId, { departmentId, count: takers.length, questions: count });
  }
  return json({ ok: true, assigned: testRows.map((row) => row[2]), skipped });
}

// Who may open / grade / cancel a test: admins, and a department's Chief for its own tests.
async function canManageTest(env, session, testRow) {
  if (isAdmin(session)) return true;
  if (!testRow?.department_id) return false;
  return canDepartment(env, session, testRow.department_id, 'tests');
}

// ---------- department section attachments (R2) ----------
// Images/PDFs a Chief can attach to a section, alongside its markdown —
// metadata lives in D1, bytes in R2 (DEPT_FILES binding). Deliberately
// small and simple: no thumbnails/resizing, no per-file access log, just
// upload/list/serve/delete gated the same way sections already are
// (canEditDepartment to change, canViewDepartment to read/download).
const DEPT_ATTACHMENT_ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']);

async function deleteAttachmentsForSection(env, sectionId) {
  if (!env.DB) return;
  const { results } = await env.DB.prepare('SELECT r2_key FROM department_section_attachments WHERE section_id = ?1').bind(sectionId).all();
  await env.DB.prepare('DELETE FROM department_section_attachments WHERE section_id = ?1').bind(sectionId).run();
  if (env.DEPT_FILES) {
    for (const row of (results || [])) {
      await env.DEPT_FILES.delete(row.r2_key).catch(() => {});
    }
  }
}

async function uploadDepartmentSectionAttachment(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(form.get('departmentId') || '').trim();
  const sectionId = String(form.get('sectionId') || '').trim();
  const file = form.get('file');
  if (!departmentId || !sectionId || !(file instanceof File)) return json({ ok: false, error: 'Chybí oddělení, sekce nebo soubor.' }, 400);
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const section = await env.DB.prepare('SELECT id FROM department_sections WHERE id = ?1 AND department_id = ?2').bind(sectionId, departmentId).first();
  if (!section) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  if (!DEPT_ATTACHMENT_ALLOWED_TYPES.has(file.type)) return json({ ok: false, error: 'Povolené jsou jen obrázky (PNG/JPEG/WEBP/GIF) nebo PDF.' }, 400);
  // only a Chief or leadership gets here, so the Chief limit applies
  if (file.size > DEPT_CHIEF_FILE_MAX_BYTES) return json({ ok: false, error: 'Soubor je moc velký (max 20 MB).' }, 400);

  const id = crypto.randomUUID();
  const filename = String(file.name || 'soubor').slice(0, 180);
  const r2Key = `dept/${departmentId}/${sectionId}/${id}-${filename}`;
  const buffer = await file.arrayBuffer();
  await env.DEPT_FILES.put(r2Key, buffer, { httpMetadata: { contentType: file.type } });

  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    'INSERT INTO department_section_attachments (id, section_id, department_id, filename, content_type, size, r2_key, uploaded_by_id, uploaded_by_name, uploaded_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)'
  ).bind(id, sectionId, departmentId, filename, file.type, file.size, r2Key, session.sub, session.displayName || null, nowIso).run();
  await logActivity(env, session, 'department.attachment_upload', filename, { departmentId });
  return json({ ok: true, id, filename, contentType: file.type, size: file.size });
}

async function getDepartmentSectionAttachment(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  const url = new URL(request.url);
  const id = String(url.searchParams.get('id') || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí příloha.' }, 400);
  const row = await env.DB.prepare('SELECT department_id, filename, content_type, r2_key FROM department_section_attachments WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Příloha nenalezena.' }, 404);
  if (!(await canViewDepartment(env, session, row.department_id))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const scope = await rankScope(env, session, row.department_id);
  if (!scope.all) {
    const [{ results: sectionRows }, owner] = await Promise.all([
      env.DB.prepare('SELECT id, parent_id, visible_ranks FROM department_sections WHERE department_id = ?1').bind(row.department_id).all(),
      env.DB.prepare('SELECT section_id FROM department_section_attachments WHERE id = ?1').bind(id).first(),
    ]);
    if (!visibleDepartmentSections(sectionRows || [], scope).some((section) => section.id === owner?.section_id)) return json({ ok: false, error: 'Příloha nenalezena.' }, 404);
  }
  const object = await env.DEPT_FILES.get(row.r2_key);
  if (!object) return json({ ok: false, error: 'Soubor nenalezen v úložišti.' }, 404);
  return new Response(object.body, {
    headers: {
      ...securityHeaders(row.content_type),
      'Content-Disposition': contentDisposition(row.filename),
    },
  });
}

// RFC 6266: plain-ASCII fallback for old clients plus filename* carrying the
// real UTF-8 name, so "Protokol – úraz.pdf" downloads under that exact name.
function contentDisposition(filename) {
  const name = String(filename || 'soubor');
  const asciiFallback = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]|["\\]/g, '_');
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `inline; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

async function deleteDepartmentSectionAttachment(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí příloha.' }, 400);
  const row = await env.DB.prepare('SELECT department_id, filename, r2_key FROM department_section_attachments WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Příloha nenalezena.' }, 404);
  if (!(await canEditDepartment(env, session, row.department_id))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  await env.DB.prepare('DELETE FROM department_section_attachments WHERE id = ?1').bind(id).run();
  if (env.DEPT_FILES) await env.DEPT_FILES.delete(row.r2_key).catch(() => {});
  await logActivity(env, session, 'department.attachment_delete', row.filename, { departmentId: row.department_id });
  return json({ ok: true });
}

// ---------- department recruitment board ----------
// The site-wide "Nábory" board (formerly "Nástěnka"): any Chief (or admin) can post a recruitment
// notice for a department they manage, and any logged-in reader can send
// an accreditation request from a posting. Requests are department-scoped,
// not tied to one specific posting, and are approved/rejected by that
// department's Chief or an admin — approving just calls the same
// upsertMemberDepartment() an ordinary department assignment does (always
// as a plain member, never as Chief; there is no "grant Chief" path here).
async function getDepartmentBoard(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const [{ results: postingRows }, allDepartments, { results: myDeptRows }, { results: myPendingRows }, { results: reqRows }] = await Promise.all([
    env.DB.prepare(
      `SELECT dp.id, dp.department_id, rd.name AS department_name, dp.title, dp.content, dp.created_by_name, dp.created_at, dp.application_required, dp.application_prompt
       FROM department_postings dp
       JOIN roster_departments rd ON rd.id = dp.department_id
       ORDER BY dp.created_at DESC`
    ).all(),
    loadRosterDepartments(env),
    session.viewAs ? myMemberships(env, session).then((results) => ({ results })) : env.DB.prepare('SELECT department_id, is_chief FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all(),
    env.DB.prepare("SELECT department_id FROM department_accreditation_requests WHERE discord_id = ?1 AND status = 'pending'").bind(session.sub).all(),
    env.DB.prepare(
      `SELECT dar.id, dar.department_id, rd.name AS department_name, dar.discord_id, dar.applicant_name, dar.message, dar.created_at
       FROM department_accreditation_requests dar
       JOIN roster_departments rd ON rd.id = dar.department_id
       WHERE dar.status = 'pending'
       ORDER BY dar.created_at ASC`
    ).all(),
  ]);

  const myMemberDeptIds = new Set((myDeptRows || []).map((row) => row.department_id));
  const myChiefDeptIds = new Set((myDeptRows || []).filter((row) => row.is_chief).map((row) => row.department_id));
  const manageableDeptIds = isAdmin(session) ? new Set(allDepartments.map((d) => d.id)) : myChiefDeptIds;
  // deputies with the "accreditations" right decide requests too (postings stay the Chief's)
  const deciding = new Set([...manageableDeptIds, ...(session.viewAs ? [] : await deputyDepartmentIds(env, session.sub, 'accreditations'))]);
  const myPendingDeptIds = new Set((myPendingRows || []).map((row) => row.department_id));

  const postings = (postingRows || []).map((row) => ({
    id: row.id,
    departmentId: row.department_id,
    departmentName: row.department_name,
    title: row.title,
    content: row.content,
    createdBy: row.created_by_name || '',
    createdAt: row.created_at,
    applicationRequired: Boolean(row.application_required),
    applicationPrompt: row.application_prompt || '',
    canManage: manageableDeptIds.has(row.department_id),
    myStatus: myMemberDeptIds.has(row.department_id) ? 'member' : (myPendingDeptIds.has(row.department_id) ? 'pending' : 'none'),
  }));

  const pendingRequests = (reqRows || [])
    .filter((row) => deciding.has(row.department_id))
    .map((row) => ({
      id: row.id,
      departmentId: row.department_id,
      departmentName: row.department_name,
      discordId: row.discord_id,
      applicantName: row.applicant_name || '',
      message: row.message || '',
      createdAt: row.created_at,
    }));

  return json({
    ok: true,
    postings,
    myManagedDepartments: allDepartments.filter((d) => manageableDeptIds.has(d.id)).map((d) => ({ id: d.id, name: d.name })),
    pendingRequests,
  });
}

async function createDepartmentPosting(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '').trim();
  const title = String(body?.title || '').slice(0, 120).trim();
  const content = String(body?.content || '').slice(0, 4000).trim();
  if (!departmentId || !title || !content) return json({ ok: false, error: 'Vyplň oddělení, nadpis i text oznámení.' }, 400);
  const applicationRequired = body?.applicationRequired === true;
  const applicationPrompt = applicationRequired ? String(body?.applicationPrompt || '').slice(0, 300).trim() : '';
  if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 400);
  const picked = await resolveAuthorPing(env, session, body?.discordPing, RECRUITMENT_EVENT);
  if (picked?.error) return json({ ok: false, error: picked.error }, 403);
  // A recruitment notice always goes out and always pings the role set for it
  // (or the general EMS role) — the author can add roles, not drop that one.
  const [recruitmentSetting, botConfig] = await Promise.all([loadBotSettings(env), loadBotConfig(env)]);
  const requiredRole = [recruitmentSetting.get(RECRUITMENT_EVENT)?.mentionRole, botConfig.employeeRole].find((roleId) => /^\d{5,25}$/.test(roleId || ''));
  const ping = { send: true, roles: [...new Set([...(picked?.roles || []), ...(requiredRole ? [requiredRole] : [])])], users: [], everyone: picked?.everyone || null };

  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    'INSERT INTO department_postings (id, department_id, title, content, created_by_id, created_by_name, created_at, application_required, application_prompt) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)'
  ).bind(id, departmentId, title, content, session.sub, session.displayName || null, nowIso, applicationRequired ? 1 : 0, applicationPrompt || null).run();
  await logActivity(env, session, 'department.posting_create', `${department.name} — ${title}`, { departmentId });
  await botNotify(env, 'posting_created', [], `📌 **${department.name}** hledá nové lidi: **${title}**\n${applicationRequired ? 'Žádost o akreditaci s písemnou přihláškou' : 'Žádost o akreditaci'} pošleš na nástěnce: ${siteLink(env, 'board')}`, null, ping, null, departmentId);
  return json({ ok: true, id });
}

async function deleteDepartmentPosting(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí oznámení.' }, 400);
  const posting = await env.DB.prepare('SELECT department_id, title FROM department_postings WHERE id = ?1').bind(id).first();
  if (!posting) return json({ ok: false, error: 'Oznámení nenalezeno.' }, 404);
  if (!(await canEditDepartment(env, session, posting.department_id))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  await env.DB.prepare('DELETE FROM department_postings WHERE id = ?1').bind(id).run();
  await logActivity(env, session, 'department.posting_delete', posting.title, { departmentId: posting.department_id });
  return json({ ok: true });
}

async function requestDepartmentAccreditation(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '').trim();
  const message = String(body?.message || '').slice(0, 3000).trim();
  const postingId = String(body?.postingId || '').trim();
  if (!departmentId) return json({ ok: false, error: 'Chybí oddělení.' }, 400);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 400);
  const member = await env.DB.prepare('SELECT discord_id, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  if (!member) return json({ ok: false, error: 'Nejdřív se ti musí v systému objevit volačka — přihlas se znovu s přezdívkou ve tvaru „[Hodnost] Jméno“ na Discordu.' }, 400);
  const already = await env.DB.prepare('SELECT 1 AS x FROM roster_member_departments WHERE discord_id = ?1 AND department_id = ?2').bind(session.sub, departmentId).first();
  if (already) return json({ ok: false, error: 'Do tohohle oddělení už patříš.' }, 400);
  const pending = await env.DB.prepare("SELECT 1 AS x FROM department_accreditation_requests WHERE discord_id = ?1 AND department_id = ?2 AND status = 'pending'").bind(session.sub, departmentId).first();
  if (pending) return json({ ok: false, error: 'Žádost na tohle oddělení už čeká na vyřízení.' }, 400);
  // The Chief can ask for a written application. Requests aren't strictly tied
  // to one notice, so without a postingId any notice asking for it counts.
  const { results: deptPostings } = await env.DB.prepare('SELECT id, application_required FROM department_postings WHERE department_id = ?1').bind(departmentId).all();
  const posting = (deptPostings || []).find((row) => row.id === postingId) || null;
  const applicationRequired = posting ? Boolean(posting.application_required) : (deptPostings || []).some((row) => row.application_required);
  if (applicationRequired && message.length < 20) return json({ ok: false, error: 'Tenhle nábor vyžaduje písemnou přihlášku — napiš aspoň pár vět.' }, 400);

  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO department_accreditation_requests (id, department_id, discord_id, applicant_name, message, status, created_at, posting_id) VALUES (?1, ?2, ?3, ?4, ?5, 'pending', ?6, ?7)"
  ).bind(id, departmentId, session.sub, member.full_name, message || null, nowIso, posting?.id || null).run();
  await logActivity(env, session, 'department.accreditation_request', `${member.full_name} → ${department.name}`, { departmentId });
  const chiefs = (await departmentLeaders(env, departmentId, 'accreditations')).filter((discordId) => discordId !== session.sub);
  for (const discordId of chiefs) await notify(env, discordId, 'accreditation_request', `Nová žádost o akreditaci: ${member.full_name} → ${department.name}.`, 'board');
  await botNotify(env, 'accreditation_request', chiefs, `🏥 Nová žádost o akreditaci: **${member.full_name}** → ${department.name}.${message ? ' Přihlášku si přečti na webu.' : ''}\n${siteLink(env, 'board')}`);
  return json({ ok: true, id });
}

async function decideDepartmentAccreditation(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const approve = Boolean(body?.approve);
  if (!id) return json({ ok: false, error: 'Chybí žádost.' }, 400);
  const reqRow = await env.DB.prepare('SELECT department_id, discord_id, applicant_name, status FROM department_accreditation_requests WHERE id = ?1').bind(id).first();
  if (!reqRow) return json({ ok: false, error: 'Žádost nenalezena.' }, 404);
  if (!(await canDepartment(env, session, reqRow.department_id, 'accreditations'))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  if (reqRow.status !== 'pending') return json({ ok: false, error: 'Žádost už byla vyřízená.' }, 400);
  const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(reqRow.department_id).first();

  if (approve) {
    const member = await env.DB.prepare('SELECT discord_id FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(reqRow.discord_id).first();
    if (!member) return json({ ok: false, error: 'Žadatel zatím nemá volačku — schválit nejde.' }, 400);
    await upsertMemberDepartment(env, reqRow.discord_id, reqRow.department_id, false);
  }
  const nowIso = new Date().toISOString();
  await env.DB.prepare('UPDATE department_accreditation_requests SET status = ?2, decided_at = ?3, decided_by_id = ?4, decided_by_name = ?5 WHERE id = ?1')
    .bind(id, approve ? 'approved' : 'rejected', nowIso, session.sub, session.displayName || null).run();
  await logActivity(env, session, approve ? 'department.accreditation_approve' : 'department.accreditation_reject',
    `${reqRow.applicant_name || reqRow.discord_id} → ${department?.name || reqRow.department_id}`, { departmentId: reqRow.department_id });
  const decisionText = approve
    ? `Tvoje žádost o akreditaci na ${department?.name || 'oddělení'} byla schválena. Vítej!`
    : `Tvoje žádost o akreditaci na ${department?.name || 'oddělení'} nebyla schválena.`;
  if (approve) {
    await welcomeDepartmentMember(env, session, { id: reqRow.department_id, name: department?.name || '' }, reqRow.discord_id, 'schválením žádosti o akreditaci');
  } else {
    await notify(env, reqRow.discord_id, 'accreditation_rejected', decisionText, 'board');
    await botNotify(env, 'accreditation_decided', [reqRow.discord_id], `❌ ${decisionText}`);
  }
  return json({ ok: true });
}

// ---------- time helpers (Prague calendar days) ----------
const PRAGUE_TZ = 'Europe/Prague';

// built once: a new Intl formatter per call is slow and these run inside loops
const PRAGUE_DATE_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: PRAGUE_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const PRAGUE_HOUR_FMT = new Intl.DateTimeFormat('en-GB', { timeZone: PRAGUE_TZ, hour: '2-digit', hourCycle: 'h23' });
function pragueDate(date = new Date()) {
  return PRAGUE_DATE_FMT.format(date);
}

function pragueHour(date = new Date()) {
  return Number(PRAGUE_HOUR_FMT.format(date));
}

function addDaysYmd(ymd, days) {
  const date = new Date(`${ymd}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function isYmd(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T12:00:00Z`).getTime()) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
}

function czDay(ymd) {
  const [, month, day] = String(ymd).split('-').map(Number);
  return `${day}. ${month}.`;
}

function czDateTime(iso) {
  return new Intl.DateTimeFormat('cs-CZ', { timeZone: PRAGUE_TZ, day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

function siteLink(env, hash) {
  const base = String(env.SITE_URL || '').trim().replace(/\/+$/, '');
  return base ? `${base}/intranet#${hash}` : '';
}

// ---------- Discord bot notifications ----------
// Every event keeps its bell notification on the web; this adds a Discord
// message on top. What gets sent and where (a DM to the people concerned, or a
// channel) is configured by a super admin in Administrace → Discord oznámení.
// "person" events have concrete recipients (DM them, or mention them in a
// channel); "channel" events are general posts and can only go to a channel.
const BOT_EVENTS = [
  { key: 'promotion_vote', audience: 'person', label: 'Nové hlasování o povýšení', who: 'Správcům, kteří o žádosti hlasují.' },
  { key: 'promotion_reminder', audience: 'person', label: 'Připomínka hlasování', who: 'Kdo ještě nehlasoval — po 2 dnech a 12 hodin před koncem.' },
  { key: 'promotion_result', audience: 'person', label: 'Výsledek hlasování', who: 'Žadateli o povýšení.' },
  { key: 'promotion_to_execute', audience: 'person', label: 'Povýšení čeká na provedení', who: 'Správcům, kteří hlasovali.' },
  { key: 'promotion_executed', audience: 'person', label: 'Povýšení provedeno', who: 'Povýšenému (s novou volačkou).' },
  { key: 'accreditation_request', audience: 'person', label: 'Nová žádost o akreditaci', who: 'Chiefům daného oddělení.' },
  { key: 'accreditation_decided', audience: 'person', label: 'Vyřízená akreditace', who: 'Žadateli.' },
  { key: 'commendation_request', audience: 'person', label: 'Nový návrh na pochvalu', who: 'Vedení (správcům), když chief navrhne člena svého oddělení na pochvalu.' },
  { key: 'commendation_received', audience: 'person', label: 'Udělená pochvala', who: 'Zaměstnanci, kterému vedení schválilo pochvalu.' },
  { key: 'commendation_result', audience: 'person', label: 'Vyřízený návrh na pochvalu', who: 'Chiefovi, který pochvalu navrhl (schváleno / zamítnuto s důvodem).' },
  { key: 'leave_created', audience: 'person', label: 'Nová omluvenka', who: 'Správcům a Chiefům oddělení, kam člověk patří.' },
  { key: 'leave_acknowledged', audience: 'person', label: 'Omluvenka přijata', who: 'Omluvenému.' },
  { key: 'leave_ending', audience: 'person', label: 'Omluvenka zítra končí', who: 'Omluvenému, ráno v 8:00.' },
  { key: 'event_reminder', audience: 'person', label: 'Připomínka akce', who: 'Zhruba hodinu před začátkem: u akce pro celé EMS všem, u akce oddělení přihlášeným.' },
  { key: 'test_assigned', audience: 'person', label: 'Přidělený test', who: 'Komu byl test zadán.' },
  { key: 'report_resolved', audience: 'person', label: 'Vyřešené nahlášení chyby', who: 'Autorovi hlášení.' },
  { key: 'department_message', audience: 'person', label: 'Zpráva chiefovi oddělení', who: 'Chiefům oddělení, když jim člen napíše nebo zprávu doplní.' },
  { key: 'department_digest', audience: 'person', label: 'Týdenní souhrn pro chiefa', who: 'Chiefům oddělení každou neděli ve 20:00 — zprávy, formuláře, kontroly, oprávnění a postup za týden.' },
  { key: 'department_notice', audience: 'person', label: 'Oddělení — osobní upozornění', who: 'Členům oddělení: vyhlášená kontrola aktivity oddělení a končící oprávnění. (Oznámení a předpisy oddělení jdou do kanálu „Nové oznámení“.)' },
  { key: 'announcement_ack_reminder', audience: 'person', label: 'Připomínka povinného oznámení', who: 'Kdo ještě nepotvrdil povinné oznámení, když admin klikne „Připomenout“.' },
  { key: 'activity_check_reminder', audience: 'person', label: 'Připomínka kontroly aktivity', who: 'Den před koncem kontroly v 18:00 tomu, kdo ještě nepotvrdil.' },
  { key: 'msu_result', audience: 'person', label: 'Výsledek zkoušky MSU', who: 'Tomu, kdo jel zkoušku MSU (splněno / nesplněno).' },
  { key: 'leadership_reply', audience: 'person', label: 'Odpověď vedení na zprávu', who: 'Tomu, kdo vedení napsal, když mu někdo z vedení odpoví.' },
  { key: 'vehicle_fixed', audience: 'person', label: 'Závada vozidla opravena', who: 'Kdo za vozidlo odpovídá a kdo závadu nahlásil.' },
  { key: 'continuation_answer', audience: 'person', label: 'Odpověď na dotaz na pokračování', who: 'Vedení (správcům): když zaměstnanec odpoví na dopis „Dotaz na pokračování“ nebo mu vyprší lhůta.' },
  { key: 'suspension', audience: 'person', label: 'Suspendace', who: 'Suspendovanému: když suspendaci dostane, když ji vedení zruší a když skončí.' },
  { key: 'vehicle_notice', audience: 'person', label: 'Oznámení k vozidlu', who: 'Všem přiřazeným k vozidlu, když jim odpovědná osoba ručně pošle zprávu. Nahlášené závady mají vlastní položku níž.' },
  { key: 'promotion_congrats', audience: 'channel', label: 'Gratulace k povýšení', who: 'Po provedení povýšení.' },
  { key: 'event_created', audience: 'channel', label: 'Nová akce v kalendáři', who: 'Když někdo vytvoří akci.' },
  { key: 'posting_created', audience: 'channel', label: 'Nový nábor na nástěnce', who: 'Když Chief vyvěsí nábor. Roli vybranou tady označí vždy — autor ji nejde odebrat, jen přidat další.' },
  { key: 'changelog_created', audience: 'channel', label: 'Nový příspěvek v „Co je nového“', who: 'Když admin přidá novinku.' },
  { key: 'announcement_created', audience: 'channel', label: 'Nové oznámení', who: 'Když admin zveřejní oznámení (všem přijde i do zvonečku). Sem jdou i oznámení a nové předpisy oddělení — s označením role oddělení.' },
  { key: 'vehicle_defect', audience: 'channel', label: 'Nahlášená závada vozidla', who: 'Když někdo nahlásí závadu — označí jen roli vybranou tady (např. údržbáře), ne lidi, kteří auto mají. Opravu potvrdí tlačítkem „Opraveno“ přímo v Discordu ten, kdo tu roli má, nebo správce webu.' },
  { key: 'msu_request', audience: 'channel', label: 'Žádost o zkoušku MSU', who: 'Když si někdo zažádá o zkoušku MSU.' },
  { key: 'emergency_alert', audience: 'channel', label: 'Hromadné neštěstí (poplach)', who: 'Když někdo vyhlásí poplach. Zpráva s tlačítkem „Jdu do služby“ — nastav kanál a roli, kterou má označit (např. všechny z EMS).' },
  { key: 'leadership_message', audience: 'channel', label: 'Nová zpráva vedení', who: 'Když někdo napíše vedení (nebo zprávu doplní). Do kanálu jde jen jméno a předmět, text zůstává na webu.' },
  { key: 'record_expiring', audience: 'channel', label: 'Končí platnost záznamu oddělení', who: 'V 9:00 týden předem a v den konce platnosti (např. osvědčení služebního psa K9). Označí roli daného oddělení; bez role jeho vedení.' },
  { key: 'contract_expiring', audience: 'channel', label: 'Smlouva brzy končí', who: '7 dní před koncem platnosti smlouvy (v 9:00). Vyber kanál vedení.' },
  { key: 'contract_signed', audience: 'channel', label: 'Smlouva podepsána druhou stranou', who: 'Když druhá strana podepíše smlouvu přes odkaz.' },
  { key: 'activity_check', audience: 'channel', label: 'Kontrola aktivity vyhlášena', who: 'Když admin vyhlásí kontrolu aktivity (označí obecnou roli EMS).' },
  { key: 'rules_published', audience: 'channel', label: 'Nové znění interních předpisů', who: 'Když admin zveřejní novou verzi předpisů, kterou musí všichni potvrdit.' },
  { key: 'cash_reminder', audience: 'channel', label: 'Chybí stav kasy', who: 'V neděli v 18:00 a v pondělí ve 12:00, jen když ještě nikdo nezapsal stav kasy k té neděli. Vyber kanál a roli adminů.' },
  { key: 'public_application', audience: 'channel', label: 'Veřejný web — nová přihláška', who: 'Když někdo pošle přihlášku přes stránku Kariéra. Vyber kanál vedení / náboru.' },
  { key: 'public_complaint', audience: 'channel', label: 'Veřejný web — stížnost nebo pochvala', who: 'Když někdo na veřejném webu podá stížnost nebo pochvalu. Text zůstává na webu.' },
  { key: 'public_form', audience: 'channel', label: 'Veřejný web — vyplněný formulář oddělení', who: 'Když někdo na veřejném webu vyplní veřejný formulář oddělení (např. žádost o psychotesty). Označí roli daného oddělení; bez role jeho Chiefy.' },
  { key: 'public_message', audience: 'channel', label: 'Veřejný web — zpráva pro vedení', who: 'Když někdo napíše vedení přes kontaktní formulář.' },
  { key: 'absence_digest', audience: 'channel', label: 'Ranní přehled nepřítomných', who: 'Každý den v 8:00, jen když někdo chybí.' },
  { key: 'agency_treatment', audience: 'channel', label: 'Zapsané ošetření složky (přes Discord)', who: 'Krátký řádek, když někdo zapíše ošetření složky přes panel na Discordu. Vyber kanál vedení.' },
  { key: 'gov_settlement', audience: 'channel', label: 'Vyúčtování pro vládu', who: 'Když chybí vyúčtování za uplynulý týden (v pondělí v 8:00), když vláda vyúčtování potvrdí nebo vrátí, a když „e-mail“ vládě nedojde. Vyber kanál vedení.' },
  { key: 'staff_expense', audience: 'channel', label: 'Zapsaný náklad (přes Discord)', who: 'Krátký řádek, když někdo zapíše náklad přes panel na Discordu (čeká na schválení). Vyber kanál vedení.' },
  { key: 'login_log', audience: 'channel', label: 'Log přihlášení', who: 'Při každém přihlášení přes Discord, povoleném i odmítnutém. Vyber neveřejný kanál vedení.' },
  { key: 'inaccuracy_report', audience: 'channel', label: 'Nahlášená nepřesnost', who: 'Když někdo u tématu nahlásí chybu.' },
  { key: 'season_end', audience: 'channel', label: 'Konec sezóny', who: 'Vyhlášení nejlepších po resetu sezóny.' },
];
const BOT_EVENT_BY_KEY = new Map(BOT_EVENTS.map((event) => [event.key, event]));

function botToken(env) {
  return String(env.DISCORD_BOT_TOKEN || '').trim();
}

function defaultBotSetting(event) {
  return event.audience === 'person' ? { enabled: true, target: 'dm', mentionRole: '' } : { enabled: false, target: '', mentionRole: '' };
}

async function loadBotSettings(env) {
  const settings = new Map(BOT_EVENTS.map((event) => [event.key, defaultBotSetting(event)]));
  if (!env.DB) return settings;
  try {
    const { results } = await env.DB.prepare('SELECT event_key, enabled, target, mention_role FROM bot_settings').all();
    for (const row of (results || [])) {
      if (settings.has(row.event_key)) settings.set(row.event_key, { enabled: Boolean(row.enabled), target: String(row.target || ''), mentionRole: String(row.mention_role || '') });
    }
  } catch (error) {
    console.error('bot settings load failed:', error?.message || error);
  }
  return settings;
}

function discordErrorText(status, code) {
  if (code === 50007) return 'Tenhle člověk má na Discordu vypnuté soukromé zprávy od členů serveru.';
  if (status === 403 || code === 50001 || code === 50013) return 'Bot do tohohle kanálu nesmí psát — dej jeho roli v kanálu „Zobrazit kanál“ a „Odesílat zprávy“.';
  if (status === 404) return 'Kanál nebo uživatel na Discordu neexistuje.';
  return `Discord zprávu nepřijal (chyba ${status}).`;
}

async function sendDiscordChannelMessage(env, channelId, content, mentionUserIds = [], mentionRoleIds = [], mentionEveryone = false, components = null) {
  const token = botToken(env);
  if (!token) return { ok: false, error: 'Discord bot není na serveru nastavený.' };
  try {
    const response = await fetch(`${API}/channels/${encodeURIComponent(channelId)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: String(content).slice(0, 2000),
        allowed_mentions: { parse: mentionEveryone ? ['everyone'] : [], users: mentionUserIds.slice(0, 100), roles: mentionRoleIds.slice(0, 100) },
        ...(components ? { components } : {}),
      }),
    });
    if (response.ok) return { ok: true, id: (await response.json().catch(() => ({})))?.id || null };
    const body = await response.json().catch(() => ({}));
    return { ok: false, error: discordErrorText(response.status, body?.code) };
  } catch (error) {
    console.error('discord message failed:', error?.message || error);
    return { ok: false, error: 'Discord teď neodpovídá.' };
  }
}

// The free plan allows 50 outgoing requests per invocation. Opening a DM
// channel costs one, so the channel id is remembered (KV) and later DMs to
// the same person cost a single request — twice as many people per action.
const DM_CHANNEL_KEY = (discordId) => `dm-channel:${discordId}`;

async function sendDiscordDm(env, discordId, content, components = null) {
  const token = botToken(env);
  if (!token) return { ok: false, error: 'Discord bot není na serveru nastavený.' };
  try {
    const cached = env.USER_DATA ? await env.USER_DATA.get(DM_CHANNEL_KEY(discordId)).catch(() => null) : null;
    if (cached) {
      const sent = await sendDiscordChannelMessage(env, cached, content, [discordId], [], false, components);
      if (sent.ok) return sent;
      // the channel is gone or blocked: forget it and open a fresh one
      await env.USER_DATA.delete(DM_CHANNEL_KEY(discordId)).catch(() => {});
    }
    const response = await fetch(`${API}/users/@me/channels`, {
      method: 'POST',
      headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipient_id: discordId }),
    });
    if (!response.ok) return { ok: false, error: discordErrorText(response.status) };
    const channel = await response.json();
    if (env.USER_DATA && channel?.id) await env.USER_DATA.put(DM_CHANNEL_KEY(discordId), String(channel.id)).catch(() => {});
    return sendDiscordChannelMessage(env, channel.id, content, [discordId], [], false, components);
  } catch (error) {
    console.error('discord dm failed:', error?.message || error);
    return { ok: false, error: 'Discord teď neodpovídá.' };
  }
}

// Sends one event according to the saved settings. Never throws — a Discord
// hiccup must not break the action that triggered it (the bell still works).
// `ping` is what the author picked in the form ({ send, roles, everyone });
// without it the event's default role from the settings is used.
async function botNotify(env, key, recipients, text, preloadedSettings, ping = null, components = null, departmentId = null) {
  try {
    const event = BOT_EVENT_BY_KEY.get(key);
    if (!event || !botToken(env)) return null;
    if (ping && !ping.send) return null;
    const setting = (preloadedSettings || await loadBotSettings(env)).get(key);
    if (!setting?.enabled) return null;
    const ids = [...new Set((recipients || []).map(String).filter(Boolean))];
    if (event.audience === 'person') {
      if (!ids.length) return;
      if (setting.target === 'dm') {
        // Each DM starts by mentioning the person it concerns.
        await Promise.allSettled(ids.map((id) => sendDiscordDm(env, id, `<@${id}> ${text}`, components)));
        return;
      }
    }
    // a department with its own channel gets its messages there instead
    const own = departmentId && event.audience === 'channel' ? (await loadBotConfig(env)).departmentChannels[departmentId]?.[key] : null;
    const target = own || setting.target;
    if (!/^\d+$/.test(target)) return;
    const mentioned = (event.audience === 'person' ? (ping?.users ?? ids) : (ping?.users || [])).slice(0, 50);
    const defaultRole = /^\d+$/.test(setting.mentionRole || '') ? [setting.mentionRole] : [];
    const roles = [...new Set(ping ? [...ping.roles, ...(ping.withDefaultRole ? defaultRole : [])] : defaultRole)];
    const everyone = ping?.everyone ? `@${ping.everyone}` : '';
    const pings = [everyone, ...roles.map((id) => `<@&${id}>`), ...mentioned.map((id) => `<@${id}>`)].filter(Boolean).join(' ');
    const content = pings ? `${pings}\n${text}` : text;
    const sent = await sendDiscordChannelMessage(env, target, content, mentioned, roles, Boolean(everyone), components);
    if (!sent.ok) console.error(`bot notify ${key} failed:`, sent.error);
    return sent.ok ? { channelId: target, messageId: sent.id } : null;
  } catch (error) {
    console.error(`bot notify ${key} failed:`, error?.message || error);
    return null;
  }
}

// ---------- notification server (can differ from the web-access server) ----------
// Events whose author picks the role to ping in the form itself.
const AUTHOR_PING_EVENTS = new Set(['event_created', 'posting_created', 'changelog_created', 'announcement_created']);
const MAX_PING_ROLES = 10;

async function loadBotConfig(env) {
  const config = { notifyGuildId: '', pingableRoles: null, rankRoles: {}, departmentChannels: {}, extraDividerRoles: [], roleSync: false, nickSync: false, roleSyncError: null, dividerRole: '', chiefDividerRole: '', employeeRole: '', suspendedRole: '', roleButton: null };
  if (!env.DB) return config;
  try {
    const { results } = await env.DB.prepare('SELECT key, value FROM bot_config').all();
    for (const row of (results || [])) {
      if (row.key === 'notify_guild_id') config.notifyGuildId = String(row.value || '');
      if (row.key === 'role_sync') config.roleSync = row.value === '1';
      if (row.key === 'nick_sync') config.nickSync = row.value === '1';
      if (row.key === 'department_divider_role') config.dividerRole = String(row.value || '');
      if (row.key === 'chief_divider_role') config.chiefDividerRole = String(row.value || '');
      if (row.key === 'employee_role') config.employeeRole = String(row.value || '');
      if (row.key === 'extra_divider_roles') config.extraDividerRoles = parseJsonList(row.value);
      if (row.key === 'suspended_role') config.suspendedRole = String(row.value || '');
      if (row.key === 'role_button') { try { config.roleButton = JSON.parse(row.value) || null; } catch { /* ignore a broken value */ } }
      if (row.key === 'role_sync_error') { try { config.roleSyncError = JSON.parse(row.value); } catch { /* ignore */ } }
      if (row.key === 'pingable_roles') config.pingableRoles = parseJsonList(row.value);
      if (row.key === 'department_channels') { try { config.departmentChannels = JSON.parse(row.value) || {}; } catch { /* ignore a broken value */ } }
      if (row.key === 'rank_roles') {
        try {
          const parsed = JSON.parse(row.value);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) config.rankRoles = Object.fromEntries(Object.entries(parsed).map(([tag, roleId]) => [tag, String(roleId)]));
        } catch { /* ignore a broken value */ }
      }
    }
  } catch (error) {
    console.error('bot config load failed:', error?.message || error);
  }
  return config;
}

function notifyGuildId(env, config) {
  return config?.notifyGuildId || env.DISCORD_GUILD_ID.trim();
}

// ---------- role sync on the notification server ----------
// When switched on, the web decides who has the roles mapped in Administrace →
// Discord oznámení (rank, department, department Chief): the bot adds the ones
// a person should have and takes away mapped ones they shouldn't. Roles that
// aren't mapped are never touched, and neither is anyone without an active
// callsign.
const ROLE_SYNC_BATCH = 40; // role changes per request, under the Worker's 50-subrequest limit
const NIGHTLY_SYNC_BATCH = 30; // the 6:00 cron run shares its limit with the other hourly jobs

async function roleSyncTargets(env, config) {
  const { results } = await env.DB.prepare('SELECT id, discord_role_id, discord_chief_role_id FROM roster_departments').all();
  const departmentRoles = new Map();
  const chiefRoles = new Map();
  for (const row of (results || [])) {
    if (row.discord_role_id) departmentRoles.set(row.id, String(row.discord_role_id));
    if (row.discord_chief_role_id) chiefRoles.set(row.id, String(row.discord_chief_role_id));
  }
  const rankRoles = config.rankRoles || {};
  // The divider lines above the role groups on Discord: one for everyone with
  // a department role, one for everyone with a Chief role.
  const validRole = (id) => (/^\d{5,25}$/.test(id || '') ? id : '');
  const dividerRole = validRole(config.dividerRole);
  const chiefDividerRole = validRole(config.chiefDividerRole);
  // The general EMS role everyone with a callsign has (to ping all staff).
  const employeeRole = validRole(config.employeeRole);
  const extraDividerRoles = config.extraDividerRoles.map(validRole).filter(Boolean);
  const managed = new Set([...Object.values(rankRoles), ...departmentRoles.values(), ...chiefRoles.values(), dividerRole, chiefDividerRole, employeeRole, ...extraDividerRoles].filter(Boolean).map(String));
  return { rankRoles, departmentRoles, chiefRoles, dividerRole, chiefDividerRole, employeeRole, extraDividerRoles, managed };
}

// discordId → { name, callsign, roles } for active members (all, or just `ids`).
async function desiredRoleMap(env, targets, ids = null) {
  const filter = ids ? ` AND discord_id IN (${ids.map((_, i) => `?${i + 1}`).join(',')})` : '';
  const [{ results: members }, { results: memberships }] = await Promise.all([
    env.DB.prepare(`SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1${filter}`).bind(...(ids || [])).all(),
    env.DB.prepare(`SELECT discord_id, department_id, is_chief FROM roster_member_departments WHERE 1 = 1${filter}`).bind(...(ids || [])).all(),
  ]);
  const map = new Map();
  for (const row of (members || [])) {
    const roles = new Set();
    if (targets.employeeRole) roles.add(targets.employeeRole);
    for (const roleId of targets.extraDividerRoles) roles.add(roleId);
    const rankRole = rankRoleFor(targets.rankRoles, row.tag, row.number);
    if (rankRole) roles.add(String(rankRole));
    map.set(String(row.discord_id), { name: row.full_name, callsign: `${row.tag}-${row.number}`, roles });
  }
  for (const row of (memberships || [])) {
    const entry = map.get(String(row.discord_id));
    if (!entry) continue;
    if (targets.departmentRoles.has(row.department_id)) entry.roles.add(targets.departmentRoles.get(row.department_id));
    if (row.is_chief && targets.chiefRoles.has(row.department_id)) entry.roles.add(targets.chiefRoles.get(row.department_id));
    if (targets.dividerRole && targets.departmentRoles.has(row.department_id)) entry.roles.add(targets.dividerRole);
    if (targets.chiefDividerRole && row.is_chief && targets.chiefRoles.has(row.department_id)) entry.roles.add(targets.chiefDividerRole);
  }
  return map;
}

function roleDiff(current, wanted, managed) {
  const has = new Set((current || []).map(String));
  return {
    add: [...wanted].filter((id) => !has.has(id)),
    remove: [...has].filter((id) => managed.has(id) && !wanted.has(id)),
  };
}

// ---------- a message with a button that gives a role (notification server) ----------
// The super admin posts it from Discord oznámení; anyone on the server clicks
// it and gets the role at once (the click comes to /discord/interactions, so the
// bot needs no always-on connection). Optionally a second button takes it away.
const ROLE_BUTTON_PREFIX = 'role_button:';
function roleButtonComponents(config) {
  return [{ type: 1, components: [
    { type: 2, style: 3, label: String(config.label || 'Získat roli').slice(0, 80), custom_id: `${ROLE_BUTTON_PREFIX}give` },
    ...(config.removable ? [{ type: 2, style: 2, label: 'Odebrat roli', custom_id: `${ROLE_BUTTON_PREFIX}remove` }] : []),
  ] }];
}
async function saveRoleButton(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!botToken(env)) return json({ ok: false, error: 'Discord bot není na serveru nastavený.' }, 400);
  const body = await readBody(request);
  const config = await loadBotConfig(env);
  const channelId = String(body?.channelId || '');
  const roleId = String(body?.roleId || '');
  const text = String(body?.text || '').trim().slice(0, 1800);
  if (!/^\d{5,25}$/.test(channelId)) return json({ ok: false, error: 'Vyber kanál.' }, 400);
  if (!/^\d{5,25}$/.test(roleId)) return json({ ok: false, error: 'Vyber roli.' }, 400);
  if (text.length < 3) return json({ ok: false, error: 'Napiš text zprávy.' }, 400);
  const next = { channelId, roleId, text, label: String(body?.label || '').trim().slice(0, 80) || 'Získat roli', removable: body?.removable === true, messageId: null };
  const previous = config.roleButton;
  const message = { content: text, components: roleButtonComponents(next), allowed_mentions: { parse: [] } };
  const headers = { Authorization: `Bot ${botToken(env)}`, 'Content-Type': 'application/json' };
  // the same channel: edit the message in place, so people's links keep working
  let response = previous?.messageId && previous.channelId === channelId
    ? await fetch(`${API}/channels/${channelId}/messages/${previous.messageId}`, { method: 'PATCH', headers, body: JSON.stringify(message) })
    : null;
  if (!response?.ok) {
    response = await fetch(`${API}/channels/${channelId}/messages`, { method: 'POST', headers, body: JSON.stringify(message) });
    if (response.ok && previous?.messageId) await fetch(`${API}/channels/${previous.channelId}/messages/${previous.messageId}`, { method: 'DELETE', headers }).catch(() => null);
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    return json({ ok: false, error: discordErrorText(response.status, error?.code) }, 400);
  }
  next.messageId = String((await response.json())?.id || previous?.messageId || '');
  await env.DB.prepare("INSERT INTO bot_config (key, value, updated_at) VALUES ('role_button', ?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2").bind(JSON.stringify(next), new Date().toISOString()).run();
  await logActivity(env, session, 'bot.role_button', `Tlačítko pro roli v kanálu ${channelId}`, null);
  return json({ ok: true, roleButton: next, guildId: notifyGuildId(env, config) });
}
async function removeRoleButton(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  const config = await loadBotConfig(env);
  const previous = config.roleButton;
  if (previous?.messageId && botToken(env)) {
    await fetch(`${API}/channels/${previous.channelId}/messages/${previous.messageId}`, { method: 'DELETE', headers: { Authorization: `Bot ${botToken(env)}` } }).catch(() => null);
  }
  await env.DB.prepare("DELETE FROM bot_config WHERE key = 'role_button'").run();
  await logActivity(env, session, 'bot.role_button_delete', 'Tlačítko pro roli smazáno', null);
  return json({ ok: true });
}
async function roleButtonClick(env, interaction) {
  const whisper = (content) => ({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } });
  const config = env.DB ? await loadBotConfig(env) : {};
  const button = config.roleButton;
  const userId = String(interaction.member?.user?.id || interaction.user?.id || '');
  if (!button || !/^\d+$/.test(button.roleId || '') || !userId) return whisper('Tohle tlačítko už nefunguje.');
  const guildId = String(interaction.guild_id || '');
  if (!guildId || guildId !== notifyGuildId(env, config)) return whisper('Tohle tlačítko už nefunguje.');
  const add = String(interaction.data?.custom_id || '') === `${ROLE_BUTTON_PREFIX}give`;
  const has = (interaction.member?.roles || []).map(String).includes(button.roleId);
  if (add && has) return whisper(`Roli <@&${button.roleId}> už máš.`);
  if (!add && !has) return whisper(`Roli <@&${button.roleId}> nemáš.`);
  const result = await changeMemberRole(env, guildId, userId, button.roleId, add);
  if (!result.ok) {
    console.error('role button failed:', result.error);
    return whisper(result.retryAfter ? 'Discord teď chvíli brzdí — zkus to prosím za pár sekund.' : 'Roli se teď nepodařilo změnit. Dej prosím vědět vedení.');
  }
  return whisper(add ? `✅ Hotovo, máš roli <@&${button.roleId}>.` : `Roli <@&${button.roleId}> jsme ti odebrali.`);
}

async function pollButtonClick(env, interaction) {
  const whisper = (content) => ({ type: 4, data: { content, flags: 64, allowed_mentions: { parse: [] } } });
  const [id, index] = String(interaction.data?.custom_id || '').slice(POLL_PREFIX.length).split(':');
  const userId = String(interaction.member?.user?.id || interaction.user?.id || '');
  const row = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?1').bind(id).first();
  if (!row || !parsePoll(row)) return { type: 7, data: { components: [] } }; // deleted on the web
  const result = await castPollVote(env, row, userId, Number(index));
  if (result.closed) {
    // ended in the meantime: put the final result on the post right away
    const poll = parsePoll(row);
    const counts = pollCounts(poll, (await pollVotesFor(env, [row.id])).get(row.id));
    let post = null;
    try { post = row.discord_post ? JSON.parse(row.discord_post) : null; } catch { /* ignore */ }
    const base = String(post?.text || interaction.message?.content || '').replace(/\n🗳 \*\*Hlasování\*\*[^\n]*/, '');
    return { type: 7, data: { content: `${base}\n${pollResultLine(poll, counts)}`.slice(0, 2000), components: [], allowed_mentions: { parse: [] } } };
  }
  if (result.error) return whisper(result.error);
  await syncPollDiscordPost(env, row);
  return whisper(`🗳 Tvůj hlas: **${result.choice}**. Změnit ho můžeš kliknutím na jinou možnost, dokud hlasování běží.`);
}

async function changeMemberRole(env, guildId, discordId, roleId, add) {
  try {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordId)}/roles/${encodeURIComponent(roleId)}`, {
      method: add ? 'PUT' : 'DELETE',
      headers: { Authorization: `Bot ${botToken(env)}`, 'X-Audit-Log-Reason': 'EMS Internal System: synchronizace rolí' },
    });
    if (response.ok) return { ok: true };
    if (response.status === 429) {
      const body = await response.json().catch(() => ({}));
      return { ok: false, retryAfter: Math.ceil(Number(body?.retry_after) || 2), error: 'Discord chvíli brzdí, pokračuje se za pár sekund.' };
    }
    if (response.status === 403) return { ok: false, error: 'Bot nemá oprávnění měnit tuhle roli — potřebuje „Spravovat role“ a jeho role musí být v seznamu výš než role, kterou přiděluje.' };
    if (response.status === 404) return { ok: false, error: 'Role nebo člověk už na oznamovacím serveru není.' };
    return { ok: false, error: `Discord změnu role nepřijal (chyba ${response.status}).` };
  } catch (error) {
    console.error('discord role change failed:', error?.message || error);
    return { ok: false, error: 'Discord teď neodpovídá.' };
  }
}

async function recordRoleSyncError(env, message) {
  await env.DB.prepare(
    `INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('role_sync_error', ?1, ?2, NULL)
     ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2`
  ).bind(JSON.stringify({ at: new Date().toISOString(), message: String(message).slice(0, 300) }), new Date().toISOString()).run();
}

// Called after anything on the web changes someone's rank, departments or
// Chief status. Never throws — a Discord hiccup must not undo the web change;
// a failure is kept for the settings page instead.
// The nickname a member gets on the notification server: "[EMT-5] Jméno".
function notifyNick(entry) {
  return `[${entry.callsign}] ${entry.name}`.slice(0, DISCORD_NICK_MAX).trim();
}

// What should change for one member on the notification server. `roles` and
// `nicks` say which half is switched on; the server owner's nickname is off
// limits to every bot.
function memberSyncChanges(member, entry, targets, { roles, nicks, ownerId = null }) {
  const { add, remove } = roles ? roleDiff(member.roles, entry.roles, targets.managed) : { add: [], remove: [] };
  const wantNick = notifyNick(entry);
  const nick = nicks && String(member.user?.id || '') !== ownerId && (member.nick || '') !== wantNick ? wantNick : null;
  return { add, remove, nick, currentNick: member.nick || '' };
}

function syncOps(discordId, changes) {
  return [
    ...changes.add.map((roleId) => ({ discordId, kind: 'role', roleId, add: true })),
    ...changes.remove.map((roleId) => ({ discordId, kind: 'role', roleId, add: false })),
    ...(changes.nick ? [{ discordId, kind: 'nick', nick: changes.nick }] : []),
  ];
}

async function setNotifyNick(env, guildId, discordId, nick) {
  try {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordId)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bot ${botToken(env)}`, 'Content-Type': 'application/json', 'X-Audit-Log-Reason': 'EMS Internal System: přezdívka s volačkou' },
      body: JSON.stringify({ nick }),
    });
    if (response.ok) return { ok: true };
    if (response.status === 429) {
      const body = await response.json().catch(() => ({}));
      return { ok: false, retryAfter: Math.ceil(Number(body?.retry_after) || 2), error: 'Discord chvíli brzdí, pokračuje se za pár sekund.' };
    }
    if (response.status === 403) return { ok: false, error: 'Bot nemůže změnit přezdívku — potřebuje „Spravovat přezdívky“ a roli výš než dotyčný.' };
    if (response.status === 404) return { ok: false, error: 'Tenhle člověk už na oznamovacím serveru není.' };
    return { ok: false, error: `Discord přezdívku nepřijal (chyba ${response.status}).` };
  } catch (error) {
    console.error('notify nick change failed:', error?.message || error);
    return { ok: false, error: 'Discord teď neodpovídá.' };
  }
}

function runSyncOp(env, guildId, op) {
  return op.kind === 'nick' ? setNotifyNick(env, guildId, op.discordId, op.nick) : changeMemberRole(env, guildId, op.discordId, op.roleId, op.add);
}

// Called after anything on the web changes someone's rank, callsign, name,
// departments or Chief status. Never throws — a Discord hiccup must not undo
// the web change; a failure is kept for the settings page instead.
async function syncDiscordRoles(env, discordIds) {
  try {
    if (!env.DB || !botToken(env)) return;
    const config = await loadBotConfig(env);
    if (!config.roleSync && !config.nickSync) return;
    const targets = await roleSyncTargets(env, config);
    const ids = [...new Set(discordIds.map(String).filter(Boolean))];
    if (!ids.length) return;
    const guildId = notifyGuildId(env, config);
    const wanted = await desiredRoleMap(env, targets, ids);
    for (const id of ids) {
      const entry = wanted.get(id);
      if (!entry) continue;
      const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(id)}`, { headers: { Authorization: `Bot ${botToken(env)}` } });
      if (response.status === 404) continue; // not on the notification server
      if (!response.ok) { await recordRoleSyncError(env, `${entry.name}: údaje se nepodařilo načíst z Discordu (chyba ${response.status}).`); continue; }
      const member = await response.json();
      const changes = memberSyncChanges(member, entry, targets, { roles: config.roleSync, nicks: config.nickSync });
      for (const op of syncOps(id, changes)) {
        const result = await runSyncOp(env, guildId, op);
        if (!result.ok) {
          await recordRoleSyncError(env, `${entry.name}: ${result.error}`);
          if (result.retryAfter) return;
        }
      }
    }
  } catch (error) {
    console.error('role sync failed:', error?.message || error);
  }
}

// A department about to be deleted: its members lose its roles first (after
// the delete the roles aren't mapped any more, so a later sync wouldn't).
async function dropDepartmentRoles(env, departmentId) {
  try {
    if (!env.DB || !botToken(env)) return;
    const config = await loadBotConfig(env);
    if (!config.roleSync) return;
    const department = await env.DB.prepare('SELECT discord_role_id, discord_chief_role_id FROM roster_departments WHERE id = ?1').bind(departmentId).first();
    if (!department?.discord_role_id && !department?.discord_chief_role_id) return;
    const { results } = await env.DB.prepare('SELECT discord_id, is_chief FROM roster_member_departments WHERE department_id = ?1').bind(departmentId).all();
    const guildId = notifyGuildId(env, config);
    let budget = 25; // leaves room for the follow-up sync below the subrequest limit
    for (const row of (results || [])) {
      for (const roleId of [department.discord_role_id, row.is_chief ? department.discord_chief_role_id : null].filter(Boolean)) {
        if (budget-- <= 0) return;
        await changeMemberRole(env, guildId, String(row.discord_id), String(roleId), false);
      }
    }
    return (results || []).map((row) => String(row.discord_id));
  } catch (error) {
    console.error('department role cleanup failed:', error?.message || error);
  }
}

// Every difference between the web and the notification server. Roles are
// always compared (a manual check works before the switch is on); nicknames
// only once that switch is on.
async function buildRoleSyncPlan(env, config, { roles = true } = {}) {
  const guildId = notifyGuildId(env, config);
  const targets = await roleSyncTargets(env, config);
  const nicks = config.nickSync;
  const [members, guildRoles, guild] = await Promise.all([
    fetchAllGuildMembers(env, guildId),
    fetchGuildRoles(env, guildId),
    nicks ? fetch(`${API}/guilds/${encodeURIComponent(guildId)}`, { headers: { Authorization: `Bot ${botToken(env)}` } }).then((response) => (response.ok ? response.json() : null)).catch(() => null) : null,
  ]);
  if (members === null) return { error: 'Seznam členů oznamovacího serveru se nepodařilo načíst — je tam bot a má zapnutý „Server Members Intent“?' };
  const ownerId = guild?.owner_id ? String(guild.owner_id) : null;
  const roleNames = Object.fromEntries((guildRoles || []).map((role) => [role.id, role.name]));
  const onServer = new Map(members.map((member) => [String(member.user?.id || ''), member]));
  const wanted = await desiredRoleMap(env, targets);
  const changes = [];
  const notOnServer = [];
  for (const [id, entry] of wanted) {
    const member = onServer.get(id);
    if (!member) {
      if (entry.roles.size || nicks) notOnServer.push(`${entry.callsign} ${entry.name}`);
      continue;
    }
    const diff = memberSyncChanges(member, entry, targets, { roles, nicks, ownerId });
    if (diff.add.length || diff.remove.length || diff.nick) changes.push({ discordId: id, name: entry.name, callsign: entry.callsign, ...diff });
  }
  changes.sort((a, b) => a.callsign.localeCompare(b.callsign, 'cs'));
  notOnServer.sort((a, b) => a.localeCompare(b, 'cs'));
  return { guildId, changes, notOnServer, roleNames, mappedRoles: targets.managed.size, nickSync: nicks };
}

async function getRoleSyncPlan(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!botToken(env)) return json({ ok: false, error: 'Discord bot není na serveru nastavený.' }, 400);
  const plan = await buildRoleSyncPlan(env, await loadBotConfig(env));
  if (plan.error) return json({ ok: false, error: plan.error }, 502);
  const named = (ids) => ids.map((id) => ({ id, name: plan.roleNames[id] || 'neznámá role' }));
  return json({
    ok: true,
    mappedRoles: plan.mappedRoles,
    nickSync: plan.nickSync,
    changes: plan.changes.map((change) => ({ ...change, add: named(change.add), remove: named(change.remove) })),
    notOnServer: plan.notOnServer,
  });
}

// Carries out the plan a batch at a time; the page calls it again until
// nothing is left.
// Carries out the plan a batch at a time; the page calls it again until
// nothing is left.
async function applyRoleSyncPlan(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!botToken(env)) return json({ ok: false, error: 'Discord bot není na serveru nastavený.' }, 400);
  const plan = await buildRoleSyncPlan(env, await loadBotConfig(env));
  if (plan.error) return json({ ok: false, error: plan.error }, 502);
  const ops = plan.changes.flatMap((change) => syncOps(change.discordId, change).map((op) => ({ ...op, change })));
  let applied = 0;
  for (const op of ops.slice(0, ROLE_SYNC_BATCH)) {
    const result = await runSyncOp(env, plan.guildId, op);
    if (!result.ok) {
      if (applied) await logActivity(env, session, 'roles.sync', `${applied} změn na Discordu`, null);
      if (result.retryAfter) return json({ ok: true, applied, remaining: ops.length - applied, retryAfter: result.retryAfter });
      return json({ ok: false, applied, error: `${op.change.callsign} ${op.change.name}: ${result.error}` }, 502);
    }
    applied += 1;
  }
  if (applied) await logActivity(env, session, 'roles.sync', `${applied} změn na Discordu`, null);
  const remaining = ops.length - applied;
  if (!remaining) await env.DB.prepare("DELETE FROM bot_config WHERE key = 'role_sync_error'").run();
  return json({ ok: true, applied, remaining });
}

// Nightly catch-up for whatever the instant sync missed — e.g. someone who
// joined the notification server only after getting a callsign. Only the
// switched-on halves; a failed change is noted and the rest still go through.
async function nightlyRoleSync(env) {
  if (!botToken(env)) return;
  const config = await loadBotConfig(env);
  if (!config.roleSync && !config.nickSync) return;
  const plan = await buildRoleSyncPlan(env, config, { roles: config.roleSync });
  if (plan.error) { await recordRoleSyncError(env, plan.error); return; }
  const ops = plan.changes.flatMap((change) => syncOps(change.discordId, change).map((op) => ({ ...op, change })));
  let failed = null;
  for (const op of ops.slice(0, NIGHTLY_SYNC_BATCH)) {
    const result = await runSyncOp(env, plan.guildId, op);
    if (result.ok) continue;
    failed = failed || `${op.change.callsign} ${op.change.name}: ${result.error}`;
    if (result.retryAfter) break;
  }
  if (failed) await recordRoleSyncError(env, failed);
  else if (ops.length <= NIGHTLY_SYNC_BATCH) await env.DB.prepare("DELETE FROM bot_config WHERE key = 'role_sync_error'").run();
}

async function fetchBotGuilds(env) {
  const token = botToken(env);
  if (!token) return null;
  try {
    const response = await fetch(`${API}/users/@me/guilds`, { headers: { Authorization: `Bot ${token}` } });
    if (!response.ok) return null;
    return (await response.json()).map((guild) => ({ id: String(guild.id), name: guild.name }));
  } catch (error) {
    console.error('bot guilds fetch failed:', error?.message || error);
    return null;
  }
}

async function fetchGuildTextChannels(env, guildId = env.DISCORD_GUILD_ID.trim()) {
  const token = botToken(env);
  if (!token) return null;
  try {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/channels`, { headers: { Authorization: `Bot ${token}` } });
    if (!response.ok) return null;
    const channels = await response.json();
    const categories = new Map(channels.filter((channel) => channel.type === 4).map((channel) => [channel.id, channel]));
    return channels
      .filter((channel) => channel.type === 0 || channel.type === 5)
      .sort((a, b) => ((categories.get(a.parent_id)?.position ?? -1) - (categories.get(b.parent_id)?.position ?? -1)) || (a.position - b.position))
      .map((channel) => ({ id: String(channel.id), name: channel.name, category: categories.get(channel.parent_id)?.name || '' }));
  } catch (error) {
    console.error('guild channels fetch failed:', error?.message || error);
    return null;
  }
}

// Server roles a message can ping: not @everyone, not roles managed by bots/integrations.
async function fetchGuildRoles(env, guildId = env.DISCORD_GUILD_ID.trim()) {
  const token = botToken(env);
  if (!token) return null;
  try {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(guildId)}/roles`, { headers: { Authorization: `Bot ${token}` } });
    if (!response.ok) return null;
    const roles = await response.json();
    return roles
      .filter((role) => String(role.id) !== guildId && !role.managed)
      .sort((a, b) => b.position - a.position)
      .map((role) => ({ id: String(role.id), name: role.name, mentionable: Boolean(role.mentionable) }));
  } catch (error) {
    console.error('guild roles fetch failed:', error?.message || error);
    return null;
  }
}

// Roles this person may ping from a form: admins any role on the "may be
// pinged" list, a Chief only the roles mapped to departments they lead.
// A recruitment notice is for people NOT yet in the department: its Chief
// pings the general EMS role ("Všichni zaměstnanci") and/or the role set for
// "Nový nábor" in the settings — never their own department or its members.
const RECRUITMENT_EVENT = 'posting_created';

function recruitmentPingRoleIds(config, setting) {
  return [...new Set([config.employeeRole, setting?.mentionRole].filter((id) => /^\d{5,25}$/.test(id || '')))];
}

async function allowedPingRoles(env, session, config, eventKey = null) {
  const guildRoles = await fetchGuildRoles(env, notifyGuildId(env, config)) || [];
  const pingable = config.pingableRoles ? guildRoles.filter((role) => config.pingableRoles.includes(role.id)) : guildRoles;
  if (eventKey === RECRUITMENT_EVENT) {
    const recruitment = new Set(recruitmentPingRoleIds(config, (await loadBotSettings(env)).get(RECRUITMENT_EVENT)));
    const roles = isAdmin(session)
      ? guildRoles.filter((role) => recruitment.has(role.id) || pingable.some((item) => item.id === role.id))
      : guildRoles.filter((role) => recruitment.has(role.id));
    return { roles: roles.map((role) => ({ id: role.id, name: role.name })), departmentRoles: {} };
  }
  const { results } = await env.DB.prepare('SELECT id, discord_role_id FROM roster_departments WHERE discord_role_id IS NOT NULL').all();
  const departmentRoles = new Map((results || []).map((row) => [row.id, String(row.discord_role_id)]));
  let roles = pingable;
  if (!isAdmin(session)) {
    const managed = await managedDepartmentIds(env, session);
    const own = new Set([...managed].map((departmentId) => departmentRoles.get(departmentId)).filter(Boolean));
    roles = pingable.filter((role) => own.has(role.id));
  }
  const allowedIds = new Set(roles.map((role) => role.id));
  return {
    roles: roles.map((role) => ({ id: role.id, name: role.name })),
    departmentRoles: Object.fromEntries([...departmentRoles].filter(([, roleId]) => allowedIds.has(roleId))),
  };
}

// Validates the ping the author picked. null = no choice sent (use the
// event's default); { error } = not allowed.
// People an author may tag by name: admins anyone on the roster, a Chief the
// members of the departments they lead.
const MAX_PING_PEOPLE = 20;

async function allowedPingPeople(env, session, eventKey = null) {
  if (eventKey === RECRUITMENT_EVENT) return [];
  if (isAdmin(session)) {
    const { results } = await env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag ASC, number ASC').all();
    return results || [];
  }
  const managed = [...await managedDepartmentIds(env, session)];
  if (!managed.length) return [];
  const { results } = await env.DB.prepare(
    `SELECT DISTINCT m.discord_id, m.tag, m.number, m.full_name FROM roster_members m
     JOIN roster_member_departments d ON d.discord_id = m.discord_id
     WHERE m.active = 1 AND d.department_id IN (${managed.map((_, i) => `?${i + 1}`).join(',')}) ORDER BY m.tag ASC, m.number ASC`
  ).bind(...managed).all();
  return results || [];
}

async function resolveAuthorPing(env, session, raw, eventKey = null) {
  if (!raw || typeof raw !== 'object') return null;
  // The picks also decide who sees an announcement on the web, so they're
  // validated even when nothing is posted to Discord (send: false).
  const send = raw.send !== false;
  const people = [...new Set((Array.isArray(raw.users) ? raw.users : []).map(String))];
  if (people.length > MAX_PING_PEOPLE) return { error: `Najednou jde označit nejvýš ${MAX_PING_PEOPLE} lidí.` };
  if (people.length) {
    const allowedPeople = new Set((await allowedPingPeople(env, session, eventKey)).map((row) => row.discord_id));
    if (people.some((id) => !allowedPeople.has(id))) return { error: 'Tohohle člověka na Discordu označit nemůžeš.' };
  }
  const everyone = raw.everyone === 'everyone' || raw.everyone === 'here' ? raw.everyone : null;
  if (everyone && !isSuperAdmin(session)) return { error: '@everyone a @here může označit jen super admin.' };
  const requested = [...new Set((Array.isArray(raw.roles) ? raw.roles : []).map(String))];
  if (requested.length > MAX_PING_ROLES) return { error: `Najednou jde označit nejvýš ${MAX_PING_ROLES} rolí.` };
  if (requested.length) {
    const { roles } = await allowedPingRoles(env, session, await loadBotConfig(env), eventKey);
    const allowed = new Set(roles.map((role) => role.id));
    if (requested.some((roleId) => !allowed.has(roleId))) return { error: 'Tuhle roli na Discordu označit nemůžeš.' };
  }
  return { send, roles: requested, users: people, everyone, hideText: raw.hideText === true };
}

// Which web audience a Discord role stands for: a rank (rank_roles), a
// department (discord_role_id) or a department's Chief (discord_chief_role_id).
async function roleAudienceMap(env, config) {
  const map = new Map();
  for (const [key, roleId] of Object.entries(config.rankRoles || {})) map.set(String(roleId), { kind: 'tag', ref: key.replace(/-\d+$/, ''), label: `hodnost ${key}` });
  const { results } = await env.DB.prepare('SELECT id, name, discord_role_id, discord_chief_role_id FROM roster_departments').all();
  for (const row of (results || [])) {
    if (row.discord_role_id) map.set(String(row.discord_role_id), { kind: 'department', ref: row.id, label: `oddělení ${row.name}` });
    if (row.discord_chief_role_id) map.set(String(row.discord_chief_role_id), { kind: 'chief', ref: row.id, label: `Chief ${row.name}` });
  }
  return map;
}

// Who sees an announcement on the web, from the roles/people picked to ping.
// Nobody picked, @everyone/@here, or a role not linked to anything on the web
// → everyone (null).
async function announcementAudience(env, ping) {
  if (!ping || ping.everyone || (!ping.roles.length && !ping.users.length)) return null;
  const map = await roleAudienceMap(env, await loadBotConfig(env));
  const audience = { tags: [], departments: [], chiefs: [], people: [...ping.users] };
  const labels = [];
  for (const roleId of ping.roles) {
    const target = map.get(roleId);
    if (!target) return null;
    audience[{ tag: 'tags', department: 'departments', chief: 'chiefs' }[target.kind]].push(target.ref);
    labels.push(target.label);
  }
  if (ping.users.length) {
    const placeholders = ping.users.map((_, i) => `?${i + 1}`).join(',');
    const { results } = await env.DB.prepare(`SELECT full_name FROM roster_members WHERE discord_id IN (${placeholders})`).bind(...ping.users).all();
    labels.push(...(results || []).map((row) => row.full_name));
  }
  return { audience, label: labels.join(', ') };
}

async function announcementViewer(env, session) {
  const [member, { results }] = await Promise.all([
    env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first(),
    session.viewAs ? myMemberships(env, session).then((results) => ({ results })) : env.DB.prepare('SELECT department_id, is_chief, rank_id FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all(),
  ]);
  return {
    id: session.sub,
    tag: member?.tag || null,
    departments: new Set((results || []).map((row) => row.department_id)),
    chiefOf: new Set((results || []).filter((row) => row.is_chief).map((row) => row.department_id)),
    ranks: new Set((results || []).map((row) => row.rank_id).filter(Boolean)),
  };
}

function announcementVisibleTo(row, viewer) {
  if (!row.audience || row.created_by_id === viewer.id) return true;
  let audience;
  try { audience = JSON.parse(row.audience); } catch { return true; }
  return (audience.people || []).includes(viewer.id)
    || (viewer.tag && (audience.tags || []).includes(viewer.tag))
    || (audience.departments || []).some((id) => viewer.departments.has(id))
    || (audience.chiefs || []).some((id) => viewer.chiefOf.has(id))
    || (audience.ranks || []).some((id) => viewer.ranks?.has(id));
}

async function getPingOptions(request, env, session) {
  const key = String(new URL(request.url).searchParams.get('event') || '');
  if (!AUTHOR_PING_EVENTS.has(key)) return json({ ok: false, error: 'Neznámá událost.' }, 400);
  const canAuthor = isAdmin(session) || (await managedDepartmentIds(env, session)).size > 0;
  if (!canAuthor) return json({ ok: false, error: 'Oznámení na Discord posílají jen Chiefové a správci.' }, 403);
  const [settings, config] = await Promise.all([loadBotSettings(env), loadBotConfig(env)]);
  const setting = settings.get(key);
  const hasBot = Boolean(botToken(env));
  const posting = hasBot && setting.enabled && /^\d{5,25}$/.test(setting.target);
  const [allowed, channels, people, audienceMap] = await Promise.all([
    hasBot ? allowedPingRoles(env, session, config, key) : { roles: [], departmentRoles: {} },
    posting ? fetchGuildTextChannels(env, notifyGuildId(env, config)) : null,
    allowedPingPeople(env, session, key),
    roleAudienceMap(env, config),
  ]);
  const channel = (channels || []).find((item) => item.id === setting.target);
  return json({
    ok: true,
    available: posting,
    // Why nothing will be posted, so the form can say so instead of hiding the choice.
    reason: posting ? null : (hasBot ? 'disabled' : 'no_bot'),
    eventLabel: BOT_EVENT_BY_KEY.get(key).label,
    canConfigure: isSuperAdmin(session),
    roleAudience: Object.fromEntries(allowed.roles.map((role) => [role.id, audienceMap.get(role.id)?.label || null])),
    channelName: channel ? channel.name : null,
    roles: allowed.roles,
    departmentRoles: allowed.departmentRoles,
    defaultRoleId: key === RECRUITMENT_EVENT
      ? (recruitmentPingRoleIds(config, setting).find((id) => allowed.roles.some((role) => role.id === id)) || '')
      : (allowed.roles.some((role) => role.id === setting.mentionRole) ? setting.mentionRole : ''),
    canEveryone: isSuperAdmin(session),
    people: people.map((row) => ({ id: row.discord_id, name: row.full_name, callsign: `${row.tag}-${row.number}` })),
  });
}

// Can the bot ping any role on that server ("Mention @everyone, @here and All
// Roles" or Administrator)? Without it only roles marked mentionable ping —
// the others show up as plain "@Role" text and nobody gets notified.
async function botCanMentionAllRoles(env, guildId) {
  const token = botToken(env);
  if (!token || !guildId) return null;
  try {
    const headers = { Authorization: `Bot ${token}` };
    const me = await (await fetch(`${API}/users/@me`, { headers })).json();
    const [memberResponse, rolesResponse] = await Promise.all([
      fetch(`${API}/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(me.id)}`, { headers }),
      fetch(`${API}/guilds/${encodeURIComponent(guildId)}/roles`, { headers }),
    ]);
    if (!memberResponse.ok || !rolesResponse.ok) return null;
    const member = await memberResponse.json();
    const roles = await rolesResponse.json();
    const mine = new Set([String(guildId), ...(member.roles || []).map(String)]);
    const permissions = roles.filter((role) => mine.has(String(role.id))).reduce((all, role) => all | BigInt(role.permissions || 0), 0n);
    return Boolean(permissions & 8n) || Boolean(permissions & 131072n);
  } catch (error) {
    console.error('bot permission check failed:', error?.message || error);
    return null;
  }
}

async function getBotSettings(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  const config = await loadBotConfig(env);
  const guildId = notifyGuildId(env, config);
  const [settings, channels, roles, guilds, departments, positions, canMentionAll] = await Promise.all([
    loadBotSettings(env), fetchGuildTextChannels(env, guildId), fetchGuildRoles(env, guildId), fetchBotGuilds(env),
    env.DB.prepare('SELECT id, name, discord_role_id, discord_chief_role_id FROM roster_departments ORDER BY sort_order ASC, name ASC').all(),
    loadRosterPositions(env),
    botCanMentionAllRoles(env, guildId),
  ]);
  return json({
    ok: true,
    botConfigured: Boolean(botToken(env)),
    botCanMentionAll: canMentionAll,
    roleSync: config.roleSync,
    nickSync: config.nickSync,
    departmentDividerRole: config.dividerRole || '',
    chiefDividerRole: config.chiefDividerRole || '',
    employeeRole: config.employeeRole || '',
    extraDividerRoles: config.extraDividerRoles,
    suspendedRole: config.suspendedRole || '',
    roleButton: config.roleButton || null,
    roleSyncError: config.roleSyncError,
    accessGuildId: env.DISCORD_GUILD_ID.trim(),
    notifyGuildId: guildId,
    guilds: guilds || [],
    channels: channels || [],
    channelsError: channels === null ? 'Seznam kanálů se nepodařilo načíst z Discordu — je bot na oznamovacím serveru?' : null,
    roles: roles || [],
    pingableRoles: config.pingableRoles || (roles || []).map((role) => role.id),
    departments: (departments.results || []).map((row) => ({ id: row.id, name: row.name, discordRoleId: row.discord_role_id || '', discordChiefRoleId: row.discord_chief_role_id || '', channels: config.departmentChannels[row.id] || {} })),
    ranks: rankOptionsFromPositions(positions).flatMap((rank) => (rank.names.length === 2
      ? [{ tag: `${rank.tag}-1`, names: `${rank.names[0]} (volačka ${rank.tag}-1)`, discordRoleId: config.rankRoles[`${rank.tag}-1`] || '' },
        { tag: rank.tag, names: `${rank.names[1]} (ostatní čísla)`, discordRoleId: config.rankRoles[rank.tag] || '' }]
      : [{ tag: rank.tag, names: rank.names.join(' / '), discordRoleId: config.rankRoles[rank.tag] || '' }])),
    events: BOT_EVENTS.map((event) => ({ key: event.key, audience: event.audience, label: event.label, who: event.who, authorPicks: AUTHOR_PING_EVENTS.has(event.key), ...settings.get(event.key) })),
  });
}

async function saveBotSettings(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const nowIso = new Date().toISOString();
  const configUpsert = (key, value) => env.DB.prepare(
    `INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4`
  ).bind(key, value, nowIso, session.displayName || null);

  // Switching the notification server: channel and role ids belong to the old
  // server, so channel targets, role pings and department roles are cleared.
  if (body?.notifyGuildId !== undefined) {
    const guildId = String(body.notifyGuildId || '').trim();
    if (!/^\d{5,25}$/.test(guildId)) return json({ ok: false, error: 'Vyber server.' }, 400);
    const guilds = await fetchBotGuilds(env);
    if (guilds && !guilds.some((guild) => guild.id === guildId)) return json({ ok: false, error: 'Bot na tomhle serveru není — nejdřív ho tam pozvi.' }, 400);
    const config = await loadBotConfig(env);
    if (guildId === notifyGuildId(env, config)) return json({ ok: true, changed: false });
    await env.DB.batch([
      configUpsert('notify_guild_id', guildId),
      env.DB.prepare("DELETE FROM bot_config WHERE key IN ('pingable_roles', 'rank_roles', 'role_sync_error', 'department_divider_role', 'chief_divider_role', 'employee_role', 'suspended_role', 'extra_divider_roles', 'department_channels')"),
      env.DB.prepare("UPDATE bot_settings SET enabled = CASE WHEN target = 'dm' THEN enabled ELSE 0 END, target = CASE WHEN target = 'dm' THEN 'dm' ELSE '' END, mention_role = ''"),
      env.DB.prepare('UPDATE roster_departments SET discord_role_id = NULL, discord_chief_role_id = NULL'),
    ]);
    await logActivity(env, session, 'bot.notify_server', guilds?.find((guild) => guild.id === guildId)?.name || guildId, null);
    return json({ ok: true, changed: true });
  }

  const rows = Array.isArray(body?.settings) ? body.settings : [];
  const statements = [];
  for (const row of rows) {
    const event = BOT_EVENT_BY_KEY.get(String(row?.key || ''));
    if (!event) continue;
    const target = String(row?.target || '').trim();
    const validTarget = /^\d{5,25}$/.test(target) || (event.audience === 'person' && target === 'dm');
    const enabled = Boolean(row?.enabled);
    if (enabled && !validTarget) return json({ ok: false, error: `U „${event.label}“ vyber, kam se to má posílat.` }, 400);
    // A role ping only makes sense in a channel, never in a DM.
    const mentionRole = String(row?.mentionRole || '').trim();
    const storedRole = /^\d{5,25}$/.test(mentionRole) && /^\d{5,25}$/.test(target) ? mentionRole : '';
    statements.push(env.DB.prepare(
      `INSERT INTO bot_settings (event_key, enabled, target, mention_role, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(event_key) DO UPDATE SET enabled = ?2, target = ?3, mention_role = ?4, updated_at = ?5, updated_by_name = ?6`
    ).bind(event.key, enabled ? 1 : 0, validTarget ? target : '', storedRole, nowIso, session.displayName || null));
  }
  for (const [field, key] of [['departmentDividerRole', 'department_divider_role'], ['chiefDividerRole', 'chief_divider_role'], ['employeeRole', 'employee_role'], ['suspendedRole', 'suspended_role']]) {
    if (body?.[field] === undefined) continue;
    const roleId = String(body[field] || '');
    statements.push(/^\d{5,25}$/.test(roleId) ? configUpsert(key, roleId) : env.DB.prepare('DELETE FROM bot_config WHERE key = ?1').bind(key));
  }
  if (typeof body?.nickSync === 'boolean') statements.push(configUpsert('nick_sync', body.nickSync ? '1' : '0'));
  if (typeof body?.roleSync === 'boolean') {
    statements.push(configUpsert('role_sync', body.roleSync ? '1' : '0'));
    if (!body.roleSync && !body.nickSync) statements.push(env.DB.prepare("DELETE FROM bot_config WHERE key = 'role_sync_error'"));
  }
  if (Array.isArray(body?.pingableRoles)) {
    const ids = [...new Set(body.pingableRoles.map(String).filter((id) => /^\d{5,25}$/.test(id)))];
    statements.push(configUpsert('pingable_roles', JSON.stringify(ids)));
  }
  if (Array.isArray(body?.extraDividerRoles)) {
    statements.push(configUpsert('extra_divider_roles', JSON.stringify([...new Set(body.extraDividerRoles.map(String).filter((id) => /^\d{5,25}$/.test(id)))])));
  }
  if (body?.rankRoles && typeof body.rankRoles === 'object') {
    const mapping = Object.fromEntries(Object.entries(body.rankRoles)
      .map(([tag, roleId]) => [String(tag).slice(0, 40), String(roleId || '')])
      .filter(([, roleId]) => /^\d{5,25}$/.test(roleId)));
    statements.push(configUpsert('rank_roles', JSON.stringify(mapping)));
  }
  if (body?.departmentChannels && typeof body.departmentChannels === 'object') {
    const mapping = {};
    for (const [departmentId, channels] of Object.entries(body.departmentChannels)) {
      const own = Object.fromEntries(Object.entries(channels || {}).filter(([key, channelId]) => BOT_EVENT_BY_KEY.has(key) && /^\d{5,25}$/.test(String(channelId))));
      if (Object.keys(own).length) mapping[departmentId] = own;
    }
    statements.push(configUpsert('department_channels', JSON.stringify(mapping)));
  }
  if (body?.departmentChiefRoles && typeof body.departmentChiefRoles === 'object') {
    for (const [departmentId, roleId] of Object.entries(body.departmentChiefRoles)) {
      const value = /^\d{5,25}$/.test(String(roleId || '')) ? String(roleId) : null;
      statements.push(env.DB.prepare('UPDATE roster_departments SET discord_chief_role_id = ?2 WHERE id = ?1').bind(String(departmentId), value));
    }
  }
  if (body?.departmentRoles && typeof body.departmentRoles === 'object') {
    for (const [departmentId, roleId] of Object.entries(body.departmentRoles)) {
      const value = /^\d{5,25}$/.test(String(roleId || '')) ? String(roleId) : null;
      statements.push(env.DB.prepare('UPDATE roster_departments SET discord_role_id = ?2 WHERE id = ?1').bind(String(departmentId), value));
    }
  }
  if (statements.length) await env.DB.batch(statements);
  await logActivity(env, session, 'bot.settings', `${rows.length} událostí`, null);
  return json({ ok: true });
}

async function testBotSetting(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const event = BOT_EVENT_BY_KEY.get(String(body?.key || ''));
  const target = String(body?.target || '').trim();
  if (!event) return json({ ok: false, error: 'Neznámá událost.' }, 400);
  const text = `🔔 Zkušební zpráva z EMS Internal System: „${event.label}“. Takhle ti budou chodit tyhle oznámení.`;
  let sent;
  if (target === 'dm' && event.audience === 'person') sent = await sendDiscordDm(env, session.sub, `<@${session.sub}> ${text}`);
  else if (/^\d{5,25}$/.test(target)) {
    const mentionRole = String(body?.mentionRole || '').trim();
    const roles = /^\d{5,25}$/.test(mentionRole) ? [mentionRole] : [];
    sent = await sendDiscordChannelMessage(env, target, roles.length ? `<@&${roles[0]}> ${text}` : text, [], roles);
  }
  else return json({ ok: false, error: 'Nejdřív vyber, kam se to má posílat.' }, 400);
  if (!sent.ok) return json({ ok: false, error: sent.error }, 502);
  return json({ ok: true, where: target === 'dm' ? 'dm' : 'channel' });
}

// Everyone holding the admin or super admin role, from the bot's member list.
async function adminDiscordIds(env) {
  const members = await fetchAllGuildMembers(env);
  if (!members) return [];
  return members.filter(isPromotionVoterMember).map((member) => String(member.user.id));
}

async function departmentChiefIds(env, departmentIds) {
  if (!env.DB || !departmentIds.length) return [];
  const placeholders = departmentIds.map((_, i) => `?${i + 1}`).join(',');
  const { results } = await env.DB.prepare(
    `SELECT DISTINCT discord_id FROM roster_member_departments WHERE is_chief = 1 AND department_id IN (${placeholders})`
  ).bind(...departmentIds).all();
  return (results || []).map((row) => row.discord_id);
}

// ---------- omluvenky (leave notices) ----------
const LEAVE_MAX_DAYS = 90;

function leaveState(row, today) {
  if (row.cancelled_at) return 'cancelled';
  if (row.ends_on < today) return 'ended';
  if (row.starts_on > today) return 'upcoming';
  return 'active';
}

function leaveJson(row, today, { withReason = true } = {}) {
  return {
    id: row.id, discordId: row.discord_id, memberName: row.member_name || '',
    callsign: row.tag ? `${row.tag}-${row.number}` : null,
    startsOn: row.starts_on, endsOn: row.ends_on, reason: withReason ? (row.reason || '') : '',
    createdAt: row.created_at, acknowledgedAt: row.acknowledged_at || null, acknowledgedByName: row.acknowledged_by_name || null,
    state: leaveState(row, today),
  };
}

async function getLeaves(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const today = pragueDate();
  const { results: mine } = await env.DB.prepare(
    'SELECT * FROM leave_notices WHERE discord_id = ?1 ORDER BY starts_on DESC LIMIT 20'
  ).bind(session.sub).all();
  const myLeaves = (mine || []).map((row) => leaveJson(row, today));
  const activeLeave = myLeaves.find((leave) => leave.state === 'active') || null;
  const nextLeave = myLeaves.filter((leave) => leave.state === 'upcoming').sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0] || null;
  let overview = null;
  if (isAdmin(session)) {
    const { results } = await env.DB.prepare(
      `SELECT l.*, m.tag, m.number FROM leave_notices l LEFT JOIN roster_members m ON m.discord_id = l.discord_id
       WHERE l.ends_on >= ?1 ORDER BY l.starts_on ASC, l.created_at ASC`
    ).bind(addDaysYmd(today, -14)).all();
    const rows = (results || []).map((row) => leaveJson(row, today));
    overview = {
      current: rows.filter((leave) => leave.state === 'active' || leave.state === 'upcoming'),
      recent: rows.filter((leave) => leave.state === 'ended' || leave.state === 'cancelled').reverse(),
      unacknowledged: rows.filter((leave) => (leave.state === 'active' || leave.state === 'upcoming') && !leave.acknowledgedAt).length,
    };
  }
  return json({ ok: true, today, maxDays: LEAVE_MAX_DAYS, myLeaves, activeLeave, nextLeave, overview });
}

async function createLeave(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const startsOn = String(body?.startsOn || '').trim();
  const endsOn = String(body?.endsOn || '').trim();
  const reason = String(body?.reason || '').slice(0, 500).trim();
  if (!isYmd(startsOn) || !isYmd(endsOn)) return json({ ok: false, error: 'Vyplň datum od i do.' }, 400);
  const today = pragueDate();
  if (endsOn < startsOn) return json({ ok: false, error: 'Konec nemůže být dřív než začátek.' }, 400);
  if (startsOn < addDaysYmd(today, -7)) return json({ ok: false, error: 'Zpětně jde omluvenku zadat nejvýš týden.' }, 400);
  if (endsOn < today) return json({ ok: false, error: 'Omluvenka musí trvat aspoň do dneška.' }, 400);
  if (endsOn > addDaysYmd(startsOn, LEAVE_MAX_DAYS - 1)) return json({ ok: false, error: `Jedna omluvenka může trvat nejvýš ${LEAVE_MAX_DAYS} dní.` }, 400);
  const member = await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  if (!member) return json({ ok: false, error: 'Nemáš v seznamu zaměstnanců volačku.' }, 400);
  const overlap = await env.DB.prepare(
    'SELECT starts_on, ends_on FROM leave_notices WHERE discord_id = ?1 AND cancelled_at IS NULL AND starts_on <= ?3 AND ends_on >= ?2'
  ).bind(session.sub, startsOn, endsOn).first();
  if (overlap) return json({ ok: false, error: `V tomhle termínu už máš omluvenku (${czDay(overlap.starts_on)} – ${czDay(overlap.ends_on)}).` }, 400);

  const id = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO leave_notices (id, discord_id, member_name, starts_on, ends_on, reason, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
  ).bind(id, session.sub, member.full_name, startsOn, endsOn, reason || null, new Date().toISOString()).run();
  await logActivity(env, session, 'leave.create', `${member.full_name}: ${startsOn} – ${endsOn}`, null);

  const { results: deptRows } = await env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all();
  const chiefs = await departmentChiefIds(env, (deptRows || []).map((row) => row.department_id));
  const admins = await adminDiscordIds(env);
  const recipients = [...new Set([...chiefs, ...admins])].filter((discordId) => discordId !== session.sub);
  const range = `${czDay(startsOn)} – ${czDay(endsOn)}`;
  for (const discordId of recipients) {
    await notify(env, discordId, 'leave_created', `Nová omluvenka: ${member.full_name} (${member.tag}-${member.number}), ${range}`, admins.includes(discordId) ? 'admin/leaves' : 'staff');
  }
  await botNotify(env, 'leave_created', recipients, `📅 Nová omluvenka: **${member.full_name}** (${member.tag}-${member.number}), ${range}${reason ? `\nDůvod: ${reason}` : ''}\n${siteLink(env, 'admin/leaves')}`);
  return json({ ok: true, id });
}

// The owner ends a leave early ("Jsem zpět") or cancels one that hasn't started.
async function endLeave(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const row = id ? await env.DB.prepare('SELECT * FROM leave_notices WHERE id = ?1').bind(id).first() : null;
  if (!row) return json({ ok: false, error: 'Omluvenka nenalezena.' }, 404);
  if (row.discord_id !== session.sub) return json({ ok: false, error: 'Tohle není tvoje omluvenka.' }, 403);
  const today = pragueDate();
  const current = leaveState(row, today);
  if (current === 'cancelled' || current === 'ended') return json({ ok: false, error: 'Tahle omluvenka už neplatí.' }, 400);
  const nowIso = new Date().toISOString();
  if (current === 'upcoming' || row.starts_on === today) {
    await env.DB.prepare('UPDATE leave_notices SET cancelled_at = ?2 WHERE id = ?1').bind(id, nowIso).run();
  } else {
    await env.DB.prepare('UPDATE leave_notices SET ends_on = ?2 WHERE id = ?1').bind(id, addDaysYmd(today, -1)).run();
  }
  await logActivity(env, session, current === 'upcoming' ? 'leave.cancel' : 'leave.end', `${row.member_name || session.sub}: ${row.starts_on} – ${row.ends_on}`, null);
  return json({ ok: true });
}

async function acknowledgeLeave(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const row = id ? await env.DB.prepare('SELECT * FROM leave_notices WHERE id = ?1').bind(id).first() : null;
  if (!row) return json({ ok: false, error: 'Omluvenka nenalezena.' }, 404);
  const updated = await env.DB.prepare('UPDATE leave_notices SET acknowledged_at = ?2, acknowledged_by_id = ?3, acknowledged_by_name = ?4 WHERE id = ?1 AND acknowledged_at IS NULL')
    .bind(id, new Date().toISOString(), session.sub, session.displayName || null).run();
  if (!updated?.meta?.changes) return json({ ok: false, error: 'Tuhle omluvenku už někdo přijal.' }, 409);
  const range = `${czDay(row.starts_on)} – ${czDay(row.ends_on)}`;
  await notify(env, row.discord_id, 'leave_acknowledged', `Tvoje omluvenka ${range} byla přijata (${session.displayName || 'správce'}).`, 'leave');
  await botNotify(env, 'leave_acknowledged', [row.discord_id], `✅ Tvoje omluvenka ${range} byla přijata (${session.displayName || 'správce'}).`);
  await logActivity(env, session, 'leave.acknowledge', `${row.member_name || row.discord_id}: ${row.starts_on} – ${row.ends_on}`, null);
  return json({ ok: true });
}

// discord_id → last day of their leave running today.
async function activeLeaveMap(env, today = pragueDate()) {
  const { results } = await env.DB.prepare(
    'SELECT discord_id, MAX(ends_on) AS ends_on FROM leave_notices WHERE cancelled_at IS NULL AND starts_on <= ?1 AND ends_on >= ?1 GROUP BY discord_id'
  ).bind(today).all();
  return new Map((results || []).map((row) => [row.discord_id, row.ends_on]));
}

// ---------- disciplinární záznamy (admin-only) ----------
const DISCIPLINE_KINDS = { note: 'Poznámka', reprimand: 'Napomenutí', warning: 'Písemné varování', commendation: 'Pochvala' };
const emptyDisciplineCounts = () => ({ note: 0, reprimand: 0, warning: 0, commendation: 0, suspension: 0 });

async function disciplineCounts(env, discordIds = null) {
  const { results } = await env.DB.prepare(
    'SELECT discord_id, kind, COUNT(*) AS n FROM discipline_records WHERE revoked_at IS NULL GROUP BY discord_id, kind'
  ).all();
  const counts = new Map();
  for (const row of (results || [])) {
    if (discordIds && !discordIds.has(row.discord_id)) continue;
    if (!counts.has(row.discord_id)) counts.set(row.discord_id, emptyDisciplineCounts());
    counts.get(row.discord_id)[row.kind] = row.n;
  }
  return counts;
}

async function getDisciplineRecords(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const discordId = String(new URL(request.url).searchParams.get('discordId') || '').trim();
  if (!discordId) return json({ ok: false, error: 'Chybí člověk.' }, 400);
  const [{ results }, { results: suspensions }] = await Promise.all([
    env.DB.prepare('SELECT * FROM discipline_records WHERE discord_id = ?1 ORDER BY created_at DESC').bind(discordId).all(),
    env.DB.prepare('SELECT * FROM suspensions WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 20').bind(discordId).all().catch(() => ({ results: [] })),
  ]);
  return json({
    ok: true,
    kinds: DISCIPLINE_KINDS,
    suspensions: (suspensions || []).map(suspensionJson),
    suspensionMaxDays: SUSPENSION_MAX_DAYS,
    records: (results || []).map((row) => ({
      id: row.id, kind: row.kind, kindLabel: RECORD_KINDS[row.kind] || row.kind, reason: row.reason,
      createdByName: row.created_by_name || '', createdAt: row.created_at,
      revokedAt: row.revoked_at || null, revokedByName: row.revoked_by_name || null,
    })),
  });
}

async function createDisciplineRecord(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const kind = String(body?.kind || '').trim();
  const reason = String(body?.reason || '').slice(0, 1500).trim();
  if (!discordId || !DISCIPLINE_KINDS[kind] || !reason) return json({ ok: false, error: 'Vyber typ záznamu a napiš důvod.' }, 400);
  if (discordId === session.sub) return json({ ok: false, error: 'Sám sobě záznam dát nemůžeš.' }, 400);
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(discordId).first();
  if (!member) return json({ ok: false, error: 'Tenhle člověk není v seznamu zaměstnanců.' }, 404);
  const id = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO discipline_records (id, discord_id, member_name, kind, reason, created_by_id, created_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)'
  ).bind(id, discordId, member.full_name, kind, reason, session.sub, session.displayName || null, new Date().toISOString()).run();
  await logActivity(env, session, 'discipline.create', `${member.full_name}: ${DISCIPLINE_KINDS[kind]}`, null);
  return json({ ok: true, id });
}

async function revokeDisciplineRecord(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const row = id ? await env.DB.prepare('SELECT member_name, kind FROM discipline_records WHERE id = ?1').bind(id).first() : null;
  if (!row) return json({ ok: false, error: 'Záznam nenalezen.' }, 404);
  const updated = await env.DB.prepare('UPDATE discipline_records SET revoked_at = ?2, revoked_by_id = ?3, revoked_by_name = ?4 WHERE id = ?1 AND revoked_at IS NULL')
    .bind(id, new Date().toISOString(), session.sub, session.displayName || null).run();
  if (!updated?.meta?.changes) return json({ ok: false, error: 'Tenhle záznam už neplatí.' }, 400);
  await logActivity(env, session, 'discipline.revoke', `${row.member_name || ''}: ${RECORD_KINDS[row.kind] || row.kind}`, null);
  return json({ ok: true });
}

// ---------- suspendace ----------
// An admin locks a member out of the web for a few days (or until lifted). While
// suspended, the person still logs in through Discord but only gets a page with
// the reason, the end and one appeal to the leadership. Suspensions also count
// as absence (attendance, activity checks), take the person out of open
// promotion votes, leave a "Suspendace" disciplinary record and, if set up,
// give a Discord role and a DM from the bot.
const SUSPENSION_MAX_DAYS = 90;
const SUSPENSION_REASON_MAX = 1500;
const RECORD_KINDS = { ...DISCIPLINE_KINDS, suspension: 'Suspendace' };

// Checked on every request, so cached briefly per isolate (a lift or a new
// suspension done here clears it at once; other isolates catch up in 20 s).
const suspensionCaches = new WeakMap(); // per database: discordId → { at, row }
const SUSPENSION_CACHE_MS = 20000;
function suspensionCacheOf(env) {
  if (!suspensionCaches.has(env.DB)) suspensionCaches.set(env.DB, new Map());
  return suspensionCaches.get(env.DB);
}
const activeSuspensionSql = 'SELECT * FROM suspensions WHERE discord_id = ?1 AND lifted_at IS NULL AND starts_at <= ?2 AND (ends_at IS NULL OR ends_at > ?2) ORDER BY created_at DESC LIMIT 1';

async function activeSuspension(env, discordId) {
  if (!env.DB || !discordId) return null;
  const suspensionCache = suspensionCacheOf(env);
  const cached = suspensionCache.get(discordId);
  const nowIso = new Date().toISOString();
  if (cached && Date.now() - cached.at < SUSPENSION_CACHE_MS) {
    const row = cached.row;
    return row && (!row.ends_at || row.ends_at > nowIso) ? row : null;
  }
  let row = null;
  try {
    row = await env.DB.prepare(activeSuspensionSql).bind(discordId, nowIso).first();
  } catch { /* table missing before the migration — nobody is suspended */ }
  suspensionCache.set(discordId, { at: Date.now(), row: row || null });
  if (suspensionCache.size > 2000) suspensionCache.clear();
  return row || null;
}

// everyone suspended at some point between two moments (for leave-like checks)
async function suspendedBetween(env, fromIso, toIso) {
  try {
    const { results } = await env.DB.prepare(
      `SELECT DISTINCT discord_id FROM suspensions
       WHERE starts_at <= ?2 AND (ends_at IS NULL OR ends_at >= ?1) AND (lifted_at IS NULL OR lifted_at >= ?1)`
    ).bind(fromIso, toIso).all();
    return new Set((results || []).map((row) => row.discord_id));
  } catch {
    return new Set();
  }
}

const suspensionEndText = (row) => (row.ends_at ? `do ${czDateTime(row.ends_at)}` : 'dokud ji vedení nezruší');

function suspensionJson(row) {
  return {
    id: row.id, discordId: row.discord_id, name: row.member_name || '', reason: row.reason,
    startsAt: row.starts_at, endsAt: row.ends_at || null, createdByName: row.created_by_name || '', createdAt: row.created_at,
    liftedAt: row.lifted_at || null, liftedByName: row.lifted_by_name || null, liftNote: row.lift_note || null,
    appealed: Boolean(row.appeal_thread_id),
    active: !row.lifted_at && row.starts_at <= new Date().toISOString() && (!row.ends_at || row.ends_at > new Date().toISOString()),
  };
}

// the "Suspendován" role on the notification server, if one is set
async function setSuspendedRole(env, discordId, add) {
  if (!botToken(env)) return false;
  const config = await loadBotConfig(env);
  if (!/^\d{5,25}$/.test(config.suspendedRole || '')) return false;
  const result = await changeMemberRole(env, notifyGuildId(env, config), discordId, config.suspendedRole, add);
  if (!result.ok) console.error('suspended role change failed:', result.error);
  return result.ok;
}

// an admin who is suspended stops counting in promotion votes that are still open
async function dropSuspendedVoter(env, discordId) {
  const { results } = await env.DB.prepare(
    "SELECT v.request_id FROM promotion_votes v JOIN promotion_requests r ON r.id = v.request_id WHERE r.status = 'pending' AND v.voter_id = ?1 AND v.vote IS NULL"
  ).bind(discordId).all();
  for (const row of (results || [])) {
    await env.DB.prepare('DELETE FROM promotion_votes WHERE request_id = ?1 AND voter_id = ?2 AND vote IS NULL').bind(row.request_id, discordId).run();
    await closePromotionVoteIfComplete(env, row.request_id);
  }
}

async function listSuspensions(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const { results } = await env.DB.prepare('SELECT * FROM suspensions ORDER BY created_at DESC LIMIT 100').all();
  return json({ ok: true, maxDays: SUSPENSION_MAX_DAYS, suspensions: (results || []).map(suspensionJson) });
}

async function createSuspension(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readBody(request);
  const discordId = String(body?.discordId || '').trim();
  const reason = String(body?.reason || '').slice(0, SUSPENSION_REASON_MAX).trim();
  const days = body?.days === null || body?.days === undefined || body?.days === '' ? null : Number(body.days);
  if (!discordId) return json({ ok: false, error: 'Chybí člověk.' }, 400);
  if (reason.length < 3) return json({ ok: false, error: 'Napiš důvod suspendace.' }, 400);
  if (days !== null && (!Number.isInteger(days) || days < 1 || days > SUSPENSION_MAX_DAYS)) return json({ ok: false, error: `Délka musí být 1 až ${SUSPENSION_MAX_DAYS} dní, nebo „dokud ji vedení nezruší“.` }, 400);
  if (discordId === session.sub) return json({ ok: false, error: 'Sám sebe suspendovat nemůžeš.' }, 400);
  const member = await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1').bind(discordId).first();
  if (!member) return json({ ok: false, error: 'Tenhle člověk není v seznamu zaměstnanců.' }, 404);
  const live = await fetchLiveGuildMember(env, discordId);
  if (live.status === 'ok' && (live.member.roles || []).map(String).includes(SUPER_ADMIN_ROLE)) return json({ ok: false, error: 'Super admina suspendovat nejde.' }, 400);
  if (await env.DB.prepare(activeSuspensionSql).bind(discordId, new Date().toISOString()).first()) {
    return json({ ok: false, error: 'Tenhle člověk už suspendaci má. Nejdřív ji zruš, pak dej novou.' }, 400);
  }
  const now = new Date();
  const nowIso = now.toISOString();
  const endsAt = days === null ? null : new Date(now.getTime() + days * 86400e3).toISOString();
  const id = crypto.randomUUID();
  const disciplineId = crypto.randomUUID();
  const lengthText = days === null ? 'do odvolání vedením' : `na ${czechCountWorker(days, 'den', 'dny', 'dní')}`;
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO suspensions (id, discord_id, member_name, reason, starts_at, ends_at, created_by_id, created_by_name, created_at, discipline_id)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?5, ?9)`
    ).bind(id, discordId, member.full_name, reason, nowIso, endsAt, session.sub, session.displayName || null, disciplineId),
    env.DB.prepare(
      'INSERT INTO discipline_records (id, discord_id, member_name, kind, reason, created_by_id, created_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)'
    ).bind(disciplineId, discordId, member.full_name, 'suspension', `Suspendace ${lengthText}: ${reason}`, session.sub, session.displayName || null, nowIso),
  ]);
  suspensionCacheOf(env).delete(discordId);
  await dropSuspendedVoter(env, discordId);
  const roleApplied = await setSuspendedRole(env, discordId, true);
  if (roleApplied) await env.DB.prepare('UPDATE suspensions SET role_applied = 1 WHERE id = ?1').bind(id).run();
  await botNotify(env, 'suspension', [discordId],
    `⛔ Dostal/a jsi **suspendaci** ${endsAt ? `do ${czDateTime(endsAt)}` : 'do odvolání vedením'}. Do té doby se nedostaneš na web EMS.\n**Důvod:** ${reason}\nOdvolat se můžeš po přihlášení na webu: ${siteLink(env, 'home')}`);
  await logActivity(env, session, 'suspension.create', `${member.full_name}: ${lengthText}`, { id });
  return json({ ok: true, id, endsAt });
}

async function liftSuspension(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM suspensions WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Suspendace nenalezena.' }, 404);
  const note = String(body?.note || '').slice(0, 500).trim();
  const nowIso = new Date().toISOString();
  const updated = await env.DB.prepare(
    'UPDATE suspensions SET lifted_at = ?2, lifted_by_id = ?3, lifted_by_name = ?4, lift_note = ?5, ended_at = COALESCE(ended_at, ?2) WHERE id = ?1 AND lifted_at IS NULL AND (ends_at IS NULL OR ends_at > ?2)'
  ).bind(row.id, nowIso, session.sub, session.displayName || null, note || null).run();
  if (!updated?.meta?.changes) return json({ ok: false, error: 'Tahle suspendace už neplatí.' }, 400);
  suspensionCacheOf(env).delete(row.discord_id);
  if (row.role_applied) await setSuspendedRole(env, row.discord_id, false);
  await botNotify(env, 'suspension', [row.discord_id], `✅ Tvoje **suspendace byla zrušena**. Na web EMS se zase dostaneš.${note ? `\n${note}` : ''}\n${siteLink(env, 'home')}`);
  await logActivity(env, session, 'suspension.lift', row.member_name || row.discord_id, { id: row.id });
  return json({ ok: true });
}

// hourly: suspensions whose time ran out — take the role back, tell the person
async function endExpiredSuspensions(env, now = new Date()) {
  const nowIso = now.toISOString();
  let rows = [];
  try {
    ({ results: rows } = await env.DB.prepare('SELECT * FROM suspensions WHERE ended_at IS NULL AND lifted_at IS NULL AND ends_at IS NOT NULL AND ends_at <= ?1 LIMIT 20').bind(nowIso).all());
  } catch { return; }
  for (const row of (rows || [])) {
    const claimed = await env.DB.prepare('UPDATE suspensions SET ended_at = ?2 WHERE id = ?1 AND ended_at IS NULL').bind(row.id, nowIso).run();
    if (!claimed?.meta?.changes) continue;
    suspensionCacheOf(env).delete(row.discord_id);
    if (row.role_applied) await setSuspendedRole(env, row.discord_id, false);
    await botNotify(env, 'suspension', [row.discord_id], `✅ Tvoje **suspendace skončila**. Na web EMS se zase dostaneš: ${siteLink(env, 'home')}`);
  }
}

// What a suspended person sees instead of the web (any page they open).
function suspendedPageHtml(row, { sent = false, error = '' } = {}) {
  const appealed = Boolean(row.appeal_thread_id);
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Suspendace</title><link rel="stylesheet" href="/contract.css"></head>
<body class="ct-public"><main class="ct-shell">
  <div class="ct-banner bad"><span aria-hidden="true">⛔</span><div><b>Máš suspendaci ${escapeHtml(suspensionEndText(row))}</b><p>Do té doby se na web EMS nedostaneš.</p></div></div>
  <section class="ct-signform">
    <p><b>Důvod:</b> ${escapeHtml(row.reason)}</p>
    <p><b>Udělil/a:</b> ${escapeHtml(row.created_by_name || 'vedení')} · ${escapeHtml(czDateTime(row.created_at))}</p>
  </section>
  <section class="ct-signform">
    ${sent ? '<p class="ct-verified">Odvolání jsme předali vedení. Odpověď ti přijde na Discord.</p>' : appealed
      ? '<p>Odvolání už jsi poslal/a. Vedení ti odpoví na Discordu.</p>'
      : `<form method="post" action="/suspendace/odvolani" class="ct-appeal">
          <label for="appeal"><b>Odvolání</b><span>Napiš vedení, proč by suspendace měla skončit dřív. Poslat jde jen jednou, odpověď ti přijde na Discord.</span></label>
          ${error ? `<p class="ct-error">${escapeHtml(error)}</p>` : ''}
          <textarea id="appeal" name="text" rows="6" maxlength="3000" required minlength="10"></textarea>
          <button type="submit">Poslat odvolání</button>
        </form>`}
  </section>
  <form method="post" action="/auth/logout" class="ct-logout"><button type="submit">Odhlásit se</button></form>
</main></body></html>`;
}

// The single appeal: a new thread in "Zpráva vedení" on the person's behalf.
async function appealSuspension(request, env, session, row) {
  const url = new URL(request.url);
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  const origin = request.headers.get('Origin');
  if (fetchSite ? !['same-origin', 'none'].includes(fetchSite) : Boolean(origin && origin !== 'null' && origin !== url.origin)) {
    return new Response('Forbidden', { status: 403, headers: securityHeaders('text/plain; charset=utf-8') });
  }
  if (row.appeal_thread_id) return htmlPage(suspendedPageHtml(row), 403);
  const form = await request.formData().catch(() => null);
  const text = String(form?.get('text') || '').slice(0, 3000).trim();
  if (text.length < 10) return htmlPage(suspendedPageHtml(row, { error: 'Napiš aspoň pár vět.' }), 400);
  const threadId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const claimed = await env.DB.prepare('UPDATE suspensions SET appeal_thread_id = ?2 WHERE id = ?1 AND appeal_thread_id IS NULL').bind(row.id, threadId).run();
  if (!claimed?.meta?.changes) return htmlPage(suspendedPageHtml({ ...row, appeal_thread_id: 'x' }), 403);
  const name = row.member_name || session.displayName || 'Neznámý člen';
  const subject = `Odvolání proti suspendaci — ${name}`.slice(0, 120);
  const message = `${text}\n\n— Suspendace ${suspensionEndText(row)}, udělil/a ${row.created_by_name || 'vedení'}. Důvod: ${row.reason}`;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO leadership_threads (id, author_id, author_name, subject, status, author_unread, created_at, updated_at, anonymous, author_key, department_id) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, ?6, 0, NULL, NULL)')
      .bind(threadId, session.sub, name, subject, 'open', nowIso),
    env.DB.prepare('INSERT INTO leadership_messages (id, thread_id, sender_id, sender_name, from_leadership, body, created_at) VALUES (?1, ?2, ?3, ?4, 0, ?5, ?6)')
      .bind(crypto.randomUUID(), threadId, session.sub, name, message, nowIso),
  ]);
  suspensionCacheOf(env).delete(row.discord_id);
  await tellLeadership(env, session, threadId, `⛔ **${name}** se odvolává proti suspendaci.`, `${name} se odvolává proti suspendaci.`);
  await logActivity(env, session, 'suspension.appeal', name, { id: row.id });
  return htmlPage(suspendedPageHtml({ ...row, appeal_thread_id: threadId }, { sent: true }), 200);
}

// ---------- kalendář akcí ----------
async function managedDepartmentIds(env, session) {
  if (session.viewAs) return new Set((await myMemberships(env, session)).filter((row) => row.is_chief).map((row) => row.department_id));
  const { results } = await env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1 AND is_chief = 1').bind(session.sub).all();
  return new Set((results || []).map((row) => row.department_id));
}

function parseEventTime(value) {
  const date = new Date(String(value || ''));
  return Number.isNaN(date.getTime()) ? null : date;
}

async function getCalendar(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const url = new URL(request.url);
  const nowIso = new Date().toISOString();
  const from = parseEventTime(url.searchParams.get('from'));
  const to = parseEventTime(url.searchParams.get('to'));
  const [departments, myDeptRows, managed, viewer] = await Promise.all([
    loadRosterDepartments(env),
    env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all(),
    managedDepartmentIds(env, session),
    announcementViewer(env, session),
  ]);
  const myDepts = new Set((myDeptRows.results || []).map((row) => row.department_id));
  const deptName = new Map(departments.map((department) => [department.id, department.name]));
  const admin = isAdmin(session);

  const [rangeRows, upcomingRows] = await Promise.all([
    from && to
      ? env.DB.prepare('SELECT * FROM calendar_events WHERE starts_at >= ?1 AND starts_at < ?2 ORDER BY starts_at ASC').bind(from.toISOString(), to.toISOString()).all()
      : { results: [] },
    env.DB.prepare('SELECT * FROM calendar_events WHERE COALESCE(ends_at, starts_at) >= ?1 ORDER BY starts_at ASC LIMIT 5').bind(nowIso).all(),
  ]);
  // An event limited to picked roles/people is hidden from everyone else;
  // admins (and whoever may edit it) still see it, marked as limited.
  const canManageEvent = (row) => admin || row.created_by_id === session.sub || (row.department_id && managed.has(row.department_id));
  const visible = (row) => announcementVisibleTo(row, viewer) || canManageEvent(row);
  const rangeVisible = (rangeRows.results || []).filter(visible);
  const upcomingVisible = (upcomingRows.results || []).filter((row) => announcementVisibleTo(row, viewer));
  const rows = new Map([...rangeVisible, ...upcomingVisible].map((row) => [row.id, row]));
  const ids = [...rows.keys()];
  const signups = new Map(ids.map((id) => [id, []]));
  const myExcuses = new Map();
  if (ids.length) {
    const placeholdersEx = ids.map((_, i) => `?${i + 2}`).join(',');
    const { results: excuseRows } = await env.DB.prepare(`SELECT event_id, reason, late FROM calendar_excuses WHERE discord_id = ?1 AND event_id IN (${placeholdersEx})`).bind(session.sub, ...ids).all();
    for (const row of (excuseRows || [])) myExcuses.set(row.event_id, { reason: row.reason, late: Boolean(row.late) });
  }
  if (ids.length) {
    const placeholders = ids.map((_, i) => `?${i + 1}`).join(',');
    const { results } = await env.DB.prepare(`SELECT event_id, discord_id, member_name FROM calendar_signups WHERE event_id IN (${placeholders}) ORDER BY created_at ASC`).bind(...ids).all();
    for (const row of (results || [])) signups.get(row.event_id)?.push({ id: row.discord_id, name: row.member_name || '' });
  }
  const agendaCounts = new Map();
  const agendaIds = ids.filter((id) => rows.get(id)?.agenda);
  if (agendaIds.length) {
    const placeholders = agendaIds.map((_, i) => `?${i + 1}`).join(',');
    const { results } = await env.DB.prepare(`SELECT event_id, COUNT(*) AS n FROM event_agenda_items WHERE event_id IN (${placeholders}) GROUP BY event_id`).bind(...agendaIds).all();
    for (const row of results || []) agendaCounts.set(row.event_id, row.n);
  }
  const shape = (row) => {
    const list = signups.get(row.id) || [];
    const past = (row.ends_at || row.starts_at) < nowIso;
    const invited = announcementVisibleTo(row, viewer);
    const allowed = invited && (!row.department_id || admin || myDepts.has(row.department_id));
    let pick = null;
    try { pick = row.audience_pick ? JSON.parse(row.audience_pick) : null; } catch { pick = null; }
    return {
      id: row.id, title: row.title, description: row.description || '', location: row.location || '',
      startsAt: row.starts_at, endsAt: row.ends_at || null,
      departmentId: row.department_id || null, departmentName: row.department_id ? (deptName.get(row.department_id) || row.department_id) : null,
      capacity: row.capacity || null, createdByName: row.created_by_name || '',
      signups: list, signedUp: list.some((item) => item.id === session.sub),
      canSignUp: allowed && !past && (!row.capacity || list.length < row.capacity),
      canEdit: canManageEvent(row),
      audienceLabel: row.audience ? (row.audience_label || 'vybrané') : null,
      invited,
      audiencePick: canManageEvent(row) ? pick : null,
      mandatory: Boolean(row.mandatory),
      mustAttend: Boolean(row.mandatory) && invited && (!row.department_id || myDepts.has(row.department_id)),
      myExcuse: myExcuses.get(row.id) || null,
      canTakeAttendance: Boolean(row.mandatory) && row.created_by_id === session.sub && row.starts_at <= nowIso,
      agenda: Boolean(row.agenda),
      canAgenda: Boolean(row.agenda) && (admin || row.created_by_id === session.sub),
      agendaCount: Boolean(row.agenda) && (admin || row.created_by_id === session.sub) ? (agendaCounts.get(row.id) || 0) : 0,
      attendanceTaken: Boolean(row.attendance_taken_at),
      past,
    };
  };
  return json({
    ok: true,
    events: rangeVisible.map((row) => shape(row)),
    upcoming: upcomingVisible.map((row) => shape(row)),
    canCreate: admin || managed.size > 0,
    createDepartments: admin
      ? departments.map((department) => ({ id: department.id, name: department.name }))
      : departments.filter((department) => managed.has(department.id)).map((department) => ({ id: department.id, name: department.name })),
    canCreateHospitalWide: admin,
  });
}

// ---------- agenda u události (porady) ----------
// Only leadership and the event's creator see it and add points; points are
// "k projednání" or "na vědomí", ordered, ticked off with an outcome during
// the meeting; whatever wasn't discussed moves on to another meeting.
const AGENDA_KINDS = { discuss: 'K projednání', info: 'Na vědomí' };
async function eventAgendaRoute(request, env, session, url) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const method = request.method;
  const body = method === 'GET' ? {} : await request.json().catch(() => ({}));
  const nowIso = new Date().toISOString();
  const canAgenda = (event) => event && event.agenda && (isAdmin(session) || event.created_by_id === session.sub);
  const loadEvent = (id) => env.DB.prepare('SELECT * FROM calendar_events WHERE id = ?1').bind(String(id || '')).first();
  const loadItem = async (id) => {
    const item = await env.DB.prepare('SELECT * FROM event_agenda_items WHERE id = ?1').bind(String(id || '')).first();
    return item ? { item, event: await loadEvent(item.event_id) } : {};
  };
  const denied = () => json({ ok: false, error: 'Agendu vidí jen vedení a ten, kdo akci založil.' }, 403);
  const itemView = (row) => ({ id: row.id, kind: row.kind, title: row.title, description: row.description || '', authorName: row.author_name || '', done: Boolean(row.done), outcome: row.outcome || '', doneBy: row.done_by_name || '', movedFrom: row.moved_from_title || '', createdAt: row.created_at });

  if (url.pathname === '/api/calendar/agenda' && method === 'GET') {
    const event = await loadEvent(url.searchParams.get('eventId'));
    if (!canAgenda(event)) return denied();
    const [{ results }, { results: targets }] = await Promise.all([
      env.DB.prepare('SELECT * FROM event_agenda_items WHERE event_id = ?1 ORDER BY position ASC, created_at ASC').bind(event.id).all(),
      // other meetings with an agenda this person may edit (for moving points)
      env.DB.prepare('SELECT id, title, starts_at, created_by_id FROM calendar_events WHERE agenda = 1 AND id != ?1 AND starts_at >= ?2 ORDER BY starts_at ASC LIMIT 20').bind(event.id, new Date(Date.now() - 86400e3).toISOString()).all(),
    ]);
    return json({
      ok: true, event: { id: event.id, title: event.title, startsAt: event.starts_at, past: (event.ends_at || event.starts_at) < nowIso },
      items: (results || []).map(itemView), kinds: AGENDA_KINDS,
      moveTargets: (targets || []).filter((row) => isAdmin(session) || row.created_by_id === session.sub).map((row) => ({ id: row.id, title: row.title, startsAt: row.starts_at })),
    });
  }
  if (url.pathname === '/api/calendar/agenda' && method === 'POST') {
    const title = String(body.title || '').replace(/\s+/g, ' ').slice(0, 200).trim();
    const description = String(body.description || '').slice(0, 3000).trim() || null;
    const kind = AGENDA_KINDS[body.kind] ? body.kind : 'discuss';
    if (title.length < 2) return json({ ok: false, error: 'Napiš, o čem bod je.' }, 400);
    if (body.id) {
      const { item, event } = await loadItem(body.id);
      if (!item) return json({ ok: false, error: 'Bod nenalezen.' }, 404);
      if (!canAgenda(event)) return denied();
      await env.DB.prepare('UPDATE event_agenda_items SET title = ?2, description = ?3, kind = ?4, updated_at = ?5 WHERE id = ?1').bind(item.id, title, description, kind, nowIso).run();
      return json({ ok: true, id: item.id });
    }
    const event = await loadEvent(body.eventId);
    if (!canAgenda(event)) return denied();
    const last = await env.DB.prepare('SELECT COALESCE(MAX(position), 0) AS n FROM event_agenda_items WHERE event_id = ?1').bind(event.id).first();
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO event_agenda_items (id, event_id, position, kind, title, description, author_id, author_name, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)')
      .bind(id, event.id, (last?.n || 0) + 1, kind, title, description, session.sub, session.displayName || null, nowIso).run();
    return json({ ok: true, id });
  }
  if (url.pathname === '/api/calendar/agenda' && method === 'DELETE') {
    const { item, event } = await loadItem(body.id);
    if (!item) return json({ ok: false, error: 'Bod nenalezen.' }, 404);
    if (!canAgenda(event)) return denied();
    await env.DB.prepare('DELETE FROM event_agenda_items WHERE id = ?1').bind(item.id).run();
    return json({ ok: true });
  }
  if (url.pathname === '/api/calendar/agenda/done' && method === 'POST') {
    const { item, event } = await loadItem(body.id);
    if (!item) return json({ ok: false, error: 'Bod nenalezen.' }, 404);
    if (!canAgenda(event)) return denied();
    const done = body.done !== false;
    await env.DB.prepare('UPDATE event_agenda_items SET done = ?2, outcome = ?3, done_by_name = ?4, updated_at = ?5 WHERE id = ?1')
      .bind(item.id, done ? 1 : 0, String(body.outcome ?? item.outcome ?? '').slice(0, 3000).trim() || null, done ? (session.displayName || null) : null, nowIso).run();
    return json({ ok: true });
  }
  if (url.pathname === '/api/calendar/agenda/order' && method === 'POST') {
    const event = await loadEvent(body.eventId);
    if (!canAgenda(event)) return denied();
    const ids = Array.isArray(body.ids) ? body.ids.map(String).slice(0, 200) : [];
    await env.DB.batch(ids.map((id, index) => env.DB.prepare('UPDATE event_agenda_items SET position = ?3 WHERE id = ?1 AND event_id = ?2').bind(id, event.id, index + 1)));
    return json({ ok: true });
  }
  // undiscussed points move on to another meeting (with a note where they came from)
  if (url.pathname === '/api/calendar/agenda/move' && method === 'POST') {
    const [from, to] = await Promise.all([loadEvent(body.eventId), loadEvent(body.toEventId)]);
    if (!canAgenda(from) || !canAgenda(to)) return json({ ok: false, error: 'Body jde přesunout jen na jinou poradu s agendou, kterou můžeš upravovat.' }, 403);
    const { results } = await env.DB.prepare('SELECT id FROM event_agenda_items WHERE event_id = ?1 AND done = 0 ORDER BY position ASC').bind(from.id).all();
    if (!(results || []).length) return json({ ok: false, error: 'Žádné neprobrané body k přesunu.' }, 400);
    const last = await env.DB.prepare('SELECT COALESCE(MAX(position), 0) AS n FROM event_agenda_items WHERE event_id = ?1').bind(to.id).first();
    await env.DB.batch(results.map((row, index) => env.DB.prepare('UPDATE event_agenda_items SET event_id = ?2, position = ?3, moved_from_title = ?4, updated_at = ?5 WHERE id = ?1')
      .bind(row.id, to.id, (last?.n || 0) + index + 1, from.title, nowIso)));
    await logActivity(env, session, 'calendar.agenda_move', `${from.title} → ${to.title}`, { from: from.id, to: to.id, count: results.length });
    return json({ ok: true, moved: results.length });
  }
  return json({ ok: false, error: 'Neznámý požadavek.' }, 404);
}

async function saveCalendarEvent(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const title = String(body?.title || '').slice(0, 120).trim();
  const description = String(body?.description || '').slice(0, 3000).trim();
  const location = String(body?.location || '').slice(0, 120).trim();
  const departmentId = String(body?.departmentId || '').trim() || null;
  const startsAt = parseEventTime(body?.startsAt);
  const endsAt = body?.endsAt ? parseEventTime(body.endsAt) : null;
  const capacity = body?.capacity ? Number(body.capacity) : null;
  const mandatory = body?.mandatory === true ? 1 : 0;
  const agenda = body?.agenda === true ? 1 : 0;
  if (!title || !startsAt) return json({ ok: false, error: 'Vyplň název a začátek akce.' }, 400);
  if (body?.endsAt && !endsAt) return json({ ok: false, error: 'Neplatný konec akce.' }, 400);
  if (endsAt && endsAt <= startsAt) return json({ ok: false, error: 'Konec musí být až po začátku.' }, 400);
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 500)) return json({ ok: false, error: 'Kapacita musí být celé číslo 1–500.' }, 400);

  const admin = isAdmin(session);
  const managed = await managedDepartmentIds(env, session);
  const canUseDepartment = (deptId) => admin || (deptId && managed.has(deptId));
  if (!canUseDepartment(departmentId)) {
    return json({ ok: false, error: departmentId ? 'Akce můžeš vytvářet jen pro oddělení, kde jsi Chief.' : 'Akci pro celou nemocnici může vytvořit jen správce.' }, 403);
  }
  let department = null;
  if (departmentId) {
    department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
    if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 400);
  }
  const ping = await resolveAuthorPing(env, session, body?.discordPing);
  if (ping?.error) return json({ ok: false, error: ping.error }, 403);
  // the picked roles/people also limit who sees the event and may sign up
  const target = ping ? await announcementAudience(env, ping) : null;
  const pick = ping && (ping.roles.length || ping.users.length || ping.everyone) ? JSON.stringify({ roles: ping.roles, users: ping.users, everyone: ping.everyone }) : null;
  const nowIso = new Date().toISOString();
  const eventLine = `**${title}** — ${czDateTime(startsAt.toISOString())}${location ? `, ${location}` : ''}${department ? ` (${department.name})` : ''}`;

  if (id) {
    const existing = await env.DB.prepare('SELECT * FROM calendar_events WHERE id = ?1').bind(id).first();
    if (!existing) return json({ ok: false, error: 'Akce nenalezena.' }, 404);
    const canEdit = admin || existing.created_by_id === session.sub || (existing.department_id && managed.has(existing.department_id));
    if (!canEdit) return json({ ok: false, error: 'Tuhle akci upravit nemůžeš.' }, 403);
    const moved = existing.starts_at !== startsAt.toISOString();
    await env.DB.prepare(
      `UPDATE calendar_events SET title = ?2, description = ?3, location = ?4, starts_at = ?5, ends_at = ?6, department_id = ?7, capacity = ?8${moved ? ', reminded_at = NULL' : ''} WHERE id = ?1`
    ).bind(id, title, description || null, location || null, startsAt.toISOString(), endsAt ? endsAt.toISOString() : null, departmentId, capacity).run();
    // no picks sent (the form couldn't load them) → keep who it's for
    await env.DB.prepare('UPDATE calendar_events SET mandatory = ?2 WHERE id = ?1').bind(id, mandatory).run();
    if ('agenda' in (body || {})) await env.DB.prepare('UPDATE calendar_events SET agenda = ?2 WHERE id = ?1').bind(id, agenda).run();
    if (ping) {
      await env.DB.prepare('UPDATE calendar_events SET audience = ?2, audience_label = ?3, audience_pick = ?4 WHERE id = ?1')
        .bind(id, target ? JSON.stringify(target.audience) : null, target ? target.label : null, pick).run();
    }
    await logActivity(env, session, 'calendar.update', title, { id });
    // Editing never pings again unless the author asked to announce the change.
    if (ping?.send) await botNotify(env, 'event_created', [], `✏️ Změna akce: ${eventLine}${target ? ` (jen pro ${target.label})` : ''}\n${siteLink(env, `calendar/${id}`)}`, null, ping, null, departmentId);
    return json({ ok: true, id });
  }

  const newId = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO calendar_events (id, title, description, location, starts_at, ends_at, department_id, capacity, created_by_id, created_by_name, created_at, audience, audience_label, audience_pick, mandatory)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)`
  ).bind(newId, title, description || null, location || null, startsAt.toISOString(), endsAt ? endsAt.toISOString() : null, departmentId, capacity, session.sub, session.displayName || null, nowIso,
    target ? JSON.stringify(target.audience) : null, target ? target.label : null, pick, mandatory).run();
  if (agenda) await env.DB.prepare('UPDATE calendar_events SET agenda = 1 WHERE id = ?1').bind(newId).run();
  await logActivity(env, session, 'calendar.create', title, { id: newId, departmentId });
  await botNotify(env, 'event_created', [], `📆 Nová akce${mandatory ? ' (povinná účast)' : ''}: ${eventLine}${target ? ` (jen pro ${target.label})` : ''}\nPřihlásit se můžeš na webu: ${siteLink(env, `calendar/${newId}`)}`, null, ping, null, departmentId);
  return json({ ok: true, id: newId });
}

async function deleteCalendarEvent(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const existing = id ? await env.DB.prepare('SELECT * FROM calendar_events WHERE id = ?1').bind(id).first() : null;
  if (!existing) return json({ ok: false, error: 'Akce nenalezena.' }, 404);
  const managed = await managedDepartmentIds(env, session);
  const canEdit = isAdmin(session) || existing.created_by_id === session.sub || (existing.department_id && managed.has(existing.department_id));
  if (!canEdit) return json({ ok: false, error: 'Tuhle akci smazat nemůžeš.' }, 403);
  const { results: signed } = await env.DB.prepare('SELECT discord_id FROM calendar_signups WHERE event_id = ?1').bind(id).all();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM calendar_signups WHERE event_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM event_agenda_items WHERE event_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM calendar_events WHERE id = ?1').bind(id),
  ]);
  if (existing.starts_at > new Date().toISOString()) {
    for (const row of (signed || [])) {
      if (row.discord_id !== session.sub) await notify(env, row.discord_id, 'event_cancelled', `Akce „${existing.title}“ (${czDateTime(existing.starts_at)}) byla zrušena.`, 'calendar');
    }
  }
  await logActivity(env, session, 'calendar.delete', existing.title, { id });
  return json({ ok: true });
}

async function signUpCalendarEvent(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const join = body?.join !== false;
  const event = id ? await env.DB.prepare('SELECT * FROM calendar_events WHERE id = ?1').bind(id).first() : null;
  if (!event) return json({ ok: false, error: 'Akce nenalezena.' }, 404);
  if ((event.ends_at || event.starts_at) < new Date().toISOString()) return json({ ok: false, error: 'Akce už proběhla.' }, 400);
  if (!join) {
    await env.DB.prepare('DELETE FROM calendar_signups WHERE event_id = ?1 AND discord_id = ?2').bind(id, session.sub).run();
    return json({ ok: true });
  }
  if (event.department_id && !(await canViewDepartment(env, session, event.department_id))) {
    return json({ ok: false, error: 'Na tuhle akci se můžou přihlásit jen lidé z jejího oddělení.' }, 403);
  }
  if (event.audience && !announcementVisibleTo({ audience: event.audience }, await announcementViewer(env, session))) {
    return json({ ok: false, error: `Na tuhle akci se můžou přihlásit jen označení (${event.audience_label || 'vybraní lidé'}).` }, 403);
  }
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  if (!member) return json({ ok: false, error: 'Nemáš v seznamu zaměstnanců volačku.' }, 400);
  if (event.capacity) {
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM calendar_signups WHERE event_id = ?1 AND discord_id != ?2').bind(id, session.sub).first();
    if ((count?.n || 0) >= event.capacity) return json({ ok: false, error: 'Akce je už plná.' }, 400);
  }
  await env.DB.prepare('INSERT INTO calendar_signups (event_id, discord_id, member_name, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(event_id, discord_id) DO NOTHING')
    .bind(id, session.sub, member.full_name, new Date().toISOString()).run();
  return json({ ok: true });
}

// ---------- hourly jobs (cron "0 * * * *") ----------
const PROMOTION_VOTE_DAYS = 4;
const PROMOTION_FIRST_REMINDER_HOURS = 48;
const PROMOTION_LAST_REMINDER_HOURS = 12;
const EVENT_REMINDER_MINUTES = 75;

async function remindPromotionVoters(env, now = new Date()) {
  const { results } = await env.DB.prepare(
    "SELECT id, applicant_name, desired_position, created_at, deadline_at, reminder_stage FROM promotion_requests WHERE deadline_at IS NOT NULL AND status = 'pending' AND reminder_stage < 2"
  ).all();
  let sent = 0;
  for (const row of (results || [])) {
    const deadline = new Date(row.deadline_at).getTime();
    const created = new Date(row.created_at).getTime();
    const stage = now.getTime() >= deadline - PROMOTION_LAST_REMINDER_HOURS * 3600e3 ? 2
      : now.getTime() >= created + PROMOTION_FIRST_REMINDER_HOURS * 3600e3 ? 1 : 0;
    if (stage <= row.reminder_stage) continue;
    const claimed = await env.DB.prepare('UPDATE promotion_requests SET reminder_stage = ?2 WHERE id = ?1 AND reminder_stage < ?2').bind(row.id, stage).run();
    if (!claimed?.meta?.changes) continue;
    const { results: waiting } = await env.DB.prepare('SELECT voter_id FROM promotion_votes WHERE request_id = ?1 AND vote IS NULL').bind(row.id).all();
    const ids = (waiting || []).map((vote) => vote.voter_id);
    if (!ids.length) continue;
    const when = czDateTime(row.deadline_at);
    for (const discordId of ids) {
      await notify(env, discordId, 'promotion_reminder', `Ještě jsi nehlasoval/a o povýšení: ${row.applicant_name} → ${row.desired_position}. Hlasování končí ${when}.`, 'promotions');
    }
    await botNotify(env, 'promotion_reminder', ids, `⏰ Ještě jsi nehlasoval/a o povýšení **${row.applicant_name}** → ${row.desired_position}. Hlasování končí ${when}.\n${siteLink(env, 'promotions')}`);
    sent += ids.length;
  }
  return sent;
}

async function remindCalendarEvents(env, now = new Date()) {
  const { results } = await env.DB.prepare(
    'SELECT id, title, starts_at, location, department_id, audience, audience_pick FROM calendar_events WHERE reminded_at IS NULL AND starts_at > ?1 AND starts_at <= ?2'
  ).bind(now.toISOString(), new Date(now.getTime() + EVENT_REMINDER_MINUTES * 60e3).toISOString()).all();
  for (const event of (results || [])) {
    const claimed = await env.DB.prepare('UPDATE calendar_events SET reminded_at = ?2 WHERE id = ?1 AND reminded_at IS NULL').bind(event.id, now.toISOString()).run();
    if (!claimed?.meta?.changes) continue;
    // An event for the whole EMS reminds every active member, signed up or
    // not (only those it's for, when limited to picked roles/people); a
    // department event only the people who signed up.
    const wholeEms = !event.department_id;
    const { results: people } = wholeEms
      ? await env.DB.prepare('SELECT discord_id FROM roster_members WHERE active = 1').all()
      : await env.DB.prepare('SELECT discord_id FROM calendar_signups WHERE event_id = ?1').bind(event.id).all();
    let ids = [...new Set((people || []).map((row) => row.discord_id))];
    if (wholeEms && event.audience) {
      // two queries for everyone instead of a lookup per member
      const [{ results: members }, { results: memberships }] = await Promise.all([
        env.DB.prepare('SELECT discord_id, tag FROM roster_members WHERE active = 1').all(),
        env.DB.prepare('SELECT discord_id, department_id, is_chief FROM roster_member_departments').all(),
      ]);
      const viewers = new Map((members || []).map((row) => [row.discord_id, { id: row.discord_id, tag: row.tag, departments: new Set(), chiefOf: new Set() }]));
      for (const row of (memberships || [])) {
        const viewer = viewers.get(row.discord_id);
        if (!viewer) continue;
        viewer.departments.add(row.department_id);
        if (row.is_chief) viewer.chiefOf.add(row.department_id);
      }
      ids = ids.filter((discordId) => viewers.has(discordId) && announcementVisibleTo({ audience: event.audience }, viewers.get(discordId)));
    }
    if (!ids.length) continue;
    const text = `Připomínka: „${event.title}“ začíná ${czDateTime(event.starts_at)}${event.location ? `, ${event.location}` : ''}.`;
    await env.DB.batch(ids.map((discordId) => env.DB.prepare(
      'INSERT INTO notifications (id, discord_id, kind, message, link, read, created_at) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)'
    ).bind(crypto.randomUUID(), discordId, 'event_reminder', text, `calendar/${event.id}`, now.toISOString())));
    // Posted to a channel, the whole-EMS reminder pings the general EMS role
    // instead of tagging every member one by one.
    let pickRoles = [];
    try { pickRoles = event.audience_pick ? (JSON.parse(event.audience_pick).roles || []) : []; } catch { pickRoles = []; }
    const employeeRole = wholeEms && !event.audience ? (await loadBotConfig(env)).employeeRole : '';
    const ping = wholeEms && event.audience && pickRoles.length
      ? { send: true, roles: pickRoles, users: [], everyone: null }
      : /^\d{5,25}$/.test(employeeRole || '') ? { send: true, roles: [employeeRole], users: [], everyone: null } : null;
    await botNotify(env, 'event_reminder', ids, `⏰ ${text}\n${siteLink(env, `calendar/${event.id}`)}`, null, ping);
  }
}

// 8:00 Prague: "your leave ends tomorrow" + the absence digest for leadership.
async function morningLeaveJobs(env, now = new Date()) {
  const today = pragueDate(now);
  const tomorrow = addDaysYmd(today, 1);
  const { results: ending } = await env.DB.prepare(
    'SELECT id, discord_id, ends_on FROM leave_notices WHERE ends_on = ?1 AND cancelled_at IS NULL AND ending_reminded_at IS NULL AND starts_on <= ?2'
  ).bind(tomorrow, today).all();
  for (const row of (ending || [])) {
    const claimed = await env.DB.prepare('UPDATE leave_notices SET ending_reminded_at = ?2 WHERE id = ?1 AND ending_reminded_at IS NULL').bind(row.id, now.toISOString()).run();
    if (!claimed?.meta?.changes) continue;
    await notify(env, row.discord_id, 'leave_ending', `Zítra (${czDay(row.ends_on)}) ti končí omluvenka. Když ji potřebuješ prodloužit, podej novou.`, 'leave');
    await botNotify(env, 'leave_ending', [row.discord_id], `📅 Zítra (${czDay(row.ends_on)}) ti končí omluvenka. Když ji potřebuješ prodloužit, podej novou na webu: ${siteLink(env, 'leave')}`);
  }
  const { results: absent } = await env.DB.prepare(
    `SELECT l.member_name, l.ends_on, m.tag, m.number FROM leave_notices l LEFT JOIN roster_members m ON m.discord_id = l.discord_id
     WHERE l.cancelled_at IS NULL AND l.starts_on <= ?1 AND l.ends_on >= ?1 ORDER BY l.ends_on ASC`
  ).bind(today).all();
  if ((absent || []).length) {
    const lines = absent.map((row) => `• ${row.tag ? `${row.tag}-${row.number} ` : ''}${row.member_name || ''} — do ${czDay(row.ends_on)}`);
    await botNotify(env, 'absence_digest', [], `📋 **Dnes nepřítomní (${absent.length})**\n${lines.join('\n')}`);
  }
}

// ---------- nightly database backup to R2 ----------
// Every night the hourly cron exports each table as JSON into the R2 bucket
// under backups/<Prague date>/<table>.json. The work is spread over several
// runs (01:00–05:00 Prague) so no single run gets near the free plan's CPU
// and query limits: the large content tables get their own hour, everything
// else is split over two, and the last run writes the schema + a manifest and drops backups older
// than BACKUP_KEEP_DAYS. (D1's own Time Travel also keeps 7 days on top.)
const BACKUP_PREFIX = 'backups/';
const BACKUP_KEEP_DAYS = 14;
const BACKUP_HEAVY_SLOTS = { 2: ['practice_choices'], 3: ['scenarios', 'question_bank_items'] };
// The rest is split across two runs: with 75+ tables one run would get close
// to the free plan's limit of queries per invocation.
const BACKUP_REST_HOURS = [1, 4];
const BACKUP_FINAL_HOUR = 5;

async function backupTables(env) {
  const { results } = await env.DB.prepare(
    "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name != 'd1_migrations' ORDER BY name"
  ).all();
  return results || [];
}

async function exportTablesToBackup(env, day, names) {
  for (const name of names) {
    const { results } = await env.DB.prepare(`SELECT * FROM "${name.replace(/"/g, '""')}"`).all();
    await env.DEPT_FILES.put(`${BACKUP_PREFIX}${day}/${name}.json`, JSON.stringify(results || []), { httpMetadata: { contentType: 'application/json' } });
  }
}

async function listBackupDays(env) {
  const days = new Set();
  let cursor;
  do {
    const page = await env.DEPT_FILES.list({ prefix: BACKUP_PREFIX, delimiter: '/', cursor });
    for (const prefix of (page.delimitedPrefixes || [])) {
      const day = prefix.slice(BACKUP_PREFIX.length).replace(/\/$/, '');
      if (isYmd(day)) days.add(day);
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return [...days].sort().reverse();
}

async function listBackupObjects(env, day) {
  const objects = [];
  let cursor;
  do {
    const page = await env.DEPT_FILES.list({ prefix: `${BACKUP_PREFIX}${day}/`, cursor });
    objects.push(...(page.objects || []));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return objects;
}

async function finishBackup(env, day, now) {
  const tables = await backupTables(env);
  const objects = await listBackupObjects(env, day);
  const byName = new Map(objects.map((object) => [object.key.slice(`${BACKUP_PREFIX}${day}/`.length), object]));
  await env.DEPT_FILES.put(`${BACKUP_PREFIX}${day}/schema.sql`, tables.map((table) => `${table.sql};`).join('\n\n'), { httpMetadata: { contentType: 'application/sql' } });
  const manifest = {
    date: day,
    finishedAt: now.toISOString(),
    tables: tables.map((table) => ({ name: table.name, bytes: byName.get(`${table.name}.json`)?.size ?? null })),
    missing: tables.map((table) => table.name).filter((name) => !byName.has(`${name}.json`)),
  };
  await env.DEPT_FILES.put(`${BACKUP_PREFIX}${day}/manifest.json`, JSON.stringify(manifest), { httpMetadata: { contentType: 'application/json' } });
  const oldest = addDaysYmd(day, -(BACKUP_KEEP_DAYS - 1));
  for (const oldDay of (await listBackupDays(env)).filter((candidate) => candidate < oldest)) {
    const keys = (await listBackupObjects(env, oldDay)).map((object) => object.key);
    if (keys.length) await env.DEPT_FILES.delete(keys);
  }
  if (manifest.missing.length) console.error(`backup ${day}: missing tables`, manifest.missing.join(', '));
}

async function backupSlot(env, now = new Date()) {
  if (!env.DB || !env.DEPT_FILES) return;
  const hour = pragueHour(now);
  const day = pragueDate(now);
  if (hour === BACKUP_FINAL_HOUR) return finishBackup(env, day, now);
  const tables = (await backupTables(env)).map((table) => table.name);
  const heavy = new Set(Object.values(BACKUP_HEAVY_SLOTS).flat());
  if (BACKUP_HEAVY_SLOTS[hour]) return exportTablesToBackup(env, day, BACKUP_HEAVY_SLOTS[hour].filter((name) => tables.includes(name)));
  const slot = BACKUP_REST_HOURS.indexOf(hour);
  if (slot >= 0) {
    const rest = tables.filter((name) => !heavy.has(name));
    const size = Math.ceil(rest.length / BACKUP_REST_HOURS.length);
    return exportTablesToBackup(env, day, rest.slice(slot * size, (slot + 1) * size));
  }
}

async function getBackups(env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  const days = await listBackupDays(env);
  const backups = [];
  for (const day of days) {
    const manifestObject = await env.DEPT_FILES.get(`${BACKUP_PREFIX}${day}/manifest.json`);
    const manifest = manifestObject ? JSON.parse(await manifestObject.text()) : null;
    backups.push({
      date: day,
      complete: Boolean(manifest) && manifest.missing.length === 0,
      finishedAt: manifest?.finishedAt || null,
      tables: manifest ? manifest.tables.length : null,
      bytes: manifest ? manifest.tables.reduce((sum, table) => sum + (table.bytes || 0), 0) : null,
      missing: manifest?.missing || null,
    });
  }
  return json({ ok: true, keepDays: BACKUP_KEEP_DAYS, backups });
}

// One day's backup as a single JSON file: { date, schema, tables: { name: rows } }.
// The per-table files are glued together as text, never parsed, so it stays cheap.
async function downloadBackup(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  const day = String(new URL(request.url).searchParams.get('date') || '');
  if (!isYmd(day)) return json({ ok: false, error: 'Neplatné datum zálohy.' }, 400);
  const objects = (await listBackupObjects(env, day)).filter((object) => object.key.endsWith('.json') && !object.key.endsWith('/manifest.json'));
  if (!objects.length) return json({ ok: false, error: 'Záloha z tohohle dne neexistuje.' }, 404);
  const schemaObject = await env.DEPT_FILES.get(`${BACKUP_PREFIX}${day}/schema.sql`);
  const parts = [];
  for (const object of objects) {
    const stored = await env.DEPT_FILES.get(object.key);
    if (!stored) continue;
    const name = object.key.slice(`${BACKUP_PREFIX}${day}/`.length, -'.json'.length);
    parts.push(`${JSON.stringify(name)}:${await stored.text()}`);
  }
  const body = `{"date":${JSON.stringify(day)},"schema":${JSON.stringify(schemaObject ? await schemaObject.text() : '')},"tables":{${parts.join(',')}}}`;
  await logActivity(env, session, 'backup.download', day, null);
  return new Response(body, {
    headers: { ...securityHeaders('application/json; charset=utf-8'), 'Content-Disposition': contentDisposition(`ems-zaloha-${day}.json`) },
  });
}

async function hourlyJobs(env, now = new Date()) {
  if (!env.DB) return;
  const run = async (label, job) => {
    try { await job(); } catch (error) { console.error(`hourly job ${label} failed:`, error?.message || error); }
  };
  // Pozastavený režim: no reminders, no deadlines running out — only the housekeeping below
  if (await pauseSetting(env)) {
    await run('news editors', () => publicSite().syncNewsEditors(env));
    await run('suspensions', () => endExpiredSuspensions(env, now));
    await run('backup', () => backupSlot(env, now));
    if (pragueHour(now) === 6) await run('discord role sync', () => nightlyRoleSync(env));
    if (pragueHour(now) === 5) await run('log cleanup', () => pruneOldLogs(env, now));
    return;
  }
  await run('promotion deadlines', () => closeExpiredPromotionVotes(env, now));
  await run('promotion reminders', () => remindPromotionVoters(env, now));
  await run('event reminders', () => remindCalendarEvents(env, now));
  await run('cash reminder', () => remindCashBalance(env, now));
  await run('activity check reminder', () => remindActivityCheck(env, now));
  await run('contract expiry', () => remindExpiringContracts(env, now));
  await run('record validity', () => deptRecords().remindExpiring(env, now));
  await run('gov settlements', () => govSettlements().hourly(env, now));
  await run('news editors', () => publicSite().syncNewsEditors(env));
  // a few per run (each sends a DM), spread over 9:00–20:00 so a big batch still goes out the same day
  if (pragueHour(now) >= 9 && pragueHour(now) <= 20) await run('permission expiry', () => remindExpiringPermissions(env, now));
  await run('department digest', () => sendDepartmentDigests(env, now));
  if (pragueHour(now) === 8) await run('morning leave', () => morningLeaveJobs(env, now));
  await run('suspensions', () => endExpiredSuspensions(env, now));
  await run('continuation letters', () => continuation().hourly(env, now));
  await run('backup', () => backupSlot(env, now));
  if (pragueHour(now) === 6) await run('discord role sync', () => nightlyRoleSync(env));
  if (pragueHour(now) === 5) await run('log cleanup', () => pruneOldLogs(env, now));
}

// the activity log keeps a month — nothing needs it longer, and it is the fastest-growing table;
// read bell notifications older than a month go too (the bell shows only the latest 30 anyway),
// unread ones stay until they are read
const LOG_KEEP_DAYS = 30;
async function pruneOldLogs(env, now = new Date()) {
  const before = new Date(now.getTime() - LOG_KEEP_DAYS * 86400e3).toISOString();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM activity_log WHERE created_at < ?1').bind(before),
    env.DB.prepare('DELETE FROM notifications WHERE read = 1 AND created_at < ?1').bind(before),
  ]);
}

// ---------- promotion requests (hospital-wide, not department-scoped) ----------
// A formal "žádost o povýšení" — current/desired position are free-text
// snapshots (not a live FK into roster_positions), so a request always
// reads back exactly as it was submitted even if the position registry
// changes later. Tenure ("doba u EMS") is read from roster_members.assigned_at,
// which the sync/override upserts only ever set on first INSERT and never
// touch again on later conflicts — the closest thing this schema has to a
// real "joined EMS" timestamp. Approving a request is deliberately just a
// status change here, not an automatic roster tag change: a real promotion
// still flows through the Discord-nickname → sync path (or a manual
// "Volačka" admin fix), so auto-mutating the roster here could get
// silently clobbered by the next login/nightly resync and look broken.
// A person's current position name is resolved from their live roster tag,
// never taken from client input — one tag can map to several named
// positions (e.g. "Director" ← both "Hospital Director" and "Deputy
// Director"), so this is a best-effort label, not a hard identity: exactly
// one match resolves to that name, anything else (0 or 2+ matches) just
// falls back to showing the tag itself. Either way it's never a field the
// requester types or picks.
function resolveCurrentPositionName(positions, tag, number = null) {
  if (!tag) return null;
  const matches = positions.filter((position) => position.tag === tag);
  if (matches.length === 1) return matches[0].name;
  // A tag shared by exactly two positions (Angel: Hospital Director + Deputy
  // Director): callsign number 1 is the higher position, any other number the lower.
  if (matches.length === 2 && Number(number) > 0) return Number(number) === 1 ? matches[0].name : matches[1].name;
  return tag;
}

// The Discord role for a rank: an exact callsign key ("Angel-1") wins over the
// tag ("Angel") — that is how the director and the deputies, who share a tag,
// get different roles.
function rankRoleFor(rankRoles, tag, number) {
  return (rankRoles || {})[`${tag}-${number}`] || (rankRoles || {})[tag] || '';
}

// Promotion requests are decided by a vote of everyone holding the admin or
// super admin Discord role. The electorate is snapshotted from Discord (bot)
// when the request is filed — one row per person, so someone with both roles
// still gets exactly one vote; the applicant never votes on their own request.
// The vote closes once every remaining voter has voted; a strict majority of
// "for" approves, anything else (including a tie) rejects. Voters may change
// their vote while it's open. People who lose the role meanwhile are dropped by
// the roster resync (prunePromotionVoters), which can also close a vote.
function isPromotionVoterMember(member) {
  const roles = Array.isArray(member?.roles) ? member.roles.map(String) : [];
  return !member?.user?.bot && (roles.includes(ALL_ACCESS_ROLE) || roles.includes(SUPER_ADMIN_ROLE));
}

function guildMemberDisplayName(member) {
  return String(member?.nick || member?.user?.global_name || member?.user?.username || 'Neznámý správce');
}

async function promotionVoteTallies(env, requestIds) {
  const tallies = new Map();
  if (!requestIds.length) return tallies;
  const placeholders = requestIds.map((_, i) => `?${i + 1}`).join(',');
  const { results } = await env.DB.prepare(
    `SELECT request_id, voter_id, voter_name, vote FROM promotion_votes WHERE request_id IN (${placeholders}) ORDER BY voter_name ASC`
  ).bind(...requestIds).all();
  for (const row of (results || [])) {
    if (!tallies.has(row.request_id)) tallies.set(row.request_id, { total: 0, voted: 0, for: 0, against: 0, voters: [] });
    const tally = tallies.get(row.request_id);
    tally.total += 1;
    if (row.vote) tally.voted += 1;
    if (row.vote === 'for') tally.for += 1;
    if (row.vote === 'against') tally.against += 1;
    tally.voters.push({ id: row.voter_id, name: row.voter_name || '', vote: row.vote || null });
  }
  return tallies;
}

// Closes the vote once everyone has voted — or, once its 4 days are up, on the
// votes cast so far (a tie, including nobody voting, rejects). The conditional
// UPDATE makes this safe when two calls race — only one of them closes it.
async function closePromotionVoteIfComplete(env, requestId, { deadlinePassed = false } = {}) {
  const tally = (await promotionVoteTallies(env, [requestId])).get(requestId) || { total: 0, voted: 0, for: 0, against: 0, voters: [] };
  if (!deadlinePassed && (tally.total === 0 || tally.voted < tally.total)) return null;
  const status = tally.for > tally.against ? 'approved' : 'rejected';
  const result = await env.DB.prepare("UPDATE promotion_requests SET status = ?2, decided_at = ?3 WHERE id = ?1 AND status = 'pending'")
    .bind(requestId, status, new Date().toISOString()).run();
  if (!result?.meta?.changes) return null;
  const row = await env.DB.prepare('SELECT discord_id, applicant_name, current_position, desired_position FROM promotion_requests WHERE id = ?1').bind(requestId).first();
  if (row) {
    await notify(env, row.discord_id, status === 'approved' ? 'promotion_approved' : 'promotion_rejected',
      status === 'approved'
        ? `Tvoje žádost o povýšení na ${row.desired_position} byla schválena (${tally.for} pro, ${tally.against} proti).`
        : `Tvoje žádost o povýšení na ${row.desired_position} nebyla schválena (${tally.for} pro, ${tally.against} proti).`,
      'promotions');
    await logActivity(env, { sub: 'system', displayName: 'Hlasování' }, status === 'approved' ? 'promotion.approve' : 'promotion.reject',
      `${row.applicant_name || requestId}: ${row.current_position} → ${row.desired_position} (${tally.for}:${tally.against})${deadlinePassed ? ', vypršel čas' : ''}`, { requestId });
    const settings = await loadBotSettings(env);
    await botNotify(env, 'promotion_result', [row.discord_id], status === 'approved'
      ? `🎉 Tvoje žádost o povýšení na **${row.desired_position}** byla schválena (${tally.for} pro, ${tally.against} proti). Teď ji ještě musí provést správce.`
      : `Tvoje žádost o povýšení na **${row.desired_position}** nebyla schválena (${tally.for} pro, ${tally.against} proti).`, settings);
    if (status === 'approved') {
      const admins = tally.voters.map((voter) => voter.id);
      for (const discordId of admins) {
        await notify(env, discordId, 'promotion_to_execute', `Povýšení čeká na provedení: ${row.applicant_name} → ${row.desired_position}.`, 'promotions');
      }
      await botNotify(env, 'promotion_to_execute', admins, `✅ Hlasování schválilo povýšení **${row.applicant_name}** → ${row.desired_position}. Čeká, až ho někdo z vás provede: ${siteLink(env, 'promotions')}`, settings);
    }
  }
  return status;
}

async function closeExpiredPromotionVotes(env, now = new Date()) {
  const { results } = await env.DB.prepare(
    "SELECT id FROM promotion_requests WHERE deadline_at <= ?1 AND status = 'pending'"
  ).bind(now.toISOString()).all();
  for (const row of (results || [])) await closePromotionVoteIfComplete(env, row.id, { deadlinePassed: true });
  return (results || []).length;
}

async function getPromotionRequests(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const admin = isAdmin(session);
  await closeExpiredPromotionVotes(env, new Date(await deadlineClock(env)));
  const [positions, memberRow, myRequestRows, pendingRows, toExecuteRows] = await Promise.all([
    loadRosterPositions(env),
    env.DB.prepare('SELECT tag, number, assigned_at FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first(),
    env.DB.prepare(
      'SELECT id, current_position, desired_position, message, status, created_at, decided_at, executed_at, executed_callsign, deadline_at FROM promotion_requests WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 10'
    ).bind(session.sub).all(),
    admin
      ? env.DB.prepare(
          "SELECT id, discord_id, applicant_name, current_position, desired_position, message, tenure_since, created_at, deadline_at FROM promotion_requests WHERE status = 'pending' ORDER BY created_at ASC"
        ).all()
      : null,
    admin
      ? env.DB.prepare(
          "SELECT id, discord_id, applicant_name, current_position, desired_position, decided_at FROM promotion_requests WHERE status = 'approved' AND executed_at IS NULL ORDER BY decided_at ASC"
        ).all()
      : null,
  ]);
  const myRows = myRequestRows.results || [];
  const openRows = pendingRows ? (pendingRows.results || []) : [];
  const executeRows = toExecuteRows ? (toExecuteRows.results || []) : [];
  const tallies = await promotionVoteTallies(env, [...new Set([...myRows, ...openRows, ...executeRows].map((row) => row.id))]);
  const emptyTally = { total: 0, voted: 0, for: 0, against: 0, voters: [] };

  // The applicant only ever gets counts, never who voted how — and the
  // for/against split only once the vote has closed.
  const myRequests = myRows.map((row) => {
    const tally = tallies.get(row.id) || emptyTally;
    const closed = row.status !== 'pending';
    return {
      id: row.id, currentPosition: row.current_position, desiredPosition: row.desired_position,
      message: row.message || '', status: row.status, createdAt: row.created_at, decidedAt: row.decided_at,
      executedAt: row.executed_at || null, executedCallsign: row.executed_callsign || null,
      deadlineAt: row.deadline_at || null,
      voting: closed
        ? { total: tally.total, voted: tally.voted, for: tally.for, against: tally.against }
        : { total: tally.total, voted: tally.voted },
    };
  });

  const applicantDiscipline = openRows.length ? await disciplineCounts(env, new Set(openRows.map((row) => row.discord_id))) : new Map();
  const pendingRequests = openRows.map((row) => {
    const tally = tallies.get(row.id) || emptyTally;
    const mine = tally.voters.find((voter) => voter.id === session.sub);
    return {
      id: row.id, discordId: row.discord_id, applicantName: row.applicant_name || '',
      currentPosition: row.current_position, desiredPosition: row.desired_position,
      message: row.message || '', tenureSince: row.tenure_since, createdAt: row.created_at, deadlineAt: row.deadline_at || null,
      discipline: row.discord_id === session.sub ? null : (applicantDiscipline.get(row.discord_id) || emptyDisciplineCounts()),
      isOwn: row.discord_id === session.sub,
      canVote: Boolean(mine),
      myVote: mine ? mine.vote : null,
      voting: { total: tally.total, voted: tally.voted, for: tally.for, against: tally.against, voters: tally.voters },
    };
  });

  return json({
    ok: true,
    positions: positions.map((position) => ({ id: position.id, name: position.name })),
    currentCallsign: memberRow ? `${memberRow.tag}-${memberRow.number}` : null,
    currentPositionName: memberRow ? resolveCurrentPositionName(positions, memberRow.tag, memberRow.number) : null,
    joinedAt: memberRow ? memberRow.assigned_at : null,
    myRequests,
    // An approved request still blocks a new one until it has been carried out.
    hasPendingRequest: myRequests.some((row) => row.status === 'pending' || (row.status === 'approved' && !row.executedAt)),
    // Only admins see anyone else's requests: the open votes, with who voted how,
    // and the approved ones still waiting for someone to carry them out.
    pendingRequests,
    awaitingMyVote: pendingRequests.filter((row) => row.canVote && !row.myVote).length,
    awaitingExecution: executeRows.map((row) => {
      const tally = tallies.get(row.id) || emptyTally;
      return {
        id: row.id, applicantName: row.applicant_name || '', currentPosition: row.current_position, desiredPosition: row.desired_position,
        decidedAt: row.decided_at, isOwn: row.discord_id === session.sub, voting: { for: tally.for, against: tally.against },
      };
    }),
  });
}

async function createPromotionRequest(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const desiredPosition = String(body?.desiredPosition || '').slice(0, 80).trim();
  const message = String(body?.message || '').slice(0, 1500).trim();
  if (!desiredPosition) return json({ ok: false, error: 'Vyber požadovanou pozici.' }, 400);
  const member = await env.DB.prepare('SELECT discord_id, full_name, tag, number, assigned_at FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  if (!member) return json({ ok: false, error: 'Nejdřív se ti musí v systému objevit volačka — přihlas se znovu s přezdívkou ve tvaru „[Hodnost] Jméno“ na Discordu.' }, 400);
  const pending = await env.DB.prepare("SELECT 1 AS x FROM promotion_requests WHERE discord_id = ?1 AND (status = 'pending' OR (status = 'approved' AND executed_at IS NULL))").bind(session.sub).first();
  if (pending) return json({ ok: false, error: 'Už máš žádost o povýšení, která čeká na vyřízení nebo na provedení.' }, 400);

  const guildMembers = await fetchAllGuildMembers(env);
  if (guildMembers === null) return json({ ok: false, error: 'Nepodařilo se načíst seznam správců z Discordu, zkus žádost odeslat za chvíli znovu.' }, 503);
  const voters = new Map();
  const suspendedNow = await suspendedBetween(env, new Date().toISOString(), new Date().toISOString());
  for (const guildMember of guildMembers) {
    const voterId = String(guildMember?.user?.id || '');
    if (!voterId || voterId === session.sub || !isPromotionVoterMember(guildMember) || suspendedNow.has(voterId)) continue;
    voters.set(voterId, guildMemberDisplayName(guildMember));
  }
  if (!voters.size) return json({ ok: false, error: 'Není nikdo, kdo by o žádosti mohl hlasovat — žádný jiný správce na Discordu.' }, 400);

  const positions = await loadRosterPositions(env);
  const currentPosition = resolveCurrentPositionName(positions, member.tag, member.number) || member.tag;

  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const deadlineAt = new Date(Date.now() + PROMOTION_VOTE_DAYS * 86400e3).toISOString();
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO promotion_requests (id, discord_id, applicant_name, current_position, desired_position, message, tenure_since, status, created_at, deadline_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'pending', ?8, ?9)"
    ).bind(id, session.sub, member.full_name, currentPosition, desiredPosition, message || null, member.assigned_at || null, nowIso, deadlineAt),
    ...[...voters].map(([voterId, voterName]) => env.DB.prepare('INSERT INTO promotion_votes (request_id, voter_id, voter_name) VALUES (?1, ?2, ?3)').bind(id, voterId, voterName)),
  ]);
  for (const voterId of voters.keys()) {
    await notify(env, voterId, 'promotion_vote', `Nové hlasování o povýšení: ${member.full_name} → ${desiredPosition}`, 'promotions');
  }
  await botNotify(env, 'promotion_vote', [...voters.keys()], `🗳️ Nové hlasování o povýšení: **${member.full_name}** (${currentPosition} → ${desiredPosition}). Hlasuj do ${czDateTime(deadlineAt)}: ${siteLink(env, 'promotions')}`);
  await logActivity(env, session, 'promotion.request', `${member.full_name}: ${currentPosition} → ${desiredPosition}`, { voters: voters.size });
  return json({ ok: true, id, voters: voters.size });
}

async function votePromotionRequest(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const vote = body?.vote === 'for' || body?.vote === 'against' ? body.vote : null;
  if (!id || !vote) return json({ ok: false, error: 'Chybí žádost nebo hlas.' }, 400);
  const reqRow = await env.DB.prepare('SELECT status, deadline_at FROM promotion_requests WHERE id = ?1').bind(id).first();
  if (!reqRow) return json({ ok: false, error: 'Žádost nenalezena.' }, 404);
  if (reqRow.status !== 'pending') return json({ ok: false, error: 'Hlasování už skončilo.' }, 400);
  if (reqRow.deadline_at && reqRow.deadline_at <= await deadlineClock(env)) {
    await closePromotionVoteIfComplete(env, id, { deadlinePassed: true });
    return json({ ok: false, error: 'Čas na hlasování vypršel — rozhodly odevzdané hlasy.' }, 400);
  }
  const updated = await env.DB.prepare('UPDATE promotion_votes SET vote = ?3, voted_at = ?4 WHERE request_id = ?1 AND voter_id = ?2')
    .bind(id, session.sub, vote, new Date().toISOString()).run();
  if (!updated?.meta?.changes) return json({ ok: false, error: 'O téhle žádosti nehlasuješ — seznam hlasujících se určil při jejím podání.' }, 403);
  await logActivity(env, session, 'promotion.vote', vote === 'for' ? 'pro' : 'proti', { requestId: id });
  const closedAs = await closePromotionVoteIfComplete(env, id);
  return json({ ok: true, closed: Boolean(closedAs), status: closedAs || 'pending' });
}

// An admin carries out an approved promotion: the roster gets the new tag and
// its first free number, and the bot swaps just the "[TAG]" prefix of the
// Discord nickname so the login/nightly sync keeps the new rank instead of
// reverting it. If Discord refuses, nothing changes unless the admin chooses to
// proceed without it (skipDiscord) and renames the member by hand.
async function executePromotionRequest(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const skipDiscord = body?.skipDiscord === true;
  if (!id) return json({ ok: false, error: 'Chybí žádost.' }, 400);
  const reqRow = await env.DB.prepare('SELECT discord_id, applicant_name, desired_position, status, executed_at FROM promotion_requests WHERE id = ?1').bind(id).first();
  if (!reqRow) return json({ ok: false, error: 'Žádost nenalezena.' }, 404);
  if (reqRow.status !== 'approved') return json({ ok: false, error: 'Provést jde jen povýšení schválené hlasováním.' }, 400);
  if (reqRow.executed_at) return json({ ok: false, error: 'Tohle povýšení už bylo provedeno.' }, 400);
  if (reqRow.discord_id === session.sub) return json({ ok: false, error: 'Vlastní povýšení musí provést jiný správce.' }, 403);

  const position = await env.DB.prepare('SELECT tag FROM roster_positions WHERE name = ?1 ORDER BY sort_order ASC LIMIT 1').bind(reqRow.desired_position).first();
  if (!position) return json({ ok: false, error: `Pozice „${reqRow.desired_position}“ už v seznamu hodností není — přidej ji zpět, nebo žádost vyřeš ručně.` }, 400);
  const member = await env.DB.prepare('SELECT full_name, tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(reqRow.discord_id).first();
  if (!member) return json({ ok: false, error: 'Žadatel teď nemá aktivní volačku v seznamu zaměstnanců.' }, 400);

  let nick = null;
  if (!skipDiscord) {
    const live = await fetchLiveGuildMember(env, reqRow.discord_id);
    if (live.status === 'gone') return json({ ok: false, discordFailed: true, error: 'Žadatel už na Discord serveru není.' }, 400);
    if (live.status !== 'ok') return json({ ok: false, discordFailed: true, error: 'Nepodařilo se načíst jeho přezdívku z Discordu, zkus to za chvíli znovu.' }, 502);
    nick = nickWithTag(live.member.nick || live.member.user?.global_name || live.member.user?.username, member.full_name, position.tag);
    if (nick.length > DISCORD_NICK_MAX) return json({ ok: false, discordFailed: true, error: `Nová přezdívka „${nick}“ by měla přes ${DISCORD_NICK_MAX} znaků, což Discord nedovolí.` }, 400);
    const renamed = await setDiscordNickname(env, reqRow.discord_id, nick);
    if (!renamed.ok) return json({ ok: false, discordFailed: true, error: renamed.error }, 502);
  }

  const number = await nextRosterNumber(env, position.tag, reqRow.discord_id);
  const callsign = `${position.tag}-${number}`;
  const nowIso = new Date().toISOString();
  const marked = await env.DB.prepare('UPDATE promotion_requests SET executed_at = ?2, executed_by_id = ?3, executed_by_name = ?4, executed_callsign = ?5 WHERE id = ?1 AND executed_at IS NULL')
    .bind(id, nowIso, session.sub, session.displayName || null, callsign).run();
  if (!marked?.meta?.changes) return json({ ok: false, error: 'Tohle povýšení mezitím provedl někdo jiný.' }, 409);
  await env.DB.prepare('UPDATE roster_members SET tag = ?2, number = ?3, updated_at = ?4 WHERE discord_id = ?1').bind(reqRow.discord_id, position.tag, number, nowIso).run();
  await syncDiscordRoles(env, [reqRow.discord_id]);

  await notify(env, reqRow.discord_id, 'promotion_executed', `Tvoje povýšení na ${reqRow.desired_position} bylo provedeno. Nová volačka: ${callsign}.`, 'promotions');
  const botSettings = await loadBotSettings(env);
  await botNotify(env, 'promotion_executed', [reqRow.discord_id], `🎖️ Tvoje povýšení na **${reqRow.desired_position}** je provedené. Nová volačka: **${callsign}**.`, botSettings);
  await botNotify(env, 'promotion_congrats', [], `🎉 **${member.full_name}** byl/a povýšen/a na **${reqRow.desired_position}** (${callsign}). Gratulujeme!`, botSettings);
  await logActivity(env, session, 'promotion.execute', `${reqRow.applicant_name || reqRow.discord_id}: ${member.tag} → ${callsign}`, { requestId: id, nick, skipDiscord });
  return json({ ok: true, callsign, nick, discordUpdated: !skipDiscord });
}

// Super admin only: cancel a vote (or an approved promotion not yet carried
// out) and delete the request with all its votes. An already executed
// promotion stays — its roster change can't be undone from here.
async function deletePromotionRequest(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí žádost.' }, 400);
  const reqRow = await env.DB.prepare('SELECT discord_id, applicant_name, current_position, desired_position, status, executed_at FROM promotion_requests WHERE id = ?1').bind(id).first();
  if (!reqRow) return json({ ok: false, error: 'Žádost nenalezena.' }, 404);
  if (reqRow.executed_at) return json({ ok: false, error: 'Provedené povýšení už smazat nejde — volačku případně vrať ručně v Zaměstnancích.' }, 400);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM promotion_votes WHERE request_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM promotion_requests WHERE id = ?1 AND executed_at IS NULL').bind(id),
  ]);
  if (reqRow.discord_id !== session.sub) {
    await notify(env, reqRow.discord_id, 'promotion_deleted', `Tvoje žádost o povýšení na ${reqRow.desired_position} byla zrušena správcem. Můžeš poslat novou.`, 'promotions');
  }
  await logActivity(env, session, 'promotion.delete', `${reqRow.applicant_name || reqRow.discord_id}: ${reqRow.current_position} → ${reqRow.desired_position} (${reqRow.status})`, { requestId: id });
  return json({ ok: true });
}

// Called from the roster resync with the fresh guild member list: anyone on an
// open vote who no longer holds an admin role (or left) is dropped, which may
// complete — and therefore close — that vote.
async function prunePromotionVoters(env, guildMembers) {
  const stillEligible = new Set(guildMembers.filter(isPromotionVoterMember).map((member) => String(member.user.id)));
  const { results } = await env.DB.prepare(
    "SELECT v.request_id, v.voter_id FROM promotion_votes v JOIN promotion_requests r ON r.id = v.request_id WHERE r.status = 'pending'"
  ).all();
  const touched = new Set();
  let removed = 0;
  for (const row of (results || [])) {
    if (stillEligible.has(row.voter_id)) continue;
    await env.DB.prepare('DELETE FROM promotion_votes WHERE request_id = ?1 AND voter_id = ?2').bind(row.request_id, row.voter_id).run();
    touched.add(row.request_id);
    removed += 1;
  }
  for (const requestId of touched) await closePromotionVoteIfComplete(env, requestId);
  return removed;
}

// ---------- interní předpisy ----------
// Chapters of SAMS internal rules. Everyone reads them; admins write them
// straight on the web (the text is markdown like elsewhere).
// The same chapters + versions serve a department's own rules ("Předpisy
// oddělení"): departmentId set = that department, read by its members and
// written by its Chief; a new version shows a bar instead of locking the site.
async function rulesAccess(env, session, departmentId, write) {
  if (!departmentId) return write ? isAdmin(session) : true;
  return write ? canDepartment(env, session, departmentId, 'rules') : canViewDepartment(env, session, departmentId);
}
const rulesChangedKey = (departmentId) => (departmentId ? `rules_changed_at:${departmentId}` : 'rules_changed_at');

async function getInternalRules(env, session, request) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const departmentId = String(new URL(request.url).searchParams.get('departmentId') || '') || null;
  if (!(await rulesAccess(env, session, departmentId, false))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const [{ results }, scope] = await Promise.all([
    env.DB.prepare('SELECT id, title, content, updated_at, updated_by_name, visible_ranks FROM internal_rules WHERE department_id IS ?1 ORDER BY sort_order ASC, created_at ASC').bind(departmentId).all(),
    rankScope(env, session, departmentId),
  ]);
  return json({
    ok: true,
    sections: (results || []).filter((row) => rankAllows(scope, row.visible_ranks)).map((row) => ({ id: row.id, title: row.title, content: row.content, updatedAt: row.updated_at, updatedBy: row.updated_by_name || '', visibleRanks: departmentId ? parseRankList(row.visible_ranks) : null })),
    canEdit: await rulesAccess(env, session, departmentId, true),
    ...(await rulesRevisionStatus(env, session, departmentId)),
  });
}

// Publishing a version of the rules makes everyone confirm it before they can
// use the site again (the page shows a lock screen until they do). Plain edits
// don't — admins fix typos freely and publish when the change matters.
async function latestRulesRevision(env, departmentId = null) {
  return env.DB.prepare('SELECT * FROM rules_revisions WHERE department_id IS ?1 ORDER BY published_at DESC LIMIT 1').bind(departmentId).first();
}

async function markRulesChanged(env, departmentId = null) {
  await env.DB.prepare(
    `INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?2, ?1, ?1, NULL)
     ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?1`
  ).bind(new Date().toISOString(), rulesChangedKey(departmentId)).run();
}

// For the ack bar: the newest version of each of my departments' rules I haven't confirmed.
async function pendingDepartmentRules(env, session) {
  const { results } = await env.DB.prepare(
    `SELECT r.id, r.summary, r.published_at, r.published_by_name, r.department_id, d.name
     FROM rules_revisions r
     JOIN roster_member_departments m ON m.department_id = r.department_id AND m.discord_id = ?1
     JOIN roster_departments d ON d.id = r.department_id
     WHERE r.published_at = (SELECT MAX(x.published_at) FROM rules_revisions x WHERE x.department_id = r.department_id)
       AND NOT EXISTS (SELECT 1 FROM rules_acks a WHERE a.revision_id = r.id AND a.discord_id = ?1)`
  ).bind(session.sub).all();
  return (results || []).map((row) => ({ id: row.id, departmentId: row.department_id, departmentName: row.name, summary: row.summary, publishedAt: row.published_at, publishedBy: row.published_by_name || '' }));
}

// For /api/session: the version this person still has to confirm, if any.
async function pendingRulesRevision(env, session) {
  if (!env.DB || session.needsProfile) return null;
  const latest = await latestRulesRevision(env, null);
  if (!latest) return null;
  const acked = await env.DB.prepare('SELECT 1 AS x FROM rules_acks WHERE revision_id = ?1 AND discord_id = ?2').bind(latest.id, session.sub).first();
  return acked ? null : { id: latest.id, summary: latest.summary, publishedAt: latest.published_at, publishedBy: latest.published_by_name || '' };
}

async function publishRulesRevision(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '') || null;
  if (!(await rulesAccess(env, session, departmentId, true))) return json({ ok: false, error: departmentId ? 'Předpisy oddělení zveřejňuje jeho Chief.' : 'Novou verzi předpisů zveřejňují jen správci.' }, 403);
  const summary = String(body?.summary || '').slice(0, 1000).trim();
  if (summary.length < 3) return json({ ok: false, error: 'Napiš krátce, co se v předpisech změnilo.' }, 400);
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM internal_rules WHERE department_id IS ?1').bind(departmentId).first();
  if (!count?.n) return json({ ok: false, error: 'Předpisy jsou prázdné — nejdřív přidej aspoň jednu kapitolu.' }, 400);
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  const name = member?.full_name || session.displayName || null;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO rules_revisions (id, summary, published_at, published_by_id, published_by_name, department_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(id, summary, nowIso, session.sub, name, departmentId),
    // whoever publishes it has obviously read it
    env.DB.prepare('INSERT INTO rules_acks (revision_id, discord_id, member_name, acked_at) VALUES (?1, ?2, ?3, ?4)').bind(id, session.sub, name, nowIso),
  ]);
  await logActivity(env, session, 'rules.publish', summary.slice(0, 120), { id, departmentId });
  if (departmentId) {
    const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
    await postToAnnouncementChannel(env, departmentId, `📜 **Nové předpisy oddělení ${department?.name || ''}**\n${summary}\nPřečti si je a potvrď na webu: ${siteLink(env, `department/${departmentId}/rules`)}`, session.sub);
  } else {
    await botNotify(env, 'rules_published', [], `📜 **Nové znění interních předpisů**\n${summary}\nPřed dalším použitím webu je každý musí přečíst a potvrdit: ${siteLink(env, 'rules')}`);
  }
  return json({ ok: true, id });
}

async function acknowledgeRules(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '') || null;
  if (!(await rulesAccess(env, session, departmentId, false))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const latest = await latestRulesRevision(env, departmentId);
  if (!latest) return json({ ok: true });
  // confirming an older version than the current one doesn't count
  if (String(body?.revisionId || '') !== latest.id) return json({ ok: false, error: 'Předpisy se mezitím změnily — obnov stránku a přečti si nové znění.' }, 409);
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  await env.DB.prepare('INSERT INTO rules_acks (revision_id, discord_id, member_name, acked_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(revision_id, discord_id) DO NOTHING')
    .bind(latest.id, session.sub, member?.full_name || session.displayName || null, new Date().toISOString()).run();
  return json({ ok: true });
}

// Rules page extras: current version, unpublished edits and (for admins) who
// hasn't confirmed yet among active members.
async function rulesRevisionStatus(env, session, departmentId = null) {
  const [latest, changed] = await Promise.all([
    latestRulesRevision(env, departmentId),
    env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(rulesChangedKey(departmentId)).first(),
  ]);
  const status = {
    latest: latest ? { id: latest.id, summary: latest.summary, publishedAt: latest.published_at, publishedBy: latest.published_by_name || '' } : null,
    unpublishedChanges: Boolean(changed?.value) && (!latest || changed.value > latest.published_at),
    myAck: null,
    acks: null,
  };
  if (!latest) return status;
  const mine = await env.DB.prepare('SELECT acked_at FROM rules_acks WHERE revision_id = ?1 AND discord_id = ?2').bind(latest.id, session.sub).first();
  status.myAck = mine?.acked_at || null;
  if (await rulesAccess(env, session, departmentId, true)) {
    const [{ results: members }, { results: acks }] = await Promise.all([
      departmentId
        ? env.DB.prepare('SELECT rm.discord_id, rm.tag, rm.number, rm.full_name FROM roster_member_departments rmd JOIN roster_members rm ON rm.discord_id = rmd.discord_id AND rm.active = 1 WHERE rmd.department_id = ?1 ORDER BY rm.full_name COLLATE NOCASE').bind(departmentId).all()
        : env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all(),
      env.DB.prepare('SELECT discord_id FROM rules_acks WHERE revision_id = ?1').bind(latest.id).all(),
    ]);
    const done = new Set((acks || []).map((row) => row.discord_id));
    const roster = members || [];
    status.acks = {
      confirmed: roster.filter((row) => done.has(row.discord_id)).length,
      total: roster.length,
      pending: roster.filter((row) => !done.has(row.discord_id)).map((row) => `${row.tag}-${row.number} ${row.full_name}`),
    };
  }
  return status;
}

async function saveInternalRule(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '') || null;
  if (!(await rulesAccess(env, session, departmentId, true))) return json({ ok: false, error: departmentId ? 'Předpisy oddělení upravuje jeho Chief.' : 'Interní předpisy upravují jen správci.' }, 403);
  const title = String(body?.title || '').slice(0, 160).trim();
  const content = String(body?.content || '').slice(0, 40000).trim();
  if (!title) return json({ ok: false, error: 'Kapitola musí mít název.' }, 400);
  const nowIso = new Date().toISOString();
  const id = String(body?.id || '').trim();
  const visibleRanks = await cleanVisibleRanks(env, departmentId, body?.visibleRanks);
  if (id) {
    const existing = await env.DB.prepare('SELECT id FROM internal_rules WHERE id = ?1 AND department_id IS ?2').bind(id, departmentId).first();
    if (!existing) return json({ ok: false, error: 'Kapitola nenalezena.' }, 404);
    await env.DB.prepare('UPDATE internal_rules SET title = ?2, content = ?3, updated_at = ?4, updated_by_name = ?5, visible_ranks = ?6 WHERE id = ?1')
      .bind(id, title, content, nowIso, session.displayName || null, visibleRanks).run();
    await logActivity(env, session, 'rules.update', title, { id, departmentId });
    await markRulesChanged(env, departmentId);
    return json({ ok: true, id });
  }
  const last = await env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS n FROM internal_rules WHERE department_id IS ?1').bind(departmentId).first();
  const newId = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO internal_rules (id, title, content, sort_order, created_at, updated_at, updated_by_name, department_id, visible_ranks) VALUES (?1, ?2, ?3, ?4, ?5, ?5, ?6, ?7, ?8)')
    .bind(newId, title, content, (last?.n || 0) + 10, nowIso, session.displayName || null, departmentId, visibleRanks).run();
  await logActivity(env, session, 'rules.create', title, { id: newId, departmentId });
  await markRulesChanged(env, departmentId);
  return json({ ok: true, id: newId });
}

async function moveInternalRule(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '') || null;
  if (!(await rulesAccess(env, session, departmentId, true))) return json({ ok: false, error: 'Předpisy upravuje jen ten, kdo je spravuje.' }, 403);
  const { results } = await env.DB.prepare('SELECT id, sort_order FROM internal_rules WHERE department_id IS ?1 ORDER BY sort_order ASC, created_at ASC').bind(departmentId).all();
  const rows = results || [];
  const index = rows.findIndex((row) => row.id === String(body?.id || ''));
  const target = index + (Number(body?.direction) < 0 ? -1 : 1);
  if (index < 0) return json({ ok: false, error: 'Kapitola nenalezena.' }, 404);
  if (target < 0 || target >= rows.length) return json({ ok: true });
  [rows[index], rows[target]] = [rows[target], rows[index]];
  await env.DB.batch(rows.map((row, position) => env.DB.prepare('UPDATE internal_rules SET sort_order = ?2 WHERE id = ?1').bind(row.id, (position + 1) * 10)));
  await markRulesChanged(env, departmentId);
  return json({ ok: true });
}

async function deleteInternalRule(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const departmentId = String(body?.departmentId || '') || null;
  if (!(await rulesAccess(env, session, departmentId, true))) return json({ ok: false, error: departmentId ? 'Předpisy oddělení upravuje jeho Chief.' : 'Interní předpisy upravují jen správci.' }, 403);
  const row = await env.DB.prepare('SELECT id, title FROM internal_rules WHERE id = ?1 AND department_id IS ?2').bind(String(body?.id || ''), departmentId).first();
  if (!row) return json({ ok: false, error: 'Kapitola nenalezena.' }, 404);
  await env.DB.prepare('DELETE FROM internal_rules WHERE id = ?1').bind(row.id).run();
  await logActivity(env, session, 'rules.delete', row.title, { id: row.id, departmentId });
  await markRulesChanged(env, departmentId);
  return json({ ok: true });
}

// ---------- user-facing changelog ("Co je nového") ----------
// Distinct from the admin activity_log: this is content someone deliberately
// wrote for readers, not an automatic audit trail. Admin-gated like
// announcements (not superadmin-only) since it's a broadcast, not an edit
// to canonical material text.
const CHANGELOG_LIMIT = 100;

async function getChangelog(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const { results } = await env.DB.prepare(
    'SELECT id, title, body, created_by_name, created_at FROM changelog_entries ORDER BY created_at DESC LIMIT ?1'
  ).bind(CHANGELOG_LIMIT).all();
  return json({
    ok: true,
    canManage: isAdmin(session),
    entries: (results || []).map((row) => ({ id: row.id, title: row.title, body: row.body, by: row.created_by_name || '', at: row.created_at })),
  });
}

async function createChangelogEntry(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const title = String(body?.title || '').slice(0, 140).trim();
  const text = String(body?.body || '').slice(0, 4000).trim();
  if (!title || !text) return json({ ok: false, error: 'Vyplň nadpis i text.' }, 400);
  const ping = await resolveAuthorPing(env, session, body?.discordPing);
  if (ping?.error) return json({ ok: false, error: ping.error }, 403);
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    'INSERT INTO changelog_entries (id, title, body, created_by_id, created_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
  ).bind(id, title, text, session.sub, session.displayName || null, nowIso).run();
  await logActivity(env, session, 'changelog.create', title, {});
  await botNotify(env, 'changelog_created', [], `✨ **Co je nového:** ${title}\n${siteLink(env, 'changelog')}`, null, ping);
  return json({ ok: true, id });
}

async function deleteChangelogEntry(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí záznam.' }, 400);
  const row = await env.DB.prepare('SELECT title FROM changelog_entries WHERE id = ?1').bind(id).first();
  await env.DB.prepare('DELETE FROM changelog_entries WHERE id = ?1').bind(id).run();
  if (row) await logActivity(env, session, 'changelog.delete', row.title, {});
  return json({ ok: true });
}

// ---------- záznamy výjezdů (průvodce XABCDE) ----------
// The final report of a call in the XABCDE guide. The responder is always the
// logged-in member (taken from the roster here, never from the client).
// Everyone with web access can read and search them; a saved record can't be
// edited, only deleted by an admin.
const CALL_SEXES = new Set(['Muž', 'Žena', 'Nezjištěno']);
const CALL_TIMELINE_MAX = 600;
const CALL_REPORT_MAX = 60_000;

const cleanLine = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

async function saveCallRecord(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  if (!member) return json({ ok: false, error: 'Záznam může uložit jen člen EMS s volačkou.' }, 403);
  const body = await readJsonBody(request);
  if (!body) return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  const sex = String(body.sex || '');
  const location = cleanLine(body.location, 60);
  const report = String(body.report || '').slice(0, CALL_REPORT_MAX);
  if (!CALL_SEXES.has(sex) || !location) return json({ ok: false, error: 'Vyplň pohlaví a místo převzetí.' }, 400);
  if (!report.trim()) return json({ ok: false, error: 'Záznam je prázdný.' }, 400);
  if (!Array.isArray(body.records) || body.records.length > CALL_TIMELINE_MAX) return json({ ok: false, error: 'Časová osa má nesprávný formát.' }, 400);
  const timeline = body.records.map((record) => ({
    at: Number(record?.at) || 0,
    category: cleanLine(record?.category, 20),
    title: cleanLine(record?.title, 200),
    detail: cleanLine(record?.detail, 300),
    phase: cleanLine(record?.phase, 2),
  })).filter((record) => record.at && record.title);
  const assessment = (Array.isArray(body.assessment) ? body.assessment : []).slice(0, 12)
    .map((item) => ({ label: cleanLine(item?.label, 60), value: cleanLine(item?.value, 300) })).filter((item) => item.label && item.value);
  const riskFlags = (Array.isArray(body.riskFlags) ? body.riskFlags : []).slice(0, 10).map((flag) => cleanLine(flag, 60)).filter(Boolean);
  const patientName = cleanLine(body.patientName, 120);
  const startedAt = Number(body.startedAt) > 0 ? new Date(Number(body.startedAt)).toISOString() : null;
  const callsign = `${member.tag}-${member.number}`;
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO call_records (id, patient_name, patient_sex, location, responder_id, responder_name, responder_callsign, started_at, created_at,
       deceased, outcome, risk_flags, assessment, timeline, report, search_patient, search_responder)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)`
  ).bind(
    id, patientName, sex, location, session.sub, member.full_name, callsign, startedAt, new Date().toISOString(),
    body.deceased === true ? 1 : 0, cleanLine(body.outcome, 200), JSON.stringify(riskFlags), JSON.stringify(assessment), JSON.stringify(timeline), report,
    foldText(patientName), foldText(`${callsign} ${member.full_name}`),
  ).run();
  await duty().activity(env, session.sub); // a call record = still on duty
  return json({ ok: true, id });
}

// Newest first, 30 at a time. `q` searches the patient, the responder or both
// (`in`), without accents or case; `from`/`to` are YYYY-MM-DD (Prague days are
// close enough to UTC dates for a filter); `before` pages further back.
async function listCallRecords(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const params = new URL(request.url).searchParams;
  const where = [];
  const binds = [];
  const add = (sql, value) => { binds.push(value); where.push(sql.replace('?', `?${binds.length}`)); };
  const query = foldText(params.get('q') || '').trim().slice(0, 80);
  if (query) {
    const field = params.get('in');
    const like = `%${query.replace(/[%_]/g, '')}%`;
    if (field === 'patient') add('search_patient LIKE ?', like);
    else if (field === 'responder') add('search_responder LIKE ?', like);
    else { binds.push(like); where.push(`(search_patient LIKE ?${binds.length} OR search_responder LIKE ?${binds.length})`); }
  }
  if (params.get('mine') === '1') add('responder_id = ?', session.sub);
  const day = /^\d{4}-\d{2}-\d{2}$/;
  if (day.test(params.get('from') || '')) add('created_at >= ?', `${params.get('from')}T00:00:00.000Z`);
  if (day.test(params.get('to') || '')) add('created_at <= ?', `${params.get('to')}T23:59:59.999Z`);
  // Cursor "created_at|id": records saved in the same millisecond still page correctly.
  const [beforeAt, beforeId] = String(params.get('before') || '').slice(0, 90).split('|');
  if (beforeAt && beforeId) {
    binds.push(beforeAt, beforeId);
    where.push(`(created_at < ?${binds.length - 1} OR (created_at = ?${binds.length - 1} AND id < ?${binds.length}))`);
  }
  const { results } = await env.DB.prepare(
    `SELECT id, patient_name, patient_sex, location, responder_id, responder_name, responder_callsign, started_at, created_at, deceased, outcome
     FROM call_records ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC LIMIT 31`
  ).bind(...binds).all();
  const rows = results || [];
  return json({
    ok: true,
    canDelete: isAdmin(session),
    records: rows.slice(0, 30).map((row) => ({
      id: row.id,
      patientName: row.patient_name,
      sex: row.patient_sex,
      location: row.location,
      responder: { id: row.responder_id, name: row.responder_name, callsign: row.responder_callsign },
      startedAt: row.started_at,
      createdAt: row.created_at,
      deceased: Boolean(row.deceased),
      outcome: row.outcome,
    })),
    nextBefore: rows.length > 30 ? `${rows[29].created_at}|${rows[29].id}` : null,
  });
}

async function getCallRecord(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const id = String(new URL(request.url).searchParams.get('id') || '');
  const row = await env.DB.prepare('SELECT * FROM call_records WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Záznam nenalezen.' }, 404);
  const parse = (value) => { try { return JSON.parse(value); } catch { return []; } };
  return json({
    ok: true,
    canDelete: isAdmin(session),
    record: {
      id: row.id,
      patientName: row.patient_name,
      sex: row.patient_sex,
      location: row.location,
      responder: { id: row.responder_id, name: row.responder_name, callsign: row.responder_callsign },
      startedAt: row.started_at,
      createdAt: row.created_at,
      deceased: Boolean(row.deceased),
      outcome: row.outcome,
      riskFlags: parse(row.risk_flags),
      assessment: parse(row.assessment),
      timeline: parse(row.timeline),
      report: row.report,
    },
  });
}

async function deleteCallRecord(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Záznam může smazat jen správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const id = String((await readJsonBody(request))?.id || '');
  const row = await env.DB.prepare('SELECT patient_name, responder_callsign, responder_name, created_at FROM call_records WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Záznam nenalezen.' }, 404);
  await env.DB.prepare('DELETE FROM call_records WHERE id = ?1').bind(id).run();
  await logActivity(env, session, 'call_record.delete', `${row.patient_name || 'Neznámá osoba'} — ${row.responder_callsign} ${row.responder_name} (${row.created_at.slice(0, 10)})`, { id });
  return json({ ok: true });
}

// ---------- ceník ošetření a úkonů ----------
// Sections (Zlomeniny, Střelné rány…) with items at a fixed price in whole
// dollars. Everyone logged in reads it (the invoice calculator); only admins
// change it.
const PRICE_MAX = 10_000_000;

async function readJsonBody(request) {
  try { return await request.json(); } catch { return null; }
}

async function getPricing(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const [{ results: sections }, { results: items }] = await Promise.all([
    env.DB.prepare('SELECT id, name FROM price_sections ORDER BY sort_order ASC, name ASC').all(),
    env.DB.prepare('SELECT id, section_id, name, price, note, updated_by_name, updated_at FROM price_items ORDER BY sort_order ASC, name ASC').all(),
  ]);
  const bySection = new Map((sections || []).map((section) => [section.id, { id: section.id, name: section.name, items: [] }]));
  for (const item of (items || [])) {
    bySection.get(item.section_id)?.items.push({ id: item.id, name: item.name, price: item.price, note: item.note || '', updatedBy: item.updated_by_name || '', updatedAt: item.updated_at });
  }
  return json({ ok: true, canManage: isAdmin(session), sections: [...bySection.values()] });
}

async function savePriceSection(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readJsonBody(request);
  const name = String(body?.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!name) return json({ ok: false, error: 'Vyplň název sekce.' }, 400);
  const nowIso = new Date().toISOString();
  let id = body?.id ? String(body.id) : null;
  if (id) {
    const result = await env.DB.prepare('UPDATE price_sections SET name = ?2 WHERE id = ?1').bind(id, name).run();
    if (!result?.meta?.changes) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  } else {
    id = crypto.randomUUID();
    const max = await env.DB.prepare('SELECT MAX(sort_order) AS m FROM price_sections').first();
    await env.DB.prepare('INSERT INTO price_sections (id, name, sort_order, created_at) VALUES (?1, ?2, ?3, ?4)').bind(id, name, (max?.m || 0) + 10, nowIso).run();
  }
  await logActivity(env, session, 'pricing.section_save', name, { id });
  return json({ ok: true, id });
}

async function deletePriceSection(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const id = String((await readJsonBody(request))?.id || '');
  const row = await env.DB.prepare('SELECT name FROM price_sections WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Sekce nenalezena.' }, 404);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM price_items WHERE section_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM price_sections WHERE id = ?1').bind(id),
  ]);
  await logActivity(env, session, 'pricing.section_delete', row.name, { id });
  return json({ ok: true });
}

async function savePriceItem(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readJsonBody(request);
  const name = String(body?.name || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const note = String(body?.note || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const price = Number(body?.price);
  const sectionId = String(body?.sectionId || '');
  if (!name) return json({ ok: false, error: 'Vyplň název úkonu.' }, 400);
  if (!Number.isInteger(price) || price < 0 || price > PRICE_MAX) return json({ ok: false, error: 'Cena musí být celé číslo v dolarech (0 až 10 000 000).' }, 400);
  if (!(await env.DB.prepare('SELECT 1 AS x FROM price_sections WHERE id = ?1').bind(sectionId).first())) return json({ ok: false, error: 'Vyber sekci.' }, 400);
  const nowIso = new Date().toISOString();
  let id = body?.id ? String(body.id) : null;
  if (id) {
    const result = await env.DB.prepare('UPDATE price_items SET section_id = ?2, name = ?3, price = ?4, note = ?5, updated_by_name = ?6, updated_at = ?7 WHERE id = ?1')
      .bind(id, sectionId, name, price, note, session.displayName || null, nowIso).run();
    if (!result?.meta?.changes) return json({ ok: false, error: 'Úkon nenalezen.' }, 404);
  } else {
    id = crypto.randomUUID();
    const max = await env.DB.prepare('SELECT MAX(sort_order) AS m FROM price_items WHERE section_id = ?1').bind(sectionId).first();
    await env.DB.prepare('INSERT INTO price_items (id, section_id, name, price, note, sort_order, updated_by_name, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
      .bind(id, sectionId, name, price, note, (max?.m || 0) + 10, session.displayName || null, nowIso).run();
  }
  await logActivity(env, session, 'pricing.item_save', `${name} — $${price}`, { id, sectionId });
  return json({ ok: true, id });
}

async function deletePriceItem(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const id = String((await readJsonBody(request))?.id || '');
  const row = await env.DB.prepare('SELECT name FROM price_items WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Úkon nenalezen.' }, 404);
  await env.DB.prepare('DELETE FROM price_items WHERE id = ?1').bind(id).run();
  await logActivity(env, session, 'pricing.item_delete', row.name, { id });
  return json({ ok: true });
}

// Moves a section, or an item within its section, one place up or down.
async function movePriceEntry(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const body = await readJsonBody(request);
  const isSection = body?.kind === 'section';
  const dir = Number(body?.dir) < 0 ? -1 : 1;
  const id = String(body?.id || '');
  const table = isSection ? 'price_sections' : 'price_items';
  const current = await env.DB.prepare(`SELECT id, sort_order${isSection ? '' : ', section_id'} FROM ${table} WHERE id = ?1`).bind(id).first();
  if (!current) return json({ ok: false, error: 'Nenalezeno.' }, 404);
  const { results } = isSection
    ? await env.DB.prepare('SELECT id, sort_order FROM price_sections ORDER BY sort_order ASC, name ASC').all()
    : await env.DB.prepare('SELECT id, sort_order FROM price_items WHERE section_id = ?1 ORDER BY sort_order ASC, name ASC').bind(current.section_id).all();
  const list = results || [];
  const index = list.findIndex((row) => row.id === id);
  const other = list[index + dir];
  if (!other) return json({ ok: true, moved: false });
  // Renumber so equal sort_orders can't make the swap a no-op.
  [list[index], list[index + dir]] = [list[index + dir], list[index]];
  await env.DB.batch(list.map((row, position) => env.DB.prepare(`UPDATE ${table} SET sort_order = ?2 WHERE id = ?1`).bind(row.id, (position + 1) * 10)));
  return json({ ok: true, moved: true });
}

// ---------- uniforms ("Oblečení") ----------
// Dress code per rank. A rank here is the roster tag (the callsign prefix,
// e.g. "EMT", "PM") — the same thing people see as their hodnost. Members only
// ever receive uniforms tagged with their own current tag (filtered in SQL,
// not just hidden in the UI); admins/superadmins see and manage all of them.
// Every uniform has a women's and a men's side (FiveM clothing numbers differ
// per ped model), each with its own markdown description and photos.
// Images live in the same R2 bucket as department attachments, under "uniforms/".
const UNIFORM_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const UNIFORM_PART_LIMIT = 30;
const UNIFORM_TEXTURE_LIMIT = 12;

// FiveM clothing parts: a label, the drawable (model) number and one or more
// texture numbers that are all allowed. Anything malformed is dropped.
function cleanUniformParts(raw) {
  if (!Array.isArray(raw)) return [];
  const number = (value) => String(value ?? '').trim().replace(/[^0-9]/g, '').slice(0, 5);
  return raw.slice(0, UNIFORM_PART_LIMIT).map((part) => ({
    label: String(part?.label || '').replace(/\s+/g, ' ').trim().slice(0, 40),
    model: number(part?.model),
    textures: [...new Set((Array.isArray(part?.textures) ? part.textures : []).map(number).filter(Boolean))].slice(0, UNIFORM_TEXTURE_LIMIT),
  })).filter((part) => part.label);
}

function parseUniformParts(value) {
  try { return cleanUniformParts(JSON.parse(value || '[]')); } catch { return []; }
}
const UNIFORM_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

async function currentRosterTag(env, session) {
  const row = await env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  return row?.tag || null;
}

// Rank uniforms are managed by admins; a department's own uniforms also by
// that department's Chief. null = no such uniform.
async function canManageUniform(env, session, uniformId) {
  const row = await env.DB.prepare('SELECT department_id FROM uniforms WHERE id = ?1').bind(uniformId).first();
  if (!row) return null;
  return row.department_id ? canEditDepartment(env, session, row.department_id) : isAdmin(session);
}

async function canViewUniform(env, session, uniformId) {
  if (isAdmin(session)) return true;
  const owner = await env.DB.prepare('SELECT department_id FROM uniforms WHERE id = ?1').bind(uniformId).first();
  if (owner?.department_id) return canViewDepartment(env, session, owner.department_id);
  const tag = await currentRosterTag(env, session);
  if (!tag) return false;
  const row = await env.DB.prepare('SELECT 1 AS x FROM uniform_ranks WHERE uniform_id = ?1 AND tag = ?2').bind(uniformId, tag).first();
  return Boolean(row);
}

// One entry per distinct tag, labelled with the position names that use it
// (several positions can share a tag, e.g. Director ← Hospital/Deputy Director).
function rankOptionsFromPositions(positions) {
  const byTag = new Map();
  for (const position of positions) {
    if (!byTag.has(position.tag)) byTag.set(position.tag, []);
    byTag.get(position.tag).push(position.name);
  }
  return [...byTag.entries()].map(([tag, names]) => ({ tag, names }));
}

// A copied uniform shares its pictures with the original; the file goes only
// once no uniform points at it.
async function deleteUniformObject(env, key) {
  if (!env.DEPT_FILES || !key) return;
  const used = await env.DB.prepare('SELECT 1 AS x FROM uniform_images WHERE r2_key = ?1 LIMIT 1').bind(key).first().catch(() => ({ x: 1 }));
  if (!used) await env.DEPT_FILES.delete(key).catch(() => {});
}

async function getUniforms(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const departmentId = String(new URL(request.url).searchParams.get('department') || '').trim();
  if (departmentId) return getDepartmentUniforms(env, session, departmentId);
  const admin = isAdmin(session);
  const myTag = await currentRosterTag(env, session);
  if (!admin && !myTag) return json({ ok: true, canManage: false, myTag: null, ranks: [], uniforms: [] });

  const [uniformResult, rankResult, imageResult, positions] = await Promise.all([
    admin
      ? env.DB.prepare('SELECT id, title, variant, body_female, body_male, parts_female, parts_male, updated_by_name, updated_at FROM uniforms WHERE department_id IS NULL ORDER BY sort_order ASC, title ASC').all()
      : env.DB.prepare(
          `SELECT u.id, u.title, u.variant, u.body_female, u.body_male, u.parts_female, u.parts_male, u.updated_by_name, u.updated_at
           FROM uniforms u JOIN uniform_ranks r ON r.uniform_id = u.id
           WHERE r.tag = ?1 AND u.department_id IS NULL ORDER BY u.sort_order ASC, u.title ASC`
        ).bind(myTag).all(),
    admin ? env.DB.prepare('SELECT uniform_id, tag FROM uniform_ranks').all() : null,
    env.DB.prepare('SELECT id, uniform_id, gender, filename, content_type FROM uniform_images ORDER BY uploaded_at ASC').all(),
    admin ? loadRosterPositions(env) : [],
  ]);

  const uniformRows = uniformResult.results || [];
  const visibleIds = new Set(uniformRows.map((row) => row.id));
  const tagsByUniform = new Map();
  for (const row of (rankResult?.results || [])) {
    if (!tagsByUniform.has(row.uniform_id)) tagsByUniform.set(row.uniform_id, []);
    tagsByUniform.get(row.uniform_id).push(row.tag);
  }
  const imagesByUniform = new Map();
  for (const row of (imageResult.results || [])) {
    if (!visibleIds.has(row.uniform_id)) continue;
    if (!imagesByUniform.has(row.uniform_id)) imagesByUniform.set(row.uniform_id, { female: [], male: [] });
    const side = row.gender === 'female' ? 'female' : 'male';
    imagesByUniform.get(row.uniform_id)[side].push({ id: row.id, filename: row.filename, contentType: row.content_type });
  }

  return json({
    ok: true,
    canManage: admin,
    myTag,
    ranks: admin ? rankOptionsFromPositions(positions) : [],
    uniforms: uniformRows.map((row) => ({
      id: row.id,
      title: row.title,
      variant: row.variant || '',
      female: { body: row.body_female || '', parts: parseUniformParts(row.parts_female), images: imagesByUniform.get(row.id)?.female || [] },
      male: { body: row.body_male || '', parts: parseUniformParts(row.parts_male), images: imagesByUniform.get(row.id)?.male || [] },
      updatedBy: row.updated_by_name || '',
      updatedAt: row.updated_at,
      ...(admin ? { tags: tagsByUniform.get(row.id) || [] } : {}),
    })),
  });
}

function uniformSideJson(row, images, side) {
  return {
    body: row[`body_${side}`] || '',
    parts: parseUniformParts(row[`parts_${side}`]),
    images: images.get(row.id)?.[side] || [],
  };
}

// A department's own uniforms — everyone in the department sees all of them.
async function getDepartmentUniforms(env, session, departmentId) {
  const department = await env.DB.prepare('SELECT id FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Tohle oddělení nemáš přidělené.' }, 403);
  const [{ results: rows }, { results: imageRows }, canManage] = await Promise.all([
    env.DB.prepare('SELECT id, title, variant, body_female, body_male, parts_female, parts_male, updated_by_name, updated_at FROM uniforms WHERE department_id = ?1 ORDER BY sort_order ASC, title ASC').bind(departmentId).all(),
    env.DB.prepare('SELECT i.id, i.uniform_id, i.gender, i.filename, i.content_type FROM uniform_images i JOIN uniforms u ON u.id = i.uniform_id WHERE u.department_id = ?1 ORDER BY i.uploaded_at ASC').bind(departmentId).all(),
    canEditDepartment(env, session, departmentId),
  ]);
  const images = new Map();
  for (const row of (imageRows || [])) {
    if (!images.has(row.uniform_id)) images.set(row.uniform_id, { female: [], male: [] });
    images.get(row.uniform_id)[row.gender === 'female' ? 'female' : 'male'].push({ id: row.id, filename: row.filename, contentType: row.content_type });
  }
  return json({
    ok: true,
    departmentId,
    canManage,
    myTag: null,
    ranks: [],
    uniforms: (rows || []).map((row) => ({
      id: row.id,
      title: row.title,
      variant: row.variant || '',
      female: uniformSideJson(row, images, 'female'),
      male: uniformSideJson(row, images, 'male'),
      updatedBy: row.updated_by_name || '',
      updatedAt: row.updated_at,
    })),
  });
}

async function saveUniform(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  // A department uniform belongs to that department for good and needs no ranks.
  const departmentId = String(body?.departmentId || '').trim() || null;
  if (departmentId) {
    if (!(await env.DB.prepare('SELECT id FROM roster_departments WHERE id = ?1').bind(departmentId).first())) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
    if (!(await canEditDepartment(env, session, departmentId))) return json({ ok: false, error: 'Jen Chief tohoto oddělení nebo správce.' }, 403);
  } else if (!isAdmin(session)) {
    return json({ ok: false, error: 'Jen pro správce.' }, 403);
  }
  const title = String(body?.title || '').slice(0, 120).trim();
  const variant = String(body?.variant || '').slice(0, 60).trim();
  const bodyFemale = String(body?.bodyFemale || '').slice(0, 8000).trim();
  const bodyMale = String(body?.bodyMale || '').slice(0, 8000).trim();
  const partsFemale = JSON.stringify(cleanUniformParts(body?.partsFemale));
  const partsMale = JSON.stringify(cleanUniformParts(body?.partsMale));
  const requestedTags = Array.isArray(body?.tags) ? [...new Set(body.tags.map((tag) => String(tag).trim()).filter(Boolean))] : [];
  if (!title) return json({ ok: false, error: 'Vyplň název oblečení.' }, 400);
  const tags = departmentId ? [] : requestedTags;
  if (!departmentId) {
    if (!tags.length) return json({ ok: false, error: 'Vyber aspoň jednu hodnost, pro kterou oblečení platí.' }, 400);
    const knownTags = new Set((await loadRosterPositions(env)).map((position) => position.tag));
    const unknown = tags.filter((tag) => !knownTags.has(tag));
    if (unknown.length) return json({ ok: false, error: `Neznámá hodnost: ${unknown.join(', ')}` }, 400);
  }

  const nowIso = new Date().toISOString();
  let id = body?.id ? String(body.id).trim() : null;
  let upsert;
  if (id) {
    const existing = await env.DB.prepare('SELECT id, department_id FROM uniforms WHERE id = ?1').bind(id).first();
    if (!existing) return json({ ok: false, error: 'Oblečení nenalezeno.' }, 404);
    if ((existing.department_id || null) !== departmentId) return json({ ok: false, error: 'Oblečení patří jinam.' }, 400);
    upsert = env.DB.prepare('UPDATE uniforms SET title = ?2, variant = ?3, body_female = ?4, body_male = ?5, updated_by_id = ?6, updated_by_name = ?7, updated_at = ?8, parts_female = ?9, parts_male = ?10 WHERE id = ?1')
      .bind(id, title, variant, bodyFemale, bodyMale, session.sub, session.displayName || null, nowIso, partsFemale, partsMale);
  } else {
    id = crypto.randomUUID();
    const max = await env.DB.prepare('SELECT MAX(sort_order) AS m FROM uniforms').first();
    upsert = env.DB.prepare('INSERT INTO uniforms (id, title, variant, body_female, body_male, sort_order, updated_by_id, updated_by_name, updated_at, parts_female, parts_male, department_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)')
      .bind(id, title, variant, bodyFemale, bodyMale, (max?.m || 0) + 10, session.sub, session.displayName || null, nowIso, partsFemale, partsMale, departmentId);
  }
  await env.DB.batch([
    upsert,
    env.DB.prepare('DELETE FROM uniform_ranks WHERE uniform_id = ?1').bind(id),
    ...tags.map((tag) => env.DB.prepare('INSERT INTO uniform_ranks (uniform_id, tag) VALUES (?1, ?2)').bind(id, tag)),
  ]);
  await logActivity(env, session, 'uniform.save', `${title}${variant ? ` (${variant})` : ''} → ${departmentId ? `oddělení ${departmentId}` : tags.join(', ')}`, { id, departmentId });
  return json({ ok: true, id });
}

async function deleteUniform(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí oblečení.' }, 400);
  const row = await env.DB.prepare('SELECT title FROM uniforms WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Oblečení nenalezeno.' }, 404);
  if (!(await canManageUniform(env, session, id))) return json({ ok: false, error: 'Tohle oblečení upravovat nemůžeš.' }, 403);
  const { results: imageRows } = await env.DB.prepare('SELECT r2_key FROM uniform_images WHERE uniform_id = ?1').bind(id).all();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM uniforms WHERE id = ?1').bind(id),
    env.DB.prepare('DELETE FROM uniform_ranks WHERE uniform_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM uniform_images WHERE uniform_id = ?1').bind(id),
  ]);
  for (const image of (imageRows || [])) await deleteUniformObject(env, image.r2_key);
  await logActivity(env, session, 'uniform.delete', row.title, { id });
  return json({ ok: true });
}

async function uploadUniformImage(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const uniformId = String(form.get('uniformId') || '').trim();
  const gender = String(form.get('gender') || '');
  const file = form.get('file');
  if (!uniformId || !(file instanceof File)) return json({ ok: false, error: 'Chybí oblečení nebo obrázek.' }, 400);
  if (gender !== 'female' && gender !== 'male') return json({ ok: false, error: 'Vyber, jestli je obrázek pro ženy, nebo pro muže.' }, 400);
  const uniform = await env.DB.prepare('SELECT title FROM uniforms WHERE id = ?1').bind(uniformId).first();
  if (!uniform) return json({ ok: false, error: 'Oblečení nenalezeno.' }, 404);
  if (!(await canManageUniform(env, session, uniformId))) return json({ ok: false, error: 'Tohle oblečení upravovat nemůžeš.' }, 403);
  if (!UNIFORM_IMAGE_TYPES.has(file.type)) return json({ ok: false, error: 'Povolené jsou jen obrázky (PNG/JPEG/WEBP/GIF).' }, 400);
  if (file.size > UNIFORM_IMAGE_MAX_BYTES) return json({ ok: false, error: 'Obrázek je moc velký (max 5 MB).' }, 400);
  // One photo per side (women / men).
  const taken = await env.DB.prepare('SELECT COUNT(*) AS n FROM uniform_images WHERE uniform_id = ?1 AND gender = ?2').bind(uniformId, gender).first();
  if (taken?.n) return json({ ok: false, error: 'Tahle strana už obrázek má — nejdřív ho smaž, pak nahraj nový.' }, 409);

  const id = crypto.randomUUID();
  const filename = String(file.name || 'obrazek').slice(0, 180);
  const r2Key = `uniforms/${uniformId}/${id}-${filename}`;
  await env.DEPT_FILES.put(r2Key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  await env.DB.prepare(
    'INSERT INTO uniform_images (id, uniform_id, gender, filename, content_type, size, r2_key, uploaded_by_id, uploaded_by_name, uploaded_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)'
  ).bind(id, uniformId, gender, filename, file.type, file.size, r2Key, session.sub, session.displayName || null, new Date().toISOString()).run();
  await logActivity(env, session, 'uniform.image_upload', `${uniform.title} (${gender === 'female' ? 'ženy' : 'muži'}) — ${filename}`, { uniformId });
  return json({ ok: true, id, gender, filename, contentType: file.type });
}

async function getUniformImage(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  const id = String(new URL(request.url).searchParams.get('id') || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí obrázek.' }, 400);
  const row = await env.DB.prepare('SELECT uniform_id, filename, content_type, r2_key FROM uniform_images WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Obrázek nenalezen.' }, 404);
  if (!(await canViewUniform(env, session, row.uniform_id))) return json({ ok: false, error: 'Tohle oblečení není pro tvou hodnost.' }, 403);
  const object = await env.DEPT_FILES.get(row.r2_key);
  if (!object) return json({ ok: false, error: 'Soubor nenalezen v úložišti.' }, 404);
  return new Response(object.body, {
    headers: { ...securityHeaders(row.content_type), 'Content-Disposition': contentDisposition(row.filename) },
  });
}

async function deleteUniformImage(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  if (!id) return json({ ok: false, error: 'Chybí obrázek.' }, 400);
  const row = await env.DB.prepare('SELECT filename, r2_key, uniform_id FROM uniform_images WHERE id = ?1').bind(id).first();
  if (!row) return json({ ok: false, error: 'Obrázek nenalezen.' }, 404);
  if (!(await canManageUniform(env, session, row.uniform_id))) return json({ ok: false, error: 'Tohle oblečení upravovat nemůžeš.' }, 403);
  await env.DB.prepare('DELETE FROM uniform_images WHERE id = ?1').bind(id).run();
  await deleteUniformObject(env, row.r2_key);
  await logActivity(env, session, 'uniform.image_delete', row.filename, null);
  return json({ ok: true });
}

// ---------- vozidla ----------
// Admins manage the fleet. Everyone else sees only the vehicles they're
// assigned to — personally, through a department, or through their rank —
// and whoever "odpovídá za vůz" (lead) can message everyone assigned to it.
const VEHICLE_KINDS = { ambulance: 'Sanitka', qrv: 'QRV', helicopter: 'Vrtulník', other: 'Jiné' };
const VEHICLE_STATUSES = { active: 'V provozu', service: 'V servisu', retired: 'Vyřazeno' };
const VEHICLE_SCOPES = new Set(['person', 'department', 'tag']);
const VEHICLE_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const VEHICLE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const VEHICLE_NOTICE_COOLDOWN_MS = 5 * 60e3;

async function vehicleViewer(env, session) {
  const [member, { results }, msu] = await Promise.all([
    env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first(),
    env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all(),
    env.DB.prepare('SELECT 1 AS x FROM msu_certs WHERE discord_id = ?1 AND revoked_at IS NULL').bind(session.sub).first(),
  ]);
  return { discordId: session.sub, tag: member?.tag || null, departments: new Set((results || []).map((row) => row.department_id)), msu: Boolean(msu) };
}

// QRV/SUV vehicles need the MSU certificate: without it a member neither sees
// nor uses one, even when their rank or department is assigned to it.
const MSU_VEHICLE_KINDS = new Set(['qrv']);

// 'lead' | 'user' | null — how this person relates to a vehicle.
function vehicleRoleFor(assignments, viewer, kind = null) {
  if (MSU_VEHICLE_KINDS.has(kind) && viewer.msu === false) return null;
  let role = null;
  for (const assignment of assignments) {
    const matches = (assignment.scope === 'person' && assignment.ref === viewer.discordId)
      || (assignment.scope === 'department' && viewer.departments.has(assignment.ref))
      || (assignment.scope === 'tag' && viewer.tag && assignment.ref === viewer.tag);
    if (!matches) continue;
    if (assignment.scope === 'person' && assignment.role === 'lead') return 'lead';
    role = 'user';
  }
  return role;
}

async function loadVehicle(env, id) {
  const vehicle = id ? await env.DB.prepare('SELECT * FROM vehicles WHERE id = ?1').bind(id).first() : null;
  if (!vehicle) return null;
  const { results } = await env.DB.prepare('SELECT scope, ref, role FROM vehicle_assignments WHERE vehicle_id = ?1').bind(id).all();
  return { vehicle, assignments: results || [] };
}

// Every active roster member the vehicle is assigned to (all three scopes).
async function vehicleAudience(env, assignments, kind = null) {
  const ids = new Set();
  const people = assignments.filter((a) => a.scope === 'person').map((a) => a.ref);
  const departments = assignments.filter((a) => a.scope === 'department').map((a) => a.ref);
  const tags = assignments.filter((a) => a.scope === 'tag').map((a) => a.ref);
  const inList = (list) => list.map((_, i) => `?${i + 1}`).join(',');
  if (people.length) {
    const { results } = await env.DB.prepare(`SELECT discord_id FROM roster_members WHERE active = 1 AND discord_id IN (${inList(people)})`).bind(...people).all();
    for (const row of (results || [])) ids.add(row.discord_id);
  }
  if (departments.length) {
    const { results } = await env.DB.prepare(
      `SELECT d.discord_id FROM roster_member_departments d JOIN roster_members m ON m.discord_id = d.discord_id AND m.active = 1 WHERE d.department_id IN (${inList(departments)})`
    ).bind(...departments).all();
    for (const row of (results || [])) ids.add(row.discord_id);
  }
  if (tags.length) {
    const { results } = await env.DB.prepare(`SELECT discord_id FROM roster_members WHERE active = 1 AND tag IN (${inList(tags)})`).bind(...tags).all();
    for (const row of (results || [])) ids.add(row.discord_id);
  }
  if (MSU_VEHICLE_KINDS.has(kind)) {
    const certified = await msuCertifiedIds(env);
    return [...ids].filter((id) => certified.has(id));
  }
  return [...ids];
}

async function getVehicles(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const admin = isAdmin(session);
  const [viewer, vehicleResult, assignmentResult, rosterResult, deptMemberResult, departments, positions, defectResult, kindImageResult] = await Promise.all([
    vehicleViewer(env, session),
    env.DB.prepare("SELECT * FROM vehicles ORDER BY CASE status WHEN 'retired' THEN 1 ELSE 0 END, callsign COLLATE NOCASE ASC").all(),
    env.DB.prepare('SELECT vehicle_id, scope, ref, role FROM vehicle_assignments').all(),
    env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag ASC, number ASC').all(),
    env.DB.prepare('SELECT discord_id, department_id FROM roster_member_departments').all(),
    loadRosterDepartments(env),
    loadRosterPositions(env),
    env.DB.prepare('SELECT * FROM vehicle_defects ORDER BY reported_at DESC').all(),
    env.DB.prepare('SELECT kind, updated_at FROM vehicle_kind_images').all(),
  ]);
  const members = rosterResult.results || [];
  const defectsByVehicle = new Map();
  for (const row of (defectResult.results || [])) {
    if (!defectsByVehicle.has(row.vehicle_id)) defectsByVehicle.set(row.vehicle_id, []);
    defectsByVehicle.get(row.vehicle_id).push({
      id: row.id, description: row.description, reportedBy: row.reported_by_name || '', reportedAt: row.reported_at,
      fixedAt: row.fixed_at || null, fixedBy: row.fixed_by_name || '', fixNote: row.fix_note || '',
    });
  }
  const memberById = new Map(members.map((row) => [row.discord_id, row]));
  const departmentName = new Map(departments.map((department) => [department.id, department.name]));
  const rankNames = new Map(rankOptionsFromPositions(positions).map((rank) => [rank.tag, rank.names.join(' / ')]));
  const assignmentsByVehicle = new Map();
  for (const row of (assignmentResult.results || [])) {
    if (!assignmentsByVehicle.has(row.vehicle_id)) assignmentsByVehicle.set(row.vehicle_id, []);
    assignmentsByVehicle.get(row.vehicle_id).push(row);
  }
  const personLabel = (discordId) => {
    const member = memberById.get(discordId);
    return member ? { name: member.full_name, callsign: `${member.tag}-${member.number}` } : { name: 'Neaktivní člen', callsign: '' };
  };

  const vehicles = [];
  for (const row of (vehicleResult.results || [])) {
    const assignments = assignmentsByVehicle.get(row.id) || [];
    const myRole = vehicleRoleFor(assignments, viewer, row.kind);
    if (!admin && !myRole) continue;
    vehicles.push({
      id: row.id, callsign: row.callsign, model: row.model || '', plate: row.plate || '',
      kind: row.kind, status: row.status, note: row.note || '',
      topicId: row.topic_id || '', topicTitle: row.topic_title || '',
      image: row.image_key ? { version: row.updated_at } : null,
      myRole,
      leads: assignments.filter((a) => a.scope === 'person' && a.role === 'lead').map((a) => ({ discordId: a.ref, ...personLabel(a.ref) })),
      // who may drive it, shown on every card: ranks, departments, then people
      usedBy: assignments.filter((a) => a.role !== 'lead')
        .map((a) => (a.scope === 'person'
          ? { scope: 'person', label: [personLabel(a.ref).callsign, personLabel(a.ref).name].filter(Boolean).join(' ') }
          : { scope: a.scope, label: a.scope === 'department' ? (departmentName.get(a.ref) || a.ref) : a.ref, title: a.scope === 'tag' ? (rankNames.get(a.ref) || '') : '' }))
        .sort((x, y) => ['tag', 'department', 'person'].indexOf(x.scope) - ['tag', 'department', 'person'].indexOf(y.scope) || x.label.localeCompare(y.label, 'cs')),
      openDefects: (defectsByVehicle.get(row.id) || []).filter((defect) => !defect.fixedAt),
      defectHistory: (defectsByVehicle.get(row.id) || []).filter((defect) => defect.fixedAt).slice(0, 15),
      updatedAt: row.updated_at, updatedBy: row.updated_by_name || '',
      ...(admin ? {
        assignments: assignments.map((a) => ({
          scope: a.scope, ref: a.ref, role: a.role,
          ...(a.scope === 'person' ? personLabel(a.ref) : { name: a.scope === 'department' ? (departmentName.get(a.ref) || a.ref) : (rankNames.get(a.ref) || a.ref), callsign: a.scope === 'tag' ? a.ref : '' }),
        })),
      } : {}),
    });
  }

  let unassigned = null;
  const msuSet = admin ? await msuCertifiedIds(env) : null;
  if (admin) {
    // Who has no vehicle at all (retired vehicles don't count).
    const departmentsByMember = new Map();
    for (const row of (deptMemberResult.results || [])) {
      if (!departmentsByMember.has(row.discord_id)) departmentsByMember.set(row.discord_id, new Set());
      departmentsByMember.get(row.discord_id).add(row.department_id);
    }
    const certified = msuSet;
    const liveAssignments = (vehicleResult.results || []).filter((row) => row.status !== 'retired').map((row) => ({ kind: row.kind, list: assignmentsByVehicle.get(row.id) || [] }));
    unassigned = members
      .filter((member) => {
        const who = { discordId: member.discord_id, tag: member.tag, departments: departmentsByMember.get(member.discord_id) || new Set() };
        who.msu = certified.has(member.discord_id);
        return !liveAssignments.some(({ kind, list }) => vehicleRoleFor(list, who, kind));
      })
      .map((member) => ({ discordId: member.discord_id, name: member.full_name, callsign: `${member.tag}-${member.number}` }));
  }

  return json({
    ok: true,
    canManage: admin,
    vehicles,
    unassigned,
    kinds: VEHICLE_KINDS,
    // shared photo per type: { ambulance: <version> } — used when a vehicle has none of its own
    kindImages: Object.fromEntries((kindImageResult.results || []).map((row) => [row.kind, row.updated_at])),
    statuses: VEHICLE_STATUSES,
    ...(admin ? {
      options: {
        members: members.map((member) => ({ discordId: member.discord_id, name: member.full_name, callsign: `${member.tag}-${member.number}`, msu: msuSet.has(member.discord_id) })),
        departments: departments.map((department) => ({ id: department.id, name: department.name })),
        ranks: [...rankNames].map(([tag, names]) => ({ tag, names })),
      },
    } : {}),
  });
}

async function saveVehicle(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const id = String(body?.id || '').trim();
  const callsign = String(body?.callsign || '').slice(0, 24).trim();
  const model = String(body?.model || '').slice(0, 80).trim();
  const plate = String(body?.plate || '').slice(0, 16).trim().toUpperCase();
  const kind = String(body?.kind || '');
  const status = String(body?.status || 'active');
  const note = String(body?.note || '').slice(0, 2000).trim();
  const topicId = String(body?.topicId || '').slice(0, 200).trim();
  const topicTitle = topicId ? String(body?.topicTitle || '').slice(0, 200).trim() : '';
  if (!callsign) return json({ ok: false, error: 'Vyplň označení vozidla.' }, 400);
  if (!VEHICLE_KINDS[kind]) return json({ ok: false, error: 'Vyber typ vozidla.' }, 400);
  if (!VEHICLE_STATUSES[status]) return json({ ok: false, error: 'Neznámý stav vozidla.' }, 400);
  if (topicId && !/^[\w-]+\/[\w-]+$/.test(topicId)) return json({ ok: false, error: 'Neplatný odkaz na materiál.' }, 400);
  const clash = await env.DB.prepare('SELECT id FROM vehicles WHERE callsign = ?1 COLLATE NOCASE AND id != ?2').bind(callsign, id).first();
  if (clash) return json({ ok: false, error: `Vozidlo s označením ${callsign} už existuje.` }, 409);

  const nowIso = new Date().toISOString();
  if (id) {
    const updated = await env.DB.prepare(
      'UPDATE vehicles SET callsign = ?2, model = ?3, plate = ?4, kind = ?5, status = ?6, note = ?7, topic_id = ?8, topic_title = ?9, updated_at = ?10, updated_by_name = ?11 WHERE id = ?1'
    ).bind(id, callsign, model || null, plate || null, kind, status, note || null, topicId || null, topicTitle || null, nowIso, session.displayName || null).run();
    if (!updated?.meta?.changes) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
    await logActivity(env, session, 'vehicle.update', callsign, { id });
    return json({ ok: true, id });
  }
  const newId = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO vehicles (id, callsign, model, plate, kind, status, note, topic_id, topic_title, created_at, updated_at, updated_by_name)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10, ?11)`
  ).bind(newId, callsign, model || null, plate || null, kind, status, note || null, topicId || null, topicTitle || null, nowIso, session.displayName || null).run();
  await logActivity(env, session, 'vehicle.create', callsign, { id: newId });
  return json({ ok: true, id: newId });
}

async function deleteVehicle(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const loaded = await loadVehicle(env, String(body?.id || '').trim());
  if (!loaded) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
  const { vehicle } = loaded;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM vehicle_assignments WHERE vehicle_id = ?1').bind(vehicle.id),
    env.DB.prepare('DELETE FROM vehicle_defects WHERE vehicle_id = ?1').bind(vehicle.id),
    env.DB.prepare('DELETE FROM vehicles WHERE id = ?1').bind(vehicle.id),
  ]);
  if (vehicle.image_key && env.DEPT_FILES) await env.DEPT_FILES.delete(vehicle.image_key).catch(() => {});
  await logActivity(env, session, 'vehicle.delete', vehicle.callsign, { id: vehicle.id });
  return json({ ok: true });
}

async function assignVehicle(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const vehicleId = String(body?.vehicleId || '').trim();
  const scope = String(body?.scope || '');
  const ref = String(body?.ref || '').trim();
  if (!VEHICLE_SCOPES.has(scope) || !ref) return json({ ok: false, error: 'Vyber, komu vozidlo přiřadit.' }, 400);
  const role = scope === 'person' && body?.role === 'lead' ? 'lead' : 'user';
  const vehicle = await env.DB.prepare('SELECT callsign, kind FROM vehicles WHERE id = ?1').bind(vehicleId).first();
  if (!vehicle) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
  let label = ref;
  if (scope === 'person') {
    const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(ref).first();
    if (!member) return json({ ok: false, error: 'Tenhle člověk není v seznamu zaměstnanců.' }, 400);
    if (MSU_VEHICLE_KINDS.has(vehicle.kind) && !(await msuCertifiedIds(env)).has(ref)) {
      return json({ ok: false, error: `${member.full_name} nemá certifikaci MSU — ke QRV ho/ji nejde přiřadit, dokud nesplní zkoušku.` }, 400);
    }
    label = member.full_name;
  } else if (scope === 'department') {
    const department = await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(ref).first();
    if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 400);
    label = department.name;
  } else if (!(await loadRosterPositions(env)).some((position) => position.tag === ref)) {
    return json({ ok: false, error: 'Neznámá hodnost.' }, 400);
  }
  await env.DB.prepare(
    `INSERT INTO vehicle_assignments (vehicle_id, scope, ref, role, created_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(vehicle_id, scope, ref) DO UPDATE SET role = ?4`
  ).bind(vehicleId, scope, ref, role, new Date().toISOString()).run();
  await logActivity(env, session, 'vehicle.assign', `${vehicle.callsign} → ${label}${role === 'lead' ? ' (odpovídá)' : ''}`, { vehicleId, scope, ref });
  return json({ ok: true });
}

async function unassignVehicle(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const vehicleId = String(body?.vehicleId || '').trim();
  const scope = String(body?.scope || '');
  const ref = String(body?.ref || '').trim();
  const removed = await env.DB.prepare('DELETE FROM vehicle_assignments WHERE vehicle_id = ?1 AND scope = ?2 AND ref = ?3').bind(vehicleId, scope, ref).run();
  if (!removed?.meta?.changes) return json({ ok: false, error: 'Přiřazení nenalezeno.' }, 404);
  await logActivity(env, session, 'vehicle.unassign', `${vehicleId}: ${scope} ${ref}`, { vehicleId });
  return json({ ok: true });
}

async function uploadVehicleImage(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const vehicleId = String(form.get('vehicleId') || '').trim();
  const file = form.get('file');
  if (!vehicleId || !(file instanceof File)) return json({ ok: false, error: 'Chybí vozidlo nebo fotka.' }, 400);
  if (!VEHICLE_IMAGE_TYPES.has(file.type)) return json({ ok: false, error: 'Povolené jsou jen fotky PNG, JPEG nebo WEBP.' }, 400);
  if (file.size > VEHICLE_IMAGE_MAX_BYTES) return json({ ok: false, error: 'Fotka je moc velká (max 5 MB).' }, 400);
  const vehicle = await env.DB.prepare('SELECT callsign, image_key FROM vehicles WHERE id = ?1').bind(vehicleId).first();
  if (!vehicle) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
  const filename = String(file.name || 'foto').slice(0, 180);
  const key = `vehicles/${vehicleId}/${crypto.randomUUID()}`;
  await env.DEPT_FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  await env.DB.prepare('UPDATE vehicles SET image_key = ?2, image_type = ?3, image_name = ?4, updated_at = ?5, updated_by_name = ?6 WHERE id = ?1')
    .bind(vehicleId, key, file.type, filename, new Date().toISOString(), session.displayName || null).run();
  if (vehicle.image_key) await env.DEPT_FILES.delete(vehicle.image_key).catch(() => {});
  await logActivity(env, session, 'vehicle.image', vehicle.callsign, { vehicleId });
  return json({ ok: true });
}

async function getVehicleImage(request, env, session) {
  if (!env.DB || !env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  const loaded = await loadVehicle(env, String(new URL(request.url).searchParams.get('id') || '').trim());
  if (!loaded?.vehicle.image_key) return json({ ok: false, error: 'Fotka nenalezena.' }, 404);
  if (!isAdmin(session) && !vehicleRoleFor(loaded.assignments, await vehicleViewer(env, session), loaded.vehicle.kind)) {
    return json({ ok: false, error: 'K tomuhle vozidlu nemáš přístup.' }, 403);
  }
  const object = await env.DEPT_FILES.get(loaded.vehicle.image_key);
  if (!object) return json({ ok: false, error: 'Soubor nenalezen v úložišti.' }, 404);
  return new Response(object.body, {
    headers: { ...securityHeaders(loaded.vehicle.image_type || 'image/jpeg'), 'Content-Disposition': contentDisposition(loaded.vehicle.image_name || 'foto'), 'Cache-Control': 'private, max-age=3600' },
  });
}

// ---------- shared photo per vehicle type ----------
async function getVehicleKindImage(request, env) {
  if (!env.DB || !env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  const row = await env.DB.prepare('SELECT image_key, image_type FROM vehicle_kind_images WHERE kind = ?1').bind(String(new URL(request.url).searchParams.get('kind') || '')).first();
  const object = row ? await env.DEPT_FILES.get(row.image_key) : null;
  if (!object) return json({ ok: false, error: 'Fotka nenalezena.' }, 404);
  return new Response(object.body, { headers: { ...securityHeaders(row.image_type || 'image/jpeg'), 'Cache-Control': 'private, max-age=3600' } });
}

async function uploadVehicleKindImage(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB || !env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const kind = String(form.get('kind') || '');
  const file = form.get('file');
  if (!VEHICLE_KINDS[kind]) return json({ ok: false, error: 'Neznámý typ vozidla.' }, 400);
  if (!(file instanceof File)) return json({ ok: false, error: 'Chybí fotka.' }, 400);
  if (!VEHICLE_IMAGE_TYPES.has(file.type)) return json({ ok: false, error: 'Povolené jsou jen fotky PNG, JPEG nebo WEBP.' }, 400);
  if (file.size > VEHICLE_IMAGE_MAX_BYTES) return json({ ok: false, error: 'Fotka je moc velká (max 5 MB).' }, 400);
  const previous = await env.DB.prepare('SELECT image_key FROM vehicle_kind_images WHERE kind = ?1').bind(kind).first();
  const key = `vehicle-kinds/${kind}/${crypto.randomUUID()}`;
  await env.DEPT_FILES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO vehicle_kind_images (kind, image_key, image_type, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT(kind) DO UPDATE SET image_key = ?2, image_type = ?3, updated_at = ?4, updated_by_name = ?5`
  ).bind(kind, key, file.type, nowIso, session.displayName || null).run();
  if (previous?.image_key) await env.DEPT_FILES.delete(previous.image_key).catch(() => {});
  // "use it for all of them": drop the vehicles' own copies of the same picture
  let cleared = 0;
  if (form.get('clearOwn') === '1') {
    const { results } = await env.DB.prepare('SELECT id, image_key FROM vehicles WHERE kind = ?1 AND image_key IS NOT NULL').bind(kind).all();
    for (const row of (results || [])) {
      await env.DB.prepare('UPDATE vehicles SET image_key = NULL, image_type = NULL, image_name = NULL, updated_at = ?2 WHERE id = ?1').bind(row.id, nowIso).run();
      await env.DEPT_FILES.delete(row.image_key).catch(() => {});
      cleared += 1;
    }
  }
  await logActivity(env, session, 'vehicle.kind_image', VEHICLE_KINDS[kind], { kind, cleared });
  return json({ ok: true, cleared });
}

async function deleteVehicleKindImage(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const kind = String(body?.kind || '');
  const row = await env.DB.prepare('SELECT image_key FROM vehicle_kind_images WHERE kind = ?1').bind(kind).first();
  if (!row) return json({ ok: false, error: 'Tenhle typ fotku nemá.' }, 404);
  await env.DB.prepare('DELETE FROM vehicle_kind_images WHERE kind = ?1').bind(kind).run();
  if (env.DEPT_FILES) await env.DEPT_FILES.delete(row.image_key).catch(() => {});
  await logActivity(env, session, 'vehicle.kind_image_delete', VEHICLE_KINDS[kind] || kind, { kind });
  return json({ ok: true });
}

async function deleteVehicleImage(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const loaded = await loadVehicle(env, String(body?.vehicleId || '').trim());
  if (!loaded) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
  await env.DB.prepare('UPDATE vehicles SET image_key = NULL, image_type = NULL, image_name = NULL, updated_at = ?2 WHERE id = ?1').bind(loaded.vehicle.id, new Date().toISOString()).run();
  if (loaded.vehicle.image_key && env.DEPT_FILES) await env.DEPT_FILES.delete(loaded.vehicle.image_key).catch(() => {});
  return json({ ok: true });
}

// In a channel, a department or rank assigned to the vehicle is pinged by its
// Discord role (when one is mapped) instead of tagging each member; people
// reached only through an unmapped department/rank, or assigned personally,
// are still tagged one by one. DMs are unaffected.
async function vehicleChannelPing(env, assignments, recipients) {
  const config = await loadBotConfig(env);
  const { results: deptRows } = await env.DB.prepare('SELECT id, discord_role_id FROM roster_departments WHERE discord_role_id IS NOT NULL').all();
  const departmentRoles = new Map((deptRows || []).map((row) => [row.id, String(row.discord_role_id)]));
  const roles = [];
  const coveredDepartments = new Set();
  const coveredTags = new Set();
  for (const assignment of assignments) {
    if (assignment.scope === 'department' && departmentRoles.has(assignment.ref)) {
      roles.push(departmentRoles.get(assignment.ref));
      coveredDepartments.add(assignment.ref);
    } else if (assignment.scope === 'tag' && config.rankRoles[assignment.ref] && !Object.keys(config.rankRoles).some((key) => key.startsWith(`${assignment.ref}-`))) {
      roles.push(config.rankRoles[assignment.ref]);
      coveredTags.add(assignment.ref);
    }
  }
  let users = recipients;
  if (recipients.length && (coveredDepartments.size || coveredTags.size)) {
    const inList = recipients.map((_, i) => `?${i + 1}`).join(',');
    const [{ results: tagRows }, { results: memberDeptRows }] = await Promise.all([
      env.DB.prepare(`SELECT discord_id, tag FROM roster_members WHERE discord_id IN (${inList})`).bind(...recipients).all(),
      env.DB.prepare(`SELECT discord_id, department_id FROM roster_member_departments WHERE discord_id IN (${inList})`).bind(...recipients).all(),
    ]);
    const covered = new Set([
      ...(tagRows || []).filter((row) => coveredTags.has(row.tag)).map((row) => row.discord_id),
      ...(memberDeptRows || []).filter((row) => coveredDepartments.has(row.department_id)).map((row) => row.discord_id),
    ]);
    users = recipients.filter((discordId) => !covered.has(discordId));
  }
  return { send: true, roles: [...new Set(roles)], users, everyone: null, withDefaultRole: true };
}

// The person responsible for a vehicle (or an admin) messages everyone
// assigned to it — e.g. "stojí rozbité v garáži, opravte ho" — and can switch
// its status at the same time.
async function sendVehicleNotice(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const loaded = await loadVehicle(env, String(body?.vehicleId || '').trim());
  if (!loaded) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
  const { vehicle, assignments } = loaded;
  const admin = isAdmin(session);
  if (!admin && vehicleRoleFor(assignments, await vehicleViewer(env, session), vehicle.kind) !== 'lead') {
    return json({ ok: false, error: 'Oznámení posílá jen ten, kdo za vozidlo odpovídá, nebo správce.' }, 403);
  }
  const message = String(body?.message || '').slice(0, 500).trim();
  const status = body?.status ? String(body.status) : '';
  if (!message) return json({ ok: false, error: 'Napiš, co se s vozidlem děje.' }, 400);
  if (status && !VEHICLE_STATUSES[status]) return json({ ok: false, error: 'Neznámý stav vozidla.' }, 400);
  if (!admin && vehicle.last_notice_at && Date.now() - new Date(vehicle.last_notice_at).getTime() < VEHICLE_NOTICE_COOLDOWN_MS) {
    return json({ ok: false, error: 'Oznámení k tomuhle vozidlu šlo před chvílí — další můžeš poslat za pár minut.' }, 429);
  }
  const recipients = (await vehicleAudience(env, assignments, vehicle.kind)).filter((discordId) => discordId !== session.sub);
  const nowIso = new Date().toISOString();
  await env.DB.prepare(`UPDATE vehicles SET last_notice_at = ?2${status ? ', status = ?3, updated_at = ?2' : ''} WHERE id = ?1`)
    .bind(...(status ? [vehicle.id, nowIso, status] : [vehicle.id, nowIso])).run();
  const label = `${vehicle.callsign}${vehicle.model ? ` (${vehicle.model})` : ''}`;
  const statusText = status && status !== vehicle.status ? ` Stav: ${VEHICLE_STATUSES[status]}.` : '';
  for (const discordId of recipients) {
    await notify(env, discordId, 'vehicle_notice', `${label}: ${message}${statusText}`, 'vehicles');
  }
  const channelPing = await vehicleChannelPing(env, assignments, recipients);
  await botNotify(env, 'vehicle_notice', recipients, `🚑 **${label}** — ${message}${statusText}\n— ${session.displayName || 'správce vozidla'}\n${siteLink(env, 'vehicles')}`, null, channelPing);
  await logActivity(env, session, 'vehicle.notice', `${vehicle.callsign}: ${message.slice(0, 80)}`, { vehicleId: vehicle.id, recipients: recipients.length, status: status || null });
  return json({ ok: true, recipients: recipients.length });
}

// Závady: anyone who may use the vehicle reports one (the vehicle goes to
// "V servisu" and everyone assigned is told); whoever repairs it marks it fixed
// (back to "V provozu" once nothing is open) and the lead + reporter are told.
async function reportVehicleDefect(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const loaded = await loadVehicle(env, String(body?.vehicleId || '').trim());
  if (!loaded) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
  const { vehicle, assignments } = loaded;
  if (!isAdmin(session) && !vehicleRoleFor(assignments, await vehicleViewer(env, session), vehicle.kind)) return json({ ok: false, error: 'K tomuhle vozidlu nemáš přístup.' }, 403);
  const description = String(body?.description || '').slice(0, 800).trim();
  if (!description) return json({ ok: false, error: 'Popiš, co je s vozidlem špatně.' }, 400);
  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO vehicle_defects (id, vehicle_id, description, reported_by_id, reported_by_name, reported_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
      .bind(id, vehicle.id, description, session.sub, session.displayName || null, nowIso),
    env.DB.prepare("UPDATE vehicles SET status = 'service', updated_at = ?2 WHERE id = ?1 AND status = 'active'").bind(vehicle.id, nowIso),
  ]);
  const recipients = (await vehicleAudience(env, assignments, vehicle.kind)).filter((discordId) => discordId !== session.sub);
  const label = `${vehicle.callsign}${vehicle.model ? ` (${vehicle.model})` : ''}`;
  for (const discordId of recipients) await notify(env, discordId, 'vehicle_defect', `Závada na ${label}: ${description}`, 'vehicles');
  // On Discord a defect goes to the channel set for it and pings only the role
  // picked there (the mechanics) — never the people the vehicle is assigned to.
  const posted = await botNotify(env, 'vehicle_defect', [], defectDiscordText(label, description, session.displayName), null, null, defectFixButton(id));
  if (posted?.messageId) {
    await env.DB.prepare('UPDATE vehicle_defects SET discord_channel_id = ?2, discord_message_id = ?3 WHERE id = ?1').bind(id, posted.channelId, posted.messageId).run();
  }
  await logActivity(env, session, 'vehicle.defect', `${vehicle.callsign}: ${description.slice(0, 80)}`, { vehicleId: vehicle.id, defectId: id });
  return json({ ok: true, id, recipients: recipients.length });
}

async function fixVehicleDefect(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const defect = await env.DB.prepare('SELECT * FROM vehicle_defects WHERE id = ?1').bind(String(body?.id || '').trim()).first();
  if (!defect) return json({ ok: false, error: 'Závada nenalezena.' }, 404);
  const loaded = await loadVehicle(env, defect.vehicle_id);
  if (!loaded) return json({ ok: false, error: 'Vozidlo nenalezeno.' }, 404);
  if (!isAdmin(session) && !vehicleRoleFor(loaded.assignments, await vehicleViewer(env, session), loaded.vehicle.kind)) return json({ ok: false, error: 'K tomuhle vozidlu nemáš přístup.' }, 403);
  const result = await applyDefectFix(env, defect, loaded, { id: session.sub, name: session.displayName || null }, String(body?.note || '').slice(0, 500).trim());
  if (!result) return json({ ok: false, error: 'Tahle závada už je opravená.' }, 409);
  // the button under the Discord post isn't needed any more
  await closeDefectDiscordPost(env, defect, loaded.vehicle, result.fixedAt, session.displayName);
  return json({ ok: true, backInService: result.backInService });
}

// Marks a defect fixed (once) — puts the vehicle back in service when nothing
// else is open and tells the lead and whoever reported it. null = already fixed.
async function applyDefectFix(env, defect, { vehicle, assignments }, fixer, note) {
  const nowIso = new Date().toISOString();
  const fixed = await env.DB.prepare('UPDATE vehicle_defects SET fixed_at = ?2, fixed_by_id = ?3, fixed_by_name = ?4, fix_note = ?5 WHERE id = ?1 AND fixed_at IS NULL')
    .bind(defect.id, nowIso, fixer.id, fixer.name, note || null).run();
  if (!fixed?.meta?.changes) return null;
  const stillOpen = await env.DB.prepare('SELECT COUNT(*) AS n FROM vehicle_defects WHERE vehicle_id = ?1 AND fixed_at IS NULL').bind(vehicle.id).first();
  let backInService = false;
  if (!stillOpen?.n && vehicle.status === 'service') {
    await env.DB.prepare("UPDATE vehicles SET status = 'active', updated_at = ?2 WHERE id = ?1").bind(vehicle.id, nowIso).run();
    backInService = true;
  }
  const leads = assignments.filter((a) => a.scope === 'person' && a.role === 'lead').map((a) => a.ref);
  const recipients = [...new Set([...leads, defect.reported_by_id].filter(Boolean))].filter((discordId) => discordId !== fixer.id);
  const label = `${vehicle.callsign}${vehicle.model ? ` (${vehicle.model})` : ''}`;
  const text = `Závada na ${label} je opravená (${fixer.name || 'posádka'}): ${defect.description}${note ? ` — ${note}` : ''}${backInService ? ' Vozidlo je zpět v provozu.' : ''}`;
  for (const discordId of recipients) await notify(env, discordId, 'vehicle_fixed', text, 'vehicles');
  await botNotify(env, 'vehicle_fixed', recipients, `✅ ${text}`);
  await logActivity(env, { sub: fixer.id, displayName: fixer.name }, 'vehicle.defect_fixed', `${vehicle.callsign}: ${defect.description.slice(0, 80)}`, { vehicleId: vehicle.id, defectId: defect.id });
  return { backInService, fixedAt: nowIso };
}

// ---------- závada z Discordu: tlačítko „Opraveno“ ----------
// A mechanic doesn't need the web: the defect post carries a button, Discord
// sends the click to /discord/interactions, and whoever has the role picked for
// "Nahlášená závada vozidla" can mark it fixed from there.
const DEFECT_FIX_PREFIX = 'defect_fix:';

function defectDiscordText(label, description, reporter) {
  return `🔧 **Závada na ${label}** — ${description}\nNahlásil/a: ${reporter || 'člen posádky'}. Po opravě klikni na tlačítko níž (nebo to označ na webu).`;
}

function defectFixButton(defectId) {
  return [{ type: 1, components: [{ type: 2, style: 3, label: 'Opraveno', emoji: { name: '✅' }, custom_id: `${DEFECT_FIX_PREFIX}${defectId}` }] }];
}

function defectFixedLine(fixedAt, fixerName) {
  const when = new Date(fixedAt).toLocaleString('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `✅ **Opraveno** — ${fixerName || 'údržba'}, ${when}`;
}

async function closeDefectDiscordPost(env, defect, vehicle, fixedAt, fixerName) {
  if (!defect.discord_message_id || !defect.discord_channel_id || !botToken(env)) return;
  const label = `${vehicle.callsign}${vehicle.model ? ` (${vehicle.model})` : ''}`;
  try {
    await fetch(`${API}/channels/${encodeURIComponent(defect.discord_channel_id)}/messages/${encodeURIComponent(defect.discord_message_id)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bot ${botToken(env)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: `${defectDiscordText(label, defect.description, defect.reported_by_name)}\n${defectFixedLine(fixedAt, fixerName)}`, components: [], allowed_mentions: { parse: [] } }),
    });
  } catch (error) {
    console.error('defect post update failed:', error?.message || error);
  }
}

const hexBytes = (hex) => new Uint8Array((String(hex).match(/../g) || []).map((pair) => parseInt(pair, 16)));
let interactionKeyCache = null;

// The application's public key: DISCORD_PUBLIC_KEY if set, otherwise asked
// from Discord once with the bot token (it's the app's "verify_key").
async function interactionPublicKey(env) {
  if (interactionKeyCache) return interactionKeyCache;
  let hex = String(env.DISCORD_PUBLIC_KEY || '').trim();
  if (!hex && botToken(env)) {
    const response = await fetch(`${API}/applications/@me`, { headers: { Authorization: `Bot ${botToken(env)}` } });
    if (response.ok) hex = String((await response.json())?.verify_key || '');
  }
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  interactionKeyCache = await crypto.subtle.importKey('raw', hexBytes(hex), { name: 'Ed25519' }, false, ['verify']);
  return interactionKeyCache;
}

async function discordInteraction(request, env) {
  try {
    return await handleDiscordInteraction(request, env);
  } catch (error) {
    console.error('discord interaction failed:', error?.stack || error?.message || error);
    return new Response(JSON.stringify({ type: 4, data: { content: 'Na webu se něco pokazilo, zkus to prosím znovu nebo to označ na webu.', flags: 64 } }), { headers: { 'Content-Type': 'application/json' } });
  }
}

async function isWebAdminOnDiscord(env, userId) {
  if (!/^\d+$/.test(String(userId || '')) || !botToken(env)) return false;
  try {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(env.DISCORD_GUILD_ID)}/members/${encodeURIComponent(userId)}`, { headers: { Authorization: `Bot ${botToken(env)}` } });
    return response.ok && isPromotionVoterMember(await response.json());
  } catch {
    return false;
  }
}

async function handleDiscordInteraction(request, env) {
  const signature = request.headers.get('X-Signature-Ed25519') || '';
  const timestamp = request.headers.get('X-Signature-Timestamp') || '';
  const raw = await request.text();
  const key = await interactionPublicKey(env);
  const valid = key && /^[0-9a-f]{128}$/i.test(signature) && timestamp
    && await crypto.subtle.verify('Ed25519', key, hexBytes(signature), new TextEncoder().encode(timestamp + raw)).catch(() => false);
  const fresh = Math.abs(Date.now() / 1000 - Number(timestamp)) < 300;
  if (!valid || !fresh) {
    console.log('discord interaction: rejected', { key: Boolean(key), signature: Boolean(signature), timestamp: Boolean(timestamp) });
    return new Response('invalid request signature', { status: 401 });
  }
  let interaction;
  try {
    interaction = JSON.parse(raw);
  } catch {
    return new Response('bad request', { status: 400 });
  }
  const reply = (body) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
  const whisper = (content) => reply({ type: 4, data: { content, flags: 64 } });
  if (interaction.type === 1) return reply({ type: 1 }); // Discord's endpoint check
  const customId = String(interaction.data?.custom_id || '');
  // interview invitations from the public website (buttons + a modal in a DM)
  if ((interaction.type === 3 || interaction.type === 5) && customId.startsWith('interview:')) {
    if (!env.DB) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');
    return reply(await publicSite().interviewInteraction(env, interaction));
  }
  if ((interaction.type === 3 || interaction.type === 5) && customId.startsWith('meeting:')) {
    if (!env.DB) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');
    return reply(await publicSite().meetingInteraction(env, interaction));
  }
  if ((interaction.type === 3 || interaction.type === 5) && duty().isDutyInteraction(customId)) return reply(await duty().interaction(env, interaction));
  if (interaction.type === 3 && emergency().isEmergencyInteraction(customId)) {
    if (!env.DB) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');
    return reply(await emergency().interaction(env, interaction));
  }
  // treatments of agencies and employee costs, recorded straight from Discord
  if ((interaction.type === 3 || interaction.type === 5) && discordLogging().isLogInteraction(customId)) return reply(await discordLogging().interaction(env, interaction));
  if ((interaction.type === 3 || interaction.type === 5) && continuation().isLetterInteraction(customId)) return reply(await continuation().interaction(env, interaction));
  if (interaction.type === 3 && customId.startsWith(ROLE_BUTTON_PREFIX)) return reply(await roleButtonClick(env, interaction));
  if (interaction.type === 3 && customId.startsWith(POLL_PREFIX)) {
    if (!env.DB) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');
    return reply(await pollButtonClick(env, interaction));
  }
  if (interaction.type !== 3 || !customId.startsWith(DEFECT_FIX_PREFIX)) return whisper('Tohle tlačítko už nefunguje.');
  if (!env.DB) return whisper('Web teď nemá přístup k databázi, zkus to za chvíli.');

  const setting = (await loadBotSettings(env)).get('vehicle_defect');
  const mechanicsRole = /^\d+$/.test(setting?.mentionRole || '') ? setting.mentionRole : null;
  const roles = interaction.member?.roles || [];
  const user = interaction.member?.user || interaction.user || {};
  const isMechanic = Boolean(mechanicsRole) && roles.includes(mechanicsRole);
  // Web admins may confirm it too — checked on the web-access server, where
  // the admin roles live (the click comes from the notification server).
  const isWebAdmin = !isMechanic && await isWebAdminOnDiscord(env, user.id);
  console.log('discord interaction: click', { customId, isMechanic, isWebAdmin });
  if (!isMechanic && !isWebAdmin) return whisper('Opravu může potvrdit jen údržba (role, která se u závad označuje) nebo správce webu.');

  const defect = await env.DB.prepare('SELECT * FROM vehicle_defects WHERE id = ?1').bind(customId.slice(DEFECT_FIX_PREFIX.length)).first();
  if (!defect) return reply({ type: 7, data: { components: [] } }); // vehicle or defect deleted on the web
  const loaded = await loadVehicle(env, defect.vehicle_id);
  if (!loaded) return reply({ type: 7, data: { components: [] } });
  const rosterName = (await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(String(user.id || '')).first())?.full_name;
  const fixerName = String(rosterName || interaction.member?.nick || user.global_name || user.username || 'údržba').slice(0, 80);
  const result = await applyDefectFix(env, defect, loaded, { id: String(user.id || ''), name: fixerName }, '');
  const label = `${loaded.vehicle.callsign}${loaded.vehicle.model ? ` (${loaded.vehicle.model})` : ''}`;
  const fixedAt = result?.fixedAt || defect.fixed_at;
  const byName = result ? fixerName : defect.fixed_by_name;
  return reply({ type: 7, data: {
    content: `${defectDiscordText(label, defect.description, defect.reported_by_name)}\n${defectFixedLine(fixedAt, byName)}${result?.backInService ? ' · vozidlo je zpět v provozu' : ''}`,
    components: [],
    allowed_mentions: { parse: [] },
  } });
}

// ---------- Moje: personal overview ----------
// Vzhled webu (A/B/C, nebo podle systému) — follows the person across devices
// a/b/c are the old looks of the previous design, the rest are the intranet themes (skins.js)
const LOOKS = new Set(['a', 'b', 'c', 'day', 'night', 'coast', 'theatre', 'plain', 'plaindark']);
async function userLook(request, env, session) {
  if (!env.DB) return json({ ok: true, look: null });
  if (request.method === 'GET') {
    const row = await env.DB.prepare('SELECT look FROM users WHERE discord_id = ?1').bind(session.sub).first().catch(() => null);
    return json({ ok: true, look: LOOKS.has(row?.look) ? row.look : 'auto' });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'Neznámý požadavek.' }, 405);
  const body = await request.json().catch(() => ({}));
  const look = LOOKS.has(body?.look) ? body.look : null;
  await env.DB.prepare(`INSERT INTO users (discord_id, username, display_name, look, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
    ON CONFLICT(discord_id) DO UPDATE SET look = ?4`).bind(session.sub, session.username || null, session.displayName || null, look, new Date().toISOString()).run();
  return json({ ok: true, look: look || 'auto' });
}

// Žádosti: everything I asked for, with where it stands (members' counterpart of Ke schválení)
async function getMyRequests(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const me = session.sub;
  const since = addDaysYmd(pragueDate(), -30);
  const safe = (promise) => promise.then((result) => result?.results || []).catch(() => []);
  const key = await leadershipAnonKey(env, me);
  const [promotions, leaves, msu, accreditations, threads] = await Promise.all([
    safe(env.DB.prepare('SELECT id, desired_position, status, executed_at, created_at, decided_at FROM promotion_requests WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 5').bind(me).all()),
    safe(env.DB.prepare('SELECT id, starts_on, ends_on, reason, acknowledged_at, acknowledged_by_name, created_at FROM leave_notices WHERE discord_id = ?1 AND cancelled_at IS NULL AND ends_on >= ?2 ORDER BY starts_on DESC LIMIT 10').bind(me, since).all()),
    safe(env.DB.prepare('SELECT id, status, created_at, closed_at FROM msu_requests WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 3').bind(me).all()),
    safe(env.DB.prepare('SELECT a.id, a.status, a.created_at, a.decided_at, d.name AS department FROM department_accreditation_requests a LEFT JOIN roster_departments d ON d.id = a.department_id WHERE a.discord_id = ?1 ORDER BY a.created_at DESC LIMIT 10').bind(me).all()),
    safe(env.DB.prepare('SELECT t.id, t.subject, t.status, t.author_unread, t.updated_at, t.department_id, d.name AS department FROM leadership_threads t LEFT JOIN roster_departments d ON d.id = t.department_id WHERE (t.anonymous = 0 AND t.author_id = ?1) OR (t.anonymous = 1 AND t.author_key = ?2) ORDER BY t.updated_at DESC LIMIT 10').bind(me, key).all()),
  ]);
  const today = pragueDate();
  const items = [];
  for (const row of promotions) {
    const [status, tone] = row.status === 'pending' ? ['Čeká na hlasování vedení', 'pending']
      : row.status === 'approved' && !row.executed_at ? ['Schváleno — čeká na provedení', 'info']
      : row.status === 'approved' ? ['Provedeno', 'ok'] : row.status === 'rejected' ? ['Zamítnuto', 'bad'] : ['Zrušeno', 'muted'];
    items.push({ kind: 'promotion', id: row.id, title: `Povýšení na ${row.desired_position}`, status, tone, at: row.decided_at || row.created_at, link: 'promotions' });
  }
  for (const row of leaves) {
    const [status, tone] = row.ends_on < today ? ['Proběhla', 'muted'] : row.acknowledged_at ? [`Přijata${row.acknowledged_by_name ? ` (${row.acknowledged_by_name})` : ''}`, 'ok'] : ['Čeká na přijetí vedením', 'pending'];
    items.push({ kind: 'leave', id: row.id, title: `Omluvenka ${czDay(row.starts_on)} – ${czDay(row.ends_on)}`, sub: row.reason || '', status, tone, at: row.created_at, link: 'leave' });
  }
  for (const row of msu) {
    const [status, tone] = row.status === 'pending' ? ['Čeká na zkoušku', 'pending'] : row.status === 'done' ? ['Zkouška proběhla', 'ok'] : ['Zrušeno', 'muted'];
    items.push({ kind: 'msu', id: row.id, title: 'Zkouška MSU', status, tone, at: row.closed_at || row.created_at, link: 'msu' });
  }
  for (const row of accreditations) {
    const [status, tone] = row.status === 'pending' ? ['Čeká na Chiefa oddělení', 'pending'] : row.status === 'approved' ? ['Schváleno', 'ok'] : ['Zamítnuto', 'bad'];
    items.push({ kind: 'accreditation', id: row.id, title: `Akreditace: ${row.department || 'oddělení'}`, status, tone, at: row.decided_at || row.created_at, link: 'board' });
  }
  for (const row of threads) {
    const [status, tone] = row.author_unread ? ['Nová odpověď', 'info'] : row.status === 'open' ? ['Čeká na odpověď', 'pending'] : row.status === 'answered' ? ['Odpovězeno', 'ok'] : ['Uzavřeno', 'muted'];
    items.push({ kind: 'message', id: row.id, title: row.subject || 'Zpráva', sub: row.department_id ? `Chiefovi: ${row.department || ''}` : 'Vedení', status, tone, at: row.updated_at, link: `inbox/${row.id}` });
  }
  const order = { info: 0, pending: 1, bad: 2, ok: 3, muted: 4 };
  items.sort((a, b) => (order[a.tone] - order[b.tone]) || String(b.at || '').localeCompare(String(a.at || '')));
  return json({ ok: true, items, waiting: items.filter((item) => item.tone === 'pending' || item.tone === 'info').length });
}

async function getMe(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const nowIso = new Date().toISOString();
  const today = pragueDate();
  const viewer = await vehicleViewer(env, session);
  const [member, positions, deptResult, vehicleResult, assignmentResult, defectResult, leaveResult, eventResult, promotion, testResult, msuCert, msuRequest, inbox, bonusRow, attendanceRows] = await Promise.all([
    env.DB.prepare('SELECT tag, number, full_name, phone, assigned_at FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first(),
    loadRosterPositions(env),
    session.viewAs ? Promise.all([myMemberships(env, session), loadRosterDepartments(env)]).then(([rows, departments]) => {
      const nameOf = new Map(departments.map((department) => [department.id, department.name]));
      return { results: rows.filter((row) => nameOf.has(row.department_id)).map((row) => ({ ...row, name: nameOf.get(row.department_id) })).sort((a, b) => a.name.localeCompare(b.name, 'cs')) };
    }) : env.DB.prepare('SELECT d.department_id, d.is_chief, r.name FROM roster_member_departments d JOIN roster_departments r ON r.id = d.department_id WHERE d.discord_id = ?1 ORDER BY r.name ASC').bind(session.sub).all(),
    env.DB.prepare("SELECT id, callsign, model, status, kind FROM vehicles WHERE status != 'retired' ORDER BY callsign COLLATE NOCASE ASC").all(),
    env.DB.prepare('SELECT vehicle_id, scope, ref, role FROM vehicle_assignments').all(),
    env.DB.prepare('SELECT vehicle_id, COUNT(*) AS n FROM vehicle_defects WHERE fixed_at IS NULL GROUP BY vehicle_id').all(),
    env.DB.prepare('SELECT id, starts_on, ends_on, cancelled_at FROM leave_notices WHERE discord_id = ?1 AND cancelled_at IS NULL AND ends_on >= ?2 ORDER BY starts_on ASC').bind(session.sub, today).all(),
    env.DB.prepare(
      'SELECT e.id, e.title, e.starts_at FROM calendar_signups s JOIN calendar_events e ON e.id = s.event_id WHERE s.discord_id = ?1 AND COALESCE(e.ends_at, e.starts_at) >= ?2 ORDER BY e.starts_at ASC LIMIT 3'
    ).bind(session.sub, nowIso).all(),
    env.DB.prepare('SELECT status, desired_position, executed_at, executed_callsign, created_at FROM promotion_requests WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 1').bind(session.sub).first(),
    env.DB.prepare('SELECT status, grade, assigned_at FROM tests WHERE discord_id = ?1 ORDER BY assigned_at DESC').bind(session.sub).all(),
    env.DB.prepare('SELECT certified_at, revoked_at FROM msu_certs WHERE discord_id = ?1').bind(session.sub).first(),
    env.DB.prepare("SELECT created_at FROM msu_requests WHERE discord_id = ?1 AND status = 'pending'").bind(session.sub).first(),
    leadershipAnonKey(env, session.sub).then((key) => env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status != 'closed' THEN 1 ELSE 0 END) AS open, SUM(author_unread) AS unread FROM leadership_threads WHERE (anonymous = 0 AND author_id = ?1) OR (anonymous = 1 AND author_key = ?2)").bind(session.sub, key).first()),
    env.DB.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN paid_on IS NULL THEN amount ELSE 0 END) AS unpaid, MAX(awarded_on) AS last FROM bonuses WHERE discord_id = ?1').bind(session.sub).first(),
    env.DB.prepare('SELECT status, COUNT(*) AS n FROM calendar_attendance WHERE discord_id = ?1 AND recorded_at >= ?2 GROUP BY status').bind(session.sub, new Date(Date.now() - 90 * 86400e3).toISOString()).all(),
  ]);
  const attendanceCount = (status) => (attendanceRows.results || []).find((row) => row.status === status)?.n || 0;
  const assignments = new Map();
  for (const row of (assignmentResult.results || [])) {
    if (!assignments.has(row.vehicle_id)) assignments.set(row.vehicle_id, []);
    assignments.get(row.vehicle_id).push(row);
  }
  const openDefects = new Map((defectResult.results || []).map((row) => [row.vehicle_id, row.n]));
  const vehicles = (vehicleResult.results || [])
    .map((row) => ({ id: row.id, callsign: row.callsign, model: row.model || '', status: row.status, myRole: vehicleRoleFor(assignments.get(row.id) || [], viewer, row.kind), openDefects: openDefects.get(row.id) || 0 }))
    .filter((vehicle) => vehicle.myRole);
  const leaves = (leaveResult.results || []).map((row) => ({ id: row.id, startsOn: row.starts_on, endsOn: row.ends_on, active: row.starts_on <= today }));
  const tests = testResult.results || [];
  return json({
    ok: true,
    profile: member ? {
      fullName: member.full_name,
      callsign: `${member.tag}-${member.number}`,
      positionName: resolveCurrentPositionName(positions, member.tag, member.number),
      phone: member.phone || '',
      joinedAt: member.assigned_at || null,
    } : null,
    departments: (deptResult.results || []).map((row) => ({ id: row.department_id, name: row.name, isChief: Boolean(row.is_chief) })),
    vehicles,
    leave: { active: leaves.find((leave) => leave.active) || null, next: leaves.find((leave) => !leave.active) || null },
    events: (eventResult.results || []).map((row) => ({ id: row.id, title: row.title, startsAt: row.starts_at })),
    promotion: promotion ? { status: promotion.status, desiredPosition: promotion.desired_position, executedAt: promotion.executed_at || null, executedCallsign: promotion.executed_callsign || null, createdAt: promotion.created_at } : null,
    tests: { total: tests.length, inProgress: tests.some((row) => row.status === 'in_progress'), lastGrade: tests.find((row) => row.grade)?.grade || null },
    msu: { certified: Boolean(msuCert && !msuCert.revoked_at), certifiedAt: msuCert && !msuCert.revoked_at ? msuCert.certified_at : null, revoked: Boolean(msuCert?.revoked_at), pending: Boolean(msuRequest) },
    inbox: { total: inbox?.total || 0, open: inbox?.open || 0, unread: inbox?.unread || 0 },
    bonuses: { total: bonusRow?.total || 0, unpaid: bonusRow?.unpaid || 0, last: bonusRow?.last || null },
    attendance: { present: attendanceCount('present'), excused: attendanceCount('excused'), absent: attendanceCount('absent') },
  });
}

// ---------- global search: people, vehicles, events, department pages ----------
// Materials are searched in the browser; this adds what lives in the database,
// limited to what the person may see. Matching ignores case and diacritics.
function foldText(value) {
  return String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

async function searchEverything(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const query = foldText(String(new URL(request.url).searchParams.get('q') || '').slice(0, 60)).trim();
  const words = query.split(/\s+/).filter(Boolean);
  if (query.length < 2) return json({ ok: true, people: [], vehicles: [], events: [], pages: [] });
  const matches = (...fields) => {
    const haystack = foldText(fields.join(' '));
    return words.every((word) => haystack.includes(word));
  };
  const admin = isAdmin(session);
  const since = new Date(Date.now() - 30 * 86400e3).toISOString();
  const [rosterResult, deptMembership, vehicleResult, assignmentResult, eventResult, sectionResult, departments, viewer] = await Promise.all([
    env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1').all(),
    env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1').bind(session.sub).all(),
    env.DB.prepare('SELECT id, callsign, model, plate, status, kind FROM vehicles').all(),
    env.DB.prepare('SELECT vehicle_id, scope, ref, role FROM vehicle_assignments').all(),
    env.DB.prepare('SELECT id, title, location, starts_at, department_id, audience, created_by_id FROM calendar_events WHERE starts_at >= ?1 ORDER BY starts_at ASC').bind(since).all(),
    env.DB.prepare('SELECT id, department_id, parent_id, title, visible_ranks FROM department_sections').all(),
    loadRosterDepartments(env),
    vehicleViewer(env, session),
  ]);
  const scopeOf = await rankScopes(env, session);
  const sectionsByDepartment = new Map();
  for (const row of (sectionResult.results || [])) {
    if (!sectionsByDepartment.has(row.department_id)) sectionsByDepartment.set(row.department_id, []);
    sectionsByDepartment.get(row.department_id).push(row);
  }
  const searchableSections = [...sectionsByDepartment].flatMap(([departmentId, rows]) => visibleDepartmentSections(rows, scopeOf(departmentId)));
  const myDepartments = new Set((deptMembership.results || []).map((row) => row.department_id));
  const departmentName = new Map(departments.map((department) => [department.id, department.name]));
  const assignments = new Map();
  for (const row of (assignmentResult.results || [])) {
    if (!assignments.has(row.vehicle_id)) assignments.set(row.vehicle_id, []);
    assignments.get(row.vehicle_id).push(row);
  }
  const canSeeDepartment = (id) => admin || myDepartments.has(id);

  const people = (rosterResult.results || [])
    .filter((row) => matches(row.full_name, `${row.tag}-${row.number}`, row.tag))
    .slice(0, 6)
    .map((row) => ({ discordId: row.discord_id, name: row.full_name, callsign: `${row.tag}-${row.number}` }));
  const vehicles = (vehicleResult.results || [])
    .filter((row) => (admin || vehicleRoleFor(assignments.get(row.id) || [], viewer, row.kind)) && matches(row.callsign, row.model, row.plate))
    .slice(0, 5)
    .map((row) => ({ id: row.id, callsign: row.callsign, model: row.model || '', status: row.status }));
  const eventViewer = await announcementViewer(env, session);
  const events = (eventResult.results || [])
    .filter((row) => (admin || announcementVisibleTo(row, eventViewer)) && matches(row.title, row.location, departmentName.get(row.department_id)))
    .slice(0, 5)
    .map((row) => ({ id: row.id, title: row.title, startsAt: row.starts_at, departmentName: row.department_id ? departmentName.get(row.department_id) || '' : '' }));
  const pages = [
    ...departments.filter((department) => canSeeDepartment(department.id) && matches(department.name))
      .map((department) => ({ departmentId: department.id, nodeId: null, title: department.name, departmentName: department.name })),
    ...searchableSections.filter((row) => canSeeDepartment(row.department_id) && matches(row.title))
      .map((row) => ({ departmentId: row.department_id, nodeId: row.id, title: row.title, departmentName: departmentName.get(row.department_id) || '' })),
  ].slice(0, 6);
  return json({ ok: true, people, vehicles, events, pages });
}

// data.js is different per person (their realms, content edits, a running
// test), so its ETag is built from exactly those inputs. When nothing changed
// the browser gets a 304 and keeps its copy — and the ~1 MB file isn't parsed
// and rebuilt here at all.
async function dataEtag(env, session, assetEtag, locked) {
  if (!assetEtag) return null;
  let overrides = 'none';
  if (!locked && env.DB) {
    const row = await env.DB.prepare('SELECT COUNT(*) AS n, MAX(updated_at) AS t FROM content_overrides').first();
    overrides = `${row?.n || 0}:${row?.t || ''}`;
  }
  const realms = [...(Array.isArray(session.realms) ? session.realms : [])].sort().join(',');
  const input = [assetEtag, locked ? 'locked' : 'open', realms, isSuperAdmin(session) ? 'super' : '', overrides].join('|');
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(input));
  return `W/"d-${[...new Uint8Array(digest)].slice(0, 10).map((byte) => byte.toString(16).padStart(2, '0')).join('')}"`;
}

async function personalizedData(request, env, session, activeTestId) {
  // Fetch the file itself unconditionally; the browser's If-None-Match is
  // for our per-person ETag, not the file's.
  const assetResponse = await env.ASSETS.fetch(new Request(request.url));
  const locked = Boolean(activeTestId || session.needsProfile);
  const etag = await dataEtag(env, session, assetResponse.headers.get('etag'), locked);
  if (etag && request.headers.get('If-None-Match') === etag) {
    await assetResponse.body?.cancel();
    return new Response(null, { status: 304, headers: { ETag: etag } });
  }
  const withEtag = (response) => { if (etag) response.headers.set('ETag', etag); return response; };
  const raw = await assetResponse.text();
  const jsonText = raw.replace(/^window\.EMS_DATA\s*=\s*/, '').replace(/;\s*$/, '');

  let data;
  try {
    data = JSON.parse(jsonText);
  } catch (error) {
    console.error('data.js parse error:', error?.message || error);
    return new Response(raw, { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } });
  }

  if (locked) {
    const empty = { ...data, categories: [], stats: { categories: 0, topics: 0, searchableEntries: 0, images: 0 } };
    return withEtag(new Response(`window.EMS_DATA = ${JSON.stringify(empty)};`, {
      headers: { 'Content-Type': 'application/javascript; charset=utf-8' },
    }));
  }

  applyContentOverrides(data, await loadContentOverrides(env), isSuperAdmin(session));

  const realms = Array.isArray(session.realms) ? session.realms : [];
  const hasAllAccess = realms.includes('all');
  const categories = hasAllAccess ? data.categories : data.categories.filter((category) => realms.includes(category.realm));

  let topics = 0;
  let searchableEntries = 0;
  let images = 0;
  for (const category of categories) {
    for (const topic of category.topics) {
      searchableEntries += 1;
      if (!topic.reference) topics += 1;
      for (const message of topic.messages || []) {
        if (message.kind === 'image') images += 1;
      }
    }
  }

  const filtered = {
    ...data,
    categories,
    stats: { categories: categories.length, topics, searchableEntries, images },
  };

  return withEtag(new Response(`window.EMS_DATA = ${JSON.stringify(filtered)};`, {
    headers: { 'Content-Type': 'application/javascript; charset=utf-8' },
  }));
}

const SIGNER_COOKIE = 'ems_contract_signer';
const SETTLEMENT_SIGNER_COOKIE = 'ems_settlement_signer';

// "Ověřit online ID": a Discord sign-in used only to learn who is signing a
// contract (scope identify). It never creates a site session.
async function beginContractVerification(request, env, contractToken) {
  return beginOnlineIdCheck(request, env, { purpose: 'contract', contract: contractToken });
}

// online ID check for someone outside the intranet (contract signer, government)
async function beginOnlineIdCheck(request, env, target) {
  const missing = missingConfig(env);
  if (missing.length) return configPage(missing);
  const state = await sign({ kind: 'oauth', ...target, nonce: randomValue(), exp: now() + 600 }, env.SESSION_SECRET);
  const authorize = new URL(AUTHORIZE_URL);
  authorize.searchParams.set('client_id', env.DISCORD_CLIENT_ID.trim());
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('redirect_uri', callbackUrl(request, env));
  authorize.searchParams.set('scope', 'identify');
  authorize.searchParams.set('state', state);
  return new Response(null, { status: 302, headers: { Location: authorize.toString(), 'Set-Cookie': cookie(STATE_COOKIE, state, 600, request), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
}

// Public website visitors: Discord identity only (scope identify), kept in its
// own cookie for 2 hours. It opens nothing in the intranet.
const VISITOR_COOKIE = 'ems_visitor';
const VISITOR_SECONDS = 2 * 3600;
function visitorReturnPath(value) {
  const path = String(value || '');
  return /^\/(formular|oddeleni)\/[a-z0-9-]{1,64}$/.test(path) || ['/kariera', '/stiznosti', '/kontakt', '/smlouvy'].includes(path) ? path : '/';
}
async function beginVisitorLogin(request, env) {
  const missing = missingConfig(env);
  if (missing.length) return configPage(missing);
  const next = visitorReturnPath(new URL(request.url).searchParams.get('next'));
  const state = await sign({ kind: 'oauth', purpose: 'visitor', returnTo: next, nonce: randomValue(), exp: now() + 600 }, env.SESSION_SECRET);
  const target = new URL(AUTHORIZE_URL);
  target.searchParams.set('client_id', env.DISCORD_CLIENT_ID.trim());
  target.searchParams.set('response_type', 'code');
  target.searchParams.set('redirect_uri', callbackUrl(request, env));
  target.searchParams.set('scope', 'identify');
  target.searchParams.set('state', state);
  return new Response(null, { status: 302, headers: { Location: target.toString(), 'Set-Cookie': cookie(STATE_COOKIE, state, 600, request), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
}
// who is filling in a public form: the visitor cookie, or a signed-in employee
async function readVisitor(request, env) {
  if (!env.SESSION_SECRET) return null;
  const visitor = await verify(cookies(request)[VISITOR_COOKIE], env.SESSION_SECRET, 'visitor');
  if (visitor && /^\d{5,25}$/.test(String(visitor.id))) return { id: String(visitor.id), name: String(visitor.name || visitor.username || ''), username: String(visitor.username || ''), employee: false };
  const session = await readSession(request, env).catch(() => null);
  if (session?.sub) return { id: String(session.sub), name: String(session.displayName || ''), username: String(session.username || ''), employee: true };
  return null;
}

async function beginLogin(request, env) {
  const missing = missingConfig(env);
  if (missing.length) return configPage(missing);

  const requestUrl = new URL(request.url);
  const state = await sign({
    kind: 'oauth',
    nonce: randomValue(),
    returnTo: safePath(requestUrl.searchParams.get('next')),
    exp: now() + 600,
  }, env.SESSION_SECRET);
  const target = new URL(AUTHORIZE_URL);
  target.searchParams.set('client_id', env.DISCORD_CLIENT_ID.trim());
  target.searchParams.set('response_type', 'code');
  target.searchParams.set('redirect_uri', callbackUrl(request, env));
  target.searchParams.set('scope', 'identify guilds.members.read');
  target.searchParams.set('state', state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      'Set-Cookie': cookie(STATE_COOKIE, state, 600, request),
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

async function finishLogin(request, env) {
  const missing = missingConfig(env);
  if (missing.length) return configPage(missing);

  const url = new URL(request.url);
  if (url.searchParams.get('error')) {
    const cancelled = await verify(url.searchParams.get('state'), env.SESSION_SECRET, 'oauth');
    if (cancelled?.purpose === 'visitor') return new Response(null, { status: 302, headers: { Location: visitorReturnPath(cancelled.returnTo), 'Cache-Control': 'no-store' } });
    return messagePage('Přihlášení bylo zrušeno', 'Discord ověření nebylo dokončeno.', 401);
  }
  const code = url.searchParams.get('code');
  const returnedState = url.searchParams.get('state');
  const storedState = cookies(request)[STATE_COOKIE];
  if (!code || !returnedState || !storedState || !same(returnedState, storedState)) {
    return messagePage('Neplatný požadavek', 'Přihlašovací požadavek vypršel nebo nepatří tomuto prohlížeči.', 400);
  }
  const state = await verify(returnedState, env.SESSION_SECRET, 'oauth');
  if (!state) return messagePage('Přihlášení vypršelo', 'Vrať se na začátek a přihlas se znovu.', 400);

  const tokenResponse = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID.trim(),
      client_secret: env.DISCORD_CLIENT_SECRET.trim(),
      grant_type: 'authorization_code',
      code,
      redirect_uri: callbackUrl(request, env),
    }),
  });
  if (!tokenResponse.ok) {
    console.error('Discord token exchange:', tokenResponse.status);
    return messagePage('Discord ověření selhalo', 'Zkontroluj nastavenou Redirect URL a zkus přihlášení znovu.', 502);
  }
  const token = await tokenResponse.json();
  const auth = { Authorization: `Bearer ${token.access_token}` };
  if (state.purpose === 'contract' && CONTRACT_TOKEN_RE.test(String(state.contract || ''))) {
    // contract signing: remember who verified for 15 minutes, nothing else
    const userResponse = await fetch(`${API}/users/@me`, { headers: auth });
    if (!userResponse.ok) return messagePage('Online ID nelze ověřit', 'Nepodařilo se načíst údaje účtu. Zkus to znovu.', 502);
    const user = await userResponse.json();
    const signer = await sign({ kind: 'signer', contract: state.contract, id: String(user.id), username: String(user.username || ''), exp: now() + 900 }, env.SESSION_SECRET);
    const headers = new Headers({ Location: `/smlouva/${state.contract}#podpis`, 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', cookie(STATE_COOKIE, '', 0, request));
    headers.append('Set-Cookie', cookie(SIGNER_COOKIE, signer, 900, request));
    return new Response(null, { status: 302, headers });
  }
  if (state.purpose === 'settlement' && govSettlements().TOKEN_RE.test(String(state.settlement || ''))) {
    // government decision on a settlement: remember who verified for 15 minutes
    const userResponse = await fetch(`${API}/users/@me`, { headers: auth });
    if (!userResponse.ok) return messagePage('Online ID nelze ověřit', 'Nepodařilo se načíst údaje účtu. Zkus to znovu.', 502);
    const user = await userResponse.json();
    const signer = await sign({ kind: 'signer', settlement: state.settlement, id: String(user.id), username: String(user.username || ''), exp: now() + 900 }, env.SESSION_SECRET);
    const headers = new Headers({ Location: `/vyuctovani/${state.settlement}#potvrzeni`, 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', cookie(STATE_COOKIE, '', 0, request));
    headers.append('Set-Cookie', cookie(SETTLEMENT_SIGNER_COOKIE, signer, 900, request));
    return new Response(null, { status: 302, headers });
  }
  if (state.purpose === 'visitor') {
    // public website form: who the person is, nothing about their servers
    const userResponse = await fetch(`${API}/users/@me`, { headers: auth });
    if (!userResponse.ok) return messagePage('Online ID nelze ověřit', 'Nepodařilo se načíst údaje účtu. Zkuste to znovu.', 502);
    const user = await userResponse.json();
    const visitor = await sign({ kind: 'visitor', id: String(user.id), username: String(user.username || '').slice(0, 40), name: String(user.global_name || user.username || '').slice(0, 60), exp: now() + VISITOR_SECONDS }, env.SESSION_SECRET);
    const headers = new Headers({ Location: visitorReturnPath(state.returnTo), 'Cache-Control': 'no-store' });
    headers.append('Set-Cookie', cookie(STATE_COOKIE, '', 0, request));
    headers.append('Set-Cookie', cookie(VISITOR_COOKIE, visitor, VISITOR_SECONDS, request));
    return new Response(null, { status: 302, headers });
  }
  const [userResponse, memberResponse] = await Promise.all([
    fetch(`${API}/users/@me`, { headers: auth }),
    fetch(`${API}/users/@me/guilds/${encodeURIComponent(env.DISCORD_GUILD_ID.trim())}/member`, { headers: auth }),
  ]);
  if (!userResponse.ok) return messagePage('Discord účet nelze ověřit', 'Nepodařilo se načíst údaje Discord účtu.', 502);
  if (!memberResponse.ok) return messagePage('Přístup zamítnut', 'Tento Discord účet není členem požadovaného serveru.', 403);

  const [user, member] = await Promise.all([userResponse.json(), memberResponse.json()]);
  const requiredRole = String(env.DISCORD_REQUIRED_ROLE_ID || '').trim();
  const roles = Array.isArray(member.roles) ? member.roles.map(String) : [];
  const allowed = !requiredRole || roles.includes(requiredRole);
  await logLoginAttempt(env, user, roles, allowed);
  if (!allowed) {
    return messagePage('Chybí požadovaná role', 'Jsi členem serveru, ale nemáš roli potřebnou pro přístup k materiálům.', 403);
  }

  const hours = sessionHours(env.SESSION_TTL_HOURS);
  const sessionPayload = {
    kind: 'session',
    sub: String(user.id),
    username: String(user.username || 'Discord uživatel'),
    displayName: nameFromNick(member.nick, user.global_name || user.username),
    avatar: member.avatar ? `guild:${member.avatar}` : (user.avatar ? `user:${user.avatar}` : null),
    guild: env.DISCORD_GUILD_ID.trim(),
    requiredRole,
    realms: resolveRealms(roles),
    superAdmin: roles.includes(SUPER_ADMIN_ROLE),
    roles: roles.map(String).slice(0, 100), // e.g. the "Redaktor" role for the public news
    verifiedAt: now(),
    issuedAt: now(), // logins from before a "log everyone out" stop working
    exp: now() + hours * 3600,
  };
  const existedBefore = env.DB ? Boolean(await env.DB.prepare('SELECT 1 FROM users WHERE discord_id = ?1').bind(sessionPayload.sub).first()) : true;
  await touchUserRecord(env, sessionPayload);
  await syncRosterMember(env, sessionPayload.sub, member.nick, sessionPayload.displayName, sessionPayload.username);
  sessionPayload.needsProfile = !(await hasActiveRosterRow(env, sessionPayload.sub));
  const session = await sign(sessionPayload, env.SESSION_SECRET);

  // the old app lived at "/": land in the intranet (with the same #route) instead of the public site
  const asked = state.returnTo || '/';
  const returnTo = asked === '/' || asked.startsWith('/#') || asked.startsWith('/?') ? `/intranet${asked.slice(1)}` : asked;
  const separator = returnTo.includes('?') ? '&' : '?';
  const welcomeFlag = existedBefore ? 'back' : 'first';
  const headers = new Headers({ Location: `${returnTo}${separator}welcome=${welcomeFlag}`, 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, session, REMEMBER_SECONDS, request));
  headers.append('Set-Cookie', cookie(STATE_COOKIE, '', 0, request));
  return new Response(null, { status: 302, headers });
}

function logout(request) {
  return new Response(null, {
    status: 303,
    headers: { Location: '/intranet', 'Set-Cookie': cookie(SESSION_COOKIE, '', 0, request), 'Cache-Control': 'no-store' },
  });
}

// If Discord can't be reached, a session may keep refreshing on its old roles
// only this long after they were last actually confirmed with Discord.
const ROLE_RECHECK_GRACE_SECONDS = 24 * 3600;

// Looks the member up with the bot token. 'gone' = definitely no longer in the
// guild; 'unavailable' = couldn't tell (no token, Discord error/outage).
async function fetchLiveGuildMember(env, discordId) {
  const token = String(env.DISCORD_BOT_TOKEN || '').trim();
  if (!token) return { status: 'unavailable' };
  try {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(env.DISCORD_GUILD_ID.trim())}/members/${encodeURIComponent(discordId)}`, {
      headers: { Authorization: `Bot ${token}` },
    });
    if (response.status === 404) return { status: 'gone' };
    if (!response.ok) return { status: 'unavailable' };
    return { status: 'ok', member: await response.json() };
  } catch (error) {
    console.error('live member check failed:', error?.message || error);
    return { status: 'unavailable' };
  }
}

// Discord caps nicknames at 32 characters.
const DISCORD_NICK_MAX = 32;

// Swaps only the "[TAG]" prefix of a nickname and keeps the rest exactly as it
// was; a nickname without a prefix gets one in front of the fallback name.
function nickWithTag(currentNick, fallbackName, tag) {
  const nick = String(currentNick || '').trim();
  const match = nick.match(/^\[[^\]]*\]\s*(.*)$/);
  const rest = match ? match[1].trim() : (nick || String(fallbackName || '').trim());
  return `[${tag}] ${rest}`.trim();
}

// Sets a member's server nickname via the bot. Needs the bot's "Manage
// Nicknames" permission and a role above the member's highest role; Discord
// never lets a bot rename the server owner.
async function setDiscordNickname(env, discordId, nick) {
  const token = String(env.DISCORD_BOT_TOKEN || '').trim();
  if (!token) return { ok: false, error: 'Discord bot není na serveru nastavený.' };
  try {
    const response = await fetch(`${API}/guilds/${encodeURIComponent(env.DISCORD_GUILD_ID.trim())}/members/${encodeURIComponent(discordId)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json', 'X-Audit-Log-Reason': 'EMS Internal System' },
      body: JSON.stringify({ nick }),
    });
    if (response.ok) return { ok: true };
    if (response.status === 403) return { ok: false, error: 'Bot nemá oprávnění tuhle přezdívku změnit (potřebuje „Spravovat přezdívky“ a roli výš než dotyčný; majiteli serveru ji Discord změnit nedovolí).' };
    if (response.status === 404) return { ok: false, error: 'Tenhle člověk už na Discord serveru není.' };
    console.error('discord nickname update failed:', response.status);
    return { ok: false, error: `Discord přezdívku nepřijal (chyba ${response.status}).` };
  } catch (error) {
    console.error('discord nickname update failed:', error?.message || error);
    return { ok: false, error: 'Discord teď neodpovídá, zkus to za chvíli znovu.' };
  }
}

async function hasActiveRosterRow(env, discordId) {
  if (!env.DB) return true;
  const row = await env.DB.prepare('SELECT 1 AS x FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(discordId).first();
  return Boolean(row);
}

function endSession(request, message) {
  const headers = new Headers(securityHeaders('application/json; charset=utf-8'));
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, '', 0, request));
  return new Response(JSON.stringify({ ok: false, sessionExpired: true, error: message }), { status: 401, headers });
}

// Refreshing re-reads the person's roles from Discord instead of just
// re-signing the old ones — otherwise a revoked role (or someone who left the
// server) would keep access for as long as a tab stays open.
async function refreshSession(request, env, session) {
  const result = await rebuildSession(env, session);
  if (!result.payload) return endSession(request, result.end);
  const payload = result.payload;
  payload.needsProfile = !(await hasActiveRosterRow(env, session.sub));
  const token = await sign(payload, env.SESSION_SECRET);
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' });
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, token, REMEMBER_SECONDS, request));
  return new Response(JSON.stringify({ ok: true, expiresAt: new Date(payload.exp * 1000).toISOString() }), { status: 200, headers });
}

// "Stay logged in": the session token still expires after SESSION_TTL_HOURS
// (and is refreshed while the site is open), but the cookie lives 7 days. An
// expired token inside that window is re-checked with Discord (still on the
// server, still has the role) and silently renewed — no new Discord login.
const REMEMBER_SECONDS = 7 * 24 * 3600;
const pendingSessionCookies = new WeakMap();

// A super admin can end every login at once ("Odhlásit všechny"): tokens
// issued before this moment stop working. Cached briefly per database.
const sessionCutoffCache = new WeakMap();
async function sessionCutoff(env) {
  if (!env.DB) return 0;
  const cached = sessionCutoffCache.get(env.DB);
  if (cached && Date.now() - cached.at < 30000) return cached.value;
  let value = 0;
  try {
    const row = await env.DB.prepare("SELECT value FROM bot_config WHERE key = 'sessions_valid_after'").first();
    value = Number(row?.value) || 0;
  } catch { /* table missing in a bare setup */ }
  sessionCutoffCache.set(env.DB, { value, at: Date.now() });
  return value;
}

async function readSession(request, env) {
  if (!env.SESSION_SECRET || !env.DISCORD_GUILD_ID) return null;
  const session = await verify(cookies(request)[SESSION_COOKIE], env.SESSION_SECRET, 'session', REMEMBER_SECONDS);
  if (!session || session.guild !== env.DISCORD_GUILD_ID.trim()) return null;
  if (String(session.requiredRole || '') !== String(env.DISCORD_REQUIRED_ROLE_ID || '').trim()) return null;
  if (!Array.isArray(session.realms)) return null;
  if ((Number(session.issuedAt) || 0) < await sessionCutoff(env)) return null;
  if (session.exp <= now()) return { ...session, stale: true };
  return session;
}

// Re-confirms a session with Discord and gives it a new expiry, or says why not.
async function rebuildSession(env, session) {
  const hours = sessionHours(env.SESSION_TTL_HOURS);
  const live = await fetchLiveGuildMember(env, session.sub);
  const { stale, ...base } = session;
  if (live.status === 'gone') return { end: 'Už nejsi členem Discord serveru.' };
  if (live.status === 'ok') {
    const roles = Array.isArray(live.member.roles) ? live.member.roles.map(String) : [];
    const requiredRole = String(env.DISCORD_REQUIRED_ROLE_ID || '').trim();
    if (requiredRole && !roles.includes(requiredRole)) return { end: 'Na Discordu už nemáš roli potřebnou pro přístup.' };
    return { payload: { ...base, displayName: nameFromNick(live.member.nick, live.member.user?.global_name || base.displayName), realms: resolveRealms(roles), superAdmin: roles.includes(SUPER_ADMIN_ROLE), roles: roles.slice(0, 100), verifiedAt: now(), exp: now() + hours * 3600 } };
  }
  if (!Number.isFinite(base.verifiedAt) || now() - base.verifiedAt > ROLE_RECHECK_GRACE_SECONDS) return { end: 'Přihlášení vypršelo. Přihlas se prosím znovu.' };
  return { payload: { ...base, exp: now() + hours * 3600 } };
}

async function renewStaleSession(request, env, session) {
  const result = await rebuildSession(env, session);
  if (!result.payload) return null;
  const token = await sign(result.payload, env.SESSION_SECRET);
  pendingSessionCookies.set(request, cookie(SESSION_COOKIE, token, REMEMBER_SECONDS, request));
  return result.payload;
}

async function sign(payload, secret) {
  const body = encode(new TextEncoder().encode(JSON.stringify(payload)));
  return `${body}.${await signature(body, secret)}`;
}

async function verify(token, secret, kind, staleSeconds = 0) {
  if (!token || typeof token !== 'string') return null;
  const [body, received, extra] = token.split('.');
  if (!body || !received || extra || !same(received, await signature(body, secret))) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(decode(body)));
    return payload.kind === kind && Number.isFinite(payload.exp) && payload.exp + staleSeconds > now() ? payload : null;
  } catch {
    return null;
  }
}

async function signature(value, secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return encode(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))));
}

function encode(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decode(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

function randomValue() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return encode(bytes);
}

function same(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1) result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return result === 0;
}

function cookies(request) {
  return Object.fromEntries((request.headers.get('Cookie') || '').split(';').map((part) => {
    const index = part.indexOf('=');
    return index < 0 ? ['', ''] : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
  }).filter(([key]) => key));
}

function cookie(name, value, maxAge, request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${value}; Path=/; HttpOnly${secure}; SameSite=Lax; Max-Age=${Math.max(0, Math.floor(maxAge))}`;
}

function callbackUrl(request, env) {
  const configured = String(env.SITE_URL || '').trim();
  return `${configured ? new URL(configured).origin : new URL(request.url).origin}/auth/callback`;
}

function safePath(value) {
  // only a plain same-site path: no "//", no backslash (browsers read it as "/"), no control or space characters
  return value && /^\/(?![\/\\])[^\\\s\x00-\x1f]*$/.test(value) ? value.slice(0, 2000) : '/';
}

function sessionHours(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.min(24, Math.max(1, parsed)) : 8;
}

function now() { return Math.floor(Date.now() / 1000); }
function isPage(url) {
  const last = url.pathname.split('/').pop() || '';
  return url.pathname === '/' || url.pathname.endsWith('.html') || !last.includes('.');
}
function missingConfig(env) {
  return ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'DISCORD_GUILD_ID', 'SESSION_SECRET'].filter((key) => !String(env[key] || '').trim());
}

function loginPage(request, env) {
  const missing = missingConfig(env);
  const role = String(env.DISCORD_REQUIRED_ROLE_ID || '').trim();
  const content = missing.length
    ? `<div class="notice"><b>Chybí nastavení Cloudflare</b><span>${escapeHtml(missing.join(', '))}</span></div>`
    : '<a class="discord-button" id="discordLogin" href="/auth/login">Přihlásit se přes Discord <span>→</span></a>';
  return page('Přihlášení · EMS Internal System', `
    <h1>Přihlášení pro zaměstnance</h1>
    <p>EMS Internal System. Intranet je jen pro členy propojeného Discord serveru${role ? ' s povolenou rolí' : ''}.</p>${content}
    <small>Web ověří pouze Discord účet, členství na serveru${role ? ' a požadovanou roli' : ''}. Tvoje heslo nikdy neuvidí.</small>
    <script>const a=document.getElementById('discordLogin');if(a)a.href='/auth/login?next='+encodeURIComponent(location.pathname+location.search+location.hash)</script>`, 200);
}

function configPage(missing) {
  return messagePage('Web ještě není nastavený', `V Cloudflare chybí: ${missing.join(', ')}.`, 503, false);
}

function noAccessPage(request) {
  return page('Bez přiřazené sekce · EMS Internal System', `
    <h1>Zatím nemáš přiřazenou sekci</h1>
    <p>Tvůj Discord účet je ověřený, ale nemáš žádnou z rolí, které odemykají obsah (terénní péče, nemocniční péče, psychiatrie, školení). Ozvi se administrátorovi serveru, ať ti přiřadí roli.</p>
    <form method="post" action="/auth/logout"><button class="discord-button" type="submit">Odhlásit se a zkusit znovu <span>→</span></button></form>
    <small>Jakmile roli dostaneš, stačí se znovu přihlásit přes Discord.</small>`, 200);
}

function messagePage(title, message, status, retry = true) {
  return page(`${title} · EMS Internal System`, `
    <h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>
    ${retry ? '<a class="discord-button" href="/auth/login">Zkusit přihlášení znovu <span>→</span></a>' : ''}
    <small>Pokud máš mít přístup, obrať se na správce Discord serveru.</small>`, status);
}

function page(title, content, status) {
  // the look of the public website (design/public-site/DESIGN.md): white paper, large type, a real photo
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escapeHtml(title)}</title>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,300..800&display=swap"><style>
  :root{--ink:#0a1030;--ink-2:#343b58;--muted:#5d6480;--line:#dfe2ec;--primary:#1b34d6;--hover:#0f229c;--ground:#070b24;--red:#d8231c;--ease:cubic-bezier(.22,1,.36,1);color-scheme:light}
  *{box-sizing:border-box}body{margin:0;font:17px/1.62 "Mona Sans",system-ui,sans-serif;background:#fff;color:var(--ink)}
  .split{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);min-height:100vh}
  .shot{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:clamp(24px,3.4vw,48px);background:linear-gradient(transparent 45%,rgba(7,11,36,.86)),url(/assets/web/sanitka.jpg) 62% 50%/cover,var(--ground);color:#fff;animation:wipe 1s var(--ease) both}
  .shot b{font-size:clamp(40px,6vw,88px);line-height:.98;font-weight:650;font-stretch:112%;letter-spacing:-.035em}
  .shot svg{width:100%;height:84px;margin-top:12px;fill:none;stroke:var(--red);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
  .shot path{stroke-dasharray:1;animation:trace 1.8s .35s var(--ease) both}
  main{display:flex;flex-direction:column;padding:clamp(20px,3.4vw,48px)}
  header{display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:15px}
  header img{width:48px;height:48px;padding:6px;border-radius:10px;background:var(--ground)}
  a{color:var(--primary)}
  .box{margin:auto 0;max-width:460px;padding:48px 0;animation:fade .8s .15s var(--ease) both}
  h1{margin:0;font-size:clamp(38px,4.4vw,60px);line-height:1.02;font-weight:650;font-stretch:112%;letter-spacing:-.035em;text-wrap:balance}
  p{margin:20px 0 32px;color:var(--ink-2)}
  .discord-button{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:52px;padding:0 30px;border:0;border-radius:999px;background:var(--primary);color:#fff;font:600 17px "Mona Sans",system-ui,sans-serif;text-decoration:none;cursor:pointer;transition:background-color .2s}
  .discord-button:hover{background:var(--hover)}.discord-button span{transition:transform .35s var(--ease)}.discord-button:hover span{transform:translateX(5px)}
  small{display:block;margin-top:28px;padding-top:20px;border-top:1px solid var(--line);color:var(--muted);font-size:14px;line-height:1.55}
  .notice{display:flex;flex-direction:column;gap:5px;padding:14px;border:1px solid var(--red);border-radius:6px;overflow-wrap:anywhere}
  @keyframes wipe{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}}@keyframes fade{from{opacity:0;transform:translateY(18px)}}@keyframes trace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
  @media(max-width:1000px){.split{grid-template-columns:1fr;grid-template-rows:auto 1fr}.shot{min-height:34vh}.shot svg{height:56px}.box{padding:32px 0}.discord-button{width:100%}}
  @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  </style></head><body><div class="split">
  <div class="shot" aria-hidden="true"><b>Pillbox Hill</b><svg viewBox="0 0 600 84" preserveAspectRatio="none"><path pathLength="1" d="M0 56H70q12-14 24 0h18l6 8 9-56 10 66 7-18h22q20-26 40 0h104q12-14 24 0h18l6 8 9-56 10 66 7-18h22q20-26 40 0h104"/></svg></div>
  <main><header><img src="/assets/server-icon.png" alt="Pillbox Hill Medical Center"><a href="/">← Web nemocnice</a></header><div class="box">${content}</div></main></div></body></html>`;
  return new Response(html, { status, headers: securityHeaders('text/html; charset=utf-8') });
}

function escapeHtml(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
function json(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: securityHeaders('application/json; charset=utf-8') });
}
function securityHeaders(type) {
  return { 'Content-Type': type, 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https://cdn.discordapp.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'", 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex, nofollow' };
}
// How long the browser may keep a file. Everything behind the login stays
// "private" (never in a shared cache). Images are kept for a day; the app
// itself and data.js are kept but re-checked on every load (a cheap 304 when
// nothing changed), so a new deploy shows up immediately.
const CACHE_POLICIES = {
  images: 'private, max-age=86400',
  revalidate: 'private, no-cache',
};

// the intranet's single page; with the Christmas decorations on, <html> says so (season.js reads it)
// Writes that create something counted in the statistics — refused while paused.
// (Cancelling an entry stays possible.)
const PAUSE_BLOCKED_PATHS = new Set([
  '/api/duty/start', '/api/call-records', '/api/call-reports', '/api/call-reports/join', '/api/call-reports/publish',
  '/api/medical-records', '/api/dept-records', '/api/dept-records/publish', '/api/coroner/case',
  '/api/sales', '/api/staff-expenses', '/api/agency-treatments',
]);

// ---------- Úložiště (R2): usage by area + files nothing points at ----------
// Every column that holds an R2 key. A file outside backups whose key is in none
// of them is an orphan (left behind by an old bug or an interrupted upload).
const STORAGE_REFERENCES = [
  ['department_section_attachments', 'r2_key'], ['department_member_items', 'r2_key'], ['uniform_images', 'r2_key'],
  ['coroner_case_photos', 'r2_key'], ['vehicles', 'image_key'], ['vehicle_kind_images', 'image_key'],
  ['roster_departments', 'logo_key'], ['public_news', 'cover_key'], ['public_leaders', 'photo_key'],
  ['public_departments', 'photo_key'], ['public_departments', 'chief_photo_key'], ['staff_photos', 'photo_key'], ['staff_photos', 'pending_key'],
];
const STORAGE_KEEP_PREFIXES = [BACKUP_PREFIX, 'reset-backups/'];
const STORAGE_AREAS = [
  ['backups/', 'Noční zálohy'], ['reset-backups/', 'Zálohy před novým serverem'], ['dept-folder/', 'Složky členů oddělení'],
  ['dept-logo/', 'Loga oddělení'], ['dept/', 'Přílohy sekcí oddělení'], ['uniforms/', 'Oblečení'], ['vehicle-kinds/', 'Druhy vozidel'],
  ['vehicles/', 'Vozidla'], ['coroner/', 'Fotky koronera'], ['staff-pending/', 'Fotky zaměstnanců ke schválení'], ['public/', 'Veřejný web'],
];
async function storageAudit(env) {
  if (!env.DEPT_FILES) return { areas: [], total: 0, count: 0, orphans: [] };
  const objects = [];
  let cursor;
  do {
    const page = await env.DEPT_FILES.list({ cursor, limit: 1000 });
    objects.push(...(page.objects || []));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor && objects.length < 20000);
  const sql = [...STORAGE_REFERENCES.map(([table, column]) => `SELECT ${column} AS k FROM ${table} WHERE ${column} IS NOT NULL`),
    "SELECT value AS k FROM public_settings WHERE key = 'hero_key' AND value != ''"].join(' UNION ');
  const { results } = await env.DB.prepare(sql).all();
  const used = new Set((results || []).map((row) => String(row.k)));
  const areas = new Map(STORAGE_AREAS.map(([prefix, label]) => [prefix, { prefix, label, count: 0, bytes: 0 }]));
  const other = { prefix: '', label: 'Ostatní', count: 0, bytes: 0 };
  const dayAgo = Date.now() - 86400e3;
  const orphans = [];
  for (const object of objects) {
    const area = STORAGE_AREAS.find(([prefix]) => object.key.startsWith(prefix));
    const bucket = area ? areas.get(area[0]) : other;
    bucket.count += 1; bucket.bytes += object.size || 0;
    if (STORAGE_KEEP_PREFIXES.some((prefix) => object.key.startsWith(prefix)) || used.has(object.key)) continue;
    const uploaded = object.uploaded ? new Date(object.uploaded).toISOString() : null;
    orphans.push({ key: object.key, size: object.size || 0, uploaded, area: area ? area[1] : 'Ostatní', deletable: !uploaded || Date.parse(uploaded) < dayAgo });
  }
  return {
    areas: [...areas.values(), other].filter((item) => item.count),
    total: objects.reduce((sum, object) => sum + (object.size || 0), 0),
    count: objects.length,
    orphans: orphans.sort((a, b) => b.size - a.size),
  };
}

// Pozastavený režim (e.g. the game server is down): the web works, but nothing
// reminds or nags anyone — no duty checks, no reminders, no confirmation bar —
// and deadlines stop. Switching it off moves running deadlines on by the pause.
function parsePause(raw) {
  try {
    const value = JSON.parse(raw || '');
    return value && value.since ? value : null;
  } catch { return null; }
}
async function pauseSetting(env) {
  if (!env.DB) return null;
  const row = await env.DB.prepare("SELECT value FROM public_settings WHERE key = 'paused'").first().catch(() => null);
  return parsePause(row?.value);
}
// While paused, deadlines are compared against the moment the pause began: nothing expires mid-pause.
async function deadlineClock(env) {
  return (await pauseSetting(env))?.since || new Date().toISOString();
}
// deadlines that were still running when the pause began move on by its length
async function shiftDeadlinesAfterPause(env, since, now = new Date()) {
  const ms = Math.max(0, now.getTime() - Date.parse(since));
  if (!ms) return 0;
  // each deadline moves by the part of the pause it lived through (things created mid-pause only by the time since they were created)
  const nowIso = now.toISOString();
  const shift = (column) => `strftime('%Y-%m-%dT%H:%M:%fZ', julianday(${column}) + (julianday(?2) - julianday(MAX(?1, created_at))))`;
  await env.DB.batch([
    env.DB.prepare(`UPDATE promotion_requests SET deadline_at = ${shift('deadline_at')} WHERE status = 'pending' AND deadline_at IS NOT NULL AND deadline_at > ?1`).bind(since, nowIso),
    env.DB.prepare(`UPDATE continuation_letters SET deadline = ${shift('deadline')} WHERE answer IS NULL AND cancelled_at IS NULL AND deadline > ?1`).bind(since, nowIso),
    env.DB.prepare(`UPDATE activity_checks SET deadline = ${shift('deadline')} WHERE deadline > ?1`).bind(since, nowIso),
  ]);
  return Math.round(ms / 86400e3 * 10) / 10 || 0;
}

// the mourning mode while it lasts (it switches itself off after `until`)
const MOURNING_MAX_DAYS = 7;
function parseMourning(raw) {
  try {
    const value = JSON.parse(raw || '');
    return value && value.name && value.until > new Date().toISOString() ? value : null;
  } catch { return null; }
}
async function mourningSetting(env) {
  if (!env.DB) return null;
  const row = await env.DB.prepare("SELECT value FROM public_settings WHERE key = 'mourning'").first().catch(() => null);
  return parseMourning(row?.value);
}
async function seasonSetting(env) {
  if (!env.DB) return '';
  const row = await env.DB.prepare("SELECT value FROM public_settings WHERE key = 'season'").first().catch(() => null);
  return row?.value === 'xmas' ? 'xmas' : '';
}
async function intranetPage(request, env, url) {
  const asset = await env.ASSETS.fetch(new Request(`${url.origin}/`, { headers: request.headers }));
  const [season, mourning, paused] = asset.ok ? await Promise.all([seasonSetting(env), mourningSetting(env), pauseSetting(env)]) : ['', null, null];
  if (!season && !mourning && !paused) return secure(asset, true, 'revalidate');
  const attrs = `${season ? ` data-season="${season}"` : ''}${mourning ? ' data-mourning' : ''}${paused ? ' data-paused' : ''}`;
  let html = (await asset.text()).replace('<html lang="cs"', `<html lang="cs"${attrs}`);
  if (mourning) html = html.replace('</head>', () => `<meta name="ems-mourning" content="${escapeHtml(JSON.stringify(mourning))}"></head>`);
  if (paused) html = html.replace('</head>', () => `<meta name="ems-paused" content="${escapeHtml(JSON.stringify(paused))}"></head>`);
  const response = secure(new Response(html, { status: 200, headers: asset.headers }), true, 'revalidate');
  response.headers.delete('ETag'); response.headers.delete('Last-Modified'); response.headers.delete('Content-Length');
  return response;
}

function secure(response, protectedContent, cache = null) {
  const result = new Response(response.body, response);
  result.headers.set('Cache-Control', protectedContent ? (CACHE_POLICIES[cache] || 'private, no-store') : 'public, max-age=3600');
  result.headers.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data: https://cdn.discordapp.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'");
  result.headers.set('Referrer-Policy', 'no-referrer');
  result.headers.set('X-Content-Type-Options', 'nosniff');
  result.headers.set('X-Frame-Options', 'DENY');
  result.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return result;
}

// ---------- smlouvy ----------
// Leadership issues contracts from templates edited on the web. A contract is
// readable by the other party without logging in (unguessable link), can be
// signed there, and shows "pozbyla platnosti" by itself once it ends.
// Until contracts are officially released only super admins see them; flip
// this to true (and `contractsReleased` in app.js) to open them to all admins.
// Released to every admin so far: only the employment contract. Other
// templates and editing templates stay super-admin until they are released.
const CONTRACT_TEMPLATES_RELEASED = new Set(['tpl-pracovni']);
const canUseContracts = (session) => isAdmin(session);
const canUseAllContracts = (session) => isSuperAdmin(session);
const contractTemplateAllowed = (session, templateId) => canUseAllContracts(session) || CONTRACT_TEMPLATES_RELEASED.has(templateId);

const CONTRACT_FIELD_TYPES = new Set(['text', 'textarea', 'number', 'money', 'date', 'select', 'list']);
const CONTRACT_KEY_RE = /^[a-z][a-z0-9_]{0,29}$/;
const CONTRACT_BUILTIN_KEYS = new Set(['cislo', 'sams_zastupce', 'sams_funkce', 'strana', 'strana_adresa', 'strana_narozeni', 'strana_zastupce', 'strana_funkce', 'od', 'do', 'doba', 'mesice', 'dnes']);

const czDateLong = (ymd) => {
  if (!isYmd(String(ymd || ''))) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return `${d}. ${m}. ${y}`;
};
const formatMoney = (value) => `${Math.round(Number(value) || 0).toLocaleString('cs-CZ').replace(/ /g, ' ')} $`;
const contractNumberValue = (raw) => Number(String(raw ?? '').replace(/\s/g, '').replace(',', '.').replace(/[^0-9.\-]/g, '')) || 0;

function contractMonths(from, to) {
  if (!isYmd(from) || !isYmd(to || '')) return 1;
  const days = (new Date(`${to}T12:00:00Z`) - new Date(`${from}T12:00:00Z`)) / 86400e3 + 1;
  return Math.max(1, Math.round(days / 30.44));
}

// {{= pocet * cena * mesice | $}} — only numbers, field names and + - * / ( )
function evaluateContractExpression(expression, numbers) {
  const tokens = String(expression).match(/\d+(?:[.,]\d+)?|[a-z][a-z0-9_]*|[-+*/()]/gi) || [];
  if (tokens.join('') !== String(expression).replace(/\s+/g, '')) return null;
  let index = 0;
  const peek = () => tokens[index];
  const factor = () => {
    const token = tokens[index++];
    if (token === '(') { const value = sum(); index++; return value; }
    if (token === '-') return -factor();
    if (/^\d/.test(token || '')) return Number(token.replace(',', '.'));
    if (/^[a-z]/i.test(token || '')) return numbers[token] ?? 0;
    throw new Error('bad');
  };
  const product = () => {
    let value = factor();
    while (peek() === '*' || peek() === '/') { const op = tokens[index++]; const right = factor(); value = op === '*' ? value * right : (right ? value / right : 0); }
    return value;
  };
  const sum = () => {
    let value = product();
    while (peek() === '+' || peek() === '-') { const op = tokens[index++]; const right = product(); value = op === '+' ? value + right : value - right; }
    return value;
  };
  try {
    const value = sum();
    return index === tokens.length && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

// An employment contract names the employee by date of birth (kept in
// party_address); other contracts by address / seat. Employment contracts
// issued before the change keep their address.
function contractBirthDate(contract) {
  return isEmploymentContract(contract.partyKind, contract.fields) && isYmd(contract.partyAddress || '') ? contract.partyAddress : null;
}

function partyIdentityLine(contract, fillSpan, missingSpan) {
  const birth = contractBirthDate(contract);
  if (birth) return `datum narození ${fillSpan(czDateLong(birth))}`;
  if (isEmploymentContract(contract.partyKind, contract.fields) && !contract.partyAddress) return `datum narození ${missingSpan('datum narození')}`;
  return `${contract.partyKind === 'person' ? 'bytem' : 'se sídlem'} ${contract.partyAddress ? fillSpan(contract.partyAddress) : missingSpan('adresa')}`;
}

function contractContext(contract) {
  const fields = Array.isArray(contract.fields) ? contract.fields : [];
  const values = contract.values || {};
  // the text keeps the term it was signed with, even after employment is ended early
  const termTo = contract.endKind ? contract.signedTermTo : contract.validTo;
  const months = termTo ? contractMonths(contract.validFrom, termTo) : 1;
  const builtins = {
    cislo: contract.number || 'SAMS-SM-…',
    sams_zastupce: contract.issuedByName || '',
    sams_funkce: contract.issuedByRole || '',
    strana: contract.partyName || '',
    strana_adresa: contractBirthDate(contract) ? '' : contract.partyAddress || '',
    strana_narozeni: contractBirthDate(contract) ? czDateLong(contractBirthDate(contract)) : '',
    strana_zastupce: contract.partyRep || '',
    strana_funkce: contract.partyRepRole || '',
    od: czDateLong(contract.validFrom),
    do: termTo ? czDateLong(termTo) : 'odvolání (na dobu neurčitou)',
    doba: termTo ? `na dobu určitou do ${czDateLong(termTo)}` : 'na dobu neurčitou',
    mesice: String(months),
    dnes: czDateLong(pragueDate()),
  };
  const numbers = { mesice: months };
  for (const field of fields) numbers[field.key] = contractNumberValue(values[field.key]);
  return { fields, values, builtins, numbers, indefinite: !termTo };
}

const fillSpan = (text) => `<span class="ct-fill">${escapeHtml(text)}</span>`;
const missingSpan = (label) => `<span class="ct-fill empty">[${escapeHtml(label)}]</span>`;

function contractPlaceholder(raw, ctx) {
  const inner = raw.trim();
  if (inner.startsWith('=')) {
    const [expression, format] = inner.slice(1).split('|').map((part) => part.trim());
    const value = evaluateContractExpression(expression, ctx.numbers);
    if (value === null) return missingSpan('chyba ve výpočtu');
    return fillSpan(format === '$' ? formatMoney(value) : Number(value.toFixed(2)).toLocaleString('cs-CZ'));
  }
  const [key, filter] = inner.split('|').map((part) => part.trim());
  if (CONTRACT_BUILTIN_KEYS.has(key)) {
    const value = ctx.builtins[key];
    return value ? fillSpan(value) : missingSpan(key);
  }
  const field = ctx.fields.find((item) => item.key === key);
  if (!field) return missingSpan(`neznámé pole ${key}`);
  const value = String(ctx.values[key] ?? '').trim();
  if (!value) return missingSpan(field.label);
  if (field.type === 'money') return fillSpan(formatMoney(contractNumberValue(value)));
  if (field.type === 'date') return fillSpan(czDateLong(value) || value);
  if (field.type === 'list') return fillSpan(value.split('\n').map((item) => item.trim()).filter(Boolean).join(', '));
  if (filter === 'velka') return fillSpan(value.toLocaleUpperCase('cs'));
  return fillSpan(value);
}

// Template text → HTML: escape, expand {{list|seznam}} lines, fill
// placeholders, then a tiny markdown (## articles, 1. items, nested - items).
function renderContractBody(body, ctx) {
  const lines = [];
  // {{#urcita}}…{{/urcita}} only for a fixed term, {{#neurcita}}…{{/neurcita}} only for an indefinite one
  const text = String(body || '').replace(/\{\{#(urcita|neurcita)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, kind, inner) => ((kind === 'neurcita') === Boolean(ctx.indefinite) ? inner : ''));
  for (const rawLine of text.split('\n')) {
    const listMatch = rawLine.match(/^(\s*)\{\{\s*([a-z][a-z0-9_]*)\s*\|\s*seznam\s*\}\}\s*$/);
    if (listMatch) {
      const value = String(ctx.values[listMatch[2]] ?? '');
      const items = value.split('\n').map((item) => item.trim()).filter(Boolean);
      const field = ctx.fields.find((item) => item.key === listMatch[2]);
      if (!items.length) lines.push(`${listMatch[1] || '   '}- ${missingSpan(field?.label || listMatch[2])}`);
      for (const item of items) lines.push(`${listMatch[1] || '   '}- ${fillSpan(item)}`);
      continue;
    }
    lines.push(escapeHtml(rawLine).replace(/\{\{([^}]{1,120})\}\}/g, (_, inner) => contractPlaceholder(inner, ctx)));
  }
  const inline = (text) => text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:]|$)/g, '$1<em>$2</em>');
  let html = '';
  let inArticle = false;
  let list = null; // 'ol' | 'ul'
  let item = null;
  let sub = false;
  const closeSub = () => { if (sub) { item += '</ol>'; sub = false; } };
  const closeItem = () => { if (item !== null) { closeSub(); html += `<li>${item}</li>`; item = null; } };
  const closeList = () => { closeItem(); if (list) { html += `</${list}>`; list = null; } };
  for (const line of lines) {
    const heading = line.match(/^##\s+(.+)$/);
    const numbered = line.match(/^\d+\.\s+(.*)$/);
    const bullet = line.match(/^-\s+(.*)$/);
    const nested = line.match(/^\s{2,}-\s+(.*)$/);
    if (heading) {
      closeList();
      if (inArticle) html += '</section>';
      const [title, subtitle] = heading[1].split('|').map((part) => part.trim());
      html += `<section class="ct-art"><h2>${inline(title)}${subtitle ? `<span>${inline(subtitle)}</span>` : ''}</h2>`;
      inArticle = true;
    } else if (numbered || bullet) {
      const kind = numbered ? 'ol' : 'ul';
      if (list !== kind) { closeList(); html += `<${kind}>`; list = kind; }
      closeItem();
      item = inline((numbered || bullet)[1]);
    } else if (nested && item !== null) {
      if (!sub) { item += '<ol type="a">'; sub = true; }
      item += `<li>${inline(nested[1])}</li>`;
    } else if (!line.trim()) {
      closeList();
    } else if (item !== null && /^\s+/.test(line)) {
      closeSub();
      item += ` ${inline(line.trim())}`;
    } else {
      closeList();
      html += `<p>${inline(line.trim())}</p>`;
    }
  }
  closeList();
  if (inArticle) html += '</section>';
  return html;
}

const SAMS_STAMP_SVG = `<svg class="ct-stamp" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="ctStampPath" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0"/></defs><g fill="none" stroke="#1b3a8a"><circle cx="100" cy="100" r="92" stroke-width="5"/><circle cx="100" cy="100" r="58" stroke-width="2.5"/></g><text fill="#1b3a8a" font-family="Arial, sans-serif" font-weight="700" font-size="15" letter-spacing="2.4"><textPath href="#ctStampPath">SAN ANDREAS MEDICAL SERVICES • SAMS •</textPath></text><g fill="#1b3a8a" transform="translate(100 100)"><rect x="-8" y="-32" width="16" height="64" rx="2"/><rect x="-8" y="-32" width="16" height="64" rx="2" transform="rotate(60)"/><rect x="-8" y="-32" width="16" height="64" rx="2" transform="rotate(-60)"/></g></svg>`;

function contractState(row, today = pragueDate()) {
  if (row.cancelled_at || row.cancelledAt) return 'cancelled';
  const to = row.valid_to ?? row.validTo;
  if (to && today > to) return 'expired';
  const from = row.valid_from ?? row.validFrom;
  if (!(row.signed_at || row.signedAt)) return 'awaiting';
  if (from && today < from) return 'upcoming';
  return 'active';
}

// The contract sheet — identical for leadership and for the other party.
function renderContractSheet(contract) {
  const ctx = contractContext(contract);
  const state = contractState(contract);
  const surname = signatureSurname(contract.issuedByName);
  const party = contract.partyKind === 'person';
  const voidLabel = state === 'expired' && contract.endKind ? `Pracovní poměr skončil dne ${czDateLong(contract.validTo)} – ${EMPLOYMENT_END_KINDS[contract.endKind] || ''}`
    : state === 'expired' ? `Smlouva pozbyla platnosti dne ${czDateLong(contract.validTo)}`
    : state === 'cancelled' ? `Smlouva zrušena dne ${czDateLong(pragueDate(new Date(contract.cancelledAt)))}` : '';
  return `<article class="ct-paper${voidLabel ? ' void' : ''}">
    ${voidLabel ? `<div class="ct-void" role="note">${escapeHtml(voidLabel.toUpperCase()).replace(' – ', '<br>')}</div>` : ''}
    <div class="ct-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Los Santos · licence HC-96</small></div><div class="ct-num">Číslo smlouvy<b>${escapeHtml(contract.number || 'SAMS-SM-…')}</b></div></div>
    <h1 class="ct-title">${escapeHtml(contract.title)}</h1>
    ${contract.subtitle ? `<p class="ct-subtitle">${escapeHtml(contract.subtitle)}</p>` : ''}
    <div class="ct-parties">
      <div class="ct-party"><div class="ct-role">${escapeHtml(contract.samsLabel)}</div><b>San Andreas Medical Services</b><br>se sídlem Pillbox Hill Medical Center, Los Santos<br>zastoupená: ${contract.issuedByName ? fillSpan(contract.issuedByName) : missingSpan('kdo vystavuje')}${contract.issuedByRole ? `, ${fillSpan(contract.issuedByRole)}` : ''}<br><i>(dále jen „SAMS“)</i></div>
      <div class="ct-and">a</div>
      <div class="ct-party"><div class="ct-role">${escapeHtml(contract.partyLabel)}</div><b>${contract.partyName ? fillSpan(contract.partyName) : missingSpan(party ? 'jméno a příjmení' : 'název')}</b><br>${partyIdentityLine(contract, fillSpan, missingSpan)}${!party && (contract.partyRep || contract.partyRepRole) ? `<br>zastoupená: ${contract.partyRep ? fillSpan(contract.partyRep) : missingSpan('zástupce')}${contract.partyRepRole ? `, ${fillSpan(contract.partyRepRole)}` : ''}` : ''}<br><i>(dále jen „${escapeHtml(contract.partyShort)}“)</i></div>
    </div>
    <div class="ct-body">${renderContractBody(contract.body, ctx)}</div>
    ${contractCurrentPositionHtml(contract.currentPosition)}
    ${contract.endKind && !contract.cancelledAt ? `<aside class="ct-current ct-ending"><div class="ct-role">Ukončení pracovního poměru</div><p>Pracovní poměr ${state === 'expired' ? 'skončil' : 'skončí'} <b>${escapeHtml(EMPLOYMENT_END_KINDS[contract.endKind] || '')}</b>; posledním dnem služebního poměru ${state === 'expired' ? 'byl' : 'je'} <b>${escapeHtml(czDateLong(contract.validTo))}</b>.</p>${contract.endReason ? `<p>Důvod: ${escapeHtml(contract.endReason)}</p>` : ''}<small>Zapsal/a ${escapeHtml(contract.endedByName || 'vedení SAMS')} dne ${escapeHtml(czDateLong(pragueDate(new Date(contract.endRecordedAt))))} podle článku IX smlouvy.</small></aside>` : ''}
    <div class="ct-signs">
      <div class="ct-sign"><div class="ct-place">V Los Santos dne ${escapeHtml(czDateLong(pragueDate(new Date(contract.createdAt || Date.now()))))}</div>
        <div class="ct-line"><span class="ct-sig">${escapeHtml(surname)}</span>${SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${escapeHtml(contract.issuedByName || '')}</b><span>${escapeHtml(contract.issuedByRole || '')}<br>za SAMS (${escapeHtml(contract.samsLabel.toLocaleLowerCase('cs'))})</span></div></div>
      <div class="ct-sign"><div class="ct-place">${contract.signedAt ? `V Los Santos dne ${escapeHtml(czDateLong(pragueDate(new Date(contract.signedAt))))}` : 'V Los Santos dne ____________'}</div>
        <div class="ct-line">${contract.signedAt ? `<span class="ct-sig">${escapeHtml(String(contract.signedName).trim().split(/\s+/).pop())}</span>` : '<span class="ct-unsigned">čeká na podpis</span>'}</div>
        <div class="ct-who"><b>${escapeHtml(contract.signedName || (party ? contract.partyName : contract.partyRep) || '')}</b><span>${escapeHtml(contract.signedRole || (party ? '' : contract.partyRepRole) || '')}${party ? '' : `<br>za ${escapeHtml(contract.partyName || '')}`} (${escapeHtml(contract.partyShort)})</span>${contract.signedAt ? `<small>Podepsáno elektronicky ${escapeHtml(czDateTime(contract.signedAt))}${contract.signedOnlineId ? ' · ověřeno přes online ID' : ''}</small>` : ''}</div></div>
    </div>
    <div class="ct-foot"><span>Smlouva č. ${escapeHtml(contract.number || '')}</span><span>Vedeno elektronicky v systému San Andreas Medical Services</span></div>
  </article>${(contract.payments || []).length ? `<div class="ct-receipts">${contract.payments.map((payment) => contractReceiptHtml(contract, payment)).join('')}</div>` : ''}`;
}

// Cash received under a contract — one receipt sheet per payment, under the
// contract, signed and stamped by whoever took the money for SAMS.
function contractReceiptHtml(contract, payment) {
  const surname = signatureSurname(payment.receivedByName);
  const party = contract.partyKind === 'person';
  return `<article class="ct-paper ct-receipt">
    <div class="ct-top"><div class="ct-org">SAN ANDREAS MEDICAL SERVICES<small>Pillbox Hill Medical Center · Los Santos · licence HC-96</small></div><div class="ct-num">Číslo potvrzení<b>${escapeHtml(payment.number)}</b></div></div>
    <h1 class="ct-title">Potvrzení o převzetí hotovosti</h1>
    <p class="ct-subtitle">ke smlouvě č. ${escapeHtml(contract.number)} — ${escapeHtml(contract.title)}</p>
    <div class="ct-body">
      <p>San Andreas Medical Services, se sídlem Pillbox Hill Medical Center, Los Santos, potvrzuje, že dne <b>${escapeHtml(czDateLong(payment.receivedOn))}</b> převzala v hotovosti od <b>${escapeHtml(payment.payerName)}</b>${party ? '' : ` za <b>${escapeHtml(contract.partyName)}</b>`} částku</p>
      <p class="ct-receipt-amount">${escapeHtml(formatMoney(payment.amount))}</p>
      <p>jako <b>${escapeHtml(payment.purpose)}</b> podle smlouvy č. ${escapeHtml(contract.number)}. Převzetím hotovosti je tato platba uhrazena.</p>
    </div>
    <div class="ct-signs">
      <div class="ct-sign"><div class="ct-place">V Los Santos dne ${escapeHtml(czDateLong(payment.receivedOn))}</div>
        <div class="ct-line"><span class="ct-sig">${escapeHtml(surname)}</span>${SAMS_STAMP_SVG}</div>
        <div class="ct-who"><b>${escapeHtml(payment.receivedByName)}</b><span>${escapeHtml(payment.receivedByRole || '')}<br>převzal/a za SAMS</span></div></div>
      <div class="ct-sign"><div class="ct-place">${payment.payerSignedAt ? `V Los Santos dne ${escapeHtml(czDateLong(pragueDate(new Date(payment.payerSignedAt))))}` : 'V Los Santos dne ____________'}</div>
        <div class="ct-line">${payment.payerSignedAt ? `<span class="ct-sig">${escapeHtml(String(payment.payerSignedName).trim().split(/\s+/).pop())}</span>` : '<span class="ct-unsigned">čeká na podpis</span>'}</div>
        <div class="ct-who"><b>${escapeHtml(payment.payerSignedName || payment.payerName)}</b><span>předal/a${party ? '' : ` za ${escapeHtml(contract.partyName)}`}</span>${payment.payerSignedAt ? `<small>Podepsáno elektronicky ${escapeHtml(czDateTime(payment.payerSignedAt))} · ověřeno přes online ID</small>` : ''}</div></div>
    </div>
    <div class="ct-foot"><span>Potvrzení č. ${escapeHtml(payment.number)}</span><span>Vedeno elektronicky v systému San Andreas Medical Services</span></div>
  </article>`;
}

async function attachContractPayments(env, contract) {
  const { results } = await env.DB.prepare('SELECT * FROM contract_payments WHERE contract_id = ?1 ORDER BY seq ASC').bind(contract.id).all();
  contract.payments = (results || []).map((row) => ({
    id: row.id, number: `${contract.number}/P${row.seq}`, amount: row.amount, receivedOn: row.received_on, purpose: row.purpose, payerName: row.payer_name,
    receivedByName: row.received_by_name, receivedByRole: row.received_by_role || '', createdAt: row.created_at,
    payerSignedAt: row.payer_signed_at || null, payerSignedName: row.payer_signed_name || '', payerOnlineId: row.payer_online_id || '', payerOnlineName: row.payer_online_name || '',
  }));
  return contract;
}

// Employment-style contracts (a person with a "funkce" field) keep the text
// they were signed with; promotions and transfers live in the IS. While the
// contract is in force, the sheet shows the member's current rank and
// departments from the roster underneath the text.
async function attachContractCurrentPosition(env, contract) {
  const memberId = contract.signedOnlineId || contract.signerOnlineId;
  const state = contractState(contract);
  if (contract.partyKind !== 'person' || !memberId || !['active', 'upcoming'].includes(state)) return contract;
  if (!(contract.fields || []).some((field) => field.key === 'funkce')) return contract;
  try {
    const [member, departments, promotion, positions] = await Promise.all([
      env.DB.prepare('SELECT tag, active FROM roster_members WHERE discord_id = ?1').bind(memberId).first(),
      env.DB.prepare('SELECT d.name FROM roster_member_departments md JOIN roster_departments d ON d.id = md.department_id WHERE md.discord_id = ?1 ORDER BY md.is_chief DESC, d.name ASC').bind(memberId).all(),
      env.DB.prepare("SELECT decided_at FROM promotion_requests WHERE discord_id = ?1 AND status = 'approved' AND decided_at IS NOT NULL ORDER BY decided_at DESC LIMIT 1").bind(memberId).first(),
      loadRosterPositions(env),
    ]);
    // new hires sign before they get web access, so "not in the roster yet" is normal
    if (!member || !member.active) {
      contract.currentPosition = { missing: member ? 'left' : 'pending', asOf: pragueDate() };
      return contract;
    }
    const rank = positions.find((position) => position.tag === member.tag)?.name || member.tag || '';
    const promotedOn = promotion?.decided_at ? pragueDate(new Date(promotion.decided_at)) : '';
    contract.currentPosition = {
      rank, departments: (departments.results || []).map((row) => row.name), asOf: pragueDate(),
      promotedOn: promotedOn && contract.signedAt && promotedOn >= pragueDate(new Date(contract.signedAt)) ? promotedOn : '',
    };
  } catch (error) {
    console.error('contract current position failed:', error?.message || error);
  }
  return contract;
}

function contractCurrentPositionHtml(current) {
  if (!current) return '';
  const body = current.missing === 'pending' ? 'Zaměstnanec zatím nebyl zařazen do seznamu zaměstnanců SAMS. Funkce a pracovní zařazení se zde ukážou po jeho zařazení.'
    : current.missing ? 'Zaměstnanec už není veden v seznamu zaměstnanců SAMS.'
    : `Funkce: <b>${escapeHtml(current.rank || '—')}</b>${current.promotedOn ? ` (od ${escapeHtml(czDateLong(current.promotedOn))})` : ''} · pracovní zařazení: <b>${escapeHtml(current.departments.length ? current.departments.join(', ') : 'bez zařazení do oddělení')}</b>`;
  return `<aside class="ct-current"><div class="ct-role">Aktuální stav podle IS SAMS ke dni ${escapeHtml(czDateLong(current.asOf))}</div><p>${body}</p><small>Změny funkce a zařazení provádí vedení v informačním systému SAMS podle článku I smlouvy; text smlouvy se jimi nemění.</small></aside>`;
}

function contractFromRow(row) {
  let values = {};
  let fields = [];
  try { values = JSON.parse(row.values_json || '{}'); } catch { values = {}; }
  try { fields = JSON.parse(row.fields_json || '[]'); } catch { fields = []; }
  return {
    id: row.id, number: row.number, templateId: row.template_id, title: row.title, subtitle: row.subtitle || '',
    samsLabel: row.sams_label, partyLabel: row.party_label, partyShort: row.party_short, body: row.body, values, fields,
    partyKind: row.party_kind, partyName: row.party_name, partyAddress: row.party_address || '', partyRep: row.party_rep || '', partyRepRole: row.party_rep_role || '',
    validFrom: row.valid_from, validTo: row.valid_to || null, issuedByName: row.issued_by_name, issuedByRole: row.issued_by_role || '',
    createdAt: row.created_at, signedAt: row.signed_at || null, signedName: row.signed_name || '', signedRole: row.signed_role || '',
    cancelledAt: row.cancelled_at || null, cancelledBy: row.cancelled_by_name || '', cancelReason: row.cancel_reason || '', publicToken: row.public_token,
    signerOnlineId: row.signer_online_id || '', signedOnlineId: row.signed_online_id || '', signedOnlineName: row.signed_online_name || '',
    endKind: row.end_kind || '', signedTermTo: row.end_prev_valid_to || null, endReason: row.end_reason || '', endedByName: row.ended_by_name || '', endRecordedAt: row.end_recorded_at || null,
    isEmployment: isEmploymentContract(row.party_kind, fields),
  };
}

function contractPublicUrl(env, token, request) {
  const base = String(env.SITE_URL || '').trim().replace(/\/+$/, '') || (request ? new URL(request.url).origin : '');
  return `${base}/smlouva/${token}`;
}

function parseTemplateFields(raw) {
  let fields = raw;
  if (typeof raw === 'string') { try { fields = JSON.parse(raw); } catch { fields = []; } }
  return (Array.isArray(fields) ? fields : []).slice(0, 30).map((field) => ({
    key: String(field?.key || '').trim(),
    label: String(field?.label || '').slice(0, 120).trim(),
    type: CONTRACT_FIELD_TYPES.has(field?.type) ? field.type : 'text',
    default: String(field?.default ?? '').slice(0, 2000),
    options: field?.type === 'select' ? (Array.isArray(field.options) ? field.options : String(field.options || '').split('\n')).map((option) => String(option).slice(0, 200).trim()).filter(Boolean).slice(0, 20) : undefined,
  })).filter((field) => CONTRACT_KEY_RE.test(field.key) && !CONTRACT_BUILTIN_KEYS.has(field.key) && field.label);
}

function templateView(row) {
  return {
    id: row.id, title: row.title, subtitle: row.subtitle || '', description: row.description || '',
    samsLabel: row.sams_label, partyLabel: row.party_label, partyShort: row.party_short, defaultMonths: row.default_months,
    fields: parseTemplateFields(row.fields), body: row.body, active: Boolean(row.active), updatedAt: row.updated_at, updatedBy: row.updated_by_name || '',
  };
}

async function issuerRole(env, session) {
  const [member, positions] = await Promise.all([
    env.DB.prepare('SELECT tag, number FROM roster_members WHERE discord_id = ?1').bind(session.sub).first(),
    loadRosterPositions(env),
  ]);
  return member ? resolveCurrentPositionName(positions, member.tag, member.number) : '';
}

// the name on documents the person issues (contracts, receipts, certificates, settlements):
// with the titles a super admin set for the public website ("Dr. Jane Doe, MD, FACEP")
async function issuerName(env, session) {
  const member = await env.DB.prepare('SELECT m.full_name, t.title_before, t.title_after FROM roster_members m LEFT JOIN person_titles t ON t.discord_id = m.discord_id WHERE m.discord_id = ?1').bind(session.sub).first();
  if (!member) return session.displayName || 'SAMS';
  return `${member.title_before ? `${member.title_before} ` : ''}${member.full_name}${member.title_after ? `, ${member.title_after}` : ''}`;
}

// the surname for the handwritten-looking signature: without titles before or after the name
function signatureSurname(name) {
  return String(name || '').split(',')[0].trim().split(/\s+/).pop() || '';
}

// Builds an (unsaved) contract from a form payload + its template.
async function contractDraft(env, session, body) {
  let template = null;
  if (body?.template && typeof body.template === 'object') {
    template = { title: String(body.template.title || 'Smlouva'), subtitle: String(body.template.subtitle || ''), sams_label: String(body.template.samsLabel || 'SAMS'),
      party_label: String(body.template.partyLabel || 'Druhá strana'), party_short: String(body.template.partyShort || 'druhá strana'), fields: body.template.fields, body: String(body.template.body || ''), id: null };
  } else {
    template = await env.DB.prepare('SELECT * FROM contract_templates WHERE id = ?1').bind(String(body?.templateId || '')).first();
  }
  if (!template) return null;
  const fields = parseTemplateFields(template.fields);
  const rawValues = body?.values && typeof body.values === 'object' ? body.values : {};
  const values = Object.fromEntries(fields.map((field) => [field.key, String(rawValues[field.key] ?? '').slice(0, 4000)]));
  const validFrom = isYmd(String(body?.validFrom || '')) ? body.validFrom : pragueDate();
  const validTo = body?.indefinite ? null : (isYmd(String(body?.validTo || '')) ? body.validTo : null);
  return {
    templateId: template.id, title: String(body?.title || template.title).slice(0, 160).trim() || template.title, subtitle: template.subtitle || '',
    samsLabel: template.sams_label, partyLabel: template.party_label, partyShort: template.party_short, body: template.body, fields, values,
    partyKind: body?.partyKind === 'person' ? 'person' : 'org', partyName: String(body?.partyName || '').slice(0, 160).trim(),
    partyAddress: String(body?.partyAddress || '').slice(0, 200).trim(), partyRep: String(body?.partyRep || '').slice(0, 120).trim(), partyRepRole: String(body?.partyRepRole || '').slice(0, 120).trim(),
    validFrom, validTo, issuedByName: await issuerName(env, session), issuedByRole: String(body?.samsRole ?? '').slice(0, 120).trim() || await issuerRole(env, session),
    createdAt: new Date().toISOString(), number: null, signedAt: null, cancelledAt: null,
  };
}

async function previewContract(request, env, session) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Smlouvy vystavuje vedení (správci).' }, 403);
  const body = await readBody(request);
  if (body?.template && !canUseAllContracts(session)) return json({ ok: false, error: 'Předlohy zatím upravuje jen super admin.' }, 403);
  const draft = await contractDraft(env, session, body);
  if (!draft || (!body?.template && !contractTemplateAllowed(session, draft.templateId))) return json({ ok: false, error: 'Předloha nenalezena.' }, 404);
  return json({ ok: true, html: renderContractSheet(draft), issuedByName: draft.issuedByName, issuedByRole: draft.issuedByRole });
}

async function issueContract(request, env, session) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Smlouvy vystavuje vedení (správci).' }, 403);
  const body = await readBody(request);
  if (body?.template) return json({ ok: false, error: 'Smlouva se vystavuje z uložené předlohy.' }, 400);
  const draft = await contractDraft(env, session, body);
  if (!draft || !contractTemplateAllowed(session, draft.templateId)) return json({ ok: false, error: 'Předloha nenalezena.' }, 404);
  if (!draft.partyName) return json({ ok: false, error: 'Vyplň druhou smluvní stranu.' }, 400);
  if (isEmploymentContract(draft.partyKind, draft.fields)) {
    if (!isYmd(draft.partyAddress) || draft.partyAddress >= pragueDate()) return json({ ok: false, error: 'Vyplň datum narození zaměstnance.' }, 400);
  } else if (!draft.partyAddress) return json({ ok: false, error: 'Vyplň sídlo / adresu druhé strany.' }, 400);
  if (!body?.indefinite && !draft.validTo) return json({ ok: false, error: 'Vyplň, do kdy smlouva platí (nebo zaškrtni „na dobu neurčitou“).' }, 400);
  if (draft.validTo && draft.validTo < draft.validFrom) return json({ ok: false, error: 'Konec platnosti musí být po jejím začátku.' }, 400);
  const missing = draft.fields.filter((field) => !String(draft.values[field.key] || '').trim()).map((field) => field.label);
  if (missing.length) return json({ ok: false, error: `Vyplň: ${missing.join(', ')}.` }, 400);
  const signerId = String(body?.signerOnlineId || '').trim();
  if (signerId && !/^\d{15,22}$/.test(signerId)) return json({ ok: false, error: 'Online ID podepisujícího je číslo (Discord ID, 17–19 číslic).' }, 400);
  const prefix = `SAMS-SM-${pragueDate().slice(0, 4)}-`;
  const id = crypto.randomUUID();
  const token = Array.from(crypto.getRandomValues(new Uint8Array(18)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  let number = null;
  for (let attempt = 0; attempt < 4 && !number; attempt += 1) {
    const candidate = await nextDocNumber(env, 'contracts', prefix);
    try {
      await env.DB.prepare(
        `INSERT INTO contracts (id, number, template_id, title, subtitle, sams_label, party_label, party_short, body, values_json, party_kind, party_name, party_address, party_rep, party_rep_role,
           valid_from, valid_to, issued_by_id, issued_by_name, issued_by_role, created_at, public_token, fields_json, signer_online_id)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24)`
      ).bind(id, candidate, draft.templateId, draft.title, draft.subtitle, draft.samsLabel, draft.partyLabel, draft.partyShort, draft.body, JSON.stringify(draft.values), draft.partyKind, draft.partyName,
        draft.partyAddress || null, draft.partyRep || null, draft.partyRepRole || null, draft.validFrom, draft.validTo, session.sub, draft.issuedByName, draft.issuedByRole || null, draft.createdAt, token, JSON.stringify(draft.fields), signerId || null).run();
      number = candidate;
    } catch (error) {
      if (!/UNIQUE/i.test(String(error?.message || error))) throw error; // the number was just taken; try again
    }
  }
  if (!number) return json({ ok: false, error: 'Číslo smlouvy se nepodařilo přidělit. Zkus to prosím znovu.' }, 503);
  await logActivity(env, session, 'contract.issue', `${number} — ${draft.title} (${draft.partyName})`, { id });
  return json({ ok: true, id, number, publicUrl: contractPublicUrl(env, token, request) });
}

async function listContracts(request, env, session) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Jen pro vedení (správce).' }, 403);
  const [{ results }, { results: templates }] = await Promise.all([
    env.DB.prepare('SELECT * FROM contracts ORDER BY created_at DESC LIMIT 300').all(),
    env.DB.prepare('SELECT * FROM contract_templates WHERE active = 1 ORDER BY sort_order ASC, title ASC').all(),
  ]);
  const today = pragueDate();
  return json({
    ok: true,
    canManageTemplates: canUseAllContracts(session),
    contracts: (results || []).filter((row) => contractTemplateAllowed(session, row.template_id)).map((row) => ({
      id: row.id, number: row.number, title: row.title, partyName: row.party_name, validFrom: row.valid_from, validTo: row.valid_to || null,
      state: contractState(row, today), ended: Boolean(row.end_kind), signedName: row.signed_name || '', signedAt: row.signed_at || null, issuedBy: row.issued_by_name, createdAt: row.created_at,
      daysLeft: row.valid_to ? Math.round((new Date(`${row.valid_to}T12:00:00Z`) - new Date(`${today}T12:00:00Z`)) / 86400e3) : null,
      publicUrl: contractPublicUrl(env, row.public_token, request),
    })),
    templates: (templates || []).filter((row) => contractTemplateAllowed(session, row.id)).map(templateView),
    me: { name: await issuerName(env, session), role: await issuerRole(env, session) },
  });
}

async function getContractDetail(url, env, session, request) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Jen pro vedení (správce).' }, 403);
  const row = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?1').bind(String(url.searchParams.get('id') || '')).first();
  if (!row || !contractTemplateAllowed(session, row.template_id)) return json({ ok: false, error: 'Smlouva nenalezena.' }, 404);
  const contract = await attachContractPayments(env, await attachContractCurrentPosition(env, contractFromRow(row)));
  const { body, publicToken, currentPosition, ...rest } = contract;
  return json({ ok: true, contract: { ...rest, state: contractState(row) }, html: renderContractSheet(contract), publicUrl: contractPublicUrl(env, row.public_token, request) });
}

async function cancelContract(request, env, session) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Jen pro vedení (správce).' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row || !contractTemplateAllowed(session, row.template_id)) return json({ ok: false, error: 'Smlouva nenalezena.' }, 404);
  if (row.cancelled_at) return json({ ok: false, error: 'Smlouva už je zrušená.' }, 400);
  await env.DB.prepare('UPDATE contracts SET cancelled_at = ?2, cancelled_by_name = ?3, cancel_reason = ?4 WHERE id = ?1')
    .bind(row.id, new Date().toISOString(), session.displayName || null, String(body?.reason || '').slice(0, 300).trim() || null).run();
  await logActivity(env, session, 'contract.cancel', `${row.number} — ${row.title}`, { id: row.id });
  return json({ ok: true });
}

// Ways an employment relationship ends — article IX of the employment contract.
const EMPLOYMENT_END_KINDS = {
  vypoved: 'výpovědí zaměstnance',
  dohoda: 'dohodou stran',
  zkusebni: 've zkušební době',
  propusteni: 'propuštěním',
  rejstrik: 'pro ztrátu čistého trestního rejstříku',
};

function isEmploymentContract(partyKind, fields) {
  return partyKind === 'person' && (fields || []).some((field) => field.key === 'funkce');
}

async function endEmployment(request, env, session) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Jen pro vedení (správce).' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row || !contractTemplateAllowed(session, row.template_id)) return json({ ok: false, error: 'Smlouva nenalezena.' }, 404);
  let fields = [];
  try { fields = JSON.parse(row.fields_json || '[]'); } catch { fields = []; }
  if (!isEmploymentContract(row.party_kind, fields)) return json({ ok: false, error: 'Ukončit pracovní poměr jde jen u pracovní smlouvy.' }, 400);
  if (row.cancelled_at) return json({ ok: false, error: 'Smlouva je zrušená.' }, 400);
  if (!row.signed_at) return json({ ok: false, error: 'Smlouva ještě není podepsaná — místo ukončení ji zruš.' }, 400);
  if (row.end_kind) return json({ ok: false, error: 'Ukončení pracovního poměru už je zapsané.' }, 400);
  const kind = String(body?.kind || '');
  if (!EMPLOYMENT_END_KINDS[kind]) return json({ ok: false, error: 'Vyber způsob ukončení.' }, 400);
  const lastDay = String(body?.date || '');
  if (!isYmd(lastDay)) return json({ ok: false, error: 'Zadej poslední den služebního poměru.' }, 400);
  if (lastDay < row.valid_from) return json({ ok: false, error: 'Poslední den nemůže být před začátkem smlouvy.' }, 400);
  if (row.valid_to && lastDay > row.valid_to) return json({ ok: false, error: `Smlouva platí jen do ${czDateLong(row.valid_to)}.` }, 400);
  const reason = String(body?.reason || '').slice(0, 500).trim();
  if (kind === 'propusteni' && reason.length < 5) return json({ ok: false, error: 'U propuštění napiš důvod — zaměstnanec ho uvidí.' }, 400);
  const nowIso = new Date().toISOString();
  await env.DB.prepare(`UPDATE contracts SET end_kind = ?2, end_reason = ?3, ended_by_name = ?4, end_recorded_at = ?5, end_prev_valid_to = valid_to,
      valid_to = ?6, reminded_at = COALESCE(reminded_at, ?5) WHERE id = ?1 AND end_kind IS NULL`)
    .bind(row.id, kind, reason || null, await issuerName(env, session), nowIso, lastDay).run();
  await logActivity(env, session, 'contract.employment_end', `${row.number} — ${row.party_name}`, { id: row.id, kind, lastDay });
  return json({ ok: true });
}

async function undoEmploymentEnd(request, env, session) {
  if (!canUseContracts(session) || !isSuperAdmin(session)) return json({ ok: false, error: 'Zapsané ukončení může vzít zpět jen super admin.' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row?.end_kind || !contractTemplateAllowed(session, row.template_id)) return json({ ok: false, error: 'U smlouvy není zapsané ukončení.' }, 404);
  await env.DB.prepare('UPDATE contracts SET valid_to = end_prev_valid_to, end_kind = NULL, end_reason = NULL, ended_by_name = NULL, end_recorded_at = NULL, end_prev_valid_to = NULL, reminded_at = NULL WHERE id = ?1')
    .bind(row.id).run();
  await logActivity(env, session, 'contract.employment_end_undo', `${row.number} — ${row.party_name}`, { id: row.id });
  return json({ ok: true });
}

async function deleteContract(request, env, session) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Jen pro vedení (správce).' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row || !contractTemplateAllowed(session, row.template_id)) return json({ ok: false, error: 'Smlouva nenalezena.' }, 404);
  // a signed contract is a record — it can be cancelled, deleted only by a super admin
  if (row.signed_at && !isSuperAdmin(session)) return json({ ok: false, error: 'Podepsanou smlouvu může smazat jen super admin. Můžeš ji zrušit.' }, 403);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM contract_payments WHERE contract_id = ?1').bind(row.id),
    env.DB.prepare('DELETE FROM contracts WHERE id = ?1').bind(row.id),
  ]);
  await logActivity(env, session, 'contract.delete', `${row.number} — ${row.title}`, { id: row.id });
  return json({ ok: true });
}

async function addContractPayment(request, env, session) {
  if (!canUseContracts(session)) return json({ ok: false, error: 'Jen pro vedení (správce).' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row || !contractTemplateAllowed(session, row.template_id)) return json({ ok: false, error: 'Smlouva nenalezena.' }, 404);
  if (row.cancelled_at) return json({ ok: false, error: 'Smlouva je zrušená.' }, 400);
  const amount = Number(body?.amount);
  if (!Number.isInteger(amount) || amount < 1 || amount > 100000000) return json({ ok: false, error: 'Zadej převzatou částku v celých dolarech.' }, 400);
  const date = String(body?.date || '');
  if (!isYmd(date) || date > pragueDate()) return json({ ok: false, error: 'Zadej den převzetí (ne v budoucnu).' }, 400);
  const purpose = String(body?.purpose || '').replace(/\s+/g, ' ').slice(0, 200).trim();
  if (purpose.length < 3) return json({ ok: false, error: 'Napiš, za co platba je (např. „pojistné za listopad 2026“).' }, 400);
  const payer = String(body?.payer || '').replace(/\s+/g, ' ').slice(0, 80).trim();
  if (payer.length < 2) return json({ ok: false, error: 'Napiš, kdo hotovost předal.' }, 400);
  const last = await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) AS n FROM contract_payments WHERE contract_id = ?1').bind(row.id).first();
  const seq = (last?.n || 0) + 1;
  const id = crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO contract_payments (id, contract_id, seq, amount, received_on, purpose, payer_name, received_by_id, received_by_name, received_by_role, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`)
    .bind(id, row.id, seq, amount, date, purpose, payer, session.sub, await issuerName(env, session), (await issuerRole(env, session)) || null, new Date().toISOString()).run();
  await logActivity(env, session, 'contract.payment', `${row.number}/P${seq} — ${formatMoney(amount)} od ${payer}`, { id: row.id, paymentId: id });
  return json({ ok: true, id, number: `${row.number}/P${seq}` });
}

async function deleteContractPayment(request, env, session) {
  if (!canUseContracts(session) || !isSuperAdmin(session)) return json({ ok: false, error: 'Potvrzení o platbě může smazat jen super admin.' }, 403);
  const body = await readBody(request);
  const payment = await env.DB.prepare('SELECT p.*, c.number, c.template_id FROM contract_payments p JOIN contracts c ON c.id = p.contract_id WHERE p.id = ?1').bind(String(body?.id || '')).first();
  if (!payment || !contractTemplateAllowed(session, payment.template_id)) return json({ ok: false, error: 'Potvrzení nenalezeno.' }, 404);
  await env.DB.prepare('DELETE FROM contract_payments WHERE id = ?1').bind(payment.id).run();
  await logActivity(env, session, 'contract.payment_delete', `${payment.number}/P${payment.seq} — ${formatMoney(payment.amount)}`, { id: payment.contract_id, paymentId: payment.id });
  return json({ ok: true });
}

async function listContractTemplates(env, session) {
  if (!canUseAllContracts(session)) return json({ ok: false, error: 'Předlohy zatím upravuje jen super admin.' }, 403);
  const { results } = await env.DB.prepare('SELECT * FROM contract_templates ORDER BY active DESC, sort_order ASC, title ASC').all();
  return json({ ok: true, templates: (results || []).map(templateView) });
}

async function saveContractTemplate(request, env, session) {
  if (!canUseAllContracts(session)) return json({ ok: false, error: 'Předlohy zatím upravuje jen super admin.' }, 403);
  const body = await readBody(request);
  const title = String(body?.title || '').slice(0, 160).trim();
  const text = String(body?.body || '').slice(0, 30000);
  if (!title || !text.trim()) return json({ ok: false, error: 'Předloha musí mít název a text.' }, 400);
  const fields = parseTemplateFields(body?.fields);
  const keys = fields.map((field) => field.key);
  if (new Set(keys).size !== keys.length) return json({ ok: false, error: 'Dvě pole mají stejný klíč.' }, 400);
  const months = Number(body?.defaultMonths);
  const values = [title, String(body?.subtitle || '').slice(0, 300).trim() || null, String(body?.description || '').slice(0, 300).trim() || null,
    String(body?.samsLabel || 'SAMS').slice(0, 40).trim() || 'SAMS', String(body?.partyLabel || 'Druhá strana').slice(0, 40).trim() || 'Druhá strana',
    String(body?.partyShort || 'druhá strana').slice(0, 40).trim() || 'druhá strana', Number.isInteger(months) && months >= 0 && months <= 36 ? months : 1,
    JSON.stringify(fields), text, new Date().toISOString(), session.displayName || null];
  const id = String(body?.id || '').trim();
  if (id) {
    const existing = await env.DB.prepare('SELECT id FROM contract_templates WHERE id = ?1').bind(id).first();
    if (!existing) return json({ ok: false, error: 'Předloha nenalezena.' }, 404);
    await env.DB.prepare('UPDATE contract_templates SET title = ?2, subtitle = ?3, description = ?4, sams_label = ?5, party_label = ?6, party_short = ?7, default_months = ?8, fields = ?9, body = ?10, updated_at = ?11, updated_by_name = ?12, active = 1 WHERE id = ?1')
      .bind(id, ...values).run();
    await logActivity(env, session, 'contract.template_update', title, { id });
    return json({ ok: true, id });
  }
  const last = await env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS n FROM contract_templates').first();
  const newId = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO contract_templates (id, key, title, subtitle, description, sams_label, party_label, party_short, default_months, fields, body, updated_at, updated_by_name, sort_order, active) VALUES (?1, NULL, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, 1)')
    .bind(newId, ...values, (last?.n || 0) + 10).run();
  await logActivity(env, session, 'contract.template_create', title, { id: newId });
  return json({ ok: true, id: newId });
}

async function archiveContractTemplate(request, env, session) {
  if (!canUseAllContracts(session)) return json({ ok: false, error: 'Předlohy zatím upravuje jen super admin.' }, 403);
  const body = await readBody(request);
  const row = await env.DB.prepare('SELECT id, title FROM contract_templates WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Předloha nenalezena.' }, 404);
  await env.DB.prepare('UPDATE contract_templates SET active = 0 WHERE id = ?1').bind(row.id).run();
  await logActivity(env, session, 'contract.template_archive', row.title, { id: row.id });
  return json({ ok: true });
}

// "Moje smlouvy" on the public site: contracts signed with this online ID, or
// waiting for this online ID's signature — so nobody has to keep the link.
async function visitorContracts(env, onlineId) {
  if (!/^\d{5,25}$/.test(String(onlineId || ''))) return [];
  const { results } = await env.DB.prepare(
    'SELECT * FROM contracts WHERE signed_online_id = ?1 OR (signed_at IS NULL AND cancelled_at IS NULL AND signer_online_id = ?1) ORDER BY created_at DESC LIMIT 100'
  ).bind(String(onlineId)).all();
  const today = pragueDate();
  return (results || []).map((row) => ({
    number: row.number, title: row.title, partyName: row.party_name, validFrom: row.valid_from, validTo: row.valid_to || null,
    state: contractState(row, today), ended: Boolean(row.end_kind), signedAt: row.signed_at || null, path: `/smlouva/${row.public_token}`,
  }));
}

// --- public page (no login) ---
const CONTRACT_TOKEN_RE = /^[a-f0-9]{36}$/;

// The other party's page — in the look of the public website (header, menu,
// footer); the contract itself stays an A4 sheet.
async function contractPublicPage(env, contract, { message = '', error = '', signer = null, receiptError = '' } = {}, status = 200) {
  const state = contractState(contract);
  const banner = {
    awaiting: ['interview', 'Čeká na podpis', 'Přečtěte si smlouvu a pokud souhlasíte, podepište ji dole pod smlouvou.'],
    upcoming: ['accepted', 'Podepsaná', `Platí od ${czDateLong(contract.validFrom)}.`],
    active: contract.endKind ? ['interview', 'Pracovní poměr končí', `Posledním dnem je ${czDateLong(contract.validTo)} (${EMPLOYMENT_END_KINDS[contract.endKind] || ''}).`]
      : ['accepted', 'Platná', contract.validTo ? `Platí do ${czDateLong(contract.validTo)}.` : 'Platí na dobu neurčitou.'],
    expired: contract.endKind ? ['rejected', 'Pracovní poměr skončil', `Posledním dnem byl ${czDateLong(contract.validTo)} (${EMPLOYMENT_END_KINDS[contract.endKind] || ''}).`]
      : ['rejected', 'Pozbyla platnosti', `Platnost skončila ${czDateLong(contract.validTo)}.`],
    cancelled: ['rejected', 'Zrušena', `Zrušena ${czDateLong(pragueDate(new Date(contract.cancelledAt)))}${contract.cancelReason ? ` — ${contract.cancelReason}` : ''}.`],
  }[state];
  const party = contract.partyKind === 'person';
  const site = publicSite();
  const field = (label, control) => `<label class="ph-field"><span>${label}</span>${control}</label>`;
  const canSign = signer && (!contract.signerOnlineId || signer.id === contract.signerOnlineId);
  const signBox = state !== 'awaiting' ? '' : canSign ? `<form class="ph-card ph-form ph-contract-sign" id="podpis" method="post">
    <h2>Podpis druhé smluvní strany (${escapeHtml(contract.partyShort)})</h2>
    <p class="ph-visitor"><span class="ph-visitor-dot" aria-hidden="true"></span>Ověřeno přes online ID</p>
    <p class="ph-muted">Napište své jméno a příjmení — tak bude uvedeno ve smlouvě. Podpisem potvrzujete, že ${party ? 'souhlasíte' : `jste oprávněni jednat za ${escapeHtml(contract.partyName)} a souhlasíte`} se zněním smlouvy výše.</p>
    ${error ? `<div class="ph-error" role="alert">${escapeHtml(error)}</div>` : ''}
    ${field('Jméno a příjmení', `<input name="name" required maxlength="80" value="${escapeHtml(party ? contract.partyName : contract.partyRep)}" autocomplete="off">`)}
    ${party ? '' : field('Funkce', `<input name="role" maxlength="80" value="${escapeHtml(contract.partyRepRole)}" autocomplete="off">`)}
    <label class="ph-contract-agree"><input type="checkbox" name="agree" value="1" required><span>Přečetl/a jsem smlouvu, souhlasím s ní a potvrzuji, že jsem uvedl/a své správné jméno.</span></label>
    <p class="ph-small ph-muted">Za správnost uvedeného jména odpovídá podepisující. Totožnost podepisujícího je ověřena přes online ID, a proto SAMS nenese odpovědnost za nesprávně nebo neúplně uvedené jméno. Smlouva je platná i v případě chybně uvedeného jména a zavazuje osobu, jejíž online ID bylo při podpisu ověřeno.</p>
    <button class="ph-btn" type="submit">Podepsat smlouvu</button>
  </form>` : `<div class="ph-card ph-contract-sign" id="podpis">
    <h2>Podpis druhé smluvní strany (${escapeHtml(contract.partyShort)})</h2>
    ${signer ? '<div class="ph-error" role="alert">Tuto smlouvu může podepsat jen určená osoba. Ověřili jste se jiným online ID — přihlaste se účtem, kterému byla smlouva určena.</div>' : `<p class="ph-muted">${contract.signerOnlineId ? 'Smlouvu podepisuje určená osoba.' : 'Smlouvu podepisuje zástupce druhé strany.'} Před podpisem je potřeba ověřit online ID. Ověření slouží jen k potvrzení totožnosti a nedává přístup do systému SAMS.${(contract.payments || []).some((payment) => !payment.payerSignedAt) ? ' Po ověření půjde podepsat i potvrzení o převzetí hotovosti.' : ''}</p>`}
    ${error ? `<div class="ph-error" role="alert">${escapeHtml(error)}</div>` : ''}
    <a class="ph-btn id" href="/smlouva/${escapeHtml(contract.publicToken)}/overit">${site.idIcon}${signer ? 'Ověřit jiným online ID' : 'Ověřit online ID a podepsat'}</a>
  </div>`;
  // cash receipts the person who handed over the money hasn't signed yet
  const unsignedReceipts = (contract.payments || []).filter((payment) => !payment.payerSignedAt);
  const receiptBox = !unsignedReceipts.length ? '' : `<div class="ph-card ph-contract-sign" id="${state === 'awaiting' ? 'potvrzeni' : 'podpis'}">
    <h2>Podpis potvrzení o převzetí hotovosti</h2>
    <p class="ph-muted">SAMS potvrdila převzetí hotovosti. Kdo hotovost předal, potvrdí předání svým podpisem${unsignedReceipts.length > 1 ? ' — u každého potvrzení zvlášť' : ''}.</p>
    ${receiptError ? `<div class="ph-error" role="alert">${escapeHtml(receiptError)}</div>` : ''}
    ${signer ? `<p class="ph-visitor"><span class="ph-visitor-dot" aria-hidden="true"></span>Ověřeno přes online ID</p>
    ${unsignedReceipts.map((payment) => `<form class="ph-form ph-receipt-sign" method="post">
      <input type="hidden" name="receipt" value="${escapeHtml(payment.id)}">
      <p class="ph-receipt-what"><b>${escapeHtml(formatMoney(payment.amount))}</b> · ${escapeHtml(payment.purpose)} <span class="ph-muted">(potvrzení č. ${escapeHtml(payment.number)}, ${escapeHtml(czDateLong(payment.receivedOn))})</span></p>
      ${field('Jméno a příjmení toho, kdo hotovost předal', `<input name="name" required maxlength="80" value="${escapeHtml(payment.payerName)}" autocomplete="off">`)}
      <label class="ph-contract-agree"><input type="checkbox" name="agree" value="1" required><span>Potvrzuji, že jsem SAMS předal/a v hotovosti uvedenou částku, a že jsem uvedl/a své správné jméno.</span></label>
      <button class="ph-btn" type="submit">Podepsat potvrzení</button>
    </form>`).join('')}
    <p class="ph-small ph-muted">Za správnost uvedeného jména odpovídá podepisující. Totožnost podepisujícího je ověřena přes online ID, a proto SAMS nenese odpovědnost za nesprávně nebo neúplně uvedené jméno.</p>`
    : `<p class="ph-muted">Před podpisem je potřeba ověřit online ID. Ověření slouží jen k potvrzení totožnosti a nedává přístup do systému SAMS.</p>
    <a class="ph-btn id" href="/smlouva/${escapeHtml(contract.publicToken)}/overit">${site.idIcon}Ověřit online ID a podepsat</a>`}
  </div>`;
  const body = `<section class="ph-pagehead"><div class="ph-wrap"><p class="ph-eyebrow">Smlouva č. ${escapeHtml(contract.number)}</p><h1>${escapeHtml(contract.title)}</h1><p class="ph-lead">${escapeHtml(contract.samsLabel)}: San Andreas Medical Services · ${escapeHtml(contract.partyLabel.toLocaleLowerCase('cs'))}: ${escapeHtml(contract.partyName)}</p></div></section>
<section class="ph-section ph-contract-doc"><div class="ph-wrap">
  <div class="ph-card ph-contract-state"><span class="ph-pill s-${banner[0]}">${escapeHtml(banner[1])}</span><span>${escapeHtml(banner[2])}</span></div>
  ${message ? `<div class="ph-card ph-contract-state ph-contract-done"><span class="ph-pill s-accepted">Hotovo</span><span>${escapeHtml(message)}</span></div>` : ''}
  ${!signBox && error ? `<div class="ph-error" role="alert">${escapeHtml(error)}</div>` : ''}
  <div class="ct-sheet-wrap">${renderContractSheet(contract)}</div>
  ${signBox}
  ${state === 'awaiting' && !signer ? '' : receiptBox}
  <p class="ph-small ph-contract-note">Smlouva je vedena pouze elektronicky v systému SAMS a je dostupná jen online. Smlouvy podepsané vaším online ID najdete také na stránce <a href="/ucet">Můj účet</a>.</p>
</div></section>`;
  return site.shell(env, { title: `Smlouva ${contract.number}`, body, status, head: `<link rel="stylesheet" href="/contract.css?v=${site.assetVersion()}"><script src="/contract.js?v=${site.assetVersion()}" defer></script>` });
}

async function contractNotFound(env) {
  return publicSite().shell(env, { title: 'Smlouva nenalezena', status: 404, body: '<section class="ph-section ph-wrap ph-narrow"><h1>Smlouva nenalezena</h1><p>Odkaz je neplatný nebo smlouva už neexistuje. Smlouvy podepsané vaším online ID najdete na stránce <a href="/ucet">Můj účet</a>.</p><p><a class="ph-btn" href="/ucet">Můj účet</a></p></section>' });
}

function htmlPage(html, status = 200) {
  return new Response(html, { status, headers: securityHeaders('text/html; charset=utf-8') });
}

async function publicContract(request, env, token) {
  if (!env.DB) return htmlPage(messagePageHtml('Smlouva nenalezena', 'Odkaz je neplatný nebo smlouva už neexistuje.'), 404);
  if (!CONTRACT_TOKEN_RE.test(token)) return contractNotFound(env);
  const row = await env.DB.prepare('SELECT * FROM contracts WHERE public_token = ?1').bind(token).first();
  if (!row) return contractNotFound(env);
  const contract = await attachContractPayments(env, contractFromRow(row));
  const signerRaw = cookies(request)[SIGNER_COOKIE];
  const verifiedSigner = signerRaw ? await verify(signerRaw, env.SESSION_SECRET, 'signer') : null;
  const signer = verifiedSigner && verifiedSigner.contract === token ? verifiedSigner : null;
  if (request.method !== 'POST') {
    const url = new URL(request.url);
    return contractPublicPage(env, await attachContractCurrentPosition(env, contract), { signer, message: url.searchParams.get('podepsano') === '1' && row.signed_at ? 'Smlouva je podepsaná. Děkujeme.' : url.searchParams.get('potvrzeno') === '1' ? 'Potvrzení o převzetí hotovosti je podepsané. Děkujeme.' : '' });
  }
  // signing
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) return htmlPage(messagePageHtml('Nepovolený požadavek', 'Smlouvu podepiš přímo na její stránce.'), 403);
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (await rateLimited(env, 'LOGIN_LIMITER', ip)) return contractPublicPage(env, contract, { error: 'Příliš mnoho pokusů, zkuste to za chvíli.' }, 429);
  const form = await request.formData().catch(() => null);
  if (form?.get('receipt')) return signContractReceipt(request, env, row, contract, signer, form);
  if (contractState(row) !== 'awaiting') return contractPublicPage(env, contract, { error: 'Tuhle smlouvu už podepsat nejde.' }, 400);
  if (!signer) return contractPublicPage(env, contract, { error: 'Ověření online ID vypršelo nebo chybí. Ověřte se prosím znovu.' }, 403);
  if (row.signer_online_id && signer.id !== row.signer_online_id) return contractPublicPage(env, contract, { signer }, 403);
  const name = String(form?.get('name') || '').replace(/\s+/g, ' ').slice(0, 80).trim();
  const role = String(form?.get('role') || '').replace(/\s+/g, ' ').slice(0, 80).trim();
  if (form?.get('agree') !== '1') return contractPublicPage(env, contract, { signer, error: 'Pro podpis je potřeba zaškrtnout souhlas se smlouvou.' }, 400);
  if (name.length < 3) return contractPublicPage(env, contract, { signer, error: 'Napište své jméno a příjmení.' }, 400);
  const nowIso = new Date().toISOString();
  const updated = await env.DB.prepare('UPDATE contracts SET signed_at = ?2, signed_name = ?3, signed_role = ?4, signed_online_id = ?5, signed_online_name = ?6 WHERE id = ?1 AND signed_at IS NULL AND cancelled_at IS NULL')
    .bind(row.id, nowIso, name, role || null, signer.id, signer.username || null).run();
  if (updated?.meta?.changes) {
    const text = `Smlouva ${row.number} (${row.title}) byla podepsána za ${row.party_name}: ${name}${role ? `, ${role}` : ''}.`;
    if (row.issued_by_id) await notify(env, row.issued_by_id, 'contract_signed', text, 'admin/contracts');
    await botNotify(env, 'contract_signed', [], `✍️ ${text}`);
  }
  // keep the verification while cash receipts still wait for a signature
  const receiptsLeft = (contract.payments || []).some((payment) => !payment.payerSignedAt);
  const done = new Headers({ Location: `/smlouva/${token}?podepsano=1${receiptsLeft ? '#potvrzeni' : ''}`, 'Cache-Control': 'no-store' });
  if (!receiptsLeft) done.append('Set-Cookie', cookie(SIGNER_COOKIE, '', 0, request));
  return new Response(null, { status: 303, headers: done });
}

// The person who handed over the cash signs the receipt (online ID verified).
async function signContractReceipt(request, env, row, contract, signer, form) {
  const payment = (contract.payments || []).find((item) => item.id === String(form.get('receipt')));
  if (!payment) return contractPublicPage(env, contract, { signer, receiptError: 'Potvrzení nenalezeno.' }, 404);
  if (payment.payerSignedAt) return contractPublicPage(env, contract, { signer, receiptError: 'Toto potvrzení už je podepsané.' }, 400);
  if (!signer) return contractPublicPage(env, contract, { receiptError: 'Ověření online ID vypršelo nebo chybí. Ověřte se prosím znovu.' }, 403);
  const name = String(form.get('name') || '').replace(/\s+/g, ' ').slice(0, 80).trim();
  if (form.get('agree') !== '1') return contractPublicPage(env, contract, { signer, receiptError: 'Pro podpis je potřeba zaškrtnout potvrzení o předání.' }, 400);
  if (name.length < 3) return contractPublicPage(env, contract, { signer, receiptError: 'Napište své jméno a příjmení.' }, 400);
  const updated = await env.DB.prepare('UPDATE contract_payments SET payer_signed_at = ?2, payer_signed_name = ?3, payer_online_id = ?4, payer_online_name = ?5 WHERE id = ?1 AND payer_signed_at IS NULL')
    .bind(payment.id, new Date().toISOString(), name, signer.id, signer.username || null).run();
  if (updated?.meta?.changes) {
    const recorded = await env.DB.prepare('SELECT received_by_id FROM contract_payments WHERE id = ?1').bind(payment.id).first();
    if (recorded?.received_by_id) await notify(env, recorded.received_by_id, 'contract_signed', `Potvrzení ${payment.number} (${formatMoney(payment.amount)}) podepsal/a předávající: ${name}.`, 'admin/contracts');
  }
  const receiptsLeft = contract.payments.some((item) => item.id !== payment.id && !item.payerSignedAt);
  const done = new Headers({ Location: `/smlouva/${contract.publicToken}?potvrzeno=1${receiptsLeft ? '#podpis' : ''}`, 'Cache-Control': 'no-store' });
  if (!receiptsLeft && contractState(row) !== 'awaiting') done.append('Set-Cookie', cookie(SIGNER_COOKIE, '', 0, request));
  return new Response(null, { status: 303, headers: done });
}

function messagePageHtml(title, text) {
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title><link rel="stylesheet" href="/contract.css"></head>
<body class="ct-public"><main class="ct-shell"><div class="ct-banner bad"><span aria-hidden="true">❓</span><div><b>${escapeHtml(title)}</b><p>${escapeHtml(text)}</p></div></div></main></body></html>`;
}

// 9:00 Prague: Discord heads-up a week before a contract ends
async function remindExpiringContracts(env, now) {
  if (pragueHour(now) !== 9) return;
  const today = pragueDate(now);
  const { results } = await env.DB.prepare(
    'SELECT * FROM contracts WHERE cancelled_at IS NULL AND reminded_at IS NULL AND valid_to IS NOT NULL AND valid_to >= ?1 AND valid_to <= ?2'
  ).bind(today, addDaysYmd(today, 7)).all();
  for (const row of (results || [])) {
    const claimed = await env.DB.prepare('UPDATE contracts SET reminded_at = ?2 WHERE id = ?1 AND reminded_at IS NULL').bind(row.id, now.toISOString()).run();
    if (!claimed?.meta?.changes) continue;
    const days = Math.round((new Date(`${row.valid_to}T12:00:00Z`) - new Date(`${today}T12:00:00Z`)) / 86400e3);
    const text = `Smlouva ${row.number} „${row.title}“ s ${row.party_name} končí ${czDateLong(row.valid_to)}${days ? ` (za ${days} ${days === 1 ? 'den' : days < 5 ? 'dny' : 'dní'})` : ' (dnes)'}. Prodloužit?`;
    if (row.issued_by_id) await notify(env, row.issued_by_id, 'contract_expiring', text, 'admin/contracts');
    await botNotify(env, 'contract_expiring', [], `📄 ${text}\n${siteLink(env, 'admin/contracts')}`);
  }
}

// ---------- zpráva vedení ----------
// Anyone writes to leadership; only admins answer. A conversation is visible
// to its author and to admins — never to other members. Discord gets only a
// "new message" ping (author + subject + link), never the text itself.
const LEADERSHIP_MAX_OPEN = 5;
const ANON_NAME = 'Anonym';

// Anonymous threads store no author; the author recognises theirs by this key.
async function leadershipAnonKey(env, discordId) {
  return signature(`leadership-anon:${discordId}`, env.SESSION_SECRET);
}
const ownsLeadershipThread = (thread, session, key) => (thread.anonymous ? Boolean(key) && thread.author_key === key : thread.author_id === session.sub);
// A thread with department_id is a "Zpráva chiefovi": answered by that
// department's Chief (and admins, who have Chief rights everywhere).
const leadsThread = async (env, session, thread) => (thread.department_id ? canDepartment(env, session, thread.department_id, 'messages') : isAdmin(session));

function leadershipThreadView(row) {
  return {
    id: row.id, subject: row.subject, status: row.status,
    author: row.anonymous ? { id: null, name: ANON_NAME } : { id: row.author_id, name: row.author_name || 'Neznámý člen' },
    anonymous: Boolean(row.anonymous),
    departmentId: row.department_id || null,
    departmentName: row.department_name || '',
    authorUnread: Boolean(row.author_unread),
    createdAt: row.created_at, updatedAt: row.updated_at,
    lastMessage: row.last_body ? { body: String(row.last_body).slice(0, 160), fromLeadership: Boolean(row.last_from_leadership) } : null,
  };
}

const LEADERSHIP_LIST_SQL = `SELECT t.*,
  (SELECT body FROM leadership_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) AS last_body,
  (SELECT from_leadership FROM leadership_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) AS last_from_leadership,
  (SELECT name FROM roster_departments d WHERE d.id = t.department_id) AS department_name
  FROM leadership_threads t`;

async function listLeadershipThreads(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const admin = isAdmin(session);
  const key = await leadershipAnonKey(env, session.sub);
  const [{ results: mine }, all] = await Promise.all([
    env.DB.prepare(`${LEADERSHIP_LIST_SQL} WHERE (t.anonymous = 0 AND t.author_id = ?1) OR (t.anonymous = 1 AND t.author_key = ?2) ORDER BY t.updated_at DESC LIMIT 100`).bind(session.sub, key).all(),
    admin ? env.DB.prepare(`${LEADERSHIP_LIST_SQL} WHERE t.department_id IS NULL ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'answered' THEN 1 ELSE 2 END, t.updated_at DESC LIMIT 300`).all() : null,
  ]);
  return json({
    ok: true,
    isLeadership: admin,
    mine: (mine || []).map(leadershipThreadView),
    all: admin ? (all.results || []).map(leadershipThreadView) : null,
    waiting: admin ? (all.results || []).filter((row) => row.status === 'open').length : 0,
    unread: (mine || []).filter((row) => row.author_unread).length,
  });
}

async function loadLeadershipThread(env, session, id) {
  const thread = id ? await env.DB.prepare('SELECT * FROM leadership_threads WHERE id = ?1').bind(id).first() : null;
  if (!thread) return null;
  thread.own = ownsLeadershipThread(thread, session, thread.anonymous ? await leadershipAnonKey(env, session.sub) : null);
  thread.leads = await leadsThread(env, session, thread);
  // someone else's conversation looks exactly like a missing one
  if (!thread.own && !thread.leads) return null;
  if (thread.department_id) thread.department_name = (await env.DB.prepare('SELECT name FROM roster_departments WHERE id = ?1').bind(thread.department_id).first())?.name || '';
  return thread;
}

async function getLeadershipThread(url, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const thread = await loadLeadershipThread(env, session, String(url.searchParams.get('id') || '').trim());
  if (!thread) return json({ ok: false, error: 'Zpráva nenalezena.' }, 404);
  const { results } = await env.DB.prepare('SELECT * FROM leadership_messages WHERE thread_id = ?1 ORDER BY created_at ASC').bind(thread.id).all();
  const own = thread.own;
  if (own && thread.author_unread) {
    await env.DB.prepare('UPDATE leadership_threads SET author_unread = 0 WHERE id = ?1').bind(thread.id).run();
    thread.author_unread = 0;
  }
  const admin = thread.leads;
  return json({
    ok: true,
    thread: leadershipThreadView(thread),
    messages: (results || []).map((row) => ({ id: row.id, body: row.body, fromLeadership: Boolean(row.from_leadership), sender: !row.from_leadership && thread.anonymous ? ANON_NAME : row.sender_name || '', createdAt: row.created_at })),
    canReply: thread.status !== 'closed' && (admin || own),
    canClose: admin,
    isAuthor: own,
  });
}

async function createLeadershipThread(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const subject = String(body?.subject || '').replace(/\s+/g, ' ').slice(0, 120).trim();
  const text = String(body?.body || '').slice(0, 4000).trim();
  if (!subject || !text) return json({ ok: false, error: 'Vyplň předmět i zprávu.' }, 400);
  const departmentId = String(body?.departmentId || '') || null;
  let department = null;
  if (departmentId) {
    if (!(await canViewDepartment(env, session, departmentId))) return json({ ok: false, error: 'Psát můžeš jen chiefovi svého oddělení.' }, 403);
    department = await env.DB.prepare('SELECT id, name FROM roster_departments WHERE id = ?1').bind(departmentId).first();
    if (!department) return json({ ok: false, error: 'Neznámé oddělení.' }, 404);
  }
  // a message to a department's Chief is never anonymous
  const anonymous = body?.anonymous === true && !departmentId;
  const key = await leadershipAnonKey(env, session.sub);
  const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM leadership_threads WHERE ((anonymous = 0 AND author_id = ?1) OR (anonymous = 1 AND author_key = ?2)) AND status != 'closed'").bind(session.sub, key).first();
  if ((open?.n || 0) >= LEADERSHIP_MAX_OPEN) return json({ ok: false, error: `Máš otevřených už ${LEADERSHIP_MAX_OPEN} zpráv. Pokračuj v některé z nich nebo počkej, až je vedení uzavře.` }, 400);
  const member = anonymous ? null : await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  const authorName = anonymous ? ANON_NAME : member?.full_name || session.displayName || 'Neznámý člen';
  // an anonymous thread keeps nothing that points at the author
  const authorId = anonymous ? 'anonymous' : session.sub;
  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO leadership_threads (id, author_id, author_name, subject, status, author_unread, created_at, updated_at, anonymous, author_key, department_id) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, ?6, ?7, ?8, ?9)')
      .bind(id, authorId, authorName, subject, 'open', nowIso, anonymous ? 1 : 0, anonymous ? key : null, departmentId),
    env.DB.prepare('INSERT INTO leadership_messages (id, thread_id, sender_id, sender_name, from_leadership, body, created_at) VALUES (?1, ?2, ?3, ?4, 0, ?5, ?6)')
      .bind(crypto.randomUUID(), id, authorId, authorName, text, nowIso),
  ]);
  const who = anonymous ? '🕶 anonymního člena' : member ? `${authorName} (${member.tag}-${member.number})` : authorName;
  if (department) await tellDepartmentChiefs(env, session, department, id, `Nová zpráva pro chiefa ${department.name} od ${who}: „${subject}“`);
  else await tellLeadership(env, session, id, `✉️ Nová zpráva vedení od **${who}**: „${subject}“`, `Nová zpráva vedení od ${who}: „${subject}“`, anonymous);
  return json({ ok: true, id });
}

// Web bell for every admin + the "Zpráva vedení" Discord post.
async function tellLeadership(env, session, threadId, discordText, bellText, anonymous = false) {
  // an anonymous author who is an admin still gets the bell, or skipping
  // them would give them away
  const admins = (await adminDiscordIds(env)).filter((discordId) => anonymous || discordId !== session.sub);
  for (const discordId of admins) await notify(env, discordId, 'leadership_message', bellText, `inbox/${threadId}`);
  await botNotify(env, 'leadership_message', [], `${discordText}\nOdpovědět na webu: ${siteLink(env, `inbox/${threadId}`)}`);
}

// Bell + Discord DM for the department's Chiefs (not the author, if a Chief writes).
async function tellDepartmentChiefs(env, session, department, threadId, text) {
  // a department without a Chief falls back to the admins (they have Chief rights there)
  let chiefs = await departmentLeaders(env, department.id, 'messages');
  if (!chiefs.length) chiefs = await adminDiscordIds(env);
  chiefs = chiefs.filter((discordId) => discordId !== session.sub);
  const link = `department/${department.id}/messages/${threadId}`;
  for (const discordId of chiefs) await notify(env, discordId, 'leadership_message', text, link);
  await botNotify(env, 'department_message', chiefs, `✉️ ${text}\nOdpovědět na webu: ${siteLink(env, link)}`);
}

async function replyLeadershipThread(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const thread = await loadLeadershipThread(env, session, String(body?.id || '').trim());
  if (!thread) return json({ ok: false, error: 'Zpráva nenalezena.' }, 404);
  const text = String(body?.body || '').slice(0, 4000).trim();
  if (!text) return json({ ok: false, error: 'Napiš odpověď.' }, 400);
  if (thread.status === 'closed') return json({ ok: false, error: 'Tahle konverzace je uzavřená.' }, 400);
  const own = thread.own;
  // An admin writing in their own conversation is still the one asking.
  const asLeadership = !own && thread.leads;
  const hidden = own && thread.anonymous;
  const member = hidden ? null : await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  const senderName = hidden ? ANON_NAME : member?.full_name || session.displayName || (asLeadership ? 'Vedení' : 'Neznámý člen');
  const nowIso = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO leadership_messages (id, thread_id, sender_id, sender_name, from_leadership, body, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
      .bind(crypto.randomUUID(), thread.id, hidden ? 'anonymous' : session.sub, senderName, asLeadership ? 1 : 0, text, nowIso),
    env.DB.prepare('UPDATE leadership_threads SET status = ?2, author_unread = ?3, updated_at = ?4 WHERE id = ?1')
      .bind(thread.id, asLeadership ? 'answered' : 'open', asLeadership ? 1 : 0, nowIso),
  ]);
  if (asLeadership) {
    await logActivity(env, session, 'leadership.reply', thread.subject.slice(0, 80), { threadId: thread.id });
    // an anonymous author can't be reached — they see the reply on the web
    if (!thread.anonymous) {
      const message = thread.department_id ? `Chief oddělení ${thread.department_name} ti odpověděl/a na zprávu „${thread.subject}“.` : `Vedení ti odpovědělo na zprávu „${thread.subject}“.`;
      const link = thread.department_id ? `department/${thread.department_id}/messages/${thread.id}` : `inbox/${thread.id}`;
      await notify(env, thread.author_id, 'leadership_reply', message, link);
      await botNotify(env, 'leadership_reply', [thread.author_id], `✉️ ${message} Přečíst: ${siteLink(env, link)}`);
    }
  } else if (thread.department_id) {
    await tellDepartmentChiefs(env, session, { id: thread.department_id, name: thread.department_name }, thread.id, `${thread.author_name} doplnil/a zprávu „${thread.subject}“ (${thread.department_name})`);
  } else {
    const who = thread.anonymous ? '🕶 Anonymní člen' : thread.author_name;
    await tellLeadership(env, session, thread.id, `✉️ **${who}** doplnil/a zprávu vedení „${thread.subject}“`, `${who} doplnil/a zprávu vedení „${thread.subject}“`, Boolean(thread.anonymous));
  }
  return json({ ok: true });
}

async function setLeadershipThreadStatus(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const thread = await loadLeadershipThread(env, session, String(body?.id || '').trim());
  if (!thread) return json({ ok: false, error: 'Zpráva nenalezena.' }, 404);
  if (!thread.leads) return json({ ok: false, error: 'Jen pro vedení.' }, 403);
  const close = body?.close !== false;
  const lastFromLeadership = (await env.DB.prepare('SELECT from_leadership FROM leadership_messages WHERE thread_id = ?1 ORDER BY created_at DESC LIMIT 1').bind(thread.id).first())?.from_leadership;
  const status = close ? 'closed' : (lastFromLeadership ? 'answered' : 'open');
  await env.DB.prepare('UPDATE leadership_threads SET status = ?2, updated_at = ?3 WHERE id = ?1').bind(thread.id, status, new Date().toISOString()).run();
  await logActivity(env, session, close ? 'leadership.close' : 'leadership.reopen', thread.subject.slice(0, 80), { threadId: thread.id });
  return json({ ok: true, status });
}

// ---------- záznamy o úmrtí (koroneři) ----------
// An optional department section ("coroner_enabled"): the coroners write the
// forensic autopsy report there. Only members of that department and admins
// ever see a case; members edit it until a coroner closes it, admins even
// afterwards. The form itself is defined on the page (coroner.js) — here the
// fields are just a flat JSON object of short texts / lists, size-capped.
const CORONER_MAX_DATA = 60000;
const CORONER_MAX_PHOTOS = 40;
const CORONER_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const CORONER_PHOTO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const CORONER_MANNERS = new Set(['natural', 'accident', 'suicide', 'homicide', 'undetermined']);

async function coronerDepartment(env, session, departmentId) {
  if (!departmentId) return null;
  const department = await env.DB.prepare('SELECT id, name, coroner_enabled FROM roster_departments WHERE id = ?1').bind(departmentId).first();
  if (!department || !department.coroner_enabled) return null;
  return (await canViewDepartment(env, session, departmentId)) ? department : null;
}

// The case, if this person may see it at all (someone else's department
// looks exactly like a missing case).
async function coronerCase(env, session, id) {
  const row = id ? await env.DB.prepare('SELECT * FROM coroner_cases WHERE id = ?1').bind(id).first() : null;
  if (!row || !(await coronerDepartment(env, session, row.department_id))) return null;
  return row;
}

const coronerCanEdit = (session, row) => row.status !== 'closed' || isAdmin(session);

function cleanCoronerData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const data = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!/^[a-z][a-zA-Z0-9]{0,40}$/.test(key)) continue;
    if (Array.isArray(value)) data[key] = value.slice(0, 20).map((item) => String(item).slice(0, 80));
    else if (typeof value === 'boolean') data[key] = value;
    else if (value !== null && value !== undefined) data[key] = String(value).slice(0, 8000);
  }
  if (JSON.stringify(data).length > CORONER_MAX_DATA) return null;
  return data;
}

const coronerFold = (value) => String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

async function coronerMemberName(env, session) {
  const member = await env.DB.prepare('SELECT full_name FROM roster_members WHERE discord_id = ?1').bind(session.sub).first();
  return member?.full_name || session.displayName || 'Neznámý koroner';
}

async function coronerHistory(env, caseId, session, name, action, fields = null) {
  await env.DB.prepare('INSERT INTO coroner_case_history (id, case_id, actor_id, actor_name, action, fields, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(crypto.randomUUID(), caseId, session.sub, name, action, fields ? JSON.stringify(fields) : null, new Date().toISOString()).run();
}

function coronerCaseSummary(row) {
  return {
    id: row.id, caseNumber: row.case_number, status: row.status,
    deceasedName: row.deceased_name || '', manner: row.manner || '',
    createdBy: row.created_by_name || '', createdAt: row.created_at,
    updatedBy: row.updated_by_name || '', updatedAt: row.updated_at,
    closedBy: row.closed_by_name || '', closedAt: row.closed_at || null,
  };
}

async function listCoronerCases(url, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const department = await coronerDepartment(env, session, String(url.searchParams.get('departmentId') || '').trim());
  if (!department) return json({ ok: false, error: 'Záznamy o úmrtí tu nejsou dostupné.' }, 404);
  const query = coronerFold(url.searchParams.get('q')).trim();
  const status = url.searchParams.get('status');
  const where = ['department_id = ?1'];
  const binds = [department.id];
  if (status === 'open' || status === 'closed') { binds.push(status); where.push(`status = ?${binds.length}`); }
  if (query) { binds.push(`%${query}%`); where.push(`search LIKE ?${binds.length}`); }
  const { results } = await env.DB.prepare(`SELECT * FROM coroner_cases WHERE ${where.join(' AND ')} ORDER BY status = 'closed', created_at DESC LIMIT 200`).bind(...binds).all();
  return json({ ok: true, department: { id: department.id, name: department.name }, isAdmin: isAdmin(session), cases: (results || []).map(coronerCaseSummary) });
}

async function getCoronerCase(url, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const row = await coronerCase(env, session, String(url.searchParams.get('id') || '').trim());
  if (!row) return json({ ok: false, error: 'Případ nenalezen.' }, 404);
  const [{ results: photos }, { results: history }] = await Promise.all([
    env.DB.prepare('SELECT id, filename, content_type, size, caption, uploaded_by_name, uploaded_at FROM coroner_case_photos WHERE case_id = ?1 ORDER BY uploaded_at ASC').bind(row.id).all(),
    env.DB.prepare('SELECT actor_name, action, fields, created_at FROM coroner_case_history WHERE case_id = ?1 ORDER BY created_at DESC LIMIT 100').bind(row.id).all(),
  ]);
  let data = {};
  try { data = JSON.parse(row.data || '{}'); } catch { /* keep empty */ }
  return json({
    ok: true,
    case: { ...coronerCaseSummary(row), departmentId: row.department_id, data },
    photos: (photos || []).map((photo) => ({ id: photo.id, filename: photo.filename, caption: photo.caption || '', uploadedBy: photo.uploaded_by_name || '', uploadedAt: photo.uploaded_at })),
    history: (history || []).map((item) => ({ by: item.actor_name || '', action: item.action, fields: item.fields ? JSON.parse(item.fields) : [], at: item.created_at })),
    canEdit: coronerCanEdit(session, row),
    canClose: row.status !== 'closed',
    isAdmin: isAdmin(session),
  });
}

function coronerDerived(data, caseNumber, createdBy) {
  const name = String(data.name || '').trim();
  const manner = CORONER_MANNERS.has(data.manner) ? data.manner : null;
  return { name: name.slice(0, 120) || null, manner, search: coronerFold([caseNumber, name, createdBy].join(' ')) };
}

// DDMMYYYY + 3-digit number of the case that day (Prague), as on paper.
async function nextCoronerCaseNumber(env) {
  const [year, month, day] = pragueDate().split('-');
  const prefix = `${day}${month}${year}`;
  const last = await env.DB.prepare('SELECT case_number FROM coroner_cases WHERE case_number LIKE ?1 ORDER BY case_number DESC LIMIT 1').bind(`${prefix}%`).first();
  const next = last ? Number(String(last.case_number).slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(next).padStart(3, '0')}`;
}

async function createCoronerCase(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const department = await coronerDepartment(env, session, String(body?.departmentId || '').trim());
  if (!department) return json({ ok: false, error: 'Záznamy o úmrtí tu nejsou dostupné.' }, 404);
  const data = cleanCoronerData(body?.data || {});
  if (!data) return json({ ok: false, error: 'Záznam je moc dlouhý.' }, 400);
  const name = await coronerMemberName(env, session);
  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  // Two coroners opening a case in the same second would collide on the number — retry.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const caseNumber = await nextCoronerCaseNumber(env);
    data.caseNumber = caseNumber;
    const derived = coronerDerived(data, caseNumber, name);
    try {
      await env.DB.prepare(
        `INSERT INTO coroner_cases (id, department_id, case_number, status, deceased_name, manner, data, search, created_by_id, created_by_name, created_at, updated_by_name, updated_at)
         VALUES (?1, ?2, ?3, 'open', ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?9, ?10)`
      ).bind(id, department.id, caseNumber, derived.name, derived.manner, JSON.stringify(data), derived.search, session.sub, name, nowIso).run();
      await coronerHistory(env, id, session, name, 'create');
      await logActivity(env, session, 'coroner.create', caseNumber, { caseId: id, departmentId: department.id });
      return json({ ok: true, id, caseNumber });
    } catch (error) {
      if (!/UNIQUE/i.test(String(error?.message))) throw error;
    }
  }
  return json({ ok: false, error: 'Číslo případu se nepodařilo přidělit, zkus to znovu.' }, 409);
}

async function saveCoronerCase(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await coronerCase(env, session, String(body?.id || '').trim());
  if (!row) return json({ ok: false, error: 'Případ nenalezen.' }, 404);
  if (!coronerCanEdit(session, row)) return json({ ok: false, error: 'Případ je uzavřený — upravit ho může jen admin.' }, 403);
  const data = cleanCoronerData(body?.data || {});
  if (!data) return json({ ok: false, error: 'Záznam je moc dlouhý.' }, 400);
  data.caseNumber = row.case_number; // never changes
  let before = {};
  try { before = JSON.parse(row.data || '{}'); } catch { /* treat as empty */ }
  const changed = [...new Set([...Object.keys(before), ...Object.keys(data)])].filter((key) => JSON.stringify(before[key] ?? '') !== JSON.stringify(data[key] ?? ''));
  if (!changed.length) return json({ ok: true, unchanged: true });
  const name = await coronerMemberName(env, session);
  const derived = coronerDerived(data, row.case_number, row.created_by_name);
  const nowIso = new Date().toISOString();
  await env.DB.prepare('UPDATE coroner_cases SET data = ?2, deceased_name = ?3, manner = ?4, search = ?5, updated_by_name = ?6, updated_at = ?7 WHERE id = ?1')
    .bind(row.id, JSON.stringify(data), derived.name, derived.manner, derived.search, name, nowIso).run();
  await coronerHistory(env, row.id, session, name, 'update', changed.slice(0, 60));
  if (row.status === 'closed') await logActivity(env, session, 'coroner.edit_closed', row.case_number, { caseId: row.id, fields: changed.slice(0, 20) });
  return json({ ok: true, updatedAt: nowIso });
}

async function closeCoronerCase(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await coronerCase(env, session, String(body?.id || '').trim());
  if (!row) return json({ ok: false, error: 'Případ nenalezen.' }, 404);
  const reopen = body?.reopen === true;
  const name = await coronerMemberName(env, session);
  const nowIso = new Date().toISOString();
  if (reopen) {
    if (!isAdmin(session)) return json({ ok: false, error: 'Uzavřený případ může znovu otevřít jen admin.' }, 403);
    if (row.status !== 'closed') return json({ ok: false, error: 'Případ není uzavřený.' }, 400);
    await env.DB.prepare("UPDATE coroner_cases SET status = 'open', closed_by_id = NULL, closed_by_name = NULL, closed_at = NULL, updated_by_name = ?2, updated_at = ?3 WHERE id = ?1").bind(row.id, name, nowIso).run();
    await coronerHistory(env, row.id, session, name, 'reopen');
    await logActivity(env, session, 'coroner.reopen', row.case_number, { caseId: row.id });
    return json({ ok: true, status: 'open' });
  }
  if (row.status === 'closed') return json({ ok: false, error: 'Případ už je uzavřený.' }, 400);
  let data = {};
  try { data = JSON.parse(row.data || '{}'); } catch { /* checked below */ }
  const missing = [
    [!String(data.causeImmediate || '').trim(), 'bezprostřední příčina smrti'],
    [!CORONER_MANNERS.has(data.manner), 'způsob smrti'],
    [!String(data.conclusion || '').trim(), 'závěrečné stanovisko'],
  ].filter(([isMissing]) => isMissing).map(([, label]) => label);
  if (missing.length) return json({ ok: false, error: `Před uzavřením doplň: ${missing.join(', ')}.` }, 400);
  await env.DB.prepare("UPDATE coroner_cases SET status = 'closed', closed_by_id = ?2, closed_by_name = ?3, closed_at = ?4, updated_by_name = ?3, updated_at = ?4 WHERE id = ?1 AND status = 'open'")
    .bind(row.id, session.sub, name, nowIso).run();
  await coronerHistory(env, row.id, session, name, 'close');
  await logActivity(env, session, 'coroner.close', row.case_number, { caseId: row.id });
  return json({ ok: true, status: 'closed', closedBy: name, closedAt: nowIso });
}

async function deleteCoronerCase(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Smazat případ může jen admin.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await coronerCase(env, session, String(body?.id || '').trim());
  if (!row) return json({ ok: false, error: 'Případ nenalezen.' }, 404);
  const { results: photos } = await env.DB.prepare('SELECT r2_key FROM coroner_case_photos WHERE case_id = ?1').bind(row.id).all();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM coroner_case_photos WHERE case_id = ?1').bind(row.id),
    env.DB.prepare('DELETE FROM coroner_case_history WHERE case_id = ?1').bind(row.id),
    env.DB.prepare('DELETE FROM coroner_cases WHERE id = ?1').bind(row.id),
  ]);
  if (env.DEPT_FILES) for (const photo of (photos || [])) await env.DEPT_FILES.delete(photo.r2_key).catch(() => {});
  await logActivity(env, session, 'coroner.delete', `${row.case_number} ${row.deceased_name || ''}`.trim(), { caseId: row.id });
  return json({ ok: true });
}

async function uploadCoronerPhoto(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  if (!env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await coronerCase(env, session, String(form.get('caseId') || '').trim());
  const file = form.get('file');
  if (!row) return json({ ok: false, error: 'Případ nenalezen.' }, 404);
  if (!coronerCanEdit(session, row)) return json({ ok: false, error: 'Případ je uzavřený — fotky může přidat jen admin.' }, 403);
  if (!(file instanceof File)) return json({ ok: false, error: 'Chybí fotka.' }, 400);
  if (!CORONER_PHOTO_TYPES.has(file.type)) return json({ ok: false, error: 'Nahrát jde jen fotky (PNG, JPEG, WEBP).' }, 400);
  if (file.size > CORONER_PHOTO_MAX_BYTES) return json({ ok: false, error: 'Fotka je moc velká (max 5 MB).' }, 400);
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM coroner_case_photos WHERE case_id = ?1').bind(row.id).first();
  if ((count?.n || 0) >= CORONER_MAX_PHOTOS) return json({ ok: false, error: `K případu jde přiložit nejvýš ${CORONER_MAX_PHOTOS} fotek.` }, 400);
  const id = crypto.randomUUID();
  const filename = String(file.name || 'foto').slice(0, 180);
  const caption = String(form.get('caption') || '').slice(0, 200).trim();
  const r2Key = `coroner/${row.id}/${id}`;
  await env.DEPT_FILES.put(r2Key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  const name = await coronerMemberName(env, session);
  await env.DB.prepare('INSERT INTO coroner_case_photos (id, case_id, r2_key, filename, content_type, size, caption, uploaded_by_name, uploaded_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)')
    .bind(id, row.id, r2Key, filename, file.type, file.size, caption || null, name, new Date().toISOString()).run();
  await coronerHistory(env, row.id, session, name, 'photo_add', [filename]);
  return json({ ok: true, id });
}

async function getCoronerPhoto(url, env, session) {
  if (!env.DB || !env.DEPT_FILES) return json({ ok: false, error: 'Úložiště souborů zatím není na serveru nastavené.' }, 503);
  const photo = await env.DB.prepare('SELECT * FROM coroner_case_photos WHERE id = ?1').bind(String(url.searchParams.get('id') || '').trim()).first();
  if (!photo || !(await coronerCase(env, session, photo.case_id))) return json({ ok: false, error: 'Fotka nenalezena.' }, 404);
  const object = await env.DEPT_FILES.get(photo.r2_key);
  if (!object) return json({ ok: false, error: 'Soubor nenalezen v úložišti.' }, 404);
  return new Response(object.body, { headers: { ...securityHeaders(photo.content_type), 'Content-Disposition': contentDisposition(photo.filename), 'Cache-Control': 'private, max-age=86400' } });
}

async function deleteCoronerPhoto(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const photo = await env.DB.prepare('SELECT * FROM coroner_case_photos WHERE id = ?1').bind(String(body?.id || '').trim()).first();
  const row = photo ? await coronerCase(env, session, photo.case_id) : null;
  if (!row) return json({ ok: false, error: 'Fotka nenalezena.' }, 404);
  if (!coronerCanEdit(session, row)) return json({ ok: false, error: 'Případ je uzavřený — fotky může mazat jen admin.' }, 403);
  await env.DB.prepare('DELETE FROM coroner_case_photos WHERE id = ?1').bind(photo.id).run();
  if (env.DEPT_FILES) await env.DEPT_FILES.delete(photo.r2_key).catch(() => {});
  await coronerHistory(env, row.id, session, await coronerMemberName(env, session), 'photo_delete', [photo.filename]);
  return json({ ok: true });
}

// ---------- finance nemocnice (dříve výdaje) ----------
// Admin-only ledger of money in and out on top of the automatic in-game
// salary. The week starts on a day the super admin picks (bot_config
// 'finance_week_start', default Monday). Amounts are whole dollars.
const EXPENSE_CATEGORIES = { bonus: 'Prémie', license: 'Proplacení leteckého průkazu', invoice: 'Faktura', reimbursement: 'Proplacení nákladů zaměstnanci', other: 'Jiné' };
// money coming in — same ledger, direction 'in'
const INCOME_CATEGORIES = { subsidy: 'Dotace', payment: 'Platba za služby', treatment: 'Ošetření občanů', dept_record: 'Příjmy oddělení', gov_settlement: 'Proplacení vládou (vyúčtování)', sales: 'Prodej léků a bandáží', donation: 'Dar', income_other: 'Jiný příjem' };
const FINANCE_LABELS = { ...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES };
const financeDirection = (category) => (INCOME_CATEGORIES[category] ? 'in' : 'out');
const EXPENSE_MAX = 10_000_000;


async function expenseRecipients(env) {
  const [{ results: members }, { results: payees }] = await Promise.all([
    env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag ASC, number ASC').all(),
    env.DB.prepare('SELECT id, name, label, active FROM expense_payees ORDER BY active DESC, name ASC').all(),
  ]);
  return {
    members: (members || []).map((row) => ({ id: row.discord_id, name: row.full_name, callsign: `${row.tag}-${row.number}` })),
    payees: (payees || []).map((row) => ({ id: row.id, name: row.name, label: row.label || '', active: Boolean(row.active) })),
  };
}

async function listExpenses(url, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const asked = String(url.searchParams.get('week') || '');
  const startDay = await financeWeekStartDay(env);
  const start = weekStartOn(isYmd(asked) ? asked : pragueDate(), startDay);
  const end = addDaysYmd(start, 6);
  const [{ results }, recipients, previous, { results: licenses }, previousIn] = await Promise.all([
    env.DB.prepare('SELECT e.*, b.id AS bonus_id FROM expenses e LEFT JOIN bonuses b ON b.expense_id = e.id WHERE e.spent_on >= ?1 AND e.spent_on <= ?2 ORDER BY e.spent_on DESC, e.created_at DESC').bind(start, end).all(),
    expenseRecipients(env),
    env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE direction = 'out' AND spent_on >= ?1 AND spent_on <= ?2").bind(addDaysYmd(start, -7), addDaysYmd(start, -1)).first(),
    // every pilot licence ever reimbursed — the form warns before paying one twice
    env.DB.prepare("SELECT id, recipient_kind, recipient_id, spent_on, amount, created_by_name FROM expenses WHERE category = 'license' AND recipient_kind != 'none' ORDER BY spent_on DESC").all(),
    env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE direction = 'in' AND spent_on >= ?1 AND spent_on <= ?2").bind(addDaysYmd(start, -7), addDaysYmd(start, -1)).first(),
  ]);
  const all = results || [];
  const rows = all.filter((row) => row.direction !== 'in');
  const incoming = all.filter((row) => row.direction === 'in');
  const sumBy = (key) => Object.values(rows.reduce((acc, row) => {
    const id = key(row);
    acc[id.key] = acc[id.key] || { ...id, total: 0, count: 0 };
    acc[id.key].total += row.amount;
    acc[id.key].count += 1;
    return acc;
  }, {})).sort((a, b) => b.total - a.total);
  return json({
    ok: true,
    week: { start, end, current: start === weekStartOn(pragueDate(), startDay) },
    weekStartDay: startDay,
    canConfigure: isSuperAdmin(session),
    total: rows.reduce((sum, row) => sum + row.amount, 0),
    previousTotal: previous?.total || 0,
    income: incoming.reduce((sum, row) => sum + row.amount, 0),
    previousIncome: previousIn?.total || 0,
    byCategory: sumBy((row) => ({ key: row.category, label: EXPENSE_CATEGORIES[row.category] || row.category })),
    byRecipient: sumBy((row) => ({ key: `${row.recipient_kind}:${row.recipient_id || ''}`, label: row.recipient_name || 'Bez příjemce' })),
    incomeByCategory: Object.values(incoming.reduce((acc, row) => {
      acc[row.category] = acc[row.category] || { key: row.category, label: INCOME_CATEGORIES[row.category] || row.category, total: 0, count: 0 };
      acc[row.category].total += row.amount;
      acc[row.category].count += 1;
      return acc;
    }, {})).sort((x, y) => y.total - x.total),
    expenses: all.map((row) => ({
      direction: row.direction === 'in' ? 'in' : 'out',
      id: row.id, spentOn: row.spent_on, amount: row.amount, category: row.category,
      recipient: { kind: row.recipient_kind, id: row.recipient_id || '', name: row.recipient_name || '' },
      note: row.note || '', createdBy: row.created_by_name || '', createdAt: row.created_at, updatedBy: row.updated_by_name || '', updatedAt: row.updated_at,
      fromBonus: Boolean(row.bonus_id), fromRecord: Boolean(row.record_id),
    })),
    // what treatments earned in the week: citizens' prices (Finance) and, per agency, the
    // material the government reimburses (counted the day of the treatment, paid or not yet)
    treatments: {
      citizens: incoming.filter((row) => row.category === 'treatment').reduce((sum, row) => sum + row.amount, 0),
      citizensCount: incoming.filter((row) => row.category === 'treatment').length,
      agencies: ((await env.DB.prepare('SELECT agency_label AS label, COUNT(*) AS n, SUM(material) AS material, SUM(CASE WHEN status = \'reimbursed\' THEN material ELSE 0 END) AS paid FROM agency_treatments WHERE treated_on >= ?1 AND treated_on <= ?2 GROUP BY agency_key ORDER BY material DESC').bind(start, end).all()).results || [])
        .map((row) => ({ label: row.label, count: row.n, material: row.material || 0, paid: row.paid || 0 })),
    },
    categories: EXPENSE_CATEGORIES,
    incomeCategories: INCOME_CATEGORIES,
    recipients,
    licensesPaid: (licenses || []).reduce((acc, row) => {
      const key = `${row.recipient_kind}:${row.recipient_id}`;
      (acc[key] = acc[key] || []).push({ id: row.id, spentOn: row.spent_on, amount: row.amount, by: row.created_by_name || '' });
      return acc;
    }, {}),
  });
}

async function saveExpense(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const spentOn = String(body?.spentOn || '').trim();
  const amount = Number(body?.amount);
  const category = String(body?.category || '');
  const note = String(body?.note || '').slice(0, 300).trim();
  if (!isYmd(spentOn)) return json({ ok: false, error: 'Vyplň datum výdaje.' }, 400);
  if (spentOn > addDaysYmd(pragueDate(), 1)) return json({ ok: false, error: 'Výdaj nemůže být v budoucnu.' }, 400);
  if (!Number.isInteger(amount) || amount < 1 || amount > EXPENSE_MAX) return json({ ok: false, error: 'Částka musí být celé číslo v dolarech (1 až 10 000 000).' }, 400);
  if (!FINANCE_LABELS[category]) return json({ ok: false, error: 'Vyber, o jaký příjem nebo výdaj jde.' }, 400);
  if ((category === 'other' || category === 'income_other') && !note) return json({ ok: false, error: 'U „Jiné“ napiš do poznámky, o co jde.' }, 400);
  const direction = financeDirection(category);

  const kind = String(body?.recipient?.kind || 'none');
  const recipientId = String(body?.recipient?.id || '').trim();
  let recipientName = null;
  if (kind === 'member') {
    const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1').bind(recipientId).first();
    if (!member) return json({ ok: false, error: 'Tenhle člověk není v seznamu zaměstnanců.' }, 400);
    recipientName = `${member.tag}-${member.number} ${member.full_name}`;
  } else if (kind === 'payee') {
    const payee = await env.DB.prepare('SELECT name, label FROM expense_payees WHERE id = ?1').bind(recipientId).first();
    if (!payee) return json({ ok: false, error: 'Tenhle příjemce neexistuje.' }, 400);
    recipientName = payee.label ? `${payee.name} (${payee.label})` : payee.name;
  } else if (kind !== 'none') {
    return json({ ok: false, error: 'Neznámý příjemce.' }, 400);
  }

  const nowIso = new Date().toISOString();
  const id = String(body?.id || '').trim();
  const label = `${direction === 'in' ? '+' : '−'} ${FINANCE_LABELS[category]} $${amount}${recipientName ? ` — ${recipientName}` : ''}`;
  if (id) {
    const existing = await env.DB.prepare('SELECT id, record_id FROM expenses WHERE id = ?1').bind(id).first();
    if (!existing) return json({ ok: false, error: 'Položka nenalezena.' }, 404);
    if (existing.record_id) return json({ ok: false, error: 'Tenhle příjem vzniká z ceny v zápisu výjezdu / lékařské zprávě — změň cenu tam.' }, 400);
    await env.DB.prepare('UPDATE expenses SET spent_on = ?2, amount = ?3, category = ?4, recipient_kind = ?5, recipient_id = ?6, recipient_name = ?7, note = ?8, updated_by_name = ?9, updated_at = ?10, direction = ?11 WHERE id = ?1')
      .bind(id, spentOn, amount, category, kind, kind === 'none' ? null : recipientId, recipientName, note || null, session.displayName || null, nowIso, direction).run();
    await logActivity(env, session, 'expense.update', label, { id, spentOn });
    return json({ ok: true, id });
  }
  const newId = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at, direction)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?10, ?11, ?12)`
  ).bind(newId, spentOn, amount, category, kind, kind === 'none' ? null : recipientId, recipientName, note || null, session.sub, session.displayName || null, nowIso, direction).run();
  await logActivity(env, session, 'expense.create', label, { id: newId, spentOn });
  return json({ ok: true, id: newId });
}

async function deleteExpense(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await env.DB.prepare('SELECT * FROM expenses WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Výdaj nenalezen.' }, 404);
  if (row.record_id?.startsWith('sales:')) return json({ ok: false, error: 'Tenhle příjem je denní tržba z Prodejů — počítá se sám; jednotlivý prodej zruš ve Správě → Prodeje.' }, 400);
  if (row.record_id) return json({ ok: false, error: 'Tenhle příjem vzniká z ceny v zápisu výjezdu / lékařské zprávě — odeber cenu tam (nebo záznam zruš).' }, 400);
  if (!isSuperAdmin(session) && await env.DB.prepare('SELECT 1 AS x FROM bonuses WHERE expense_id = ?1').bind(row.id).first()) {
    return json({ ok: false, error: 'Tenhle výdaj je vyplacená prémie — smazat ho (a zrušit vyplacení) může jen super admin.' }, 403);
  }
  if (!isSuperAdmin(session) && await env.DB.prepare("SELECT 1 AS x FROM staff_expenses WHERE expense_id = ?1 AND status = 'paid'").bind(row.id).first()) {
    return json({ ok: false, error: 'Tenhle výdaj je výplata nákladů zaměstnanci — smazat ho (a vrátit náklady mezi nevyplacené) může jen super admin.' }, 403);
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM expenses WHERE id = ?1').bind(row.id),
    // employee costs paid out through this expense go back to "to pay"
    env.DB.prepare("UPDATE staff_expenses SET status = 'reimbursed', paid_at = NULL, paid_by_name = NULL, expense_id = NULL, updated_at = ?2 WHERE expense_id = ?1 AND status = 'paid'").bind(row.id, new Date().toISOString()),
    env.DB.prepare("UPDATE staff_expenses SET expense_id = NULL WHERE expense_id = ?1").bind(row.id),
    // a bonus paid through this expense goes back to "not paid"
    env.DB.prepare('UPDATE bonuses SET paid_on = NULL, paid_by_name = NULL, expense_id = NULL, updated_at = ?2 WHERE expense_id = ?1').bind(row.id, new Date().toISOString()),
  ]);
  await logActivity(env, session, 'expense.delete', `${FINANCE_LABELS[row.category] || row.category} $${row.amount}${row.recipient_name ? ` — ${row.recipient_name}` : ''} (${row.spent_on})`, { id: row.id });
  return json({ ok: true });
}

// ---------- prémie ----------
// A list of awarded bonuses. Marking one paid writes it into the expense
// ledger (category "bonus", dated the day it was paid) so the weekly totals
// stay right; un-marking removes that expense again.
async function bonusMember(env, discordId) {
  const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1').bind(discordId).first();
  return member ? `${member.tag}-${member.number} ${member.full_name}` : null;
}

const bonusExpenseNote = (reason) => (reason ? `Prémie: ${reason}` : 'Prémie').slice(0, 300);

// Bonuses are paid weekly; the week starts on a day the super admin picks
// (bot_config 'bonus_week_start', 0 = Sunday … 6 = Saturday, default Monday).
const BONUS_DEFAULT_WEEK_START = 1;
function weekStartOn(ymd, startDay) {
  const weekday = new Date(`${ymd}T12:00:00Z`).getUTCDay();
  return addDaysYmd(ymd, -((weekday - startDay + 7) % 7));
}
async function configuredWeekStart(env, key) {
  const row = await env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(key).first();
  const day = Number(row?.value);
  return Number.isInteger(day) && day >= 0 && day <= 6 && row?.value !== '' && row?.value != null ? day : BONUS_DEFAULT_WEEK_START;
}
const bonusWeekStartDay = (env) => configuredWeekStart(env, 'bonus_week_start');
// Finance nemocnice has its own setting (same default: Monday).
const financeWeekStartDay = (env) => configuredWeekStart(env, 'finance_week_start');
const CZ_WEEKDAY_NAMES = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];

async function saveBonusSettings(request, env, session, key = 'bonus_week_start', label = 'prémií') {
  if (!isSuperAdmin(session)) return json({ ok: false, error: `Začátek týdne ${label} mění jen super admin.` }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const day = Number(body?.weekStartDay);
  if (!Number.isInteger(day) || day < 0 || day > 6) return json({ ok: false, error: 'Vyber den v týdnu.' }, 400);
  await env.DB.prepare(
    `INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?4, ?1, ?2, ?3)
     ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`
  ).bind(String(day), new Date().toISOString(), session.displayName || null, key).run();
  await logActivity(env, session, key === 'bonus_week_start' ? 'bonus.week_start' : 'finance.week_start', `Týden ${label} začíná: ${CZ_WEEKDAY_NAMES[day]}`, null);
  return json({ ok: true });
}

const bonusJson = (row) => ({
  id: row.id, discordId: row.discord_id, memberName: row.member_name, amount: row.amount, reason: row.reason, awardedOn: row.awarded_on,
  createdBy: row.created_by_name || '', paidOn: row.paid_on || null, paidBy: row.paid_by_name || '', expenseId: row.expense_id || null,
});

// Bonuses are paid weekly, so they're listed by the week they were awarded in
// (by default Monday → Sunday, same as the expense ledger). Anything still unpaid
// from an earlier week is reported separately so it can't slip through.
async function listBonuses(url, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const asked = String(url.searchParams.get('week') || '');
  const startDay = await bonusWeekStartDay(env);
  const weekOf = (ymd) => weekStartOn(ymd, startDay);
  const current = weekOf(pragueDate());
  const start = weekOf(isYmd(asked) ? asked : pragueDate());
  const end = addDaysYmd(start, 6);
  const [{ results }, { results: overdue }, recipients] = await Promise.all([
    env.DB.prepare('SELECT * FROM bonuses WHERE awarded_on >= ?1 AND awarded_on <= ?2 ORDER BY (paid_on IS NOT NULL) ASC, awarded_on DESC, created_at DESC').bind(start, end).all(),
    env.DB.prepare('SELECT * FROM bonuses WHERE paid_on IS NULL AND awarded_on < ?1 ORDER BY awarded_on ASC').bind(current).all(),
    expenseRecipients(env),
  ]);
  const rows = results || [];
  const late = overdue || [];
  return json({
    ok: true,
    week: { start, end, current: start === current },
    bonuses: rows.map(bonusJson),
    total: rows.reduce((sum, row) => sum + row.amount, 0),
    unpaidTotal: rows.filter((row) => !row.paid_on).reduce((sum, row) => sum + row.amount, 0),
    unpaidCount: rows.filter((row) => !row.paid_on).length,
    overdue: { count: late.length, total: late.reduce((sum, row) => sum + row.amount, 0), oldestWeek: late[0] ? weekOf(late[0].awarded_on) : null, weeks: [...new Set(late.map((row) => weekOf(row.awarded_on)))] },
    weekStartDay: startDay,
    canConfigure: isSuperAdmin(session),
    canUndo: isSuperAdmin(session),
    members: recipients.members,
  });
}

// Every member sees their own bonuses (nobody else's).
async function listMyBonuses(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const { results } = await env.DB.prepare('SELECT * FROM bonuses WHERE discord_id = ?1 ORDER BY awarded_on DESC, created_at DESC LIMIT 500').bind(session.sub).all();
  const rows = results || [];
  return json({
    ok: true,
    bonuses: rows.map((row) => ({ id: row.id, amount: row.amount, reason: row.reason, awardedOn: row.awarded_on, paidOn: row.paid_on || null })),
    total: rows.reduce((sum, row) => sum + row.amount, 0),
    unpaidTotal: rows.filter((row) => !row.paid_on).reduce((sum, row) => sum + row.amount, 0),
  });
}

async function saveBonus(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const amount = Number(body?.amount);
  const reason = String(body?.reason || '').slice(0, 300).trim();
  const awardedOn = String(body?.awardedOn || '').trim();
  if (!isYmd(awardedOn)) return json({ ok: false, error: 'Vyplň datum, kdy prémii dostal/a.' }, 400);
  if (awardedOn > addDaysYmd(pragueDate(), 1)) return json({ ok: false, error: 'Datum nemůže být v budoucnu.' }, 400);
  if (!Number.isInteger(amount) || amount < 1 || amount > EXPENSE_MAX) return json({ ok: false, error: 'Částka musí být celé číslo v dolarech (1 až 10 000 000).' }, 400);
  const memberName = await bonusMember(env, discordId);
  if (!memberName) return json({ ok: false, error: 'Vyber člověka ze seznamu zaměstnanců.' }, 400);
  const nowIso = new Date().toISOString();
  const label = `$${amount} — ${memberName}${reason ? `: ${reason}` : ''}`;
  const id = String(body?.id || '').trim();
  if (id) {
    const existing = await env.DB.prepare('SELECT id, expense_id FROM bonuses WHERE id = ?1').bind(id).first();
    if (!existing) return json({ ok: false, error: 'Prémie nenalezena.' }, 404);
    const statements = [
      env.DB.prepare('UPDATE bonuses SET discord_id = ?2, member_name = ?3, amount = ?4, reason = ?5, awarded_on = ?6, updated_at = ?7 WHERE id = ?1')
        .bind(id, discordId, memberName, amount, reason, awardedOn, nowIso),
    ];
    // already paid → keep the expense ledger in step
    if (existing.expense_id) {
      statements.push(env.DB.prepare("UPDATE expenses SET amount = ?2, recipient_kind = 'member', recipient_id = ?3, recipient_name = ?4, note = ?5, updated_by_name = ?6, updated_at = ?7 WHERE id = ?1")
        .bind(existing.expense_id, amount, discordId, memberName, bonusExpenseNote(reason), session.displayName || null, nowIso));
    }
    await env.DB.batch(statements);
    await logActivity(env, session, 'bonus.update', label, { id });
    return json({ ok: true, id });
  }
  const newId = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO bonuses (id, discord_id, member_name, amount, reason, awarded_on, created_by_id, created_by_name, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)'
  ).bind(newId, discordId, memberName, amount, reason, awardedOn, session.sub, session.displayName || null, nowIso).run();
  await logActivity(env, session, 'bonus.create', label, { id: newId });
  return json({ ok: true, id: newId });
}

async function setBonusPaid(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await env.DB.prepare('SELECT * FROM bonuses WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Prémie nenalezena.' }, 404);
  const nowIso = new Date().toISOString();
  const label = `$${row.amount} — ${row.member_name}${row.reason ? `: ${row.reason}` : ''}`;
  if (body?.paid === true) {
    if (row.paid_on) return json({ ok: true, expenseId: row.expense_id, paidOn: row.paid_on });
    const paidOn = isYmd(String(body?.paidOn || '')) ? String(body.paidOn) : pragueDate();
    if (paidOn > addDaysYmd(pragueDate(), 1)) return json({ ok: false, error: 'Datum vyplacení nemůže být v budoucnu.' }, 400);
    const expenseId = crypto.randomUUID();
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at)
         VALUES (?1, ?2, ?3, 'bonus', 'member', ?4, ?5, ?6, ?7, ?8, ?9, ?8, ?9)`
      ).bind(expenseId, paidOn, row.amount, row.discord_id, row.member_name, bonusExpenseNote(row.reason), session.sub, session.displayName || null, nowIso),
      env.DB.prepare('UPDATE bonuses SET paid_on = ?2, paid_by_name = ?3, expense_id = ?4, updated_at = ?5 WHERE id = ?1').bind(row.id, paidOn, session.displayName || null, expenseId, nowIso),
    ]);
    await logActivity(env, session, 'bonus.paid', label, { id: row.id, expenseId });
    return json({ ok: true, expenseId, paidOn });
  }
  if (!row.paid_on) return json({ ok: true });
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Vyplacení může zrušit jen super admin.' }, 403);
  await env.DB.batch([
    ...(row.expense_id ? [env.DB.prepare('DELETE FROM expenses WHERE id = ?1').bind(row.expense_id)] : []),
    env.DB.prepare('UPDATE bonuses SET paid_on = NULL, paid_by_name = NULL, expense_id = NULL, updated_at = ?2 WHERE id = ?1').bind(row.id, nowIso),
  ]);
  await logActivity(env, session, 'bonus.unpaid', label, { id: row.id });
  return json({ ok: true });
}

async function deleteBonus(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Prémie může mazat jen super admin.' }, 403);
  const row = await env.DB.prepare('SELECT * FROM bonuses WHERE id = ?1').bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Prémie nenalezena.' }, 404);
  await env.DB.batch([
    ...(row.expense_id ? [env.DB.prepare('DELETE FROM expenses WHERE id = ?1').bind(row.expense_id)] : []),
    env.DB.prepare('DELETE FROM bonuses WHERE id = ?1').bind(row.id),
  ]);
  await logActivity(env, session, 'bonus.delete', `$${row.amount} — ${row.member_name}${row.reason ? `: ${row.reason}` : ''}`, { id: row.id });
  return json({ ok: true });
}

// ---------- stav kasy ----------
// Every Sunday an admin writes down how much money the EMS cash box holds.
// From Sunday until someone does, admins see a reminder. The weekly report
// compares consecutive Sundays with the expenses recorded in between, so the
// difference that isn't explained by expenses is the week's income.
const CASH_MAX = 10_000_000_000;
const isSunday = (ymd) => new Date(`${ymd}T12:00:00Z`).getUTCDay() === 0;
const lastSunday = (ymd = pragueDate()) => addDaysYmd(ymd, -new Date(`${ymd}T12:00:00Z`).getUTCDay());

// bot_config 'cash_required_from' (YYYY-MM-DD): Sundays before it are never
// reported as missing — set when the requirement started.
// ---------- Ke schválení: everything that waits for leadership, in one queue ----------
// Simple decisions (leave, cost, photo, accreditation) are taken right in the row
// through the endpoints those sections already use; the rest link to their page.
async function getApprovals(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro vedení.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const today = pragueDate();
  const safe = (promise) => promise.then((result) => result?.results || []).catch(() => []);
  const [leaves, costs, photos, msu, accreditations, news, promotions, shifts, threads, kinds, waiting, cash, settlement, commendations] = await Promise.all([
    safe(env.DB.prepare('SELECT id, member_name, starts_on, ends_on, reason, created_at FROM leave_notices WHERE acknowledged_at IS NULL AND cancelled_at IS NULL AND ends_on >= ?1 ORDER BY created_at ASC LIMIT 100').bind(today).all()),
    safe(env.DB.prepare("SELECT id, member_name, kind, vehicle_label, amount, spent_on, note, created_at FROM staff_expenses WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100").all()),
    safe(env.DB.prepare('SELECT s.discord_id, s.pending_at, m.tag, m.number, m.full_name FROM staff_photos s LEFT JOIN roster_members m ON m.discord_id = s.discord_id WHERE s.pending_key IS NOT NULL ORDER BY s.pending_at ASC LIMIT 100').all()),
    safe(env.DB.prepare("SELECT id, member_name, note, created_at FROM msu_requests WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100").all()),
    safe(env.DB.prepare("SELECT a.id, a.applicant_name, a.message, a.created_at, d.name AS department FROM department_accreditation_requests a LEFT JOIN roster_departments d ON d.id = a.department_id WHERE a.status = 'pending' ORDER BY a.created_at ASC LIMIT 100").all()),
    safe(env.DB.prepare("SELECT id, title, created_by_name, updated_at FROM public_news WHERE review_status = 'pending' ORDER BY updated_at ASC LIMIT 50").all()),
    safe(env.DB.prepare("SELECT id, applicant_name, desired_position, decided_at FROM promotion_requests WHERE status = 'approved' AND executed_at IS NULL ORDER BY decided_at ASC LIMIT 50").all()),
    safe(env.DB.prepare("SELECT id, member_name, started_at FROM duty_shifts WHERE review = 'pending' ORDER BY started_at ASC LIMIT 100").all()),
    safe(env.DB.prepare("SELECT id, subject, updated_at FROM leadership_threads WHERE department_id IS NULL AND status = 'open' ORDER BY updated_at ASC LIMIT 50").all()),
    staffExpenses().loadKinds(env).catch(() => []),
    publicSite().waitingCounts(env),
    cashDue(env).catch(() => null),
    govSettlements().dueStatus(env).catch(() => null),
    safe(env.DB.prepare("SELECT id, member_name, department_name, reason, proposed_by_name, created_at FROM commendation_requests WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100").all()),
  ]);
  const letters = await continuation().approvalItems(env).catch(() => []);
  const kindLabel = new Map((kinds || []).map((kind) => [kind.key, kind.label]));
  const items = [];
  const push = (item) => items.push(item);
  for (const row of leaves) push({ kind: 'leave', id: row.id, at: row.created_at, title: `${row.member_name || 'Zaměstnanec'} · ${czDay(row.starts_on)} – ${czDay(row.ends_on)}`, sub: row.reason || 'Bez udaného důvodu', actions: ['ack'] });
  for (const row of costs) push({ kind: 'cost', id: row.id, at: row.created_at, title: `${row.member_name || 'Zaměstnanec'} · ${kindLabel.get(row.kind) || row.kind} ${formatMoney(row.amount)}`, sub: [row.vehicle_label, row.note, czDay(row.spent_on)].filter(Boolean).join(' · '), actions: ['approve', 'reject'] });
  for (const row of photos) push({ kind: 'photo', id: row.discord_id, at: row.pending_at, title: `${row.tag ? `${row.tag}-${row.number} ` : ''}${row.full_name || 'Zaměstnanec'} · nová fotka`, sub: 'Ukáže se v horní liště, v profilu a na veřejném webu', image: `/api/staff-photos/pending?id=${encodeURIComponent(row.discord_id)}&v=${encodeURIComponent(row.pending_at || '')}`, actions: ['approve', 'reject'] });
  for (const row of accreditations) push({ kind: 'accreditation', id: row.id, at: row.created_at, title: `${row.applicant_name || 'Zaměstnanec'} → ${row.department || 'oddělení'}`, sub: row.message || 'Žádost o akreditaci z Nástěnky', actions: ['approve', 'reject'] });
  for (const row of commendations) push({ kind: 'commendation', id: row.id, at: row.created_at, title: `Pochvala pro ${row.member_name}`, sub: `${row.department_name || 'Oddělení'} · navrhuje ${row.proposed_by_name || 'chief'}: „${row.reason.slice(0, 160)}${row.reason.length > 160 ? '…' : ''}“`, actions: ['approve', 'reject'] });
  for (const item of letters) push(item);
  for (const row of msu) push({ kind: 'msu', id: row.id, at: row.created_at, title: `${row.member_name || 'Zaměstnanec'} žádá o zkoušku MSU`, sub: row.note ? `„${row.note}“` : 'Bez poznámky', link: 'admin/msu', linkLabel: 'Zapsat jízdu' });
  for (const row of shifts) push({ kind: 'shift', id: row.id, at: row.started_at, title: `${row.member_name || 'Zaměstnanec'} · automaticky ukončená služba`, sub: `Začátek ${czDateTime(row.started_at)}`, link: 'admin/duty/review', linkLabel: 'Posoudit' });
  for (const row of promotions) push({ kind: 'promotion', id: row.id, at: row.decided_at, title: `Povýšení k provedení: ${row.applicant_name} → ${row.desired_position}`, sub: 'Schváleno hlasováním vedení', link: 'promotions', linkLabel: 'Provést' });
  for (const row of news) push({ kind: 'news', id: row.id, at: row.updated_at, title: `„${row.title}“`, sub: `Článek od ${row.created_by_name || 'redaktora'} čeká na zveřejnění`, link: 'admin/web/news', linkLabel: 'Náhled' });
  for (const row of threads) push({ kind: 'message', id: row.id, at: row.updated_at, title: row.subject || 'Zpráva pro vedení', sub: 'Čeká na odpověď vedení', link: `inbox/${row.id}`, linkLabel: 'Odpovědět' });
  if (waiting?.applications) push({ kind: 'web', id: 'applications', at: null, title: `Nové přihlášky z webu: ${waiting.applications}`, sub: 'Kariéra na veřejném webu', link: 'admin/web/applications', linkLabel: 'Otevřít' });
  if (waiting?.complaints) push({ kind: 'web', id: 'complaints', at: null, title: `Nové stížnosti a pochvaly: ${waiting.complaints}`, sub: 'Veřejný web', link: 'admin/web/complaints', linkLabel: 'Otevřít' });
  if (waiting?.messages) push({ kind: 'web', id: 'messages', at: null, title: `Nové zprávy z webu: ${waiting.messages}`, sub: 'Kontaktní formulář veřejného webu', link: 'admin/web/messages', linkLabel: 'Otevřít' });
  items.sort((a, b) => String(a.at || '9').localeCompare(String(b.at || '9')));
  const alerts = [];
  if (cash?.due) alerts.push({ title: `Chybí nedělní stav kasy (k ${czDay(cash.sunday)})`, link: 'admin/finance/cash', linkLabel: 'Zapsat' });
  if (settlement?.missing) alerts.push({ title: `Chybí vyúčtování pro vládu (${czDay(settlement.from)} – ${czDay(settlement.to)})`, link: 'admin/govsettlements', linkLabel: 'Vyúčtovat' });
  return json({ ok: true, items, alerts, total: items.length + alerts.length });
}

async function cashDue(env, today = pragueDate()) {
  const sunday = lastSunday(today);
  const [row, from] = await Promise.all([
    env.DB.prepare('SELECT 1 AS x FROM cash_balances WHERE sunday = ?1').bind(sunday).first(),
    env.DB.prepare("SELECT value FROM bot_config WHERE key = 'cash_required_from'").first(),
  ]);
  const requiredFrom = isYmd(String(from?.value || '')) ? from.value : null;
  return { due: !row && !(requiredFrom && sunday < requiredFrom), sunday };
}

async function getCashSettings(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const row = await env.DB.prepare("SELECT value, updated_at, updated_by_name FROM bot_config WHERE key = 'cash_required_from'").first();
  return json({ ok: true, requiredFrom: isYmd(String(row?.value || '')) ? row.value : null, updatedBy: row?.updated_by_name || '' });
}

async function saveCashSettings(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  const body = await readBody(request);
  const from = String(body?.requiredFrom || '').trim();
  if (from && !isYmd(from)) return json({ ok: false, error: 'Neplatné datum.' }, 400);
  await env.DB.prepare(
    `INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('cash_required_from', ?1, ?2, ?3)
     ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`
  ).bind(from, new Date().toISOString(), session.displayName || null).run();
  await logActivity(env, session, 'cash.settings', from ? `Stav kasy povinný od ${czDay(from)}` : 'Stav kasy povinný vždy', null);
  return json({ ok: true });
}

async function getCashStatus(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  return json({ ok: true, ...(await cashDue(env)) });
}

async function getCashReport(env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const { results } = await env.DB.prepare('SELECT * FROM cash_balances ORDER BY sunday DESC LIMIT 53').all();
  const rows = (results || []).slice().reverse(); // oldest first
  const since = rows[0]?.sunday || pragueDate();
  const { results: spent } = await env.DB.prepare('SELECT spent_on, amount, category, direction FROM expenses WHERE spent_on > ?1').bind(since).all();
  const entries = rows.map((row, index) => {
    const previous = rows[index - 1] || null;
    const base = {
      sunday: row.sunday, amount: row.amount, note: row.note || '',
      recordedBy: row.recorded_by_name || '', recordedAt: row.recorded_at, updatedBy: row.updated_by_name || '', updatedAt: row.updated_at,
      previousSunday: previous?.sunday || null,
    };
    if (!previous) return { ...base, change: null, expenses: null, bonuses: null, income: null, expected: null, difference: null };
    // window: Monday after the previous Sunday … this Sunday
    const inWindow = (spent || []).filter((item) => item.spent_on > previous.sunday && item.spent_on <= row.sunday);
    const sum = (items) => items.reduce((total, item) => total + item.amount, 0);
    const outgoing = inWindow.filter((item) => item.direction !== 'in');
    const expenses = sum(outgoing);
    const income = sum(inWindow.filter((item) => item.direction === 'in'));
    const bonuses = sum(outgoing.filter((item) => item.category === 'bonus'));
    const change = row.amount - previous.amount;
    // what the ledger says should have happened vs what the cash box shows;
    // the difference is money nobody wrote down (e.g. unrecorded income)
    const expected = income - expenses;
    return { ...base, change, expenses, bonuses, income, expected, difference: change - expected };
  }).reverse(); // newest first
  return json({ ok: true, ...(await cashDue(env)), entries, canDelete: isSuperAdmin(session) });
}

async function saveCashBalance(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const sunday = String(body?.sunday || '').trim();
  const amount = Number(body?.amount);
  const note = String(body?.note || '').slice(0, 300).trim();
  if (!isYmd(sunday) || !isSunday(sunday)) return json({ ok: false, error: 'Stav kasy se zapisuje vždy k neděli — vyber neděli.' }, 400);
  if (sunday > pragueDate()) return json({ ok: false, error: 'Tahle neděle ještě nebyla.' }, 400);
  if (!Number.isInteger(amount) || amount < 0 || amount > CASH_MAX) return json({ ok: false, error: 'Stav kasy musí být celé číslo v dolarech.' }, 400);
  const nowIso = new Date().toISOString();
  const existing = await env.DB.prepare('SELECT amount FROM cash_balances WHERE sunday = ?1').bind(sunday).first();
  await env.DB.prepare(
    `INSERT INTO cash_balances (sunday, amount, note, recorded_by_id, recorded_by_name, recorded_at, updated_by_name, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?5, ?6)
     ON CONFLICT(sunday) DO UPDATE SET amount = ?2, note = ?3, updated_by_name = ?5, updated_at = ?6`
  ).bind(sunday, amount, note || null, session.sub, session.displayName || null, nowIso).run();
  await logActivity(env, session, existing ? 'cash.update' : 'cash.create', `Kasa k ${czDay(sunday)}: $${amount}${existing ? ` (předtím $${existing.amount})` : ''}`, { sunday });
  return json({ ok: true });
}

async function deleteCashBalance(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Zápis kasy může smazat jen super admin.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await env.DB.prepare('SELECT * FROM cash_balances WHERE sunday = ?1').bind(String(body?.sunday || '')).first();
  if (!row) return json({ ok: false, error: 'Zápis nenalezen.' }, 404);
  await env.DB.prepare('DELETE FROM cash_balances WHERE sunday = ?1').bind(row.sunday).run();
  await logActivity(env, session, 'cash.delete', `Kasa k ${czDay(row.sunday)}: $${row.amount}`, { sunday: row.sunday });
  return json({ ok: true });
}

// Discord nudge on Sunday evening and Monday noon while it's still missing.
async function remindCashBalance(env, now) {
  const weekday = new Date(`${pragueDate(now)}T12:00:00Z`).getUTCDay();
  const hour = pragueHour(now);
  if (!((weekday === 0 && hour === 18) || (weekday === 1 && hour === 12))) return;
  const { due, sunday } = await cashDue(env, pragueDate(now));
  if (!due) return;
  await botNotify(env, 'cash_reminder', [], `💰 **Chybí stav kasy EMS k neděli ${czDay(sunday)}.** Zapiš ho prosím v administraci: ${siteLink(env, 'admin/finance/cash')}`);
}

async function saveExpensePayee(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const name = String(body?.name || '').replace(/\s+/g, ' ').slice(0, 80).trim();
  const label = String(body?.label || '').replace(/\s+/g, ' ').slice(0, 60).trim();
  const id = String(body?.id || '').trim();
  if (id) {
    // archive / bring back (past expenses keep the name they were paid under)
    const active = body?.active !== false;
    const changed = await env.DB.prepare('UPDATE expense_payees SET active = ?2 WHERE id = ?1').bind(id, active ? 1 : 0).run();
    if (!changed?.meta?.changes) return json({ ok: false, error: 'Příjemce nenalezen.' }, 404);
    await logActivity(env, session, active ? 'expense.payee_restore' : 'expense.payee_archive', id, null);
    return json({ ok: true, id });
  }
  if (!name) return json({ ok: false, error: 'Napiš jméno příjemce.' }, 400);
  const newId = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO expense_payees (id, name, label, active, created_at) VALUES (?1, ?2, ?3, 1, ?4)').bind(newId, name, label || null, new Date().toISOString()).run();
  await logActivity(env, session, 'expense.payee_create', label ? `${name} (${label})` : name, null);
  return json({ ok: true, id: newId });
}

// ---------- MSU certifikace (Medical Support Unit) ----------
// Needed to drive QRV/SUV vehicles. A member asks for the exam; an admin
// records track runs (time + crashed?). A run under the time limit without a
// crash passes — the admin may overrule it. A pass grants the certificate and
// the MSU role on the notification Discord; an admin may revoke it again.
const MSU_DEFAULT_LIMIT_MS = 120000;
const MSU_REQUEST_COOLDOWN_MS = 24 * 3600 * 1000; // after a request is decided (run recorded or rejected)

// When this person may ask for the exam again (ISO), or null when they may now.
async function msuNextRequestAt(env, discordId) {
  const last = await env.DB.prepare("SELECT closed_at FROM msu_requests WHERE discord_id = ?1 AND status IN ('done', 'rejected') ORDER BY closed_at DESC LIMIT 1").bind(discordId).first();
  if (!last?.closed_at) return null;
  const next = new Date(new Date(last.closed_at).getTime() + MSU_REQUEST_COOLDOWN_MS);
  return next.getTime() > Date.now() ? next.toISOString() : null;
}

async function msuSettings(env) {
  const { results } = await env.DB.prepare("SELECT key, value FROM bot_config WHERE key IN ('msu_time_limit_ms', 'msu_role')").all();
  const map = new Map((results || []).map((row) => [row.key, row.value]));
  const limit = Number(map.get('msu_time_limit_ms'));
  return { limitMs: Number.isInteger(limit) && limit > 0 ? limit : MSU_DEFAULT_LIMIT_MS, roleId: /^\d{5,25}$/.test(map.get('msu_role') || '') ? map.get('msu_role') : '' };
}

async function msuCertifiedIds(env) {
  const { results } = await env.DB.prepare('SELECT discord_id FROM msu_certs WHERE revoked_at IS NULL').all();
  return new Set((results || []).map((row) => row.discord_id));
}

function formatRaceTime(ms) {
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(3).padStart(6, '0').replace('.', ',');
  return `${minutes}:${seconds}`;
}

// "1:45.320", "1:45,3", "105.32" or "105" → milliseconds; null when unreadable.
function parseRaceTime(value) {
  const text = String(value || '').trim().replace(',', '.');
  const match = text.match(/^(?:(\d{1,2}):)?(\d{1,3})(?:\.(\d{1,3}))?$/);
  if (!match) return null;
  const minutes = Number(match[1] || 0);
  const seconds = Number(match[2]);
  if (match[1] && seconds >= 60) return null;
  const ms = Number((match[3] || '').padEnd(3, '0') || 0);
  const total = minutes * 60000 + seconds * 1000 + ms;
  return total > 0 && total < 3600000 ? total : null;
}

async function msuSetRole(env, discordId, add) {
  const { roleId } = await msuSettings(env);
  if (!roleId || !botToken(env)) return { ok: true, skipped: true };
  const result = await changeMemberRole(env, notifyGuildId(env, await loadBotConfig(env)), discordId, roleId, add);
  if (!result.ok) console.error('msu role change failed:', result.error);
  return result;
}

async function getMsuOverview(env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const admin = isAdmin(session);
  const [settings, mine, myAttempts, myRequest, { results: best }, roster] = await Promise.all([
    msuSettings(env),
    env.DB.prepare('SELECT * FROM msu_certs WHERE discord_id = ?1').bind(session.sub).first(),
    env.DB.prepare('SELECT time_ms, crashed, passed, created_at FROM msu_attempts WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 20').bind(session.sub).all(),
    env.DB.prepare("SELECT id, created_at, note FROM msu_requests WHERE discord_id = ?1 AND status = 'pending'").bind(session.sub).first(),
    // leaderboard: everyone's best clean run
    env.DB.prepare('SELECT discord_id, member_name, MIN(time_ms) AS best, COUNT(*) AS runs FROM msu_attempts WHERE passed = 1 AND time_ms > 0 GROUP BY discord_id ORDER BY best ASC LIMIT 15').all(),
    env.DB.prepare('SELECT discord_id, tag, number FROM roster_members').all(),
  ]);
  const callsign = new Map((roster.results || []).map((row) => [row.discord_id, `${row.tag}-${row.number}`]));
  const certified = await msuCertifiedIds(env);
  const out = {
    ok: true,
    isAdmin: admin,
    limitMs: settings.limitMs,
    me: {
      certified: Boolean(mine && !mine.revoked_at),
      certifiedAt: mine && !mine.revoked_at ? mine.certified_at : null,
      revoked: mine?.revoked_at ? { at: mine.revoked_at, reason: mine.revoke_reason || '' } : null,
      pendingRequest: myRequest ? { id: myRequest.id, createdAt: myRequest.created_at } : null,
      nextRequestAt: myRequest ? null : await msuNextRequestAt(env, session.sub),
      attempts: (myAttempts.results || []).map((row) => ({ timeMs: row.time_ms, crashed: Boolean(row.crashed), passed: Boolean(row.passed), at: row.created_at })),
    },
    leaderboard: (best || []).map((row) => ({ name: row.member_name || '', callsign: callsign.get(row.discord_id) || '', bestMs: row.best, runs: row.runs, certified: certified.has(row.discord_id) })),
  };
  if (admin) {
    const [{ results: requests }, { results: attempts }, { results: certs }, members, roles] = await Promise.all([
      env.DB.prepare("SELECT * FROM msu_requests WHERE status = 'pending' ORDER BY created_at ASC").all(),
      env.DB.prepare('SELECT * FROM msu_attempts ORDER BY created_at DESC LIMIT 60').all(),
      env.DB.prepare('SELECT c.*, m.full_name, m.tag, m.number FROM msu_certs c LEFT JOIN roster_members m ON m.discord_id = c.discord_id ORDER BY c.revoked_at IS NOT NULL, c.certified_at DESC').all(),
      env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY tag ASC, number ASC').all(),
      fetchGuildRoles(env, notifyGuildId(env, await loadBotConfig(env))),
    ]);
    Object.assign(out, {
      roleId: settings.roleId,
      roles: roles || [],
      requests: (requests || []).map((row) => ({ id: row.id, discordId: row.discord_id, name: row.member_name || '', callsign: callsign.get(row.discord_id) || '', note: row.note || '', createdAt: row.created_at })),
      attempts: (attempts || []).map((row) => ({ id: row.id, discordId: row.discord_id, name: row.member_name || '', callsign: callsign.get(row.discord_id) || '', timeMs: row.time_ms, crashed: Boolean(row.crashed), passed: Boolean(row.passed), manual: Boolean(row.manual), limitMs: row.limit_ms, note: row.note || '', by: row.recorded_by_name || '', at: row.created_at })),
      certs: (certs || []).map((row) => ({ discordId: row.discord_id, name: row.full_name || '', callsign: row.tag ? `${row.tag}-${row.number}` : '', certifiedAt: row.certified_at, grantedBy: row.granted_by_name || '', revokedAt: row.revoked_at, revokedBy: row.revoked_by_name || '', reason: row.revoke_reason || '' })),
      members: (members.results || []).map((row) => ({ id: row.discord_id, name: row.full_name, callsign: `${row.tag}-${row.number}`, certified: certified.has(row.discord_id) })),
    });
  }
  return json(out);
}

async function requestMsuExam(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const member = await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(session.sub).first();
  if (!member) return json({ ok: false, error: 'Nemáš v seznamu zaměstnanců volačku.' }, 400);
  if ((await msuCertifiedIds(env)).has(session.sub)) return json({ ok: false, error: 'Certifikaci MSU už máš.' }, 400);
  if (await env.DB.prepare("SELECT 1 FROM msu_requests WHERE discord_id = ?1 AND status = 'pending'").bind(session.sub).first()) {
    return json({ ok: false, error: 'Žádost o zkoušku už máš podanou — počkej, až ji vedení vyřídí.' }, 400);
  }
  const nextAt = await msuNextRequestAt(env, session.sub);
  if (nextAt) {
    const when = new Date(nextAt).toLocaleString('cs-CZ', { timeZone: PRAGUE_TZ, day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    return json({ ok: false, error: `Další žádost o zkoušku můžeš podat až 24 hodin po vyhodnocení té předchozí — od ${when}.`, nextRequestAt: nextAt }, 400);
  }
  const note = String(body?.note || '').slice(0, 300).trim();
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO msu_requests (id, discord_id, member_name, note, status, created_at) VALUES (?1, ?2, ?3, ?4, 'pending', ?5)")
    .bind(id, session.sub, member.full_name, note || null, new Date().toISOString()).run();
  const who = `${member.tag}-${member.number} ${member.full_name}`;
  for (const discordId of (await adminDiscordIds(env)).filter((adminId) => adminId !== session.sub)) {
    await notify(env, discordId, 'msu_request', `Žádost o zkoušku MSU: ${who}`, 'admin/msu');
  }
  await botNotify(env, 'msu_request', [], `🚙 **${who}** žádá o zkoušku MSU.${note ? `\nPoznámka: ${note}` : ''}\n${siteLink(env, 'admin/msu')}`);
  return json({ ok: true, id });
}

async function cancelMsuRequest(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const row = await env.DB.prepare("SELECT * FROM msu_requests WHERE id = ?1 AND status = 'pending'").bind(String(body?.id || '')).first();
  if (!row) return json({ ok: false, error: 'Žádost nenalezena.' }, 404);
  const own = row.discord_id === session.sub;
  if (!own && !isAdmin(session)) return json({ ok: false, error: 'Tohle není tvoje žádost.' }, 403);
  // withdrawing your own request is free; an admin turning it down is a decision (24 h pause)
  const status = own ? 'cancelled' : 'rejected';
  await env.DB.prepare('UPDATE msu_requests SET status = ?2, closed_at = ?3, closed_by_name = ?4 WHERE id = ?1').bind(row.id, status, new Date().toISOString(), session.displayName || null).run();
  if (status === 'rejected') {
    const reason = String(body?.reason || '').slice(0, 300).trim();
    const message = `Žádost o zkoušku MSU byla zamítnuta${reason ? `: ${reason}` : '.'} Novou můžeš podat za 24 hodin.`;
    await notify(env, row.discord_id, 'msu_result', message, 'msu');
    await botNotify(env, 'msu_result', [row.discord_id], `🚙 ${message}`);
    await logActivity(env, session, 'msu.reject', `${row.member_name || row.discord_id}${reason ? `: ${reason}` : ''}`, { requestId: row.id });
  }
  return json({ ok: true, status });
}

async function recordMsuAttempt(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const member = await env.DB.prepare('SELECT full_name, tag, number FROM roster_members WHERE discord_id = ?1').bind(discordId).first();
  if (!member) return json({ ok: false, error: 'Vyber člověka ze seznamu zaměstnanců.' }, 400);
  // the admin decides: passed (time required, for the leaderboard) or failed (time optional)
  const passed = body?.result === 'pass';
  if (!passed && body?.result !== 'fail') return json({ ok: false, error: 'Vyber, jestli uspěl, nebo neuspěl.' }, 400);
  const rawTime = String(body?.time || '').trim();
  const timeMs = rawTime ? parseRaceTime(rawTime) : 0;
  if (timeMs === null) return json({ ok: false, error: 'Čas zapiš jako minuty:sekundy, např. 3:58,200 (nebo jen sekundy).' }, 400);
  if (passed && !timeMs) return json({ ok: false, error: 'U úspěšné jízdy zapiš čas.' }, 400);
  const { limitMs } = await msuSettings(env);
  const note = String(body?.note || '').slice(0, 300).trim();
  const nowIso = new Date().toISOString();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO msu_attempts (id, discord_id, member_name, time_ms, crashed, limit_ms, passed, manual, note, recorded_by_name, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`
  ).bind(id, discordId, member.full_name, timeMs, 0, limitMs, passed ? 1 : 0, 0, note || null, session.displayName || null, nowIso).run();
  // the run settles their open request either way
  await env.DB.prepare("UPDATE msu_requests SET status = 'done', closed_at = ?2, closed_by_name = ?3 WHERE discord_id = ?1 AND status = 'pending'").bind(discordId, nowIso, session.displayName || null).run();
  let newlyCertified = false;
  let role = null;
  if (passed && !(await msuCertifiedIds(env)).has(discordId)) {
    await env.DB.prepare(
      `INSERT INTO msu_certs (discord_id, certified_at, attempt_id, granted_by_name) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(discord_id) DO UPDATE SET certified_at = ?2, attempt_id = ?3, granted_by_name = ?4, revoked_at = NULL, revoked_by_name = NULL, revoke_reason = NULL`
    ).bind(discordId, nowIso, id, session.displayName || null).run();
    newlyCertified = true;
    role = await msuSetRole(env, discordId, true);
  }
  const time = timeMs ? formatRaceTime(timeMs) : '';
  const message = passed
    ? `Zkouška MSU splněná — čas ${time}. ${newlyCertified ? 'Můžeš řídit QRV.' : ''}`.trim()
    : `Zkouška MSU nesplněná${time ? ` (čas ${time})` : ''}${note ? ` — ${note}` : ''}. O další pokus si můžeš zažádat za 24 hodin.`;
  await notify(env, discordId, 'msu_result', message, 'msu');
  await botNotify(env, 'msu_result', [discordId], `🚙 ${message}`);
  await logActivity(env, session, 'msu.attempt', `${member.tag}-${member.number} ${member.full_name}: ${passed ? 'uspěl' : 'neuspěl'}${time ? ` (${time})` : ''}`, { attemptId: id });
  return json({ ok: true, id, passed, timeMs, newlyCertified, roleError: role && !role.ok ? role.error : null });
}

async function revokeMsu(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const discordId = String(body?.discordId || '').trim();
  const reason = String(body?.reason || '').slice(0, 300).trim();
  if (!reason) return json({ ok: false, error: 'Napiš důvod odebrání.' }, 400);
  const changed = await env.DB.prepare('UPDATE msu_certs SET revoked_at = ?2, revoked_by_name = ?3, revoke_reason = ?4 WHERE discord_id = ?1 AND revoked_at IS NULL')
    .bind(discordId, new Date().toISOString(), session.displayName || null, reason).run();
  if (!changed?.meta?.changes) return json({ ok: false, error: 'Tenhle člověk certifikaci MSU nemá.' }, 404);
  const role = await msuSetRole(env, discordId, false);
  await notify(env, discordId, 'msu_result', `Certifikace MSU ti byla odebrána: ${reason}`, 'msu');
  await logActivity(env, session, 'msu.revoke', `${discordId}: ${reason}`, { discordId });
  return json({ ok: true, roleError: role && !role.ok ? role.error : null });
}

async function saveMsuSettings(request, env, session) {
  if (!isAdmin(session)) return json({ ok: false, error: 'Jen pro správce.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const limitMs = parseRaceTime(body?.limit);
  if (!limitMs) return json({ ok: false, error: 'Limit zapiš jako minuty:sekundy, např. 1:45.' }, 400);
  const roleId = String(body?.roleId || '').trim();
  if (roleId && !/^\d{5,25}$/.test(roleId)) return json({ ok: false, error: 'Neplatná role.' }, 400);
  const nowIso = new Date().toISOString();
  const upsert = (key, value) => env.DB.prepare(
    `INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4`
  ).bind(key, value, nowIso, session.displayName || null);
  await env.DB.batch([upsert('msu_time_limit_ms', String(limitMs)), upsert('msu_role', roleId)]);
  await logActivity(env, session, 'msu.settings', `limit ${formatRaceTime(limitMs)}`, null);
  return json({ ok: true, limitMs });
}


// Super admin: end every login now. The super admin who does it is issued a
// fresh token and stays logged in; everyone else has to log in again.
async function logoutEveryone(request, env, session) {
  if (!isSuperAdmin(session)) return json({ ok: false, error: 'Jen pro super admina.' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const cutoff = now();
  await env.DB.prepare(
    `INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES ('sessions_valid_after', ?1, ?2, ?3)
     ON CONFLICT(key) DO UPDATE SET value = ?1, updated_at = ?2, updated_by_name = ?3`
  ).bind(String(cutoff), new Date().toISOString(), session.displayName || null).run();
  sessionCutoffCache.set(env.DB, { value: cutoff, at: Date.now() });
  await logActivity(env, session, 'sessions.logout_all', 'Všichni odhlášeni', null);
  const { stale, ...base } = session;
  const token = await sign({ ...base, issuedAt: cutoff, exp: now() + sessionHours(env.SESSION_TTL_HOURS) * 3600 }, env.SESSION_SECRET);
  const headers = new Headers(securityHeaders('application/json; charset=utf-8'));
  headers.append('Set-Cookie', cookie(SESSION_COOKIE, token, REMEMBER_SECONDS, request));
  return new Response(JSON.stringify({ ok: true, at: new Date(cutoff * 1000).toISOString() }), { status: 200, headers });
}

// ---------- zvýrazňovač v materiálech ----------
// Private highlights: the marked text plus where it sits (content block and
// which occurrence of that text), so it survives page reloads.
const HIGHLIGHT_MAX_PER_USER = 500;

async function listHighlights(url, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  const topicId = String(url.searchParams.get('topic') || '').trim();
  const { results } = topicId
    ? await env.DB.prepare('SELECT id, topic_id, block_index, text, occurrence, created_at FROM user_highlights WHERE discord_id = ?1 AND topic_id = ?2 ORDER BY created_at ASC').bind(session.sub, topicId).all()
    : await env.DB.prepare('SELECT id, topic_id, block_index, text, occurrence, created_at FROM user_highlights WHERE discord_id = ?1 ORDER BY created_at DESC LIMIT 500').bind(session.sub).all();
  return json({ ok: true, highlights: (results || []).map((row) => ({ id: row.id, topicId: row.topic_id, block: row.block_index, text: row.text, occurrence: row.occurrence, createdAt: row.created_at })) });
}

async function saveHighlight(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const topicId = String(body?.topicId || '').slice(0, 200).trim();
  const block = Number(body?.block);
  const occurrence = Number(body?.occurrence || 0);
  const text = String(body?.text || '').slice(0, 1000);
  if (!topicId || !Number.isInteger(block) || block < 0 || !Number.isInteger(occurrence) || occurrence < 0 || text.trim().length < 2) {
    return json({ ok: false, error: 'Označ v textu aspoň pár písmen.' }, 400);
  }
  const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM user_highlights WHERE discord_id = ?1').bind(session.sub).first();
  if ((count?.n || 0) >= HIGHLIGHT_MAX_PER_USER) return json({ ok: false, error: `Zvýraznit jde nejvýš ${HIGHLIGHT_MAX_PER_USER} pasáží — nějaké starší odeber.` }, 400);
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO user_highlights (id, discord_id, topic_id, block_index, text, occurrence, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(id, session.sub, topicId, block, text, occurrence, new Date().toISOString()).run();
  return json({ ok: true, id });
}

async function deleteHighlight(request, env, session) {
  if (!env.DB) return json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Neplatný požadavek.' }, 400);
  }
  const removed = await env.DB.prepare('DELETE FROM user_highlights WHERE id = ?1 AND discord_id = ?2').bind(String(body?.id || ''), session.sub).run();
  if (!removed?.meta?.changes) return json({ ok: false, error: 'Zvýraznění nenalezeno.' }, 404);
  return json({ ok: true });
}
