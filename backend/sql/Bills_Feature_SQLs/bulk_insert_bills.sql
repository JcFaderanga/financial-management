CREATE OR REPLACE FUNCTION public.bulk_insert_bills(p_bills jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    owner_id uuid;
    bill jsonb;
    bill_name text;
    bill_amount numeric;
    bill_created_date date;
    bill_due_date date;
    duplicate_key text;
    seen_keys text[] := ARRAY[]::text[];
    inserted_count integer;
BEGIN
    owner_id := auth.uid();
    IF owner_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    IF jsonb_typeof(p_bills) IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Bills must be a non-empty array of at most 500 rows' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(p_bills) < 1 OR jsonb_array_length(p_bills) > 500 THEN
        RAISE EXCEPTION 'Bills must be a non-empty array of at most 500 rows' USING ERRCODE = '22023';
    END IF;

    FOR bill IN SELECT entry.value FROM jsonb_array_elements(p_bills) AS entry(value)
    LOOP
        IF jsonb_typeof(bill) IS DISTINCT FROM 'object' THEN
            RAISE EXCEPTION 'Each bill must contain only name, amount, and dueDate' USING ERRCODE = '22023';
        END IF;
        IF EXISTS (
                SELECT 1
                FROM jsonb_object_keys(bill) AS keys(key)
                WHERE key NOT IN ('name', 'amount', 'dateCreated', 'dueDate')
            ) THEN
            RAISE EXCEPTION 'Each bill must contain only name, amount, dateCreated, and dueDate' USING ERRCODE = '22023';
        END IF;

        IF jsonb_typeof(bill -> 'name') IS DISTINCT FROM 'string'
            OR jsonb_typeof(bill -> 'amount') IS DISTINCT FROM 'number' THEN
            RAISE EXCEPTION 'Bill name, amount, or due date has an invalid type' USING ERRCODE = '22023';
        END IF;
        IF (bill ? 'dateCreated' AND jsonb_typeof(bill -> 'dateCreated') NOT IN ('string', 'null'))
            OR (bill ? 'dueDate' AND jsonb_typeof(bill -> 'dueDate') NOT IN ('string', 'null')) THEN
            RAISE EXCEPTION 'Date created and due date must be strings or null' USING ERRCODE = '22023';
        END IF;

        bill_name := btrim(bill ->> 'name');
        IF bill_name = '' OR char_length(bill_name) > 255 THEN
            RAISE EXCEPTION 'Bill name is required and must be 255 characters or fewer' USING ERRCODE = '22023';
        END IF;

        bill_amount := (bill ->> 'amount')::numeric;
        IF bill_amount <= 0 OR bill_amount * 100 <> trunc(bill_amount * 100) THEN
            RAISE EXCEPTION 'Bill amount must be positive and have at most 2 decimal places' USING ERRCODE = '22023';
        END IF;

        IF ((bill ->> 'dateCreated') IS NOT NULL
                AND (bill ->> 'dateCreated') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
            OR ((bill ->> 'dueDate') IS NOT NULL
                AND (bill ->> 'dueDate') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') THEN
            RAISE EXCEPTION 'Date created and due date must be valid YYYY-MM-DD dates' USING ERRCODE = '22023';
        END IF;
        bill_created_date := NULLIF(bill ->> 'dateCreated', '')::date;
        bill_due_date := NULLIF(bill ->> 'dueDate', '')::date;

        IF bill_due_date IS NOT NULL THEN
            duplicate_key := jsonb_build_array(lower(bill_name), bill_due_date)::text;
            IF duplicate_key = ANY(seen_keys) THEN
                RAISE EXCEPTION 'Duplicate bill name and due date' USING ERRCODE = '22023';
            END IF;
            seen_keys := array_append(seen_keys, duplicate_key);
        END IF;
    END LOOP;

    INSERT INTO public.bills (
        bill_name,
        bill_amount,
        status,
        due_date,
        bill_group_date,
        paid_date,
        payment_method,
        payment_account,
        custom_payment_method,
        user_id
    )
    SELECT
        btrim(bill_entries.value ->> 'name'),
        (bill_entries.value ->> 'amount')::numeric,
        'pending',
        NULLIF(bill_entries.value ->> 'dueDate', '')::date,
        COALESCE(NULLIF(bill_entries.value ->> 'dateCreated', '')::date, current_date),
        NULL,
        NULL,
        NULL,
        NULL,
        owner_id
    FROM jsonb_array_elements(p_bills) AS bill_entries(value);

    GET DIAGNOSTICS inserted_count = ROW_COUNT;
    RETURN inserted_count;
END;
$$;

REVOKE ALL ON FUNCTION public.bulk_insert_bills(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bulk_insert_bills(jsonb) TO authenticated;
