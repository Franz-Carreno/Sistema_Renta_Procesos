-- Create storage bucket for resource images
INSERT INTO storage.buckets (id, name, public)
VALUES ('recursos', 'recursos', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Anyone can view resource images (public bucket)
CREATE POLICY "Resource images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'recursos');

-- Policy: Admins and employees can upload resource images
CREATE POLICY "Admins and employees can upload resource images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'recursos' 
  AND (
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'empleado'::app_role)
  )
);

-- Policy: Admins and employees can update resource images
CREATE POLICY "Admins and employees can update resource images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'recursos' 
  AND (
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'empleado'::app_role)
  )
);

-- Policy: Admins and employees can delete resource images
CREATE POLICY "Admins and employees can delete resource images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'recursos' 
  AND (
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'empleado'::app_role)
  )
);