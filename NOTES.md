# Catatan rilis

## 0.5.0

- Desain disetujui lewat halaman Doop "Review v0.5 · Guidance". Implementasi mengikuti frame Picker, Capsule, lembar lima bundle, History, Enforcement, dan Skills.
- Satu bundle per sesi. Pilihan ganda ditolak. Ganti bundle mencatat event `switch`, bundle lama menyimpan progres per tahap, bundle lama dilanjutkan dari tahap aktifnya saat dipilih lagi.
- Gerbang tahap: `running` lalu `done` dengan catatan bukti. Skill dan checkpoint tahap berikutnya diblokir selama tahap aktif belum selesai, dan percobaan yang diblokir tercatat.
- Skip wajib persetujuan pengguna lewat dialog approval DSH. Setujui mencatat `Skipped - approved`; tolak mencatat penolakan dan tahap tetap aktif.
- Semua bundle memakai satu `events` per sesi di `pathway-guidance.mjs`. Tab History seragam untuk kelima bundle dengan filter bundle dan tipe event.
- `pathway-run.mjs` masih dipakai oleh `pathway-pstack.mjs` untuk playbook pstack. `pathway-state.mjs` dihapus.
- Uji baru ada di `tests/guidance.test.mjs`.
