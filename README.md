# Tikum — Titik Kumpul Adil

Aplikasi mobile untuk mencari **titik kumpul yang adil** berdasarkan waktu tempuh
semua peserta, bukan sekadar titik tengah di peta. Peserta bergabung lewat kode
room 6 karakter, membagikan lokasi (GPS atau pin manual), lalu host menghitung
venue terbaik. Semua orang melihat hasilnya secara live, memberi suara, dan host
mengunci lokasi final.

Dibangun dengan **Expo + React Native + TypeScript + Supabase**, tanpa satu pun
Google Maps API berbayar. Peta memakai tile OpenStreetMap, pencarian venue memakai
Overpass API, dan waktu tempuh memakai OSRM Table API.

---

## Fitur

- **Room real-time** — peserta, lokasi, venue, dan suara tersinkron lewat Supabase
  Realtime. Tanpa refresh manual.
- **Fair-Time Midpoint** — skor keadilan dihitung dari rata-rata dan standar
  deviasi waktu tempuh, bukan jarak garis lurus.
- **Multi-mode perjalanan** — mobil, sepeda, atau jalan kaki.
- **Peta OpenStreetMap** — Leaflet di dalam WebView, tile OSM, tanpa API key.
- **Lokasi fleksibel** — GPS foreground atau pin manual yang digeser di peta.
- **Pencarian per area** — kalau venue di sekitar titik tengah tipis, host bisa
  memindahkan pusat pencarian ke area bernama seperti Jaksel atau Menteng.
- **Voting live** — satu suara per peserta, bisa diganti sebelum host mengunci.
- **Rincian ETA** — waktu tempuh tiap peserta tampil di kartu venue (diurutkan
  dari yang tercepat), dan jadi perbandingan lengkap di layar final.
- **Undang lewat QR** — host membuka QR di header room; peserta scan pakai kamera
  HP atau membuka link yang dibagikan, tanpa mengetik kode.
- **Lokasi final** — tombol deep link ke Google Maps dan Waze, plus tombol bagikan.
- **Privasi 24 jam** — room, pin, dan suara otomatis kedaluwarsa.
- **Tanpa login** — Supabase Anonymous Auth; identitas cukup nama tampilan.
- **Server-authoritative** — pembuatan room, join, dan publish venue lewat RPC
  `SECURITY DEFINER`, sehingga client tidak bisa menulis data sensitif langsung.

---

## Cara Pakai

### Yang membuat room (host)

1. Buka Tikum, isi nama tampilan, lalu pilih **Buat room**. Tentukan judul,
   kategori venue, dan mode perjalanan.
2. Bagikan room lewat ikon **QR** di header, atau salin kode 6 karakternya.
3. Tunggu minimal **2 peserta** membagikan lokasi. Host juga harus membagikan
   lokasi sendiri.
4. Di lobby, atur **radius** (0,5–10 km) dan, kalau perlu, **area pencarian**.
   Lalu tekan **Cari titik tengah**.
5. Setelah venue muncul, peserta memberi suara. Host bisa menambah venue lain
   lewat **Cari venue** atau **Lewat pin**.
6. Tekan **Kunci lokasi final** pada venue pemenang. Detail meetup siap
   dibagikan ke Google Maps atau Waze.

### Yang ikut (peserta)

1. Scan QR dari HP host, buka link undangan, atau masukkan kode 6 karakter.
2. Isi nama tampilan. Tidak perlu daftar akun.
3. Pilih **Gunakan GPS** atau **Pin manual**, lalu pastikan status berubah jadi
   **Siap**.
4. Setelah host menemukan venue, pilih satu venue. Suara bisa diganti sebelum
   host mengunci.
5. Di layar final, buka **Google Maps** atau **Waze** untuk berangkat.

### Catatan pemakaian

- Satu perangkat = satu peserta. Nama bisa diubah dengan join ulang memakai kode
  yang sama.
- Host harus tetap membuka app saat mencari venue; proses Overpass + OSRM bisa
  memakan beberapa detik.
- Kalau venue kosong, ganti area pencarian atau tambahkan venue lewat pin.
- Room, lokasi, dan suara otomatis hilang setelah **24 jam**.

---

## Cara Kerja Fair-Time Midpoint

Implementasi ada di `src/services/midpointService.ts`.

1. **Centroid** — hitung rata-rata koordinat semua peserta yang sudah siap.
2. **Discovery** — cari venue bernama di sekitar centroid lewat Overpass API.
   Radius default **2.500 m** dan bisa diatur host dari **0,5–10 km** di lobby.
   Kategori bisa cafe, restaurant, mall, park, atau semua. Hasil di-dedupe
   berdasarkan nama + jarak, lalu diambil **8 venue terdekat**. Pusat pencarian
   bisa dipindah ke area bernama tanpa mengubah perhitungan fairness.
