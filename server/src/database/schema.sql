DROP TABLE IF EXISTS stock_movements CASCADE;
DROP TABLE IF EXISTS production_logs CASCADE;
DROP TABLE IF EXISTS pcb_components CASCADE;
DROP TABLE IF EXISTS procurement_alerts CASCADE;
DROP TABLE IF EXISTS pcbs CASCADE;
DROP TABLE IF EXISTS components CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE components (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  part_number TEXT,
  description TEXT,
  current_stock NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
  monthly_required NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (monthly_required >= 0),
  reorder_threshold NUMERIC(5, 2) NOT NULL DEFAULT 20 CHECK (reorder_threshold >= 0 AND reorder_threshold <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pcbs (
  id BIGSERIAL PRIMARY KEY,
  part_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pcb_components (
  id BIGSERIAL PRIMARY KEY,
  pcb_id BIGINT NOT NULL REFERENCES pcbs(id) ON DELETE CASCADE,
  component_id BIGINT NOT NULL REFERENCES components(id) ON DELETE RESTRICT,
  quantity_required NUMERIC(14, 2) NOT NULL CHECK (quantity_required > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (pcb_id, component_id)
);

CREATE TABLE production_logs (
  id BIGSERIAL PRIMARY KEY,
  pcb_id BIGINT NOT NULL REFERENCES pcbs(id) ON DELETE RESTRICT,
  quantity BIGINT NOT NULL CHECK (quantity > 0),
  source TEXT NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'IMPORT')),
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE stock_movements (
  id BIGSERIAL PRIMARY KEY,
  component_id BIGINT NOT NULL REFERENCES components(id) ON DELETE RESTRICT,
  quantity_change NUMERIC(14, 2) NOT NULL,
  balance_after NUMERIC(14, 2) NOT NULL CHECK (balance_after >= 0),
  movement_type TEXT NOT NULL CHECK (
    movement_type IN ('PRODUCTION_CONSUMPTION', 'MANUAL_ADJUSTMENT', 'IMPORT_ADJUSTMENT')
  ),
  reason TEXT NOT NULL,
  reference_type TEXT,
  reference_id BIGINT,
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE procurement_alerts (
  id BIGSERIAL PRIMARY KEY,
  component_id BIGINT NOT NULL REFERENCES components(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'RESOLVED')),
  message TEXT NOT NULL,
  triggered_stock NUMERIC(14, 2) NOT NULL,
  threshold_stock NUMERIC(14, 2) NOT NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (component_id, status)
);

CREATE INDEX idx_pcbs_part_code ON pcbs(part_code);
CREATE INDEX idx_pcb_components_pcb_id ON pcb_components(pcb_id);
CREATE INDEX idx_pcb_components_component_id ON pcb_components(component_id);
CREATE INDEX idx_production_logs_created_at ON production_logs(created_at DESC);
CREATE INDEX idx_stock_movements_component_id ON stock_movements(component_id);
CREATE INDEX idx_stock_movements_created_at ON stock_movements(created_at DESC);
CREATE INDEX idx_procurement_alerts_component_status ON procurement_alerts(component_id, status);
