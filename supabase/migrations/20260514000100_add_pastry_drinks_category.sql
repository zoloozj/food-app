-- Add pastry and drinks to recipe_category enum
ALTER TYPE recipe_category ADD VALUE IF NOT EXISTS 'pastry';
ALTER TYPE recipe_category ADD VALUE IF NOT EXISTS 'drinks';
