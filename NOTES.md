# Catatan rilis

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
