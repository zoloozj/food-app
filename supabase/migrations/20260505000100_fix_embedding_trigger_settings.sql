-- Keep recipe updates from failing when embedding trigger settings are not configured.
CREATE OR REPLACE FUNCTION trigger_embedding_on_publish()
RETURNS TRIGGER AS $$
DECLARE
  supabase_url text;
  supabase_anon_key text;
BEGIN
  IF (NEW.is_published = true AND
     (OLD.is_published = false OR OLD.embedding IS NULL)) THEN

    supabase_url := current_setting('app.supabase_url', true);
    supabase_anon_key := current_setting('app.supabase_anon_key', true);

    IF (supabase_url IS NULL OR supabase_url = '' OR supabase_anon_key IS NULL OR supabase_anon_key = '') THEN
      RETURN NEW;
    END IF;

    PERFORM net.http_post(
      url := supabase_url || '/functions/v1/generate-embedding',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || supabase_anon_key
      ),
      body := jsonb_build_object('recipe_id', NEW.id)
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
