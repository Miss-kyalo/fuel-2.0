CREATE TABLE IF NOT EXISTS station_security (
  id SERIAL PRIMARY KEY,
  owner_email VARCHAR(160) NOT NULL,
  temp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  password_updated BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_verified BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS etims_onboarding (
  id SERIAL PRIMARY KEY,
  taxpayer_pin VARCHAR(30) NOT NULL,
  branch_id VARCHAR(40) NOT NULL,
  integration_mode VARCHAR(20) NOT NULL DEFAULT 'VSCU',
  control_unit_serial VARCHAR(60),
  edge_controller_ip VARCHAR(60),
  protocol VARCHAR(80),
  kra_enrolled BOOLEAN NOT NULL DEFAULT FALSE,
  edge_paired BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS forecourt_pumps (
  id VARCHAR(30) PRIMARY KEY,
  label VARCHAR(100) NOT NULL,
  nozzle VARCHAR(40) NOT NULL,
  grade VARCHAR(40) NOT NULL,
  tank_id VARCHAR(30) REFERENCES tanks(id),
  status VARCHAR(60) NOT NULL DEFAULT 'Idle / Ready',
  dispensed_liters NUMERIC(10,2) NOT NULL DEFAULT 0,
  target_liters NUMERIC(10,2) NOT NULL DEFAULT 0,
  flow_rate_lpm NUMERIC(6,2) NOT NULL DEFAULT 0,
  total_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  truck_plate VARCHAR(25),
  client_name VARCHAR(160),
  lpo_ref VARCHAR(40),
  mpesa_ref VARCHAR(40)
);

ALTER TABLE tanks
  ADD COLUMN IF NOT EXISTS atg_probe_channel VARCHAR(40);

ALTER TABLE fleet_vehicles
  ADD COLUMN IF NOT EXISTS fuel_grade VARCHAR(40);

CREATE TABLE IF NOT EXISTS mpesa_callbacks (
  id SERIAL PRIMARY KEY,
  received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  mpesa_ref VARCHAR(40) NOT NULL,
  account_ref VARCHAR(60) NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  pump_nozzle VARCHAR(100),
  customer_label VARCHAR(120),
  match_status VARCHAR(60) NOT NULL,
  etims_status VARCHAR(40) NOT NULL DEFAULT 'Pending Match'
);

CREATE TABLE IF NOT EXISTS bank_reconciliations (
  id VARCHAR(30) PRIMARY KEY,
  txn_date VARCHAR(40) NOT NULL,
  bank_ref VARCHAR(60) NOT NULL,
  depositor_name VARCHAR(140) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  proposed_client VARCHAR(140),
  confidence SMALLINT NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  match_rule VARCHAR(120),
  receipt_status VARCHAR(80),
  approval_status VARCHAR(40) NOT NULL DEFAULT 'Pending Human Confirm'
);
