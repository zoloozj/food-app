-- Drop the CHECK constraint on food_style so it can store comma-separated
-- multi-value strings like "mixed,vegan,fitness" from the mobile preferences UI.
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_food_style_check;
