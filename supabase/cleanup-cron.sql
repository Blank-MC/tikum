-- =============================================================================
-- Tikum - pembersihan room kedaluwarsa otomatis
--
-- Jalankan file ini SEKALI di Supabase SQL Editor, SETELAH:
--   1. Database -> Extensions -> pg_cron diaktifkan
--   2. supabase/schema.sql sudah dijalankan
--
-- Hasil: setiap jam (menit ke-17), room yang sudah lewat 24 jam + grace 1 jam
-- dihapus permanen. Peserta, venue, dan suara ikut terhapus lewat
-- ON DELETE CASCADE, jadi tidak ada lokasi yang tertinggal di server.
--
-- Tanpa job ini, join tetap ditolak setelah 24 jam (dijaga di RPC join_room),
-- tetapi barisnya masih tersimpan dan masih bisa dibaca anggota lama.
-- =============================================================================

-- Hapus jadwal lama kalau pernah dibuat, supaya tidak menumpuk duplikat.
select cron.unschedule('tikum-cleanup-expired-rooms')
where exists (
  select 1 from cron.job where jobname = 'tikum-cleanup-expired-rooms'
);

select cron.schedule(
  'tikum-cleanup-expired-rooms',
  '17 * * * *',
  $$select public.delete_expired_rooms();$$
);

-- Verifikasi: harus muncul satu baris dengan active = true.
select jobid, jobname, schedule, active from cron.job;
