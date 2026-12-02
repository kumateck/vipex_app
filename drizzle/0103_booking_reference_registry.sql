CREATE TABLE booking_reference_settings (
  id smallint PRIMARY KEY CONSTRAINT booking_reference_settings_singleton CHECK (id = 1),
  enabled boolean NOT NULL DEFAULT false,
  activated_at timestamptz,
  CONSTRAINT booking_reference_settings_activation CHECK (NOT enabled OR activated_at IS NOT NULL)
);
--> statement-breakpoint
INSERT INTO booking_reference_settings (id, enabled) VALUES (1, false);
--> statement-breakpoint
CREATE TABLE booking_location_prefixes (
  prefix varchar(3) PRIMARY KEY CONSTRAINT booking_location_prefix_format CHECK (prefix ~ '^[A-Z]{3}$'),
  company_id varchar(25) NOT NULL REFERENCES companies(id),
  branch_id varchar(25) NOT NULL REFERENCES branches(id),
  location_id varchar(25) NOT NULL REFERENCES locations(id),
  approved_by varchar(25) NOT NULL,
  approved_at timestamptz NOT NULL DEFAULT now(),
  retired_at timestamptz,
  retired_by varchar(25)
);
--> statement-breakpoint
CREATE UNIQUE INDEX booking_location_prefix_active_uq ON booking_location_prefixes(location_id) WHERE retired_at IS NULL;
--> statement-breakpoint
CREATE TABLE booking_references (
  code text PRIMARY KEY CONSTRAINT booking_reference_normalized CHECK (
    code <> '' AND code = upper(regexp_replace(code, '[[:space:]]+', '', 'g'))
  ),
  format_version smallint NOT NULL,
  parcel_id varchar(25) UNIQUE,
  company_id varchar(25) REFERENCES companies(id),
  origin_branch_id varchar(25) REFERENCES branches(id),
  origin_location_id varchar(25) REFERENCES locations(id),
  prefix varchar(3) REFERENCES booking_location_prefixes(prefix),
  issued_at timestamptz,
  claimed boolean NOT NULL DEFAULT false,
  CONSTRAINT booking_reference_version_data CHECK (
    (format_version = 1 AND parcel_id IS NULL AND company_id IS NULL AND origin_branch_id IS NULL
      AND origin_location_id IS NULL AND prefix IS NULL)
    OR
    (format_version = 2 AND parcel_id IS NOT NULL AND company_id IS NOT NULL AND origin_branch_id IS NOT NULL
      AND origin_location_id IS NOT NULL AND prefix IS NOT NULL AND issued_at IS NOT NULL
      AND code ~ '^[A-Z]{3}[1-9OND][0-9]{5}[A-Z]$' AND left(code, 3) = prefix
      AND substr(code, 4, 1) = substr('123456789OND',
        extract(month from issued_at AT TIME ZONE 'Africa/Accra')::int, 1))
  )
);
--> statement-breakpoint
CREATE INDEX booking_references_prefix_month_idx ON booking_references(prefix, substr(code, 4, 1)) WHERE format_version = 2;
--> statement-breakpoint
CREATE TABLE booking_requests (
  company_id varchar(25) NOT NULL REFERENCES companies(id),
  actor_id varchar(25) NOT NULL,
  request_id varchar(64) NOT NULL,
  fingerprint varchar(64) NOT NULL,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX booking_requests_actor_key_uq ON booking_requests(company_id, actor_id, request_id);
--> statement-breakpoint
CREATE FUNCTION normalize_booking_reference(value text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT upper(regexp_replace(value, '[[:space:]]+', '', 'g'))
$$;
--> statement-breakpoint
CREATE FUNCTION retain_booking_registry_records() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.format_version = 2 AND NOT OLD.claimed AND NEW.claimed
      AND (to_jsonb(OLD) - 'claimed') = (to_jsonb(NEW) - 'claimed') THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'Booking reference registry records are permanent' USING ERRCODE = '23514';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER booking_references_immutable
  BEFORE UPDATE OR DELETE ON booking_references
  FOR EACH ROW EXECUTE FUNCTION retain_booking_registry_records();
--> statement-breakpoint
CREATE TRIGGER booking_references_no_truncate
  BEFORE TRUNCATE ON booking_references
  EXECUTE FUNCTION retain_booking_registry_records();
--> statement-breakpoint
CREATE FUNCTION retain_booking_prefix() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'UPDATE' THEN
    RAISE EXCEPTION 'Booking prefixes are permanently reserved' USING ERRCODE = '23514';
  END IF;
  IF OLD.retired_at IS NOT NULL OR NEW.retired_at IS NULL OR NEW.retired_by IS NULL
    OR ROW(OLD.prefix, OLD.company_id, OLD.branch_id, OLD.location_id, OLD.approved_by, OLD.approved_at)
       IS DISTINCT FROM
       ROW(NEW.prefix, NEW.company_id, NEW.branch_id, NEW.location_id, NEW.approved_by, NEW.approved_at) THEN
    RAISE EXCEPTION 'A booking prefix can only be retired' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER booking_location_prefixes_retain
  BEFORE UPDATE OR DELETE ON booking_location_prefixes
  FOR EACH ROW EXECUTE FUNCTION retain_booking_prefix();
--> statement-breakpoint
CREATE TRIGGER booking_location_prefixes_no_truncate
  BEFORE TRUNCATE ON booking_location_prefixes EXECUTE FUNCTION retain_booking_prefix();
--> statement-breakpoint
CREATE FUNCTION validate_booking_location_prefix_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM locations l JOIN branches b ON b.id = l.branch_id
    WHERE l.id = NEW.location_id AND l.company_id = NEW.company_id
      AND b.id = NEW.branch_id AND b.company_id = NEW.company_id
      AND NOT l.is_deleted AND NOT b.is_deleted
  ) THEN
    RAISE EXCEPTION 'Booking prefix must belong to the selected branch and location' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER booking_location_prefixes_validate_scope
  BEFORE INSERT ON booking_location_prefixes
  FOR EACH ROW EXECUTE FUNCTION validate_booking_location_prefix_scope();
--> statement-breakpoint
CREATE FUNCTION enforce_parcel_booking_reference() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  normalized_code text;
  strict_mode boolean;
  activated timestamptz;
  reference booking_references%ROWTYPE;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.booking_code IS DISTINCT FROM NEW.booking_code THEN
      RAISE EXCEPTION 'An issued parcel booking code cannot change' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  SELECT enabled, activated_at INTO STRICT strict_mode, activated
  FROM booking_reference_settings WHERE id = 1 FOR SHARE;
  IF NOT strict_mode AND activated IS NOT NULL THEN
    RAISE EXCEPTION 'Booking reference issuance is paused' USING ERRCODE = '23514';
  END IF;
  normalized_code := normalize_booking_reference(NEW.booking_code);
  SELECT * INTO reference FROM booking_references WHERE code = normalized_code;
  IF reference.format_version = 2 THEN
    IF reference.code <> NEW.booking_code OR reference.parcel_id <> NEW.id
      OR reference.company_id <> NEW.company_id OR reference.origin_branch_id <> NEW.source_id
      OR reference.origin_location_id IS DISTINCT FROM NEW.source_location_id
      OR NOT EXISTS (
        SELECT 1 FROM booking_location_prefixes p
        WHERE p.prefix = reference.prefix AND p.company_id = NEW.company_id
          AND p.branch_id = NEW.source_id AND p.location_id = NEW.source_location_id
          AND p.retired_at IS NULL
      ) THEN
      RAISE EXCEPTION 'Parcel does not own the reserved booking reference' USING ERRCODE = '23514';
    END IF;
    UPDATE booking_references SET claimed = true WHERE code = normalized_code AND NOT claimed;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Booking reference has already been issued' USING ERRCODE = '23505';
    END IF;
  ELSIF strict_mode THEN
    RAISE EXCEPTION 'A reserved booking reference is required' USING ERRCODE = '23514';
  ELSIF normalized_code <> '' THEN
    INSERT INTO booking_references (code, format_version, issued_at)
    VALUES (normalized_code, 1, NEW.created_at AT TIME ZONE 'UTC')
    ON CONFLICT (code) DO NOTHING;
    IF EXISTS (SELECT 1 FROM booking_references WHERE code = normalized_code AND format_version = 2) THEN
      RAISE EXCEPTION 'Booking reference is already reserved' USING ERRCODE = '23505';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER parcels_booking_reference_guard
  BEFORE INSERT OR UPDATE OF booking_code ON parcels
  FOR EACH ROW EXECUTE FUNCTION enforce_parcel_booking_reference();
--> statement-breakpoint
INSERT INTO booking_references (code, format_version, issued_at)
SELECT normalize_booking_reference(booking_code), 1, min(created_at) AT TIME ZONE 'UTC'
FROM parcels
WHERE normalize_booking_reference(booking_code) <> ''
GROUP BY normalize_booking_reference(booking_code)
ON CONFLICT (code) DO NOTHING;
