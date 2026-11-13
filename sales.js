// Prodej léků na bolest a bandáží (Zápisy → Prodej, Správa → Peníze → Prodeje).
//   • každý prodej: kupující (jméno + datum narození), co a kolik; prodávající = přihlášený,
//   • denní limit na osobu a produkt hlídá server – napříč všemi prodávajícími, nuluje se o půlnoci
//     (Praha); stejné jméno s jinými velkými písmeny / mezerami / diakritikou = stejný člověk,
//   • komu vedení zakázalo prodej (sales_blocks), tomu se neprodá,
//   • storno: prodávající do 15 minut, vedení kdykoli; zrušený prodej se do limitu nepočítá,
//   • tržba za den = jeden řádek ve Financích (příjem „Prodej léků a bandáží“, record_id sales:<den>),
//   • produkty (cena, limit) a kdo smí prodávat nastavuje vedení (admin a super admin) (bot_config sales_settings).

const SETTINGS_KEY = 'sales_settings';
const CANCEL_MINUTES = 15;
const DEFAULT_SETTINGS = {
  products: [
    { id: 'painkillers', name: 'Léky na bolest', price: 0, limit: 0, active: true },
    { id: 'bandages', name: 'Bandáže', price: 0, limit: 0, active: true },
  ],
  // who may sell: everyone in the roster, or by rank / department / person (a super admin always)
  access: { everyone: true, minPositionId: '', departments: [], people: [] },
};
export const SALES_CATEGORY = 'sales';

