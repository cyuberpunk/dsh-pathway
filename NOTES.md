# Catatan implementasi dsh-pathway

Status per 24 Desember 2026, versi 0.4.0. Addy, Superpowers, PStack, Matt Pocock, dan Emil Kowalski berjalan di DSH desktop sebagai bagian dari `dsh-pathway`. Catatan ini menyimpan keputusan, bukti, dan batas implementasinya.

## Perilaku yang tersedia

- Memilih `pstack` membuka tab **PStack deck** di panel kanan. Deck memiliki tab **Runbook** dan **Evidence**.
- `pathway playbook bug-fix` memulai lima langkah: Reproduce, Investigate, Fix, Verify, dan Ship. Latar kartu langkah mengikuti warnanya.
- `pathway checkpoint` mencatat status langkah. Attempt bertambah ketika langkah dijalankan ulang. Perubahan pada langkah hulu menandai langkah hilir sebagai Needs recheck.
- `pathway evidence` mengisi proof ledger. Finding `kept` membuka kembali Fix sebagai attempt baru. Finding `dismissed` tidak membuat pekerjaan baru.
- `pathway queue` mengisi lane PR untuk `autopilot-stack`. Setiap PR memiliki verdict sendiri.
- Playbook disimpan per sesi di `~/.dsh/pathway/state.json`. Run disimpan sebagai event append-only di `pathway-run.mjs`.
- Deck membaca data sesi dari host. Status tidak dihitung dari jumlah tool call atau teks model.
- Tool `pathway` dan prompt sesi menjelaskan aksi serta langkah playbook yang aktif.

### Matt Pocock

- Memilih `matt` membuka tab **Matt deck** di panel kanan. Tab **Main flow** menampilkan enam handoff: `/grill-with-docs`, `/to-spec`, `/to-tickets`, `/implement`, `/code-review`, dan `/retro`.
- Saat `matt` dipilih, prompt sesi ikut memuat field guide Matt. Enam langkah utama dapat dicatat dengan key `matt:grill`, `matt:spec`, `matt:tickets`, `matt:implement`, `matt:review`, dan `matt:retro`.
- **Field guide** memuat tiga cabang shaping (`/wayfinder`, `/prototype`, `/research`) yang kembali ke `/to-spec`, tiga cabang engineering (`/diagnosing-bugs`, `/improve-codebase-architecture`, `/triage`) yang kembali ke `/implement` atau `/to-tickets`, dan empat perintah anytime. Cabang bukan checkpoint dan tidak dapat dicatat sebagai progres.
- Kartu utama menampilkan tone per fase, status dari checkpoint, attempt, dan catatan agen. Saat satu langkah berjalan, kartu itu terbuka menampilkan penjelasan, input, output, dan skill pendamping.
- Teks selesai dan catatan retro hanya merangkum checkpoint yang dilaporkan. Teks itu tidak menyatakan bahwa review lulus atau perbaikan sudah diterapkan tanpa bukti.
- Deck Matt memakai event checkpoint generik yang sama dengan Addy. Re-run dan stale mengikuti `pathway-run.mjs`.

### Superpowers

- Memilih `superpowers` membuka tab **Superpowers deck** di panel kanan dengan kind `dsh-pathway-superpowers`, sama seperti deck Addy, Matt, dan PStack. Tombol di bar bernama **Superpowers deck**. Menghapus pilihan menutup tab itu.
- Deck memiliki tiga tab. **Route** menampilkan tujuh stage: brainstorm, plan, worktree, execute, verify, review, dan finish. Statusnya berasal dari checkpoint yang dicatat.
- **Skills** menampilkan 15 skill Superpowers dalam empat grup: collaboration, testing, debugging, dan meta. Rute memakai 13 skill.
- Dua skill disimpan sebagai cadangan dan tidak dipakai rute, yaitu `superpowers-diagnosing-superpowers` dan `superpowers-writing-skills`.
- **History** menampilkan receipt kronologis dari checkpoint yang dicatat, termasuk re-run. Receipt berasal dari event append-only di `pathway-run.mjs`, bukan dari jumlah tool call.
- Warna aksen deck adalah violet `#a371f7`, sama dengan aksen creator Superpowers di plugin.
- Deck hanya membaca laporan agen. Deck tidak menjalankan perintah dan tidak mengesahkan bukti.

### Deck Emil

