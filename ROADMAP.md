# Roadmap Pathway

Ringkasan rute dan checklist. Detail bukti ada di `verification/v0.5/REPORT.md` pada worktree `dsh-1b00e852-17cc`.

## v0.5 — Gerbang native DSH (selesai, commit `e16045f`)

- [x] Guard tool native `pathway` dan `skill` mengembalikan keputusan DSH yang benar.
- [x] Event `blocked` tercatat untuk checkpoint dan skill tahap berikutnya.
- [x] Skill tahap aktif/sebelumnya tetap boleh.
- [x] Approval native Reject dan Approve end-to-end dengan dialog, capsule, deck, dan History.
- [x] Prompt sistem berubah di tahap aktif, pending approval, evidence, blocked, skip, dan aturan tahap berikutnya terkunci.
- [x] Reload/restart mempertahankan state dan tampilan konsisten.
- [x] Tes regresi dan verifier snapshot `scripts/verify-native-gate.mjs`.
- [x] State pengguna dipulihkan ke baseline.
- [ ] Push ke remote bila diminta.

## v0.5.1 — Hardening dan QA visual

- [ ] Field guide Matt dengan dokumen terisi.
- [ ] Audit overflow DOM di beberapa lebar desktop.
- [ ] Pixel-diff ringan terhadap frame Doop.
- [ ] Perbarui laporan verifikasi dengan hasil QA.
- [ ] Rapikan file duplikat untracked dan putuskan arsip artefak verifikasi.
- [ ] Otomasi penuh uji gerbang native hidup bila memungkinkan.

## v0.6 — Rilis berikutnya

- [ ] Tinjau umpan balik pengguna setelah v0.5 dipakai.
- [ ] Prioritaskan perbaikan berdasarkan temuan QA dan logging runtime.
- [ ] Perbarui versi, changelog, dan dokumen rilis sebelum rilis berikutnya.
