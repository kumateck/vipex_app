SET LOCAL lock_timeout = '3s';
--> statement-breakpoint
-- Status 4 (Reversed / "Undone") is new. Cases undone by the emergency revert script before the
-- in-app Undo existed carry metadata.reversal but kept status 2 (Executed); mark them reversed.
UPDATE parcel_reconciliation_cases
SET status = 4, updated_at = NOW()
WHERE status = 2 AND metadata IS NOT NULL AND (metadata::jsonb ? 'reversal');
