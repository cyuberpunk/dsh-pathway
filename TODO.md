# TODO Pathway v0.5

Checklist kerja yang belum selesai. Bukti gerbang native ada di worktree `verification/v0.5/REPORT.md` dan `verification/v0.5/live/native/`.

## Selesai

- [x] Perbaiki guard native `index.mjs` agar mengembalikan `deny`/`ask` lewat `tools/pre-execute`.
- [x] Buktikan `pathway checkpoint` tahap berikutnya ditolak dan tercatat `blocked`.
- [x] Buktikan `skill` tahap berikutnya ditolak dan tercatat `blocked`.
- [x] Buktikan `skill` tahap aktif dan sebelumnya tetap diizinkan.
- [x] Buktikan dialog native Reject, Approve, event store, dan UI `Approval needed`.
- [x] Buktikan reload DSH mempertahankan state, prompt, capsule, deck, dan History.
- [x] Buktikan prompt berubah untuk aktif, pending approval, evidence, blocked, skip, dan tahap terkunci.
- [x] Tambah tes prompt dan `scripts/verify-native-gate.mjs`; `npm test` lulus 12 tes.
- [x] Build client dan commit `e16045f` di `main`.
- [x] Pulihkan state pengguna ke baseline: `pstack`, 3 event, tanpa pending.

## Berikutnya

- [ ] Putuskan apakah artefak `verification/v0.5/` ikut diarsipkan ke commit atau cukup di worktree.
- [ ] Review laporan akhir dan putuskan apakah perlu push `main`.
- [ ] Hapus atau abaikan file duplikat untracked `client.js`, `index.js`, `docs/prompt-v0.5-implementation.md`.
- [ ] Uji Field guide Matt dengan dokumen terisi, bukan hanya empty state.
- [ ] Audit overflow DOM `scrollWidth`/`clientWidth` di lebar desktop 1280, 1440, dan 1600 pada capsule, deck, picker, dan History.
- [ ] Buat pixel-diff ringan terhadap frame Doop untuk frame utama dan catat selisih font/subpixel yang diterima.
- [ ] Dokumentasikan hasil QA visual di `verification/v0.5/REPORT.md`.
- [ ] Evaluasi otomasi penuh gerbang native hidup; saat ini clicker dan pemanggilan tool masih dijalankan lewat sesi GUI.

## Catatan risiko

- Prompt `Pending approval` dibuktikan lewat fixture pending dan giliran LLM nyata, bukan di tengah tool call yang menunggu dialog.
- Klik dialog native memakai `cua-driver` AXPress dengan status `effect: unverifiable`; bukti disimpulkan dari store dan UI sesudah klik.
