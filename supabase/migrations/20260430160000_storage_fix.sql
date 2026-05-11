-- Хуучин policy устгах (бүх authenticated user-д нээлттэй байсан)
DROP POLICY IF EXISTS "Admins can upload recipe images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update recipe images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete recipe images" ON storage.objects;

-- Helper function — admin эсэхийг шалгах
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users
    WHERE id = auth.uid()
      AND email = ANY(string_to_array(
        current_setting('app.admin_emails', true),
        ','
      ))
  );
$$;

-- Шинэ policies — зөвхөн admin л upload/update/delete хийж болно
DROP POLICY IF EXISTS "Admin only upload" ON storage.objects;
CREATE POLICY "Admin only upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'recipe-images' AND is_admin()
  );

DROP POLICY IF EXISTS "Admin only update" ON storage.objects;
CREATE POLICY "Admin only update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'recipe-images' AND is_admin()
  );

DROP POLICY IF EXISTS "Admin only delete" ON storage.objects;
CREATE POLICY "Admin only delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'recipe-images' AND is_admin()
  );

-- Public SELECT хэвээр үлдэнэ (зураг харагдана)
-- "Public can view recipe images" policy байна гэж үзнэ

-- Database-д ADMIN_EMAILS тохируулах — SQL Editor-т гараар ажиллуулна:
-- ALTER DATABASE postgres SET app.admin_emails = 'youremail@gmail.com,other@gmail.com';
