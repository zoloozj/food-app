-- Хэрэглэгч өөрийн profile-г үүсгэж/засах боломжтой болгоно.
-- subscription_tier-г зөвхөн service_role өөрчлөх ёстой.

CREATE OR REPLACE FUNCTION public.prevent_user_profile_subscription_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF TG_OP = 'INSERT' AND NEW.subscription_tier <> 'free' THEN
      RAISE EXCEPTION 'Users cannot set subscription_tier';
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier THEN
      RAISE EXCEPTION 'Users cannot update subscription_tier';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_user_profiles_subscription_change ON public.user_profiles;
CREATE TRIGGER prevent_user_profiles_subscription_change
  BEFORE INSERT OR UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_user_profile_subscription_change();

DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
CREATE POLICY "Users can insert own profile"
  ON public.user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    AND subscription_tier = 'free'
  );
