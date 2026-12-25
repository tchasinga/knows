INSERT INTO posts (id, author_id, body, created_at, updated_at)
SELECT id, user_id, title || E'\n\n' || caption, created_at, updated_at
FROM books
ON CONFLICT (id) DO NOTHING;

INSERT INTO post_images (id, post_id, url, position)
SELECT id || '-img', id, image, 0
FROM books
WHERE image IS NOT NULL AND image <> ''
ON CONFLICT (id) DO NOTHING;
