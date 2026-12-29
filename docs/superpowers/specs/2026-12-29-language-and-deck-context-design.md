# Desain bahasa Pathway dan konten deck

## Tujuan

Pathway membantu agent memahami konteks kerja tanpa meminta pengguna menerjemahkan semuanya secara manual. Pengguna dapat memilih bahasa antarmuka Pathway dan bahasa konten deck secara terpisah.

## Pilihan desain

Pathway menyimpan preferensi bahasa sendiri. Pilihan bahasa sistem tidak mengubah locale global DSH. Pilihan `auto` mengikuti bahasa DSH saat tersedia.

```text
LanguageId = en | id | jp | kr | cn | ru | es | fr
LanguageChoice = auto | LanguageId
LanguagePreferences = {
  systemLanguage: LanguageChoice,
  deckLanguage: LanguageChoice
}
ResolvedSystemLanguage = LanguageId | null
```

Nilai `auto` pada `systemLanguage` mengikuti locale aktif DSH. Jika locale aktif tidak cocok dengan bahasa yang didukung, gunakan English. Nilai `auto` pada `deckLanguage` mengikuti bahasa sistem Pathway yang sudah di-resolve.

ID `jp`, `kr`, dan `cn` tetap menjadi pilihan yang terlihat oleh pengguna. Saat mencocokkan locale DSH, petakan ke language tag yang sesuai, seperti `ja`, `ko`, dan `zh`.

## Perilaku bahasa

- `systemLanguage` mengatur teks antarmuka Pathway dan prosa instruksi Pathway. Nama skill, tool, route, stage key, dan sintaks tetap seperti sumbernya.
- `deckLanguage` mengatur prosa konten kerja yang memang diminta dalam deck.
- `auto` pada deck mengikuti bahasa sistem Pathway. Jika locale DSH belum tersedia di Host, gunakan bahasa yang dipakai pengguna dalam konteks kerja saat itu sampai Client mengirim locale aktif.
- Pahami konteks dari sumber aslinya. Jangan menerjemahkan seluruh percakapan, log, atau prompt.
- Terjemahkan bagian prosa yang membantu pembaca memahami hasil kerja.
- Pertahankan istilah teknis, nama produk dan library, identifier, command, code, angka, serta kutipan bila penerjemahan mengurangi ketepatan. Terjemahkan penjelasan di sekitarnya bila perlu.
- Jangan menambah fakta, mengubah batasan, atau menghapus negasi.
- Nama skill, tool, route, stage key, dan nilai API tetap persis seperti sumbernya.

## Kepemilikan dan alur data

- Preferensi disimpan oleh layanan Pathway pada Host dalam file preferensi terpisah di bawah `DSH_HOME/pathway/`. Ini menghindari perubahan schema pada riwayat workflow per-session.
- Client membaca dan mengubah kedua pilihan melalui remote service Pathway.
- Saat `systemLanguage` bernilai `auto`, Client membaca locale aktif dari DSH Client locale service dan mengirim locale yang sudah dinormalisasi ke Host saat tampilan Pathway aktif dan saat locale berubah.
- Host menyimpan locale hasil sinkronisasi hanya di memori. Preferensi pilihan tetap tersimpan di file; Host restart membuat nilai otomatis belum diketahui sampai Client mengirimkannya lagi.
- Host memakai bahasa eksplisit, locale tersinkron, atau fallback bahasa konteks pengguna untuk instruksi di system prompt. `deckLanguage: auto` mengikuti nilai efektif yang sama.
- `pathway-data.mjs` membangun instruksi bahasa; prompt tetap mempertahankan data route, tool, dan skill apa adanya.
- `client/index.js` menyediakan pilihan bahasa dan kamus Pathway. `auto` memakai DSH locale service; pilihan eksplisit memilih kamus Pathway tanpa mengubah locale global DSH. Pilihan lokal ini perlu resolver kamus Pathway karena API locale DSH hanya membaca atau mengubah locale global.
- `scripts/build-client.mjs` membangun ulang `dist/client.js`; file hasil build tidak diedit langsung.

## Penyimpanan dan kegagalan

- Preferensi memiliki default `auto` untuk kedua bidang.
- Validasi menolak nilai di luar daftar yang didukung.
- Penulisan memakai pola atomik yang sama seperti store Pathway.
- Jika file preferensi tidak tersedia atau rusak, gunakan default tanpa mengubah riwayat session.
- Jika sinkronisasi locale belum terjadi, gunakan fallback bahasa konteks pengguna untuk instruksi agent. Jangan menulis locale yang tidak tervalidasi.

## Di luar cakupan

- Mengubah bahasa global DSH.
- Menerjemahkan seluruh route metadata, skill, tools, logs, source code, atau percakapan.
- Memanggil layanan terjemahan untuk memproses seluruh konteks.
- Mengubah format workflow atau riwayat progress yang sudah ada.

## Kriteria penerimaan

1. Pengguna dapat memilih `systemLanguage` dan `deckLanguage` secara independen dari UI Pathway.
2. Preferensi tetap ada setelah plugin atau DSH dimulai ulang dan tidak menghapus progress session.
3. `systemLanguage: auto` mengikuti locale DSH yang didukung; locale yang belum dikenal jatuh ke English.
4. `deckLanguage: auto` mengikuti bahasa sistem yang telah di-resolve, atau bahasa konteks pengguna sebelum sinkronisasi Client pertama.
5. Bahasa sistem mengubah teks antarmuka dan instruksi Pathway; bahasa deck mengubah prosa kerja yang diminta.
6. Istilah teknis, nama, identifier, command, code, angka, dan kutipan tetap akurat dan tidak diterjemahkan secara paksa.
7. Prompt tetap menyertakan route, stage, tool, dan skill yang sama tanpa mengganti identifier atau instruksi protokol.
8. Nilai tidak valid ditolak; file preferensi rusak kembali ke default; workflow history tetap terbaca.
9. Kamus UI mencakup pilihan bahasa yang didukung dan fallback English bila terjemahan UI tidak tersedia.

## Catatan verifikasi

- Unit test untuk normalisasi locale, alias bahasa, pilihan `auto`, pilihan eksplisit, dan input tidak valid.
- Unit test untuk prompt yang memverifikasi instruksi bahasa selektif serta kelestarian identifier, code, dan nama skill.
- Test storage yang memverifikasi persistensi preferensi, default pada file rusak, dan bahwa riwayat workflow tidak berubah.
- Build Client lalu uji UI Pathway dengan bahasa DSH berbeda, pilihan eksplisit, pergantian locale, serta `deckLanguage` terpisah.
- Implementasi hanya dimulai setelah pengguna menyetujui dokumen ini.
