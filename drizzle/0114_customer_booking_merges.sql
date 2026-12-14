SET LOCAL lock_timeout = '3s';
--> statement-breakpoint
ALTER TABLE customers
  ADD COLUMN booking_telephone varchar(10),
  ADD COLUMN booking_telephone2 varchar(10),
  ADD COLUMN booking_merged_into_id varchar(25) REFERENCES customers(id),
  ADD CONSTRAINT customer_booking_merge_contacts_check CHECK (
    (booking_telephone IS NULL AND booking_telephone2 IS NULL)
    OR (booking_telephone IS NOT NULL AND booking_telephone2 IS NOT NULL
        AND booking_telephone ~ '^[0-9]{10}$' AND booking_telephone2 ~ '^[0-9]{10}$'
        AND booking_telephone <> booking_telephone2 AND booking_merged_into_id IS NULL
        AND customer_type = 1 AND NOT is_deleted)
  ),
  ADD CONSTRAINT customer_booking_merge_source_check CHECK (
    booking_merged_into_id IS NULL
    OR (booking_merged_into_id <> id AND customer_type = 0 AND NOT is_deleted)
  );
--> statement-breakpoint
CREATE INDEX customers_booking_telephone_idx ON customers (company_id, booking_telephone)
  WHERE booking_telephone IS NOT NULL;
--> statement-breakpoint
CREATE INDEX customers_booking_telephone2_idx ON customers (company_id, booking_telephone2)
  WHERE booking_telephone2 IS NOT NULL;
--> statement-breakpoint
ALTER TABLE parcels ADD COLUMN booking_phone_overrides jsonb;
--> statement-breakpoint
CREATE FUNCTION protect_customer_booking_merge_phones() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (OLD.booking_telephone IS NOT NULL OR OLD.booking_merged_into_id IS NOT NULL)
       AND (NEW.telephone, NEW.telephone2, NEW.company_id, NEW.customer_type, NEW.is_deleted,
            NEW.booking_telephone, NEW.booking_telephone2, NEW.booking_merged_into_id)
         IS DISTINCT FROM
           (OLD.telephone, OLD.telephone2, OLD.company_id, OLD.customer_type, OLD.is_deleted,
            OLD.booking_telephone, OLD.booking_telephone2, OLD.booking_merged_into_id) THEN
      RAISE EXCEPTION USING ERRCODE = '23505', CONSTRAINT = 'customer_booking_merge_locked',
        MESSAGE = 'Phone numbers, type and active status are locked for merged booking profiles';
    END IF;
    IF (NEW.telephone, NEW.telephone2, NEW.company_id, NEW.is_deleted)
       IS NOT DISTINCT FROM (OLD.telephone, OLD.telephone2, OLD.company_id, OLD.is_deleted) THEN
      RETURN NEW;
    END IF;
  END IF;
  IF NOT NEW.is_deleted AND EXISTS (
    SELECT 1 FROM customers c
    WHERE c.company_id = NEW.company_id AND c.id <> NEW.id
      AND (c.booking_telephone IN (NEW.telephone, NEW.telephone2)
        OR c.booking_telephone2 IN (NEW.telephone, NEW.telephone2))
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '23505', CONSTRAINT = 'customer_booking_merge_phone_owned',
      MESSAGE = 'A customer already owns this number for new bookings';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER customers_protect_booking_merge
BEFORE INSERT OR UPDATE ON customers
FOR EACH ROW EXECUTE FUNCTION protect_customer_booking_merge_phones();
--> statement-breakpoint
CREATE FUNCTION capture_parcel_booking_phones() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  contact record;
  phones jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    phones := OLD.booking_phone_overrides;
    IF NEW.sender_id IS DISTINCT FROM OLD.sender_id THEN phones := phones - 'sender'; END IF;
    IF NEW.receiver_id IS DISTINCT FROM OLD.receiver_id THEN phones := phones - 'receiver'; END IF;
    IF NEW.second_receiver_id IS DISTINCT FROM OLD.second_receiver_id THEN
      phones := phones - 'secondReceiver';
    END IF;
  ELSE
    phones := '{}'::jsonb;
    FOR contact IN
      SELECT id, booking_merged_into_id, booking_telephone, booking_telephone2
      FROM customers
      WHERE company_id = NEW.company_id AND id IN (NEW.sender_id, NEW.receiver_id, NEW.second_receiver_id)
      ORDER BY id FOR SHARE
    LOOP
      IF contact.booking_merged_into_id IS NOT NULL THEN
        RAISE EXCEPTION USING ERRCODE = '23505', CONSTRAINT = 'parcel_booking_customer_merged',
          MESSAGE = 'A customer was merged for future bookings. Look up the telephone again.';
      END IF;
      IF contact.booking_telephone IS NULL THEN CONTINUE; END IF;
      IF contact.id = NEW.sender_id THEN
        phones := jsonb_set(phones, '{sender}', jsonb_build_array(contact.booking_telephone, contact.booking_telephone2));
      END IF;
      IF contact.id = NEW.receiver_id THEN
        phones := jsonb_set(phones, '{receiver}', jsonb_build_array(contact.booking_telephone, contact.booking_telephone2));
      END IF;
      IF contact.id = NEW.second_receiver_id THEN
        phones := jsonb_set(phones, '{secondReceiver}', jsonb_build_array(contact.booking_telephone, contact.booking_telephone2));
      END IF;
    END LOOP;
  END IF;
  NEW.booking_phone_overrides := NULLIF(phones, '{}'::jsonb);
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER parcels_capture_booking_phones
BEFORE INSERT OR UPDATE OF sender_id, receiver_id, second_receiver_id, booking_phone_overrides
ON parcels FOR EACH ROW EXECUTE FUNCTION capture_parcel_booking_phones();