export function createSales(h) {
  const nowIso = () => new Date().toISOString();
  const line = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const nameKey = (name) => h.foldText(line(name, 80)).replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const money = (value) => `${Math.round(Number(value) || 0).toLocaleString('cs-CZ').replace(/ /g, ' ')} $`;
  const count = (n, one, few, many) => `${n} ${n === 1 ? one : n > 1 && n < 5 ? few : many}`;

  async function loadSettings(env) {
    const row = await env.DB.prepare('SELECT value FROM bot_config WHERE key = ?1').bind(SETTINGS_KEY).first().catch(() => null);
    let stored = {};
    try { stored = JSON.parse(row?.value || '{}') || {}; } catch { stored = {}; }
    const products = Array.isArray(stored.products) && stored.products.length ? stored.products : DEFAULT_SETTINGS.products;
    const access = { ...DEFAULT_SETTINGS.access, ...(stored.access || {}) };
    return {
      products: products.map((p) => ({ id: String(p.id), name: String(p.name || ''), price: Math.max(0, Math.round(Number(p.price) || 0)), limit: Math.max(0, Math.round(Number(p.limit) || 0)), active: p.active !== false })),
      access: { everyone: access.everyone !== false, minPositionId: String(access.minPositionId || ''), departments: (access.departments || []).map(String), people: (access.people || []).map(String) },
    };
  }

  async function canSell(env, session, settings = null) {
    if (h.isSuperAdmin(session)) return true;
    const member = await env.DB.prepare('SELECT tag FROM roster_members WHERE discord_id = ?1 AND active = 1').bind(String(session.sub)).first();
    if (!member) return false;
    const { access } = settings || await loadSettings(env);
    if (access.everyone) return true;
    if (access.people.includes(String(session.sub))) return true;
    if (access.departments.length) {
      const { results } = await env.DB.prepare('SELECT department_id FROM roster_member_departments WHERE discord_id = ?1').bind(String(session.sub)).all();
      if ((results || []).some((row) => access.departments.includes(String(row.department_id)))) return true;
    }
    if (access.minPositionId && member.tag) {
      const positions = await h.loadRosterPositions(env);
      const min = positions.find((p) => p.id === access.minPositionId);
      const orders = positions.filter((p) => p.tag === member.tag).map((p) => Number(p.sort_order));
      if (min && orders.length && Math.min(...orders) <= Number(min.sort_order)) return true;
    }
    return false;
  }

  async function sellerName(env, session) {
    const member = await env.DB.prepare('SELECT tag, number, full_name FROM roster_members WHERE discord_id = ?1').bind(String(session.sub)).first();
    return member ? `${member.tag ? `${member.tag}-${member.number} ` : ''}${member.full_name}` : (session.displayName || '');
  }

  // what the buyer already bought today (per product) and whether they may buy at all
  async function buyerToday(env, name, birth, day) {
    const key = `${nameKey(name)}|${birth}`;
    const [{ results: bought }, { results: blocks }] = await Promise.all([
      env.DB.prepare('SELECT product_id, SUM(qty) AS qty FROM sales WHERE buyer_key = ?1 AND sold_on = ?2 AND cancelled_at IS NULL GROUP BY product_id').bind(key, day).all(),
      env.DB.prepare('SELECT buyer_birth, reason FROM sales_blocks WHERE name_key = ?1 AND removed_at IS NULL').bind(nameKey(name)).all(),
    ]);
    const block = (blocks || []).find((row) => !row.buyer_birth || row.buyer_birth === birth) || null;
    return { key, bought: Object.fromEntries((bought || []).map((row) => [row.product_id, Number(row.qty) || 0])), blocked: block ? { reason: block.reason || '' } : null };
  }

  // the day's takings as one Finance income row (re-counted after every sale / cancel)
  async function syncFinance(env, session, day) {
    const sum = await env.DB.prepare('SELECT COALESCE(SUM(total), 0) AS total, COUNT(*) AS n FROM sales WHERE sold_on = ?1 AND cancelled_at IS NULL').bind(day).first();
    const recordId = `sales:${day}`;
    const row = await env.DB.prepare('SELECT id FROM expenses WHERE record_id = ?1').bind(recordId).first();
    const total = Number(sum?.total) || 0;
    if (!total) { if (row) await env.DB.prepare('DELETE FROM expenses WHERE id = ?1').bind(row.id).run(); return; }
    const note = `Prodej léků a bandáží – ${count(Number(sum.n) || 0, 'prodej', 'prodeje', 'prodejů')} (zapisuje se samo z Prodejů)`;
    const at = nowIso();
    if (row) await env.DB.prepare('UPDATE expenses SET amount = ?2, note = ?3, updated_at = ?4, updated_by_name = ?5 WHERE id = ?1').bind(row.id, total, note, at, session.displayName || null).run();
    else await env.DB.prepare(`INSERT INTO expenses (id, spent_on, amount, category, recipient_kind, recipient_id, recipient_name, note, created_by_id, created_by_name, created_at, updated_by_name, updated_at, direction, record_id)
      VALUES (?1, ?2, ?3, ?4, 'none', NULL, NULL, ?5, ?6, ?7, ?8, ?7, ?8, 'in', ?9)`).bind(crypto.randomUUID(), day, total, SALES_CATEGORY, note, String(session.sub), session.displayName || null, at, recordId).run();
  }

  const saleView = (row, session, admin) => {
    const age = Date.now() - Date.parse(row.created_at);
    return {
      id: row.id, buyerName: row.buyer_name, buyerBirth: row.buyer_birth, productId: row.product_id, productName: row.product_name, qty: row.qty, unitPrice: row.unit_price, total: row.total,
      soldOn: row.sold_on, sellerId: row.seller_id, sellerName: row.seller_name || '', createdAt: row.created_at,
      cancelledAt: row.cancelled_at || null, cancelledBy: row.cancelled_by_name || '', cancelReason: row.cancel_reason || '',
      canCancel: !row.cancelled_at && (admin || (String(row.seller_id) === String(session.sub) && age < CANCEL_MINUTES * 60e3)),
    };
  };

  async function route(request, env, session, url) {
    const path = url.pathname;
    if (!path.startsWith('/api/sales') && !path.startsWith('/api/admin/sales')) return null;
    if (!env.DB) return h.json({ ok: false, error: 'Úložiště zatím není na serveru nastavené.' }, 503);
    const method = request.method;
    const input = method === 'GET' ? {} : await request.json().catch(() => ({}));
    const admin = h.isAdmin(session);
    const today = h.pragueDate();
    const settings = await loadSettings(env);

    // ---------- selling ----------
    if (path === '/api/sales' && method === 'GET') {
      const allowed = await canSell(env, session, settings);
      if (!allowed && !admin) return h.json({ ok: false, error: 'Prodávat smí jen určení zaměstnanci.' }, 403);
      const { results } = await env.DB.prepare('SELECT * FROM sales WHERE seller_id = ?1 AND sold_on = ?2 ORDER BY created_at DESC LIMIT 100').bind(String(session.sub), today).all();
      return h.json({
        ok: true, canSell: allowed, canManage: admin, today, cancelMinutes: CANCEL_MINUTES,
        products: settings.products.filter((p) => p.active),
        mine: (results || []).map((row) => saleView(row, session, admin)),
      });
    }
    if (path === '/api/sales/buyer' && method === 'GET') {
      if (!(await canSell(env, session, settings)) && !admin) return h.json({ ok: false, error: 'Prodávat smí jen určení zaměstnanci.' }, 403);
      const name = line(url.searchParams.get('name'), 80);
      const birth = String(url.searchParams.get('birth') || '');
      // suggestions: earlier buyers first (distinct name + birth date), then patients from medical
      // reports — so the name is there even before the person's first purchase
      let buyers = [];
      if (name.length >= 2) {
        const [sold, treated] = await Promise.all([
          env.DB.prepare(`SELECT buyer_name, buyer_birth, MAX(created_at) AS last_at, COUNT(*) AS n FROM sales WHERE cancelled_at IS NULL AND buyer_key LIKE ?1
            GROUP BY buyer_key ORDER BY last_at DESC LIMIT 8`).bind(`%${nameKey(name)}%`).all(),
          env.DB.prepare(`SELECT patient_name, patient_birth, MAX(created_at) AS last_at FROM medical_records WHERE cancelled_at IS NULL AND patient_name LIKE ?1
            GROUP BY lower(trim(patient_name)), patient_birth ORDER BY last_at DESC LIMIT 20`).bind(`%${name}%`).all().catch(() => ({ results: [] })),
        ]);
        buyers = (sold.results || []).map((row) => ({ name: row.buyer_name, birth: row.buyer_birth, lastAt: row.last_at, count: row.n, source: 'sale' }));
        const seen = new Set(buyers.map((b) => `${nameKey(b.name)}|${b.birth}`));
        for (const row of treated.results || []) {
          const birth = h.isYmd(row.patient_birth) ? row.patient_birth : '';
          const key = `${nameKey(row.patient_name)}|${birth}`;
          // a patient without a birth date adds nothing when the same name is already offered
          if (seen.has(key) || (!birth && buyers.some((b) => nameKey(b.name) === nameKey(row.patient_name)))) continue;
          seen.add(key);
          buyers.push({ name: String(row.patient_name).trim(), birth, lastAt: row.last_at, count: 0, source: 'patient' });
        }
        buyers = buyers.slice(0, 8);
      }
      const status = name.length >= 2 && h.isYmd(birth) ? await buyerToday(env, name, birth, today) : null;
      return h.json({ ok: true, buyers, today: status ? { bought: status.bought, blocked: status.blocked } : null });
    }
    if (path === '/api/sales' && method === 'POST') {
      if (!(await canSell(env, session, settings))) return h.json({ ok: false, error: 'Prodávat smí jen určení zaměstnanci (nastavuje vedení).' }, 403);
      const buyerName = line(input.buyerName, 80);
      const buyerBirth = String(input.buyerBirth || '');
      if (nameKey(buyerName).length < 3) return h.json({ ok: false, error: 'Napiš jméno a příjmení kupujícího.' }, 400);
      if (!h.isYmd(buyerBirth) || buyerBirth > today || buyerBirth < '1900-01-01') return h.json({ ok: false, error: 'Vyplň datum narození kupujícího.' }, 400);
      const items = (Array.isArray(input.items) ? input.items : []).map((item) => ({ product: settings.products.find((p) => p.id === String(item?.productId) && p.active), qty: Math.round(Number(item?.qty) || 0) })).filter((item) => item.qty > 0);
      if (!items.length) return h.json({ ok: false, error: 'Vyber, co a kolik kupuje.' }, 400);
      if (items.some((item) => !item.product)) return h.json({ ok: false, error: 'Tenhle produkt se teď neprodává.' }, 400);
      if (new Set(items.map((item) => item.product.id)).size !== items.length) return h.json({ ok: false, error: 'Každý produkt jen jednou – uprav počet.' }, 400);
      const unpriced = items.find((item) => !item.product.price);
      if (unpriced) return h.json({ ok: false, error: `„${unpriced.product.name}“ zatím nemá nastavenou cenu – nastaví ji vedení ve Správě → Prodeje.` }, 400);
      const status = await buyerToday(env, buyerName, buyerBirth, today);
      if (status.blocked) return h.json({ ok: false, error: `Tomuhle člověku se neprodává${status.blocked.reason ? ` (${status.blocked.reason})` : ''}. Rozhodlo vedení.` }, 403);
      for (const { product, qty } of items) {
        const already = status.bought[product.id] || 0;
        if (product.limit && already + qty > product.limit) {
          const left = Math.max(0, product.limit - already);
          return h.json({ ok: false, error: `${product.name}: denní limit je ${product.limit} ks na osobu. Dnes už koupil/a ${already}, smí ještě ${left}.`, limit: { productId: product.id, left } }, 400);
        }
      }
      const at = nowIso();
      const seller = await sellerName(env, session);
      const rows = items.map(({ product, qty }) => ({ id: crypto.randomUUID(), product, qty, total: product.price * qty }));
      await env.DB.batch(rows.map((row) => env.DB.prepare(`INSERT INTO sales (id, buyer_name, buyer_birth, buyer_key, product_id, product_name, qty, unit_price, total, sold_on, seller_id, seller_name, created_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`).bind(row.id, buyerName, buyerBirth, status.key, row.product.id, row.product.name, row.qty, row.product.price, row.total, today, String(session.sub), seller, at)));
      await syncFinance(env, session, today);
      const total = rows.reduce((sum, row) => sum + row.total, 0);
      await h.logActivity(env, session, 'sale.create', `${buyerName}: ${rows.map((row) => `${row.qty}× ${row.product.name}`).join(', ')} (${money(total)})`, { ids: rows.map((row) => row.id) });
      return h.json({ ok: true, total, ids: rows.map((row) => row.id) });
    }
    if (path === '/api/sales/cancel' && method === 'POST') {
      const row = await env.DB.prepare('SELECT * FROM sales WHERE id = ?1').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Prodej nenalezen.' }, 404);
      if (!saleView(row, session, admin).canCancel) return h.json({ ok: false, error: row.cancelled_at ? 'Prodej už je zrušený.' : `Prodej může zrušit prodávající do ${CANCEL_MINUTES} minut, později jen vedení.` }, 403);
      await env.DB.prepare('UPDATE sales SET cancelled_at = ?2, cancelled_by_name = ?3, cancel_reason = ?4 WHERE id = ?1').bind(row.id, nowIso(), session.displayName || null, line(input.reason, 200) || null).run();
      await syncFinance(env, session, row.sold_on);
      await h.logActivity(env, session, 'sale.cancel', `${row.buyer_name}: ${row.qty}× ${row.product_name} (${money(row.total)})`, { id: row.id });
      return h.json({ ok: true });
    }

    // ---------- leadership ----------
    if (!path.startsWith('/api/admin/sales')) return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
    if (!admin) return h.json({ ok: false, error: 'Jen pro vedení.' }, 403);
    if (path === '/api/admin/sales' && method === 'GET') {
      const from = h.isYmd(url.searchParams.get('from')) ? url.searchParams.get('from') : h.addDaysYmd(today, -6);
      const to = h.isYmd(url.searchParams.get('to')) ? url.searchParams.get('to') : today;
      const [{ results: rows }, { results: blocks }, positions, { results: departments }, { results: people }] = await Promise.all([
        env.DB.prepare('SELECT * FROM sales WHERE sold_on >= ?1 AND sold_on <= ?2 ORDER BY created_at DESC LIMIT 2000').bind(from, to).all(),
        env.DB.prepare('SELECT * FROM sales_blocks WHERE removed_at IS NULL ORDER BY created_at DESC').all(),
        h.loadRosterPositions(env),
        env.DB.prepare('SELECT id, name FROM roster_departments ORDER BY sort_order ASC, name ASC').all(),
        env.DB.prepare('SELECT discord_id, tag, number, full_name FROM roster_members WHERE active = 1 ORDER BY full_name COLLATE NOCASE').all(),
      ]);
      const valid = (rows || []).filter((row) => !row.cancelled_at);
      const group = (pick, label) => [...valid.reduce((map, row) => {
        const key = pick(row);
        const entry = map.get(key) || { key, label: label(row), qty: 0, total: 0, sales: 0 };
        entry.qty += row.qty; entry.total += row.total; entry.sales += 1;
        return map.set(key, entry);
      }, new Map()).values()].sort((a, b) => b.total - a.total);
      return h.json({
        ok: true, from, to, canConfigure: h.isAdmin(session), settings,
        totals: { total: valid.reduce((s, r) => s + r.total, 0), qty: valid.reduce((s, r) => s + r.qty, 0), sales: valid.length, cancelled: (rows || []).length - valid.length },
        byDay: group((row) => row.sold_on, (row) => row.sold_on).sort((a, b) => a.key.localeCompare(b.key)),
        byProduct: group((row) => row.product_id, (row) => row.product_name),
        bySeller: group((row) => row.seller_id, (row) => row.seller_name || row.seller_id),
        topBuyers: group((row) => row.buyer_key, (row) => `${row.buyer_name} (nar. ${row.buyer_birth.split('-').reverse().map(Number).join('. ')})`).slice(0, 15),
        sales: (rows || []).map((row) => saleView(row, session, admin)),
        blocks: (blocks || []).map((row) => ({ id: row.id, buyerName: row.buyer_name, buyerBirth: row.buyer_birth || '', reason: row.reason || '', createdBy: row.created_by_name || '', createdAt: row.created_at })),
        positions: positions.map((p) => ({ id: p.id, name: p.name })), departments: departments || [],
        people: (people || []).map((row) => ({ id: String(row.discord_id), label: `${row.tag ? `${row.tag}-${row.number} ` : ''}${row.full_name}` })),
      });
    }
    if (path === '/api/admin/sales/blocks' && method === 'POST') {
      const buyerName = line(input.buyerName, 80);
      if (nameKey(buyerName).length < 3) return h.json({ ok: false, error: 'Napiš jméno.' }, 400);
      const birth = h.isYmd(String(input.buyerBirth || '')) ? input.buyerBirth : null;
      const id = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO sales_blocks (id, buyer_name, name_key, buyer_birth, reason, created_by_name, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
        .bind(id, buyerName, nameKey(buyerName), birth, line(input.reason, 300) || null, session.displayName || null, nowIso()).run();
      await h.logActivity(env, session, 'sale.block', `${buyerName}${birth ? ` (${birth})` : ''}${input.reason ? ` — ${line(input.reason, 300)}` : ''}`, { id });
      return h.json({ ok: true, id });
    }
    if (path === '/api/admin/sales/blocks' && method === 'DELETE') {
      const row = await env.DB.prepare('SELECT * FROM sales_blocks WHERE id = ?1 AND removed_at IS NULL').bind(String(input.id || '')).first();
      if (!row) return h.json({ ok: false, error: 'Zákaz nenalezen.' }, 404);
      await env.DB.prepare('UPDATE sales_blocks SET removed_at = ?2, removed_by_name = ?3 WHERE id = ?1').bind(row.id, nowIso(), session.displayName || null).run();
      await h.logActivity(env, session, 'sale.unblock', row.buyer_name, { id: row.id });
      return h.json({ ok: true });
    }
    if (path === '/api/admin/sales/settings' && method === 'POST') {
      if (!h.isAdmin(session)) return h.json({ ok: false, error: 'Ceny, limity a kdo prodává nastavuje vedení (admin).' }, 403);
      const products = (Array.isArray(input.products) ? input.products : []).slice(0, 20).map((p, i) => ({
        id: /^[a-z0-9-]{2,40}$/.test(String(p?.id || '')) ? String(p.id) : `product-${Date.now().toString(36)}-${i}`,
        name: line(p?.name, 60), price: Math.max(0, Math.round(Number(p?.price) || 0)), limit: Math.max(0, Math.round(Number(p?.limit) || 0)), active: p?.active !== false,
      })).filter((p) => p.name);
      if (!products.length) return h.json({ ok: false, error: 'Aspoň jeden produkt.' }, 400);
      const access = input.access && typeof input.access === 'object' ? input.access : {};
      const next = {
        products,
        access: {
          everyone: access.everyone === true, minPositionId: String(access.minPositionId || ''),
          departments: [...new Set((Array.isArray(access.departments) ? access.departments : []).map(String))].slice(0, 50),
          people: [...new Set((Array.isArray(access.people) ? access.people : []).map(String).filter((id) => /^\d{1,25}$/.test(id)))].slice(0, 200),
        },
      };
      await env.DB.prepare('INSERT INTO bot_config (key, value, updated_at, updated_by_name) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3, updated_by_name = ?4')
        .bind(SETTINGS_KEY, JSON.stringify(next), nowIso(), session.displayName || null).run();
      await h.logActivity(env, session, 'sale.settings', products.map((p) => `${p.name} ${money(p.price)}${p.limit ? `, max ${p.limit}/den` : ''}${p.active ? '' : ' (neprodává se)'}`).join(' · '), null);
      return h.json({ ok: true, settings: await loadSettings(env) });
    }
    return h.json({ ok: false, error: 'Neznámý požadavek.' }, 404);
  }

  return { route, canSell, loadSettings };
}
