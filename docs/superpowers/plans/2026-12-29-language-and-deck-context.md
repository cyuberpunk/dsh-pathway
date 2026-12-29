# Rencana implementasi bahasa Pathway dan konteks deck

> **Untuk agent:** Gunakan skill wajib `subagent-driven-development` atau `executing-plans` untuk mengerjakan rencana per tugas. Checklist memakai format `- [ ]`.

**Tujuan:** Tambahkan preferensi bahasa sistem dan deck yang terpisah. Terjemahkan prosa yang diperlukan sambil menjaga istilah teknis dan konteks asli.

**Arsitektur:** Pathway menyimpan satu preferensi global terpisah dari riwayat per-session. Host menyajikan preferensi dan instruksi bahasa lewat remote service dan system prompt. Client menyediakan tab Language Settings, mengikuti DSH locale saat bahasa sistem `auto`, lalu membangun kamus UI ke bundle yang sudah ada.

**Teknologi:** JavaScript ES modules, Node.js test runner, DSH Client locale service, dan Typert remote service.

**Spec:** `docs/superpowers/specs/2026-12-29-language-and-deck-context-design.md`

## Batas umum

- Pilihan bahasa: `auto`, `en`, `id`, `jp`, `kr`, `cn`, `ru`, `es`, `fr`.
- Pilihan bahasa sistem tidak mengubah locale global DSH.
- Jangan terjemahkan seluruh percakapan, log, atau prompt.
- Pertahankan istilah teknis, nama produk dan library, identifier, command, code, angka, serta kutipan bila terjemahan mengurangi ketepatan.
- Jangan menambah fakta, mengubah batasan, atau menghapus negasi.
- Pertahankan identifier route, stage, tool, skill, dan API.
- Jangan menambah layanan terjemahan atau runtime dependency.
- Tulis ringkas, konkret, dan mudah dipahami. Jangan menambah klaim.
- Bangun `dist/client.js` dari `client/index.js`; jangan edit file hasil build langsung.
- Jalankan skill `deslop` dan tinjau staged diff sebelum tiap commit.

## Kasus risiko

- Locale DSH memakai tag regional seperti `ja-JP`, `ko-KR`, atau `zh-CN`. Petakan ke `jp`, `kr`, atau `cn`, lalu test di `tests/language.test.mjs`.
- Locale DSH tidak dikenal. Gunakan `en` dan test tag yang tidak dikenal di `tests/language.test.mjs`.
- Prompt Host berjalan sebelum Client mengirim locale. Pertahankan `auto` agar agent mengikuti bahasa konteks kerja dan test di `tests/guidance.test.mjs`.
- File preferensi rusak atau berisi nilai di luar daftar. Pembacaan memakai default tanpa mengubah riwayat workflow; setter menolak input invalid. Test di `tests/language.test.mjs` dan `tests/user-actions.test.mjs`.
- Pengguna memilih bahasa sistem saat locale DSH berbeda. Pathway berubah secara lokal dan tidak mengubah locale global DSH. Verifikasi di UI yang berjalan.

---

## Peta file

- `pathway-language.mjs` menangani validasi pilihan, normalisasi locale DSH, resolusi bahasa, dan file preferensi terpisah.
- `index.mjs` menangani remote method Host, cache locale DSH saat ini, serta data bahasa dalam snapshot dan prompt.
- `pathway-data.mjs` menambahkan instruksi bahasa ringkas ke prompt sambil menjaga data route dan protokol.
- `client/index.js` menangani tab Language Settings, selector, subscription locale DSH, dan copy UI.
- `dist/client.js` dibuat dari sumber Client dan disertakan dalam package.
- `package.json` menyertakan modul Host baru dalam daftar file package.
- `tests/language.test.mjs` menguji resolusi dan penyimpanan bahasa.
- `tests/guidance.test.mjs` menguji perilaku prompt dan protokol route.
- `tests/user-actions.test.mjs` menguji perubahan preferensi remote dan riwayat session.

