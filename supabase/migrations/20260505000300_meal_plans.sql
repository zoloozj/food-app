-- Хэрэглэгчийн үүсгэсэн хоолны дэглэм.
-- AI-н үр дүнг DB-д хадгалж дахин дуудалт хийхгүйгээр ашиглана.
CREATE TABLE IF NOT EXISTS public.meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  name_mn text NOT NULL DEFAULT 'Миний дэглэм',
  days int NOT NULL CHECK (days IN (7, 30)),
  goal goal_type,

  -- Бүх өдрийн дэглэм JSON-д: [{date, breakfast, lunch, dinner, total_calories}]
  plan jsonb NOT NULL DEFAULT '[]'::jsonb,

  -- Зөвхөн нэг л идэвхтэй дэглэм байна (trigger-ээр хянана)
  is_active boolean NOT NULL DEFAULT true,

  starts_at date NOT NULL DEFAULT CURRENT_DATE,
  expires_at date NOT NULL,

  generated_at timestamptz NOT NULL DEFAULT now(),
  generated_by_ai boolean NOT NULL DEFAULT true,

  meals_completed int NOT NULL DEFAULT 0,
  total_meals int NOT NULL DEFAULT 0,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz,

  CONSTRAINT meal_plans_days_positive CHECK (days > 0),
  CONSTRAINT meal_plans_meals_completed_range CHECK (meals_completed >= 0)
);

CREATE INDEX IF NOT EXISTS idx_meal_plans_user_active
  ON public.meal_plans(user_id, is_active)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_meal_plans_user_created
  ON public.meal_plans(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_meal_plans_expires
  ON public.meal_plans(expires_at);

-- Шинэ идэвхтэй дэглэм нэмэхэд өмнөхийг идэвхгүй болгоно
CREATE OR REPLACE FUNCTION public.deactivate_old_plans()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_active = true THEN
    UPDATE public.meal_plans
    SET is_active = false
    WHERE user_id = NEW.user_id
      AND id <> NEW.id
      AND is_active = true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_deactivate_old_plans ON public.meal_plans;
CREATE TRIGGER trg_deactivate_old_plans
  AFTER INSERT OR UPDATE ON public.meal_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.deactivate_old_plans();

ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own meal plans" ON public.meal_plans;
CREATE POLICY "Users can view own meal plans"
  ON public.meal_plans FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own meal plans" ON public.meal_plans;
CREATE POLICY "Users can insert own meal plans"
  ON public.meal_plans FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own meal plans" ON public.meal_plans;
CREATE POLICY "Users can update own meal plans"
  ON public.meal_plans FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own meal plans" ON public.meal_plans;
CREATE POLICY "Users can delete own meal plans"
  ON public.meal_plans FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can manage meal plans" ON public.meal_plans;
CREATE POLICY "Service role can manage meal plans"
  ON public.meal_plans FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Хоол идсэн / дэглэмийн гүйцэтгэлийн тэмдэглэл
CREATE TABLE IF NOT EXISTS public.meal_plan_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id uuid NOT NULL REFERENCES public.meal_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipe_id uuid REFERENCES public.recipes(id) ON DELETE SET NULL,
  meal_type meal_type NOT NULL,
  scheduled_date date NOT NULL,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  rating int CHECK (rating BETWEEN 1 AND 5),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (meal_plan_id, scheduled_date, meal_type)
);

CREATE INDEX IF NOT EXISTS idx_meal_plan_logs_plan
  ON public.meal_plan_logs(meal_plan_id);

CREATE INDEX IF NOT EXISTS idx_meal_plan_logs_user_date
  ON public.meal_plan_logs(user_id, scheduled_date DESC);

ALTER TABLE public.meal_plan_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users own meal plan logs" ON public.meal_plan_logs;
CREATE POLICY "Users own meal plan logs"
  ON public.meal_plan_logs FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can manage meal plan logs" ON public.meal_plan_logs;
CREATE POLICY "Service role can manage meal plan logs"
  ON public.meal_plan_logs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
