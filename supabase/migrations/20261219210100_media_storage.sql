-- Private bucket for post media. Paths are "<workspace_id>/<file>"; signed URLs are handed to the
-- networks when publishing (worker) and to the browser for previews.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', false, 1073741824,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'application/pdf']
)
on conflict (id) do nothing;

create policy "media: members read" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));

create policy "media: editors upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.can_edit_content(((storage.foldername(name))[1])::uuid));

create policy "media: editors update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.can_edit_content(((storage.foldername(name))[1])::uuid));

create policy "media: editors delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.can_edit_content(((storage.foldername(name))[1])::uuid));