3. **Routing** — satu request **OSRM Table API** untuk menghitung seluruh matriks
   `peserta × venue` (durasi + jarak) sekaligus.
4. **Scoring** — setiap venue dinilai dengan:

   ```text
   fairness_score = max(0, round(100 - std_dev × 2.5 - mean × 0.4))
   ```

   `mean` adalah rata-rata waktu tempuh (menit), `std_dev` adalah sebaran waktu
   tempuh. Skor tinggi berarti semua orang sampai dalam waktu yang mirip dan
   tidak ada yang dirugikan. Lima venue terbaik disimpan ke database.

Jika OSRM tidak bisa dihubungi, layanan otomatis memakai **Haversine fallback**
dengan faktor belokan dan kecepatan kota per mode perjalanan. Hasil tetap bisa
dipakai, dan UI menandai sumber routing-nya.

**Endpoint key-free yang dipakai:**

| Kebutuhan | Endpoint |
| --- | --- |
| Tile peta | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` |
| Cari venue | Overpass API (4 mirror planet-wide dengan retry) |
| Cari nama venue | Photon `https://photon.komoot.io/api/` |
| Cari area | Overpass `place` node + Photon reverse/forward |
| Mobil | `https://router.project-osrm.org` |
| Sepeda | `https://routing.openstreetmap.de/routed-bike` |
| Jalan kaki | `https://routing.openstreetmap.de/routed-foot` |
| Navigasi | Deep link Google Maps & Waze |

> Layanan publik ini punya fair-use policy. Untuk trafik produksi besar, pasang
> instance OSRM/Overpass sendiri atau gunakan penyedia berbayar. Tile OSM wajib
> menampilkan atribusi `© OpenStreetMap contributors` (sudah ada di peta).

### Venue yang tidak ada di OpenStreetMap

Host bisa menambahkan venue sendiri dari layar voting:

- **Cari venue** memakai Photon untuk mencari nama tempat di sekitar titik
  tengah. Ini menemukan tempat yang tag OSM-nya bukan kafe, misalnya taman atau
  atraksi.
- **Lewat pin** membiarkan host menggeser peta dan menamai tempatnya sendiri.
  Jalur ini tidak bergantung pada database mana pun.

Venue manual tetap dihitung dengan rumus keadilan yang sama: waktu tempuh semua
peserta diambil lewat OSRM (atau Haversine jika OSRM mati), lalu daftar venue
diterbitkan ulang lewat `publish_midpoint`. Karena itu, menambah venue setelah
ada suara akan mengosongkan suara yang sudah masuk.

### Mencari di area lain

Kadang titik tengah jatuh di daerah yang datanya tipis, misalnya pinggir Bekasi.
Host bisa memindahkan **pusat pencarian** ke area bernama tanpa mengubah cara
skor dihitung:

1. Buka **Cari di area lain** dari lobby atau layar voting. Jendela ini juga
   terbuka otomatis kalau pencarian pertama tidak menemukan venue.
2. Pilih salah satu saran di sekitar titik tengah, atau ketik sendiri nama
   area seperti `Jaksel`, `Menteng`, atau `Bekasi`.
3. App mencari venue dalam radius yang sama di sekitar pusat area itu.
4. Waktu tempuh **semua peserta asli** ke tiap venue tetap dihitung lewat OSRM,
   lalu fairness score diurutkan seperti biasa.

Yang perlu diketahui:

- Area hanya pusat pencarian, bukan hasil akhir. Hasil final tetap venue
  konkret yang bisa dibuka di Google Maps atau Waze.
- Saran area diambil dari node `place` OpenStreetMap dan Photon reverse/forward,
  jadi tetap tanpa API key.
- Singkatan umum seperti `jaksel`, `jakpus`, `jakbar`, `jaktim`, `jakut`,
  `jogja`, `sby`, dan `bdg` diterjemahkan otomatis.
- Area dibatasi maksimal **25 km** dari titik tengah peserta supaya pencarian
  tidak pindah ke kota lain yang jelas tidak adil. Kalau lebih jauh, pilihan
  ditandai dan tidak bisa dipakai.
- Area pilihan hanya disimpan di layar host, tidak masuk database. Mengganti
  area menerbitkan ulang daftar venue lewat `publish_midpoint`, sehingga suara
  lama otomatis dikosongkan.
- Kalau area itu juga kosong, host masih bisa memakai **Tambah lewat pin**.

### Bagikan room lewat QR

Ikon QR di header room membuka sheet undangan. Dari situ host atau peserta bisa:

- menampilkan QR yang mengarah ke `tikum://room/KODE`;
- menyalin kode room atau link undangan;
- membuka share sheet Android untuk mengirim link ke WhatsApp dan sejenisnya.

