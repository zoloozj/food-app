-- Storage bucket үүсгэх (public bucket)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'recipe-images',
  'recipe-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for storage
DROP POLICY IF EXISTS "Public can view recipe images" ON storage.objects;
CREATE POLICY "Public can view recipe images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'recipe-images');

-- is_admin() function 20260430_016_storage_fix migration-д тодорхойлогдсон
DROP POLICY IF EXISTS "Admins can upload recipe images" ON storage.objects;
CREATE POLICY "Admins can upload recipe images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'recipe-images'
    AND is_admin()
  );

DROP POLICY IF EXISTS "Admins can update recipe images" ON storage.objects;
CREATE POLICY "Admins can update recipe images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'recipe-images'
    AND is_admin()
  );

DROP POLICY IF EXISTS "Admins can delete recipe images" ON storage.objects;
CREATE POLICY "Admins can delete recipe images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'recipe-images'
    AND is_admin()
  );
