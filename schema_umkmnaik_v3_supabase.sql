-- =====================================================================
-- UMKMNaik — Adaptive UMKM Management System
-- Database schema v3 (PostgreSQL 14+ / Supabase)
--
-- Konversi dari MySQL/MariaDB ke PostgreSQL dengan perubahan:
-- 1. UUID() -> gen_random_uuid()
-- 2. DATETIME -> TIMESTAMP / TIMESTAMPTZ
-- 3. ENUM -> CHECK constraints atau custom types
-- 4. AUTO_INCREMENT -> SERIAL / BIGSERIAL
-- 5. Trigger syntax yang berbeda
-- 6. Generated columns -> computed columns
-- 7. JSON handling
--
-- CATATAN PENTING:
-- - Supabase menggunakan timezone UTC secara default
-- - RLS (Row Level Security) harus dikonfigurasi terpisah untuk keamanan
-- - Extension yang diperlukan: uuid-ossp atau pgcrypto
-- =====================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop existing tables if recreating
-- DO $$ BEGIN
--   EXECUTE (SELECT 'DROP TABLE IF EXISTS ' || string_agg(tablename, ', ') || ' CASCADE;'
--            FROM pg_tables WHERE schemaname = 'public');
-- END $$;

-- ---------------------------------------------------------------------
-- CUSTOM TYPES (replacing MySQL ENUMs)
-- ---------------------------------------------------------------------
CREATE TYPE user_role_type AS ENUM ('owner', 'admin');
CREATE TYPE member_role_type AS ENUM ('owner', 'manager', 'staff');
CREATE TYPE auth_token_purpose AS ENUM ('password_reset', 'email_verify');
CREATE TYPE business_scale_type AS ENUM ('micro', 'small', 'medium');
CREATE TYPE product_kind_type AS ENUM ('goods', 'ingredient', 'service');
CREATE TYPE movement_type AS ENUM ('opening', 'production', 'adjustment', 'waste', 'other');
CREATE TYPE contact_type AS ENUM ('customer', 'supplier', 'both');
CREATE TYPE file_type AS ENUM ('xlsx', 'xls', 'csv');
CREATE TYPE import_status AS ENUM ('uploaded', 'mapped', 'validated', 'importing', 'completed', 'failed', 'cancelled');
CREATE TYPE number_format_type AS ENUM ('id', 'us');
CREATE TYPE import_target_field AS ENUM (
    'transaction_date', 'transaction_type', 'description', 'product_name', 'sku',
    'quantity', 'unit_price', 'subtotal', 'discount_amount', 'fee_amount',
    'payment_method', 'payment_status', 'due_date', 'expense_category',
    'customer_name', 'notes', 'source_reference', 'external_status'
);
CREATE TYPE mapping_detected_by AS ENUM ('auto', 'ai', 'template', 'user');
CREATE TYPE transaction_type AS ENUM ('sale', 'expense');
CREATE TYPE payment_method_type AS ENUM ('cash', 'transfer', 'qris', 'ewallet', 'other');
CREATE TYPE payment_status_type AS ENUM ('unpaid', 'partial', 'paid', 'refunded');
CREATE TYPE transaction_status_type AS ENUM ('pending', 'completed', 'cancelled', 'returned');
CREATE TYPE validation_status_type AS ENUM ('valid', 'warning', 'error');
CREATE TYPE duplicate_status_type AS ENUM ('new', 'possible', 'confirmed');
CREATE TYPE import_decision_type AS ENUM ('import', 'skip', 'update');
CREATE TYPE row_result_status AS ENUM ('pending', 'imported', 'updated', 'skipped', 'failed');
CREATE TYPE insight_type AS ENUM (
    'comprehensive', 'sales_performance', 'revenue_analysis', 'expense_analysis',
    'product_performance', 'business_trend', 'business_recommendation'
);
CREATE TYPE insight_status AS ENUM ('processing', 'completed', 'failed');
CREATE TYPE content_type AS ENUM (
    'caption', 'product_description', 'promo_copy', 'content_idea',
    'hashtag', 'content_calendar', 'call_to_action'
);
CREATE TYPE platform_type AS ENUM ('instagram', 'tiktok', 'facebook', 'whatsapp', 'marketplace', 'other');
CREATE TYPE message_role AS ENUM ('user', 'assistant');
CREATE TYPE input_mode_type AS ENUM ('text', 'voice');
CREATE TYPE message_intent AS ENUM ('record_transaction', 'question', 'other');
CREATE TYPE message_status AS ENUM ('processing', 'done', 'failed');
CREATE TYPE parsed_entry_status AS ENUM ('pending', 'confirmed', 'auto_confirmed', 'rejected', 'reverted', 'failed');
CREATE TYPE dataset_category AS ENUM (
    'regional_economy', 'market_demand', 'industry_trend', 'seasonal_event',
    'commodity_price', 'competitor', 'consumer_behavior', 'other'
);
CREATE TYPE granularity_type AS ENUM ('none', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly');
CREATE TYPE dataset_origin AS ENUM ('manual', 'file_upload', 'api');
CREATE TYPE notification_type AS ENUM (
    'low_stock', 'payment_due', 'ai_pending', 'import_done', 'import_failed', 'insight_ready', 'system'
);
CREATE TYPE audit_action AS ENUM ('create', 'update', 'delete', 'restore');
CREATE TYPE ai_feature_type AS ENUM (
    'insight', 'content', 'column_mapping', 'chat_record', 'chat_answer', 'speech_to_text'
);
CREATE TYPE usage_status_type AS ENUM ('success', 'failed', 'rate_limited');
CREATE TYPE adjustment_type AS ENUM ('correction', 'refund', 'return', 'other');

-- ---------------------------------------------------------------------
-- 1. AKUN, AUTENTIKASI, USAHA, ANGGOTA, SUMBER DATA
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name                VARCHAR(100)  NOT NULL,
    email               VARCHAR(255)  NOT NULL UNIQUE,
    password_hash       VARCHAR(255)  NOT NULL,
    phone               VARCHAR(20),
    avatar_url          TEXT,
    role                user_role_type NOT NULL DEFAULT 'owner',
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    email_verified_at   TIMESTAMPTZ   NULL,
    last_login_at       TIMESTAMPTZ   NULL,
    failed_login_count  SMALLINT      NOT NULL DEFAULT 0,
    locked_until        TIMESTAMPTZ   NULL,
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- Auto-update updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Token sekali pakai
CREATE TABLE auth_tokens (
    id          BIGSERIAL     PRIMARY KEY,
    user_id     UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose     auth_token_purpose NOT NULL,
    token_hash  CHAR(64)      NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ   NOT NULL,
    used_at     TIMESTAMPTZ   NULL,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_auth_tokens_user ON auth_tokens(user_id, purpose);

-- Sesi login per perangkat
CREATE TABLE user_sessions (
    id                  UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash  CHAR(64)     NOT NULL UNIQUE,
    user_agent          VARCHAR(255),
    ip_address          VARCHAR(45),
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_used_at        TIMESTAMPTZ  NULL,
    expires_at          TIMESTAMPTZ  NOT NULL,
    revoked_at          TIMESTAMPTZ  NULL
);

CREATE INDEX idx_sessions_user ON user_sessions(user_id, revoked_at, expires_at);

CREATE TABLE business_categories (
    id          SERIAL        PRIMARY KEY,
    name        VARCHAR(80)   NOT NULL UNIQUE,
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE
);

-- Profil usaha
CREATE TABLE businesses (
    id                      UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id                UUID              NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                    VARCHAR(150)      NOT NULL,
    business_category_id    INTEGER           NOT NULL REFERENCES business_categories(id) ON DELETE RESTRICT,
    description             TEXT,
    location                VARCHAR(150),
    region_code             VARCHAR(20),
    founded_year            SMALLINT,
    scale                   business_scale_type,
    target_customers        TEXT,
    main_products           TEXT,
    brand_tone              VARCHAR(40),
    ai_auto_confirm         BOOLEAN           NOT NULL DEFAULT TRUE,
    logo_url                TEXT,
    currency                CHAR(3)           NOT NULL DEFAULT 'IDR',
    timezone                VARCHAR(40)       NOT NULL DEFAULT 'Asia/Jakarta',
    setup_completed_at      TIMESTAMPTZ       NULL,
    is_active               BOOLEAN           NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMPTZ       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_businesses_year CHECK (founded_year IS NULL OR (founded_year BETWEEN 1900 AND 2100))
);

CREATE INDEX idx_businesses_owner ON businesses(owner_id);
CREATE INDEX idx_businesses_region ON businesses(region_code);

CREATE TRIGGER trg_businesses_updated_at BEFORE UPDATE ON businesses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Anggota usaha
CREATE TABLE business_members (
    business_id  UUID             NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    user_id      UUID             NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role         member_role_type NOT NULL DEFAULT 'staff',
    is_active    BOOLEAN          NOT NULL DEFAULT TRUE,
    invited_by   UUID             NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (business_id, user_id)
);

CREATE INDEX idx_members_user ON business_members(user_id);

-- Katalog skema pencatatan
CREATE TABLE data_source_types (
    code                  VARCHAR(30)  PRIMARY KEY,
    name                  VARCHAR(80)  NOT NULL,
    description           VARCHAR(255),
    supports_file_import  BOOLEAN      NOT NULL DEFAULT FALSE,
    auto_provision        BOOLEAN      NOT NULL DEFAULT FALSE,
    is_available          BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order            SMALLINT     NOT NULL DEFAULT 0
);

-- Sumber data milik usaha
CREATE TABLE business_data_sources (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id  UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name         VARCHAR(100) NOT NULL,
    source_type  VARCHAR(30)  NOT NULL REFERENCES data_source_types(code) ON DELETE RESTRICT ON UPDATE CASCADE,
    platform     VARCHAR(40),
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_sources_business_name UNIQUE (business_id, name)
);

CREATE UNIQUE INDEX uq_sources_id_business ON business_data_sources(id, business_id);
CREATE INDEX idx_sources_type ON business_data_sources(source_type);

CREATE TRIGGER trg_sources_updated_at BEFORE UPDATE ON business_data_sources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---------------------------------------------------------------------
-- 2. PRODUK, STOK, KONTAK
-- ---------------------------------------------------------------------
CREATE TABLE product_categories (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id  UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name         VARCHAR(80)  NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_product_categories UNIQUE (business_id, name)
);

-- Produk
CREATE TABLE products (
    id                   UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id          UUID            NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    product_category_id  UUID            NULL REFERENCES product_categories(id) ON DELETE SET NULL,
    name                 VARCHAR(150)    NOT NULL,
    sku                  VARCHAR(50)     NULL,
    product_kind         product_kind_type NOT NULL DEFAULT 'goods',
    unit                 VARCHAR(20)     DEFAULT 'pcs',
    selling_price        DECIMAL(15,2),
    cost_price           DECIMAL(15,2),
    track_stock          BOOLEAN         NOT NULL DEFAULT FALSE,
    min_stock            DECIMAL(14,3)   NULL,
    description          TEXT,
    highlights           TEXT,
    image_url            TEXT,
    is_active            BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_products_business_name UNIQUE (business_id, name),
    CONSTRAINT uq_products_business_sku UNIQUE (business_id, sku),
    CONSTRAINT chk_products_prices CHECK (
        (selling_price IS NULL OR selling_price >= 0) AND
        (cost_price IS NULL OR cost_price >= 0)
    ),
    CONSTRAINT chk_products_stock CHECK (
        (NOT track_stock OR product_kind <> 'service') AND
        (min_stock IS NULL OR min_stock >= 0)
    )
);

CREATE UNIQUE INDEX uq_products_id_business ON products(id, business_id);
CREATE INDEX idx_products_category ON products(product_category_id);

CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Ledger stok
CREATE TABLE stock_movements (
    id             UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id    UUID            NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    product_id     UUID            NOT NULL,
    movement_type  movement_type   NOT NULL,
    quantity_delta DECIMAL(14,3)   NOT NULL,
    unit_cost      DECIMAL(15,2)   NULL,
    reason         VARCHAR(255)    NULL,
    occurred_at    TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by     UUID            NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_stockmv_qty CHECK (
        quantity_delta <> 0 AND
        (movement_type NOT IN ('opening', 'production') OR quantity_delta > 0) AND
        (movement_type <> 'waste' OR quantity_delta < 0) AND
        (unit_cost IS NULL OR unit_cost >= 0)
    ),
    FOREIGN KEY (product_id, business_id) REFERENCES products(id, business_id) ON DELETE CASCADE
);

CREATE INDEX idx_stockmv_product ON stock_movements(business_id, product_id, occurred_at);

-- Kontak
CREATE TABLE contacts (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id   UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    contact_type  contact_type NOT NULL DEFAULT 'customer',
    name          VARCHAR(150) NOT NULL,
    phone         VARCHAR(20),
    email         VARCHAR(255),
    address       VARCHAR(255),
    notes         TEXT,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_contacts_id_business ON contacts(id, business_id);
CREATE INDEX idx_contacts_business_name ON contacts(business_id, name);

CREATE TRIGGER trg_contacts_updated_at BEFORE UPDATE ON contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---------------------------------------------------------------------
-- 3. IMPORT PIPELINE (bagian 1)
-- ---------------------------------------------------------------------
CREATE TABLE import_mapping_templates (
    id              UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id     UUID             NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name            VARCHAR(100)     NOT NULL,
    platform        VARCHAR(40),
    column_mapping  JSONB            NOT NULL,
    status_mapping  JSONB            NULL,
    date_format     VARCHAR(30)      NULL,
    number_format   number_format_type NOT NULL DEFAULT 'id',
    is_active       BOOLEAN          NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMPTZ      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_templates_business ON import_mapping_templates(business_id);

CREATE TRIGGER trg_templates_updated_at BEFORE UPDATE ON import_mapping_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Batch import
CREATE TABLE import_batches (
    id                       UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id              UUID            NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    data_source_id           UUID            NOT NULL,
    uploaded_by              UUID            NULL REFERENCES users(id) ON DELETE SET NULL,
    template_id              UUID            NULL REFERENCES import_mapping_templates(id) ON DELETE SET NULL,
    original_filename        VARCHAR(255)    NOT NULL,
    file_type                file_type       NOT NULL,
    file_size_bytes          INTEGER         NOT NULL,
    file_hash                CHAR(64)        NOT NULL,
    storage_path             VARCHAR(500)    NULL,
    sheet_name               VARCHAR(100),
    header_row               SMALLINT        NOT NULL DEFAULT 1,
    date_format              VARCHAR(30)     NULL,
    number_format            number_format_type NOT NULL DEFAULT 'id',
    status                   import_status   NOT NULL DEFAULT 'uploaded',
    total_rows               INTEGER         NOT NULL DEFAULT 0,
    valid_rows               INTEGER         NOT NULL DEFAULT 0,
    error_rows               INTEGER         NOT NULL DEFAULT 0,
    possible_duplicate_rows  INTEGER         NOT NULL DEFAULT 0,
    confirmed_duplicate_rows INTEGER         NOT NULL DEFAULT 0,
    imported_rows            INTEGER         NOT NULL DEFAULT 0,
    skipped_rows             INTEGER         NOT NULL DEFAULT 0,
    error_message            TEXT,
    created_at               TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    confirmed_at             TIMESTAMPTZ     NULL,
    started_at               TIMESTAMPTZ     NULL,
    completed_at             TIMESTAMPTZ     NULL,
    dead_marker              BIGINT          NOT NULL DEFAULT 0,
    FOREIGN KEY (data_source_id, business_id) REFERENCES business_data_sources(id, business_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_batches_active_file ON import_batches(business_id, file_hash, dead_marker);
CREATE INDEX idx_batches_business_created ON import_batches(business_id, created_at);
CREATE INDEX idx_batches_source ON import_batches(data_source_id);

-- Auto-calculate dead_marker for import_batches
CREATE OR REPLACE FUNCTION trg_batches_calc_marker()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status IN ('failed', 'cancelled') THEN
        NEW.dead_marker = EXTRACT(EPOCH FROM NEW.created_at)::BIGINT * 1000000;
    ELSE
        NEW.dead_marker = 0;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_batches_bi_marker BEFORE INSERT ON import_batches
    FOR EACH ROW EXECUTE FUNCTION trg_batches_calc_marker();

CREATE TRIGGER trg_batches_bu_marker BEFORE UPDATE ON import_batches
    FOR EACH ROW EXECUTE FUNCTION trg_batches_calc_marker();

CREATE TABLE import_mappings (
    id                    BIGSERIAL         PRIMARY KEY,
    import_batch_id       UUID              NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
    source_column         VARCHAR(255)      NOT NULL,
    source_column_index   SMALLINT          NOT NULL,
    target_field          import_target_field NULL,
    detected_by           mapping_detected_by NOT NULL DEFAULT 'auto',
    CONSTRAINT uq_mapping_column UNIQUE (import_batch_id, source_column_index),
    CONSTRAINT uq_mapping_target UNIQUE (import_batch_id, target_field)
);

-- ---------------------------------------------------------------------
-- 4. TRANSAKSI
-- ---------------------------------------------------------------------
CREATE TABLE expense_categories (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id  UUID         NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name         VARCHAR(80)  NOT NULL,
    icon         VARCHAR(50),
    color        VARCHAR(9),
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
    system_flag  SMALLINT     NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_expense_categories UNIQUE (business_id, name),
    CONSTRAINT uq_expense_categories_system UNIQUE (name, system_flag)
);

-- Auto-set system_flag for expense_categories
CREATE OR REPLACE FUNCTION trg_expense_cat_system_flag()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.business_id IS NULL THEN
        NEW.system_flag = 1;
    ELSE
        NEW.system_flag = NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_expense_cat_bi_flag BEFORE INSERT ON expense_categories
    FOR EACH ROW EXECUTE FUNCTION trg_expense_cat_system_flag();

CREATE TRIGGER trg_expense_cat_bu_flag BEFORE UPDATE ON expense_categories
    FOR EACH ROW EXECUTE FUNCTION trg_expense_cat_system_flag();

-- Transaksi
CREATE TABLE transactions (
    id                       UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id              UUID               NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    data_source_id           UUID               NOT NULL,
    import_batch_id          UUID               NULL REFERENCES import_batches(id) ON DELETE SET NULL,
    created_by               UUID               NULL REFERENCES users(id) ON DELETE SET NULL,
    updated_by               UUID               NULL REFERENCES users(id) ON DELETE SET NULL,
    deleted_by               UUID               NULL REFERENCES users(id) ON DELETE SET NULL,
    contact_id               UUID               NULL REFERENCES contacts(id) ON DELETE SET NULL,
    expense_category_id      UUID               NULL REFERENCES expense_categories(id) ON DELETE SET NULL,
    source_reference         VARCHAR(100)       NULL,
    fingerprint              CHAR(64)           NULL,
    transaction_date         TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    due_date                 DATE               NULL,
    transaction_type         transaction_type   NOT NULL,
    description              VARCHAR(255)       NOT NULL,
    subtotal                 DECIMAL(15,2)      NOT NULL,
    discount_amount          DECIMAL(15,2)      NOT NULL DEFAULT 0,
    fee_amount               DECIMAL(15,2)      NOT NULL DEFAULT 0,
    total_amount             DECIMAL(15,2)      NOT NULL,
    net_amount               DECIMAL(15,2)      NOT NULL,
    payment_method           payment_method_type NULL,
    payment_status           payment_status_type NOT NULL DEFAULT 'paid',
    transaction_status       transaction_status_type NOT NULL DEFAULT 'completed',
    external_status          VARCHAR(60)        NULL,
    notes                    TEXT,
    row_version              INTEGER            NOT NULL DEFAULT 1,
    created_at               TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at               TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at               TIMESTAMPTZ        NULL,
    deleted_marker           BIGINT             NOT NULL DEFAULT 0,
    CONSTRAINT chk_tx_amounts CHECK (
        subtotal > 0 AND
        discount_amount >= 0 AND
        discount_amount <= subtotal AND
        fee_amount >= 0
    ),
    FOREIGN KEY (data_source_id, business_id) REFERENCES business_data_sources(id, business_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_tx_id_business ON transactions(id, business_id);
CREATE UNIQUE INDEX uq_tx_source_ref ON transactions(business_id, data_source_id, source_reference, deleted_marker);
CREATE INDEX idx_tx_report ON transactions(business_id, transaction_status, transaction_type, transaction_date);
CREATE INDEX idx_tx_business_date ON transactions(business_id, transaction_date);
CREATE INDEX idx_tx_source_date ON transactions(business_id, data_source_id, transaction_date);
CREATE INDEX idx_tx_fingerprint ON transactions(business_id, fingerprint);
CREATE INDEX idx_tx_open_payment ON transactions(business_id, payment_status, due_date);
CREATE INDEX idx_tx_contact ON transactions(contact_id);
CREATE INDEX idx_tx_category ON transactions(expense_category_id);
CREATE INDEX idx_tx_batch ON transactions(import_batch_id);

CREATE TRIGGER trg_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Detail item transaksi
CREATE TABLE transaction_items (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id     UUID            NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    transaction_id  UUID            NOT NULL,
    product_id      UUID            NULL REFERENCES products(id) ON DELETE SET NULL,
    item_name       VARCHAR(150)    NOT NULL,
    quantity        DECIMAL(14,3)   NOT NULL,
    unit            VARCHAR(20),
    unit_price      DECIMAL(15,2)   NOT NULL,
    unit_cost       DECIMAL(15,2)   NULL,
    subtotal        DECIMAL(15,2)   NOT NULL,
    CONSTRAINT chk_items_values CHECK (
        quantity > 0 AND
        unit_price >= 0 AND
        (unit_cost IS NULL OR unit_cost >= 0)
    ),
    FOREIGN KEY (transaction_id, business_id) REFERENCES transactions(id, business_id) ON DELETE CASCADE
);

CREATE INDEX idx_items_tx ON transaction_items(transaction_id);
CREATE INDEX idx_items_product ON transaction_items(business_id, product_id);

-- Pembayaran / cicilan
CREATE TABLE transaction_payments (
    id              UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id     UUID                NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    transaction_id  UUID                NOT NULL,
    amount          DECIMAL(15,2)       NOT NULL,
    payment_method  payment_method_type NULL,
    paid_at         TIMESTAMPTZ         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes           VARCHAR(255),
    created_by      UUID                NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payments_amount CHECK (amount > 0),
    FOREIGN KEY (transaction_id, business_id) REFERENCES transactions(id, business_id) ON DELETE CASCADE
);

CREATE INDEX idx_payments_tx ON transaction_payments(transaction_id);
CREATE INDEX idx_payments_business_paid ON transaction_payments(business_id, paid_at);

-- Penyesuaian transaksi
CREATE TABLE transaction_adjustments (
    id               UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id      UUID              NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    transaction_id   UUID              NOT NULL,
    created_by       UUID              NULL REFERENCES users(id) ON DELETE SET NULL,
    adjustment_type  adjustment_type   NOT NULL,
    amount_delta     DECIMAL(15,2)     NOT NULL,
    reason           VARCHAR(255)      NOT NULL,
    adjustment_date  DATE              NOT NULL DEFAULT CURRENT_DATE,
    created_at       TIMESTAMPTZ       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_adj_delta CHECK (amount_delta <> 0),
    FOREIGN KEY (transaction_id, business_id) REFERENCES transactions(id, business_id) ON DELETE CASCADE
);

CREATE INDEX idx_adj_business_date ON transaction_adjustments(business_id, adjustment_date);
CREATE INDEX idx_adj_tx ON transaction_adjustments(transaction_id);

-- ---------------------------------------------------------------------
-- 3b. IMPORT PIPELINE (bagian 2)
-- ---------------------------------------------------------------------
CREATE TABLE import_rows (
    id                          BIGSERIAL            PRIMARY KEY,
    import_batch_id             UUID                 NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
    row_num                     INTEGER              NOT NULL,
    raw_data                    JSONB                NOT NULL,
    normalized_data             JSONB                NULL,
    validation_status           validation_status_type NOT NULL DEFAULT 'valid',
    errors                      JSONB                NULL,
    duplicate_status            duplicate_status_type NOT NULL DEFAULT 'new',
    duplicate_of_transaction_id UUID                 NULL REFERENCES transactions(id) ON DELETE SET NULL,
    decision                    import_decision_type NULL,
    result_status               row_result_status    NOT NULL DEFAULT 'pending',
    transaction_id              UUID                 NULL REFERENCES transactions(id) ON DELETE SET NULL,
    CONSTRAINT uq_rows_batch_row UNIQUE (import_batch_id, row_num)
);

CREATE INDEX idx_rows_validation ON import_rows(import_batch_id, validation_status);
CREATE INDEX idx_rows_duplicate ON import_rows(import_batch_id, duplicate_status);
CREATE INDEX idx_rows_tx ON import_rows(transaction_id);

-- ---------------------------------------------------------------------
-- 5. AI BUSINESS INSIGHT
-- ---------------------------------------------------------------------
CREATE TABLE ai_insights (
    id                   UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id          UUID            NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    requested_by         UUID            NULL REFERENCES users(id) ON DELETE SET NULL,
    insight_type         insight_type    NOT NULL DEFAULT 'comprehensive',
    period_start         DATE            NOT NULL,
    period_end           DATE            NOT NULL,
    compare_period_start DATE            NULL,
    compare_period_end   DATE            NULL,
    status               insight_status  NOT NULL DEFAULT 'processing',
    is_data_sufficient   BOOLEAN         NOT NULL DEFAULT TRUE,
    data_basis           JSONB           NULL,
    data_completeness    JSONB           NULL,
    summary              TEXT            NULL,
    findings             JSONB           NULL,
    risks                JSONB           NULL,
    recommendations      JSONB           NULL,
    limitations          TEXT            NULL,
    input_hash           CHAR(64)        NULL,
    llm_model            VARCHAR(80),
    prompt_version       VARCHAR(20)     NULL,
    error_message        TEXT,
    user_rating          SMALLINT        NULL,
    rating_comment       VARCHAR(500)    NULL,
    created_at           TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at         TIMESTAMPTZ     NULL,
    CONSTRAINT chk_insights_period CHECK (period_end >= period_start),
    CONSTRAINT chk_insights_rating CHECK (user_rating IS NULL OR user_rating BETWEEN 1 AND 5)
);

CREATE INDEX idx_insights_business_created ON ai_insights(business_id, created_at);
CREATE INDEX idx_insights_cache ON ai_insights(business_id, input_hash);

-- ---------------------------------------------------------------------
-- 6. AI CONTENT GENERATOR
-- ---------------------------------------------------------------------
CREATE TABLE ai_content_generations (
    id                      UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id             UUID          NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    created_by              UUID          NULL REFERENCES users(id) ON DELETE SET NULL,
    product_id              UUID          NULL REFERENCES products(id) ON DELETE SET NULL,
    parent_id               UUID          NULL REFERENCES ai_content_generations(id) ON DELETE SET NULL,
    content_type            content_type  NOT NULL DEFAULT 'caption',
    platform                platform_type NOT NULL DEFAULT 'instagram',
    tone                    VARCHAR(40),
    objective               VARCHAR(80),
    additional_instructions TEXT,
    input_context           JSONB         NULL,
    headline                VARCHAR(255)  NULL,
    generated_body          TEXT          NOT NULL,
    call_to_action          VARCHAR(255)  NULL,
    hashtags                JSONB         NULL,
    edited_body             TEXT          NULL,
    data_warnings           JSONB         NULL,
    is_saved                BOOLEAN       NOT NULL DEFAULT FALSE,
    user_rating             SMALLINT      NULL,
    llm_model               VARCHAR(80),
    prompt_version          VARCHAR(20)   NULL,
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_content_rating CHECK (user_rating IS NULL OR user_rating BETWEEN 1 AND 5)
);

CREATE INDEX idx_content_business_created ON ai_content_generations(business_id, created_at);
CREATE INDEX idx_content_product ON ai_content_generations(product_id);

CREATE TRIGGER trg_content_updated_at BEFORE UPDATE ON ai_content_generations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---------------------------------------------------------------------
-- 6b. CHAT AI & PENCATATAN OTOMATIS
-- ---------------------------------------------------------------------
CREATE TABLE ai_conversations (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id  UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        VARCHAR(150),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uq_conv_id_business ON ai_conversations(id, business_id);
CREATE INDEX idx_conv_business_user ON ai_conversations(business_id, user_id, updated_at);

CREATE TRIGGER trg_conversations_updated_at BEFORE UPDATE ON ai_conversations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE ai_messages (
    id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id         UUID            NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    conversation_id     UUID            NOT NULL,
    role                message_role    NOT NULL,
    input_mode          input_mode_type NOT NULL DEFAULT 'text',
    intent              message_intent  NULL,
    content             TEXT            NOT NULL,
    audio_url           TEXT,
    audio_duration_sec  SMALLINT,
    audio_expires_at    TIMESTAMPTZ     NULL,
    stt_model           VARCHAR(80),
    llm_model           VARCHAR(80),
    status              message_status  NOT NULL DEFAULT 'done',
    error_message       TEXT,
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id, business_id) REFERENCES ai_conversations(id, business_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_msg_id_business ON ai_messages(id, business_id);
CREATE INDEX idx_msg_conversation ON ai_messages(conversation_id, created_at);
CREATE INDEX idx_msg_audio_expiry ON ai_messages(audio_expires_at);

CREATE TABLE ai_parsed_entries (
    id                      UUID                   PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id             UUID                   NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    message_id              UUID                   NOT NULL,
    entry_index             SMALLINT               NOT NULL DEFAULT 0,
    transaction_type        transaction_type       NOT NULL,
    parsed_data             JSONB                  NOT NULL,
    confidence              DECIMAL(3,2)           NULL,
    assumptions             JSONB                  NULL,
    clarification_question  VARCHAR(255)           NULL,
    status                  parsed_entry_status    NOT NULL DEFAULT 'pending',
    transaction_id          UUID                   NULL REFERENCES transactions(id) ON DELETE SET NULL,
    resolved_at             TIMESTAMPTZ            NULL,
    created_at              TIMESTAMPTZ            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_parsed_message_idx UNIQUE (message_id, entry_index),
    CONSTRAINT chk_parsed_confidence CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
    FOREIGN KEY (message_id, business_id) REFERENCES ai_messages(id, business_id) ON DELETE CASCADE
);

CREATE INDEX idx_parsed_business_status ON ai_parsed_entries(business_id, status, created_at);
CREATE INDEX idx_parsed_tx ON ai_parsed_entries(transaction_id);

-- ---------------------------------------------------------------------
-- 6c. DATA SEKUNDER EKSTERNAL
-- ---------------------------------------------------------------------
CREATE TABLE external_datasets (
    id                 UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id        UUID               NULL REFERENCES businesses(id) ON DELETE CASCADE,
    title              VARCHAR(200)       NOT NULL,
    category           dataset_category   NOT NULL,
    description        TEXT,
    summary_text       TEXT               NULL,
    provider           VARCHAR(150),
    source_url         TEXT,
    region_code        VARCHAR(20)        NULL,
    region_name        VARCHAR(150)       NULL,
    granularity        granularity_type   NOT NULL DEFAULT 'none',
    coverage_start     DATE               NULL,
    coverage_end       DATE               NULL,
    origin             dataset_origin     NOT NULL DEFAULT 'manual',
    file_url           TEXT               NULL,
    is_ai_enabled      BOOLEAN            NOT NULL DEFAULT TRUE,
    is_active          BOOLEAN            NOT NULL DEFAULT TRUE,
    created_by         UUID               NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at         TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_refreshed_at  TIMESTAMPTZ        NULL,
    CONSTRAINT chk_extds_coverage CHECK (
        coverage_start IS NULL OR coverage_end IS NULL OR coverage_end >= coverage_start
    )
);

CREATE INDEX idx_extds_business ON external_datasets(business_id, category, is_active);
CREATE INDEX idx_extds_region ON external_datasets(region_code, category, is_active);

CREATE TRIGGER trg_datasets_updated_at BEFORE UPDATE ON external_datasets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE external_data_points (
    id             BIGSERIAL       PRIMARY KEY,
    dataset_id     UUID            NOT NULL REFERENCES external_datasets(id) ON DELETE CASCADE,
    metric_key     VARCHAR(80)     NOT NULL,
    metric_name    VARCHAR(150)    NOT NULL,
    dimension_key  VARCHAR(100)    NOT NULL DEFAULT '',
    period_start   DATE            NOT NULL,
    period_end     DATE            NULL,
    value_num      DECIMAL(20,4)   NULL,
    value_text     VARCHAR(255)    NULL,
    unit           VARCHAR(30),
    notes          VARCHAR(255),
    CONSTRAINT uq_extpoint UNIQUE (dataset_id, metric_key, dimension_key, period_start),
    CONSTRAINT chk_extpoint_value CHECK (value_num IS NOT NULL OR value_text IS NOT NULL)
);

CREATE INDEX idx_extpoint_period ON external_data_points(dataset_id, period_start);

CREATE TABLE ai_insight_datasets (
    insight_id  UUID  NOT NULL REFERENCES ai_insights(id) ON DELETE CASCADE,
    dataset_id  UUID  NOT NULL REFERENCES external_datasets(id) ON DELETE CASCADE,
    PRIMARY KEY (insight_id, dataset_id)
);

CREATE INDEX idx_insds_dataset ON ai_insight_datasets(dataset_id);

CREATE TABLE ai_message_datasets (
    message_id  UUID  NOT NULL REFERENCES ai_messages(id) ON DELETE CASCADE,
    dataset_id  UUID  NOT NULL REFERENCES external_datasets(id) ON DELETE CASCADE,
    PRIMARY KEY (message_id, dataset_id)
);

CREATE INDEX idx_msgds_dataset ON ai_message_datasets(dataset_id);

CREATE TABLE ai_usage_logs (
    id              BIGSERIAL          PRIMARY KEY,
    business_id     UUID               NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    user_id         UUID               NULL REFERENCES users(id) ON DELETE SET NULL,
    feature         ai_feature_type    NOT NULL,
    ref_id          UUID               NULL,
    llm_model       VARCHAR(80),
    prompt_tokens   INTEGER,
    output_tokens   INTEGER,
    latency_ms      INTEGER,
    estimated_cost  DECIMAL(12,6),
    status          usage_status_type  NOT NULL DEFAULT 'success',
    created_at      TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_usage_user_created ON ai_usage_logs(user_id, created_at);
CREATE INDEX idx_usage_business_created ON ai_usage_logs(business_id, created_at);

-- ---------------------------------------------------------------------
-- 6d. PLATFORM: NOTIFIKASI & AUDIT
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
    id           BIGSERIAL          PRIMARY KEY,
    business_id  UUID               NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    user_id      UUID               NULL REFERENCES users(id) ON DELETE CASCADE,
    type         notification_type  NOT NULL,
    title        VARCHAR(150)       NOT NULL,
    body         VARCHAR(500)       NULL,
    ref_type     VARCHAR(40)        NULL,
    ref_id       UUID               NULL,
    read_at      TIMESTAMPTZ        NULL,
    created_at   TIMESTAMPTZ        NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notif_inbox ON notifications(business_id, user_id, read_at, created_at);

CREATE TABLE audit_logs (
    id             BIGSERIAL      PRIMARY KEY,
    business_id    UUID           NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    actor_user_id  UUID           NULL REFERENCES users(id) ON DELETE SET NULL,
    entity         VARCHAR(40)    NOT NULL,
    entity_id      UUID           NOT NULL,
    action         audit_action   NOT NULL,
    changes        JSONB          NULL,
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_entity ON audit_logs(business_id, entity, entity_id, created_at);
CREATE INDEX idx_audit_business_created ON audit_logs(business_id, created_at);

-- ---------------------------------------------------------------------
-- 7. TRIGGER & PROSEDUR PENJAGA INTEGRITAS
-- ---------------------------------------------------------------------

-- Pemilik usaha otomatis menjadi anggota 'owner'
CREATE OR REPLACE FUNCTION trg_businesses_ai_func()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO business_members (business_id, user_id, role)
    VALUES (NEW.id, NEW.owner_id, 'owner');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_businesses_ai AFTER INSERT ON businesses
    FOR EACH ROW EXECUTE FUNCTION trg_businesses_ai_func();

-- Kategori produk harus milik usaha yang sama
CREATE OR REPLACE FUNCTION trg_products_check_category()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.product_category_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM product_categories
        WHERE id = NEW.product_category_id AND business_id = NEW.business_id
    ) THEN
        RAISE EXCEPTION 'Kategori produk bukan milik usaha ini';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_products_bi BEFORE INSERT ON products
    FOR EACH ROW EXECUTE FUNCTION trg_products_check_category();

CREATE TRIGGER trg_products_bu BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION trg_products_check_category();

-- Validasi referensi transaksi
CREATE OR REPLACE FUNCTION sp_assert_tx_refs(
    p_business UUID,
    p_type transaction_type,
    p_category UUID,
    p_contact UUID
)
RETURNS VOID AS $$
BEGIN
    IF p_category IS NOT NULL THEN
        IF p_type <> 'expense' THEN
            RAISE EXCEPTION 'Kategori pengeluaran hanya untuk transaksi pengeluaran';
        END IF;
        IF NOT EXISTS (
            SELECT 1 FROM expense_categories
            WHERE id = p_category AND (business_id IS NULL OR business_id = p_business)
        ) THEN
            RAISE EXCEPTION 'Kategori pengeluaran bukan milik usaha ini';
        END IF;
    END IF;
    IF p_contact IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM contacts WHERE id = p_contact AND business_id = p_business
    ) THEN
        RAISE EXCEPTION 'Kontak bukan milik usaha ini';
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION trg_tx_check_refs()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM sp_assert_tx_refs(NEW.business_id, NEW.transaction_type, NEW.expense_category_id, NEW.contact_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tx_bi BEFORE INSERT ON transactions
    FOR EACH ROW EXECUTE FUNCTION trg_tx_check_refs();

-- Auto-calculate computed fields on INSERT
CREATE OR REPLACE FUNCTION trg_tx_insert_calc()
RETURNS TRIGGER AS $$
BEGIN
    NEW.total_amount = NEW.subtotal - NEW.discount_amount;
    NEW.net_amount = NEW.subtotal - NEW.discount_amount - NEW.fee_amount;
    -- Set deleted_marker
    IF NEW.deleted_at IS NOT NULL THEN
        NEW.deleted_marker = EXTRACT(EPOCH FROM NEW.deleted_at)::BIGINT * 1000000;
    ELSE
        NEW.deleted_marker = 0;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tx_bi_calc BEFORE INSERT ON transactions
    FOR EACH ROW EXECUTE FUNCTION trg_tx_insert_calc();

-- Update row_version
CREATE OR REPLACE FUNCTION trg_tx_update_version()
RETURNS TRIGGER AS $$
BEGIN
    NEW.row_version = OLD.row_version + 1;
    NEW.total_amount = NEW.subtotal - NEW.discount_amount;
    NEW.net_amount = NEW.subtotal - NEW.discount_amount - NEW.fee_amount;
    -- Update deleted_marker
    IF NEW.deleted_at IS NOT NULL THEN
        NEW.deleted_marker = EXTRACT(EPOCH FROM NEW.deleted_at)::BIGINT * 1000000;
    ELSE
        NEW.deleted_marker = 0;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Consolidated BEFORE UPDATE trigger untuk transactions
CREATE OR REPLACE FUNCTION trg_tx_before_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Validate refs
    PERFORM sp_assert_tx_refs(NEW.business_id, NEW.transaction_type, NEW.expense_category_id, NEW.contact_id);
    
    -- Update version
    NEW.row_version = OLD.row_version + 1;
    
    -- Calculate amounts
    NEW.total_amount = NEW.subtotal - NEW.discount_amount;
    NEW.net_amount = NEW.subtotal - NEW.discount_amount - NEW.fee_amount;
    
    -- Update deleted_marker
    IF NEW.deleted_at IS NOT NULL THEN
        NEW.deleted_marker = EXTRACT(EPOCH FROM NEW.deleted_at)::BIGINT * 1000000;
    ELSE
        NEW.deleted_marker = 0;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tx_bu BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION trg_tx_before_update();

-- Audit log untuk perubahan transaksi
CREATE OR REPLACE FUNCTION trg_tx_audit()
RETURNS TRIGGER AS $$
DECLARE
    audit_action_type audit_action;
    actor_id UUID;
BEGIN
    IF OLD.subtotal IS DISTINCT FROM NEW.subtotal OR
       OLD.discount_amount IS DISTINCT FROM NEW.discount_amount OR
       OLD.fee_amount IS DISTINCT FROM NEW.fee_amount OR
       OLD.transaction_status IS DISTINCT FROM NEW.transaction_status OR
       OLD.transaction_type IS DISTINCT FROM NEW.transaction_type OR
       OLD.transaction_date IS DISTINCT FROM NEW.transaction_date OR
       OLD.payment_status IS DISTINCT FROM NEW.payment_status OR
       OLD.description IS DISTINCT FROM NEW.description OR
       OLD.deleted_at IS DISTINCT FROM NEW.deleted_at
    THEN
        IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
            audit_action_type = 'delete';
            actor_id = NEW.deleted_by;
        ELSIF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
            audit_action_type = 'restore';
            actor_id = NEW.updated_by;
        ELSE
            audit_action_type = 'update';
            actor_id = NEW.updated_by;
        END IF;
        
        INSERT INTO audit_logs (business_id, actor_user_id, entity, entity_id, action, changes)
        VALUES (
            NEW.business_id,
            actor_id,
            'transaction',
            NEW.id,
            audit_action_type,
            jsonb_build_object(
                'before', jsonb_build_object(
                    'date', OLD.transaction_date,
                    'type', OLD.transaction_type,
                    'description', OLD.description,
                    'subtotal', OLD.subtotal,
                    'discount', OLD.discount_amount,
                    'fee', OLD.fee_amount,
                    'status', OLD.transaction_status,
                    'payment_status', OLD.payment_status
                ),
                'after', jsonb_build_object(
                    'date', NEW.transaction_date,
                    'type', NEW.transaction_type,
                    'description', NEW.description,
                    'subtotal', NEW.subtotal,
                    'discount', NEW.discount_amount,
                    'fee', NEW.fee_amount,
                    'status', NEW.transaction_status,
                    'payment_status', NEW.payment_status
                )
            )
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tx_au AFTER UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION trg_tx_audit();

-- Produk pada item harus milik usaha yang sama + auto-calculate subtotal
CREATE OR REPLACE FUNCTION trg_items_before_insert_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Check product ownership
    IF NEW.product_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM products WHERE id = NEW.product_id AND business_id = NEW.business_id
    ) THEN
        RAISE EXCEPTION 'Produk bukan milik usaha ini';
    END IF;
    
    -- Calculate subtotal
    NEW.subtotal = ROUND(NEW.quantity * NEW.unit_price, 2);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_items_bi BEFORE INSERT ON transaction_items
    FOR EACH ROW EXECUTE FUNCTION trg_items_before_insert_update();

CREATE TRIGGER trg_items_bu BEFORE UPDATE ON transaction_items
    FOR EACH ROW EXECUTE FUNCTION trg_items_before_insert_update();

-- Update payment_status berdasarkan cicilan
CREATE OR REPLACE FUNCTION sp_refresh_payment_status(p_tx UUID)
RETURNS VOID AS $$
DECLARE
    v_total DECIMAL(15,2);
    v_paid DECIMAL(15,2);
BEGIN
    SELECT total_amount INTO v_total FROM transactions WHERE id = p_tx;
    SELECT COALESCE(SUM(amount), 0) INTO v_paid FROM transaction_payments WHERE transaction_id = p_tx;
    
    UPDATE transactions
    SET payment_status = CASE
        WHEN v_paid >= v_total THEN 'paid'::payment_status_type
        WHEN v_paid > 0 THEN 'partial'::payment_status_type
        ELSE 'unpaid'::payment_status_type
    END
    WHERE id = p_tx AND payment_status <> 'refunded';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION trg_payments_refresh_status()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM sp_refresh_payment_status(OLD.transaction_id);
        RETURN OLD;
    ELSE
        PERFORM sp_refresh_payment_status(NEW.transaction_id);
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_payments_ai AFTER INSERT ON transaction_payments
    FOR EACH ROW EXECUTE FUNCTION trg_payments_refresh_status();

CREATE TRIGGER trg_payments_ad AFTER DELETE ON transaction_payments
    FOR EACH ROW EXECUTE FUNCTION trg_payments_refresh_status();

-- ---------------------------------------------------------------------
-- 8. VIEW — PERHITUNGAN KEUANGAN & STOK
-- ---------------------------------------------------------------------

CREATE OR REPLACE VIEW v_financial_entries AS
SELECT
    t.business_id,
    t.data_source_id,
    DATE(t.transaction_date) AS entry_date,
    t.transaction_type::TEXT AS entry_type,
    t.total_amount AS amount,
    CASE WHEN t.transaction_type = 'sale' THEN t.fee_amount ELSE 0 END AS platform_fee,
    1 AS is_transaction,
    t.id AS transaction_id
FROM transactions t
WHERE t.deleted_at IS NULL AND t.transaction_status = 'completed'

UNION ALL

SELECT
    a.business_id,
    t.data_source_id,
    a.adjustment_date,
    CASE WHEN t.transaction_type = 'sale' THEN 'sale_adjustment' ELSE 'expense_adjustment' END,
    a.amount_delta,
    0,
    0,
    a.transaction_id
FROM transaction_adjustments a
JOIN transactions t ON t.id = a.transaction_id AND t.business_id = a.business_id
WHERE t.deleted_at IS NULL AND t.transaction_status = 'completed';

CREATE OR REPLACE VIEW v_daily_summary AS
SELECT
    business_id,
    entry_date,
    SUM(CASE WHEN entry_type IN ('sale', 'sale_adjustment') THEN amount ELSE 0 END) AS sales_amount,
    SUM(CASE WHEN entry_type IN ('expense', 'expense_adjustment') THEN amount ELSE 0 END) AS expense_amount,
    SUM(platform_fee) AS platform_fee_amount,
    SUM(CASE WHEN entry_type = 'sale' THEN 1 ELSE 0 END) AS sale_count,
    SUM(CASE WHEN entry_type IN ('sale', 'sale_adjustment') THEN amount ELSE 0 END) -
    SUM(CASE WHEN entry_type IN ('expense', 'expense_adjustment') THEN amount ELSE 0 END) -
    SUM(platform_fee) AS operating_surplus
FROM v_financial_entries
GROUP BY business_id, entry_date;

CREATE OR REPLACE VIEW v_monthly_summary AS
SELECT
    business_id,
    DATE_TRUNC('month', entry_date)::DATE AS month_start,
    SUM(sales_amount) AS sales_amount,
    SUM(expense_amount) AS expense_amount,
    SUM(platform_fee_amount) AS platform_fee_amount,
    SUM(sale_count) AS sale_count,
    SUM(operating_surplus) AS operating_surplus
FROM v_daily_summary
GROUP BY business_id, DATE_TRUNC('month', entry_date);

CREATE OR REPLACE VIEW v_expense_by_category AS
SELECT
    t.business_id,
    DATE(t.transaction_date) AS entry_date,
    t.expense_category_id,
    COALESCE(c.name, 'Tanpa kategori') AS category_name,
    SUM(t.total_amount) AS amount,
    COUNT(*) AS tx_count
FROM transactions t
LEFT JOIN expense_categories c ON c.id = t.expense_category_id
WHERE t.deleted_at IS NULL
  AND t.transaction_status = 'completed'
  AND t.transaction_type = 'expense'
GROUP BY t.business_id, DATE(t.transaction_date), t.expense_category_id, c.name;

CREATE OR REPLACE VIEW v_sale_items AS
SELECT
    t.business_id,
    t.data_source_id,
    DATE(t.transaction_date) AS entry_date,
    i.product_id,
    i.item_name,
    i.quantity,
    i.subtotal AS gross_revenue,
    CASE WHEN t.subtotal > 0 THEN ROUND(i.subtotal * t.total_amount / t.subtotal, 2) ELSE i.subtotal END AS net_revenue,
    i.quantity * i.unit_cost AS item_cost,
    (i.unit_cost IS NOT NULL) AS has_cost
FROM transaction_items i
JOIN transactions t ON t.id = i.transaction_id
WHERE t.deleted_at IS NULL
  AND t.transaction_type = 'sale'
  AND t.transaction_status = 'completed';

CREATE OR REPLACE VIEW v_receivables AS
SELECT
    t.business_id,
    t.id AS transaction_id,
    t.contact_id,
    c.name AS contact_name,
    CASE WHEN t.transaction_type = 'sale' THEN 'receivable' ELSE 'payable' END AS direction,
    t.transaction_date,
    t.due_date,
    t.total_amount,
    COALESCE(p.paid, 0) AS paid_amount,
    t.total_amount - COALESCE(p.paid, 0) AS outstanding_amount,
    (t.due_date IS NOT NULL AND t.due_date < CURRENT_DATE) AS is_overdue
FROM transactions t
LEFT JOIN contacts c ON c.id = t.contact_id
LEFT JOIN (
    SELECT transaction_id, SUM(amount) AS paid
    FROM transaction_payments
    GROUP BY transaction_id
) p ON p.transaction_id = t.id
WHERE t.deleted_at IS NULL
  AND t.transaction_status = 'completed'
  AND t.payment_status IN ('unpaid', 'partial');

CREATE OR REPLACE VIEW v_stock_levels AS
SELECT
    p.business_id,
    p.id AS product_id,
    p.name,
    p.unit,
    p.min_stock,
    COALESCE(m.q, 0) AS ledger_qty,
    COALESCE(b.q, 0) AS purchased_qty,
    COALESCE(s.q, 0) AS sold_qty,
    COALESCE(m.q, 0) + COALESCE(b.q, 0) - COALESCE(s.q, 0) AS on_hand
FROM products p
LEFT JOIN (
    SELECT product_id, SUM(quantity_delta) AS q
    FROM stock_movements
    GROUP BY product_id
) m ON m.product_id = p.id
LEFT JOIN (
    SELECT i.product_id, SUM(i.quantity) AS q
    FROM transaction_items i
    JOIN transactions t ON t.id = i.transaction_id
    WHERE t.deleted_at IS NULL AND t.transaction_status = 'completed' AND t.transaction_type = 'expense'
    GROUP BY i.product_id
) b ON b.product_id = p.id
LEFT JOIN (
    SELECT i.product_id, SUM(i.quantity) AS q
    FROM transaction_items i
    JOIN transactions t ON t.id = i.transaction_id
    WHERE t.deleted_at IS NULL AND t.transaction_status = 'completed' AND t.transaction_type = 'sale'
    GROUP BY i.product_id
) s ON s.product_id = p.id
WHERE p.track_stock = TRUE;

CREATE OR REPLACE VIEW v_low_stock AS
SELECT business_id, product_id, name, unit, min_stock, on_hand
FROM v_stock_levels
WHERE min_stock IS NOT NULL AND on_hand <= min_stock;

CREATE OR REPLACE VIEW v_data_source_summary AS
SELECT
    s.id AS data_source_id,
    s.business_id,
    s.name,
    s.source_type,
    s.platform,
    s.is_active,
    MAX(b.completed_at) AS last_import_at,
    COALESCE(SUM(b.imported_rows), 0) AS imported_rows,
    COALESCE(SUM(b.error_rows), 0) AS failed_rows,
    COALESCE(SUM(b.possible_duplicate_rows), 0) AS possible_duplicate_rows,
    (SELECT MAX(t.created_at) FROM transactions t
     WHERE t.data_source_id = s.id AND t.deleted_at IS NULL) AS last_transaction_at
FROM business_data_sources s
LEFT JOIN import_batches b ON b.data_source_id = s.id AND b.status = 'completed'
GROUP BY s.id, s.business_id, s.name, s.source_type, s.platform, s.is_active;

CREATE OR REPLACE VIEW v_integrity_issues AS
SELECT t.business_id, 'items_sum_mismatch' AS issue, t.id::TEXT AS ref_id
FROM transactions t
JOIN (
    SELECT transaction_id, SUM(subtotal) AS s
    FROM transaction_items
    GROUP BY transaction_id
) x ON x.transaction_id = t.id
WHERE t.deleted_at IS NULL AND t.subtotal <> x.s

UNION ALL

SELECT t.business_id, 'overpaid', t.id::TEXT
FROM transactions t
JOIN (
    SELECT transaction_id, SUM(amount) AS p
    FROM transaction_payments
    GROUP BY transaction_id
) x ON x.transaction_id = t.id
WHERE t.deleted_at IS NULL AND x.p > t.total_amount

UNION ALL

SELECT business_id, 'negative_stock', product_id::TEXT
FROM v_stock_levels
WHERE on_hand < 0;

-- ---------------------------------------------------------------------
-- 9. SEED DATA
-- ---------------------------------------------------------------------
INSERT INTO data_source_types (code, name, description, supports_file_import, auto_provision, is_available, sort_order) VALUES
    ('manual',          'Pencatatan Manual',       'Input langsung lewat form',                    FALSE, TRUE,  TRUE,  1),
    ('ai_input',        'Chat/Suara AI',           'Catat otomatis dari ucapan atau teks',         FALSE, TRUE,  TRUE,  2),
    ('spreadsheet',     'Excel / CSV',             'Impor file spreadsheet dengan mapping kolom',  TRUE,  FALSE, TRUE,  3),
    ('marketplace',     'Marketplace',             'Laporan Shopee, Tokopedia, dll',               TRUE,  FALSE, FALSE, 4),
    ('pos',             'Aplikasi Kasir (POS)',    'Integrasi/impor dari aplikasi kasir',          TRUE,  FALSE, FALSE, 5),
    ('payment_gateway', 'Payment Gateway',         'Webhook pembayaran digital',                   FALSE, FALSE, FALSE, 6),
    ('other',           'Lainnya',                 'Sumber lain',                                  FALSE, FALSE, FALSE, 7);

INSERT INTO business_categories (name) VALUES
    ('Kuliner'),
    ('Fashion'),
    ('Jasa'),
    ('Retail'),
    ('Kerajinan'),
    ('Pertanian & Perikanan'),
    ('Lainnya');

INSERT INTO expense_categories (business_id, name, icon) VALUES
    (NULL, 'Bahan Baku',         'package'),
    (NULL, 'Operasional',        'settings'),
    (NULL, 'Transportasi',       'truck'),
    (NULL, 'Gaji Karyawan',      'users'),
    (NULL, 'Sewa & Utilitas',    'home'),
    (NULL, 'Pemasaran',          'megaphone'),
    (NULL, 'Pajak & Perizinan',  'file-text'),
    (NULL, 'Lain-lain',          'more-horizontal');

-- =====================================================================
-- CATATAN PENTING UNTUK SUPABASE:
--
-- 1. Row Level Security (RLS) belum dikonfigurasi. Setelah menjalankan
--    schema ini, Anda HARUS mengaktifkan RLS dan membuat policies untuk
--    setiap tabel yang butuh proteksi.
--
-- 2. Supabase Auth Integration: Tabel users di sini terpisah dari
--    auth.users bawaan Supabase. Anda bisa:
--    a) Sinkronisasi dengan trigger, atau
--    b) Gunakan auth.users langsung dan ubah foreign keys
--
-- 3. Storage: Untuk file_url, audio_url, image_url, logo_url, dll,
--    gunakan Supabase Storage dan simpan path-nya di kolom tersebut.
--
-- 4. Realtime: Aktifkan Realtime untuk tabel yang perlu real-time updates.
--
-- 5. Functions: Beberapa prosedur bisa dijadikan Edge Functions untuk
--    logic yang lebih kompleks.
--
-- 6. Indexes: Sudah dibuat, tapi monitor performa dan tambahkan sesuai
--    query patterns aplikasi Anda.
--
-- =====================================================================
