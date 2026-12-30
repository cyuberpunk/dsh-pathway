export const STAGE_COPY_LOCALES = {
  "id": {
    "addy:define": {
      "brief": "Jelaskan masalah, siapa yang mengalaminya, dan kendalanya sebelum memilih bentuk solusi.",
      "criteria": [
        "Pernyataan masalah mengidentifikasi pengguna dan masalah yang mereka alami.",
        "Kendala dan hal yang bukan tujuan dituliskan",
        "Kriteria keberhasilan ditentukan sebelum memilih solusi"
      ]
    },
    "addy:plan": {
      "brief": "Ubah masalah menjadi spesifikasi dan rencana yang berurutan. Pastikan setiap langkah cukup kecil untuk diverifikasi.",
      "criteria": [
        "Spesifikasi mencakup cakupan, risiko, dan pengorbanan yang diterima",
        "Rencana memecah pekerjaan menjadi irisan yang teratur dan dapat diuji",
        "Ketergantungan antar irisan bersifat eksplisit"
      ]
    },
    "addy:build": {
      "brief": "Kirimkan satu irisan tipis yang dapat diverifikasi dalam satu waktu. Jaga agar perubahannya cukup kecil untuk ditinjau.",
      "criteria": [
        "Irisan tersebut lolos pengujian yang ditambahkannya",
        "Diff cukup kecil untuk diulas sekaligus",
        "Bukti dilampirkan sebelum tahap selanjutnya"
      ]
    },
    "addy:verify": {
      "brief": "Jalankan alur sebenarnya untuk tugas ini di browser dan periksa kesalahan konsol. Lampirkan hasil pengamatannya.",
      "criteria": [
        "Aliran sebenarnya berfungsi di browser nyata",
        "Konsol tidak menunjukkan kesalahan pada alur normal",
        "Keluaran yang diamati dilampirkan sebagai bukti"
      ],
      "blocked": [
        "Jalankan /test terhadap sesi browser sebenarnya",
        "Lampirkan keluaran lulus atau gagal sebagai bukti"
      ]
    },
    "addy:review": {
      "brief": "Tinjau setiap baris yang diubah untuk kebenaran, keamanan, aksesibilitas, dan kinerja.",
      "criteria": [
        "Setiap baris yang diubah ditinjau kebenarannya",
        "Risiko keamanan dan aksesibilitas diperiksa",
        "Temuan diselesaikan atau secara eksplisit diabaikan"
      ]
    },
    "addy:ship": {
      "brief": "Tambahkan instrumentasi pada perubahan, rilis melalui pipeline, dan simpan bukti peluncurannya.",
      "criteria": [
        "Rollback dan pemantauan sudah ada",
        "Perubahan tersebut dilepaskan melalui pipeline",
        "Bukti peluncuran terlampir"
      ]
    },
    "superpowers:brainstorm": {
      "brief": "Ajukan pertanyaan satu per satu, lalu sajikan opsi dan desain yang dipilih sebelum kode apa pun.",
      "criteria": [
        "Catatan desain mencatat opsi dan pendekatan yang dipilih",
        "Pertanyaan terbuka diselesaikan atau didaftar",
        "Bukti mencantumkan catatan desain"
      ]
    },
    "superpowers:plan": {
      "brief": "Ubah desain menjadi rangkaian tugas, tentukan jalur file yang tepat dan uji verifikasi untuk setiap tugas.",
      "criteria": [
        "plan.md mencantumkan tugas secara berurutan dan menentukan jalur filenya.",
        "Setiap tugas memiliki pemeriksaan verifikasi yang konkrit",
        "Ketergantungan antar tugas bersifat eksplisit"
      ]
    },
    "superpowers:worktree": {
      "brief": "Buat pohon kerja Git yang terisolasi untuk tugas ini agar direktori kerja utama tetap bersih.",
      "criteria": [
        "Jalur dan cabang pohon kerja dicatat",
        "Garis dasar pengujian yang bersih dikonfirmasi sebelum pengeditan",
        "Tidak ada file yang tidak terkait yang diubah di pohon kerja"
      ]
    },
    "superpowers:execute": {
      "brief": "Merah, hijau, refaktorisasi. Satu pengujian gagal per perilaku, lalu kode terkecil yang membuatnya lulus.",
      "criteria": [
        "Tes yang gagal ada untuk setiap perilaku baru",
        "Kode minimal mengubah setiap pengujian menjadi hijau",
        "Refactor menjaga seluruh rangkaian tetap hijau"
      ]
    },
    "superpowers:verify": {
      "brief": "Debug kegagalan dan verifikasi perbaikan terhadap artefak sebenarnya. Lampirkan keluaran yang diamati.",
      "criteria": [
        "Kasus yang gagal direproduksi sebelum perbaikan",
        "Perbaikan melewati pemeriksaan yang sama setelahnya",
        "Output perintah yang diamati dilampirkan sebagai bukti"
      ]
    },
    "superpowers:review": {
      "brief": "Mintalah peninjauan, lalu nilai setiap temuan berdasarkan alasannya sebelum mengambil tindakan.",
      "criteria": [
        "Permintaan peninjauan menyebutkan diff dan risiko secara tepat",
        "Setiap temuan ditangani atau secara eksplisit ditolak",
        "Perbaikan yang diterima telah diverifikasi"
      ]
    },
    "superpowers:finish": {
      "brief": "Gabungkan atau buka PR, bersihkan pohon kerja, lalu putuskan langkah selanjutnya.",
      "criteria": [
        "Cabang digabungkan atau PR terbuka",
        "Worktree dan file-file sementara dibersihkan",
        "Handoff atau langkah selanjutnya dicatat"
      ]
    },
    "matt:grill": {
      "brief": "Jalani wawancara tentang gagasan awal dan catat setiap keputusan saat disepakati.",
      "criteria": [
        "CONTEXT.md mencatat kosakata bersama",
        "Keputusan ditulis beserta alasannya",
        "Pertanyaan terbuka dicantumkan sebelum melanjutkan"
      ]
    },
    "matt:spec": {
      "brief": "Tulis spesifikasi terkecil yang menyatakan ruang lingkup, non-tujuan, dan keberhasilan.",
      "criteria": [
        "spec.md mencakup ruang lingkup, di luar ruang lingkup, kesuksesan",
        "Risiko dan pengorbanannya jelas",
        "Tidak ada detail implementasi yang dibuat-buat"
      ]
    },
    "matt:tickets": {
      "brief": "Bagi spesifikasi menjadi tiket kecil yang masing-masing menyebutkan pemeriksaan untuk membuktikan penyelesaiannya.",
      "criteria": [
        "Setiap tiket muat dalam sekali duduk",
        "Setiap tiket menyebutkan cek atau kasus gagalnya",
        "Tiket diurutkan berdasarkan ketergantungan"
      ]
    },
    "matt:implement": {
      "brief": "Satu tiket dalam satu waktu. Tulis cek yang gagal terlebih dahulu, lalu perubahan terkecil yang membuatnya lolos.",
      "criteria": [
        "Pemeriksaan tiket gagal sebelum perubahan",
        "Pemeriksaan yang sama lulus setelah perubahan",
        "Setiap tiket dibuat sebagai commit tersendiri"
      ],
      "blocked": [
        "Tulis cek yang gagal untuk tiket saat ini",
        "Lampirkan output merahnya sebelum mengedit kode"
      ]
    },
    "matt:review": {
      "brief": "Tinjau perbedaannya terhadap spesifikasi dan standar. Lampirkan setiap temuan.",
      "criteria": [
        "Setiap temuan menyebutkan file dan baris",
        "Spesifikasi dan standar keduanya diperiksa",
        "Perbaikan yang diterima telah diverifikasi"
      ]
    },
    "matt:retro": {
      "brief": "Adakan retrospektif singkat dan terapkan satu pelajaran agar tidak terlupakan.",
      "criteria": [
        "Satu perbaikan yang bertahan lama telah dicatat",
        "Itu ada di dokumen, tes, atau lint",
        "Tindak lanjut ditugaskan atau dilewati dengan alasan"
      ]
    },
    "pstack:figure": {
      "brief": "Klasifikasikan tugas, nyatakan pertanyaan sebenarnya, dan pilih metode yang sesuai dengan bukti.",
      "criteria": [
        "Jenis tugas dan pertanyaan sebenarnya ditulis",
        "Metode yang dipilih sesuai dengan bukti",
        "Asumsi terbuka dicantumkan"
      ]
    },
    "pstack:design": {
      "brief": "Modelkan domain dan tuliskan strukturnya sebelum kode.",
      "criteria": [
        "Tipe inti dan bentuk data diberi nama",
        "Batasan dan keadaan bersama bersifat eksplisit",
        "ADR mencatat desain yang dipilih"
      ]
    },
    "pstack:plan": {
      "brief": "Bagi pekerjaan menjadi unit-unit kecil yang masing-masing diakhiri dengan sebuah cek.",
      "criteria": [
        "Setiap unit memiliki pemeriksaan verifikasi konkrit",
        "Unit diurutkan berdasarkan ketergantungan",
        "Setiap pemeriksaan dijalankan sebelum unit berikutnya"
      ]
    },
    "pstack:build": {
      "brief": "Buat alat yang membantu pekerjaan dan lakukan perubahan lengkap sekecil mungkin. Verifikasi setiap irisan.",
      "criteria": [
        "Setiap irisan melewati pemeriksaan yang terdaftar",
        "Tidak ada abstraksi yang ada tanpa pemanggil",
        "Penyimpangan dicatat dengan bukti"
      ]
    },
    "pstack:prove": {
      "brief": "Buktikan dengan artefak asli, bukan proxy atau pemeriksaan tipe. Lampirkan apa yang Anda amati.",
      "criteria": [
        "Artefak sebenarnya telah digunakan",
        "Pemeriksaan gagal pada input yang rusak dan lulus pada input yang telah diperbaiki",
        "Keluaran yang diamati dilampirkan sebagai bukti"
      ],
      "blocked": [
        "Jalankan pemeriksaan verifikasi tugas ini terhadap artefak sebenarnya",
        "Lampirkan keluaran yang diamati, bukan pemeriksaan tipe"
      ]
    },
    "pstack:review": {
      "brief": "Serang premisnya dan baca perbedaannya sebagai orang yang skeptis. Setiap temuan harus ditunjukkan.",
      "criteria": [
        "Setiap temuan direproduksi atau dibuktikan",
        "Perbaikan minimal diverifikasi pada artefak asli",
        "Temuan yang ditolak menyimpan alasan yang konkrit"
      ]
    },
    "pstack:ship": {
      "brief": "Renungkan apa yang berubah dan terapkan pelajarannya agar tidak terlupakan.",
      "criteria": [
        "Perubahan yang terverifikasi siap untuk diserahkan",
        "Satu pelajaran dikodekan dalam kode, tes, atau lint",
        "Risiko terbuka dan pemeriksaan yang dilewati dinyatakan"
      ]
    },
    "emil:research": {
      "brief": "Lihatlah antarmuka sebenarnya dan kumpulkan referensi yang cukup untuk memilih arah.",
      "criteria": [
        "Antarmuka saat ini diperiksa",
        "Setidaknya dua referensi dibandingkan",
        "Temuan dilampirkan sebagai bukti"
      ]
    },
    "emil:direction": {
      "brief": "Pilih satu arah dan tuliskan batasannya sebelum mengembangkan antarmuka.",
      "criteria": [
        "Satu arah dipilih dengan suatu alasan",
        "Batasan tata letak, tipografi, dan warna ditulis",
        "Pilihan referensi terlampir"
      ]
    },
    "emil:build": {
      "brief": "Kembangkan antarmuka nyata dengan perubahan lengkap sekecil mungkin. Periksa di browser.",
      "criteria": [
        "Antarmuka sebenarnya ditampilkan tanpa kerusakan tata letak",
        "Status interaktif tercakup",
        "Bukti pengembangan terlampir"
      ]
    },
    "emil:motion": {
      "brief": "Gerakan hanya jika ia memperjelas hierarki, status, atau umpan balik. Jika tidak melakukan hal tersebut, hentikan.",
      "criteria": [
        "Tujuan setiap animasi dinyatakan",
        "Transisi dapat diinterupsi di tengah animasi",
        "Pengaturan reduced motion diperiksa dan berfungsi dengan baik"
      ]
    },
    "emil:stress": {
      "brief": "Uji dengan data ekstrem: label panjang, nol item, keadaan kosong, dan transisi yang dihentikan di tengah animasi.",
      "criteria": [
        "Data kasus terburuk diterapkan pada UI sebenarnya",
        "Tata letak bertahan tanpa meluap atau bergeser",
        "Transisi yang terputus pulih dengan baik"
      ],
      "blocked": [
        "Lampirkan hasil uji kasus terburuk: label panjang, keadaan kosong, transisi terputus",
        "Sebutkan perbaikan apa pun yang masih memerlukan pengujian ulang"
      ]
    },
    "emil:polish": {
      "brief": "Tinjau antarmuka terhadap panduan. Hapus hiasan yang tidak ada artinya.",
      "criteria": [
        "Tujuan setiap animasi dinyatakan",
        "Kontras, fokus, dan urutan keyboard lolos",
        "Tidak ada perubahan tata letak saat memuat atau interaksi"
      ]
    }
  },
  "jp": {
    "addy:define": {
      "brief": "解決策の形を決める前に、問題、困っている人、制約を明確にします。",
      "criteria": [
        "問題ステートメントは、ユーザーとユーザーが経験している問題を特定します。",
        "制約と非目標を書き留める",
        "成功は解決策の前に定義されます"
      ]
    },
    "addy:plan": {
      "brief": "問題を仕様と順序立てた計画に変えます。すべてのステップを検証できる程度に小さくしてください。",
      "criteria": [
        "仕様には範囲、リスク、許容されるトレードオフが含まれています",
        "計画は作業を順序付けられたテスト可能なスライスに分割します",
        "スライス間の依存関係は明示的です"
      ]
    },
    "addy:build": {
      "brief": "検証可能な小さな変更を一度に一つずつ届けます。変更はレビューできる大きさに保ちます。",
      "criteria": [
        "スライスは追加したテストに合格します",
        "差分は一度で確認できるほど小さい",
        "次の段階に進む前に証拠が添付される"
      ]
    },
    "addy:verify": {
      "brief": "現在のタスクの実際のフローをブラウザで実行し、コンソールエラーを確認します。観察結果を添付します。",
      "criteria": [
        "実際のフローは実際のブラウザで動作します",
        "コンソールにはハッピーパスにエラーはありません",
        "観察された出力は証拠として添付されます"
      ],
      "blocked": [
        "実際のブラウザセッションに対して /test を実行します。",
        "合格または不合格の出力を証拠として添付します"
      ]
    },
    "addy:review": {
      "brief": "変更されたすべての行の正確さ、セキュリティ、アクセシビリティ、およびパフォーマンスを確認します。",
      "criteria": [
        "変更されたすべての行が正確であるかどうかがレビューされました",
        "セキュリティとアクセシビリティのリスクがチェックされました",
        "調査結果は解決されるか、明示的に却下されます"
      ]
    },
    "addy:ship": {
      "brief": "変更に計測を追加し、パイプラインを通じてリリースして、その証拠を保管します。",
      "criteria": [
        "ロールバックとモニタリングが実施されている",
        "変更はパイプラインを通じてリリースされます",
        "リリースの証拠が添付されています"
      ]
    },
    "superpowers:brainstorm": {
      "brief": "一度に 1 つずつ質問し、コードの前にオプションと選択したデザインを提示します。",
      "criteria": [
        "デザインノートにはオプションと選択したアプローチが記録されます",
        "未解決の質問が解決またはリスト化される",
        "証拠にはデザインノートが記載されています"
      ]
    },
    "superpowers:plan": {
      "brief": "設計を一連のタスクに変換し、正確なファイル パスと各タスクの検証テストを指定します。",
      "criteria": [
        "plan.md はタスクを順番にリストし、そのファイル パスを指定します。",
        "すべてのタスクには具体的な検証チェックがあります",
        "タスク間の依存関係が明示的である"
      ]
    },
    "superpowers:worktree": {
      "brief": "現在のタスク用に分離された Git ワークツリーを作成し、メインの作業ディレクトリをクリーンな状態に保ちます。",
      "criteria": [
        "ワークツリーのパスとブランチが記録されます",
        "編集前にクリーンなテストベースラインが確認される",
        "ワークツリー内で無関係なファイルは変更されません"
      ]
    },
    "superpowers:execute": {
      "brief": "赤、緑、リファクタリング。動作ごとに 1 つのテストが失敗し、その後、それを合格させる最小のコードがテストされます。",
      "criteria": [
        "新しい動作ごとに失敗するテストが存在します",
        "最小限のコードが各テストをグリーンにします",
        "リファクタリングによりスイート全体をグリーンに保つ"
      ]
    },
    "superpowers:verify": {
      "brief": "障害をデバッグし、実際のアーティファクトに対して修正を検証します。観察された出力を添付します。",
      "criteria": [
        "失敗したケースが修正前に再現される",
        "修正はその後同じチェックに合格します",
        "観察されたコマンド出力は証拠として添付されます"
      ]
    },
    "superpowers:review": {
      "brief": "レビューを依頼し、行動する前にそれぞれの発見のメリットを比較検討してください。",
      "criteria": [
        "レビュー依頼に正確な差分とリスクが記載されている",
        "各調査結果は処理されるか、明示的に却下されます",
        "受け入れられた修正が検証される"
      ]
    },
    "superpowers:finish": {
      "brief": "PR をマージまたは開き、ワークツリーをクリーンアップして、次に何を行うかを決定します。",
      "criteria": [
        "ブランチがマージされているか、PR がオープンしています",
        "ワークツリーと一時ファイルがクリーンアップされます",
        "ハンドオフまたは次のステップが記録されます"
      ]
    },
    "matt:grill": {
      "brief": "大まかなアイデアについてインタビューを受け、決定が下されるたびに記録します。",
      "criteria": [
        "CONTEXT.md は共有語彙を記録します",
        "決定事項は理由とともに書かれます",
        "次に進む前に未解決の質問がリストされます"
      ]
    },
    "matt:spec": {
      "brief": "範囲、非目標、成功を記載した最小の仕様を作成します。",
      "criteria": [
        "spec.md は範囲、範囲外、成功をカバーします",
        "リスクとトレードオフは明確である",
        "実装の詳細は考え出されません"
      ]
    },
    "matt:tickets": {
      "brief": "仕様を小さなチケットに分け、それぞれに完了を証明する確認方法を記載します。",
      "criteria": [
        "各チケットは一度の作業で完了できる",
        "各チケットに確認方法または失敗するケースが記載されている",
        "チケットは依存関係ごとに並べられます"
      ]
    },
    "matt:implement": {
      "brief": "チケットは一度に1枚ずつ。最初に不合格のチェックを記述し、次に合格にするための最小の変更を記述します。",
      "criteria": [
        "変更前にチケットのチェックが失敗する",
        "変更後も同じチェックが通過します",
        "各チケットは独自のコミットとして到着します"
      ],
      "blocked": [
        "現在のチケットについて失敗するチェックを作成します",
        "コードを編集する前に赤色の出力を添付してください"
      ]
    },
    "matt:review": {
      "brief": "仕様および規格との差分を確認してください。すべての発見事項を添付してください。",
      "criteria": [
        "各検出結果にはファイルと行の名前が付けられます",
        "スペックと規格の両方をチェック",
        "受け入れられた修正が検証される"
      ]
    },
    "matt:retro": {
      "brief": "短い振り返りを行い、教訓を一つ忘れない形で残します。",
      "criteria": [
        "1 つの永続的な改善が記録されています",
        "ドキュメント、テスト、または lint 内に存在します",
        "フォローアップは理由を付けて割り当てられるかスキップされる"
      ]
    },
    "pstack:figure": {
      "brief": "タスクを分類し、本当の質問を述べ、証拠に適合する方法を選択します。",
      "criteria": [
        "タスクの種類と実際の質問が書かれています",
        "選択された方法は証拠に適合します",
        "未解決の仮定がリストされています"
      ]
    },
    "pstack:design": {
      "brief": "コードの前にドメインをモデル化し、構造を書き留めます。",
      "criteria": [
        "コアタイプとデータ形状に名前が付けられています",
        "境界と共有状態が明示的である",
        "ADR は選択したデザインを記録します"
      ]
    },
    "pstack:plan": {
      "brief": "作業を小さな単位に分割し、それぞれがチェックで終了します。",
      "criteria": [
        "各ユニットには具体的な検証チェックがあります",
        "ユニットは依存関係によって順序付けされます",
        "すべてのチェックは次のユニットの前に実行されます"
      ]
    },
    "pstack:build": {
      "brief": "作業を支えるツールを作り、必要十分な最小の変更に抑えます。各変更を検証します。",
      "criteria": [
        "各スライスはリストされたチェックに合格します",
        "呼び出し元がなければ抽象化は存在しません",
        "逸脱は証拠とともに記録される"
      ]
    },
    "pstack:prove": {
      "brief": "プロキシや型チェックではなく、実際のアーティファクトに対して証明してください。観察したものを添付します。",
      "criteria": [
        "実際の成果物を使って検証した",
        "チェックは不正な入力で失敗し、修正後の入力で成功する",
        "観察された出力は証拠として添付されます"
      ],
      "blocked": [
        "現在のタスクの検証チェックを実際の成果物に対して実行します。",
        "型チェックではなく、観察された出力を添付してください"
      ]
    },
    "pstack:review": {
      "brief": "前提を攻撃し、懐疑論者として差分を読んでください。すべての調査結果は示されなければなりません。",
      "criteria": [
        "それぞれの発見は再現または証明されます",
        "最小限の修正は実際のアーティファクトで検証されます",
        "却下された調査結果には具体的な理由が残る"
      ]
    },
    "pstack:ship": {
      "brief": "何が変わったかを振り返り、忘れられないようにレッスンをコード化します。",
      "criteria": [
        "検証された変更は引き渡す準備ができています",
        "1 つのレッスンはコード、テスト、または lint でエンコードされます",
        "未解決のリスクとスキップされたチェックが記載されています"
      ]
    },
    "emil:research": {
      "brief": "実際のインターフェースを見て、方向性を選択するために十分な参考資料を集めてください。",
      "criteria": [
        "現在のインターフェイスが検査されます",
        "少なくとも 2 つの参照が比較されます",
        "調査結果は証拠として添付されます"
      ]
    },
    "emil:direction": {
      "brief": "1 つの方向を選択し、構築する前に制約を書き留めます。",
      "criteria": [
        "選んだ方向とその理由が記録されている",
        "レイアウト、タイプ、色の制約が記述されます",
        "参考選択肢が添付されています"
      ]
    },
    "emil:build": {
      "brief": "完全な変更を最小限に抑えて実際のインターフェイスを構築します。ブラウザで確認してください。",
      "criteria": [
        "実際のインターフェースはレイアウトを壊すことなくレンダリングされます。",
        "インタラクティブな状態がカバーされています",
        "ビルドエビデンスが添付されています"
      ]
    },
    "emil:motion": {
      "brief": "階層、状態、またはフィードバックを明確にする場合にのみモーションを実行します。どれにも当てはまらない場合は、切りましょう。",
      "criteria": [
        "すべてのアニメーションの目的が明記されている",
        "トランジションは途中で中断できる",
        "動きを減らす設定で問題なく動作することを確認する"
      ]
    },
    "emil:stress": {
      "brief": "長いラベル、ゼロの項目、空の状態、および途中で中断されたトランジションなど、不正なデータでそれを壊します。",
      "criteria": [
        "最悪の場合のデータは実際の UI に対して実行されます",
        "レイアウトはオーバーフローやシフトなしに保持されます",
        "中断されたトランジションがきれいに回復する"
      ],
      "blocked": [
        "最悪ケースのテスト結果を添付する: 長いラベル、空の状態、中断されたトランジション",
        "まだ再テストが必要な修正に名前を付けてください"
      ]
    },
    "emil:polish": {
      "brief": "ガイドと照らし合わせてインターフェースを確認してください。意味のない装飾は取り除きます。",
      "criteria": [
        "すべてのアニメーションの目的が明記されている",
        "コントラスト、フォーカス、キーボード操作順が基準を満たす",
        "ロード時やインタラクション時にレイアウトが変わることはありません"
      ]
    }
  },
  "kr": {
    "addy:define": {
      "brief": "해결 방식의 형태를 정하기 전에 문제와 이를 겪는 사람, 제약 사항을 명시하세요.",
      "criteria": [
        "문제 설명은 사용자와 사용자가 경험하는 문제를 식별합니다.",
        "제약사항과 비목표가 기록됩니다.",
        "성공은 솔루션보다 먼저 정의됩니다"
      ]
    },
    "addy:plan": {
      "brief": "문제를 명세와 순서가 정해진 계획으로 바꿉니다. 각 단계를 검증할 수 있을 만큼 작게 유지하세요.",
      "criteria": [
        "사양에는 범위, 위험 및 허용되는 장단점이 포함됩니다.",
        "계획은 작업을 순서 있고 테스트 가능한 조각으로 나눕니다.",
        "슬라이스 간의 종속성은 명시적입니다."
      ]
    },
    "addy:build": {
      "brief": "한 번에 하나의 얇고 검증 가능한 슬라이스를 배송하십시오. 검토할 수 있을 만큼 변경 사항을 작게 유지하세요.",
      "criteria": [
        "슬라이스가 추가한 테스트를 통과했습니다.",
        "변경 내역은 한 번에 검토할 수 있을 만큼 작습니다.",
        "다음 단계 이전에 증거가 첨부됩니다."
      ]
    },
    "addy:verify": {
      "brief": "현재 작업의 실제 흐름을 브라우저에서 실행하고 콘솔 오류를 확인하세요. 관찰된 결과를 첨부하세요.",
      "criteria": [
        "실제 흐름은 실제 브라우저에서 작동합니다.",
        "정상 경로에서 콘솔 오류가 없습니다.",
        "관찰된 출력은 증거로 첨부됩니다."
      ],
      "blocked": [
        "실제 브라우저 세션에 대해 /test 실행",
        "합격 또는 불합격 결과를 증거로 첨부하세요."
      ]
    },
    "addy:review": {
      "brief": "정확성, 보안, 접근성 및 성능에 대해 변경된 모든 라인을 검토하십시오.",
      "criteria": [
        "변경된 모든 라인이 정확성을 위해 검토되었습니다.",
        "보안 및 접근성 위험을 점검했습니다.",
        "결과가 해결되거나 명시적으로 기각되었습니다."
      ]
    },
    "addy:ship": {
      "brief": "변경 사항을 계측하고, 파이프라인을 통해 전달하고, 출시 증거를 유지하세요.",
      "criteria": [
        "롤백 및 모니터링이 이루어지고 있습니다.",
        "변경사항이 파이프라인을 통해 릴리스됩니다.",
        "출시 증거가 첨부되었습니다"
      ]
    },
    "superpowers:brainstorm": {
      "brief": "한 번에 하나씩 질문한 다음 코드 앞에 옵션과 선택한 디자인을 제시하세요.",
      "criteria": [
        "디자인 노트에 선택지와 선택한 접근 방식이 기록됩니다.",
        "미해결 질문이 해결되었거나 나열되었습니다.",
        "증거에는 설계 노트가 나열되어 있습니다."
      ]
    },
    "superpowers:plan": {
      "brief": "각 작업에 대해 정확한 파일 경로와 검증 테스트를 지정하여 설계를 일련의 작업으로 전환합니다.",
      "criteria": [
        "plan.md는 작업을 순서대로 나열하고 해당 파일 경로를 지정합니다.",
        "모든 작업에는 구체적인 검증 확인이 있습니다.",
        "작업 간의 종속성이 명시적입니다."
      ]
    },
    "superpowers:worktree": {
      "brief": "기본 작업 디렉터리를 깨끗하게 유지하도록 현재 작업에 사용할 격리된 Git 작업 트리를 만드세요.",
      "criteria": [
        "워크트리 경로와 분기가 기록됩니다.",
        "편집 전에 깨끗한 테스트 기준선이 확인됩니다.",
        "작업 트리에서 관련 없는 파일이 변경되지 않았습니다."
      ]
    },
    "superpowers:execute": {
      "brief": "빨간색, 녹색, 리팩터링. 동작당 하나의 테스트가 실패하고 이를 통과시키는 가장 작은 코드입니다.",
      "criteria": [
        "각각의 새로운 동작에 대해 실패한 테스트가 존재합니다.",
        "최소한의 코드는 각 테스트를 녹색으로 바꿉니다.",
        "리팩터링 후에도 전체 테스트가 통과합니다."
      ]
    },
    "superpowers:verify": {
      "brief": "오류를 디버그하고 실제 아티팩트에 대해 수정 사항을 확인합니다. 관찰된 출력을 첨부합니다.",
      "criteria": [
        "실패한 사례는 수정 전 재현",
        "수정 사항은 나중에 동일한 검사를 통과합니다.",
        "관찰된 명령 출력이 증거로 첨부됩니다."
      ]
    },
    "superpowers:review": {
      "brief": "검토를 요청한 다음, 조치를 취하기 전에 각 결과의 장점을 평가해 보세요.",
      "criteria": [
        "검토 요청에는 정확한 차이점과 위험이 명시되어 있습니다.",
        "각 발견 항목이 처리되거나 명시적으로 무시됩니다.",
        "허용된 수정 사항이 확인되었습니다."
      ]
    },
    "superpowers:finish": {
      "brief": "PR를 병합하거나 열고 작업 트리를 정리한 후 다음 작업을 결정하세요.",
      "criteria": [
        "브랜치가 병합되었거나 PR이 열려 있습니다.",
        "작업 트리 및 임시 파일이 정리됩니다.",
        "핸드오프 또는 다음 단계가 기록됩니다."
      ]
    },
    "matt:grill": {
      "brief": "대략적인 아이디어에 대해 인터뷰를 받고 확정된 각각의 결정을 기록해 보세요.",
      "criteria": [
        "CONTEXT.md는 공유 어휘를 기록합니다.",
        "결정은 이유와 함께 작성됩니다.",
        "계속 진행하기 전에 미해결 질문이 나열됩니다."
      ]
    },
    "matt:spec": {
      "brief": "범위, 비목표, 성공을 기술하는 가장 작은 사양을 작성합니다.",
      "criteria": [
        "spec.md는 범위, 범위 외, 성공을 다룹니다.",
        "위험과 장단점이 명시적입니다.",
        "구현 세부 사항이 발명되지 않았습니다."
      ]
    },
    "matt:tickets": {
      "brief": "명세를 작은 티켓으로 나누고 각 티켓에 완료를 증명할 확인 방법을 명시합니다.",
      "criteria": [
        "각 티켓은 한 번에 끝낼 수 있습니다.",
        "각 티켓에 확인 방법 또는 실패 사례가 명시됩니다.",
        "티켓은 종속성에 따라 정렬됩니다."
      ]
    },
    "matt:implement": {
      "brief": "한 번에 하나의 티켓. 실패한 검사를 먼저 작성한 다음 통과하게 만드는 가장 작은 변경 사항을 작성합니다.",
      "criteria": [
        "변경 전에 티켓의 검사가 실패합니다.",
        "변경 후에도 동일한 검사가 통과됩니다.",
        "각 티켓은 자체 커밋으로 시작됩니다."
      ],
      "blocked": [
        "현재 티켓에 대해 실패하는 검사를 작성하세요",
        "코드를 편집하기 전에 빨간색 출력을 첨부하세요."
      ]
    },
    "matt:review": {
      "brief": "변경 내역을 명세와 표준에 비추어 검토하세요. 모든 발견 사항을 첨부하세요.",
      "criteria": [
        "각 발견 사항에 파일과 줄이 명시되어 있습니다.",
        "사양과 표준을 모두 확인합니다.",
        "허용된 수정 사항이 확인되었습니다."
      ]
    },
    "matt:retro": {
      "brief": "짧은 복고를 실행하고 잊을 수 없는 교훈 하나를 인코딩하세요.",
      "criteria": [
        "한 가지 내구성 향상이 기록되었습니다.",
        "문서, 테스트 또는 린트에 상주합니다.",
        "후속 작업이 이유에 따라 할당되거나 건너뛰었습니다."
      ]
    },
    "pstack:figure": {
      "brief": "과제를 분류하고, 실제 질문을 진술하고, 증거에 맞는 방법을 선택하세요.",
      "criteria": [
        "과제 유형과 실제 문제가 기재되어 있습니다.",
        "선택한 방법이 증거에 적합합니다.",
        "아직 확인되지 않은 가정이 나열되어 있습니다."
      ]
    },
    "pstack:design": {
      "brief": "도메인을 모델링하고 코드 이전에 구조를 적어보세요.",
      "criteria": [
        "핵심 유형 및 데이터 형태의 이름이 지정됩니다.",
        "경계와 공유 상태가 명시적입니다.",
        "ADR는 선택한 디자인을 기록합니다."
      ]
    },
    "pstack:plan": {
      "brief": "작업을 각각 확인으로 끝나는 작은 단위로 나눕니다.",
      "criteria": [
        "각 단위에는 구체적인 검증 점검이 있습니다.",
        "단위는 종속성에 따라 정렬됩니다.",
        "모든 검사는 다음 단위 이전에 실행됩니다."
      ]
    },
    "pstack:build": {
      "brief": "레버를 만들고 최소한의 완전한 변화를 유지하십시오. 각 슬라이스를 확인합니다.",
      "criteria": [
        "각 슬라이스는 나열된 검사를 통과합니다.",
        "호출자 없이는 추상화가 존재하지 않습니다.",
        "편차는 증거와 함께 기록됩니다."
      ]
    },
    "pstack:prove": {
      "brief": "프록시나 유형 검사가 아닌 실제 아티팩트에 대해 이를 증명하십시오. 관찰한 내용을 첨부하세요.",
      "criteria": [
        "실제 결과물을 실행했습니다.",
        "손상된 입력에서 검사가 실패하고 수정된 입력에서 통과됩니다.",
        "관찰된 출력은 증거로 첨부됩니다."
      ],
      "blocked": [
        "실제 결과물에서 현재 작업의 검증 검사를 실행하세요",
        "타입 검사 대신 관찰된 출력을 첨부하세요."
      ]
    },
    "pstack:review": {
      "brief": "전제를 공격하고 회의론자로서 차이점을 읽으십시오. 모든 결과는 표시되어야 합니다.",
      "criteria": [
        "각 결과는 재현되거나 입증되었습니다.",
        "실제 아티팩트에서 최소한의 수정 사항이 확인되었습니다.",
        "기각된 결과는 구체적인 이유를 유지합니다."
      ]
    },
    "pstack:ship": {
      "brief": "변경 사항을 돌아보고 교훈을 잊지 않도록 반영합니다.",
      "criteria": [
        "확인된 변경사항을 전달할 준비가 되었습니다.",
        "교훈 하나를 코드, 테스트 또는 lint 규칙에 반영합니다.",
        "미해결 위험과 건너뛴 검사가 명시되어 있습니다."
      ]
    },
    "emil:research": {
      "brief": "실제 인터페이스를 보고 방향을 선택할 수 있는 충분한 참고 자료를 수집하세요.",
      "criteria": [
        "현재 인터페이스가 검사됩니다.",
        "두 개 이상의 참조가 비교됩니다.",
        "조사 결과를 증거로 첨부합니다"
      ]
    },
    "emil:direction": {
      "brief": "한 가지 방향을 선택하고 구현하기 전에 제약 조건을 적으세요.",
      "criteria": [
        "한 방향을 선택한 데는 이유가 있다",
        "레이아웃, 타이포그래피 및 색상 제약 조건이 작성됩니다.",
        "참고선택사항 첨부"
      ]
    },
    "emil:build": {
      "brief": "최소한의 완전한 변경으로 실제 인터페이스를 구축하십시오. 브라우저에서 확인해보세요.",
      "criteria": [
        "실제 인터페이스는 레이아웃 중단 없이 렌더링됩니다.",
        "대화형 상태가 다뤄집니다.",
        "빌드 증거가 첨부되었습니다."
      ]
    },
    "emil:motion": {
      "brief": "계층 구조, 상태 또는 피드백을 명확히 하는 경우에만 동작합니다. 그 중 어느 것도 해당되지 않으면 잘라내십시오.",
      "criteria": [
        "각 애니메이션의 목적이 명시되어 있습니다.",
        "전환은 진행 중에 중단할 수 있습니다.",
        "동작 줄이기 설정에서 정상적으로 작동하는지 확인합니다."
      ]
    },
    "emil:stress": {
      "brief": "긴 라벨, 0개 항목, 빈 상태 등 까다로운 데이터와 진행 중 중단된 전환으로 UI를 테스트하세요.",
      "criteria": [
        "최악의 경우 데이터는 실제 UI에 대해 실행됩니다.",
        "오버플로나 이동 없이 레이아웃 유지",
        "중단된 전환이 깔끔하게 복구됩니다."
      ],
      "blocked": [
        "최악의 경우 테스트 결과 첨부: 긴 라벨, 빈 상태, 중단된 전환",
        "여전히 재테스트가 필요한 수정 사항의 이름을 지정하세요."
      ]
    },
    "emil:polish": {
      "brief": "가이드와 비교하여 인터페이스를 검토하세요. 의미가 없는 장식은 제거하세요.",
      "criteria": [
        "각 애니메이션의 목적이 명시되어 있습니다.",
        "대비, 포커스 및 키보드 탐색 순서가 기준을 통과합니다.",
        "로드 또는 상호 작용 시 레이아웃 변경 없음"
      ]
    }
  },
  "cn": {
    "addy:define": {
      "brief": "在确定解决方案的形式之前，先说明问题、受影响的人和约束。",
      "criteria": [
        "问题陈述标识了用户和他们遇到的问题。",
        "写下约束和非目标",
        "成功是在任何解决方案之前定义的"
      ]
    },
    "addy:plan": {
      "brief": "将问题转化为规格说明和有序计划。确保每一步都足够小，便于验证。",
      "criteria": [
        "规范涵盖范围、风险和可接受的权衡",
        "计划将工作分解为有序的、可测试的部分",
        "切片之间的依赖关系是明确的"
      ]
    },
    "addy:build": {
      "brief": "每次交付一项小而可验证的改动。保持改动足够小，便于审查。",
      "criteria": [
        "该切片通过了它添加的测试",
        "diff 足够小，可以一次性查看",
        "在下一阶段之前附上证据"
      ]
    },
    "addy:verify": {
      "brief": "在浏览器中运行当前任务的真实流程，检查控制台是否有错误。附上观察到的结果。",
      "criteria": [
        "真实的流程在真实的浏览器中运行",
        "正常流程中控制台没有错误",
        "观察到的输出作为证据附在后面"
      ],
      "blocked": [
        "针对真实的浏览器会话运行 /test",
        "附上通过或失败输出作为证据"
      ]
    },
    "addy:review": {
      "brief": "检查每条更改的行的正确性、安全性、可访问性和性能。",
      "criteria": [
        "每条更改的行都经过检查其正确性",
        "检查安全和可访问性风险",
        "调查结果已得到解决或明确驳回"
      ]
    },
    "addy:ship": {
      "brief": "检测变更，将其通过管道传送，并保留启动证据。",
      "criteria": [
        "回滚和监控到位",
        "变更通过管道发布",
        "附上发布证据"
      ]
    },
    "superpowers:brainstorm": {
      "brief": "一次提出一个问题，然后在任何代码之前呈现选项和所选设计。",
      "criteria": [
        "设计笔记记录选项和选择的方法",
        "未解决的问题已解决或列出",
        "证据列出设计说明"
      ]
    },
    "superpowers:plan": {
      "brief": "将设计转化为一系列任务，为每个任务指定确切的文件路径和验证测试。",
      "criteria": [
        "plan.md 按顺序列出任务并指定其文件路径。",
        "每项任务都有具体的验证检查",
        "任务之间的依赖关系是明确的"
      ]
    },
    "superpowers:worktree": {
      "brief": "为当前任务创建独立的 Git 工作树，保持主工作目录干净。",
      "criteria": [
        "记录工作树路径和分支",
        "编辑前确认干净的测试基线",
        "工作树中没有不相关的文件发生更改"
      ]
    },
    "superpowers:execute": {
      "brief": "红色，绿色，重构。每个行为一次失败的测试，然后是使其通过的最小代码。",
      "criteria": [
        "每个新行为都存在一个失败的测试",
        "最少的代码使每个测试都变绿",
        "重构使整个套件保持绿色"
      ]
    },
    "superpowers:verify": {
      "brief": "调试故障并根据真实工件验证修复情况。附上观察到的输出。",
      "criteria": [
        "修复之前失败的案例会重现",
        "修复之后通过了相同的检查",
        "观察到的命令输出作为证据附在后面"
      ]
    },
    "superpowers:review": {
      "brief": "请求审查，然后在采取行动之前权衡每项发现的优点。",
      "criteria": [
        "审核请求列出了确切的差异和风险",
        "每项发现均得到处理或明确驳回",
        "已接受的修复已得到验证"
      ]
    },
    "superpowers:finish": {
      "brief": "合并或打开 PR，清理工作树，然后决定下一步做什么。",
      "criteria": [
        "分支已合并或 PR 已开放",
        "工作树和临时文件被清理",
        "记录交接或下一步"
      ]
    },
    "matt:grill": {
      "brief": "就粗略的想法进行采访，并记录每个做出的决定。",
      "criteria": [
        "CONTEXT.md记录共享词汇",
        "决定写有其理由",
        "在继续之前列出未解决的问题"
      ]
    },
    "matt:spec": {
      "brief": "编写说明范围、非目标和成功的最小规范。",
      "criteria": [
        "spec.md 涵盖范围、超出范围、成功",
        "风险和权衡是明确的",
        "没有发明实施细节"
      ]
    },
    "matt:tickets": {
      "brief": "将规格说明拆分为小任务，每个任务都注明证明其完成的检查。",
      "criteria": [
        "每个任务都能在一次工作时段内完成",
        "每个任务都注明检查或失败案例",
        "任务按依赖关系排序"
      ]
    },
    "matt:implement": {
      "brief": "一次处理一个任务。先编写会失败的检查，再做使其通过的最小改动。",
      "criteria": [
        "变更前该任务的检查失败",
        "更改后相同的检查通过",
        "每个任务都作为独立提交完成"
      ],
      "blocked": [
        "为当前任务编写会失败的检查",
        "在编辑代码之前附加其红色输出"
      ]
    },
    "matt:review": {
      "brief": "检查与规范和标准的差异。附上每项发现。",
      "criteria": [
        "每项发现都注明文件和行号",
        "规格和标准均经过检查",
        "已接受的修复已得到验证"
      ]
    },
    "matt:retro": {
      "brief": "进行简短回顾，并将一条经验落实到不会被遗忘的地方。",
      "criteria": [
        "记录了一项持久的改进",
        "它存在于文档、测试或 lint 中",
        "因故分配或跳过后续行动"
      ]
    },
    "pstack:figure": {
      "brief": "对任务进行分类，陈述真正的问题，并选择适合证据的方法。",
      "criteria": [
        "已写明任务类型和真正的问题",
        "所选方法符合证据",
        "列出了开放假设"
      ]
    },
    "pstack:design": {
      "brief": "对域进行建模并在编写代码之前写下结构。",
      "criteria": [
        "核心类型和数据形状被命名",
        "边界和共享状态是明确的",
        "ADR 记录所选设计"
      ]
    },
    "pstack:plan": {
      "brief": "将工作分解为小单元，每个单元以检查结束。",
      "criteria": [
        "每个单位都有具体的验证检查",
        "单位按依赖性排序",
        "每个检查都在下一个单元之前运行"
      ]
    },
    "pstack:build": {
      "brief": "构建辅助工作的工具，并保持改动完整且尽可能小。验证每个部分。",
      "criteria": [
        "每个切片都通过其列出的检查",
        "没有调用者就不存在抽象",
        "偏差有证据记录"
      ]
    },
    "pstack:prove": {
      "brief": "根据真实工件而不是代理或类型检查来证明它。附上您观察到的内容。",
      "criteria": [
        "已对真实产物进行验证",
        "检查在错误输入下失败，在修复后的输入下通过",
        "观察到的输出作为证据附在后面"
      ],
      "blocked": [
        "针对真实产物运行当前任务的验证检查",
        "附加观察到的输出，而不是类型检查"
      ]
    },
    "pstack:review": {
      "brief": "以怀疑论者的身份攻击前提并阅读差异。每一个发现都必须被展示。",
      "criteria": [
        "每个发现都被复制或证明",
        "最小修复已在真实工件上得到验证",
        "驳回的调查结果保留具体原因"
      ]
    },
    "pstack:ship": {
      "brief": "回顾发生的变化，并将经验落实下来以免遗忘。",
      "criteria": [
        "已验证的更改已准备好移交",
        "将一条经验落实到代码、测试或 lint 规则中",
        "说明了未解决的风险和跳过的检查"
      ]
    },
    "emil:research": {
      "brief": "查看真实的界面并收集足够的参考来选择方向。",
      "criteria": [
        "检查当前接口",
        "至少比较两个参考文献",
        "附上调查结果作为证据"
      ]
    },
    "emil:direction": {
      "brief": "在构建之前选择一个方向并写下约束条件。",
      "criteria": [
        "选择一个方向是有原因的",
        "记录布局、字体和颜色约束",
        "附上参考选择"
      ]
    },
    "emil:build": {
      "brief": "以最小的完整改变构建真实的界面。在浏览器中检查一下。",
      "criteria": [
        "真实的界面渲染没有布局中断",
        "涵盖交互状态",
        "附上构建证据"
      ]
    },
    "emil:motion": {
      "brief": "仅在动画能清晰表达层级、状态或反馈时使用。否则移除动画。",
      "criteria": [
        "每个动画都注明其用途",
        "过渡动画进行中可以中断",
        "检查减少动态效果设置下的表现是否正常"
      ]
    },
    "emil:stress": {
      "brief": "用极端数据测试界面：长标签、零个项目、空状态，以及进行中被中断的过渡动画。",
      "criteria": [
        "最坏情况数据针对真实 UI 进行测试",
        "布局保持不变，不会溢出或移位",
        "中断的转换可以干净地恢复"
      ],
      "blocked": [
        "附上极端情况的测试结果：长标签、空状态、中断的过渡动画",
        "列出仍需要重新测试的任何修复"
      ]
    },
    "emil:polish": {
      "brief": "根据指南检查界面。去掉没有意义的装饰。",
      "criteria": [
        "每个动画都注明其用途",
        "对比度、焦点和键盘导航顺序均通过检查",
        "加载或交互时不会发生布局偏移"
      ]
    }
  },
  "es": {
    "addy:define": {
      "brief": "Describa el problema, a quién afecta y las limitaciones antes de elegir la forma de la solución.",
      "criteria": [
        "El planteamiento del problema identifica al usuario y el problema que experimenta.",
        "Se anotan las limitaciones y los no objetivos.",
        "El éxito se define antes que cualquier solución"
      ]
    },
    "addy:plan": {
      "brief": "Convierta el problema en una especificación y un plan ordenado. Mantenga cada paso lo suficientemente pequeño como para verificarlo.",
      "criteria": [
        "La especificación cubre el alcance, los riesgos y las compensaciones aceptadas.",
        "El plan divide el trabajo en porciones ordenadas y comprobables",
        "Las dependencias entre partes son explícitas"
      ]
    },
    "addy:build": {
      "brief": "Envíe una porción delgada y verificable a la vez. Mantenga el cambio lo suficientemente pequeño como para revisarlo.",
      "criteria": [
        "La parte supera las pruebas añadidas para ella.",
        "La diferencia es lo suficientemente pequeña como para revisarla de una sola vez.",
        "Se adjunta evidencia antes de la siguiente etapa."
      ]
    },
    "addy:verify": {
      "brief": "Ejecute el flujo real de la tarea en un navegador y compruebe si hay errores en la consola. Adjunte el resultado observado.",
      "criteria": [
        "El flujo real funciona en un navegador real",
        "La consola no muestra errores en el flujo normal.",
        "El resultado observado se adjunta como evidencia."
      ],
      "blocked": [
        "Ejecute /test en una sesión de navegador real",
        "Adjunte el resultado de aprobado o reprobado como evidencia"
      ]
    },
    "addy:review": {
      "brief": "Revise cada línea modificada para comprobar su corrección, seguridad, accesibilidad y rendimiento.",
      "criteria": [
        "Cada línea modificada fue revisada para verificar su corrección.",
        "Se comprobaron los riesgos de seguridad y accesibilidad",
        "Los hallazgos se resuelven o se descartan explícitamente."
      ]
    },
    "addy:ship": {
      "brief": "Instrumente el cambio, envíelo a través del proceso y conserve la evidencia del lanzamiento.",
      "criteria": [
        "La reversión y el monitoreo están implementados",
        "El cambio se libera a través del pipeline.",
        "Se adjunta evidencia de lanzamiento."
      ]
    },
    "superpowers:brainstorm": {
      "brief": "Haga una pregunta a la vez, luego presente las opciones y el diseño elegido antes de cualquier código.",
      "criteria": [
        "La nota de diseño registra las opciones y el enfoque elegido",
        "Las preguntas abiertas se resuelven o enumeran",
        "La evidencia enumera la nota de diseño."
      ]
    },
    "superpowers:plan": {
      "brief": "Convierta el diseño en una secuencia de tareas, especificando rutas de archivo exactas y una prueba de verificación para cada tarea.",
      "criteria": [
        "plan.md enumera las tareas en orden y especifica sus rutas de archivo.",
        "Cada tarea tiene un control de verificación concreto.",
        "Las dependencias entre tareas son explícitas."
      ]
    },
    "superpowers:worktree": {
      "brief": "Cree un árbol de trabajo de Git aislado para la tarea actual y mantenga limpio el directorio principal.",
      "criteria": [
        "Se registran la ruta y la rama del árbol de trabajo.",
        "La línea base de prueba limpia se confirma antes de las ediciones",
        "No se han modificado archivos no relacionados en el árbol de trabajo."
      ]
    },
    "superpowers:execute": {
      "brief": "Rojo, verde, refactor. Una prueba fallida por comportamiento, luego el código más pequeño que lo hace pasar.",
      "criteria": [
        "Existe una prueba fallida para cada nuevo comportamiento.",
        "El código mínimo hace que cada prueba sea verde",
        "Refactor mantiene toda la suite verde"
      ]
    },
    "superpowers:verify": {
      "brief": "Depure el error y verifique la solución con el artefacto real. Adjunte el resultado observado.",
      "criteria": [
        "El caso fallido se reproduce antes de la solución.",
        "La solución pasa la misma verificación después.",
        "La salida observada del comando se adjunta como evidencia."
      ]
    },
    "superpowers:review": {
      "brief": "Solicite una revisión y luego evalúe cada hallazgo según sus méritos antes de actuar.",
      "criteria": [
        "La solicitud de revisión nombra la diferencia y el riesgo exactos",
        "Cada hallazgo se maneja o se descarta explícitamente.",
        "Se verifican las correcciones aceptadas"
      ]
    },
    "superpowers:finish": {
      "brief": "Fusione o abra un PR, limpie el árbol de trabajo y luego decida qué sigue.",
      "criteria": [
        "La rama está fusionada o hay una PR abierta",
        "Se limpian el árbol de trabajo y los archivos temporales.",
        "Se registra el traspaso o el siguiente paso"
      ]
    },
    "matt:grill": {
      "brief": "Sea entrevistado sobre la idea aproximada y registre cada decisión acordada a medida que se toma.",
      "criteria": [
        "CONTEXT.md registra el vocabulario compartido",
        "Las decisiones se escriben con sus razones.",
        "Las preguntas abiertas se enumeran antes de continuar."
      ]
    },
    "matt:spec": {
      "brief": "Escriba la especificación más pequeña que indique el alcance, los no objetivos y el éxito.",
      "criteria": [
        "spec.md cubre alcance, fuera de alcance y éxito",
        "Los riesgos y las compensaciones son explícitos",
        "No se inventa ningún detalle de implementación."
      ]
    },
    "matt:tickets": {
      "brief": "Divida la especificación en tickets pequeños que indiquen cómo verificar que están terminados.",
      "criteria": [
        "Cada ticket se puede completar en una sesión",
        "Cada ticket indica su comprobación o caso fallido",
        "Los tickets están ordenados por dependencia."
      ]
    },
    "matt:implement": {
      "brief": "Un ticket a la vez. Escriba primero la comprobación que falla y luego el cambio mínimo para que pase.",
      "criteria": [
        "La comprobación del ticket falla antes del cambio.",
        "La misma comprobación pasa después del cambio.",
        "Cada ticket se entrega en su propio commit"
      ],
      "blocked": [
        "Escriba la comprobación que falla para el ticket actual",
        "Adjunte su salida roja antes de editar el código."
      ]
    },
    "matt:review": {
      "brief": "Revise la diferencia con las especificaciones y los estándares. Adjunte cada hallazgo.",
      "criteria": [
        "Cada hallazgo nombra archivo y línea",
        "Se verifican las especificaciones y los estándares.",
        "Se verifican las correcciones aceptadas"
      ]
    },
    "matt:retro": {
      "brief": "Ejecute una breve retrospectiva y codifique una lección donde no se pueda olvidar.",
      "criteria": [
        "Se registra una mejora duradera",
        "Se registra en un documento, una prueba o una regla de lint.",
        "Se asigna o se omite el seguimiento con motivo"
      ]
    },
    "pstack:figure": {
      "brief": "Clasifique la tarea, plantee la pregunta real y elija un método que se ajuste a la evidencia.",
      "criteria": [
        "El tipo de tarea y la pregunta real están escritos.",
        "El método elegido se ajusta a la evidencia.",
        "Se enumeran los supuestos abiertos."
      ]
    },
    "pstack:design": {
      "brief": "Modele el dominio y escriba la estructura antes del código.",
      "criteria": [
        "Se nombran los tipos centrales y las formas de datos.",
        "Los límites y el estado compartido son explícitos.",
        "Un ADR registra el diseño elegido"
      ]
    },
    "pstack:plan": {
      "brief": "Divida el trabajo en unidades pequeñas que terminen con una comprobación.",
      "criteria": [
        "Cada unidad cuenta con un control de verificación concreto.",
        "Las unidades están ordenadas por dependencia.",
        "Cada verificación se ejecuta antes de la siguiente unidad."
      ]
    },
    "pstack:build": {
      "brief": "Cree la herramienta que facilite el trabajo y haga el cambio completo más pequeño. Verifique cada parte.",
      "criteria": [
        "Cada porción pasa su verificación listada.",
        "No existe ninguna abstracción sin código que la use",
        "Las desviaciones se registran con evidencia."
      ]
    },
    "pstack:prove": {
      "brief": "Pruébelo con el artefacto real, no con un proxy o una verificación de tipo. Adjunta lo que observaste.",
      "criteria": [
        "Se probó el artefacto real.",
        "La comprobación falla con la entrada incorrecta y pasa con la corregida.",
        "El resultado observado se adjunta como evidencia."
      ],
      "blocked": [
        "Ejecute la comprobación de la tarea actual en el artefacto real",
        "Adjunte el resultado observado, no una verificación de tipo"
      ]
    },
    "pstack:review": {
      "brief": "Ataca la premisa y lee la diferencia como un escéptico. Cada hallazgo debe ser mostrado.",
      "criteria": [
        "Cada hallazgo es reproducido o probado.",
        "La solución mínima se verifica en el artefacto real.",
        "Los hallazgos desestimados mantienen una razón concreta"
      ]
    },
    "pstack:ship": {
      "brief": "Reflexione sobre lo que cambió y codifique la lección para que no se olvide.",
      "criteria": [
        "El cambio verificado está listo para entregarse.",
        "Una lección queda incorporada en código, una prueba o una regla de lint",
        "Se indican los riesgos abiertos y los controles omitidos."
      ]
    },
    "emil:research": {
      "brief": "Mira la interfaz real y reúne suficientes referencias para elegir una dirección.",
      "criteria": [
        "Se inspecciona la interfaz actual.",
        "Se comparan al menos dos referencias.",
        "Los hallazgos se adjuntan como evidencia."
      ]
    },
    "emil:direction": {
      "brief": "Elija una dirección y escriba las restricciones antes de construir.",
      "criteria": [
        "Se indica la dirección elegida y su motivo.",
        "Se anotan las restricciones de composición, tipografía y color",
        "Se adjuntan opciones de referencia."
      ]
    },
    "emil:build": {
      "brief": "Construya la interfaz real con el cambio completo más pequeño. Compruébalo en el navegador.",
      "criteria": [
        "La interfaz real se representa sin interrupción del diseño.",
        "Los estados interactivos están cubiertos.",
        "Se adjunta evidencia de construcción."
      ]
    },
    "emil:motion": {
      "brief": "Movimiento solo cuando aclara jerarquía, estado o retroalimentación. Si no hace nada de eso, córtelo.",
      "criteria": [
        "Se indica el propósito de cada animación.",
        "Las transiciones pueden interrumpirse durante la animación",
        "Se comprueba que la opción de reducir movimiento funcione correctamente."
      ]
    },
    "emil:stress": {
      "brief": "Pruebe la interfaz con datos extremos: etiquetas largas, cero elementos, estados vacíos y una transición interrumpida durante la animación.",
      "criteria": [
        "Los datos del peor de los casos se comparan con la interfaz de usuario real",
        "El diseño se mantiene sin desbordamiento ni desplazamiento.",
        "Las transiciones interrumpidas se recuperan limpiamente"
      ],
      "blocked": [
        "Adjunte el peor de los casos: etiquetas largas, estado vacío, transición interrumpida",
        "Nombra cualquier solución que aún necesite una nueva prueba."
      ]
    },
    "emil:polish": {
      "brief": "Revise la interfaz con la guía. Retire la decoración que no tenga significado.",
      "criteria": [
        "Se indica el propósito de cada animación.",
        "Se comprueban el contraste, el foco y el orden de navegación con teclado.",
        "Sin cambios de diseño durante la carga o la interacción"
      ]
    }
  },
  "fr": {
    "addy:define": {
      "brief": "Énoncez le problème, les personnes concernées et les contraintes avant de choisir la forme de la solution.",
      "criteria": [
        "L'énoncé du problème identifie l'utilisateur et le problème qu'il rencontre.",
        "Les contraintes et les non-objectifs sont écrits",
        "Le succès est défini avant toute solution"
      ]
    },
    "addy:plan": {
      "brief": "Transformez le problème en spécifications et en plan ordonné. Gardez chaque étape suffisamment petite pour vérifier.",
      "criteria": [
        "La spécification couvre la portée, les risques et les compromis acceptés",
        "Le plan divise le travail en tranches ordonnées et testables",
        "Les dépendances entre les tranches sont explicites"
      ]
    },
    "addy:build": {
      "brief": "Expédiez une tranche fine et vérifiable à la fois. Gardez le changement suffisamment petit pour pouvoir être examiné.",
      "criteria": [
        "La tranche réussit les tests qu'elle a ajoutés",
        "Diff est suffisamment petit pour être examiné en une seule séance",
        "Les preuves sont jointes avant la prochaine étape"
      ]
    },
    "addy:verify": {
      "brief": "Exécutez le parcours réel de la tâche dans un navigateur et vérifiez les erreurs de console. Joignez le résultat observé.",
      "criteria": [
        "Le vrai flux fonctionne dans un vrai navigateur",
        "La console ne présente aucune erreur dans le parcours normal",
        "Les résultats observés sont joints à titre de preuve"
      ],
      "blocked": [
        "Exécutez /test sur une vraie session de navigateur",
        "Joindre la sortie de réussite ou d'échec comme preuve"
      ]
    },
    "addy:review": {
      "brief": "Examinez chaque ligne modifiée pour vérifier son exactitude, sa sécurité, son accessibilité et ses performances.",
      "criteria": [
        "Chaque ligne modifiée a été vérifiée pour son exactitude",
        "Les risques de sécurité et d’accessibilité ont été vérifiés",
        "Les résultats sont résolus ou explicitement rejetés"
      ]
    },
    "addy:ship": {
      "brief": "Instrumentez le changement, expédiez-le via le pipeline et conservez les preuves de lancement.",
      "criteria": [
        "La restauration et la surveillance sont en place",
        "Le changement est libéré via le pipeline",
        "La preuve de lancement est jointe"
      ]
    },
    "superpowers:brainstorm": {
      "brief": "Posez une question à la fois, puis présentez les options et la conception choisie avant tout code.",
      "criteria": [
        "La note de conception présente les options et l'approche choisie",
        "Les questions ouvertes sont résolues ou répertoriées",
        "Les preuves répertorient la note de conception"
      ]
    },
    "superpowers:plan": {
      "brief": "Transformez la conception en une séquence de tâches, en spécifiant les chemins de fichiers exacts et un test de vérification pour chaque tâche.",
      "criteria": [
        "plan.md répertorie les tâches dans l'ordre et spécifie leurs chemins de fichiers.",
        "Chaque tâche a un contrôle de vérification concret",
        "Les dépendances entre les tâches sont explicites"
      ]
    },
    "superpowers:worktree": {
      "brief": "Créez un arbre de travail Git isolé pour la tâche en cours afin de garder le répertoire principal propre.",
      "criteria": [
        "Le chemin et la branche de l'arbre de travail sont enregistrés",
        "Une ligne de base de test propre est confirmée avant les modifications",
        "Aucun fichier non lié n'a été modifié dans l'arbre de travail"
      ]
    },
    "superpowers:execute": {
      "brief": "Rouge, vert, refactorisez. Un test échoué par comportement, puis le plus petit code qui le fait réussir.",
      "criteria": [
        "Un test d'échec existe pour chaque nouveau comportement",
        "Un code minimal fait passer chaque test au vert",
        "Refactor garde toute la suite verte"
      ]
    },
    "superpowers:verify": {
      "brief": "Déboguez l’échec et vérifiez le correctif par rapport au véritable artefact. Joignez la sortie observée.",
      "criteria": [
        "Le cas défaillant se reproduit avant le correctif",
        "Le correctif passe ensuite le même contrôle",
        "Le résultat de la commande observé est joint comme preuve"
      ]
    },
    "superpowers:review": {
      "brief": "Demandez un examen, puis évaluez chaque conclusion selon ses mérites avant d'agir.",
      "criteria": [
        "La demande d'examen nomme la différence et le risque exacts",
        "Chaque constatation est traitée ou explicitement rejetée",
        "Les correctifs acceptés sont vérifiés"
      ]
    },
    "superpowers:finish": {
      "brief": "Fusionnez la branche ou ouvrez une PR, nettoyez l'arbre de travail, puis décidez de la suite.",
      "criteria": [
        "La branche est fusionnée ou une PR est ouverte",
        "L'arbre de travail et les fichiers temporaires sont nettoyés",
        "Le transfert ou l'étape suivante est enregistré"
      ]
    },
    "matt:grill": {
      "brief": "Faites-vous interviewer sur l'idée approximative et enregistrez chaque décision arrêtée au fur et à mesure qu'elle est prise.",
      "criteria": [
        "CONTEXT.md enregistre le vocabulaire partagé",
        "Les décisions sont écrites avec leurs motifs",
        "Les questions ouvertes sont répertoriées avant de continuer"
      ]
    },
    "matt:spec": {
      "brief": "Écrivez la plus petite spécification indiquant la portée, les non-objectifs et le succès.",
      "criteria": [
        "spec.md couvre la portée, hors portée, le succès",
        "Les risques et les compromis sont explicites",
        "Aucun détail d'implémentation n'est inventé"
      ]
    },
    "matt:tickets": {
      "brief": "Découpez la spécification en petits tickets indiquant chacun comment vérifier leur réalisation.",
      "criteria": [
        "Chaque ticket peut être terminé en une séance",
        "Chaque ticket indique sa vérification ou son cas défaillant",
        "Les tickets sont classés selon leurs dépendances"
      ]
    },
    "matt:implement": {
      "brief": "Un ticket à la fois. Écrivez d'abord le contrôle qui échoue, puis le plus petit changement qui le fait réussir.",
      "criteria": [
        "Le contrôle du ticket échoue avant le changement",
        "Le même contrôle passe après le changement",
        "Chaque ticket atterrit comme son propre commit"
      ],
      "blocked": [
        "Écrivez le contrôle qui échoue pour le ticket en cours",
        "Attachez sa sortie rouge avant de modifier le code"
      ]
    },
    "matt:review": {
      "brief": "Examinez la différence par rapport aux spécifications et aux normes. Joignez chaque constatation.",
      "criteria": [
        "Chaque résultat nomme un fichier et une ligne",
        "Les spécifications et les normes sont toutes deux vérifiées",
        "Les correctifs acceptés sont vérifiés"
      ]
    },
    "matt:retro": {
      "brief": "Exécutez une courte rétro et encodez une leçon là où elle ne peut pas être oubliée.",
      "criteria": [
        "Une amélioration durable est enregistrée",
        "Elle figure dans un document, un test ou une règle de lint",
        "Le suivi est attribué ou ignoré avec raison"
      ]
    },
    "pstack:figure": {
      "brief": "Classez la tâche, énoncez la vraie question et choisissez une méthode qui correspond aux preuves.",
      "criteria": [
        "Le type de tâche et la vraie question sont écrits",
        "La méthode choisie correspond aux preuves",
        "Les hypothèses ouvertes sont répertoriées"
      ]
    },
    "pstack:design": {
      "brief": "Modélisez le domaine et notez la structure avant le code.",
      "criteria": [
        "Les types de base et les formes de données sont nommés",
        "Les limites et l'état partagé sont explicites",
        "Un ADR enregistre le design choisi"
      ]
    },
    "pstack:plan": {
      "brief": "Divisez le travail en petites unités qui se terminent chacune par une vérification.",
      "criteria": [
        "Chaque unité dispose d'une vérification concrète",
        "Les unités sont classées par dépendance",
        "Chaque contrôle est exécuté avant l'unité suivante"
      ]
    },
    "pstack:build": {
      "brief": "Créez l'outil qui facilite le travail et limitez-vous au plus petit changement complet. Vérifiez chaque partie.",
      "criteria": [
        "Chaque tranche réussit son contrôle répertorié",
        "Aucune abstraction n'existe sans appelant",
        "Les écarts sont enregistrés avec preuve"
      ]
    },
    "pstack:prove": {
      "brief": "Prouvez-le par rapport au véritable artefact, pas à un proxy ou à une vérification de type. Joignez ce que vous avez observé.",
      "criteria": [
        "L'artefact réel a été testé",
        "La vérification échoue avec une entrée incorrecte et réussit avec l'entrée corrigée",
        "Les résultats observés sont joints à titre de preuve"
      ],
      "blocked": [
        "Exécutez la vérification de la tâche en cours sur l'artefact réel",
        "Joindre la sortie observée, pas une vérification de type"
      ]
    },
    "pstack:review": {
      "brief": "Attaquez la prémisse et lisez la différence en tant que sceptique. Chaque constatation doit être démontrée.",
      "criteria": [
        "Chaque constat est reproduit ou prouvé",
        "Le correctif minimal est vérifié sur l'artefact réel",
        "Les conclusions rejetées gardent une raison concrète"
      ]
    },
    "pstack:ship": {
      "brief": "Réfléchissez à ce qui a changé et codez la leçon afin qu’elle ne puisse pas être oubliée.",
      "criteria": [
        "La modification vérifiée est prête à être transférée",
        "Une leçon est codée en code, test ou lint",
        "Les risques ouverts et les contrôles ignorés sont indiqués"
      ]
    },
    "emil:research": {
      "brief": "Regardez la véritable interface et rassemblez suffisamment de références pour choisir une direction.",
      "criteria": [
        "L'interface actuelle est inspectée",
        "Au moins deux références sont comparées",
        "Les résultats sont joints à titre de preuve"
      ]
    },
    "emil:direction": {
      "brief": "Choisissez une direction et notez les contraintes avant de construire.",
      "criteria": [
        "La direction choisie et sa raison sont indiquées",
        "Les contraintes de mise en page, de typographie et de couleur sont écrites",
        "Les choix de référence sont joints"
      ]
    },
    "emil:build": {
      "brief": "Construisez la véritable interface avec le plus petit changement complet. Vérifiez-le dans le navigateur.",
      "criteria": [
        "La vraie interface s'affiche sans rupture de mise en page",
        "Les états interactifs sont couverts",
        "La preuve de construction est jointe"
      ]
    },
    "emil:motion": {
      "brief": "Utilisez l'animation uniquement pour clarifier la hiérarchie, l'état ou le retour à l'utilisateur. Sinon, supprimez-la.",
      "criteria": [
        "Le rôle de chaque animation est indiqué",
        "Les transitions peuvent être interrompues pendant leur déroulement",
        "Le mode de réduction des animations est vérifié et fonctionne correctement"
      ]
    },
    "emil:stress": {
      "brief": "Testez l'interface avec des données extrêmes : des étiquettes longues, aucun élément, des états vides et une transition interrompue en cours d'animation.",
      "criteria": [
        "Les données du pire des cas sont comparées à la véritable interface utilisateur",
        "La mise en page est maintenue sans débordement ni décalage",
        "Les transitions interrompues se rétablissent proprement"
      ],
      "blocked": [
        "Joignez le résultat du test extrême : étiquettes longues, état vide, transition interrompue",
        "Nommez tout correctif qui nécessite encore un nouveau test"
      ]
    },
    "emil:polish": {
      "brief": "Examinez l’interface par rapport au guide. Supprimez les décorations qui n’ont aucun sens.",
      "criteria": [
        "Le rôle de chaque animation est indiqué",
        "Le contraste, le focus et l'ordre de navigation au clavier sont conformes",
        "Aucun changement de mise en page lors du chargement ou de l'interaction"
      ]
    }
  },
  "ru": {
    "addy:define": {
      "brief": "Прежде чем выбирать форму решения, опишите проблему, кого она затрагивает и какие есть ограничения.",
      "criteria": [
        "В формулировке проблемы идентифицируется пользователь и проблема, с которой он сталкивается.",
        "Ограничения и нецели записаны.",
        "Успех определяется прежде любого решения"
      ]
    },
    "addy:plan": {
      "brief": "Превратите проблему в спецификацию и упорядоченный план. Делайте каждый шаг достаточно маленьким, чтобы его можно было проверить.",
      "criteria": [
        "Спецификация охватывает объем, риски и принятые компромиссы.",
        "План разбивает работу на упорядоченные, тестируемые части.",
        "Зависимости между срезами явные"
      ]
    },
    "addy:build": {
      "brief": "Отправляйте по одному тонкому, поддающемуся проверке кусочку за раз. Сохраняйте изменения достаточно небольшими, чтобы их можно было просмотреть.",
      "criteria": [
        "Срез проходит добавленные им тесты",
        "Разница достаточно мала, чтобы ее можно было просмотреть за один присест.",
        "Доказательства приобщаются перед следующим этапом"
      ]
    },
    "addy:verify": {
      "brief": "Выполните реальный сценарий текущей задачи в браузере и проверьте ошибки консоли. Прикрепите наблюдаемый результат.",
      "criteria": [
        "Реальный поток работает в реальном браузере",
        "В консоли нет ошибок при обычном сценарии",
        "Наблюдаемый результат прилагается в качестве доказательства"
      ],
      "blocked": [
        "Запустите /test в реальном сеансе браузера.",
        "Прикрепите результат «пройден или не пройден» в качестве доказательства"
      ]
    },
    "addy:review": {
      "brief": "Проверьте каждую измененную строку на предмет правильности, безопасности, доступности и производительности.",
      "criteria": [
        "Каждая измененная строка проверялась на корректность.",
        "Проверены риски безопасности и доступности",
        "Выводы решены или явно отклонены"
      ]
    },
    "addy:ship": {
      "brief": "Инструментируйте изменение, отправляйте его по конвейеру и сохраняйте доказательства запуска.",
      "criteria": [
        "Откат и мониторинг имеются.",
        "Изменение выпускается через конвейер",
        "Доказательства запуска приложены."
      ]
    },
    "superpowers:brainstorm": {
      "brief": "Задавайте один вопрос за раз, затем предлагайте варианты и выбранный дизайн перед любым кодом.",
      "criteria": [
        "В заметке о проектировании записаны варианты и выбранный подход",
        "Открытые вопросы решены или перечислены",
        "В доказательствах перечислены примечания к проектированию."
      ]
    },
    "superpowers:plan": {
      "brief": "Превратите проект в последовательность задач, указав точные пути к файлам и проверочный тест для каждой задачи.",
      "criteria": [
        "plan.md перечисляет задачи по порядку и указывает пути к их файлам.",
        "Каждая задача имеет конкретную проверку",
        "Зависимости между задачами явные"
      ]
    },
    "superpowers:worktree": {
      "brief": "Создайте изолированное рабочее дерево Git для текущей задачи, чтобы основной рабочий каталог оставался чистым.",
      "criteria": [
        "Путь и ветвь рабочего дерева записываются.",
        "Базовый уровень чистого теста подтверждается перед редактированием",
        "В рабочем дереве не изменены несвязанные файлы."
      ]
    },
    "superpowers:execute": {
      "brief": "Красный, зеленый, рефакторинг. Один неудачный тест на каждое поведение, затем наименьший код, который позволяет его пройти.",
      "criteria": [
        "Для каждого нового поведения существует неудавшийся тест.",
        "Минимальный код превращает каждый тест в зеленый цвет",
        "Рефакторинг сохраняет весь пакет зеленым"
      ]
    },
    "superpowers:verify": {
      "brief": "Отладьте сбой и проверьте исправление на реальном артефакте. Прикрепите наблюдаемый результат.",
      "criteria": [
        "Неисправный случай воспроизводится до исправления",
        "Исправление впоследствии проходит ту же проверку.",
        "Наблюдаемый вывод команды прилагается в качестве доказательства."
      ]
    },
    "superpowers:review": {
      "brief": "Попросите провести проверку, а затем взвесьте каждый вывод по существу, прежде чем действовать.",
      "criteria": [
        "В запросе на проверку указываются точные различия и риски.",
        "Каждый вывод обрабатывается или явно отклоняется.",
        "Принятые исправления проверены."
      ]
    },
    "superpowers:finish": {
      "brief": "Объедините или откройте PR, очистите рабочее дерево и решите, что делать дальше.",
      "criteria": [
        "Ветка объединена или открыт PR.",
        "Рабочее дерево и временные файлы очищаются.",
        "Передача или следующий шаг записывается"
      ]
    },
    "matt:grill": {
      "brief": "Пройдите собеседование по поводу грубой идеи и записывайте каждое принятое решение по мере его принятия.",
      "criteria": [
        "CONTEXT.md записывает общий словарь",
        "Решения пишутся с указанием причин",
        "Прежде чем двигаться дальше, перечисляются открытые вопросы."
      ]
    },
    "matt:spec": {
      "brief": "Напишите наименьшую спецификацию, описывающую объем, отсутствие целей и успех.",
      "criteria": [
        "spec.md охватывает масштаб, выход за рамки, успех",
        "Риски и компромиссы очевидны",
        "Детали реализации не придуманы"
      ]
    },
    "matt:tickets": {
      "brief": "Разбейте спецификацию на небольшие задачи. В каждой укажите проверку, подтверждающую её выполнение.",
      "criteria": [
        "Каждую задачу можно выполнить за один сеанс",
        "В каждой задаче указана проверка или случай её отказа",
        "Задачи упорядочены по зависимостям"
      ]
    },
    "matt:implement": {
      "brief": "Выполняйте по одной задаче. Сначала напишите проверку, которая не проходит, затем внесите минимальное исправление.",
      "criteria": [
        "Проверка задачи не проходит до изменения",
        "Такая же проверка проходит после изменения",
        "Каждая задача оформлена отдельным коммитом."
      ],
      "blocked": [
        "Напишите проверку, которая не проходит для текущей задачи.",
        "Прикрепите его красный вывод перед редактированием кода."
      ]
    },
    "matt:review": {
      "brief": "Просмотрите разницу в соответствии со спецификацией и стандартами. Прикрепите каждое заключение.",
      "criteria": [
        "Для каждого замечания указаны файл и строка",
        "Спецификации и стандарты проверяются",
        "Принятые исправления проверены."
      ]
    },
    "matt:retro": {
      "brief": "Запустите короткое ретро и закодируйте один урок, чтобы его невозможно было забыть.",
      "criteria": [
        "Зарегистрировано одно стойкое улучшение.",
        "Улучшение записано в документе, тесте или правиле lint.",
        "Последующее наблюдение назначено или пропущено с указанием причины"
      ]
    },
    "pstack:figure": {
      "brief": "Классифицируйте задачу, сформулируйте реальный вопрос и выберите метод, соответствующий доказательствам.",
      "criteria": [
        "Тип задачи и реальный вопрос написаны",
        "Выбранный метод соответствует доказательствам",
        "Открытые предположения перечислены"
      ]
    },
    "pstack:design": {
      "brief": "Смоделируйте предметную область и запишите структуру перед написанием кода.",
      "criteria": [
        "Основные типы и формы данных названы",
        "Границы и общее состояние являются явными",
        "ADR записывает выбранный дизайн."
      ]
    },
    "pstack:plan": {
      "brief": "Разбейте работу на небольшие части, каждая из которых заканчивается проверкой.",
      "criteria": [
        "Каждая единица имеет конкретную проверочную проверку",
        "Единицы упорядочены по зависимости",
        "Каждая проверка выполняется перед следующим блоком"
      ]
    },
    "pstack:build": {
      "brief": "Создайте инструмент для работы и внесите минимальное полное изменение. Проверьте каждую часть.",
      "criteria": [
        "Каждый срез проходит проверку по списку.",
        "Нет абстракций, которые не используются вызывающим кодом",
        "Отклонения фиксируются с доказательствами"
      ]
    },
    "pstack:prove": {
      "brief": "Докажите это с помощью реального артефакта, а не прокси или проверки типа. Прикрепите то, что вы заметили.",
      "criteria": [
        "Реальный результат был проверен",
        "Проверка завершается неудачей при нарушении ввода и проходит при исправлении",
        "Наблюдаемый результат прилагается в качестве доказательства"
      ],
      "blocked": [
        "Запустите проверку текущей задачи на реальном результате.",
        "Прикрепите наблюдаемый вывод, а не проверку типа"
      ]
    },
    "pstack:review": {
      "brief": "Атакуйте предпосылку и читайте разницу как скептик. Любую находку необходимо показать.",
      "criteria": [
        "Каждый вывод воспроизводится или доказывается",
        "Минимальное исправление проверено на реальном артефакте.",
        "Отклоненные выводы сохраняют конкретную причину"
      ]
    },
    "pstack:ship": {
      "brief": "Подумайте о том, что изменилось, и закодируйте урок, чтобы его нельзя было забыть.",
      "criteria": [
        "Подтвержденное изменение готово к передаче.",
        "Один урок закодирован в коде, тесте или lint",
        "Указываются открытые риски и пропущенные проверки"
      ]
    },
    "emil:research": {
      "brief": "Посмотрите на реальный интерфейс и соберите достаточно референсов, чтобы выбрать направление.",
      "criteria": [
        "Текущий интерфейс проверен",
        "Сравниваются как минимум два референса",
        "Выводы прилагаются в качестве доказательств."
      ]
    },
    "emil:direction": {
      "brief": "Выберите одно направление и запишите ограничения перед строительством.",
      "criteria": [
        "Указаны выбранное направление и причина выбора",
        "Записаны ограничения макета, типографики и цвета.",
        "Варианты ссылок прилагаются."
      ]
    },
    "emil:build": {
      "brief": "Создайте настоящий интерфейс с минимальными полными изменениями. Проверьте это в браузере.",
      "criteria": [
        "Реальный интерфейс отображается без разрыва макета.",
        "Интерактивные состояния охвачены",
        "Доказательства сборки приложены."
      ]
    },
    "emil:motion": {
      "brief": "Движение только там, где оно проясняет иерархию, состояние или обратную связь. Если ничего из этого не происходит, обрежьте его.",
      "criteria": [
        "Для каждой анимации указано её назначение.",
        "Переходы можно прервать во время анимации",
        "Режим уменьшения анимации проверен и работает корректно"
      ]
    },
    "emil:stress": {
      "brief": "Разрушьте его с помощью плохих данных: длинные метки, ноль элементов, пустые состояния и переход, прерванный в процессе выполнения.",
      "criteria": [
        "Данные наихудшего случая применяются к реальному пользовательскому интерфейсу.",
        "Макет сохраняется без переполнения или смещения",
        "Прерванные переходы восстанавливаются чисто"
      ],
      "blocked": [
        "Прикрепите результат проверки крайних случаев: длинные метки, пустое состояние, прерванный переход.",
        "Назовите любое исправление, которое все еще требует повторного тестирования."
      ]
    },
    "emil:polish": {
      "brief": "Сравните интерфейс с руководством. Удалите украшение, не несущее никакого смысла.",
      "criteria": [
        "Для каждой анимации указано её назначение.",
        "Контраст, фокус и порядок навигации с клавиатуры проверены",
        "Нет смещения макета при загрузке или взаимодействии"
      ]
    }
  }
};