Fitur tetap satu rencana karena pengaturan, sinkronisasi Client, dan perilaku prompt memakai kontrak bahasa yang sama. Rencana terpisah akan menghasilkan bagian yang belum bisa memakai bahasa pilihan sampai semuanya terhubung.

## Task 1: Model dan simpan preferensi bahasa

**File:**
- Buat `pathway-language.mjs`.
- Ubah `package.json`.
- Tambah test di `tests/language.test.mjs`.

**Antarmuka:**
- `parseLanguagePreferences(value) -> LanguagePreferences` memvalidasi kedua bidang dan melempar `TypeError` untuk nilai di luar daftar.
- `normalizeDshLocale(locale) -> LanguageId` memetakan prefix BCP 47. `ja` menjadi `jp`, `ko` menjadi `kr`, `zh` menjadi `cn`; tag tak dikenal menjadi `en`.
- `resolveLanguagePreferences(preferences, dshLocale) -> ResolvedLanguagePreferences` mendahulukan pilihan sistem eksplisit, lalu locale DSH yang dinormalisasi, atau `auto` sebelum locale Client diketahui. Pilihan deck `auto` mengikuti bahasa sistem hasil resolusi.
- `languagePreferencesFilePath() -> string` menentukan `preferences.json` di sebelah `state.json`, memakai lokasi DSH home yang ada.
- `readLanguagePreferences(filePath) -> LanguagePreferences` mengembalikan default jika file hilang, rusak, atau invalid.
- `writeLanguagePreferences(filePath, preferences) -> LanguagePreferences` memvalidasi input dan menyimpan `{ version: 1, preferences }` secara atomik.

- [ ] **Langkah 1: Tulis test bahasa dan penyimpanan yang gagal**

Add nine tests in `tests/language.test.mjs` for these observable behaviors:

- Both defaults are `auto`.
- Unsupported values in either preference are rejected, including before writes.
- `ja-JP`, `ko-KR`, and `zh-CN` normalize to `jp`, `kr`, and `cn`; unknown tags fall back to `en`.
- Explicit system and deck choices resolve independently; an `auto` deck follows an explicit system choice.
- The preference path follows `DSH_HOME`.
- Preferences persist across reload.
- A missing preference file returns defaults.
- Corrupt preferences return defaults without changing workflow state.

Load the missing module dynamically and assert that its API exists so the RED run reports an assertion failure instead of a module-import error. Keep temporary files in a test-only helper with `try/finally` cleanup.

- [ ] **Langkah 2: Jalankan test bahasa dan pastikan gagal**

Jalankan: `node --test tests/language.test.mjs`
Hasil: nine assertion failures because `pathway-language.mjs` is not implemented.

- [ ] **Langkah 3: Implementasikan model bahasa dan file preferensi**

Buat `pathway-language.mjs` dengan antarmuka di atas. Jangan simpan locale DSH runtime ke file preferensi. Tambahkan `pathway-language.mjs` ke `files` di `package.json`.

- [ ] **Langkah 4: Jalankan test bahasa dan pastikan lulus**

Jalankan: `node --test tests/language.test.mjs`
Hasil: PASS, termasuk fallback file rusak dan marker `state.json` yang tetap sama.

- [ ] **Langkah 5: Commit model bahasa dan penyimpanan**

```bash
git add pathway-language.mjs package.json tests/language.test.mjs
git commit -m "feat(language): add Pathway language preferences"
```

## Task 2: Sajikan pengaturan di Host dan arahkan bahasa kerja

**File:**
- Ubah `index.mjs` dan `pathway-data.mjs`.
- Tambah coverage di `tests/user-actions.test.mjs` dan `tests/guidance.test.mjs`.

