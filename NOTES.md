# Catatan rilis

## 0.7.4

- Menyatukan pengaturan bahasa Pathway dan menerjemahkan alur, panduan, serta skill.
- Menambahkan pilihan untuk melanjutkan dari tahap tertentu dan menampilkan tugas Timeline beserta statusnya.

## 0.7.3

- Memperbaiki lima agent preset Pathway yang gagal dimuat pada DSH terbaru.

## 0.7.2

- Memperbarui deklarasi kompatibilitas DSH ke `^0.3.0-rc.5 || ^0.4.0-rc.2`.

## 0.7.0

- Menambahkan bahasa sistem dan bahasa deck secara terpisah. Pilihan: `auto`, `en`, `id`, `jp`, `kr`, `cn`, `ru`, `es`, dan `fr`.
- Bahasa sistem mengatur interface Pathway dan instruksi Pathway. Bahasa deck mengatur prosa kerja yang diminta, termasuk draft **Ask agent**.
- Pilihan `auto` mengikuti locale DSH. Locale `ja`, `ko`, dan `zh` dipetakan ke `jp`, `kr`, dan `cn`; locale lain yang tidak didukung memakai bahasa Inggris.
- Preferensi tersimpan terpisah dari riwayat workflow. Pathway tidak mengubah locale global DSH.

## 0.6.0

- Deck Pathway memakai warna dan permukaan DSH untuk mode terang dan gelap, lebar penuh sidebar, ukuran teks yang lebih proporsional, serta tata letak responsif mengikuti lebar panel.
- Footer tetap di bawah panel. Isi Route, Guide, dan Skills bergulir sendiri, sedangkan daftar History mengisi ruang yang tersedia.
- Tombol tahap kini aktif. Anda dapat memulai atau melanjutkan tahap, menyimpan catatan bukti, lalu mengonfirmasi tahap selesai setelah mencentang kriteria. Perubahan state dari pihak lain tidak menimpa bukti yang sedang diedit.
- **Ask agent** membuat draft di chat aktif untuk ditinjau dan dikirim. Bila API draft tidak tersedia, teks ditampilkan untuk disalin.
- **Approve skip** dan **Keep stage required** menjawab permintaan approval Harness yang cocok. Penolakan mempertahankan tahap aktif. Persetujuan mencatat alasan skip dan membuka tahap berikutnya.
- Skills dapat dibuka satu per satu atau sekaligus untuk melihat deskripsi singkat dan contoh permintaannya.
- Riwayat memakai penanda dan garis waktu yang tersambung, termasuk pada lebar sempit.
- Verifikasi rilis: `npm run build:client`, `npm test` dengan 27 tes lulus, dan fixture Chromium dengan service, hooks, serta React client hasil build. Fixture menyelesaikan 32 tahap di lima bundle dan menguji approval skip. Jendela desktop terautentikasi belum diuji manual.

## 0.5.1

- Memperbaiki registrasi client dengan nama paket scoped agar Pathway dapat dimuat di DSH.
- Menetapkan kompatibilitas DSH `^0.3.0-rc.5`.

## 0.5.0

- Desain disetujui lewat halaman Doop "Review v0.5 · Guidance". Implementasi mengikuti frame Picker, Capsule, lembar lima bundle, History, Enforcement, dan Skills.
- Satu bundle per sesi. Pilihan ganda ditolak. Ganti bundle mencatat event `switch`, bundle lama menyimpan progres per tahap, bundle lama dilanjutkan dari tahap aktifnya saat dipilih lagi.
- Gerbang tahap: `running` lalu `done` dengan catatan bukti. Skill dan checkpoint tahap berikutnya diblokir selama tahap aktif belum selesai, dan percobaan yang diblokir tercatat.
- Skip wajib persetujuan pengguna lewat dialog approval DSH. Setujui mencatat `Skipped - approved`; tolak mencatat penolakan dan tahap tetap aktif.
- Semua bundle memakai satu `events` per sesi di `pathway-guidance.mjs`. Tab History seragam untuk kelima bundle dengan filter bundle dan tipe event.
- `pathway-run.mjs` masih dipakai oleh `pathway-pstack.mjs` untuk playbook pstack. `pathway-state.mjs` dihapus.
- Uji baru ada di `tests/guidance.test.mjs`.
- Rilis npm `@cyuberpunk/dsh-pathway@0.5.0`. Satu paket memuat kelima bundle, 151 skill, lima preset, dan `dist/client.js` siap pakai. `cordis.patch.yml` memakai nama paket scoped dan `engines.dsh: ^0.2.1-rc.5` agar lolos pemeriksaan kompatibilitas DSH.
