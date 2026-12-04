interface CodedError {
  code?: string;
  message?: string;
  details?: string;
}

const MESSAGE_MAP: [string, string][] = [
  [
    'room_not_found',
    'Room tidak ditemukan atau sudah kedaluwarsa. Periksa lagi kode 6 karakternya.',
  ],
  ['room_full', 'Room sudah penuh (maksimal 25 peserta).'],
  ['room_expired', 'Room ini sudah kedaluwarsa. Buat room baru untuk mulai lagi.'],
  ['room_already_decided', 'Lokasi final room ini sudah dikunci.'],
  ['not_room_host', 'Hanya host yang bisa melakukan aksi ini.'],
  ['not_authenticated', 'Sesi kamu berakhir. Tutup dan buka ulang aplikasi.'],
  ['invalid_title', 'Nama room harus 1–80 karakter.'],
  ['invalid_display_name', 'Nama tampilan harus 1–40 karakter.'],
  ['invalid_category', 'Kategori venue tidak valid.'],
  ['invalid_travel_mode', 'Mode perjalanan tidak valid.'],
  ['room_code_immutable', 'Kode room tidak bisa diubah.'],
  ['selected_venue_not_in_room', 'Venue yang dipilih bukan bagian dari room ini.'],
  ['decided_room_requires_venue', 'Pilih venue sebelum mengunci lokasi final.'],
  ['vote_participant_room_mismatch', 'Suara tidak cocok dengan peserta room ini.'],
  ['vote_venue_room_mismatch', 'Venue tidak cocok dengan room ini.'],
  ['invalid_venue_payload', 'Data venue tidak valid. Coba hitung ulang titik tengah.'],
  ['participant_identity_immutable', 'Identitas peserta tidak bisa diubah.'],
  ['could_not_generate_code', 'Gagal membuat kode room. Coba lagi.'],
  [
    'room_limit_reached',
    'Terlalu banyak room dibuat dalam waktu singkat. Tunggu sebentar lalu coba lagi.',
  ],
  [
    'room_capacity_full',
    'Tikum sedang penuh. Coba lagi beberapa saat.',
  ],
  [
    'membership_limit_reached',
    'Kamu sudah terlalu banyak bergabung dengan room aktif. Keluar dari salah satu dulu.',
  ],
  [
    'anonymous_auth_failed',
    'Gagal membuat sesi tamu. Pastikan Anonymous Sign-Ins aktif di Supabase.',
  ],
  [
    'fetch failed',
    'Tidak bisa menghubungi server. Periksa koneksi internet kamu.',
  ],
  ['network request failed', 'Koneksi internet bermasalah. Coba lagi.'],
  ['failed to fetch', 'Koneksi internet bermasalah. Coba lagi.'],
];

export function getErrorMessage(error: unknown): string {
  if (error == null) return 'Terjadi kesalahan. Coba lagi.';

  const coded = error as CodedError;
  const raw = [
    coded.code ?? '',
    coded.message ?? '',
    coded.details ?? '',
    error instanceof Error ? error.message : String(error),
  ]
    .join(' ')
    .toLowerCase();

  for (const [needle, message] of MESSAGE_MAP) {
    if (raw.includes(needle)) return message;
  }

  if (raw.includes('timeout') || raw.includes('aborted')) {
    return 'Permintaan memakan waktu terlalu lama. Coba lagi sebentar.';
  }

  if (raw.includes('jwt') || raw.includes('permission denied')) {
    return 'Akses ditolak. Pastikan kamu masih anggota room ini.';
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return 'Terjadi kesalahan. Coba lagi.';
}
