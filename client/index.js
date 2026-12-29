(() => {
  let registeredStylesheets;
  window.__ModuleLoader__.load({
    id: "@cyuberpunk/dsh-pathway",
    meta: () => ({ stylesheets: registeredStylesheets }),
    factory: (require) => {
      var module = { exports: {} };
      var exports = module.exports;
      const React = require("react");
      const { createPortal } = require("react-dom");
      const { useState, useEffect, useRef, useCallback, useSyncExternalStore } = React;
      const h = React.createElement;

      const DATA = __PATHWAY_CLIENT_DATA__;
      const CREATORS = DATA.creators;
      const CREATOR_BY_ID = new Map(CREATORS.map((creator) => [creator.id, creator]));
      const CREATOR_IDS = CREATORS.map((creator) => creator.id);
      const PHASE_COLOR = {
        discover: "#829CC0",
        shape: "#A499C4",
        plan: "#A499C4",
        build: "#7CB2A6",
        motion: "#7CB2A6",
        verify: "#C8AD7C",
        review: "#C395A9",
        ship: "#85AD92"
      };
      const ACCENTS = {
        addy: "#8FB0D8",
        superpowers: "#A371F7",
        matt: "#D9966B",
        pstack: "#79A9E6",
        emil: "#E3B341"
      };
      const KICKER = {
        addy: "Engineering · Release pipeline",
        superpowers: "Disciplined delivery · Route",
        matt: "Skill chain · Main flow",
        pstack: "Rigor and design · Runbook",
        emil: "Design engineering · Route"
      };
      const LENS_LABEL = { addy: "Signals", superpowers: "Guide", matt: "Field guide", pstack: "Evidence", emil: "Guide" };
      const REMOTE_PACKAGE = "dsh-pathway";
      const PATHWAY_SERVICE = "pathway";
      const DECK_KINDS = { addy: "pathway-deck-addy", superpowers: "pathway-deck-superpowers", matt: "pathway-deck-matt", pstack: "pathway-deck-pstack", emil: "pathway-deck-emil" };
      const LANGUAGE_IDS = new Set(["en", "id", "jp", "kr", "cn", "ru", "es", "fr"]);
      const LANGUAGE_CHOICES = new Set(["auto", ...LANGUAGE_IDS]);
      const LANGUAGE_OPTIONS = ["auto", "en", "id", "jp", "kr", "cn", "ru", "es", "fr"];
      const LANGUAGE_COPY = {
        en: {
          settings: "Language Settings", closeDeck: "Close deck", system: "System language", systemHelp: "For the Pathway interface and instructions.", deck: "Deck language", deckHelp: "For requested work-context prose.", auto: "Auto",
          names: { en: "English", id: "Indonesian", jp: "Japanese", kr: "Korean", cn: "Chinese", ru: "Russian", es: "Spanish", fr: "French" },
          ui: { skills: "Skills", history: "History", loading: "Reading Pathway progress…", chooseWorkflow: "Choose one workflow", oneBundlePerSession: "One bundle per session", bundles: "Bundles", removeFromSession: "Remove from session", switchHint: "Switching keeps progress and history", approvalNeeded: "Approval needed", needsRecheck: "Needs recheck", skippedApproved: "Skipped · approved", done: "Done", blocked: "Blocked", inProgress: "In progress", ready: "Ready", locked: "Locked", upNext: "Up next", pending: "Pending", keepStageRequired: "Keep stage required", approveSkip: "Approve skip", approvalPrompt: "If Harness shows the approval prompt in chat, review it there.", evidenceNote: "Evidence note", meetsDoneCriteria: "This evidence meets the done criteria.", stageChanged: "Stage changed while you were editing. Check the latest evidence before continuing.", cancel: "Cancel", reviewLatestState: "Review latest state", saveEvidence: "Save evidence", confirmComplete: "Confirm complete", reviewEvidence: "Review evidence", reopenForRecheck: "Reopen for recheck", resumeStage: "Resume stage", startStage: "Start stage", askAgent: "Ask agent", doneWhen: "Done when", evidenceSoFar: "Evidence so far", noEvidence: "No evidence attached yet.", next: "Next", noHistory: "No history yet.", allBundles: "All bundles", allTypes: "All types", openDeck: "Open deck", hide: "Hide", showDetails: "Show details", hideDetails: "Hide details", noReason: "No reason given.", evidenceStale: "Evidence is stale.", earlierStageChanged: "An earlier stage changed after this evidence was recorded.", rerunChecks: "Re-run the checks or attach fresh evidence to unlock", agentAskedSkip: "Agent asked to skip this stage", approvingSkips: "Approving skips this stage", andUnlocks: "and unlocks", stillRequired: "Still required", evidenceLabel: "Evidence", youApprovedAt: "You approved at", reasonLabel: "Reason", noReasonRecorded: "No reason recorded.", skippedResolved: "Skipped stage stays visible and counts as resolved.", progressComplete: "Every stage is resolved. Done and approved-skipped stages stay on record.", skipHistory: "The skip decision and its reason are recorded in History.", blockedHistory: "Blocked attempts are logged in History and shown here until the stage's evidence exists.", progressGated: "Progress is gated by evidence.", skillsForStage: "Skills for this stage:", stageCount: "stages", skillCount: "skills", completeSummary: "Every stage is resolved. Done and approved-skipped stages are on record; the timeline keeps the full history.", blockedEvidence: "The agent attempted to move ahead before this stage had evidence.", staleEvidenceCopy: "An earlier stage changed after this evidence was recorded. Re-run the checks or attach fresh evidence before continuing.", skipQuestion: "Skip", agentReason: "Agent's reason", gateCount: "gates", newestAtBottom: "Newest at the bottom" }
        },
        id: {
          settings: "Pengaturan bahasa", closeDeck: "Tutup deck", system: "Bahasa sistem", systemHelp: "Untuk antarmuka dan instruksi Pathway.", deck: "Bahasa deck", deckHelp: "Untuk prosa konteks kerja yang diminta.", auto: "Otomatis",
          names: { en: "Inggris", id: "Indonesia", jp: "Jepang", kr: "Korea", cn: "Mandarin", ru: "Rusia", es: "Spanyol", fr: "Prancis" },
          ui: { skills: "Keahlian", history: "Riwayat", loading: "Memuat progres Pathway…", chooseWorkflow: "Pilih satu workflow", oneBundlePerSession: "Satu bundle per sesi", bundles: "Bundle", removeFromSession: "Hapus dari sesi", switchHint: "Pergantian mempertahankan progres dan riwayat", approvalNeeded: "Perlu persetujuan", needsRecheck: "Perlu diperiksa ulang", skippedApproved: "Dilewati · disetujui", done: "Selesai", blocked: "Terblokir", inProgress: "Sedang berjalan", ready: "Siap", locked: "Terkunci", upNext: "Berikutnya", pending: "Menunggu", keepStageRequired: "Tetap wajibkan stage", approveSkip: "Setujui lewati", approvalPrompt: "Jika Harness menampilkan permintaan persetujuan di chat, periksa di sana.", evidenceNote: "Catatan bukti", meetsDoneCriteria: "Bukti ini memenuhi kriteria selesai.", stageChanged: "Stage berubah saat Anda mengedit. Periksa bukti terbaru sebelum melanjutkan.", cancel: "Batal", reviewLatestState: "Periksa status terbaru", saveEvidence: "Simpan bukti", confirmComplete: "Konfirmasi selesai", reviewEvidence: "Periksa bukti", reopenForRecheck: "Buka ulang untuk diperiksa", resumeStage: "Lanjutkan stage", startStage: "Mulai stage", askAgent: "Minta bantuan agent", doneWhen: "Kriteria selesai", evidenceSoFar: "Bukti saat ini", noEvidence: "Belum ada bukti.", next: "Berikutnya", noHistory: "Belum ada riwayat.", allBundles: "Semua bundle", allTypes: "Semua jenis", openDeck: "Buka deck", hide: "Sembunyikan", showDetails: "Tampilkan detail", hideDetails: "Sembunyikan detail", noReason: "Tidak ada alasan.", evidenceStale: "Bukti sudah kedaluwarsa.", earlierStageChanged: "Stage sebelumnya berubah setelah bukti ini dicatat.", rerunChecks: "Jalankan ulang pemeriksaan atau lampirkan bukti baru untuk membuka", agentAskedSkip: "Agent meminta melewati stage ini", approvingSkips: "Persetujuan ini melewati stage", andUnlocks: "dan membuka", stillRequired: "Masih wajib", evidenceLabel: "Bukti", youApprovedAt: "Anda menyetujui pada", reasonLabel: "Alasan", noReasonRecorded: "Alasan tidak dicatat.", skippedResolved: "Stage yang dilewati tetap terlihat dan dianggap selesai.", progressComplete: "Semua stage sudah selesai. Stage yang selesai dan dilewati dengan persetujuan tetap tercatat.", skipHistory: "Keputusan melewati dan alasannya dicatat di Riwayat.", blockedHistory: "Percobaan yang diblokir dicatat di Riwayat dan ditampilkan sampai stage memiliki bukti.", progressGated: "Progres bergantung pada bukti.", skillsForStage: "Keahlian untuk stage ini:", stageCount: "stage", skillCount: "keahlian", completeSummary: "Semua stage sudah selesai. Stage yang selesai dan dilewati dengan persetujuan tercatat; timeline menyimpan riwayat lengkap.", blockedEvidence: "Agent mencoba melanjutkan sebelum stage ini memiliki bukti.", staleEvidenceCopy: "Stage sebelumnya berubah setelah bukti ini dicatat. Jalankan ulang pemeriksaan atau lampirkan bukti baru sebelum melanjutkan.", skipQuestion: "Lewati", agentReason: "Alasan agent", gateCount: "gate", newestAtBottom: "Terbaru di bagian bawah" }
        },
        jp: {
          settings: "言語設定", closeDeck: "デッキを閉じる", system: "システム言語", systemHelp: "Pathway の UI と指示に使用します。", deck: "デッキの言語", deckHelp: "依頼された作業コンテキストの文章に使用します。", auto: "自動",
          names: { en: "英語", id: "インドネシア語", jp: "日本語", kr: "韓国語", cn: "中国語", ru: "ロシア語", es: "スペイン語", fr: "フランス語" },
          ui: { skills: "スキル", history: "履歴", loading: "Pathway の進捗を読み込んでいます…", chooseWorkflow: "ワークフローを選択", oneBundlePerSession: "1 セッションにつき 1 bundle", bundles: "Bundle", removeFromSession: "セッションから削除", switchHint: "切り替えても進捗と履歴は保持されます", approvalNeeded: "承認が必要", needsRecheck: "再確認が必要", skippedApproved: "スキップ済み · 承認済み", done: "完了", blocked: "ブロック中", inProgress: "進行中", ready: "準備完了", locked: "ロック中", upNext: "次の stage", pending: "保留中", keepStageRequired: "stage を必須のままにする", approveSkip: "スキップを承認", approvalPrompt: "Harness の承認リクエストがチャットに表示された場合は、そこで確認してください。", evidenceNote: "証拠のメモ", meetsDoneCriteria: "この証拠は完了条件を満たしています。", stageChanged: "編集中に stage が変更されました。続行する前に最新の証拠を確認してください。", cancel: "キャンセル", reviewLatestState: "最新の状態を確認", saveEvidence: "証拠を保存", confirmComplete: "完了を確認", reviewEvidence: "証拠を確認", reopenForRecheck: "再確認のために再開", resumeStage: "stage を再開", startStage: "stage を開始", askAgent: "agent に依頼", doneWhen: "完了条件", evidenceSoFar: "現在の証拠", noEvidence: "証拠はまだありません。", next: "次へ", noHistory: "履歴はまだありません。", allBundles: "すべての bundle", allTypes: "すべての種類", openDeck: "デッキを開く", hide: "隠す", showDetails: "詳細を表示", hideDetails: "詳細を隠す", noReason: "理由はありません。", evidenceStale: "証拠が古くなっています。", earlierStageChanged: "証拠の記録後に前の stage が変更されました。", rerunChecks: "確認をやり直すか、新しい証拠を添付して解除してください", agentAskedSkip: "agent がこの stage のスキップを依頼しました", approvingSkips: "承認するとこの stage をスキップします", andUnlocks: "次を解除します", stillRequired: "未完了", evidenceLabel: "証拠", youApprovedAt: "承認日時", reasonLabel: "理由", noReasonRecorded: "理由は記録されていません。", skippedResolved: "スキップした stage は表示され、解決済みとして扱われます。", progressComplete: "すべての stage が解決されました。完了および承認済みのスキップは記録されています。", skipHistory: "スキップの判断と理由は History に記録されています。", blockedHistory: "Blocked の試行は History に記録され、stage の証拠がそろうまでここに表示されます。", progressGated: "証拠がないと進めません。", skillsForStage: "この stage のスキル:", stageCount: "stage", skillCount: "スキル", completeSummary: "すべての stage が解決されました。完了と承認済みスキップが記録され、timeline に全履歴が残ります。", blockedEvidence: "この stage の証拠がないまま agent が先に進もうとしました。", staleEvidenceCopy: "証拠の記録後に前の stage が変更されました。続行前に確認をやり直すか、新しい証拠を添付してください。", skipQuestion: "スキップ", agentReason: "agent の理由", gateCount: "gate", newestAtBottom: "最新は下に表示" }
        },
        kr: {
          settings: "언어 설정", closeDeck: "덱 닫기", system: "시스템 언어", systemHelp: "Pathway 인터페이스와 지침에 사용합니다.", deck: "덱 언어", deckHelp: "요청한 작업 맥락 설명에 사용합니다.", auto: "자동",
          names: { en: "영어", id: "인도네시아어", jp: "일본어", kr: "한국어", cn: "중국어", ru: "러시아어", es: "스페인어", fr: "프랑스어" },
          ui: { skills: "스킬", history: "기록", loading: "Pathway 진행 상황을 불러오는 중…", chooseWorkflow: "워크플로 선택", oneBundlePerSession: "세션당 bundle 하나", bundles: "Bundle", removeFromSession: "세션에서 제거", switchHint: "전환해도 진행 상황과 기록은 유지됩니다", approvalNeeded: "승인 필요", needsRecheck: "재확인 필요", skippedApproved: "건너뜀 · 승인됨", done: "완료", blocked: "차단됨", inProgress: "진행 중", ready: "준비됨", locked: "잠김", upNext: "다음", pending: "대기 중", keepStageRequired: "stage 계속 필수", approveSkip: "건너뛰기 승인", approvalPrompt: "Harness 승인 요청이 채팅에 표시되면 그곳에서 검토하세요.", evidenceNote: "근거 메모", meetsDoneCriteria: "이 근거는 완료 기준을 충족합니다.", stageChanged: "편집 중 stage가 변경되었습니다. 계속하기 전에 최신 근거를 확인하세요.", cancel: "취소", reviewLatestState: "최신 상태 검토", saveEvidence: "근거 저장", confirmComplete: "완료 확인", reviewEvidence: "근거 검토", reopenForRecheck: "재확인을 위해 다시 열기", resumeStage: "stage 재개", startStage: "stage 시작", askAgent: "agent에게 요청", doneWhen: "완료 기준", evidenceSoFar: "현재 근거", noEvidence: "아직 근거가 없습니다.", next: "다음", noHistory: "아직 기록이 없습니다.", allBundles: "모든 bundle", allTypes: "모든 유형", openDeck: "덱 열기", hide: "숨기기", showDetails: "세부 정보 보기", hideDetails: "세부 정보 숨기기", noReason: "이유가 없습니다.", evidenceStale: "근거가 오래되었습니다.", earlierStageChanged: "이 근거를 기록한 뒤 이전 stage가 변경되었습니다.", rerunChecks: "검사를 다시 실행하거나 새 근거를 첨부해 잠금을 해제하세요", agentAskedSkip: "agent가 이 stage를 건너뛰도록 요청했습니다", approvingSkips: "승인하면 이 stage를 건너뜁니다", andUnlocks: "다음 stage가 열립니다", stillRequired: "아직 필요함", evidenceLabel: "근거", youApprovedAt: "승인 시각", reasonLabel: "이유", noReasonRecorded: "기록된 이유가 없습니다.", skippedResolved: "건너뛴 stage는 계속 표시되며 해결된 것으로 처리됩니다.", progressComplete: "모든 stage가 해결되었습니다. 완료 및 승인된 건너뛰기가 기록되어 있습니다.", skipHistory: "건너뛰기 결정과 이유가 기록에 저장됩니다.", blockedHistory: "차단된 시도는 기록에 저장되고 stage에 근거가 생길 때까지 여기에 표시됩니다.", progressGated: "근거가 있어야 진행할 수 있습니다.", skillsForStage: "이 stage에 필요한 skill:", stageCount: "단계", skillCount: "skill", completeSummary: "모든 stage가 해결되었습니다. 완료 및 승인된 건너뛰기는 기록되고 전체 기록은 timeline에 남습니다.", blockedEvidence: "이 stage에 근거가 없는데 agent가 진행하려고 했습니다.", staleEvidenceCopy: "근거를 기록한 뒤 이전 stage가 변경되었습니다. 계속하기 전에 검사를 다시 실행하거나 새 근거를 첨부하세요.", skipQuestion: "건너뛰기", agentReason: "agent의 이유", gateCount: "gate", newestAtBottom: "최신 항목은 아래에 표시" }
        },
        cn: {
          settings: "语言设置", closeDeck: "关闭 deck", system: "系统语言", systemHelp: "用于 Pathway 界面和说明。", deck: "Deck 语言", deckHelp: "用于所请求的工作上下文说明。", auto: "自动",
          names: { en: "英语", id: "印度尼西亚语", jp: "日语", kr: "韩语", cn: "中文", ru: "俄语", es: "西班牙语", fr: "法语" },
          ui: { skills: "技能", history: "历史", loading: "正在读取 Pathway 进度…", chooseWorkflow: "选择一个 workflow", oneBundlePerSession: "每个会话只能使用一个 bundle", bundles: "Bundle", removeFromSession: "从会话中移除", switchHint: "切换后仍保留进度和历史", approvalNeeded: "需要批准", needsRecheck: "需要重新检查", skippedApproved: "已跳过 · 已批准", done: "已完成", blocked: "已阻止", inProgress: "进行中", ready: "就绪", locked: "已锁定", upNext: "接下来", pending: "待处理", keepStageRequired: "继续要求完成此 stage", approveSkip: "批准跳过", approvalPrompt: "如果 Harness 在 chat 中显示批准请求，请在那里查看。", evidenceNote: "证据说明", meetsDoneCriteria: "此证据符合完成条件。", stageChanged: "编辑期间 stage 已更改。继续前请检查最新证据。", cancel: "取消", reviewLatestState: "检查最新状态", saveEvidence: "保存证据", confirmComplete: "确认完成", reviewEvidence: "检查证据", reopenForRecheck: "重新打开并检查", resumeStage: "继续 stage", startStage: "开始 stage", askAgent: "请求 agent 处理", doneWhen: "完成条件", evidenceSoFar: "当前证据", noEvidence: "尚无证据。", next: "下一步", noHistory: "尚无历史记录。", allBundles: "所有 bundle", allTypes: "所有类型", openDeck: "打开 deck", hide: "隐藏", showDetails: "显示详情", hideDetails: "隐藏详情", noReason: "未提供原因。", evidenceStale: "证据已过期。", earlierStageChanged: "记录此证据后，前一个 stage 发生了变化。", rerunChecks: "重新运行检查或附上新证据以解除锁定", agentAskedSkip: "agent 请求跳过此 stage", approvingSkips: "批准后将跳过此 stage", andUnlocks: "并解锁", stillRequired: "仍需完成", evidenceLabel: "证据", youApprovedAt: "批准时间", reasonLabel: "原因", noReasonRecorded: "未记录原因。", skippedResolved: "已跳过的 stage 仍会显示，并视为已解决。", progressComplete: "所有 stage 均已解决。已完成和批准跳过的 stage 都有记录。", skipHistory: "跳过决定及原因已记录在 History 中。", blockedHistory: "受阻操作会记录在 History 中，并在 stage 有证据前显示在此处。", progressGated: "必须提供证据才能继续。", skillsForStage: "此 stage 的 skills:", stageCount: "个阶段", skillCount: "项技能", completeSummary: "所有 stage 均已解决。已完成和批准跳过的 stage 都有记录，timeline 会保留完整历史。", blockedEvidence: "agent 在此 stage 尚无证据时尝试继续。", staleEvidenceCopy: "记录此证据后，前一个 stage 发生了变化。继续前请重新运行检查或附上新证据。", skipQuestion: "跳过", agentReason: "agent 的原因", gateCount: "gate", newestAtBottom: "最新记录显示在底部" }
        },
        ru: {
          settings: "Настройки языка", closeDeck: "Закрыть deck", system: "Системный язык", systemHelp: "Для интерфейса и инструкций Pathway.", deck: "Язык deck", deckHelp: "Для запрошенных пояснений по рабочему контексту.", auto: "Авто",
          names: { en: "Английский", id: "Индонезийский", jp: "Японский", kr: "Корейский", cn: "Китайский", ru: "Русский", es: "Испанский", fr: "Французский" },
          ui: { skills: "Навыки", history: "История", loading: "Загрузка прогресса Pathway…", chooseWorkflow: "Выберите workflow", oneBundlePerSession: "Один bundle на сессию", bundles: "Bundle", removeFromSession: "Удалить из сессии", switchHint: "Прогресс и история сохраняются при переключении", approvalNeeded: "Требуется подтверждение", needsRecheck: "Нужно проверить снова", skippedApproved: "Пропущено · подтверждено", done: "Готово", blocked: "Заблокировано", inProgress: "Выполняется", ready: "Готово к запуску", locked: "Заблокировано", upNext: "Далее", pending: "Ожидает", keepStageRequired: "Оставить stage обязательным", approveSkip: "Подтвердить пропуск", approvalPrompt: "Если Harness покажет запрос подтверждения в чате, проверьте его там.", evidenceNote: "Запись о доказательстве", meetsDoneCriteria: "Это доказательство соответствует критериям завершения.", stageChanged: "Во время редактирования stage изменился. Проверьте актуальные доказательства перед продолжением.", cancel: "Отмена", reviewLatestState: "Проверить последнее состояние", saveEvidence: "Сохранить доказательство", confirmComplete: "Подтвердить завершение", reviewEvidence: "Проверить доказательство", reopenForRecheck: "Открыть для повторной проверки", resumeStage: "Продолжить stage", startStage: "Запустить stage", askAgent: "Попросить agent", doneWhen: "Условия завершения", evidenceSoFar: "Текущие доказательства", noEvidence: "Доказательств пока нет.", next: "Далее", noHistory: "Истории пока нет.", allBundles: "Все bundle", allTypes: "Все типы", openDeck: "Открыть deck", hide: "Скрыть", showDetails: "Показать подробности", hideDetails: "Скрыть подробности", noReason: "Причина не указана.", evidenceStale: "Доказательство устарело.", earlierStageChanged: "После записи этого доказательства изменился предыдущий stage.", rerunChecks: "Повторите проверки или приложите новые доказательства, чтобы разблокировать", agentAskedSkip: "agent попросил пропустить этот stage", approvingSkips: "Подтверждение пропускает этот stage", andUnlocks: "и открывает", stillRequired: "Ещё требуется", evidenceLabel: "Доказательство", youApprovedAt: "Вы подтвердили в", reasonLabel: "Причина", noReasonRecorded: "Причина не записана.", skippedResolved: "Пропущенный stage остаётся видимым и считается решённым.", progressComplete: "Все этапы решены. Завершённые и подтверждённые пропуски сохранены.", skipHistory: "Решение о пропуске и его причина записаны в History.", blockedHistory: "Заблокированные попытки записаны в History и показаны здесь, пока у stage нет доказательств.", progressGated: "Для продолжения нужны доказательства.", skillsForStage: "Навыки для stage:", stageCount: "этапов", skillCount: "навыков", completeSummary: "Все этапы решены. Завершённые и подтверждённые пропуски записаны; timeline хранит полную историю.", blockedEvidence: "agent попытался продолжить до появления доказательств для этого stage.", staleEvidenceCopy: "После записи доказательства предыдущий stage изменился. Перед продолжением повторите проверки или приложите новые доказательства.", skipQuestion: "Пропустить", agentReason: "Причина agent", gateCount: "этапа проверки", newestAtBottom: "Сначала старые записи" }
        },
        es: {
          settings: "Configuración de idioma", closeDeck: "Cerrar el deck", system: "Idioma del sistema", systemHelp: "Para la interfaz y las instrucciones de Pathway.", deck: "Idioma del deck", deckHelp: "Para el texto del contexto de trabajo solicitado.", auto: "Automático",
          names: { en: "Inglés", id: "Indonesio", jp: "Japonés", kr: "Coreano", cn: "Chino", ru: "Ruso", es: "Español", fr: "Francés" },
          ui: { skills: "Habilidades", history: "Historial", loading: "Cargando el progreso de Pathway…", chooseWorkflow: "Elige un workflow", oneBundlePerSession: "Un bundle por sesión", bundles: "Bundles", removeFromSession: "Quitar de la sesión", switchHint: "El cambio conserva el progreso y el historial", approvalNeeded: "Se necesita aprobación", needsRecheck: "Hay que volver a comprobarlo", skippedApproved: "Omitido · aprobado", done: "Completado", blocked: "Bloqueado", inProgress: "En curso", ready: "Listo", locked: "Bloqueado", upNext: "A continuación", pending: "Pendiente", keepStageRequired: "Mantener el stage como obligatorio", approveSkip: "Aprobar omisión", approvalPrompt: "Si Harness muestra la solicitud de aprobación en el chat, revísala allí.", evidenceNote: "Nota de evidencia", meetsDoneCriteria: "Esta evidencia cumple los criterios de finalización.", stageChanged: "El stage cambió mientras lo editabas. Revisa la evidencia más reciente antes de continuar.", cancel: "Cancelar", reviewLatestState: "Revisar el estado más reciente", saveEvidence: "Guardar evidencia", confirmComplete: "Confirmar finalización", reviewEvidence: "Revisar evidencia", reopenForRecheck: "Reabrir para volver a comprobar", resumeStage: "Reanudar stage", startStage: "Iniciar stage", askAgent: "Pedir al agent", doneWhen: "Criterios de finalización", evidenceSoFar: "Evidencia actual", noEvidence: "Todavía no hay evidencia.", next: "Siguiente", noHistory: "Todavía no hay historial.", allBundles: "Todos los bundles", allTypes: "Todos los tipos", openDeck: "Abrir el deck", hide: "Ocultar", showDetails: "Mostrar detalles", hideDetails: "Ocultar detalles", noReason: "No se indicó un motivo.", evidenceStale: "La evidencia está desactualizada.", earlierStageChanged: "Una etapa anterior cambió después de registrar esta evidencia.", rerunChecks: "Vuelve a ejecutar las comprobaciones o adjunta evidencia nueva para desbloquear", agentAskedSkip: "El agente pidió omitir esta etapa", approvingSkips: "Al aprobar, se omite esta etapa", andUnlocks: "y se desbloquea", stillRequired: "Aún necesario", evidenceLabel: "Evidencia", youApprovedAt: "Aprobaste el", reasonLabel: "Motivo", noReasonRecorded: "No se registró ningún motivo.", skippedResolved: "La etapa omitida sigue visible y cuenta como resuelta.", progressComplete: "Todas las etapas están resueltas. Las etapas completadas y las omisiones aprobadas quedan registradas.", skipHistory: "La decisión de omitir y su motivo quedan registrados en History.", blockedHistory: "Los intentos bloqueados se registran en History y se muestran aquí hasta que la etapa tenga evidencia.", progressGated: "Se necesita evidencia para avanzar.", skillsForStage: "Skills para esta etapa:", stageCount: "etapas", skillCount: "skills", completeSummary: "Todas las etapas están resueltas. Las etapas completadas y las omisiones aprobadas quedan registradas; timeline conserva el historial completo.", blockedEvidence: "El agente intentó avanzar antes de que esta etapa tuviera evidencia.", staleEvidenceCopy: "Una etapa anterior cambió después de registrar esta evidencia. Vuelve a ejecutar las comprobaciones o adjunta evidencia nueva antes de continuar.", skipQuestion: "Omitir", agentReason: "Motivo del agente", gateCount: "gate", newestAtBottom: "Lo más reciente aparece abajo" }
        },
        fr: {
          settings: "Paramètres de langue", closeDeck: "Fermer le deck", system: "Langue système", systemHelp: "Pour l’interface et les instructions de Pathway.", deck: "Langue du deck", deckHelp: "Pour le texte demandé sur le contexte de travail.", auto: "Automatique",
          names: { en: "Anglais", id: "Indonésien", jp: "Japonais", kr: "Coréen", cn: "Chinois", ru: "Russe", es: "Espagnol", fr: "Français" },
          ui: { skills: "Compétences", history: "Historique", loading: "Chargement de la progression Pathway…", chooseWorkflow: "Choisissez un workflow", oneBundlePerSession: "Un bundle par session", bundles: "Bundles", removeFromSession: "Retirer de la session", switchHint: "Le changement conserve la progression et l’historique", approvalNeeded: "Approbation requise", needsRecheck: "Vérification requise", skippedApproved: "Ignoré · approuvé", done: "Terminé", blocked: "Bloqué", inProgress: "En cours", ready: "Prêt", locked: "Verrouillé", upNext: "À suivre", pending: "En attente", keepStageRequired: "Garder le stage obligatoire", approveSkip: "Approuver le saut", approvalPrompt: "Si Harness affiche la demande d’approbation dans le chat, vérifiez-la là-bas.", evidenceNote: "Note de preuve", meetsDoneCriteria: "Cette preuve respecte les critères de fin.", stageChanged: "Le stage a changé pendant la modification. Vérifiez la preuve la plus récente avant de continuer.", cancel: "Annuler", reviewLatestState: "Vérifier le dernier état", saveEvidence: "Enregistrer la preuve", confirmComplete: "Confirmer la fin", reviewEvidence: "Vérifier la preuve", reopenForRecheck: "Rouvrir pour vérification", resumeStage: "Reprendre le stage", startStage: "Démarrer le stage", askAgent: "Demander à l’agent", doneWhen: "Critères de fin", evidenceSoFar: "Preuve actuelle", noEvidence: "Aucune preuve pour le moment.", next: "Suivant", noHistory: "Aucun historique pour le moment.", allBundles: "Tous les bundles", allTypes: "Tous les types", openDeck: "Ouvrir le deck", hide: "Masquer", showDetails: "Afficher les détails", hideDetails: "Masquer les détails", noReason: "Aucun motif indiqué.", evidenceStale: "Les preuves sont obsolètes.", earlierStageChanged: "Une étape précédente a changé après l'enregistrement de ces preuves.", rerunChecks: "Relancez les vérifications ou joignez de nouvelles preuves pour débloquer", agentAskedSkip: "L'agent a demandé à ignorer cette étape", approvingSkips: "L'approbation ignore cette étape", andUnlocks: "et déverrouille", stillRequired: "Encore requis", evidenceLabel: "Preuves", youApprovedAt: "Vous avez approuvé le", reasonLabel: "Motif", noReasonRecorded: "Aucun motif enregistré.", skippedResolved: "L'étape ignorée reste visible et compte comme résolue.", progressComplete: "Toutes les étapes sont résolues. Les étapes terminées et les étapes ignorées avec approbation restent enregistrées.", skipHistory: "La décision d'ignorer l'étape et son motif sont enregistrés dans History.", blockedHistory: "Les tentatives bloquées sont consignées dans History et affichées ici jusqu'à ce que l'étape ait des preuves.", progressGated: "Les preuves sont nécessaires pour continuer.", skillsForStage: "Compétences pour cette étape:", stageCount: "étapes", skillCount: "compétences", completeSummary: "Toutes les étapes sont résolues. Les étapes terminées et les étapes ignorées avec approbation sont enregistrées; timeline conserve l'historique complet.", blockedEvidence: "L'agent a tenté de continuer avant que cette étape ait des preuves.", staleEvidenceCopy: "Une étape précédente a changé après l'enregistrement de ces preuves. Relancez les vérifications ou joignez de nouvelles preuves avant de continuer.", skipQuestion: "Ignorer", agentReason: "Motif de l'agent", gateCount: "gates", newestAtBottom: "Le plus récent apparaît en bas" }
        }
      };

      const SKILLS_UI_COPY = {
        en: { title: "Skills in this bundle", intro: "On-route skills load automatically with their stage. Extra skills stay available when you name them; they never unlock a stage.", collapseAll: "Collapse all", expandAll: "Expand all", extra: "Extra", route: "Route", offRoute: "OFF THE ROUTE", availableWhenNamed: "Available when named", example: "Example:", noLibrary: "No skill library is available for this bundle.", footer: "Groups follow the route. Off-route skills stay available when named, never unlock a stage, and never look required." },
        id: { title: "Skill di bundle ini", intro: "Skill di route dimuat otomatis bersama stage-nya. Skill Extra tetap tersedia saat disebut; skill tersebut tidak membuka stage.", collapseAll: "Ciutkan semua", expandAll: "Luaskan semua", extra: "Extra", route: "Route", offRoute: "DI LUAR ROUTE", availableWhenNamed: "Tersedia saat disebut", example: "Contoh:", noLibrary: "Library skill tidak tersedia untuk bundle ini.", footer: "Grup mengikuti route. Skill di luar route tetap tersedia saat disebut, tidak membuka stage, dan tidak dianggap wajib." },
        jp: { title: "この bundle の skill", intro: "Route 上の skill は各 stage と一緒に自動で読み込まれます。Extra skill は名前を挙げると利用でき、stage を解除しません。", collapseAll: "すべて折りたたむ", expandAll: "すべて展開", extra: "Extra", route: "Route", offRoute: "ROUTE 外", availableWhenNamed: "名前を指定すると利用可能", example: "例:", noLibrary: "この bundle に利用できる skill library はありません。", footer: "グループは route に沿います。route 外の skill は名前を挙げると利用できますが、stage を解除せず、必須として表示されません。" },
        kr: { title: "이 bundle의 skill", intro: "Route의 skill은 해당 stage와 함께 자동으로 로드됩니다. Extra skill은 이름을 지정하면 사용할 수 있으며 stage를 해제하지 않습니다.", collapseAll: "모두 접기", expandAll: "모두 펼치기", extra: "Extra", route: "Route", offRoute: "ROUTE 외부", availableWhenNamed: "이름을 지정하면 사용 가능", example: "예시:", noLibrary: "이 bundle에는 사용할 수 있는 skill library가 없습니다.", footer: "그룹은 route를 따릅니다. Route 외부의 skill은 이름을 지정하면 사용할 수 있지만 stage를 해제하지 않고 필수 항목처럼 보이지 않습니다." },
        cn: { title: "此 bundle 中的 skill", intro: "Route 中的 skill 会随对应 stage 自动加载。Extra skill 在被点名时仍可使用，也不会解锁 stage。", collapseAll: "全部折叠", expandAll: "全部展开", extra: "Extra", route: "Route", offRoute: "ROUTE 之外", availableWhenNamed: "点名后可用", example: "示例:", noLibrary: "此 bundle 没有可用的 skill library。", footer: "分组遵循 route。Route 之外的 skill 可在点名后使用，不会解锁 stage，也不会显示为必需项。" },
        ru: { title: "Навыки в этом bundle", intro: "Skills из route загружаются автоматически вместе со своим stage. Extra skills доступны по названию и не открывают следующий stage.", collapseAll: "Свернуть все", expandAll: "Развернуть все", extra: "Extra", route: "Route", offRoute: "ВНЕ ROUTE", availableWhenNamed: "Доступно по названию", example: "Пример:", noLibrary: "Для этого bundle нет доступной библиотеки skills.", footer: "Группы следуют route. Skills вне route доступны по названию, не открывают stage и не отмечаются как обязательные." },
        es: { title: "Skills de este bundle", intro: "Los skills de la route se cargan automáticamente con su stage. Los skills Extra siguen disponibles cuando los nombras; nunca desbloquean un stage.", collapseAll: "Contraer todo", expandAll: "Expandir todo", extra: "Extra", route: "Route", offRoute: "FUERA DE ROUTE", availableWhenNamed: "Disponible al nombrarlo", example: "Ejemplo:", noLibrary: "No hay una biblioteca de skills disponible para este bundle.", footer: "Los grupos siguen la route. Los skills fuera de la route siguen disponibles cuando los nombras, nunca desbloquean un stage y nunca parecen obligatorios." },
        fr: { title: "Skills de ce bundle", intro: "Les skills de la route se chargent automatiquement avec leur stage. Les skills Extra restent disponibles quand vous les nommez et ne débloquent jamais un stage.", collapseAll: "Tout réduire", expandAll: "Tout développer", extra: "Extra", route: "Route", offRoute: "HORS ROUTE", availableWhenNamed: "Disponible sur demande", example: "Exemple :", noLibrary: "Aucune bibliothèque de skills n’est disponible pour ce bundle.", footer: "Les groupes suivent la route. Les skills hors route restent disponibles sur demande, ne débloquent jamais de stage et ne sont jamais présentés comme obligatoires." }
      };

      function codec(typeSymbol, parse) {
        return { mode: "strict", typeSymbol, create: () => ({ parse }), decode: parse };
      }
      function parameter(name, typeSymbol, parse) {
        return { name, wire: name, source: "json", codec: codec(typeSymbol, parse) };
      }
      function directMethods(service) {
        return function method(methodName, result, parameters = []) {
          return {
            id: `${REMOTE_PACKAGE}#${service}/${methodName}`,
            service,
            namespace: service,
            method: methodName,
            invocation: { kind: "direct" },
            parameters,
            result,
            input() {
              return {
                create: () => ({
                  parse(value) {
                    if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("the method input must be an object");
                    const parsed = {};
                    for (const item of parameters) parsed[item.wire] = item.codec.create().parse(value[item.wire]);
                    return parsed;
                  }
                })
              };
            },
            invoke(remote, input) {
              const namespace = Reflect.get(remote, service);
              return namespace[methodName](...parameters.map((item) => input[item.wire]));
            }
          };
        };
      }
      function remoteInfo(descriptors) {
        return {
          package: REMOTE_PACKAGE,
          descriptors,
          methods: Object.fromEntries(descriptors.map((descriptor) => [`${descriptor.namespace}/${descriptor.method}`, descriptor]))
        };
      }
      function parseSessionId(value) {
        if (typeof value !== "string" || value.trim() === "") throw new TypeError("sessionId must be a non-empty string");
        return value;
      }
      function parseCreators(value) {
        if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) throw new TypeError("creators must be an array of creator ids");
        const seen = new Set();
        for (const item of value) {
          if (!CREATOR_BY_ID.has(item)) throw new TypeError(`unknown creator: ${item}`);
          if (seen.has(item)) throw new TypeError(`duplicate creator: ${item}`);
          seen.add(item);
        }
        if (seen.size > 1) throw new TypeError("Pathway follows one bundle at a time; select a single creator.");
        return CREATOR_IDS.filter((id) => seen.has(id));
      }
      function parseSnapshot(value) {
        if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("pathway result must be an object");
        if (typeof value.sessionId !== "string" || !Array.isArray(value.selected) || !Array.isArray(value.creators)) throw new TypeError("pathway result is missing sessionId, selected, or creators");
        if (value.route !== null && (typeof value.route !== "object" || !Array.isArray(value.route.stages))) throw new TypeError("pathway result route must be null or an object with stages");
        return value;
      }
      function parseStageDecision(value) {
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("decision must be an object");
        return value;
      }
      function parseLanguagePreferences(value) {
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("language preferences must be an object");
        for (const key of ["systemLanguage", "deckLanguage"]) {
          if (!LANGUAGE_CHOICES.has(value[key])) throw new TypeError(`unsupported ${key}: ${String(value[key])}`);
        }
        return { systemLanguage: value.systemLanguage, deckLanguage: value.deckLanguage };
      }
      function parseLanguageState(value) {
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("language state must be an object");
        const preferences = parseLanguagePreferences(value.preferences);
        for (const key of ["systemLanguage", "deckLanguage"]) {
          if (value[key] !== "auto" && !LANGUAGE_IDS.has(value[key])) throw new TypeError(`unsupported resolved ${key}: ${String(value[key])}`);
        }
        return { preferences, systemLanguage: value.systemLanguage, deckLanguage: value.deckLanguage };
      }
      function parseLocale(value) {
        if (typeof value !== "string" || value.trim() === "") throw new TypeError("locale must be a non-empty string");
        return value;
      }
      function resolveUiLanguage(preference, locale) {
        if (preference !== undefined && preference !== "auto") return LANGUAGE_IDS.has(preference) ? preference : "en";
        const primary = typeof locale === "string" ? locale.trim().toLowerCase().split(/[-_]/, 1)[0] : "";
        const resolved = { ja: "jp", ko: "kr", zh: "cn" }[primary] ?? primary;
        return LANGUAGE_IDS.has(resolved) ? resolved : "en";
      }
      const method = directMethods(PATHWAY_SERVICE);
      const pathwayClientRemote = remoteInfo([
        method("status", codec("PathwaySnapshot", parseSnapshot), [parameter("sessionId", "PathwaySessionId", parseSessionId)]),
        method("select", codec("PathwaySnapshot", parseSnapshot), [
          parameter("sessionId", "PathwaySessionId", parseSessionId),
          parameter("creators", "PathwayCreators", parseCreators)
        ]),
        method("stageAction", codec("PathwaySnapshot", parseSnapshot), [
          parameter("sessionId", "PathwaySessionId", parseSessionId),
          parameter("decision", "PathwayStageDecision", parseStageDecision)
        ]),
        method("getLanguageState", codec("PathwayLanguageState", parseLanguageState)),
        method("setLanguagePreferences", codec("PathwayLanguageState", parseLanguageState), [parameter("preferences", "PathwayLanguagePreferences", parseLanguagePreferences)]),
        method("syncDshLocale", codec("PathwayLanguageState", parseLanguageState), [parameter("locale", "PathwayLocale", parseLocale)])
      ]);

      const pad = (number) => String(number).padStart(2, "0");
      const errorText = (error) => (error && typeof error.message === "string" ? error.message : String(error));
      function formatClock(value) {
        if (typeof value !== "string" || value === "") return "";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }
      function formatDay(value) {
        const date = new Date(value);
        const today = new Date();
        if (date.toDateString() === today.toDateString()) return "Today";
        return date.toLocaleDateString([], { day: "numeric", month: "short" });
      }
      function stageTitle(bundleId, key) {
        if (typeof key !== "string" || key === "") return "";
        const creator = CREATOR_BY_ID.get(bundleId);
        const stageId = key.includes(":") ? key.split(":")[1] : key;
        return creator?.stages.find((stage) => stage.id === stageId)?.title ?? (key === "pstack:prove" ? "Prove it works" : key);
      }
      function classNames(...names) {
        return names.filter(Boolean).join(" ");
      }

      function useSnapshot(sessionId, readPathway) {
        const [snapshot, setSnapshot] = useState(null);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState(null);
        const alive = useRef(true);
        const requests = useRef(0);
        const readRef = useRef(readPathway);
        readRef.current = readPathway;
        const fetchSnapshot = useCallback(async ({ silent = false } = {}) => {
          const ticket = ++requests.current;
          if (!silent) setLoading(true);
          try {
            const next = await readRef.current();
            if (!alive.current || ticket !== requests.current) return;
            setSnapshot(next);
            setError(null);
          } catch (cause) {
            if (!alive.current || ticket !== requests.current) return;
            setError(errorText(cause));
          } finally {
            if (alive.current && ticket === requests.current && !silent) setLoading(false);
          }
        }, []);
        useEffect(() => {
          alive.current = true;
          fetchSnapshot();
          const tick = () => {
            if (document.visibilityState === "visible") fetchSnapshot({ silent: true });
          };
          const timer = setInterval(tick, 2000);
          window.addEventListener("focus", tick);
          window.addEventListener("pathway-change", tick);
          return () => {
            alive.current = false;
            clearInterval(timer);
            window.removeEventListener("focus", tick);
            window.removeEventListener("pathway-change", tick);
          };
        }, [fetchSnapshot, sessionId]);
        const acceptSnapshot = (next) => {
          requests.current++;
          setSnapshot(next);
          setError(null);
          setLoading(false);
        };
        const sessionChanged = snapshot !== null && snapshot.sessionId !== sessionId;
        return { snapshot: sessionChanged ? null : snapshot, setSnapshot: acceptSnapshot, loading: loading || sessionChanged, error, refresh: fetchSnapshot };
      }

      function BrandMark() {
        return h("span", { className: "pw-brand-mark", "aria-hidden": true }, "\u2733\uFE0E");
      }

      const FRAME_META = {
        addy: {
          kicker: "Engineering · Release pipeline",
          tagline: "Spec first, build in thin slices, verify in a real browser, then ship.",
          flow: ["Define", "Spec", "Build", "Verify", "Review", "Ship"],
          lens: "Signals",
          footSkills: { build: ["addy-incremental-implementation", "addy-test-driven-development", "addy-code-simplification"] }
        },
        superpowers: {
          kicker: "Superpowers · Disciplined delivery",
          tagline: "Brainstorm, plan, isolate, test-drive, review, finish.",
          flow: ["Brainstorm", "Plan", "Isolate", "Execute", "Verify", "Review", "Finish"],
          lens: "Guide",
          footSkills: { execute: ["superpowers-test-driven-development", "superpowers-dispatching-parallel-agents"] }
        },
        matt: {
          kicker: "Matt Pocock · Skill chain",
          tagline: "Small, composable commands. Each output feeds the next.",
          flow: ["Grill", "Spec", "Tickets", "Implement", "Review", "Retro"],
          lens: "Field guide",
          footSkills: { implement: ["matt-implement", "matt-tdd"] }
        },
        pstack: {
          kicker: "pstack · Rigor and design",
          tagline: "Figure it out, model the domain, build the lever, prove it works.",
          flow: ["Figure", "Design", "Plan", "Build", "Prove", "Review", "Ship"],
          lens: "Evidence",
          footSkills: { prove: ["pstack-principle-prove-it-works", "pstack-benchmark-checklist"] }
        },
        emil: {
          kicker: "Emil Kowalski · Design engineering",
          tagline: "Taste, interface craft, and motion that earns its place.",
          flow: ["Research", "Direction", "Build", "Motion", "Stress", "Polish"],
          lens: "Guide",
          footSkills: { motion: ["emil-animate", "emil-choreograph", "emil-interrupt-ui"] }
        }
      };

      const FLOW_TAB_LABEL = { addy: "Flow", superpowers: "Route", matt: "Main flow", pstack: "Runbook", emil: "Route" };
      const EVENT_FILTERS = [["switch", "Switch"], ["start", "Start"], ["done", "Done"], ["skip", "Skip"], ["blocked", "Blocked"], ["approval", "Approval"], ["evidence", "Evidence"]];
      const BLOCKED_WHY = {
        "addy:verify": "needs a browser",
        "superpowers:isolate": "needs isolated execution",
        "matt:implement": "needs failing-check evidence",
        "pstack:prove": "no proof attached",
        "emil:stress": "needs worst-case evidence"
      };
      const EVENT_LABELS = Object.fromEntries(EVENT_FILTERS);
      const COPY = DATA.stageCopy ?? {};

      function stageShortId(stageOrKey) {
        const raw = typeof stageOrKey === "string" ? stageOrKey : (stageOrKey.id ?? stageOrKey.key ?? "");
        return String(raw).split(":").pop();
      }
      function phaseLabel(stage) {
        return stage.phaseLabel ?? (DATA.phases.find((phase) => phase.id === stage.phase)?.label ?? stage.phase);
      }
      function shortStageTitle(bundleId, stageOrKey) {
        const key = typeof stageOrKey === "string" ? stageOrKey : (stageOrKey.key ?? `${bundleId}:${stageOrKey.id}`);
        const creator = CREATOR_BY_ID.get(bundleId);
        const id = String(key).split(":").pop();
        const index = creator?.stages.findIndex((stage) => stage.id === id) ?? -1;
        return FRAME_META[bundleId]?.flow[index] ?? creator?.stages[index]?.title ?? stageTitle(bundleId, key);
      }
      function stageCopyOf(stage) {
        return COPY[stage.key] ?? { brief: stage.directive ?? "", criteria: [], blocked: undefined };
      }
      function relativeTime(value) {
        if (typeof value !== "string" || value === "") return "";
        const ms = Date.now() - new Date(value).getTime();
        if (!Number.isFinite(ms)) return "";
        if (ms < 60000) return "JUST NOW";
        const minutes = Math.floor(ms / 60000);
        if (minutes < 60) return `${minutes} MIN AGO`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours} H AGO`;
        return formatDay(value).toUpperCase();
      }
      function Avatar({ creatorId, initials, size = 24 }) {
        const accent = ACCENTS[creatorId] ?? "#8B96A5";
        return h("span", { className: "pw-ava", style: { "--a": accent, width: size, height: size, fontSize: size <= 24 ? 9 : 10 } }, initials);
      }

      function PickerRow({ creator, active, busy, onPick, uiCopy }) {
        const meta = FRAME_META[creator.id];
        const lib = DATA.skillLibrary?.[creator.id];
        const accent = ACCENTS[creator.id] ?? "#8B96A5";
        return h("button", {
          type: "button",
          className: classNames("pw-opt", active && "is-on"),
          role: "option",
          "aria-selected": active,
          "data-accent": creator.id,
          style: { "--a": accent },
          disabled: busy,
          onClick: () => onPick(creator.id)
        },
          h("span", { className: "pw-opt-top" },
            h(Avatar, { creatorId: creator.id, initials: creator.initials, size: 24 }),
            h("span", { className: "pw-opt-name" }, creator.name),
            h("span", { className: "pw-opt-kind" }, creator.kind),
            h("span", { className: "pw-opt-check", "aria-hidden": true }, active ? "✓" : "")
          ),
          h("span", { className: "pw-opt-desc" }, meta.tagline),
          h("span", { className: "pw-opt-flow", "aria-hidden": true },
            creator.stages.map((stage, index) => h(React.Fragment, { key: stage.id },
              index > 0 ? h("span", { className: "pw-opt-link" }) : null,
              h("span", { className: "pw-opt-node", style: { "--c": PHASE_COLOR[stage.phase] ?? "#8B96A5" } },
                h("i", null), meta.flow[index]
              )
            ))
          ),
          h("span", { className: "pw-opt-stats" },
            h("span", { className: "pw-opt-stat" }, h("b", null, creator.stages.length), ` ${uiCopy.stageCount}`),
            h("span", { className: "pw-opt-stat" }, h("b", null, lib?.routeCount ?? 0), ` ${uiCopy.skillCount}`),
            h("span", { className: "pw-opt-stat" }, h("b", null, "1"), ` ${uiCopy.gateCount}`)
          )
        );
      }

      function PathwayPickerButton({ sessionId, readPathway, selectPathway, locale }) {
        const { snapshot, refresh } = useSnapshot(sessionId, readPathway);
        const subscribeLocale = useCallback((listener) => locale?.subscribe?.(listener) ?? (() => {}), [locale]);
        const readLocale = useCallback(() => locale?.getLocale?.()?.active ?? null, [locale]);
        const localeId = useSyncExternalStore(subscribeLocale, readLocale, readLocale);
        const uiLanguage = resolveUiLanguage(snapshot?.language?.systemLanguage ?? "auto", localeId);
        const uiCopy = { ...LANGUAGE_COPY.en.ui, ...(LANGUAGE_COPY[uiLanguage]?.ui ?? {}) };
        const [open, setOpen] = useState(false);
        const [busy, setBusy] = useState("");
        const [actionError, setActionError] = useState(null);
        const [position, setPosition] = useState(null);
        const triggerRef = useRef(null);
        const popRef = useRef(null);
        const activeId = snapshot?.route?.id ?? null;
        const activeCreator = activeId ? CREATOR_BY_ID.get(activeId) : null;

        const place = useCallback(() => {
          const trigger = triggerRef.current;
          if (!trigger) return;
          const rect = trigger.getBoundingClientRect();
          const width = Math.min(544, Math.max(280, window.innerWidth - 16));
          const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8));
          if (rect.top > Math.min(560, window.innerHeight - 80)) setPosition({ left, width, bottom: Math.max(8, window.innerHeight - rect.top + 8) });
          else setPosition({ left, width, top: rect.bottom + 8 });
        }, []);

        useEffect(() => {
          if (!open) return undefined;
          place();
          const onDown = (event) => {
            if (triggerRef.current?.contains(event.target) || popRef.current?.contains(event.target)) return;
            setOpen(false);
          };
          const onKey = (event) => {
            if (event.key === "Escape") {
              setOpen(false);
              triggerRef.current?.focus();
            }
          };
          document.addEventListener("mousedown", onDown, true);
          document.addEventListener("keydown", onKey);
          window.addEventListener("resize", place);
          window.addEventListener("scroll", place, true);
          return () => {
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
          };
        }, [open, place]);

        const toggle = () => {
          if (!open) {
            setActionError(null);
            refresh({ silent: true });
          }
          setOpen((value) => !value);
        };
        const choose = async (id) => {
          if (id === activeId) {
            setOpen(false);
            return;
          }
          setBusy(id);
          setActionError(null);
          try {
            await selectPathway([id]);
            window.dispatchEvent(new Event("pathway-change"));
            setOpen(false);
          } catch (cause) {
            setActionError(errorText(cause));
          } finally {
            setBusy("");
          }
        };
        const remove = async () => {
          if (activeId === null) {
            setOpen(false);
            return;
          }
          setBusy("remove");
          setActionError(null);
          try {
            await selectPathway([]);
            window.dispatchEvent(new Event("pathway-change"));
            setOpen(false);
          } catch (cause) {
            setActionError(errorText(cause));
          } finally {
            setBusy("");
          }
        };

        const popover = open && position ? createPortal(
          h("div", {
            className: "pw-pop",
            ref: popRef,
            role: "dialog",
            "aria-label": uiCopy.chooseWorkflow,
            style: { left: position.left, width: position.width, top: position.top, bottom: position.bottom }
          },
            h("div", { className: "pw-pop-h" },
              h("b", null, uiCopy.chooseWorkflow),
              h("span", null, uiCopy.oneBundlePerSession)
            ),
            h("div", { className: "pw-pop-list", role: "listbox", "aria-label": uiCopy.bundles },
              CREATORS.map((creator) => h(PickerRow, {
                key: creator.id,
                creator,
                active: creator.id === activeId,
                busy: busy !== "",
                uiCopy,
                onPick: choose
              }))
            ),
            actionError ? h("div", { className: "pw-pop-error", role: "alert" }, actionError) : null,
            h("div", { className: "pw-pop-f" },
              h("button", { type: "button", className: "pw-ghost", disabled: busy !== "" || activeId === null, onClick: remove }, uiCopy.removeFromSession),
              h("span", { className: "pw-pop-hint" }, uiCopy.switchHint)
            )
          ),
          document.body
        ) : null;

        return h("span", { className: "pw-picker-root" },
          h("button", {
            type: "button",
            className: "pw-trigger",
            ref: triggerRef,
            "aria-label": uiCopy.chooseWorkflow,
            "aria-haspopup": "listbox",
            "aria-expanded": open,
            onClick: toggle
          },
            h(BrandMark),
            h("span", { className: "pw-trigger-label" }, "Pathway"),
            activeCreator ? h(React.Fragment, null,
              h("span", { className: "pw-trigger-dot" }, "·"),
              h("span", { className: "pw-trigger-bundle", style: { "--a": ACCENTS[activeCreator.id] } }, activeCreator.shortName)
            ) : null
          ),
          popover
        );
      }

      function stageTone(stage, current, pending, status, uiCopy) {
        if (pending && pending.stage === stage.key) return { label: uiCopy.approvalNeeded, tone: "approval", card: "approval" };
        if (stage.state === "done" && stage.stale) return { label: uiCopy.needsRecheck, tone: "stale", card: "warn" };
        if (stage.state === "skipped") return { label: uiCopy.skippedApproved, tone: "skip", card: "skip" };
        if (stage.state === "done") return { label: uiCopy.done, tone: "ok", card: "done" };
        if (stage.state === "blocked") return { label: uiCopy.blocked, tone: "blocked", card: "neg" };
        if (stage.state === "running") return { label: uiCopy.inProgress, tone: "live", card: "active" };
        if (current && current.key === stage.key) return { label: uiCopy.ready, tone: "live", card: "active" };
        if (pending || status === "blocked" || status === "stale") return { label: uiCopy.locked, tone: "locked", card: "up" };
        if (current && stage.number === current.number + 1) return { label: uiCopy.upNext, tone: "locked", card: "up" };
        return { label: uiCopy.pending, tone: "locked", card: "up" };
      }

      const emptyInteraction = () => null;
      const subscribeToNothing = () => () => {};

      function matchingApproval(store, sessionId, pending) {
        if (!pending?.callId) return null;
        const request = store?.getSnapshot().get(sessionId);
        return request?.kind === "approval" && request.toolName === "pathway" && request.callId === pending.callId && request.answerable ? request : null;
      }

      function SkipActions({ sessionId, pending, interactions, refresh, uiCopy }) {
        const subscribe = interactions?.subscribe ?? subscribeToNothing;
        const getSnapshot = () => matchingApproval(interactions, sessionId, pending);
        const approval = useSyncExternalStore(subscribe, getSnapshot, emptyInteraction);
        const [answering, setAnswering] = useState(false);
        const [feedback, setFeedback] = useState(null);
        const answer = async (decision) => {
          setAnswering(true);
          setFeedback(null);
          try {
            const request = getSnapshot();
            if (!request || request.key !== approval?.key) throw new Error("This approval changed. Review the latest request before deciding.");
            await request.answer(decision);
            setFeedback({ text: "Decision sent. Waiting for Pathway to update." });
            await refresh({ silent: true });
          } catch (error) {
            setFeedback({ text: errorText(error), error: true });
          } finally {
            setAnswering(false);
          }
        };
        return h(React.Fragment, null,
          approval ? h("div", { className: "pw-actions" },
            h("button", { type: "button", className: "pw-toolbtn", disabled: answering, onClick: () => answer("rejected") }, uiCopy.keepStageRequired),
            h("button", { type: "button", className: "pw-toolbtn pw-pri", disabled: answering, onClick: () => answer("allowed-once") }, uiCopy.approveSkip)
          ) : !feedback ? h("div", { className: "pw-attn-muted" }, uiCopy.approvalPrompt) : null,
          feedback ? h("div", { className: "pw-attn-muted", role: feedback.error ? "alert" : "status" }, feedback.text) : null
        );
      }

      function StageActions({ creatorId, stage, revision, awaitingApproval, act, appendDraft, uiCopy }) {
        const [editor, setEditor] = useState(null);
        const [busy, setBusy] = useState(false);
        const [error, setError] = useState("");
        const [handoff, setHandoff] = useState(null);
        const noteInput = useRef(null);
        const editing = editor !== null && !awaitingApproval;
        useEffect(() => { if (editing) noteInput.current?.focus(); }, [editing]);
        const running = stage.state === "running";
        const submit = async (action) => {
          setBusy(true);
          setError("");
          try {
            await act({ stage: stage.key, revision: editor ? editor.revision : revision, action, note: editor?.note.trim() });
            setEditor(null);
          } catch (cause) {
            setError(errorText(cause));
          } finally {
            setBusy(false);
          }
        };
        const askAgent = () => {
          const message = [
            `Work on ${stage.title} (${stage.key}) in the ${CREATOR_BY_ID.get(creatorId).name} workflow.`,
            stage.state === "blocked" && stage.note ? `Blocker: ${stage.note}` : "",
            stage.stale ? "Recheck the evidence before advancing." : "",
            `Done when: ${stage.doneWhen}`,
            stage.evidence ? `Evidence on record: ${stage.evidence}` : "",
            "Record the result in Pathway. If you need a decision, ask a specific question with the available options."
          ].filter(Boolean).join("\n\n");
          setHandoff({ message, outcome: appendDraft(message) });
        };
        const changed = editor !== null && editor.revision !== revision;
        const missingNote = !editor?.note.trim();
        if (awaitingApproval) return null;
        return h("div", { className: "pw-stage-actions" },
          editor ? h("form", { className: "pw-box pw-action-form", onSubmit: (event) => { event.preventDefault(); if (!busy && !changed && !missingNote) submit("save-evidence"); } },
            h("label", { className: "pw-handoff" }, uiCopy.evidenceNote,
              h("textarea", { ref: noteInput, rows: 3, required: true, maxLength: 400, value: editor.note, disabled: busy, onChange: (event) => setEditor({ ...editor, note: event.target.value }) })
            ),
            h("label", { className: "pw-confirm" },
              h("input", { type: "checkbox", checked: editor.confirmed, disabled: busy || changed, onChange: (event) => setEditor({ ...editor, confirmed: event.target.checked }) }),
              uiCopy.meetsDoneCriteria
            ),
            changed ? h("div", { className: "pw-body2", role: "status" }, uiCopy.stageChanged) : null,
            h("div", { className: "pw-actions" },
              h("button", { type: "button", className: "pw-toolbtn", disabled: busy, onClick: () => { setEditor(null); setError(""); } }, uiCopy.cancel),
              changed ? h("button", { type: "button", className: "pw-toolbtn", disabled: busy, onClick: () => setEditor({ ...editor, revision, confirmed: false }) }, uiCopy.reviewLatestState) : null,
              h("button", { type: "submit", className: "pw-toolbtn", disabled: busy || changed || missingNote }, uiCopy.saveEvidence),
              h("button", { type: "button", className: "pw-toolbtn pw-pri", disabled: busy || changed || missingNote || !editor.confirmed, onClick: () => submit("confirm-complete") }, uiCopy.confirmComplete)
            )
          ) : h("div", { className: "pw-actions" },
            h("button", { type: "button", className: "pw-toolbtn pw-pri", disabled: busy, onClick: running
              ? () => { setError(""); setEditor({ note: stage.evidence || "", confirmed: false, revision }); }
              : () => submit("start")
            }, running ? uiCopy.reviewEvidence : stage.stale ? uiCopy.reopenForRecheck : stage.state === "blocked" ? uiCopy.resumeStage : uiCopy.startStage),
            h("button", { type: "button", className: "pw-toolbtn", disabled: busy, onClick: askAgent }, uiCopy.askAgent)
          ),
          error ? h("div", { className: "pw-body2 pw-action-error", role: "alert" }, error) : null,
          handoff?.outcome === "drafted" ? h("div", { className: "pw-body2", role: "status" }, "Draft added to chat. Review it and send when ready.") : null,
          handoff?.outcome === "unavailable" ? h("label", { className: "pw-body2 pw-handoff" }, "Chat draft unavailable. Copy this message into chat.",
            h("textarea", { readOnly: true, rows: 4, value: handoff.message })
          ) : null
        );
      }

      function FlowView({ creatorId, derived, pending, stageActions, skipActions, uiCopy }) {
        const current = derived.currentStage;
        const status = derived.status;
        return h(React.Fragment, null,
          h("div", { className: "pw-flow" },
            derived.stages.map((stage) => {
              const display = stageTone(stage, current, pending, status, uiCopy);
              const activeCard = current?.key === stage.key;
              const copy = stageCopyOf(stage);
              const nextStage = derived.stages[stage.number] ?? null;
              const blocked = stage.state === "blocked";
              const approved = pending && pending.stage === stage.key;
              const skipped = stage.state === "skipped";
              const stale = stage.state === "done" && stage.stale;
              const done = stage.state === "done";
              const phase = PHASE_COLOR[stage.phase] ?? "#8B96A5";
              const cls = classNames("pw-card", `pw-card-${display.card}`, activeCard && "is-active", activeCard && "is-open");
              const criteria = copy.criteria ?? [];
              const stillRequired = copy.blocked ?? criteria.slice(-2);
              const reason = skipped ? (stage.note || "").replace(/^Skipped with approval\.\s*/i, "").replace(/^Reason:\s*/i, "") : "";
              const body = [];
              if (activeCard && stale) body.push(h("div", { key: "stale", className: "pw-stale" },
                h("div", { className: "pw-stale-line" }, h("b", null, uiCopy.evidenceStale), ` ${uiCopy.earlierStageChanged}`),
                h("div", { className: "pw-box pw-stale-box" }, `${uiCopy.rerunChecks} ${nextStage ? shortStageTitle(creatorId, nextStage) : "handoff"}.`)
              ));
              if (activeCard) {
                const briefing = copy.brief || stage.directive || "";
                if (briefing) body.push(h("div", { key: "brief", className: "pw-d" }, briefing));
                if (approved) body.push(h("div", { key: "ask", className: "pw-attn pw-attn-amber" },
                  h("div", { className: "pw-attn-k" }, uiCopy.agentAskedSkip),
                  h("div", { className: "pw-attn-d" }, `“${pending.reason || uiCopy.noReason}”`),
                  h("div", { className: "pw-attn-muted" }, `${uiCopy.approvingSkips}${nextStage ? ` ${uiCopy.andUnlocks} ${shortStageTitle(creatorId, nextStage)}` : ""}.`),
                  skipActions
                ));
                else if (blocked) {
                  const reason = stage.note || uiCopy.blockedEvidence;
                  body.push(h("div", { key: "blocked", className: "pw-attn pw-attn-red" },
                    h("div", { className: "pw-attn-k" }, `${uiCopy.blocked}${stage.blocked?.tool ? ` · ${stage.blocked.tool}` : ""}`),
                    h("div", { className: "pw-attn-d" }, reason)
                  ));
                  body.push(h("div", { key: "lbl", className: "pw-lbl" }, uiCopy.stillRequired));
                  body.push(h("div", { key: "req", className: "pw-box pw-checks" },
                    stillRequired.map((item, index) => h("div", { key: index, className: "pw-chk" }, h("i", null, "✓"), h("span", null, item)))
                  ));
                } else {
                  body.push(h("div", { key: "dw", className: "pw-lbl" }, uiCopy.doneWhen));
                  body.push(h("div", { key: "checks", className: "pw-box pw-checks" },
                    criteria.map((item, index) => h("div", { key: index, className: "pw-chk" }, h("i", null, "✓"), h("span", null, item)))
                  ));
                  body.push(h("div", { key: "el", className: "pw-lbl" }, uiCopy.evidenceSoFar));
                  body.push(h("div", { key: "ev", className: "pw-box" },
                    h("span", { className: classNames("pw-ev", !stage.evidence && "is-empty") }, stage.evidence || uiCopy.noEvidence)
                  ));
                  if (nextStage) body.push(h("div", { key: "next", className: "pw-nextline" },
                    h("span", null, h("b", null, uiCopy.next), ` · ${shortStageTitle(creatorId, nextStage)}`),
                    h("span", null, nextStage.title)
                  ));
                }
                if (stageActions) body.push(stageActions);
              } else if (done) {
                body.push(h("div", { key: "proof", className: "pw-proof" }, h("b", null, uiCopy.evidenceLabel), " · ", stage.note || uiCopy.done));
                if (stale) body.push(h("div", { key: "stale", className: "pw-body2" },
                  h("div", { className: "pw-stale-line" }, h("b", null, uiCopy.evidenceStale), ` ${uiCopy.earlierStageChanged}`),
                  h("div", { className: "pw-box pw-stale-box" }, `${uiCopy.rerunChecks} ${nextStage ? shortStageTitle(creatorId, nextStage) : "handoff"}.`)
                ));
              } else if (skipped) {
                body.push(h("div", { key: "skip", className: "pw-body2" },
                  h("div", { className: "pw-skipnote" },
                    h("b", null, `${uiCopy.youApprovedAt} ${formatClock(stage.updatedAt)}.`),
                    ` ${uiCopy.reasonLabel}: “${reason || uiCopy.noReasonRecorded}” ${uiCopy.skippedResolved}`
                  )
                ));
              }
              if (activeCard && skipped) body.push(h("div", { key: "skipact", className: "pw-body2" },
                h("div", { className: "pw-skipnote" }, `${uiCopy.youApprovedAt} ${formatClock(stage.updatedAt)}. ${uiCopy.reasonLabel}: “${reason || uiCopy.noReasonRecorded}” ${uiCopy.skippedResolved}`)
              ));
              return h("article", {
                key: stage.key,
                className: cls,
                "data-state": stage.state,
                "data-tone": display.tone,
                "data-stage": stage.key,
                style: { "--pc": phase }
              },
                h("div", { className: "pw-card-top" },
                  h("span", { className: "pw-mk" }, done || skipped ? "✓" : stale ? "!" : pad(stage.number)),
                  h("div", { className: "pw-card-h" },
                    h("div", { className: "pw-k2" }, `${pad(stage.number)} · ${stageShortId(stage).toUpperCase()} · ${phaseLabel(stage).toUpperCase()}`),
                    h("div", { className: "pw-t2" }, stage.title)
                  ),
                  h("span", { className: "pw-pill", "data-tone": display.tone }, display.label)
                ),
                body
              );
            })
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, (() => {
                if (status === "complete") return uiCopy.progressComplete;
                if (pending) return uiCopy.skipHistory;
                if (status === "blocked") return uiCopy.blockedHistory;
                if (!current) return uiCopy.progressGated;
                const list = FRAME_META[creatorId]?.footSkills[stageShortId(current)] ?? current.skills.slice(0, 3);
                return `${uiCopy.skillsForStage} ${list.join(" · ")}`;
            })())
          )
        );
      }

      function SignalsLens({ snapshot }) {
        const bundleId = snapshot.route?.id;
        const events = (snapshot.history ?? []).filter((event) => event.bundle === bundleId);
        const open = events.filter((event) => event.type === "blocked" || (event.type === "approval" && event.outcome === "requested")).slice(-8).reverse();
        const resolved = events.filter((event) => event.type === "approval" && (event.outcome === "approved" || event.outcome === "denied")).slice(-8).reverse();
        const signal = (event, index, isOpen) => {
          const kind = event.type === "blocked" ? "bug" : event.outcome === "requested" ? "q" : "ok";
          const name = event.type === "blocked" ? "Blocked" : event.outcome === "requested" ? "Approval" : event.outcome === "approved" ? "Approved" : "Declined";
          const title = event.type === "blocked"
            ? `Blocked attempt on ${stageTitle(bundleId, event.stage)}`
            : event.outcome === "requested"
              ? `Skip requested for “${stageTitle(bundleId, event.stage)}”`
              : `${event.outcome === "approved" ? "Skip approved" : "Skip declined"} for “${stageTitle(bundleId, event.stage)}”`;
          return h("div", { key: `${event.seq}-${index}`, className: `pw-sig pw-sig-${kind}` },
            h("div", { className: "pw-sig-k" }, `${name} · ${shortStageTitle(bundleId, event.stage).toUpperCase()} · ${relativeTime(event.at)}`),
            h("div", { className: "pw-sig-title" }, title),
            h("p", { className: "pw-sig-p" }, event.note || (event.type === "blocked" ? "The next stage stayed locked." : "No note was recorded.")),
            h("div", { className: "pw-sig-f" },
              h("span", null, "Linked to ", h("b", null, stageTitle(bundleId, event.stage))),
              h("span", { className: kind === "bug" ? "pw-red" : kind === "ok" ? "pw-grn" : "pw-blue" }, isOpen ? (kind === "bug" ? "Blocks stage" : "Open") : "Resolved")
            )
          );
        };
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "Open signals"), h("span", null, `${open.length} open · ${resolved.length} resolved`)),
              h("div", { className: "pw-sumd" }, "Facts raised by you or the agent during the run. A signal never changes the route by itself; it stays linked to the stage where it surfaced.")
            ),
            open.length === 0 && resolved.length === 0 ? h("div", { className: "pw-empty" }, "No signals yet. A blocked attempt or an approval request appears here as soon as it happens.") : null,
            open.map((event, index) => signal(event, index, true)),
            resolved.map((event, index) => signal(event, index, false))
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "Signals differ per bundle: Evidence for pstack, Field guide for Matt, Guide for Superpowers and Emil.")
          )
        );
      }

      function SuperpowersGuide({ creator, derived }) {
        const stages = derived?.stages ?? creator.stages;
        const lib = DATA.skillLibrary?.[creator.id];
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "How this route works"), h("span", null, `${stages.length} stages · ${lib?.routeCount ?? 0} skills`)),
              h("div", { className: "pw-sumd" }, "Each stage hands its output to the next. The stage skill does the work; the route only checks that the output and its evidence exist before moving on.")
            ),
            stages.map((stage, index) => h("div", { key: stage.id ?? stage.key, className: "pw-grow", style: { "--pc": PHASE_COLOR[stage.phase] ?? "#8B96A5" } },
              h("span", { className: "pw-gnum" }, pad(index + 1)),
              h("div", { className: "pw-gbody" },
                h("div", { className: "pw-gtitle" }, stage.title),
                h("div", { className: "pw-gdesc" }, stageCopyOf({ ...stage, key: stage.key ?? `${creator.id}:${stage.id}` }).brief || stage.directive || ""),
                h("span", { className: "pw-gskill" }, stage.skills[0] ?? "")
              )
            )),
            h("div", { className: "pw-note" }, h("b", null, "Off the route."), " The other bundled skills stay available as extra tools when you name them, but they never unlock a stage on their own.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "The Guide is a lens, not a second route. Stage state always lives in the Route tab.")
          )
        );
      }

      function MattFieldGuide({ creator, derived }) {
        const stages = derived?.stages ?? [];
        const byId = new Map(stages.map((stage) => [stage.id, stage]));
        const docs = [
          { id: "grill", path: "CONTEXT.md", title: "Shared vocabulary", meta: "Updated at Grill", foot: "Source of truth" },
          { id: "spec", path: "spec.md", title: "Scope and success", meta: "Approved at Spec", foot: "Linked to Spec" },
          { id: "tickets", path: "tickets.md", title: "Ticket set", meta: "Cut at Tickets", foot: "Read by Implement" },
          { id: "review", path: "review.md", title: "Review record", meta: "Reviewed at Review", foot: "Read by Ship" }
        ].map((doc) => ({ ...doc, stage: byId.get(doc.id) })).filter((doc) => doc.stage && doc.stage.state === "done");
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "Project field guide"), h("span", null, `${docs.length} document${docs.length === 1 ? "" : "s"}`)),
              h("div", { className: "pw-sumd" }, "Decisions stop being chat history here. Each document is created or updated by the stage that owns it, and every later stage reads it back.")
            ),
            docs.length === 0 ? h("div", { className: "pw-empty" }, "No documents recorded yet. Finish a stage with evidence and the document it owns appears here.") : null,
            docs.map((doc) => h("div", { key: doc.id, className: "pw-doc" },
              h("div", { className: "pw-doc-path" }, doc.path, h("span", null, doc.meta)),
              h("div", { className: "pw-doc-t" }, doc.title),
              h("div", { className: "pw-doc-b" }, doc.stage.note || "Recorded without extra notes."),
              h("div", { className: "pw-doc-f" },
                h("span", null, h("b", null, "Stage"), ` · ${phaseLabel(doc.stage)}`),
                h("span", { className: doc.stage.stale ? "pw-live pw-red" : "pw-live" }, doc.stage.stale ? "Needs recheck" : doc.foot)
              )
            )),
            h("div", { className: "pw-note" }, h("b", null, "Updated by changes."), " When CONTEXT.md changes, affected ticket evidence goes stale and the capsule shows Needs recheck.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "The field guide is read-only here. Editing a document happens through the stage that owns it.")
          )
        );
      }

      function EvidenceLens({ snapshot, creator, derived }) {
        const stages = derived?.stages ?? [];
        const entries = [];
        for (const stage of stages) {
          if (stage.state === "done") {
            entries.push({
              kind: stage.stale ? "miss" : "ok",
              meta: `${stageShortId(stage).toUpperCase()} · ${stage.stale ? "STALE" : "VERIFIED"}`,
              right: stage.updatedAt ? formatClock(stage.updatedAt) : "PROOF",
              title: stage.title,
              detail: stage.note || "Evidence attached.",
              note: stage.stale ? "Editing code or the model after a proof marks that entry stale." : null
            });
          }
        }
        const gapStage = stages.find((stage) => stage.state === "running" || stage.state === "blocked");
        if (gapStage) {
          entries.push({
            kind: "miss",
            meta: `${stageShortId(gapStage).toUpperCase()} · MISSING`,
            right: `STAGE ${pad(gapStage.number)}`,
            title: `${shortStageTitle(creator.id, gapStage)} is unproven`,
            detail: gapStage.note || "No evidence attached yet.",
            note: gapStage.state === "blocked" ? `${stageTitle(creator.id, gapStage)} is blocked. Attach the missing evidence to unlock the next stage.` : gapStage.directive || null
          });
        }
        const legacy = snapshot.pstack?.evidence ?? null;
        const findings = Array.isArray(legacy?.findings) ? legacy.findings : [];
        for (const finding of findings) {
          entries.push({
            kind: finding.verdict === "kept" ? "ok" : "miss",
            meta: `PLAYBOOK · ${String(finding.verdict || "recorded").toUpperCase()}`,
            right: finding.proof ? String(finding.proof).slice(0, 24) : "LEDGER",
            title: finding.title || "Proof ledger entry",
            detail: finding.detail || "No detail recorded.",
            note: null
          });
        }
        const gaps = entries.filter((entry) => entry.kind === "miss").length;
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "Proof ledger"), h("span", null, `${entries.length} entr${entries.length === 1 ? "y" : "ies"} · ${gaps} gap${gaps === 1 ? "" : "s"}`)),
              h("div", { className: "pw-sumd" }, "Every stage's proof, kept with the output that produced it. A gap here is what turns the capsule red or amber."),
              findings.length > 0 ? h("div", { className: "pw-ledger-meta" }, `${legacy.runId ? `Run ${legacy.runId} · ` : ""}${legacy.adversaries ?? 0} adversaries · ${legacy.reruns ?? 0} reruns`) : null
            ),
            entries.length === 0 ? h("div", { className: "pw-empty" }, "No proofs recorded yet. Start the runbook and the ledger fills as stages attach evidence.") : null,
            entries.map((entry, index) => h("div", { key: index, className: `pw-led pw-led-${entry.kind}` },
              h("div", { className: "pw-led-top" },
                h("span", { className: "pw-led-k" }, h("i", null), entry.meta),
                h("span", { className: "pw-led-right" }, entry.right)
              ),
              h("div", { className: "pw-led-t" }, entry.title),
              h("div", { className: "pw-lout" }, entry.detail),
              entry.note ? h("div", { className: "pw-lnote" }, entry.note) : null
            )),
            h("div", { className: "pw-note" }, h("b", null, "Staleness rule."), " Editing code or the model after a proof marks that entry stale. The stage turns Needs recheck and its proof stops counting.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "The ledger is read-only. New entries arrive only when a stage attaches evidence.")
          )
        );
      }

      const EMIL_RULES = [
        ["Hierarchy", "Direction · Build", "One primary action per view. If everything is emphasized, nothing is."],
        ["States", "Build", "Default, hover, active, focus, disabled, loading. Every interactive surface has all six, with a visible focus ring."],
        ["Motion", "Motion", "Animate only what clarifies hierarchy, state, or feedback. Interruptible, composite-only, reduced-motion respected."],
        ["Stress", "Stress", "Long names, zero items, huge counts, emoji, non-Latin text. The layout must not break or shift."],
        ["Restraint", "Polish", "Delete decoration that carries no meaning. A transition that exists only to impress is removed."],
        ["Accessibility", "Every stage", "Contrast, focus visible, target size, keyboard order. Never traded away for polish."]
      ];

      function EmilGuide({ creator }) {
        const lib = DATA.skillLibrary?.[creator.id];
        return h(React.Fragment, null,
          h("div", { className: "pw-lens" },
            h("div", { className: "pw-sumbox" },
              h("div", { className: "pw-sumtop" }, h("b", null, "How this route judges craft"), h("span", null, `${creator.stages.length} stages · ${lib?.routeCount ?? 21} skills`)),
              h("div", { className: "pw-sumd" }, "Design engineering as checks, not mood. Each stage applies these rules and attaches the result as evidence before the next stage opens.")
            ),
            EMIL_RULES.map(([title, scope, text], index) => h("div", { key: title, className: "pw-grow" },
              h("span", { className: "pw-gnum" }, pad(index + 1)),
              h("div", { className: "pw-gbody" },
                h("div", { className: "pw-ghead" }, h("div", { className: "pw-gtitle" }, title), h("span", { className: "pw-gscope" }, scope)),
                h("div", { className: "pw-gdesc" }, text)
              )
            )),
            h("div", { className: "pw-note" }, h("b", null, "Hard stops."), " No animation on keyboard actions for delight. No layout shift caused by an entrance. No motion that cannot be interrupted halfway.")
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, "Guide rules ship with the bundle; a project can add its own DESIGN.md rules on top.")
          )
        );
      }

      function SkillsTab({ creator, uiCopy }) {
        const lib = DATA.skillLibrary?.[creator.id];
        const [expanded, setExpanded] = useState(() => new Set());
        if (!lib) return h("div", { className: "pw-empty" }, uiCopy.noLibrary);
        const keys = [
          ...lib.groups.flatMap((group) => group.skills.map((skill) => `${group.stageId}:${skill.id}`)),
          ...lib.extras.map((skill) => `extra:${skill.id}`)
        ];
        const allOpen = keys.length > 0 && keys.every((key) => expanded.has(key));
        const renderSkill = (skill, key, extra = false) => {
          const open = expanded.has(key);
          const details = DATA.skillDetails?.[skill.id];
          return h("div", { key, className: classNames("pw-srow", extra && "pw-srow-extra", open && "is-open") },
            h("button", {
              type: "button", className: "pw-srow-toggle", "aria-expanded": open,
              onClick: () => setExpanded((previous) => {
                const next = new Set(previous);
                if (next.has(key)) next.delete(key); else next.add(key);
                return next;
              })
            },
              h("i", { className: "pw-srow-dot", "aria-hidden": true }),
              h("span", { className: "pw-sn" }, skill.id),
              h("span", { className: classNames("pw-tag", extra ? "pw-tag-extra" : "pw-tag-route") }, extra ? uiCopy.extra : uiCopy.route),
              h("span", { className: "pw-srow-chevron", "aria-hidden": true }, open ? "−" : "+")
            ),
            open && details ? h("div", { className: "pw-srow-detail" },
              h("div", { className: "pw-srow-line", title: details.description }, details.description),
              h("div", { className: "pw-srow-line", title: `${uiCopy.example} ${details.example}` }, h("b", null, uiCopy.example, " "), details.example)
            ) : null
          );
        };
        return h(React.Fragment, null,
          h("div", { className: "pw-skills" },
            h("div", { className: "pw-sumbox pw-skills-sum" },
              h("div", { className: "pw-sumrow" }, h("b", null, uiCopy.title), h("span", null, `${lib.total} total · ${lib.routeCount} ${uiCopy.route} · ${lib.extraCount} ${uiCopy.extra}`)),
              h("div", { className: "pw-sumd" }, uiCopy.intro),
              h("button", { type: "button", className: "pw-toolbtn pw-skills-all", onClick: () => setExpanded(allOpen ? new Set() : new Set(keys)) }, allOpen ? uiCopy.collapseAll : uiCopy.expandAll)
            ),
            lib.groups.map((group, index) => {
              const stage = creator.stages.find((item) => item.id === group.stageId) ?? { phase: group.phase, phaseLabel: "" };
              const color = PHASE_COLOR[group.phase] ?? "#8B96A5";
              return h("div", { key: group.stageId, className: "pw-grp", style: { "--pc": color } },
                h("div", { className: "pw-gh" },
                  h("i", null),
                  h("b", null, `${pad(index + 1)} · ${stageShortId(group.stageId).toUpperCase()} ${phaseLabel(stage)}`),
                  h("em", null, `${group.skills.length} ${uiCopy.skillCount}`)
                ),
                group.skills.map((skill) => renderSkill(skill, `${group.stageId}:${skill.id}`))
              );
            }),
            lib.extras.length > 0 ? h("div", { className: "pw-grp pw-grp-extra", style: { "--pc": "#8B96A5" } },
              h("div", { className: "pw-gh" },
                h("i", null),
                h("b", null, uiCopy.offRoute),
                h("span", null, uiCopy.availableWhenNamed),
                h("em", null, `${lib.extras.length} ${uiCopy.skillCount}`)
              ),
              lib.extras.map((skill) => renderSkill(skill, `extra:${skill.id}`, true))
            ) : null
          ),
          h("div", { className: "pw-foot" },
            h("span", { className: "pw-finfo", "aria-hidden": true }, "i"),
            h("span", null, uiCopy.footer)
          )
        );
      }

      function HistoryTab({ events, activeBundle, uiCopy }) {
        const [filters, setFilters] = useState({ bundle: "all", type: "all" });
        const scroller = useRef(null);
        const filtered = events.filter((event) => (filters.bundle === "all" || event.bundle === filters.bundle) && (filters.type === "all" || event.type === filters.type));
        useEffect(() => {
          const el = scroller.current;
          if (!el) return;
          const scroll = () => { el.scrollTop = el.scrollHeight; };
          scroll();
          const frame = requestAnimationFrame(scroll);
          return () => cancelAnimationFrame(frame);
        }, [events.length, filters.bundle, filters.type]);
        const typeLabel = (event) => {
          if (event.type === "approval") return event.outcome === "approved" ? "APPROVED" : event.outcome === "denied" ? "DECLINED" : "REQUESTED";
          return EVENT_LABELS[event.type]?.toUpperCase() ?? String(event.type).toUpperCase();
        };
        const toneOf = (event) => {
          if (event.type === "blocked" || event.outcome === "denied") return "blocked";
          if (event.outcome === "approved") return "approved";
          if (event.type === "approval") return "approval";
          if (event.type === "evidence") return "evidence";
          return event.type === "done" ? "done" : "muted";
        };
        const eventTitle = (event) => {
          if (event.type === "approval") {
            if (event.outcome === "requested") return "Skip request pending";
            return event.outcome === "approved" ? "Skip request approved" : "Skip request declined";
          }
          const stage = event.stage ? stageTitle(event.bundle, event.stage) : "";
          const short = event.stage ? shortStageTitle(event.bundle, event.stage) : "";
          const number = event.stage ? (CREATORS.find((creator) => creator.id === event.bundle)?.stages.findIndex((item) => item.id === String(event.stage).split(":").pop()) ?? -1) + 1 : 0;
          return number > 0 ? `${pad(number)} ${short} · ${stage}` : stage || (EVENT_LABELS[event.type] ?? event.type);
        };
        const eventNote = (event) => {
          if (event.type === "done") return `Evidence · ${event.note || "Done."}`;
          if (event.type === "start") return event.note || `Attempt ${event.attempt ?? 1} started.`;
          return event.note || "";
        };
        const attempted = (event) => {
          if (event.type === "blocked") {
            const what = event.tool === "skill" ? `skill ${event.targetSkill || event.targetTitle || "next stage"}` : `${event.targetTitle || "next stage"} via ${event.tool || "tool"}`;
            return `attempted: ${what} · outcome: denied`;
          }
          if (event.type === "approval") return `outcome: ${event.outcome}${event.note ? ` · note: ${event.note}` : ""}`;
          return null;
        };
        const summary = filters.bundle === "all" && filters.type === "all"
          ? `${events.length} event${events.length === 1 ? "" : "s"} · this session`
          : `filtered · ${filtered.length} of ${events.length} events`;
        return h(React.Fragment, null,
          h("div", { className: "pw-hist" },
            h("div", { className: "pw-hhead" }, h("b", null, uiCopy.history), h("span", null, summary)),
            h("div", { className: "pw-filters" },
              h("div", { className: "pw-chips", role: "group", "aria-label": uiCopy.allBundles },
                h("button", { type: "button", className: classNames("pw-chip", filters.bundle === "all" && "is-on"), onClick: () => setFilters((old) => ({ ...old, bundle: "all" })) }, uiCopy.allBundles),
                CREATORS.map((creator) => h("button", {
                  key: creator.id,
                  type: "button",
                  className: classNames("pw-chip", filters.bundle === creator.id && "is-on"),
                  onClick: () => setFilters((old) => ({ ...old, bundle: creator.id }))
                },
                  h("i", { style: { background: ACCENTS[creator.id] } }),
                  creator.shortName
                ))
              ),
              h("div", { className: "pw-chips", role: "group", "aria-label": uiCopy.allTypes },
                h("button", { type: "button", className: classNames("pw-chip", filters.type === "all" && "is-on"), onClick: () => setFilters((old) => ({ ...old, type: "all" })) }, uiCopy.allTypes),
                EVENT_FILTERS.map(([id, label]) => h("button", {
                  key: id,
                  type: "button",
                  className: classNames("pw-chip", filters.type === id && "is-on"),
                  onClick: () => setFilters((old) => ({ ...old, type: id }))
                }, label))
              )
            ),
            h("div", { className: "pw-history-scroll", ref: scroller },
              filtered.length === 0 ? h("div", { className: "pw-empty" }, events.length === 0 ? uiCopy.noHistory : "No entries match these filters. Widen the bundle or event type.") : null,
              filtered.length > 0 ? h("div", { className: "pw-tl" }, filtered.map((event) => {
                const creator = CREATOR_BY_ID.get(event.bundle);
                const accent = ACCENTS[event.bundle] ?? "#8B96A5";
                if (event.type === "switch") {
                  const from = event.from ? CREATOR_BY_ID.get(event.from)?.shortName ?? event.from : null;
                  const to = creator?.shortName ?? event.bundle;
                  const main = from
                    ? (from === to ? `Restarted ${to}` : ["Switched to ", h("b", { key: "to" }, to), ` from ${from}`])
                    : ["Started ", h("b", { key: "to" }, to)];
                  return h("div", { key: event.seq, className: "pw-sw", style: { "--to": accent } },
                    h("div", { className: "pw-swtop" }, h("span", { className: "pw-swline" }), h("span", { className: "pw-swtle" }, "SWITCH"), h("span", { className: "pw-swline" })),
                    h("div", { className: "pw-swmain" },
                      h("span", null, main),
                      h("span", { className: "pw-swtime" }, formatClock(event.at))
                    ),
                    event.note ? h("div", { className: "pw-swsub" }, event.note) : null
                  );
                }
                const stage = event.stage ? stageTitle(event.bundle, event.stage) : "";
                const extra = attempted(event);
                const note = eventNote(event);
                return h("div", { key: event.seq, className: "pw-titem", style: { "--c": accent } },
                  h("div", { className: "pw-trail" }, h("span", { className: classNames("pw-tdot", `pw-dot-${toneOf(event)}`) }), h("span", { className: "pw-tline" })),
                  h("div", { className: "pw-tcard", "data-type": event.type },
                    h("div", { className: "pw-thead" },
                      h("span", { className: "pw-bt", style: { "--c": accent } }, h("i", null), creator?.shortName ?? event.bundle),
                      h("span", { className: "pw-ty", "data-tone": toneOf(event) }, typeLabel(event)),
                      h("span", { className: "pw-tm" }, formatClock(event.at))
                    ),
                    h("div", { className: "pw-ttl" }, eventTitle(event)),
                    note ? h("div", { className: "pw-tnote" }, note) : null,
                    extra && event.type === "blocked" ? h("div", { className: "pw-tev" }, extra) : null,
                    stage && event.type === "evidence" ? h("div", { className: "pw-tev" }, `stage: ${shortStageTitle(event.bundle, event.stage)} · recorded in session log`) : null
                  )
                );
              })) : null
            ),
            h("div", { className: "pw-hfoot" }, h("span", null, uiCopy.newestAtBottom), h("b", null, `${filtered.length} event${filtered.length === 1 ? "" : "s"}`))
          )
        );
      }

       function LanguageSettings({ languageState, language, onChange }) {
         const copy = LANGUAGE_COPY[language] ?? LANGUAGE_COPY.en;
         const preferences = languageState?.preferences ?? { systemLanguage: "auto", deckLanguage: "auto" };
         return h("section", { className: "pw-language-settings", "aria-labelledby": "pw-language-title" },
           h("h3", { id: "pw-language-title", className: "pw-language-title" }, copy.settings),
           [["systemLanguage", copy.system, copy.systemHelp], ["deckLanguage", copy.deck, copy.deckHelp]].map(([key, label, help]) =>
             h("label", { className: "pw-language-field", key },
               h("span", { className: "pw-language-label" }, label),
               h("select", {
                 className: "pw-language-select",
                 value: preferences[key],
                 "aria-label": label,
                 onChange: (event) => onChange(key, event.target.value)
                }, LANGUAGE_OPTIONS.map((id) => h("option", { key: id, value: id }, id === "auto" ? copy.auto : copy.names[id]))),
                h("small", { className: "pw-language-help" }, help)
             )
           )
         );
       }

       function PathwayDeck({ sessionId, kind, readPathway, closeDeck, appendDraft, stageAction, pendingInteractions, locale, setLanguagePreferences, syncDshLocale }) {
         const bundleId = Object.keys(DECK_KINDS).find((id) => DECK_KINDS[id] === kind) ?? null;
         const { snapshot, setSnapshot, loading, error, refresh } = useSnapshot(sessionId, readPathway);
         const subscribeLocale = useCallback((notify) => locale?.subscribe(notify) ?? (() => {}), [locale]);
         const readLocale = useCallback(() => locale?.getLocale()?.active ?? null, [locale]);
         const localeId = useSyncExternalStore(subscribeLocale, readLocale, readLocale);
         const [tab, setTab] = useState("flow");
         const [notice, setNotice] = useState("");
         const currentPreferences = snapshot?.language?.preferences ?? { systemLanguage: "auto", deckLanguage: "auto" };
         const preferenceSave = useRef({ latest: currentPreferences, persisted: currentPreferences, queue: Promise.resolve(), pending: 0 });
          const routeId = snapshot?.route?.id ?? null;
          const systemPreference = snapshot?.language?.preferences?.systemLanguage ?? "auto";
          const uiLanguage = resolveUiLanguage(systemPreference, localeId);
          const uiCopy = { ...LANGUAGE_COPY.en.ui, ...(LANGUAGE_COPY[uiLanguage]?.ui ?? {}), ...SKILLS_UI_COPY.en, ...(SKILLS_UI_COPY[uiLanguage] ?? {}) };
         useEffect(() => {
           if (systemPreference !== "auto" || !localeId) return;
           syncDshLocale(localeId).then((language) => {
             setSnapshot((current) => current ? { ...current, language } : current);
           }).catch((error) => setNotice(errorText(error)));
         }, [localeId, setSnapshot, syncDshLocale, systemPreference]);
         useEffect(() => {
           if (!snapshot?.language?.preferences || preferenceSave.current.pending > 0) return;
           preferenceSave.current.latest = snapshot.language.preferences;
           preferenceSave.current.persisted = snapshot.language.preferences;
         }, [sessionId, snapshot?.language?.preferences]);
         useEffect(() => { setTab("flow"); setNotice(""); }, [sessionId, bundleId, routeId]);
        if (bundleId === null) return null;
        const creator = CREATOR_BY_ID.get(bundleId);
        const meta = FRAME_META[bundleId];
        const accent = ACCENTS[bundleId];
        const active = routeId === bundleId;
         const derived = active ? snapshot.bundles?.[bundleId] : null;
         const pending = active ? snapshot.pendingApproval : null;
         const current = derived?.currentStage;
         const act = async (decision) => {
           setNotice("");
           try {
             const next = await stageAction(decision);
             setSnapshot(next);
             window.dispatchEvent(new Event("pathway-change"));
             setNotice({
               start: `${current.title} is in progress.`,
               "save-evidence": "Evidence saved to History.",
               "confirm-complete": `${current.title} completed.`
             }[decision.action]);
           } catch (error) {
             await refresh({ silent: true });
             throw error;
           }
         };
          const stageActions = current ? h(StageActions, { key: `${sessionId}:${current.key}:actions`, creatorId: bundleId, stage: current, revision: snapshot.updatedAt, awaitingApproval: Boolean(pending), act, appendDraft, uiCopy }) : null;
          const skipActions = pending ? h(SkipActions, { key: pending.id, sessionId, pending, interactions: pendingInteractions(), refresh, uiCopy }) : null;
         const tabs = [
           ["flow", FLOW_TAB_LABEL[bundleId]],
           ["lens", meta.lens],
            ["skills", uiCopy.skills],
            ["history", uiCopy.history],
           ["language", LANGUAGE_COPY[uiLanguage].settings]
         ];
        let content;
         if (loading && !snapshot) content = h("div", { className: "pw-empty" }, uiCopy.loading);
        else if (error && !snapshot) content = h("div", { className: "pw-error" }, error);
        else if (tab === "flow") content = active && derived
            ? h(FlowView, { creatorId: bundleId, derived, pending, stageActions, skipActions, uiCopy })
          : h(React.Fragment, null,
              h("div", { className: "pw-empty" }, snapshot?.route ? `This bundle is not active. The session follows ${CREATOR_BY_ID.get(snapshot.route.id)?.name ?? snapshot.route.id}. Choose ${creator.name} from Pathway to guide its route.` : `No workflow is active. Choose ${creator.name} from Pathway to start its route.`),
              h("div", { className: "pw-foot" }, h("span", { className: "pw-finfo", "aria-hidden": true }, "i"), h("span", null, "One bundle per session. Skills and History stay available for reading."))
            );
        else if (tab === "lens") {
          if (bundleId === "addy") content = h(SignalsLens, { snapshot });
          else if (bundleId === "superpowers") content = h(SuperpowersGuide, { creator, derived });
          else if (bundleId === "matt") content = h(MattFieldGuide, { creator, derived });
          else if (bundleId === "pstack") content = h(EvidenceLens, { snapshot, creator, derived });
          else content = h(EmilGuide, { creator, derived });
           } else if (tab === "skills") content = h(SkillsTab, { creator, uiCopy });
         else if (tab === "language") content = h(LanguageSettings, {
           languageState: snapshot?.language,
           language: uiLanguage,
           onChange: (key, value) => {
             setNotice("");
             const saveState = preferenceSave.current;
             const preferences = { ...saveState.latest, [key]: value };
             saveState.latest = preferences;
             saveState.pending++;
             setSnapshot((current) => current ? { ...current, language: { ...current.language, preferences } } : current);
             const save = saveState.queue.then(() => setLanguagePreferences(preferences));
             saveState.queue = save.catch(() => {});
             return save.then((language) => {
               saveState.persisted = language.preferences;
               if (saveState.latest === preferences) setSnapshot((current) => current ? { ...current, language } : current);
             }).catch((error) => {
               if (saveState.latest === preferences) {
                 saveState.latest = saveState.persisted;
                 setSnapshot((current) => current ? { ...current, language: { ...current.language, preferences: saveState.persisted } } : current);
                 setNotice(errorText(error));
               }
             }).finally(() => { saveState.pending--; });
           }
         });
          else content = h(HistoryTab, { events: snapshot?.history ?? [], activeBundle: bundleId, uiCopy });
        return h("div", { className: "pw-deck", style: { "--a": accent } },
          h("header", { className: "pw-deck-head" },
            h("div", { className: "pw-hd" },
              h(Avatar, { creatorId: bundleId, initials: creator.initials, size: 32 }),
              h("div", { className: "pw-deck-id" },
                h("div", { className: "pw-kick2" }, meta.kicker.toUpperCase()),
                h("h2", { className: "pw-nm" }, creator.name)
              ),
              h("button", { type: "button", className: "pw-x", "aria-label": LANGUAGE_COPY[uiLanguage].closeDeck, onClick: closeDeck }, "×")
            ),
            h("div", { className: "pw-tg" }, meta.tagline),
            h("div", { className: "pw-tabs", role: "tablist", "aria-label": `${creator.name} deck` },
              tabs.map(([id, label]) => h("button", {
                key: id,
                type: "button",
                role: "tab",
                "aria-selected": tab === id,
                className: classNames("pw-tab", tab === id && "is-on"),
                onClick: () => setTab(id)
              }, label))
            )
          ),
           notice ? h("div", { className: "pw-deck-notice", role: "status" }, notice) : null,
           h("div", { className: "pw-body" }, content)
        );
      }

        function PathwayDock({ sessionId, readPathway, syncDeck, pendingInteractions, locale }) {
         const { snapshot, error, refresh } = useSnapshot(sessionId, readPathway);
         const subscribeLocale = useCallback((listener) => locale?.subscribe?.(listener) ?? (() => {}), [locale]);
         const readLocale = useCallback(() => locale?.getLocale?.()?.active ?? null, [locale]);
         const localeId = useSyncExternalStore(subscribeLocale, readLocale, readLocale);
         const uiLanguage = resolveUiLanguage(snapshot?.language?.systemLanguage ?? "auto", localeId);
         const uiCopy = { ...LANGUAGE_COPY.en.ui, ...(LANGUAGE_COPY[uiLanguage]?.ui ?? {}) };
         const [expanded, setExpanded] = useState(false);
        const routeId = snapshot?.route?.id ?? null;
        const pendingId = snapshot?.pendingApproval?.id ?? null;
        useEffect(() => { setExpanded(false); }, [routeId, pendingId]);
        if (error && !snapshot) return null;
        if (!snapshot || snapshot.route === null) return null;
        const route = snapshot.route;
        const derived = snapshot.bundles?.[route.id];
        if (!derived) return null;
        const creator = CREATOR_BY_ID.get(route.id);
        const meta = FRAME_META[route.id];
        const accent = ACCENTS[route.id];
        const current = derived.currentStage;
        const pending = snapshot.pendingApproval;
        const complete = derived.status === "complete";
        const tone = complete ? "complete" : pending ? "approval" : derived.status === "blocked" ? "blocked" : derived.status === "stale" ? "stale" : "running";
        const currentIndex = current ? derived.stages.findIndex((stage) => stage.key === current.key) : -1;
        const nextStage = current ? derived.stages[currentIndex + 1] : null;
        const lastStage = derived.stages[derived.stages.length - 1];
        const shownStage = current ?? lastStage;
         const badge = { complete: uiCopy.done, approval: uiCopy.approvalNeeded, blocked: uiCopy.blocked, stale: uiCopy.needsRecheck }[tone] ?? null;
        let why = "";
         if (tone === "running" && nextStage) why = `${uiCopy.next} · ${shortStageTitle(route.id, nextStage)}`;
         if (tone === "approval" && current) why = `${uiCopy.skipQuestion} ${shortStageTitle(route.id, current)}`;
         if (tone === "blocked" && current) why = uiCopy.blockedEvidence;
         if (tone === "stale") why = uiCopy.needsRecheck;
        const copy = shownStage ? stageCopyOf(shownStage) : { criteria: [] };
        const panel = expanded ? h("div", { className: "pw-cap-panel" },
          !current && complete ? h("div", { className: "pw-cap-complete" }, uiCopy.completeSummary) : null,
           pending ? h("div", { className: "pw-attn pw-attn-amber" },
             h("div", { className: "pw-attn-k" }, `${uiCopy.approvalNeeded} · ${formatClock(pending.at)}`),
              h("div", { className: "pw-attn-d" }, `${uiCopy.skipQuestion} “${current.title}”? ${uiCopy.agentReason}: “${pending.reason || uiCopy.noReason}”`),
              h(SkipActions, { key: pending.id, sessionId, pending, interactions: pendingInteractions(), refresh, uiCopy })
          ) : null,
          current && tone === "blocked" ? h("div", { className: "pw-attn pw-attn-red" },
             h("div", { className: "pw-attn-k" }, uiCopy.blocked),
             h("div", { className: "pw-attn-d" }, current.note || uiCopy.blockedEvidence)
          ) : null,
          current && tone === "stale" ? h("div", { className: "pw-attn pw-attn-amber" },
             h("div", { className: "pw-attn-k" }, uiCopy.needsRecheck),
             h("div", { className: "pw-attn-d" }, uiCopy.staleEvidenceCopy)
          ) : null,
          shownStage && copy.criteria?.length ? h("div", { className: "pw-cap-crit-wrap" },
             h("div", { className: "pw-lbl" }, uiCopy.doneWhen),
            h("ul", { className: "pw-cap-crit" }, copy.criteria.slice(0, 3).map((item, index) => h("li", { key: index }, item)))
          ) : null,
          h("div", { className: "pw-cap-actions" },
             h("button", { type: "button", className: "pw-toolbtn pw-pri", onClick: () => { syncDeck(true, route.id); setExpanded(false); } }, uiCopy.openDeck),
             h("button", { type: "button", className: "pw-toolbtn", onClick: () => setExpanded(false) }, uiCopy.hide)
          )
        ) : null;
        return h("div", { className: "pw-dock", style: { "--a": accent } },
          h("button", {
            type: "button",
            className: `pw-cap pw-cap-${tone}`,
            "aria-expanded": expanded,
             "aria-label": `Pathway ${creator.name}: ${shownStage.title}, ${shownStage.number} of ${derived.stages.length}. ${badge ?? why}. ${expanded ? uiCopy.hideDetails : uiCopy.showDetails}`,
            onClick: () => { if (!expanded) refresh({ silent: true }); setExpanded((value) => !value); }
          },
            h("i", { className: "pw-bdot" }),
            h("span", { className: "pw-bn" }, creator.shortName),
            h("span", { className: "pw-cst" },
              h("span", { className: "pw-num" }, `${shownStage.number}/${derived.stages.length}`),
              h("span", { className: "pw-cdot" }, "·"),
              h("span", { className: "pw-ctitle" }, shownStage.title)
            ),
            h("span", { className: "pw-cseg", "aria-hidden": true },
              derived.stages.map((stage, index) => {
                const resolved = stage.state === "done" || stage.state === "skipped";
                const isCurrent = shownStage && stage.key === shownStage.key && !complete;
                const cls = resolved ? "is-d" : isCurrent ? "is-n" : "";
                return h("i", { key: stage.key, className: cls, "data-state": stage.state });
              })
            ),
            h("span", { className: "pw-crt" },
              badge ? h("span", { className: "pw-bdg", "data-tone": tone }, h("i", null), badge) : null,
              why ? h("span", { className: "pw-cwhy", title: why }, why) : null
            )
          ),
          panel
        );
      }

      const CSS = `
.pw-trigger, .pw-pop, .pw-dock, .pw-deck, .pw-pop *, .pw-dock *, .pw-deck * { box-sizing: border-box; }
.pw-trigger, .pw-pop, .pw-dock, .pw-deck { font-family: "Geist", "Inter", var(--font-sans, system-ui), -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
.pw-pop button, .pw-deck button, .pw-dock button { font-family: inherit; }
.pw-pop button:focus-visible, .pw-deck button:focus-visible, .pw-dock button:focus-visible, .pw-trigger:focus-visible { outline: 2px solid #8FB0D8; outline-offset: 2px; }
.pw-trigger { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 9px; border-radius: 8px; background: rgba(255,255,255,.07); border: 1px solid transparent; font-size: 11px; color: #D5D3DB; cursor: pointer; white-space: nowrap; }
.pw-brand-mark { display: inline-grid; place-items: center; width: 15px; height: 15px; font-size: 15px; line-height: 1; color: #E8EDF3; flex: none; font-variant-emoji: text; }
.pw-trigger:hover { background: rgba(255,255,255,.11); border-color: rgba(255,255,255,.08); }
.pw-trigger-dot { color: #8F8D96; }
.pw-trigger-bundle { color: var(--a); font-weight: 500; }

.pw-pop { position: fixed; z-index: 2147483000; background: #111419; border: 1px solid #2A323E; border-radius: 14px; box-shadow: 0 18px 44px rgba(0,0,0,.5); overflow: hidden; display: flex; flex-direction: column; color: #E8EDF3; max-height: calc(100vh - 16px); }
.pw-pop-h { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 13px 14px 11px; border-bottom: 1px solid #1E252E; flex: none; }
.pw-pop-h b { font-size: 12.5px; font-weight: 600; }
.pw-pop-h span { font-size: 10.5px; color: #6C7684; }
.pw-pop-list { overflow-y: auto; scrollbar-width: thin; scrollbar-color: #2A323E transparent; }
.pw-opt { position: relative; display: block; width: 100%; text-align: left; padding: 10px 14px 11px; border: 0; border-bottom: 1px solid #1A2129; background: transparent; color: inherit; cursor: pointer; }
.pw-opt:last-child { border-bottom: 0; }
.pw-opt:hover { background: #141920; }
.pw-opt.is-on { background: #161A21; }
.pw-opt.is-on:before { content: ""; position: absolute; left: 0; top: 8px; bottom: 8px; width: 2px; background: var(--a); border-radius: 0 2px 2px 0; }
.pw-opt:disabled { opacity: .55; cursor: wait; }
.pw-opt-top { display: flex; align-items: center; gap: 8px; min-width: 0; }
.pw-ava { display: grid; place-items: center; border-radius: 9px; color: var(--a); background: color-mix(in srgb, var(--a) 15%, #111419); border: 1px solid color-mix(in srgb, var(--a) 38%, #242B35); font-weight: 700; letter-spacing: .02em; flex: none; }
.pw-opt .pw-ava { border-radius: 7px; background: color-mix(in srgb, var(--a) 14%, #111419); border-color: color-mix(in srgb, var(--a) 34%, #242B35); }
.pw-opt-name { font-size: 13px; font-weight: 600; letter-spacing: -.005em; color: #E8EDF3; }
.pw-opt-kind { font-size: 9.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--a); margin-left: 2px; }
.pw-opt-check { margin-left: auto; width: 16px; height: 16px; border-radius: 50%; border: 1px solid #323B48; display: grid; place-items: center; font-size: 10px; color: #0A0C10; flex: none; }
.pw-opt.is-on .pw-opt-check { background: var(--a); border-color: var(--a); font-weight: 700; }
.pw-opt-desc { display: block; font-size: 11px; line-height: 1.45; color: #99A3B0; margin: 5px 0 0 32px; }
.pw-opt-flow { display: flex; align-items: center; gap: 5px; margin: 8px 0 0 32px; min-width: 0; }
.pw-opt-node { display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 5px; background: #10141A; border: 1px solid #232A34; font-size: 9px; font-weight: 500; color: #B9C2CE; white-space: nowrap; letter-spacing: .005em; flex: none; }
.pw-opt-node i { width: 5px; height: 5px; border-radius: 50%; background: var(--c); flex: none; }
.pw-opt-link { flex: 1; height: 1px; background: #2A323E; min-width: 4px; }
.pw-opt-stats { display: flex; align-items: center; gap: 5px; margin: 7px 0 0 32px; }
.pw-opt-stat { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9px; color: #8B96A5; background: #0E1218; border: 1px solid #222A34; border-radius: 5px; padding: 1.5px 6px; white-space: nowrap; }
.pw-opt-stat b { color: #D6DDE7; font-weight: 600; }
.pw-pop-f { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 14px; background: #0E1218; border-top: 1px solid #1E252E; flex: none; }
.pw-ghost { border: 0; background: transparent; padding: 0; font-size: 10.5px; color: #99A3B0; cursor: pointer; }
.pw-ghost:hover:not(:disabled) { color: #E8EDF3; }
.pw-ghost:disabled { color: #4A5563; cursor: default; }
.pw-pop-hint { font-size: 10px; color: #5E6876; }
.pw-pop-error { padding: 7px 14px; font-size: 10.5px; line-height: 1.45; color: #F0B3A8; background: rgba(215,128,114,.08); border-top: 1px solid rgba(215,128,114,.22); }

.pw-dock { width: calc(100% - 2 * var(--dsh-composer-side-clearance, 0px) - 4 * var(--dsh-composer-dock-inset, 0px)); max-width: calc(var(--dsh-composer-card-max-width, 660px) - 4 * var(--dsh-composer-dock-inset, 0px)); margin: 0 auto; display: flex; flex-direction: column; gap: 7px; --a: #8FB0D8; }
.pw-cap { width: 100%; height: 34px; border: 0; background: var(--dsw-specific-menu, #302F36); border-radius: var(--dsw-radius-md, 12px); padding: 0 11px; display: flex; align-items: center; gap: 9px; font-size: 13px; color: #99A3B0; white-space: nowrap; cursor: pointer; text-align: left; }
.pw-bdot { width: 7px; height: 7px; border-radius: 2px; background: var(--a); flex: none; }
.pw-bn { color: #E8EDF3; font-weight: 600; letter-spacing: -.005em; flex: none; }
.pw-cst { display: flex; align-items: center; gap: 4px; min-width: 0; overflow: hidden; color: #8B96A5; }
.pw-num { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #6C7684; flex: none; }
.pw-cdot { color: #6C7684; flex: none; }
.pw-ctitle { color: #C6CFDA; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
.pw-cseg { display: flex; gap: 3px; flex: none; margin-left: 2px; }
.pw-cseg i { width: 16px; height: 4px; border-radius: 2px; background: rgba(255,255,255,.36); }
.pw-cseg i.is-d { background: color-mix(in srgb, var(--a) 55%, #7B7A7F); }
.pw-cseg i.is-n { background: var(--a); }
.pw-cap-blocked .pw-cseg i.is-n { background: #D78072; }
.pw-cap-approval .pw-cseg i.is-n, .pw-cap-stale .pw-cseg i.is-n { background: #C7AA70; }
.pw-cap-complete .pw-cseg i.is-d { background: #85AD92; }
.pw-crt { margin-left: auto; display: flex; align-items: center; gap: 7px; font-size: 12px; color: #6C7684; flex: none; min-width: 0; }
.pw-cwhy { color: #8B96A5; overflow: hidden; text-overflow: ellipsis; max-width: 170px; }
.pw-bdg { display: inline-flex; align-items: center; gap: 4px; height: 18px; padding: 0 7px; border-radius: 999px; font-size: 9.5px; font-weight: 600; letter-spacing: .01em; flex: none; }
.pw-bdg i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
.pw-bdg[data-tone="blocked"] { color: #F0B3A8; background: rgba(215,128,114,.13); border: 1px solid rgba(215,128,114,.3); }
.pw-bdg[data-tone="approval"], .pw-bdg[data-tone="stale"] { color: #EAD3A0; background: rgba(199,170,112,.12); border: 1px solid rgba(199,170,112,.3); }
.pw-bdg[data-tone="complete"] { color: #B4DCC0; background: rgba(133,173,146,.12); border: 1px solid rgba(133,173,146,.3); }
.pw-cap-panel { border: 0; background: var(--dsw-specific-menu, #302F36); border-radius: var(--dsw-radius-md, 12px); padding: 11px 12px; display: flex; flex-direction: column; gap: 8px; }
.pw-cap-panel .pw-attn { margin: 0; }
.pw-cap-panel .pw-lbl { margin: 0 0 4px; color: #A9A7B2; font-size: 10px; }
.pw-cap-complete { font-size: 12px; line-height: 1.55; color: #D5D3DB; }
.pw-cap-crit { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; }
.pw-cap-crit li { position: relative; padding-left: 12px; font-size: 12px; line-height: 1.5; color: #D5D3DB; }
.pw-cap-crit li:before { content: "✓"; position: absolute; left: 0; color: var(--a); }
.pw-cap-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.pw-toolbtn { height: 24px; padding: 0 9px; border-radius: 7px; background: #161A21; border: 1px solid #2A323E; font-size: 9.5px; color: #C6CFDA; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.pw-toolbtn:hover { background: #1D232C; }
.pw-toolbtn.pw-pri { background: color-mix(in srgb, var(--a) 18%, #111419); border-color: color-mix(in srgb, var(--a) 44%, #242B35); color: #E8EDF3; }
.pw-cap-panel .pw-toolbtn { background: rgba(255,255,255,.07); border-color: rgba(255,255,255,.14); color: #E8EDF3; font-size: 11px; }
.pw-cap-panel .pw-toolbtn:hover { background: rgba(255,255,255,.12); }
.pw-cap-panel .pw-toolbtn.pw-pri { background: color-mix(in srgb, var(--a) 20%, var(--dsw-specific-menu, #302F36)); border-color: color-mix(in srgb, var(--a) 55%, var(--dsw-specific-menu, #302F36)); color: #FFFFFF; }

.pw-deck {
  --pw-bg: var(--dsw-specific-sidebar-fill, #0C0F14);
  --pw-card: var(--dsw-alias-bg-layer-1, #111419);
  --pw-inset: var(--dsw-alias-bg-layer-2, #0E1218);
  --pw-border: var(--dsw-alias-border-l1, #1C232B);
  --pw-border-strong: var(--dsw-alias-border-l2, #2A323E);
  --pw-text: var(--dsw-alias-label-primary, #E8EDF3);
  --pw-muted: var(--dsw-alias-label-secondary, #8B96A5);
  --pw-ok: var(--dsw-alias-state-success-primary, #B4DCC0);
  --pw-error: var(--dsw-alias-state-error-primary, #F0B3A8);
  --pw-warn: var(--dsw-alias-state-warn-primary, #EAD3A0);
  --pw-gutter: 16px;
  --pw-body-pad: 12px;
  --a: #8FB0D8;
  container: pathway-deck / inline-size;
  display: flex;
  flex-direction: column;
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 0;
  color: var(--pw-text);
  overflow-wrap: anywhere;
}
.pw-hd { display: flex; align-items: flex-start; gap: 10px; padding: 14px var(--pw-gutter) 10px; }
.pw-deck-id { min-width: 0; }
.pw-kick2 { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; letter-spacing: .14em; color: color-mix(in srgb, var(--a) 58%, var(--pw-text)); text-transform: uppercase; margin-top: 1px; }
.pw-nm { font-size: 16px; font-weight: 600; letter-spacing: -.015em; margin: 1px 0 0; color: var(--pw-text); line-height: 1.25; }
.pw-x { margin-left: auto; color: var(--pw-muted); font-size: 13px; line-height: 1; padding: 3px 0 0 8px; background: transparent; border: 0; cursor: pointer; }
.pw-x:hover { color: var(--pw-text); }
.pw-tg { font-size: 12px; line-height: 1.45; color: var(--pw-muted); padding: 0 var(--pw-gutter) 10px; }
.pw-tabs { display: flex; flex-wrap: wrap; gap: 4px 16px; padding: 0 var(--pw-gutter); border-bottom: 1px solid var(--pw-border); font-size: 12px; color: var(--pw-muted); }
.pw-tab { position: relative; padding: 5px 0 8px; font-size: inherit; line-height: 1.3; font-weight: 500; background: transparent; border: 0; color: inherit; cursor: pointer; }
.pw-tab:hover { color: var(--pw-text); }
.pw-tab.is-on { color: var(--pw-text); }
.pw-tab.is-on:after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; border-radius: 2px; background: var(--a); }
.pw-deck-head, .pw-foot, .pw-hhead, .pw-filters, .pw-hfoot { flex-shrink: 0; }
.pw-body { flex: 1; padding: var(--pw-body-pad); display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; }
.pw-body > :is(.pw-flow, .pw-lens, .pw-skills, .pw-hist), .pw-history-scroll { flex: 1; min-height: 0; }
.pw-body > :is(.pw-flow, .pw-lens, .pw-skills) { overflow: auto; }
.pw-flow { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pw-card { border: 1px solid var(--pw-border); background: var(--pw-card); border-radius: 12px; padding: 10px 12px; min-width: 0; }
.pw-card-done { background: color-mix(in srgb, var(--pw-bg) 50%, var(--pw-card)); }
.pw-card-up { background: var(--pw-bg); border-color: var(--pw-border); }
.pw-card-active { border-color: color-mix(in srgb, var(--a) 42%, var(--pw-border-strong)); background: color-mix(in srgb, var(--a) 6%, var(--pw-card)); }
.pw-card-neg { border-color: rgba(215,128,114,.42); background: color-mix(in srgb, var(--pw-error) 5%, var(--pw-card)); }
.pw-card-warn { border-color: rgba(199,170,112,.34); background: color-mix(in srgb, var(--pw-warn) 7%, var(--pw-card)); }
.pw-card-skip { background: color-mix(in srgb, var(--a) 4%, var(--pw-card)); border: 1px dashed rgba(163,113,247,.34); }
.pw-card-approval { border-color: rgba(199,170,112,.4); background: color-mix(in srgb, var(--pw-warn) 7%, var(--pw-card)); }
.pw-card-top { display: flex; align-items: center; gap: 9px; min-width: 0; }
.pw-mk { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; flex: none; border: 1px solid var(--pw-border-strong); color: var(--pw-muted); background: var(--pw-inset); }
.pw-card-done .pw-mk { border-color: color-mix(in srgb, var(--a) 45%, var(--pw-border-strong)); color: color-mix(in srgb, var(--a) 58%, var(--pw-text)); background: color-mix(in srgb, var(--a) 10%, var(--pw-inset)); }
.pw-card-active .pw-mk { border-color: var(--a); color: #0A0C10; background: var(--a); font-weight: 700; }
.pw-card-neg .pw-mk { border-color: #D78072; color: var(--pw-error); background: rgba(215,128,114,.12); }
.pw-card-warn .pw-mk, .pw-card-approval .pw-mk { border-color: #C7AA70; color: var(--pw-warn); background: rgba(199,170,112,.1); }
.pw-card-skip .pw-mk { border-color: rgba(163,113,247,.5); color: color-mix(in srgb, #C4B5E8 58%, var(--pw-text)); background: rgba(163,113,247,.1); }
.pw-card-h { min-width: 0; flex: 1; }
.pw-k2 { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; letter-spacing: .13em; text-transform: uppercase; color: color-mix(in srgb, var(--pc, var(--pw-muted)) 58%, var(--pw-text)); line-height: 1.3; }
.pw-t2 { font-size: 13px; font-weight: 600; letter-spacing: -.005em; color: var(--pw-text); line-height: 1.3; margin-top: 1px; }
.pw-card-up .pw-t2 { color: var(--pw-muted); font-weight: 500; }
.pw-card-done .pw-t2 { color: var(--pw-muted); font-weight: 500; }
.pw-pill { display: inline-flex; align-items: center; gap: 4px; min-height: 20px; padding: 1px 7px; border-radius: 999px; font-size: 10px; font-weight: 600; margin-left: auto; white-space: nowrap; flex: none; }
.pw-pill[data-tone="live"] { color: color-mix(in srgb, var(--a) 58%, var(--pw-text)); background: color-mix(in srgb, var(--a) 12%, var(--pw-card)); border: 1px solid color-mix(in srgb, var(--a) 32%, var(--pw-border-strong)); }
.pw-pill[data-tone="ok"] { color: var(--pw-ok); background: rgba(133,173,146,.1); border: 1px solid rgba(133,173,146,.26); }
.pw-pill[data-tone="blocked"] { color: var(--pw-error); background: rgba(215,128,114,.12); border: 1px solid rgba(215,128,114,.3); }
.pw-pill[data-tone="approval"], .pw-pill[data-tone="stale"] { color: var(--pw-warn); background: rgba(199,170,112,.11); border: 1px solid rgba(199,170,112,.28); }
.pw-pill[data-tone="skip"] { color: color-mix(in srgb, #C4B5E8 58%, var(--pw-text)); background: rgba(163,113,247,.1); border: 1px solid rgba(163,113,247,.26); }
.pw-pill[data-tone="locked"] { color: var(--pw-muted); background: var(--pw-card); border: 1px solid var(--pw-border); }
.pw-proof { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); padding: 4px 0 0 29px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pw-proof b { color: var(--pw-muted); font-weight: 500; }
.pw-body2 { padding: 8px 0 0 29px; min-width: 0; }
.pw-d { font-size: 12px; line-height: 1.55; color: var(--pw-muted); padding-left: 29px; }
.pw-card-active .pw-d { color: var(--pw-text); }
.pw-lbl { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .12em; color: #6C7684; text-transform: uppercase; margin: 8px 0 4px 29px; }
.pw-deck .pw-lbl { font-size: 10px; color: var(--pw-muted); }
.pw-box { background: var(--pw-inset); border: 1px solid var(--pw-border); border-radius: 8px; padding: 7px 9px; min-width: 0; }
.pw-card > .pw-box { margin-left: 29px; }
.pw-checks { display: flex; flex-direction: column; gap: 3px; }
.pw-chk { display: flex; gap: 6px; font-size: 12px; line-height: 1.55; color: var(--pw-muted); }
.pw-chk i { color: color-mix(in srgb, var(--a) 58%, var(--pw-text)); font-style: normal; flex: none; }
.pw-ev { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; line-height: 1.6; color: var(--pw-text); overflow-wrap: anywhere; white-space: pre-wrap; }
.pw-ev.is-empty { font-family: inherit; font-size: 12px; line-height: 1.55; color: var(--pw-muted); }
.pw-nextline { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 2px 0 29px; font-size: 12px; color: var(--pw-muted); }
.pw-nextline b { color: var(--pw-muted); font-weight: 500; }
.pw-nextline span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pw-attn { margin-top: 8px; background: rgba(215,128,114,.07); border: 1px solid rgba(215,128,114,.26); border-left: 2px solid #D78072; border-radius: 8px; padding: 8px 9px; }
.pw-card > .pw-attn { margin-left: 29px; }
.pw-attn-amber { background: rgba(199,170,112,.07); border-color: rgba(199,170,112,.28); border-left-color: #C7AA70; }
.pw-attn-k { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8px; letter-spacing: .11em; color: #F0B3A8; text-transform: uppercase; margin-bottom: 3px; }
.pw-deck .pw-attn-k { font-size: 10px; color: var(--pw-error); }
.pw-attn-amber .pw-attn-k { color: #EAD3A0; }
.pw-deck .pw-attn-amber .pw-attn-k { color: var(--pw-warn); }
.pw-attn-d { color: #C6CFDA; font-size: 10px; line-height: 1.55; overflow-wrap: anywhere; }
.pw-deck .pw-attn-d { color: var(--pw-text); font-size: 12px; }
.pw-attn-muted { color: #8B96A5; font-size: 9.5px; line-height: 1.5; margin-top: 4px; }
.pw-deck .pw-attn-muted { color: var(--pw-muted); font-size: 12px; }
.pw-actions { display: flex; gap: 6px; margin: 8px 0 0 29px; flex-wrap: wrap; }
.pw-handoff { display: block; }
.pw-handoff textarea { display: block; width: 100%; margin-top: 4px; padding: 7px 9px; border: 1px solid var(--pw-border-strong); border-radius: 8px; background: var(--pw-inset); color: var(--pw-text); font: inherit; resize: vertical; }
.pw-action-form { margin-top: 8px; font-size: 12px; line-height: 1.5; }
.pw-confirm { display: flex; align-items: flex-start; gap: 6px; margin-top: 8px; color: var(--pw-text); }
.pw-confirm input { margin: 2px 0 0; accent-color: var(--a); }
.pw-action-error { color: var(--pw-text); }
.pw-deck-notice { flex: 0 0 auto; padding: 6px 12px; color: var(--pw-text); font-size: 12px; border-bottom: 1px solid var(--pw-border); }
.pw-stale-line { font-size: 12px; line-height: 1.55; color: var(--pw-muted); }
.pw-stale-line b { color: var(--pw-warn); font-weight: 600; }
.pw-card > .pw-stale { margin: 8px 0 0 29px; }
.pw-stale-box { margin-top: 7px; margin-left: 0; background: var(--pw-inset); border: 1px solid rgba(199,170,112,.24); border-radius: 8px; padding: 7px 9px; font-size: 12px; line-height: 1.5; color: var(--pw-warn); }
.pw-skipnote { font-size: 12px; line-height: 1.55; color: var(--pw-muted); }
.pw-skipnote b { color: var(--pw-text); font-weight: 600; }
.pw-foot { display: flex; gap: 7px; padding: 10px var(--pw-gutter) 12px; border-top: 1px solid var(--pw-border); font-size: 10px; line-height: 1.5; color: var(--pw-muted); }
.pw-body > .pw-foot { margin: auto calc(-1 * var(--pw-body-pad)) calc(-1 * var(--pw-body-pad)); }
.pw-finfo { width: 12px; height: 12px; border-radius: 50%; border: 1px solid var(--pw-border-strong); display: grid; place-items: center; font-size: 8px; line-height: 1; color: var(--pw-muted); flex: none; margin-top: 1px; font-family: Georgia, serif; }
.pw-empty { padding: 10px; border: 1px dashed var(--pw-border-strong); border-radius: 10px; font-size: 12px; line-height: 1.55; color: var(--pw-muted); text-align: center; }
.pw-error { padding: 10px; border: 1px solid rgba(215,128,114,.3); border-radius: 10px; font-size: 12px; line-height: 1.5; color: var(--pw-error); }

.pw-lens { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.pw-sumbox { background: var(--pw-inset); border: 1px solid var(--pw-border); border-radius: 12px; padding: 10px 11px; }
.pw-skills-sum { padding: 9px 11px; }
.pw-sumtop, .pw-sumrow { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.pw-sumrow { margin-bottom: 0; }
.pw-sumtop b, .pw-sumrow b { font-size: 13px; font-weight: 600; color: var(--pw-text); }
.pw-sumtop span, .pw-sumrow span { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); text-align: right; }
.pw-sumd { font-size: 12px; line-height: 1.55; color: var(--pw-muted); margin-top: 3px; }
.pw-ledger-meta { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); margin-top: 5px; }
.pw-sig { border: 1px solid var(--pw-border); background: var(--pw-card); border-radius: 12px; padding: 10px 11px; }
.pw-sig-bug { border-color: rgba(215,128,114,.3); }
.pw-sig-q { border-color: rgba(130,168,194,.28); }
.pw-sig-ok { border-color: rgba(133,173,146,.26); }
.pw-sig-k { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; letter-spacing: .12em; text-transform: uppercase; margin-bottom: 4px; }
.pw-sig-bug .pw-sig-k { color: var(--pw-error); }
.pw-sig-q .pw-sig-k { color: color-mix(in srgb, #9FC3DC 58%, var(--pw-text)); }
.pw-sig-ok .pw-sig-k { color: var(--pw-ok); }
.pw-sig-title { font-size: 13px; font-weight: 600; letter-spacing: -.005em; color: var(--pw-text); }
.pw-sig-p { margin: 4px 0 0; font-size: 12px; line-height: 1.55; color: var(--pw-muted); overflow-wrap: anywhere; }
.pw-sig-f { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px; padding-top: 7px; border-top: 1px solid var(--pw-border); font-size: 10px; color: var(--pw-muted); }
.pw-sig-f b { font-weight: 500; color: var(--pw-muted); }
.pw-red { color: var(--pw-error); }
.pw-grn { color: var(--pw-ok); }
.pw-blue { color: color-mix(in srgb, #9FC3DC 58%, var(--pw-text)); }
.pw-grow { display: flex; gap: 9px; border: 1px solid var(--pw-border); background: var(--pw-card); border-radius: 10px; padding: 8px 10px; }
.pw-gnum { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pc, var(--pw-muted)); width: 18px; flex: none; padding-top: 1px; }
.pw-gbody { flex: 1; min-width: 0; }
.pw-ghead { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pw-gtitle { font-size: 13px; font-weight: 600; color: var(--pw-text); line-height: 1.35; }
.pw-gscope { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); white-space: nowrap; }
.pw-gdesc { font-size: 12px; line-height: 1.5; color: var(--pw-muted); margin-top: 2px; }
.pw-gskill { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: color-mix(in srgb, var(--a) 58%, var(--pw-text)); margin-top: 3px; display: block; overflow-wrap: anywhere; }
.pw-note { border: 1px dashed var(--pw-border-strong); border-radius: 10px; padding: 8px 10px; font-size: 12px; line-height: 1.55; color: var(--pw-muted); }
.pw-note b { color: var(--pw-text); font-weight: 600; }
.pw-doc { border: 1px solid var(--pw-border); background: var(--pw-card); border-radius: 12px; padding: 10px 11px; }
.pw-doc-path { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: color-mix(in srgb, #D9966B 58%, var(--pw-text)); letter-spacing: .01em; display: flex; align-items: center; gap: 6px; }
.pw-doc-path span { margin-left: auto; color: var(--pw-muted); font-size: 10px; letter-spacing: .08em; text-transform: uppercase; }
.pw-doc-t { font-size: 13px; font-weight: 600; color: var(--pw-text); margin-top: 5px; letter-spacing: -.005em; }
.pw-doc-b { font-size: 12px; line-height: 1.55; color: var(--pw-muted); margin-top: 3px; overflow-wrap: anywhere; }
.pw-doc-f { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 8px; padding-top: 7px; border-top: 1px solid var(--pw-border); font-size: 10px; color: var(--pw-muted); }
.pw-doc-f b { font-weight: 500; color: var(--pw-muted); }
.pw-live { color: color-mix(in srgb, #D9966B 58%, var(--pw-text)); }
.pw-led { border: 1px solid var(--pw-border); background: var(--pw-card); border-radius: 12px; padding: 10px 11px; }
.pw-led-miss { border-color: rgba(215,128,114,.36); background: color-mix(in srgb, var(--pw-error) 5%, var(--pw-card)); }
.pw-led-ok { border-color: rgba(133,173,146,.24); }
.pw-led-top { display: flex; align-items: center; gap: 6px; }
.pw-led-k { display: inline-flex; align-items: center; gap: 5px; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; letter-spacing: .12em; text-transform: uppercase; color: var(--pw-ok); }
.pw-led-k i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex: none; }
.pw-led-miss .pw-led-k { color: var(--pw-error); }
.pw-led-right { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); letter-spacing: .06em; }
.pw-led-t { font-size: 13px; font-weight: 600; color: var(--pw-text); margin-top: 5px; letter-spacing: -.005em; }
.pw-lout { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; line-height: 1.6; color: var(--pw-text); margin-top: 6px; background: var(--pw-inset); border: 1px solid var(--pw-border); border-radius: 8px; padding: 7px 9px; white-space: pre-wrap; overflow-wrap: anywhere; }
.pw-led-miss .pw-lout { border-color: rgba(215,128,114,.24); color: var(--pw-error); }
.pw-lnote { font-size: 12px; line-height: 1.55; color: var(--pw-muted); margin-top: 6px; overflow-wrap: anywhere; }
.pw-led-miss .pw-lnote { color: var(--pw-warn); }

.pw-skills { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pw-grp { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.pw-grp-extra { margin-top: 4px; }
.pw-gh { display: flex; align-items: center; gap: 6px; margin: 1px 2px 0; }
.pw-gh i { width: 6px; height: 6px; border-radius: 50%; background: var(--pc); flex: none; }
.pw-gh b { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 500; letter-spacing: .11em; text-transform: uppercase; color: color-mix(in srgb, var(--pc) 58%, var(--pw-text)); }
.pw-gh span { font-size: 10px; color: var(--pw-muted); }
.pw-gh em { margin-left: auto; font-style: normal; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); white-space: nowrap; }
.pw-srow { border: 1px solid var(--pw-border); background: var(--pw-card); border-radius: 8px; min-width: 0; }
.pw-srow-toggle { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 28px; padding: 3px 9px; border: 0; border-radius: 8px; background: transparent; color: inherit; text-align: left; cursor: pointer; }
.pw-srow-toggle:focus-visible { outline: 2px solid var(--a); outline-offset: -2px; }
.pw-srow-chevron { color: var(--pw-muted); font-size: 15px; line-height: 1; flex: none; }
.pw-srow-detail { padding: 0 9px 8px 22px; color: var(--pw-muted); font-size: 12px; line-height: 1.5; }
.pw-srow-line { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pw-srow-detail > div + div { margin-top: 3px; }
.pw-srow-detail b { color: var(--pw-text); font-weight: 600; }
.pw-skills-all { margin-top: 8px; }
.pw-srow-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--pc); flex: none; }
.pw-srow-extra .pw-srow-dot { background: #4A5563; }
.pw-sn { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-text); letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.pw-tag { margin-left: auto; font-size: 10px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; flex: none; padding: 1px 5px; border-radius: 4px; }
.pw-tag-route { color: color-mix(in srgb, var(--pc) 58%, var(--pw-text)); background: color-mix(in srgb, var(--pc) 10%, var(--pw-card)); border: 1px solid color-mix(in srgb, var(--pc) 28%, var(--pw-border-strong)); }
.pw-tag-extra { color: var(--pw-muted); background: var(--pw-card); border: 1px solid var(--pw-border-strong); }

.pw-hist { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.pw-hhead { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.pw-hhead b { font-size: 13px; font-weight: 600; color: var(--pw-text); }
.pw-hhead span { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); }
.pw-filters { display: flex; flex-direction: column; gap: 5px; padding-bottom: 9px; border-bottom: 1px solid var(--pw-border); }
.pw-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.pw-chip { min-height: 24px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--pw-border-strong); background: var(--pw-card); font-size: 12px; color: var(--pw-muted); display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; cursor: pointer; }
.pw-chip i { width: 5px; height: 5px; border-radius: 50%; font-style: normal; }
.pw-chip.is-on { background: rgba(143,176,216,.14); border-color: rgba(143,176,216,.46); color: var(--pw-text); font-weight: 600; }
.pw-history-scroll { overflow-y: auto; overscroll-behavior: contain; padding-right: 3px; scrollbar-width: thin; scrollbar-color: var(--pw-border-strong) transparent; }
.pw-history-scroll::-webkit-scrollbar { width: 6px; }
.pw-history-scroll::-webkit-scrollbar-thumb { background: var(--pw-border-strong); border-radius: 3px; }
.pw-tl { --pw-event-gap: 7px; --pw-marker-center: 17px; display: flex; flex-direction: column; gap: var(--pw-event-gap); }
.pw-titem { display: flex; gap: 4px; min-width: 0; }
.pw-trail { position: relative; width: 12px; flex: none; display: flex; flex-direction: column; align-items: center; padding-top: calc(var(--pw-marker-center) - 3px); }
.pw-tdot { position: relative; z-index: 1; width: 6px; height: 6px; border-radius: 50%; background: var(--c); flex: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 18%, transparent); }
.pw-tdot.pw-dot-blocked { background: #D78072; }
.pw-tdot.pw-dot-approval { background: #C7AA70; }
.pw-tdot.pw-dot-done { background: #85AD92; }
.pw-tdot.pw-dot-evidence { background: #A499C4; }
.pw-tline { display: none; position: absolute; top: var(--pw-marker-center); bottom: calc(0px - var(--pw-event-gap) - var(--pw-marker-center)); left: 50%; width: 1px; transform: translateX(-50%); background: var(--pw-border); }
.pw-titem:has(+ .pw-titem) .pw-tline { display: block; }
.pw-tcard { flex: 1; min-width: 0; border: 1px solid var(--pw-border); background: var(--pw-card); border-radius: 10px; padding: 7px 10px 8px; }
.pw-thead { display: flex; align-items: center; gap: 6px; min-height: 18px; font-size: 10px; line-height: 1.3; color: var(--pw-muted); }
.pw-bt { display: inline-flex; align-items: center; gap: 4px; color: color-mix(in srgb, var(--c) 58%, var(--pw-text)); font-weight: 600; font-size: 12px; }
.pw-bt i { width: 5px; height: 5px; border-radius: 50%; background: var(--c); }
.pw-ty { display: inline-flex; align-items: center; min-height: 18px; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--pw-border-strong); background: var(--pw-card); font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; letter-spacing: .05em; color: var(--pw-muted); font-weight: 500; white-space: nowrap; }
.pw-ty[data-tone="done"], .pw-ty[data-tone="approved"] { color: var(--pw-ok); background: rgba(133,173,146,.1); border-color: rgba(133,173,146,.26); }
.pw-ty[data-tone="blocked"] { color: var(--pw-error); background: rgba(215,128,114,.12); border-color: rgba(215,128,114,.3); }
.pw-ty[data-tone="approval"] { color: var(--pw-warn); background: rgba(199,170,112,.11); border-color: rgba(199,170,112,.28); }
.pw-ty[data-tone="evidence"] { color: color-mix(in srgb, #C4B5E8 58%, var(--pw-text)); background: rgba(163,113,247,.1); border-color: rgba(163,113,247,.26); }
.pw-tm { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); }
.pw-ttl { font-size: 13px; font-weight: 600; color: var(--pw-text); margin-top: 4px; letter-spacing: -.005em; overflow-wrap: anywhere; }
.pw-tnote { font-size: 12px; line-height: 1.5; color: var(--pw-muted); margin-top: 2px; overflow-wrap: anywhere; }
.pw-tev { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; line-height: 1.55; color: var(--pw-text); background: var(--pw-inset); border: 1px solid var(--pw-border); border-radius: 6px; padding: 5px 7px; margin-top: 6px; overflow-wrap: anywhere; }
.pw-sw { border: 1px solid rgba(143,176,216,.34); background: var(--pw-card); border-radius: 10px; padding: 7px 9px 8px; margin: 1px 0; }
.pw-swtop { display: flex; align-items: center; gap: 7px; }
.pw-swline { flex: 1; height: 1px; background: var(--pw-border); }
.pw-swtle { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; letter-spacing: .14em; color: color-mix(in srgb, #8FB0D8 58%, var(--pw-text)); }
.pw-swmain { display: flex; align-items: baseline; gap: 6px; font-size: 12px; color: var(--pw-text); margin-top: 5px; }
.pw-swmain b { color: color-mix(in srgb, var(--to) 58%, var(--pw-text)); font-weight: 600; font-size: 13px; }
.pw-swtime { margin-left: auto; font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; color: var(--pw-muted); flex: none; }
.pw-swsub { font-size: 10px; line-height: 1.5; color: var(--pw-muted); margin-top: 2px; overflow-wrap: anywhere; }
.pw-hfoot { display: flex; justify-content: space-between; align-items: center; padding-top: 9px; border-top: 1px solid var(--pw-border); font-size: 10px; color: var(--pw-muted); }
.pw-hfoot b { font-family: "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 500; color: var(--pw-muted); }

.pw-deck .pw-toolbtn { min-height: 26px; height: auto; color: var(--pw-text); background: var(--pw-inset); border-color: var(--pw-border-strong); font-size: 11px; }
.pw-deck .pw-toolbtn:hover { background: var(--pw-card); }
.pw-deck .pw-toolbtn.pw-pri { background: color-mix(in srgb, var(--a) 18%, var(--pw-card)); border-color: color-mix(in srgb, var(--a) 44%, var(--pw-border-strong)); }
.pw-toolbtn:disabled { cursor: default; opacity: .55; }
.pw-toolbtn:focus-visible, .pw-action-form :is(textarea, input):focus-visible { outline: 2px solid var(--a); outline-offset: 2px; }
.pw-action-form .pw-actions, .pw-attn .pw-actions { margin-inline-start: 0; }
.pw-language-settings { display: grid; gap: 16px; max-width: 520px; margin: 0 auto; width: 100%; }
.pw-language-title { margin: 0; color: var(--pw-text); font-size: 15px; font-weight: 600; }
.pw-language-field { display: grid; gap: 6px; }
.pw-language-label { color: var(--pw-text); font-size: 12px; font-weight: 600; }
.pw-language-select { width: 100%; min-height: 38px; border: 1px solid var(--pw-border-strong); border-radius: 8px; padding: 7px 10px; background: var(--pw-inset); color: var(--pw-text); font: inherit; }
.pw-language-select:focus-visible { outline: 2px solid var(--a); outline-offset: 2px; }
.pw-language-help { color: var(--pw-muted); font-size: 11px; line-height: 1.5; }

@container pathway-deck (min-width: 500px) {
  .pw-deck-head, .pw-body { --pw-gutter: 20px; }
  .pw-body { --pw-body-pad: 16px; }
}
@container pathway-deck (max-width: 340px) {
  .pw-deck-head, .pw-body { --pw-gutter: 12px; }
  .pw-body { --pw-body-pad: 8px; }
  .pw-deck .pw-tabs { column-gap: 12px; }
  .pw-card-top { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; }
  .pw-card-top .pw-pill { grid-column: 2; margin-left: 0; justify-self: start; }
  .pw-nextline, .pw-sumtop, .pw-sumrow, .pw-ghead, .pw-doc-path, .pw-led-top, .pw-gh, .pw-thead, .pw-swmain { flex-wrap: wrap; }
}

@media (max-width: 520px) {
  .pw-pop-hint { display: none; }
  .pw-opt-kind { display: none; }
  .pw-opt-desc, .pw-opt-flow, .pw-opt-stats { margin-left: 0; }
  .pw-opt-flow { gap: 3px; }
  .pw-opt-node { font-size: 8.5px; padding: 2px 4px; gap: 3px; }
  .pw-opt-link { min-width: 2px; }
}
@media (max-width: 430px) {
  .pw-cap { gap: 6px; padding: 0 8px; font-size: 10.5px; }
  .pw-cseg { gap: 2px; margin-left: 0; }
  .pw-cseg i { width: 8px; }
  .pw-cwhy { max-width: 96px; }
  .pw-ctitle { max-width: 118px; }
}
@media (max-width: 372px) {
  .pw-cwhy { display: none; }
  .pw-cseg { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .pw-trigger, .pw-opt, .pw-cap, .pw-toolbtn, .pw-chip { transition: none; }
}
`;

      function Styles() {
        return h("style", null, CSS);
      }

      function decorate(Component) {
        return function PathwayStyled(props) {
          return h(React.Fragment, null, h(Styles), h(Component, props));
        };
      }

      const StyledPicker = decorate(PathwayPickerButton);
      const StyledDock = decorate(PathwayDock);
      const StyledDeck = decorate(PathwayDeck);
      const DECK_TITLES = { addy: "Addy deck", superpowers: "Superpowers deck", matt: "Matt deck", pstack: "PStack deck", emil: "Emil deck" };
      const DECK_DESCRIPTIONS = {
        addy: "Addy Osmani release pipeline: flow, signals, skills, and shared history.",
        superpowers: "Superpowers delivery route: flow, guide, skills, and shared history.",
        matt: "Matt Pocock skill chain: main flow, field guide, skills, and shared history.",
        pstack: "pstack runbook: flow, proof evidence, skills, and shared history.",
        emil: "Emil Kowalski design engineering route: flow, guide, skills, and shared history."
      };

      const inject = ["remote", "slots", "locale"];

      async function apply(ctx) {
        const disposeRemote = await ctx.remote.$mount(pathwayClientRemote);
        let pathwayRemote;
        let locale;
         let sidebarRight;
         let sessions;
         let uiSession;
        ctx.inject(["remote.pathway"], (scope) => {
          pathwayRemote = scope.remote.pathway;
          return () => { pathwayRemote = undefined; };
        });
        ctx.inject(["locale"], (scope) => {
          locale = scope.locale;
          return () => { locale = undefined; };
        });
        ctx.inject(["sidebarRight"], (scope) => {
          sidebarRight = scope.sidebarRight;
          return () => { sidebarRight = undefined; };
        });
         ctx.inject(["sessions"], (scope) => {
          sessions = scope.sessions;
          return () => { sessions = undefined; };
         });
         ctx.inject(["uiSession"], (scope) => {
           uiSession = scope.uiSession;
           return () => { uiSession = undefined; };
         });
        const appendDraft = (sessionId, message) => {
          const binding = sessions?.binding(sessionId);
          const sessionScope = sessions?.scope(sessionId);
          const input = sessionScope?.get("conversation")?.input;
          if (!binding || !input?.requestDraftInitialization) return "unavailable";
          try {
            if (input.requestDraftInitialization(binding, { prompt: message, whenDraftExists: "append" }) !== "applied") return "unavailable";
          } catch {
            return "unavailable";
          }
          input.for(sessionScope).focus();
          return "drafted";
        };
        const tabsFor = (sessionId, kind) => {
          const tabs = sidebarRight?.openTabs?.getSnapshot?.() ?? [];
          return tabs.filter((tab) => tab.sessionId === sessionId && (kind === undefined ? Object.values(DECK_KINDS).includes(tab.kind) : tab.kind === kind));
        };
        const closeDecks = (sessionId) => {
          if (!sidebarRight) return;
          for (const tab of tabsFor(sessionId)) sidebarRight.closeIn(sessionId, tab.tabId);
        };
        const syncDeck = (sessionId, wanted, bundleId) => {
          if (!sidebarRight) return;
          const kind = bundleId ? DECK_KINDS[bundleId] : null;
          for (const tab of tabsFor(sessionId)) {
            if (!wanted || tab.kind !== kind) sidebarRight.closeIn(sessionId, tab.tabId);
          }
          if (wanted && kind) {
            sidebarRight.openTabIn(sessionId, kind);
            const tab = tabsFor(sessionId, kind)[0];
            if (tab) sidebarRight.focus(tab.tabId);
            const title = DECK_TITLES[bundleId];
            requestAnimationFrame(() => {
              const target = Array.from(document.querySelectorAll('[role="tab"]')).find((node) => node.textContent?.includes(title));
              if (target instanceof HTMLElement) target.click();
            });
          }
        };
        const readPathway = async (sessionId) => {
          if (pathwayRemote === undefined) throw new Error("Pathway service is not ready yet.");
          const result = await pathwayRemote.status(sessionId);
          if (!result.ok) throw result.error;
          return result.value;
        };
         const selectPathway = async (sessionId, creators) => {
          if (pathwayRemote === undefined) throw new Error("Pathway service is not ready yet.");
          const result = await pathwayRemote.select(sessionId, creators);
          if (!result.ok) throw result.error;
          syncDeck(sessionId, result.value.route !== null, result.value.route?.id ?? null);
           return result.value;
         };
          const stageAction = async (sessionId, decision) => {
            if (!pathwayRemote?.stageAction) throw new Error("Pathway stage actions are unavailable. Reload the updated Pathway host and try again.");
            const result = await pathwayRemote.stageAction(sessionId, decision);
            if (!result.ok) throw result.error;
            return result.value;
          };
          const setLanguagePreferences = async (preferences) => {
            if (!pathwayRemote?.setLanguagePreferences) throw new Error("Pathway language settings are unavailable. Reload the updated Pathway host and try again.");
            const result = await pathwayRemote.setLanguagePreferences(preferences);
            if (!result.ok) throw result.error;
            return result.value;
          };
          const syncDshLocale = async (activeLocale) => {
            if (!pathwayRemote?.syncDshLocale) throw new Error("Pathway language sync is unavailable. Reload the updated Pathway host and try again.");
            const result = await pathwayRemote.syncDshLocale(activeLocale);
            if (!result.ok) throw result.error;
            return result.value;
          };
         const pendingInteractions = () => uiSession?.pendingInteractions;
        const pickerProps = (sessionId) => ({
          sessionId,
          readPathway: () => readPathway(sessionId),
          selectPathway: (creators) => selectPathway(sessionId, creators),
          locale
        });
         const dockProps = (sessionId) => ({
          sessionId,
           readPathway: () => readPathway(sessionId),
            syncDeck: (wanted, bundleId) => syncDeck(sessionId, wanted, bundleId),
            pendingInteractions,
            locale
         });
        const deckProps = (sessionId, kind) => ({
          sessionId,
          kind,
          readPathway: () => readPathway(sessionId),
          closeDeck: () => closeDecks(sessionId),
           appendDraft: (message) => appendDraft(sessionId, message),
           stageAction: (decision) => stageAction(sessionId, decision),
           locale,
           setLanguagePreferences,
           syncDshLocale,
           pendingInteractions
        });
        for (const id of CREATOR_IDS) {
          const kind = DECK_KINDS[id];
          ctx.inject(["sidebarRightTabs"], (scope) => {
            scope.effect(() => scope.sidebarRightTabs.register({
              id: kind,
              kind,
              title: () => DECK_TITLES[id],
              guide: [{ id: `open-${id}`, order: 60 + CREATOR_IDS.indexOf(id), title: () => DECK_TITLES[id], description: () => DECK_DESCRIPTIONS[id] }]
            }), `dsh-pathway.${id}.deck-tab`);
          });
          ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
            name: "sidebar.right.pane.tab",
            key: kind,
            inject: (sessionId) => deckProps(sessionId, kind)
          }, StyledDeck));
        }
        ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
          name: "conversation.input.dock",
          id: "dsh-pathway-deck",
          order: 40,
          inject: (sessionId) => dockProps(sessionId)
        }, StyledDock));
        ctx.slots.inject("conversation.input.left", () => ctx.slots.register({
          name: "conversation.input.left",
          id: "dsh-pathway-picker",
          order: 10,
          inject: (sessionId) => pickerProps(sessionId)
        }, StyledPicker));
        ctx.inject(["shortcuts"], (scope) => ctx.effect(() => scope.shortcuts.register({
          id: "dsh-pathway.open",
          label: () => "Pathway: pick a workflow",
          aliases: ["pathway", "workflow", "creator workflow"],
          defaults: {},
          run: () => {
            const button = document.querySelector(".pw-trigger");
            if (button) button.click();
          }
        }), "dsh-pathway.shortcut"));
        ctx.effect(() => () => { disposeRemote?.(); }, "dsh-pathway.remote");
        registeredStylesheets = {};
      }

      module.exports = { apply, inject };
      return module.exports;
    }
  });
})();
