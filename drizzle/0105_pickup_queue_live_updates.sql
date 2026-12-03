CREATE FUNCTION notify_pickup_queue_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  event_record record;
  event_branch text;
BEGIN
  FOR event_record IN
    SELECT OLD AS data WHERE TG_OP <> 'INSERT'
    UNION ALL
    SELECT NEW AS data WHERE TG_OP <> 'DELETE'
  LOOP
    IF TG_TABLE_NAME = 'parcels' THEN
      event_branch := (event_record.data).destination_id;
    ELSE
      event_branch := (event_record.data).branch_id;
    END IF;
    IF event_branch IS NOT NULL THEN
      PERFORM pg_notify('vipex_pickup_queue', json_build_array((event_record.data).company_id, event_branch)::text);
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER pickup_queues_notify_live_change
AFTER INSERT OR UPDATE OR DELETE ON pickup_queues
FOR EACH ROW EXECUTE FUNCTION notify_pickup_queue_change();
--> statement-breakpoint
CREATE TRIGGER parcels_notify_pickup_live_change
AFTER UPDATE OF status, pickup_location_id, destination_id, shelf_picker_staff_id, pending_receiver_handover, is_deleted, planned_tobepaid_psw, receiver_id, second_receiver_id ON parcels
FOR EACH ROW
WHEN ((OLD.status = 5 OR NEW.status = 5) AND OLD IS DISTINCT FROM NEW)
EXECUTE FUNCTION notify_pickup_queue_change();
--> statement-breakpoint
CREATE FUNCTION notify_shelf_picker_assignment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('vipex_pickup_queue', json_build_array(NEW.company_id, NEW.destination_id, NEW.shelf_picker_staff_id)::text);
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER parcels_notify_shelf_picker_assignment
AFTER UPDATE OF shelf_picker_staff_id ON parcels
FOR EACH ROW
WHEN (NEW.shelf_picker_staff_id IS NOT NULL AND OLD.shelf_picker_staff_id IS DISTINCT FROM NEW.shelf_picker_staff_id)
EXECUTE FUNCTION notify_shelf_picker_assignment();
