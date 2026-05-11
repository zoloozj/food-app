-- ALTER DATABASE SET app.admin_emails нь Supabase-д permission denied өгдөг тул
-- _app_secrets table-аас admin email уншихаар is_admin() function-г шинэчлэв

-- Admin email-үүдийг _app_secrets-д хадгалах
-- ⚠️ Доорх email-г өөрийнхөөрөө солиод Supabase SQL Editor-т ажиллуул:
--    UPDATE _app_secrets SET value = 'youremail@example.com' WHERE key = 'admin_emails';
INSERT INTO _app_secrets (key, value)
VALUES ('admin_emails', 'YOUR_ADMIN_EMAIL')
ON CONFLICT (key) DO NOTHING;

-- is_admin() function: current_setting() биш _app_secrets-аас уншина
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u, _app_secrets s
    WHERE u.id = auth.uid()
      AND s.key = 'admin_emails'
      AND u.email = ANY(string_to_array(s.value, ','))
  );
$$;