QR dibuat di perangkat memakai `react-native-qrcode-svg`, tanpa layanan tambahan.
Karena isinya deep link, QR hanya membuka room kalau Tikum sudah terpasang di HP
tujuan. Kalau belum, peserta tetap bisa memasukkan kode 6 karakter secara manual.

---

## Tema & tampilan

Tampilan memakai satu palet kertas hangat dengan dua mode: terang `#F3EFE6` dan
gelap `#15120E`. Default mengikuti sistem, dan bisa diganti manual dari beranda
maupun dari header room.

- Token warna ada di `src/theme/palette.ts`. Jangan menulis hex langsung di layar.
- Skala tipografi ada di `src/theme/type.ts` (`TYPE.display` sampai `TYPE.micro`).
- Aksen ember hanya untuk aksi utama, pilihan aktif, dan satu angka penting.
- Hijau hanya untuk status siap/sukses; amber untuk peringatan; merah untuk error.
- Peta ikut tema lewat prop `palette` dan `mode` di `OsmMapView`.

Logo kompas disimpan sebagai SVG di `assets/brand/tikum-logo.svg` (manifest
C2PA-nya ikut disimpan). PNG untuk iOS icon, Android adaptive icon, splash
screen, dan mark di layar loading semuanya dihasilkan dari file itu:

```bash
npm run brand:assets
```

Splash screen memakai latar `#F3EFE6` untuk mode terang dan `#15120E` untuk mode
gelap, dengan logo di tengah. Expo Go menampilkan ikon aplikasi sebagai ganti
splash native, jadi tampilan splash final hanya bisa dicek di APK/AAB.

---

## Stack

- Expo SDK 58, React Native 0.88, React 19, Expo Router 58
- TypeScript 6 (strict)
- NativeWind 4 + Tailwind CSS 3
- `react-native-webview` + Leaflet 1.9.4 (tile OSM, tanpa API key)
- Supabase Postgres, Realtime, Anonymous Auth
- TanStack Query v5 + Zustand (dengan AsyncStorage)
- `expo-location`, `expo-clipboard`, `expo-haptics`, `expo-linking`

---

## Struktur Proyek

```text
Tikum/
├─ app/
│  ├─ _layout.tsx           # auth gate, provider, setup screen
│  ├─ index.tsx             # home: buat / gabung room
│  └─ room/[code].tsx       # lobby → voting → final (satu layar)
├─ assets/
│  ├─ brand/tikum-logo.svg  # sumber logo
│  └─ images/               # icon, adaptive icon, splash, mark (generated)
├─ scripts/
│  └─ generate-brand-assets.mjs
├─ src/
│  ├─ components/
│  │  ├─ OsmMapView.tsx     # peta OSM + marker + picker
│  │  └─ ui/                # Button, Card, TextField, Badge, dll.
│  ├─ features/room/        # LobbyStage, VotingStage, AreaPickerModal, ShareRoomModal, dll.
│  ├─ hooks/                # data, realtime, mutation, membership
│  ├─ lib/                  # supabase, auth, query client & keys
│  ├─ services/
│  │  ├─ midpointService.ts # algoritma inti + deep link
│  │  ├─ areaSearchService.ts # saran & pencarian area tanpa key
│  │  └─ roomService.ts     # RPC & query room
│  ├─ store/sessionStore.ts # nama & warna avatar (persisted)
│  ├─ types/database.ts     # tipe Database + row types
│  └─ utils/                # geo, waktu, warna, voting, error
├─ supabase/
│  ├─ schema.sql            # tabel, index, trigger, RLS, RPC, Realtime
│  ├─ rate-limit.sql        # batas room & keanggotaan aktif
│  └─ cleanup-cron.sql      # jadwal pg_cron hapus room kedaluwarsa
├─ .env.example
├─ app.json
├─ eas.json
└─ package.json
```

---

## Prasyarat

