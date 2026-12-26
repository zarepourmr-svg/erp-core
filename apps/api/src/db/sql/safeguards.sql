-- Database invariants Drizzle cannot express as table constraints:
-- stock_moves is append-only, SERIAL lot deltas stay in sync with lots_or_serials,
-- and each journal entry balances (sum of debit = sum of credit) at commit.

CREATE OR REPLACE FUNCTION erp_reject_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME
    USING ERRCODE = '55000';
END;
$$;

DROP TRIGGER IF EXISTS stock_moves_append_only ON stock_moves;
CREATE TRIGGER stock_moves_append_only
  BEFORE UPDATE OR DELETE ON stock_moves
  FOR EACH ROW
  EXECUTE FUNCTION erp_reject_mutation();

CREATE OR REPLACE FUNCTION erp_stock_move_lots_set_tracking_type()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  lot_tracking tracking_type;
BEGIN
  SELECT tracking_type
    INTO lot_tracking
  FROM lots_or_serials
  WHERE id = NEW.lot_or_serial_id
    AND tenant_id = NEW.tenant_id;

  IF lot_tracking IS NULL THEN
    RAISE EXCEPTION 'lot or serial % is not in tenant %', NEW.lot_or_serial_id, NEW.tenant_id
      USING ERRCODE = '23503';
  END IF;

  NEW.tracking_type := lot_tracking;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stock_move_lots_set_tracking_type ON stock_move_lots;
CREATE TRIGGER stock_move_lots_set_tracking_type
  BEFORE INSERT OR UPDATE ON stock_move_lots
  FOR EACH ROW
  EXECUTE FUNCTION erp_stock_move_lots_set_tracking_type();

CREATE OR REPLACE FUNCTION assert_journal_entry_balanced(p_entry_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  debit_sum numeric;
  credit_sum numeric;
BEGIN
  SELECT COALESCE(SUM(debit), 0), COALESCE(SUM(credit), 0)
    INTO debit_sum, credit_sum
  FROM journal_lines
  WHERE journal_entry_id = p_entry_id;

  IF debit_sum <> credit_sum THEN
    RAISE EXCEPTION 'Journal entry % is unbalanced (debit % <> credit %)',
      p_entry_id, debit_sum, credit_sum
      USING ERRCODE = '23514';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION erp_journal_lines_balance_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM assert_journal_entry_balanced(COALESCE(NEW.journal_entry_id, OLD.journal_entry_id));

  IF TG_OP = 'UPDATE' AND NEW.journal_entry_id IS DISTINCT FROM OLD.journal_entry_id THEN
    PERFORM assert_journal_entry_balanced(OLD.journal_entry_id);
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS journal_lines_balanced ON journal_lines;
CREATE CONSTRAINT TRIGGER journal_lines_balanced
  AFTER INSERT OR UPDATE OR DELETE ON journal_lines
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION erp_journal_lines_balance_trigger();