**Antarmuka:**
- `LanguageId` salah satu dari `en | id | jp | kr | cn | ru | es | fr`.
- `LanguageChoice` adalah `auto | LanguageId`.
- `LanguagePreferences` adalah `{ systemLanguage: LanguageChoice, deckLanguage: LanguageChoice }`.
- `LanguageState` adalah `{ preferences: LanguagePreferences, systemLanguage: LanguageId | "auto", deckLanguage: LanguageId | "auto" }`.
- `getLanguageState() -> LanguageState` mengembalikan preferensi dan bahasa hasil resolusi, atau `auto` sebelum locale DSH diketahui.
- `setLanguagePreferences(preferences) -> LanguageState` memvalidasi dan menyimpan dua pilihan, lalu mengembalikan state hasil resolusi.
- `syncDshLocale(locale) -> LanguageState` memvalidasi dan menormalisasi locale Client ke cache Host dalam memori; preferensi tersimpan tidak berubah.
- `renderPathwayPrompt(snapshot, languageState) -> string` menambahkan instruksi ringkas dan menjaga route, stage, tool, skill, serta protokol tetap utuh.

- [ ] **Langkah 1: Tulis test Host dan prompt yang gagal**

Di `tests/user-actions.test.mjs`, pastikan `syncDshLocale("ja-JP")` mengubah hasil `auto` menjadi `jp`, setting invalid ditolak, dan `history` dari `status("session-1")` tetap sama sebelum serta sesudah preferensi berubah. Test file pada Tugas 1 mencakup persistensi setelah reload.

Di `tests/guidance.test.mjs`, pastikan pilihan deck eksplisit menambah instruksi bahasa, `auto` menyuruh agent mengikuti bahasa kerja sampai locale tersinkron, dan identifier route/stage/tool/skill tetap sama.

Gunakan assertion berikut untuk perilaku yang terlihat:

```js
test("language settings persist without changing workflow history", async (t) => {
  const { service } = host(t);
  await service.select("session-1", ["pstack"]);
  const history = (await service.status("session-1")).history;
  await service.setLanguagePreferences({ systemLanguage: "id", deckLanguage: "auto" });
  assert.deepEqual(await service.getLanguageState(), {
    preferences: { systemLanguage: "id", deckLanguage: "auto" },
    systemLanguage: "id",
    deckLanguage: "id"
  });
  await service.setLanguagePreferences({ systemLanguage: "auto", deckLanguage: "auto" });
  const synced = await service.syncDshLocale("ja-JP");
  assert.equal(synced.systemLanguage, "jp");
  assert.equal(synced.deckLanguage, "jp");
  assert.deepEqual((await service.status("session-1")).history, history);
  assert.throws(() => service.setLanguagePreferences({ systemLanguage: "de", deckLanguage: "auto" }), /unsupported/);
});

test("language prompt keeps work prose selective and protocol identifiers intact", () => {
  const route = buildPathway(["pstack"]);
  const prompt = renderPathwayPrompt({ route, history: [], pstack: { playbook: null } }, {
    preferences: { systemLanguage: "id", deckLanguage: "jp" },
    systemLanguage: "id",
    deckLanguage: "jp"
  });
  assert.match(prompt, /System language: id/);
  assert.match(prompt, /Deck language: jp/);
  assert.match(prompt, /pstack:design/);
  assert.match(prompt, /pstack-principle-model-the-domain/);
  assert.match(prompt, /Preserve technical terms/);
  const automaticPrompt = renderPathwayPrompt({ route, history: [], pstack: { playbook: null } }, {
    preferences: { systemLanguage: "auto", deckLanguage: "auto" },
    systemLanguage: "auto",
    deckLanguage: "auto"
  });
  assert.match(automaticPrompt, /follow the user's language in the current work context/);
  assert.match(automaticPrompt, /use the resolved system language/);
});
```

- [ ] **Langkah 2: Jalankan test terarah dan pastikan gagal**

Jalankan: `node --test tests/user-actions.test.mjs tests/guidance.test.mjs`
Hasil: FAIL karena method bahasa Host dan instruksi prompt belum ada.

- [ ] **Langkah 3: Tambahkan state bahasa Host dan remote methods**

