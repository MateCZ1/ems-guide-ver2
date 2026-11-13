-- Prodej léků na bolest a bandáží: každý prodej se zapíše (kdo koupil, co, kolik),
-- denní limit na osobu (jméno + datum narození) hlídá server; tržba za den jde
-- jedním řádkem do Financí (expenses.record_id = 'sales:<den>').
CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  buyer_name TEXT NOT NULL,
  buyer_birth TEXT NOT NULL,           -- YYYY-MM-DD
  buyer_key TEXT NOT NULL,             -- jméno (malými, bez diakritiky a mezer navíc) | datum narození
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,          -- snapshot
  qty INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,         -- snapshot ($)
  total INTEGER NOT NULL,
  sold_on TEXT NOT NULL,               -- YYYY-MM-DD (Praha) — limit se nuluje o půlnoci
  seller_id TEXT NOT NULL,
  seller_name TEXT,
  created_at TEXT NOT NULL,
  cancelled_at TEXT,
  cancelled_by_name TEXT,
  cancel_reason TEXT
);
CREATE INDEX idx_sales_buyer_day ON sales (buyer_key, sold_on);
CREATE INDEX idx_sales_day ON sales (sold_on);
CREATE INDEX idx_sales_seller ON sales (seller_id, created_at);

-- komu se neprodává (vedení); bez data narození platí pro všechny se stejným jménem
CREATE TABLE sales_blocks (
  id TEXT PRIMARY KEY,
  buyer_name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  buyer_birth TEXT,
  reason TEXT,
  created_by_name TEXT,
  created_at TEXT NOT NULL,
  removed_at TEXT,
  removed_by_name TEXT
);
CREATE INDEX idx_sales_blocks_name ON sales_blocks (name_key);
