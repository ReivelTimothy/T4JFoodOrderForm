# TFJ Christmas Dinner — Guided Meal Selection v0.3.4

Sabtu, 19 Desember 2026 · 18.30 WIB · Bluewell Coffee Roaster · Cream / Maroon. Aplikasi satu acara, maksimal 30 peserta, tanpa spreadsheet. Harga hanya digunakan server dan admin. Alokasi normal Rp120.000 sebelum pajak/service.

Jika berpindah dari v0.3 atau v0.3.1: struktur data sama. Untuk mode lokal, hentikan server lalu salin `.local/state.json` dari folder lama ke folder baru bila sudah ada peserta/pesanan. Jika backend Apps Script masih memakai v0.3, perbarui Core.gs dan buat versi deployment baru pada deployment yang sama. Jika sudah v0.3.1, backend tidak berubah. Deploy ulang frontend/API; data tidak perlu direset.

## 1. Mulai di VS Code (Windows)

- Hentikan server v0.3: Ctrl+C. Ekstrak ZIP ini ke folder baru, misalnya `E:\NatalT4J\TFJ_Bluewell_Order_v0.3.4` (jangan timpa data lama). Root ZIP langsung berisi `package.json`.
- Buka folder tersebut melalui File > Open Folder. Terminal > New Terminal. Node.js 22+; Node 24 yang sudah terpasang cukup.

```cmd
npm start
```

Tidak perlu `npm install` atau Live Server. Buka http://localhost:3000 untuk peserta, http://localhost:3000/admin untuk peserta (admin), http://localhost:3000/admin/rekap untuk rekap, dan http://localhost:3000/settings untuk pengaturan. Semua halaman admin memakai login yang sama. Username `TeensForJesus`; password sesuai konfigurasi privat `.env` yang dibawa dari versi sebelumnya. Jangan membagikan ZIP atau `.env` ke peserta. Ganti password sebelum deployment bila pernah dibagikan.

Daftar peserta awal kosong pada instalasi baru. Tambahkan nama per baris di admin > Peserta. Ubah alokasi per nama jika diperlukan, tanpa restart. Data mode lokal ada di `.local/state.json`, tidak ikut otomatis pindah dari folder versi lama. Jika sudah ada pesanan nyata pada versi lama, ekspor backup dulu dan masukkan ulang melalui admin setelah memeriksa aturan satu menu/kategori dan transportasi. Tidak ada migrasi otomatis. Gunakan backend baru untuk versi ini bila masih dalam tahap tes.

## 2. Alur peserta dan panitia

1. Langsung pilih nama peserta; poster dihapus, logo dan informasi acara tetap ada.
2. Pilih satu makanan utama. Alert menyebut alokasi standar sekali; tidak ada harga atau saldo pada kartu, detail, ringkasan, atau bukti konfirmasi. Indikator dihitung berdasarkan menu aktif dan alokasi peserta: kombinasi minuman+dessert, minuman atau dessert, hanya minuman, hanya dessert, atau makanan utama saja. Indikator lengkap berarti ada setidaknya satu kombinasi, bukan semua kombinasi tersedia.
3. Wajib buka detail menu, foto dan opsi wajib tersedia. Dua saus Combo Meal berbeda; tidak ada add-on/upgrade, beans, blend, susu, oz atau deskripsi bahan panjang. Suhu Panas/Dingin hanya jika kedua opsi tersedia. Keterangan khusus hubungi panitia.
4. Setelah makanan, sistem hanya menawarkan minuman yang terjangkau dengan indikator hijau “Dessert masih tersedia” atau kuning “Tanpa pilihan dessert”, dihitung dari pilihan makanan, minuman, alokasi peserta dan dessert aktif; setelah minuman hanya dessert yang terjangkau. Maksimum satu per kategori. Minuman/dessert boleh dilewati, tahap tanpa opsi otomatis dilewati. Ubah menu sebelumnya dapat mereset pilihan berikutnya. Draft tab disimpan sementara; server tetap memvalidasi ulang saat submit.
5. Ringkasan dengan foto; ketuk kartu untuk mengedit varian, mengganti menu, atau menghapus pilihan opsional melalui detail. Keberangkatan Ya/Tidak wajib. Konfirmasi menyimpan pesanan satu kali.
6. Admin dibagi tiga halaman: `/admin` untuk daftar peserta, alokasi, dan edit/batal pesanan; `/admin/rekap` untuk tabel konsumsi dan keberangkatan; `/settings` untuk tutup/buka pemesanan, stok dan backup JSON. Rekap menu agregat dan tombol ekspor global dihapus. Kedua tabel bisa diunduh masing-masing sebagai CSV (Excel-compatible) atau dicetak/disimpan PDF lewat dialog print browser. CSV total berupa angka rupiah, tampilan tabel diformat rupiah. Backup JSON adalah ekspor, belum ada restore otomatis. Catatan tambahan diisi admin melalui edit pesanan.