- Deck Emil memakai kind `dsh-pathway-emil` dan tiga tab: Route, Skills, History. Tombol bar bernama **Emil deck**.
- Route menampilkan enam stage. Segmen progres memakai warna per fase Emil (`discover`, `shape`, `build`, `motion`, `verify`, `review`), bukan peta warna Addy.
- Skills menampilkan 23 skill dalam empat grup dengan 21 route dan 2 reserve. Reserve tidak dirujuk stage mana pun, sama seperti Superpowers.
- History menampilkan receipt kronologis dari checkpoint yang dicatat, termasuk re-run dan penanda stale.
- Warna aksen `#e3b341`; panel dan latar tetap sama dengan deck lain supaya plugin tidak punya dua bahasa visual.
- Render di luar aplikasi memakai `dist/client.js` asli lewat host tiruan. Tiga tab tampil tanpa overflow, dan screenshot tersimpan di `verification/19-emil-route.png`, `19-emil-skills.png`, serta `19-emil-history.png`.

## Verifikasi

- `node scripts/build-client.mjs` membangun ulang `dist/client.js` dengan 5 creator aktif, 0 creator coming soon, 2 playbook PStack, field guide Matt, 15 skill Superpowers, dan 23 skill Emil.
- `DSH_STANDARD_PRESET_PATCH=/tmp/standard.patch.yml node scripts/build.mjs` menghasilkan 151 skill ber-namespace untuk Addy, Superpowers, Matt, PStack, dan Emil, serta 5 preset. Template diambil dari arsip aplikasi dengan `@electron/asar`.
- `npm test` menjalankan 72 tes dan semuanya lulus, termasuk 6 tes deck Superpowers di `tests/ui-superpowers.test.mjs` dan 5 tes deck Emil di `tests/ui-emil.test.mjs`. Dua stage yang gagal pada percobaan pertama (stage setelah stale tampil `upcoming` alih-alih `next`, dan receipt belum terbentuk dari snapshot) sudah diperbaiki di kode deck sebelum lulusan akhir.
- Revisi ini belum diuji dengan login ke aplikasi desktop, jadi tampilan deck di sidebar kanan yang asli belum dilihat. Render di luar aplikasi (420 px dan 320 px) memakai kode plugin asli dengan host tiruan dan data sesi contoh: ketiga tab tampil, bar empat tombol deck muat, dan tidak ada overflow horizontal.
- Uji desktop menjalankan playbook `bug-fix` dari state awal sampai selesai. Evidence menemukan satu finding, Fix dibuka kembali, lalu semua langkah selesai.
- Screenshot hidup tersimpan di `verification/08-pstack-guidance.jpg` sampai `verification/12-pstack-complete.jpg`.
- Halaman desain Doop `Hodak0b886` memuat empat frame PStack. Frame runbook sudah diperbarui agar menampilkan Fix yang dibuka kembali oleh proof.
- Uji desktop Matt dimulai dari state siap (`verification/13-matt-ready.jpg`), lalu Field guide (`verification/14-matt-guide.jpg`), langkah Implement berjalan (`verification/15-matt-running.jpg`), dan rangkaian lengkap (`verification/16-matt-complete.jpg` serta `verification/16b-matt-complete-retro.jpg`).
- Checkpoint untuk uji live Matt ditulis oleh helper sementara `/tmp/matt-live-checkpoint.mjs` melalui helper state yang sama (`recordCheckpoint`, `writeRun`). Uji ini memverifikasi render dan polling desktop, bukan pemanggilan ulang tool `pathway` dinamis oleh model.
- Halaman desain Doop `Hodak0b886` juga memuat empat frame Matt: main flow siap, implement berjalan, field guide, dan rangkaian selesai.

## Perubahan 23 Desember 2026

- Emil Kowalski dan Superpowers sempat berstatus `coming-soon` di `pathway-data.mjs`. Picker menampilkan keduanya sebagai baris nonaktif dengan badge **Coming soon**.
- Snapshot vendor keduanya tetap disimpan, tetapi build tidak menyalin skill, tidak membuat skill provider, dan tidak membuat preset untuk keduanya.
- State sesi lama yang memilih creator coming soon diabaikan saat dibaca. Pilihan aktif lain di sesi yang sama tidak terpengaruh.
- Security pass menemukan directory state permisif, nama file temp yang dapat diprediksi, session id seperti `__proto__` yang dapat mencemari object, timestamp tanpa batas, serta input findings dan lanes yang diproses sebelum dipotong. Semua sudah diperbaiki dan diuji.
- Directory state ditulis dengan mode `0700`, file state dengan mode `0600`, file temp acak exclusive, lalu `fsync` sebelum rename. State tetap plaintext dan bukan bukti yang anti-tamper.
- `LICENSE` MIT untuk kode plugin sudah ada. `NOTICE.md` dan lisensi vendor tetap berlaku untuk skill pihak ketiga.

