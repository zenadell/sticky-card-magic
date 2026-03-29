CREATE POLICY "Allow public uploads to card-assets"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'card-assets');

CREATE POLICY "Allow public updates to card-assets"
ON storage.objects FOR UPDATE
TO public
USING (bucket_id = 'card-assets');

CREATE POLICY "Allow public reads from card-assets"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'card-assets');

CREATE POLICY "Allow public deletes from card-assets"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'card-assets');