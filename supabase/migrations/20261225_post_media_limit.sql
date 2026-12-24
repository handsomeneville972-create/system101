-- Raise the post/Suggy image bucket limit to 10 MB (browser resizing handles
-- larger camera photos before upload; GIFs are stored as-is up to 10 MB).
update storage.buckets
set file_size_limit = 10485760
where id = 'post-media';

notify pgrst, 'reload schema';