## Pengujian lokal

```cmd
npm test
npm run test:api
```

12 unit test (termasuk GAS simulasi) dan HTTP integration lulus saat pembuatan ZIP. UI dengan API simulasi lulus pada 320/360/412/768/1280 px, termasuk dua saus, indikator minuman, transportasi, tiga halaman admin terpisah, unduhan CSV masing-masing tabel, backup JSON, dan buka/tutup pemesanan. Pengujian browser dengan API live diblokir oleh lingkungan pengujian. Pengujian HP fisik, print PDF, Apps Script real, dan Vercel belum dilakukan. Opsional UI test: `python tests/ui-offline.py` (Python Playwright + Chromium, konfigurasi `CHROMIUM_PATH`).

Android: Chrome desktop F12 > Ctrl+Shift+M; HP asli sambungkan Wi-Fi yang sama, cari IPv4 laptop dengan `ipconfig`, buka `http://IP-LAPTOP:3000`. Izinkan Node.js di Windows Firewall hanya untuk jaringan Private bila diperlukan. Jangan gunakan password produksi melalui HTTP lokal yang tidak tepercaya.

## 3. Backend online (Google Apps Script)

**Selesaikan tes lokal dulu.** Mode lokal tidak dapat diandalkan untuk deployment Vercel karena storage lokal serverless tidak persisten. Gunakan backend Apps Script agar semua HP memakai data terpusat. Konfigurasi berikut belum dilakukan pada akun panitia.

1. Jalankan `npm run build:gas` jika ada perubahan katalog atau core. Tiga file `backend/Storage.gs`, `backend/Core.gs`, `backend/Catalog.gs` sudah tersedia dan sinkron.
2. Buat secret acak:

```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

3. Buka https://script.google.com/ > New project > beri nama TFJ Christmas Dinner. Buat tiga file Script dengan nama Storage, Core, Catalog, salin isi masing-masing file `.gs` dari VS Code. Buang fungsi default yang tidak diperlukan. Jika sudah memiliki deployment v0.3.1, gunakan deployment yang sama; backend tidak berubah pada v0.3.2.
4. Project Settings > Script Properties > Add script property: `GAS_SECRET` = secret acak langkah 2. Jangan menaruh secret pada kode publik atau repository.
5. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone** (harus mendukung akses anonim untuk proxy Vercel; endpoint tetap menolak tanpa secret). Authorize. Salin URL `/exec`. Apabila kebijakan organisasi menolak akses Anyone, backend perlu opsi lain.
6. Uji backend remote melalui Node lokal: ubah `.env` `GAS_URL` menjadi URL `/exec` dan `GAS_SECRET` menjadi secret yang sama. Restart `npm start`. Tambah nama dummy di admin, kirim dan lihat pesanan, lalu batalkan/hapus nama dummy. Penyimpanan lokal tidak otomatis dipindahkan ke Apps Script; input roster asli setelah memilih backend remote. Data tetap ada saat Node dimatikan.
7. Setelah perubahan kode Apps Script, gunakan Deploy > Manage deployments > Edit > New version > Deploy. Jangan membuat storage baru tanpa kebutuhan.

Properties Service menyimpan daftar peserta di `PARTICIPANT_ROSTER`, pengaturan di `SETTINGS`, dan setiap pesanan di `ORDER_<id>`. `LockService` melindungi pengiriman bersamaan. Backup JSON via /settings adalah ekspor, bukan restore otomatis.

## 4. Deploy Vercel

1. Buat repo GitHub **private**. Dari root project:

```cmd
git init
git add .
git status --short
git commit -m "TFJ Christmas Dinner v0.3.4"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
```

Sebelum commit, pastikan `.env`, `.local` tidak terdaftar. `.gitignore` disediakan. Jangan upload ZIP berisi password ke repo. Repo private tidak berarti website private.

2. Buka https://vercel.com/ > Add New Project > import repo. Root directory adalah folder `package.json`; Framework: Other; Build Command kosong; Output Directory `public`; Node.js 22+ sesuai dukungan project. `vercel.json` disertakan.
3. Pada Environment Variables Production, set **empat** variabel: `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `GAS_URL`, `GAS_SECRET`. Gunakan username/password privat yang disepakati dan URL/secret Apps Script yang benar. Jangan gunakan prefix public. Untuk Preview, sebaiknya gunakan backend tes terpisah.
4. Deploy. Akses `/`, `/admin`, `/admin/rekap`, dan `/settings` dari minimal dua HP berbeda. Tambahkan nama uji, pesan bersamaan, cek rekap, batalkan, hapus peserta uji. Verifikasi perubahan status setelah refresh. Tambah daftar peserta asli melalui admin production. Jangan membagikan link sampai tes ini selesai.
5. Jika Backend tidak tersedia, cek semua environment variables, URL `/exec`, akses Anyone, secret, versi deployment serta Apps Script Executions/Vercel logs. Perubahan env Vercel memerlukan redeploy.

