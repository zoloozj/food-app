-- View-ийг security_invoker=true болгох
-- Caller-ийн RLS ажиллана, definer-ийн биш

DROP VIEW IF EXISTS user_bookmarks;

CREATE VIEW user_bookmarks
WITH (security_invoker = true)
AS
SELECT
  b.id as bookmark_id,
  b.user_id,
  b.collection,
  b.notes,
  b.created_at as bookmarked_at,
  r.*
FROM bookmarks b
JOIN recipes r ON r.id = b.recipe_id
WHERE r.is_published = true;

-- View-д шууд access permission өгөх
GRANT SELECT ON user_bookmarks TO authenticated;
