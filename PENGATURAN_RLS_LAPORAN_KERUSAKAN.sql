-- Jalankan sekali di Supabase SQL Editor.
-- Membatasi penambahan laporan kerusakan hanya untuk Admin.
-- Nama tabel disesuaikan dengan tabel yang tersedia: public.damage_records.

DROP POLICY IF EXISTS "damage_insert_staff" ON public.damage_records;
DROP POLICY IF EXISTS "Admin and technician can create damage records" ON public.damage_records;

CREATE POLICY "damage_insert_admin"
ON public.damage_records
FOR INSERT
TO authenticated
WITH CHECK (
    is_admin()
    AND reported_by = auth.uid()
);