Referensi resmi: https://developers.google.com/apps-script/guides/web ; https://developers.google.com/apps-script/guides/services/quotas ; https://vercel.com/docs/project-configuration/vercel-json

## 5. Kebijakan katalog dan keamanan

- 159 entri katalog dari v0.2; 94 makanan, 59 minuman, 6 dessert. Breakfast dan Manual Brew tetap dikeluarkan, varian resmi tetap terpisah. Irish Coffee dinonaktifkan secara default sampai panitia memverifikasi komposisinya. Admin dapat mengaktifkannya kembali jika sesuai. Harga dan referensi PDF kini berada di `data/`, bukan folder `public/`.
- Foto asli dari PDF, bukan AI. Jika foto tidak tersedia, tampilkan placeholder. Foto bersama ditandai di detail. Tag pedas dan alergen tidak menjamin keamanan; konfirmasi restoran. Dua saus berbeda dan penempatan saus pada Duo Mix/Double XL masih perlu konfirmasi. Tidak ada verifikasi stok atau harga aktual; admin dapat menonaktifkan menu.
- Anggaran server dihitung dari ID resmi dan pilihan wajib. Tidak ada sistem pembayaran. Pajak/service hanya urusan panitia, tidak ditampilkan peserta. Menu di atas alokasi tidak ditampilkan, termasuk saat admin memberi batas khusus. Data harga tidak disajikan oleh API publik, tetapi pengguna mungkin bisa menyimpulkan perkiraan dari pilihan yang tersedia atau mencari menu restoran sendiri.
- Nama peserta dan status terlihat oleh pemegang link. Tidak ada autentikasi identitas per peserta; hanya cocok untuk kelompok saling percaya. Jangan sebar link di luar grup. Admin Basic auth menggunakan HTTPS saat produksi dan kredensial tersimpan sementara di sessionStorage. Proteksi percobaan login berulang belum diterapkan di perimeter. Backup data privat dan hapus sesuai kebutuhan setelah acara.
- Struktur: `public/` UI + foto, `data/` katalog privat, `lib/` server service, `api/` Vercel, `backend/` GAS, `tests/` pengujian. File GAS disinkronkan dengan `npm run build:gas`.

## Revisi v0.3.4

- Filter makanan berupa tiga radio button: Makanan + minuman (termasuk pilihan minuman atau dessert), Makanan + minuman + dessert, dan Makanan saja. Filter minuman berupa dua radio button: Dessert masih tersedia dan Tanpa pilihan dessert. Lihat semua menghapus filter; filter tidak mewajibkan peserta memilih minuman atau dessert. Makanan utama tetap wajib.
- Jika semua minuman yang terjangkau dinonaktifkan dan dessert masih tersedia, menu dikelompokkan pada filter Makanan saja (tanpa minuman), dengan keterangan dessert masih tersedia. Tidak ada filter dessert-only tersendiri.
- Backend, katalog, autentikasi, serta format data tidak berubah. Salin `.local/state.json` dari versi sebelumnya saat server berhenti jika perlu.
