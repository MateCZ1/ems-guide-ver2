// Čísla dokladů (PREFIX-RRRR-NNN). Bere se nejvyšší existující číslo, ne počet
// záznamů: smazané doklady nechávají mezery a počet + 1 by trefil existující číslo.
export async function nextDocNumber(env, table, prefix) {
  const last = await env.DB.prepare(`SELECT MAX(CAST(substr(number, ?2) AS INTEGER)) AS n FROM ${table} WHERE number LIKE ?1`).bind(`${prefix}%`, prefix.length + 1).first();
  return `${prefix}${String((last?.n || 0) + 1).padStart(3, '0')}`;
}