### Reaktivasi Emil Kowalski

- Flag `availability: "coming-soon"` milik Emil dihapus dari `pathway-data.mjs`, dan blok creator dipindah ke akhir daftar `CREATORS`. Rute enam stage (research, direction, build, motion, stress, polish) dan 23 skill-nya sudah lengkap, jadi tidak ada data rute yang perlu ditulis ulang.
- `EMIL_SKILLS` dan `EMIL_SKILL_GROUPS` ditambahkan ke `pathway-data.mjs`. Empat grup: research "Before you build", craft "Building the interface", motion, dan review "Refine and review". Dua skill tetap cadangan, yaitu `emil-learn-taste` dan `emil-ask-sonner`.
- Build menghasilkan `skills/emil/` berisi 23 skill ber-namespace, skill provider `pathway-skills-emil`, dan preset `pathway-emil`.
- Deck Emil memakai struktur deck Superpowers dengan prefix `em-` dan kind `dsh-pathway-emil`. Tiga tab: Route, Skills, dan History. Warna aksen `#e3b341`, tombol bar bernama **Emil deck**. CSS disalin dari blok `.dsh-superpowers-deck` menjadi `.dsh-emil-deck` dengan variabel `--color-em`.
- State sesi lama dengan pilihan `["emil"]` kini dibaca kembali sebagai pilihan aktif, bukan diabaikan.
- Palet warna deck Emil sengaja tetap memakai tanah gelap dan panel yang sama seperti deck lain. Yang berubah hanya aksen, supaya satu plugin tidak punya dua bahasa visual.

### Reaktivasi Superpowers

- Flag `availability: "coming-soon"` milik Superpowers dihapus dari `pathway-data.mjs`. Rute tujuh stage dan 13 skill-nya sudah lengkap, jadi tidak ada data rute yang perlu ditulis ulang.
- Build menghasilkan `skills/superpowers/` berisi 13 skill ber-namespace, skill provider `pathway-skills-superpowers`, dan preset `pathway-superpowers` dengan urutan 102.
- Dua skill Superpowers yang tidak dirujuk rute (`superpowers-writing-skills`, `superpowers-diagnosing-superpowers`) tetap ikut tersalin oleh build, sama seperti perilaku vendor lain. Totalnya 15 direktori; rute memakai 13.
- State sesi lama dengan pilihan `["superpowers"]` kini dibaca kembali sebagai pilihan aktif, bukan diabaikan. Sesi dengan pilihan `["emil"]` tetap menjadi tanpa pilihan.
- Emil saat itu masih `coming-soon`, jadi deck Emil belum dibuat. Bagian Superpowers di atas mencatat deck yang dibuat pada langkah itu.

## Perbaikan dari verifikasi

- Sebelumnya `runId` kosong tampil sebagai `null` di guidance evidence. Sekarang nilainya `pstack · run —`.
- Sebelumnya polling dapat membuka lagi tab PStack yang sudah ditutup. Sekarang sinkronisasi tab hanya berjalan saat pilihan `pstack` berubah.
- Sebelumnya ringkasan selesai menempelkan catatan langkah terakhir. Sekarang ringkasan menyebut hasil run dan tetap menyebut proof yang menutup Fix.
- Finding yang dibatalkan tidak membuktikan bug. Finding itu tetap tersimpan agar keputusan dapat dibaca ulang.
- Sebelumnya ringkasan selesai Matt dapat menempelkan catatan Ship terakhir. Sekarang ringkasan memakai outcome yang tetap dan catatan retro yang netral.

## Batasan

- `autopilot-stack` baru teruji lewat model dan unit test. Queue PR belum diuji di sesi live dengan PR nyata.
- Repo lokal ini sekarang dilacak Git. Perubahan tersimpan dalam commit lokal, tanpa push atau PR.
- Status dan proof ledger berasal dari laporan agen. Tes tidak memverifikasi kebenaran laporan tersebut di luar bukti yang dicatat.
- Perubahan host memerlukan disable dan enable plugin. Perubahan modul host yang mengubah ekspor juga memerlukan reload window.
- Cabang Matt hanya panduan. Deck tidak mengubah atau mencatat stage cabang, dan tidak ada tombol yang menjalankan perintah slash dari deck.
- Field guide Matt memakai field `pairs` dan `tone`; perubahan data harus menjaga serialisasi `scripts/build-client.mjs` dan tes `tests/ui-matt.test.mjs`.