- Node.js **22.13+** dan npm (SDK 58 mensyaratkan Node 22.13 ke atas)
- Akun [Supabase](https://supabase.com) (free tier cukup)
- Aplikasi **Expo Go** di HP, atau emulator Android/iOS
- (Opsional) Akun [Expo](https://expo.dev) + EAS CLI untuk build standalone

---

## 1. Setup Supabase

### 1.1 Buat project

1. Buka [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Simpan **Project URL** dan **anon public key** dari **Project Settings → API**.

### 1.2 Aktifkan Anonymous Sign-Ins

Buka **Authentication → Providers → Anonymous Sign-Ins** → aktifkan.

Aplikasi memakai `supabase.auth.signInAnonymously()` agar pengguna bisa langsung
masuk tanpa email. Sesi disimpan di AsyncStorage dan diperbarui otomatis.

### 1.3 Jalankan schema

1. Buka **SQL Editor** di dashboard Supabase.
2. Salin seluruh isi `supabase/schema.sql`.
3. Klik **Run**.

Script ini bersifat idempotent untuk tabel/index/policy utama, membuat:

- 4 tabel: `rooms`, `participants`, `venue_candidates`, `votes`
- Index untuk lookup room, peserta, venue, dan suara
- Trigger kapasitas 25 peserta, proteksi identitas peserta, guard update room,
  konsistensi vote, dan `updated_at`
- Fungsi helper RLS + RPC: `create_room`, `join_room`, `publish_midpoint`
- Policy RLS member-only, grant tabel, dan publikasi Realtime

### 1.4 (Opsional) Pembersihan otomatis

Room kedaluwarsa setelah 24 jam dan tidak lagi bisa diakses. Untuk menghapus
datanya dari database secara berkala:

1. Aktifkan ekstensi **pg_cron** di **Database → Extensions**.
2. Buka `supabase/cleanup-cron.sql`, salin isinya ke SQL Editor, lalu **Run**.

File terpisah dari `schema.sql` karena `pg_cron` harus aktif lebih dulu. Kalau
jadwal ini tidak dijalankan, join tetap ditolak setelah 24 jam (dijaga di RPC
`join_room`), tetapi barisnya masih tersimpan dan masih bisa dibaca anggota lama.

### 1.5 Verifikasi Realtime

Buka **Database → Replication** dan pastikan keempat tabel ada di publication
`supabase_realtime`. Schema sudah menambahkannya otomatis.

### 1.6 Batasi penyalahgunaan

Publishable key sengaja bisa dilihat siapa pun, termasuk lewat APK. Itu aman
karena RLS menjaga data antar-room, tetapi tidak mencegah orang membuat room
sendiri sampai kuota gratis habis. Jalankan `supabase/rate-limit.sql` di SQL
Editor sebelum membagikan app ke orang banyak.

Guard-nya:

- maksimal **3 room per host per jam**;
- maksimal **500 room aktif** untuk seluruh project;
- maksimal **20 room aktif** per peserta.

Angkanya ada di bagian atas file dan bisa diubah. File ini idempotent, jadi
boleh dijalankan ulang. Pasang juga usage alert di dashboard Supabase supaya
kamu mendapat notifikasi saat bandwidth atau jumlah user aktif naik tajam.

---

## 2. Environment

Salin example lalu isi kredensial:

```powershell
# PowerShell (Windows)
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Isi `.env`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key

# Opsional: ganti tile provider OSM (harus mendukung {z}/{x}/{y})
# EXPO_PUBLIC_OSM_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
```

> Gunakan **anon/public key** saja. Jangan pernah menaruh `service_role` key di
> aplikasi mobile.
>
> Jika `.env` belum diisi, aplikasi tidak crash. Ia menampilkan layar setup
> berisi instruksi konfigurasi.

---

## 3. Install & Jalankan

Pastikan Node.js 22.13+:

```bash
node -v
npm install
npx expo start -c
```

Scan QR code dengan **Expo Go** (Android/iOS), atau tekan `a` / `i` untuk
emulator. Project ini memakai **SDK 58**, dan Expo Go versi terbaru di Play
Store/App Store sudah mendukung SDK 58, jadi tidak perlu sideload APK Expo Go
lagi.

Jika HP dan laptop tidak menemukan satu sama lain, jalankan tunnel:

```bash
npx expo start --tunnel
```

Perintah lain:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm run android     # expo start --android
npm run ios         # expo start --ios
```

### Catatan penting: peta tanpa API key

`OsmMapView.tsx` merender Leaflet 1.9.4 di dalam `react-native-webview`. Karena
itu **tidak ada Google Maps SDK key, tidak ada akun Google Cloud, dan tidak ada
biaya** — baik di Expo Go maupun di APK/AAB produksi.

- Tile memakai `https://tile.openstreetmap.org/{z}/{x}/{y}.png` secara default.
  Bisa diganti lewat `EXPO_PUBLIC_OSM_TILE_URL` di `.env` (format harus
  mendukung `{z}/{x}/{y}`).
- Aset Leaflet (JS + CSS) dimuat dari jsDelivr, jadi peta butuh koneksi internet.
- Atribusi **© OpenStreetMap contributors** ditampilkan di sudut kiri bawah.
- Marker peserta, marker venue, garis ke venue terpilih, dan pin manual
  semuanya dikirim ke WebView lewat `injectJavaScript`.
- Overpass dan OSRM tidak berubah sama sekali; keduanya tetap kebalikan dari
  API berbayar Google.

---

## 4. Build dengan EAS

Install EAS CLI dan login:

```bash
npm install -g eas-cli
eas login
eas build:configure
```

Build preview APK (internal, bisa langsung di-install di HP):

```bash
eas build --platform android --profile preview
```

Build produksi Android (AAB untuk Play Store):

```bash
eas build --platform android --profile production
```

Build iOS:

```bash
eas build --platform ios --profile production
```

Profil build ada di `eas.json`:

- `development` — development client
- `preview` — APK internal
- `production` — AAB rilis dengan auto-increment versi

### Publish ke Google Play

Sebelum upload, siapkan:

1. **Ikon dan splash** — sudah dikonfigurasi di `app.json`; asetnya ada di
   `assets/images/`. Kalau logo berubah, jalankan `npm run brand:assets` untuk
   meregenerasi icon, adaptive icon, splash, dan mark.
2. **Peta tanpa key** — tidak perlu Google Maps SDK key. Peta memakai Leaflet +
   tile OpenStreetMap di dalam WebView, termasuk di APK/AAB produksi. Yang perlu
   dipastikan hanya koneksi internet dan atribusi OSM.
3. **Privacy policy** — wajib karena aplikasi mengumpulkan lokasi. Jelaskan
   bahwa lokasi hanya dipakai untuk menghitung titik temu, terlihat oleh
   peserta room, dan dihapus otomatis dalam 24 jam.
4. **Akun Google Play Console** — biaya pendaftaran sekali $25.
5. **Data safety form** — deklarasikan collection lokasi (approximate + precise),
   data dihapus otomatis, dan tidak dibagikan ke pihak ketiga.

Play Store mewajibkan **target Android 16 (API 36)** untuk app baru sejak
31 Agustus 2026. SDK 58 sudah memenuhi syarat ini. Upload AAB:

```bash
eas submit --platform android --profile production
```

Alur yang disarankan: **internal testing** dulu → **closed testing** → baru
**production**. Review Google biasanya 1–7 hari. Untuk iOS, App Store
memerlukan akun Apple Developer ($99/tahun).

Untuk App Store / Play Store, lengkapi juga metadata di `app.json` sebelum
submit. Ikon dan splash Tikum sudah memakai aset brand sendiri, bukan placeholder
Expo; kalau berubah, regenerasi lewat `npm run brand:assets`.

---

## 5. Model Data & RPC

### Tabel

| Tabel | Isi |
| --- | --- |
| `rooms` | Kode, judul, kategori, mode perjalanan, host, status, venue final, kedaluwarsa |
| `participants` | Nama, warna avatar, lat/lng, label lokasi, status siap |
| `venue_candidates` | Hasil Overpass + skor, rata-rata, standar deviasi, matriks waktu tempuh |
| `votes` | Satu suara per peserta per room |

### RPC

| RPC | Fungsi |
| --- | --- |
| `create_room(...)` | Membuat room + peserta host secara transaksional, kode dibuat server |
| `join_room(code, ...)` | Join atau update nama; aman untuk non-member karena `SECURITY DEFINER` |
| `publish_midpoint(room_id, venues)` | Validasi host, ganti venue + reset vote, set status `voting` |
| `delete_expired_rooms(grace)` | Hapus room kedaluwarsa beserta data anak (service role/cron) |

Penulisan multi-baris selalu lewat RPC agar atomik dan tervalidasi server.

### Status room

```text
gathering → voting → decided
```

- `gathering` — peserta membagikan lokasi, host mencari titik tengah.
- `voting` — venue sudah tersedia, peserta memilih.
- `decided` — host mengunci venue final; voting berhenti.

---

## 6. Keamanan & RLS

- Room hanya bisa di-`SELECT` oleh peserta room (`is_room_member`).
- `INSERT` room/peserta/venue tidak diberikan ke client; hanya lewat RPC.
- Peserta hanya bisa mengubah barisnya sendiri dan tidak bisa mengubah
  `id`, `room_id`, atau `user_id` (dijaga trigger).
- Vote hanya bisa ditulis saat room berstatus `voting` dan hanya untuk venue di
  room tersebut.
- Hanya host yang bisa mengubah room dan mengunci venue final.
- `selected_venue_id` divalidasi harus milik room yang sama.
- Kapasitas maksimum 25 peserta ditegakkan trigger.
- Semua room dan lokasi hilang setelah 24 jam.

---

## 7. Layanan Eksternal Tanpa API Key

| Layanan | Batasan praktis | Fallback |
| --- | --- | --- |
| Overpass API | Publik, bisa lambat/rate-limited | 4 mirror + timeout 18 dtk |
| OSRM demo | Fair-use, cocok untuk demo | Haversine + faktor rute |
| Tile OSM | Wajib atribusi, jangan bulk-download | Ganti URL tile |

Jika semua mirror Overpass gagal, pengguna mendapat pesan yang bisa ditindaklanjuti
dan bisa mencoba lagi. Jika OSRM gagal, hasil tetap muncul dengan estimasi
Haversine.

---

## 8. Keterbatasan Data & Jalur ke Depan

Tikum sengaja berjalan tanpa API berbayar. Konsekuensinya, cakupan venue tidak
akan pernah identik dengan Google Maps. Bagian ini mencatat seberapa jauh
selisihnya, apa yang bisa dilakukan gratis, dan apa yang berubah kalau nanti ada
budget untuk Google Places API.

### 8.1 Seberapa lengkap data sekarang

Benchmark diambil pada radius 2 km dari lima titik kota, memakai filter yang
sama dengan aplikasi (kafe, resto, mal, taman). Overture dihitung dalam kotak
lalu dinormalisasi ke luas lingkaran (faktor 0,785). Angka Overture belum
diduplikasi, jadi keuntungan nyatanya sedikit lebih kecil dari tabel ini.

| Kota | Overture | OSM | Selisih |
| --- | ---: | ---: | ---: |
| Jakarta | ~1.214 | 135 | 9,0x |
| Bekasi | ~196 | 8 | 24x |
| Bandung | ~1.257 | 750 | 1,7x |
| Surabaya | ~1.073 | 268 | 4,0x |
| Denpasar | ~1.028 | 233 | 4,4x |
| **Total** | **~4.767** | **1.394** | **3,4x** |

Per kategori:

| Kategori | Overture | OSM | Catatan |
| --- | ---: | ---: | --- |
| Kafe | ~2.377 | 311 | Overture jauh lebih lengkap |
| Resto | ~2.168 | 802 | Overture lebih lengkap |
| Mal | ~42 | 40 | Dua-duanya tipis |
| Taman | ~180 | 241 | OSM justru lebih lengkap |

Kesimpulan penting: **jangan mengganti OSM, gabungkan.** Overture menang di
kafe/resto, OSM menang di taman, dan mal tetap perlu pin manual. Kombinasi
keduanya menaikkan jumlah kandidat sekitar 3,5–4x.

Contoh paling jelas adalah Bekasi: OSM hanya punya 8 tempat dalam radius 2 km,
sementara Overture punya sekitar 196. Inilah penyebab pesan "Tidak ada venue"
yang muncul di area dengan pemetaan OSM tipis.

### 8.2 Kenapa masih berbeda dari Google

- Google punya **listing milik pemilik usaha** (Google Business Profile), jam
  buka, rating, foto, dan status buka/tutup. Tidak ada dataset gratis yang
  menyediakan ini.
- OSM diisi sukarela, jadi cakupannya sangat bergantung pada kota.
- Overture adalah agregasi data Meta dan Microsoft. Jauh lebih besar dari OSM,
  tetapi tetap bukan listing langsung dari pemilik.
- Semua API gratis tanpa key (Overpass, Photon, Nominatim) berakar dari OSM,
  jadi cakupannya sama saja.

Target realistis setelah penggabungan: sekitar **80–90%** listing Google di kota
besar untuk kafe/resto, dan **50–70%** di kota kecil. Jam buka, rating, dan foto
tetap tidak ada.

### 8.3 Solusi gratis: database venue sendiri

Ini jalur yang direkomendasikan kalau suatu hari mau mengejar cakupan Google
tanpa biaya per request.

**Sumber dan lisensi**

| Sumber | Lisensi | Peran |
| --- | --- | --- |
| Overture Places | CDLA-Permissive 2.0 | Pondasi kafe, resto, mal |
| Foursquare OS Places | Apache 2.0 | Tambahan POI usaha |
| OpenStreetMap | ODbL 1.0 | Taman dan data lokal |
| Pin manual host | Milik sendiri | Ekor panjang yang tidak ada di mana pun |

Semua boleh digabung. Kewajibannya: atribusi `© OpenStreetMap contributors` dan
atribusi Overture, serta menyimpan kolom `source` per baris. Jangan
mendistribusikan dump database gabungan, karena bagian turunan OSM bisa terkena
share-alike ODbL.

**Langkah pengerjaan**

1. Tarik subset Indonesia dari Overture memakai DuckDB langsung dari S3 (tanpa
   mengunduh dataset global). Filter bounding box Indonesia dan kategori yang
   dipakai. Hasil: file parquet sekitar 150–400 MB.
2. (Opsional) Impor Foursquare OS Places untuk wilayah yang sama.
3. Buat tabel `places` di Postgres + PostGIS: `name`, `category`, `address`,
   `location`, `confidence`, `source`. Tambahkan index GIST pada `location`.
4. Dedup tiga sumber: nama dinormalisasi (huruf kecil, buang kata "cabang",
   "resto", dan sejenisnya), jarak < 50 m, kategori sama. Simpan atribut terbaik
   dari masing-masing sumber.
5. Ganti panggilan Overpass di `midpointService.ts` dengan satu RPC
   `search_nearby(lat, lng, radius, kategori)`.
6. Pertahankan Overpass dan Photon sebagai fallback, dan pin manual sebagai
   jaring terakhir.

**Perkiraan waktu dan ukuran**

| Tahap | Waktu proses | Ukuran |
| --- | --- | --- |
| Tarik subset Indonesia | 30–60 menit | 150–400 MB |
| Dedup + normalisasi | 5–15 menit | — |
| Impor + index PostGIS | 10–35 menit | ± 1,3x ukuran data |
| Total pengerjaan kode | 1–2 hari kerja | — |

**Batasan penyimpanan:** Supabase free tier hanya 500 MB. Kalau subset terlalu
besar, urutan opsinya: simpan hanya kategori yang dipakai, buang kolom yang tidak
perlu, lalu pindah ke Postgres kecil di VPS bila masih tidak muat. Storage laptop
tidak menjadi masalah karena data di-stream dari S3, bukan diunduh seluruhnya.

**Hasil yang diharapkan:** app tidak lagi bergantung pada mirror Overpass yang
sering mati, pencarian jauh lebih cepat, dan kandidat venue naik sekitar 3,5–4x.

### 8.4 Solusi berbayar: Google Places API

Dipertimbangkan hanya kalau butuh jam buka, rating, foto, atau cakupan di atas
90%. Yang berubah:

**Arsitektur**

- **Jangan pernah menaruh key di aplikasi.** Key di APK bisa diekstrak.
- Panggil Google lewat **Supabase Edge Function** sebagai proxy. Key disimpan di
  environment function, bukan di bundle.
- Batasi key di Google Cloud Console: API restriction ke **Places API (New)**
  saja, plus Android app restriction (package name + SHA-1 keystore). Pasang
  budget alert dan quota cap harian.

**Biaya**

- Text/Nearby Search masuk tier Pro: sekitar **5.000 panggilan gratis per bulan**,
  lalu sekitar **$32 per 1.000 panggilan**.
- Harga Google bisa berubah. Selalu cek halaman pricing resmi sebelum memutuskan.
- Tambahkan rate limit per room/peserta di Edge Function supaya kuota tidak
  habis oleh satu pengguna.

**Batasan hukum yang wajib dipatuhi**

- Konten Places tidak boleh disimpan atau di-cache lebih dari **30 hari**.
- Konten Places tidak boleh dipakai untuk membangun atau mengisi database lain,
  termasuk database pesaing.
- Jadi hasil Google **tidak boleh** dimasukkan ke tabel `places` gabungan. Google
  hanya boleh menjadi sumber live saat user mencari, ditampilkan terpisah dengan
  atribusi.

**Yang didapat:** jam buka, rating, jumlah ulasan, foto, dan cakupan listing yang
jauh lebih rapat. **Yang hilang:** status "tanpa API key" dan biaya variabel per
penggunaan.

**Jangan lakukan:**

- Menaruh key Google di `.env` yang ikut ter-bundle ke APK.
- Commit key ke repository, atau mengirimnya lewat chat/issue.
- Menyalin hasil Google ke database sendiri.
- Memakai key tanpa restriction dan tanpa quota cap.

Kalau sebuah key pernah terekspos, anggap bocor: rotate di Google Cloud Console,
lalu buat key baru dengan restriction.

### 8.5 Ringkasan keputusan

| Kebutuhan | Jalur |
| --- | --- |
| Tetap gratis, tanpa key, cakupan lebih baik | Overture + OSM + pin manual |
| Butuh jam buka / rating / foto | Google Places lewat proxy (berbayar) |
| Butuh keduanya | Database gratis untuk pencarian, Google hanya untuk detail live |
| Baru mulai, ingin hasil cepat | Pilot Jabodetabek dulu, lalu perluas |

---

## 9. Scripts

| Script | Fungsi |
| --- | --- |
| `npm start` | Jalankan Expo dev server |
| `npm run android` | Buka di emulator/perangkat Android |
| `npm run ios` | Buka di simulator iOS |
| `npm run typecheck` | Cek TypeScript tanpa emit |
| `npm run lint` | ESLint via `expo lint` |

---

## 10. Troubleshooting

**Layar "Supabase belum terhubung"**
`.env` belum ada atau masih berisi placeholder. Isi URL + anon key, lalu restart
Expo dengan cache bersih:

```bash
npx expo start -c
```

**"Gagal menyiapkan sesi tamu"**
Anonymous Sign-Ins belum aktif di Supabase, atau URL/key salah. Aktifkan di
**Authentication → Providers → Anonymous Sign-Ins**.

**Room tidak ditemukan**
Kode salah, room sudah kedaluwarsa (>24 jam), atau schema belum dijalankan.
Pastikan kode 6 karakter dan room masih aktif.

**"Project is incompatible with this version of Expo Go"**
Update Expo Go dari Play Store/App Store. Project ini memakai SDK 58, dan versi
Expo Go di store sudah mendukung SDK 58. Jika masih muncul, hapus cache lalu
jalankan `npx expo start -c`.

**Peta kosong di build Android**
Peta butuh internet karena Leaflet dan tile dimuat dari jaringan. Cek koneksi,
lalu pastikan `EXPO_PUBLIC_OSM_TILE_URL` (jika diisi) memakai format
`{z}/{x}/{y}` dan masih bisa diakses. Kalau tile utama sedang down, ganti ke
mirror tile OSM lain. Tidak ada Google Maps SDK key yang perlu dipasang.

**Pencarian venue gagal / lambat**
Overpass publik sedang sibuk. Coba lagi beberapa saat, pilih kategori yang lebih
spesifik, atau pasang mirror/instance sendiri.

**QR tidak membuka room**
Pastikan Tikum sudah terpasang di perangkat yang memindai. Kamera bawaan Android
biasanya menampilkan link `tikum://...`; ketuk link itu. Kalau aplikasi kamera
tidak mendukung custom scheme, ketik kode 6 karakter secara manual.

**Realtime tidak update**
Pastikan keempat tabel ada di publication `supabase_realtime` dan RLS tidak
memblokir `SELECT`. Cek juga koneksi jaringan; aplikasi tetap melakukan polling
cadangan setiap 45 detik.

---

## 11. Catatan Versi & Upgrade SDK 58

Project ini sudah dimigrasikan dari Expo SDK 52 ke **SDK 58**. Perubahan utama:

- **New Architecture** sekarang satu-satunya mode. Field `newArchEnabled` di
  `app.json` sudah dihapus karena tidak lagi dikenali schema SDK 58.
- **Reanimated 4** memakai `react-native-worklets`. Plugin Babel-nya sudah
  ditambahkan otomatis oleh preset `nativewind/babel`, jadi tidak perlu ditulis
  manual di `babel.config.js`.
- **Babel overrides** lama (106 entri `@babel/*`) sudah dihapus. `npm install`
  sekarang bersih tanpa `ETARGET`.
- **TypeScript 6** tidak lagi mendukung `baseUrl`; alias `@/*` sekarang
  di-resolve langsung dari `tsconfig.json`.
- **React Native 0.88 Strict TypeScript API** mengubah beberapa tipe. Penyesuaian
  yang dilakukan: `StyleSheet.absoluteFillObject` → `StyleSheet.absoluteFill`
  dan `showsPointsOfInterest` → `showsPointsOfInterests`.
- **React 19 + React Compiler lint** menghapus beberapa pola lama. Effect yang
  hanya menyinkronkan state turunan diganti dengan nilai hasil derivasi, dan
  pembacaan ref saat render diganti dengan state initializer.

Beberapa dependency sengaja dipasang langsung di root:

- `expo-asset` — dibutuhkan `@expo/metro-config` saat membaca aset.
- `expo-font` — peer dependency wajib `@expo/vector-icons`.
- `react-native-worklets` — peer Reanimated 4 dan NativeWind.
- `react-native-svg` — peer dependency `react-native-qrcode-svg` untuk QR undangan.

Versi utama yang terpasang saat ini:

- `expo@58.1.x`
- `react-native@0.88.x`
- `react@19.3.x`
- `expo-router@58.0.x`
- `@supabase/supabase-js@2.x`
- `@tanstack/react-query@5.x`
- `nativewind@4.2.7`
- `typescript@6.0.x`

Node.js minimum: **22.13**.

---

## Checklist Uji Cepat

1. Isi `.env`, jalankan `npx expo start -c`, buka di dua perangkat/emulator.
2. Buat room di perangkat A, buka ikon QR di header, lalu scan dari perangkat B.
   Kalau kamera tidak bisa, gabung memakai kode 6 karakter.
3. Bagikan lokasi di kedua perangkat (GPS atau pin manual).
4. Host menekan **Cari Titik Tengah Adil**; pastikan muncul 5 venue. Coba juga
   ganti **Area pencarian** ke `Jaksel` atau area lain.
5. Kedua perangkat memberi suara; pastikan hitungan live dan rincian ETA tiap
   peserta tampil di kartu venue.
6. Host mengunci venue; kedua perangkat pindah ke layar final.
7. Uji tombol Google Maps, Waze, dan bagikan detail meetup.
8. Pastikan `npm run typecheck` dan `npm run lint` bersih.

---

Dibuat untuk meetup yang adil: **ketemu di tengah, adil buat semua.**
