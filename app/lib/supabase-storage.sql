create policy if not exists "Allow uploads for authenticated users"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'proofs');

create policy if not exists "Allow reads for everyone"
on storage.objects
for select
to public
using (bucket_id = 'proofs');
