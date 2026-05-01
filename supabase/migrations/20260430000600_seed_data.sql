-- Анхны орцын өгөгдөл.
INSERT INTO public.ingredients (
  name_mn,
  name_en,
  category,
  calories_per_100g,
  protein_per_100g,
  carbs_per_100g,
  fat_per_100g,
  is_allergen,
  store_section
)
VALUES
  ('Үхрийн мах', 'beef', 'meat', 250, 26, 0, 15, false, 'мах'),
  ('Гурил', 'flour', 'grain', 364, 10, 76, 1, false, 'гурил, будаа'),
  ('Сонгино', 'onion', 'vegetable', 40, 1, 9, 0, false, 'ногоо'),
  ('Тос', 'butter', 'dairy', 717, 1, 0, 81, false, 'сүү бүтээгдэхүүн'),
  ('Өндөг', 'egg', 'dairy', 155, 13, 1, 11, true, 'сүү бүтээгдэхүүн')
ON CONFLICT (name_mn) DO UPDATE
SET
  name_en = EXCLUDED.name_en,
  category = EXCLUDED.category,
  calories_per_100g = EXCLUDED.calories_per_100g,
  protein_per_100g = EXCLUDED.protein_per_100g,
  carbs_per_100g = EXCLUDED.carbs_per_100g,
  fat_per_100g = EXCLUDED.fat_per_100g,
  is_allergen = EXCLUDED.is_allergen,
  store_section = EXCLUDED.store_section;

-- Анхны нийтлэгдсэн жорууд. Тогтмол UUID ашиглаж seed-г давтан ажиллуулахад duplicate үүсгэхгүй.
INSERT INTO public.recipes (
  id,
  name_mn,
  name_en,
  meal_type,
  calories,
  protein_g,
  carbs_g,
  fat_g,
  suitable_for,
  avoid_if,
  prep_minutes,
  difficulty,
  description_mn,
  instructions_mn,
  is_published
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'Банштай шөл',
    'Dumpling soup',
    'lunch',
    350,
    22.00,
    38.00,
    12.00,
    ARRAY['general', 'fitness'],
    ARRAY[]::text[],
    45,
    'medium',
    'Үхрийн махтай банш, сонгинотой тунгалаг шөл. Өдрийн хоолонд тохиромжтой, уураг сайтай Монгол хоол.',
    'Үхрийн мах, сонгиноо жижиглэж амтална. Гурилаар зуурмаг бэлтгэн нимгэн элдэж банш чимхэнэ. Буцалж буй усанд баншаа хийж болтол чанана.',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Цуйван',
    'Tsuivan',
    'dinner',
    520,
    27.00,
    64.00,
    18.00,
    ARRAY['general', 'fitness', 'weight_loss'],
    ARRAY[]::text[],
    50,
    'medium',
    'Гурил, үхрийн мах, сонгинотой уламжлалт цуйван. Порцоо тохируулбал идэвхтэй амьдралын хэв маягт нийцнэ.',
    'Мах, сонгиноо хуурна. Элдсэн гурилаа хэрчиж дээр нь тавина. Бага зэрэг ус нэмээд таглан жигнэж болгоно.',
    true
  )
ON CONFLICT (id) DO UPDATE
SET
  name_mn = EXCLUDED.name_mn,
  name_en = EXCLUDED.name_en,
  meal_type = EXCLUDED.meal_type,
  calories = EXCLUDED.calories,
  protein_g = EXCLUDED.protein_g,
  carbs_g = EXCLUDED.carbs_g,
  fat_g = EXCLUDED.fat_g,
  suitable_for = EXCLUDED.suitable_for,
  avoid_if = EXCLUDED.avoid_if,
  prep_minutes = EXCLUDED.prep_minutes,
  difficulty = EXCLUDED.difficulty,
  description_mn = EXCLUDED.description_mn,
  instructions_mn = EXCLUDED.instructions_mn,
  is_published = EXCLUDED.is_published;

-- Жоруудын орц.
INSERT INTO public.recipe_ingredients (recipe_id, ingredient_id, amount, unit, notes_mn, sort_order)
SELECT
  '11111111-1111-4111-8111-111111111111',
  ingredients.id,
  seed.amount,
  seed.unit,
  seed.notes_mn,
  seed.sort_order
FROM (
  VALUES
    ('Үхрийн мах', 120.00, 'г', 'Татсан эсвэл жижиглэсэн мах', 1),
    ('Гурил', 100.00, 'г', 'Баншны гурил', 2),
    ('Сонгино', 40.00, 'г', 'Амт оруулах', 3)
) AS seed(name_mn, amount, unit, notes_mn, sort_order)
JOIN public.ingredients ON ingredients.name_mn = seed.name_mn
ON CONFLICT (recipe_id, ingredient_id) DO UPDATE
SET
  amount = EXCLUDED.amount,
  unit = EXCLUDED.unit,
  notes_mn = EXCLUDED.notes_mn,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.recipe_ingredients (recipe_id, ingredient_id, amount, unit, notes_mn, sort_order)
SELECT
  '22222222-2222-4222-8222-222222222222',
  ingredients.id,
  seed.amount,
  seed.unit,
  seed.notes_mn,
  seed.sort_order
FROM (
  VALUES
    ('Үхрийн мах', 150.00, 'г', 'Нимгэн хэрчсэн мах', 1),
    ('Гурил', 180.00, 'г', 'Элдэж хэрчинэ', 2),
    ('Сонгино', 60.00, 'г', 'Хуурч амт оруулах', 3),
    ('Тос', 10.00, 'г', 'Хуурахад хэрэглэнэ', 4)
) AS seed(name_mn, amount, unit, notes_mn, sort_order)
JOIN public.ingredients ON ingredients.name_mn = seed.name_mn
ON CONFLICT (recipe_id, ingredient_id) DO UPDATE
SET
  amount = EXCLUDED.amount,
  unit = EXCLUDED.unit,
  notes_mn = EXCLUDED.notes_mn,
  sort_order = EXCLUDED.sort_order;

-- Жорын алхмууд.
INSERT INTO public.recipe_steps (recipe_id, step_number, instruction_mn, duration_minutes)
VALUES
  ('11111111-1111-4111-8111-111111111111', 1, 'Мах, сонгиноо жижиглэн амталж баншны шанз бэлтгэнэ.', 10),
  ('11111111-1111-4111-8111-111111111111', 2, 'Гурилаа зуурч нимгэн элдээд жижиг дугуй хэрчинэ.', 15),
  ('11111111-1111-4111-8111-111111111111', 3, 'Шанзаа хийж баншаа чимхэнэ.', 10),
  ('11111111-1111-4111-8111-111111111111', 4, 'Буцалсан усанд баншаа хийж болтол чанана.', 10),
  ('22222222-2222-4222-8222-222222222222', 1, 'Мах, сонгиноо тосонд хуурч амтална.', 12),
  ('22222222-2222-4222-8222-222222222222', 2, 'Гурилаа зуурч элдээд нарийн хэрчинэ.', 18),
  ('22222222-2222-4222-8222-222222222222', 3, 'Хэрчсэн гурилаа махан дээр тавьж бага ус нэмээд жигнэнэ.', 20)
ON CONFLICT (recipe_id, step_number) DO UPDATE
SET
  instruction_mn = EXCLUDED.instruction_mn,
  duration_minutes = EXCLUDED.duration_minutes;
