ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS onboarded_at timestamptz,
  ADD COLUMN IF NOT EXISTS food_style text
    CHECK (food_style IN ('mongol','vegan','vegetarian','mixed','any')),
  ADD COLUMN IF NOT EXISTS skill_level text
    CHECK (skill_level IN ('beginner','intermediate','advanced')),
  ADD COLUMN IF NOT EXISTS household_size int
    DEFAULT 1 CHECK (household_size > 0);