Di `index.mjs`, tambahkan tiga method ke remote descriptor, sertakan `language` pada snapshot `status`, dan simpan locale DSH terakhir yang tersinkron di memori. Simpan preferensi lewat file dari Tugas 1.

- [ ] **Langkah 4: Tambahkan instruksi prompt yang selektif**

Di `pathway-data.mjs`, tambahkan instruksi singkat untuk bahasa sistem dan deck hasil resolusi. Minta agent memakai bahasa sistem untuk penjelasan Pathway dan bahasa deck untuk prosa kerja yang diminta. Bahasa deck `auto` mengikuti bahasa sistem; jika locale DSH belum tersedia, ikuti bahasa pengguna pada konteks kerja. Minta agent menerjemahkan hanya prosa kerja yang berguna serta menjaga istilah teknis, nama, identifier, command, code, angka, dan kutipan. Jangan ubah data route atau string protokol yang sudah ada.

- [ ] **Langkah 5: Jalankan test Host dan prompt**

Jalankan: `node --test tests/user-actions.test.mjs tests/guidance.test.mjs`
Hasil: PASS; perubahan bahasa tidak mengubah riwayat session atau identifier workflow.

- [ ] **Langkah 6: Commit integrasi Host dan prompt**

```bash
git add index.mjs pathway-data.mjs tests/user-actions.test.mjs tests/guidance.test.mjs
git commit -m "feat(language): add language context to Pathway prompts"
```

## Task 3: Tambahkan pengaturan bahasa Client dan sinkronisasi locale

**File:**
- Ubah `client/index.js`.
- Generate ulang `dist/client.js`.
- Tambah coverage di `tests/guidance.test.mjs`.

**Antarmuka:**
- Remote methods Client memakai `getLanguageState()`, `setLanguagePreferences(preferences)`, dan `syncDshLocale(locale)` dari Tugas 2.
- Tab Language Settings memiliki selector terkontrol untuk `systemLanguage` dan `deckLanguage`, dengan sembilan pilihan termasuk `auto`.
- Client meng-inject `locale`, subscribe ke perubahan locale DSH, lalu memanggil `syncDshLocale` hanya saat bahasa sistem `auto`.

- [ ] **Langkah 1: Rekam baseline RED dari UI dan Client**

Simpan screenshot baseline DSH di workspace plan. Accessibility tree mengonfirmasi deck Pathway belum terbuka; Client saat ini memiliki empat tab, yaitu flow, lens, skills, dan history. Verifikasi tampilan deck setelah implementasi.

- [ ] **Langkah 2: Implementasikan tab Language Settings dan kamusnya**

Di `client/index.js`, tambahkan tab ke `PathwayDeck`, simpan perubahan selector lewat remote method Tugas 2, dan pilih copy UI dari kamus bahasa. `auto` membaca locale DSH Client; pilihan eksplisit hanya berlaku di Pathway.

- [ ] **Langkah 3: Build ulang dan jalankan seluruh test**

Jalankan: `npm run build:client && npm test`
Hasil: bundle Client dibuat ulang dan seluruh test lulus.

- [ ] **Langkah 4: Verifikasi antarmuka DSH yang berjalan**

Buka tampilan Pathway yang ada di DSH saat ini. Periksa sinkronisasi locale otomatis, pilihan bahasa sistem tanpa perubahan locale global, pilihan deck yang independen, dan persistensi selector setelah refresh. Periksa fallback kamus pada pilihan bahasa yang didukung. Jangan mulai server pengganti.

- [ ] **Langkah 5: Commit pengaturan Client dan bundle hasil build**

```bash
git add client/index.js dist/client.js tests/guidance.test.mjs
git commit -m "feat(language): add Pathway language settings"
```

## Verifikasi akhir

- [ ] Jalankan `npm test`.
- [ ] Jalankan `npm run build:client`.
- [ ] Pastikan bundle dibangun ulang setelah perubahan sumber.
- [ ] Pastikan UI DSH memenuhi kriteria penerimaan desain.
