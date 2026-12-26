-- Public image delivery through the Cloudflare media Worker.
-- Only these five image buckets are publicly readable. Private chat and
-- document buckets (chat, ebook-files, course-files) stay private and keep
-- using signed URLs. No objects are moved or deleted.
update storage.buckets
set public = true
where id in (
  'avatars',
  'post-media',
  'app-icons',
  'app-screenshots',
  'ebook-covers'
);
