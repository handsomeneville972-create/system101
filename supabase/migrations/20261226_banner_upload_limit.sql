-- Profile banners are stored in the public avatars bucket beside avatars and
-- support up to 5 MB (avatars remain capped at 2 MB by app validation).
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'avatars';
