CREATE TABLE IF NOT EXISTS brand_settings (
  id SERIAL PRIMARY KEY,
  station_name VARCHAR(160) NOT NULL,
  station_id VARCHAR(40) NOT NULL,
  station_pin VARCHAR(30) NOT NULL,
  client_name VARCHAR(160) NOT NULL,
  client_pin VARCHAR(30) NOT NULL,
  primary_color VARCHAR(20) DEFAULT '#1E3A8A',
  secondary_color VARCHAR(20) DEFAULT '#0284C7',
  accent_color VARCHAR(20) DEFAULT '#10B981',
  header_tint VARCHAR(20) DEFAULT '#1E293B',
  sidebar_style VARCHAR(40) DEFAULT 'Dark Blue',
  include_qr_header BOOLEAN DEFAULT TRUE,
  auto_embed_signatures BOOLEAN DEFAULT TRUE,
  display_credit_summary BOOLEAN DEFAULT TRUE,
  alert_threshold_liters NUMERIC(10,2) DEFAULT 15,
  variance_alert_percent NUMERIC(5,2) DEFAULT 1.0,
  signatory_name VARCHAR(120) DEFAULT 'Operations Director (James Mwangi)',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tanks (
  id VARCHAR(30) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  grade VARCHAR(60) NOT NULL,
  current_liters NUMERIC(12,2) NOT NULL,
  capacity_liters NUMERIC(12,2) NOT NULL,
  last_delivery VARCHAR(120),
  status VARCHAR(30) DEFAULT 'Active'
);

CREATE TABLE IF NOT EXISTS fleet_vehicles (
  plate VARCHAR(25) PRIMARY KEY,
  vehicle_type VARCHAR(80),
  driver_name VARCHAR(120),
  daily_limit_liters NUMERIC(10,2) DEFAULT 500,
  used_today_liters NUMERIC(10,2) DEFAULT 0,
  status VARCHAR(30) DEFAULT 'Active'
);

CREATE TABLE IF NOT EXISTS lpos (
  id VARCHAR(40) PRIMARY KEY,
  client_name VARCHAR(160) NOT NULL,
  kra_pin VARCHAR(30) NOT NULL,
  truck_plate VARCHAR(25) NOT NULL,
  driver_name VARCHAR(120) NOT NULL,
  grade VARCHAR(40) NOT NULL,
  authorized_liters NUMERIC(10,2) NOT NULL,
  rate NUMERIC(10,2) NOT NULL,
  total_value NUMERIC(12,2) NOT NULL,
  validity VARCHAR(120),
  status VARCHAR(50) DEFAULT 'Approved & Ready for Dispatch',
  route VARCHAR(160),
  created_at VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS fuel_entries (
  id VARCHAR(40) PRIMARY KEY,
  dispense_date VARCHAR(40) NOT NULL,
  dispense_time VARCHAR(30) NOT NULL,
  truck_plate VARCHAR(25) NOT NULL,
  driver_name VARCHAR(120) NOT NULL,
  pump VARCHAR(30) NOT NULL,
  grade VARCHAR(40) NOT NULL,
  liters NUMERIC(10,2) NOT NULL,
  rate NUMERIC(10,2) NOT NULL,
  contract_rate NUMERIC(10,2) NOT NULL,
  total_value NUMERIC(12,2) NOT NULL,
  lpo_number VARCHAR(40),
  invoice_number VARCHAR(60) NOT NULL,
  client_name VARCHAR(160) NOT NULL,
  kra_verified BOOLEAN DEFAULT TRUE,
  credit_note_number VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS deliveries (
  id VARCHAR(40) PRIMARY KEY,
  delivery_date VARCHAR(40) NOT NULL,
  invoice_ref VARCHAR(60) NOT NULL,
  supplier VARCHAR(120) NOT NULL,
  grade VARCHAR(40) NOT NULL,
  tank_id VARCHAR(30) REFERENCES tanks(id),
  invoice_liters NUMERIC(12,2) NOT NULL,
  opening_dip NUMERIC(12,2) NOT NULL,
  post_dip NUMERIC(12,2) NOT NULL,
  tank_rise NUMERIC(12,2) NOT NULL,
  variance NUMERIC(12,2) NOT NULL,
  variance_pct NUMERIC(6,2) NOT NULL,
  rate NUMERIC(10,2) NOT NULL,
  total_cost NUMERIC(14,2) NOT NULL,
  attachment VARCHAR(160),
  status VARCHAR(40) DEFAULT 'Reconciled'
);

CREATE TABLE IF NOT EXISTS disputes (
  id VARCHAR(40) PRIMARY KEY,
  date_raised VARCHAR(40) NOT NULL,
  client_name VARCHAR(160) NOT NULL,
  fuel_entry_id VARCHAR(40),
  invoice_ref VARCHAR(60),
  lpo_ref VARCHAR(40),
  truck_plate VARCHAR(25),
  liters NUMERIC(10,2),
  billed_rate NUMERIC(10,2),
  contract_rate NUMERIC(10,2),
  billed_amount NUMERIC(12,2),
  expected_amount NUMERIC(12,2),
  disputed_amount NUMERIC(12,2) NOT NULL,
  category VARCHAR(120),
  notes TEXT,
  attachment VARCHAR(140),
  status VARCHAR(40) DEFAULT 'Under Review',
  action_taken VARCHAR(80) DEFAULT 'Reviewing terms',
  etims_status VARCHAR(80) DEFAULT 'Pending Approval',
  credit_note_number VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS statement_entries (
  id SERIAL PRIMARY KEY,
  entry_date VARCHAR(40) NOT NULL,
  doc_ref VARCHAR(60) NOT NULL,
  lpo_ref VARCHAR(60),
  entry_type VARCHAR(40) NOT NULL,
  description VARCHAR(200) NOT NULL,
  debit NUMERIC(12,2) DEFAULT 0,
  credit NUMERIC(12,2) DEFAULT 0,
  balance NUMERIC(14,2) NOT NULL,
  status VARCHAR(40) DEFAULT 'Reconciled'
);
