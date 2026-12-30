const keys = [
  "How this route works", "stages", "skills", "Off the route.", "Project field guide", "document", "documents",
  "Shared vocabulary", "Updated at Grill", "Source of truth", "Scope and success", "Approved at Spec", "Linked to Spec",
  "Ticket set", "Cut at Tickets", "Read by Implement", "Review record", "Reviewed at Review", "Read by Ship",
  "Recorded without extra notes.", "Stage", "Needs recheck", "Updated by changes.", "How this route judges craft",
  "Hierarchy", "Direction · Build", "States", "Build", "Motion", "Stress", "Restraint", "Polish", "Accessibility", "Every stage", "Hard stops.",
  "Addy Osmani release pipeline: flow, signals, skills, and shared history.",
  "Superpowers delivery route: flow, guide, skills, and shared history.",
  "Matt Pocock skill chain: main flow, field guide, skills, and shared history.",
  "pstack runbook: flow, proof evidence, skills, and shared history.",
  "Emil Kowalski design engineering route: flow, guide, skills, and shared history."
];

const translations = {
  en: [...keys],
  id: [
    "Cara kerja alur ini", "tahap", "skill", "Di luar alur.", "Panduan proyek", "dokumen", "dokumen",
    "Kosakata bersama", "Diperbarui saat Wawancara", "Sumber acuan", "Lingkup dan keberhasilan", "Disetujui saat Spesifikasi", "Tertaut ke Spesifikasi",
    "Daftar tiket", "Dibuat saat Tiket", "Dibaca saat Implementasi", "Catatan tinjauan", "Ditinjau saat Tinjauan", "Dibaca saat Retrospektif",
    "Dicatat tanpa catatan tambahan.", "Tahap", "Perlu diperiksa ulang", "Diperbarui saat ada perubahan.", "Cara alur ini menilai kualitas",
    "Hierarki", "Arah · Pengembangan", "Keadaan", "Pengembangan", "Gerak", "Uji ketahanan", "Kesederhanaan", "Penyempurnaan", "Aksesibilitas", "Setiap tahap", "Batas mutlak.",
    "Pipeline rilis Addy Osmani: alur, sinyal, skill, dan riwayat bersama.",
    "Alur pengiriman Superpowers: alur, panduan, skill, dan riwayat bersama.",
    "Rangkaian skill Matt Pocock: alur utama, panduan proyek, skill, dan riwayat bersama.",
    "Runbook pstack: alur, bukti, skill, dan riwayat bersama.",
    "Alur rekayasa desain Emil Kowalski: alur, panduan, skill, dan riwayat bersama."
  ],
  jp: [
    "このルートの仕組み", "ステージ", "スキル", "ルート外。", "プロジェクトガイド", "文書", "文書",
    "共通の用語", "質問で更新", "信頼できる情報源", "範囲と成功の基準", "仕様で承認", "仕様にリンク",
    "チケット一覧", "チケットで作成", "実装で参照", "レビュー記録", "レビューで確認済み", "振り返りで参照",
    "追加のメモなしで記録されました。", "ステージ", "再確認が必要", "変更に合わせて更新。", "このルートの品質評価",
    "階層", "方向性 · 実装", "状態", "実装", "モーション", "耐性テスト", "抑制", "仕上げ", "アクセシビリティ", "すべてのステージ", "必須の制約。",
    "Addy Osmani のリリース工程。フロー、シグナル、スキル、共有履歴。",
    "Superpowers の作業ルート。フロー、ガイド、スキル、共有履歴。",
    "Matt Pocock のスキル連携。メインフロー、実践ガイド、スキル、共有履歴。",
    "pstack のランブック。フロー、検証の証拠、スキル、共有履歴。",
    "Emil Kowalski のデザインエンジニアリングルート。フロー、ガイド、スキル、共有履歴。"
  ],
  kr: [
    "이 경로의 작동 방식", "단계", "스킬", "경로 밖에서.", "프로젝트 실무 가이드", "문서", "문서",
    "공통 용어", "질문에서 업데이트", "기준 문서", "범위와 성공 기준", "명세에서 승인", "명세에 연결됨",
    "티켓 모음", "티켓에서 작성", "구현에서 참조", "리뷰 기록", "리뷰에서 검토", "회고에서 참조",
    "추가 메모 없이 기록됨.", "단계", "재확인 필요", "변경 시 업데이트.", "이 경로의 완성도 평가 기준",
    "계층", "방향 · 구축", "상태", "구축", "모션", "스트레스 테스트", "절제", "개선", "접근성", "모든 단계", "필수 제약.",
    "Addy Osmani 릴리스 파이프라인. 흐름, 신호, 스킬, 공유 기록.",
    "Superpowers 작업 경로. 흐름, 가이드, 스킬, 공유 기록.",
    "Matt Pocock 스킬 체인. 주요 흐름, 실무 가이드, 스킬, 공유 기록.",
    "pstack 런북. 흐름, 검증 근거, 스킬, 공유 기록.",
    "Emil Kowalski 디자인 엔지니어링 경로. 흐름, 가이드, 스킬, 공유 기록."
  ],
  cn: [
    "此流程的工作方式", "个阶段", "项技能", "流程之外。", "项目实践指南", "份文档", "份文档",
    "共同术语", "在追问时更新", "权威依据", "范围与成功标准", "在规格阶段批准", "关联到规格",
    "工单集合", "在工单阶段创建", "由实现阶段读取", "审查记录", "在审查阶段确认", "由回顾阶段读取",
    "已记录，无附加备注。", "阶段", "需要重新检查", "随变更更新。", "此流程如何评判质量",
    "层级", "方向 · 构建", "状态", "构建", "动效", "压力测试", "克制", "打磨", "无障碍", "每个阶段", "硬性限制。",
    "Addy Osmani 发布流程：流程、信号、技能和共享历史。",
    "Superpowers 交付流程：流程、指南、技能和共享历史。",
    "Matt Pocock 技能链：主流程、实践指南、技能和共享历史。",
    "pstack 运行手册：流程、验证证据、技能和共享历史。",
    "Emil Kowalski 设计工程流程：流程、指南、技能和共享历史。"
  ],
  es: [
    "Cómo funciona esta ruta", "etapas", "habilidades", "Fuera de la ruta.", "Guía práctica del proyecto", "documento", "documentos",
    "Vocabulario compartido", "Actualizado en la entrevista", "Fuente de referencia", "Alcance y criterios de éxito", "Aprobado en la especificación", "Vinculado a la especificación",
    "Conjunto de tareas", "Creado en la fase de tareas", "Consultado al implementar", "Registro de revisión", "Revisado en la revisión", "Consultado en la retrospectiva",
    "Registrado sin notas adicionales.", "Etapa", "Requiere revisión", "Se actualiza con los cambios.", "Cómo evalúa esta ruta la calidad",
    "Jerarquía", "Dirección · Construcción", "Estados", "Construcción", "Movimiento", "Pruebas extremas", "Contención", "Pulido", "Accesibilidad", "Cada etapa", "Límites obligatorios.",
    "Proceso de lanzamiento de Addy Osmani: flujo, señales, habilidades e historial compartido.",
    "Ruta de entrega de Superpowers: flujo, guía, habilidades e historial compartido.",
    "Cadena de habilidades de Matt Pocock: flujo principal, guía práctica, habilidades e historial compartido.",
    "Manual de pstack: flujo, pruebas, habilidades e historial compartido.",
    "Ruta de ingeniería de diseño de Emil Kowalski: flujo, guía, habilidades e historial compartido."
  ],
  fr: [
    "Fonctionnement de ce parcours", "étapes", "compétences", "Hors du parcours.", "Guide pratique du projet", "document", "documents",
    "Vocabulaire commun", "Mis à jour lors de l’entretien", "Source de référence", "Périmètre et critères de réussite", "Approuvé avec la spécification", "Lié à la spécification",
    "Ensemble de tickets", "Créé lors du découpage des tâches", "Lu lors de l’implémentation", "Compte rendu de revue", "Examiné lors de la revue", "Lu lors de la rétrospective",
    "Enregistré sans note supplémentaire.", "Étape", "Vérification requise", "Mis à jour lors des changements.", "Comment ce parcours évalue la qualité",
    "Hiérarchie", "Direction · Construction", "États", "Construction", "Animation", "Tests de résistance", "Sobriété", "Finitions", "Accessibilité", "Chaque étape", "Contraintes impératives.",
    "Processus de publication d’Addy Osmani : flux, signaux, compétences et historique partagé.",
    "Parcours de livraison Superpowers : flux, guide, compétences et historique partagé.",
    "Chaîne de compétences de Matt Pocock : flux principal, guide pratique, compétences et historique partagé.",
    "Guide opérationnel pstack : flux, preuves, compétences et historique partagé.",
    "Parcours d’ingénierie du design d’Emil Kowalski : flux, guide, compétences et historique partagé."
  ],
  ru: [
    "Как работает этот маршрут", "этапов", "навыков", "Вне маршрута.", "Практическое руководство проекта", "документ", "документов",
    "Общий словарь", "Обновлено на этапе интервью", "Основной источник", "Объём и критерии успеха", "Одобрено на этапе спецификации", "Связано со спецификацией",
    "Набор задач", "Создано на этапе задач", "Используется на этапе реализации", "Запись ревью", "Проверено на этапе ревью", "Используется на этапе ретроспективы",
    "Записано без дополнительных заметок.", "Этап", "Требуется повторная проверка", "Обновляется при изменениях.", "Как маршрут оценивает качество",
    "Иерархия", "Направление · Реализация", "Состояния", "Реализация", "Анимация", "Стресс-тест", "Сдержанность", "Шлифовка", "Доступность", "Каждый этап", "Обязательные ограничения.",
    "Процесс выпуска Addy Osmani: поток, сигналы, навыки и общая история.",
    "Маршрут поставки Superpowers: поток, руководство, навыки и общая история.",
    "Цепочка навыков Matt Pocock: основной поток, практическое руководство, навыки и общая история.",
    "Руководство pstack: поток, доказательства проверки, навыки и общая история.",
    "Маршрут дизайн-инженерии Emil Kowalski: поток, руководство, навыки и общая история."
  ]
};

const paragraphs = {
  "Each stage hands its output to the next. The stage skill does the work; the route only checks that the output and its evidence exist before moving on.": ["Setiap tahap meneruskan hasilnya ke tahap berikutnya. Skill tahap mengerjakan tugas; alur hanya memeriksa hasil dan buktinya sebelum lanjut.", "各ステージは成果を次に渡します。作業はステージのスキルが行い、ルートは次に進む前に成果と証拠の有無を確認します。", "각 단계는 결과를 다음 단계로 전달합니다. 단계의 스킬이 작업하고, 경로는 다음으로 넘어가기 전에 결과와 근거를 확인합니다.", "每个阶段将结果交给下一阶段。阶段技能执行工作，流程只在继续前检查结果及其证据是否存在。", "Cada etapa entrega su resultado a la siguiente. La habilidad realiza el trabajo y la ruta comprueba el resultado y su evidencia antes de avanzar.", "Chaque étape transmet son résultat à la suivante. La compétence effectue le travail et le parcours vérifie le résultat et sa preuve avant de continuer.", "Каждый этап передаёт результат следующему. Навык выполняет работу, а маршрут проверяет наличие результата и доказательств перед переходом."] ,
  " The other bundled skills stay available as extra tools when you name them, but they never unlock a stage on their own.": [" Skill lain dalam bundle tetap tersedia saat Anda menyebutnya, tetapi tidak membuka tahap dengan sendirinya.", " 他の同梱スキルも名前を指定すれば使えますが、それだけでステージが解除されることはありません。", " 다른 번들 스킬도 이름을 지정하면 사용할 수 있지만, 그 자체로 단계를 열지는 않습니다.", " 指定名称后仍可使用 bundle 中的其他技能，但它们不会自行解锁阶段。", " Las demás habilidades del bundle siguen disponibles al nombrarlas, pero no desbloquean etapas por sí solas.", " Les autres compétences du bundle restent disponibles si vous les nommez, mais elles ne débloquent pas une étape à elles seules.", " Остальные навыки bundle доступны по имени, но сами по себе не открывают этап."] ,
  "The Guide is a lens, not a second route. Stage state always lives in the Route tab.": ["Panduan adalah tampilan, bukan alur kedua. Status tahap selalu berada di tab Route.", "ガイドは参照画面であり、別のルートではありません。ステージの状態は常に Route タブにあります。", "가이드는 별도 경로가 아닌 참고 화면입니다. 단계 상태는 항상 Route 탭에 있습니다.", "指南只是一个视图，不是第二条流程。阶段状态始终位于 Route 标签页。", "La guía es una vista, no otra ruta. El estado de las etapas siempre está en la pestaña Route.", "Le guide est une vue, pas un second parcours. L’état des étapes se trouve toujours dans l’onglet Route.", "Руководство представляет данные, а не создаёт второй маршрут. Состояние этапов всегда находится на вкладке Route."] ,
  "Decisions stop being chat history here. Each document is created or updated by the stage that owns it, and every later stage reads it back.": ["Keputusan dicatat dalam dokumen, bukan hanya di riwayat chat. Tahap pemilik membuat atau memperbarui dokumennya, lalu tahap berikutnya membacanya.", "決定はチャット履歴だけでなく文書に記録されます。担当ステージが文書を作成または更新し、後続のステージが参照します。", "결정은 채팅 기록뿐 아니라 문서에도 남습니다. 담당 단계가 문서를 만들거나 갱신하고 이후 단계가 이를 읽습니다.", "决定会记录在文档中，而不只留在聊天记录里。负责的阶段创建或更新文档，后续阶段会读取它。", "Las decisiones quedan en documentos, no solo en el chat. La etapa responsable crea o actualiza cada documento y las posteriores lo consultan.", "Les décisions sont consignées dans des documents, pas seulement dans le chat. L’étape responsable crée ou met à jour chaque document, puis les étapes suivantes le consultent.", "Решения записываются в документы, а не остаются только в чате. Ответственный этап создаёт или обновляет документ, а последующие этапы читают его."] ,
  "No documents recorded yet. Finish a stage with evidence and the document it owns appears here.": ["Belum ada dokumen. Selesaikan tahap dengan bukti agar dokumen miliknya muncul di sini.", "文書はまだありません。証拠を添えてステージを完了すると、担当文書がここに表示されます。", "아직 기록된 문서가 없습니다. 근거와 함께 단계를 완료하면 해당 문서가 여기에 표시됩니다.", "尚无记录的文档。提供证据并完成阶段后，其负责的文档会显示在这里。", "Aún no hay documentos. Completa una etapa con evidencia y su documento aparecerá aquí.", "Aucun document enregistré. Terminez une étape avec une preuve pour afficher son document ici.", "Документов пока нет. Завершите этап с доказательствами, и его документ появится здесь."] ,
  " When CONTEXT.md changes, affected ticket evidence goes stale and the capsule shows Needs recheck.": [" Saat CONTEXT.md berubah, bukti tiket yang terdampak menjadi usang dan kapsul menampilkan Perlu diperiksa ulang.", " CONTEXT.md が変わると、影響を受けるチケットの証拠が古くなり、再確認が必要と表示されます。", " CONTEXT.md가 변경되면 영향받은 티켓의 근거가 오래된 것으로 표시되고 재확인이 필요합니다.", " CONTEXT.md 更改后，受影响工单的证据会过期，并显示需要重新检查。", " Si cambia CONTEXT.md, la evidencia de las tareas afectadas caduca y aparece el aviso de revisión.", " Si CONTEXT.md change, les preuves des tickets concernés deviennent obsolètes et une vérification est demandée.", " При изменении CONTEXT.md доказательства затронутых задач устаревают и появляется запрос повторной проверки."] ,
  "The field guide is read-only here. Editing a document happens through the stage that owns it.": ["Panduan ini hanya dapat dibaca. Edit dokumen melalui tahap pemiliknya.", "ここではガイドを閲覧するだけです。文書は担当ステージから編集します。", "여기서는 가이드를 읽기만 할 수 있습니다. 문서는 담당 단계에서 편집하세요.", "此处的实践指南为只读。请通过负责该文档的阶段进行编辑。", "La guía es de solo lectura aquí. Edita cada documento desde su etapa responsable.", "Le guide est en lecture seule ici. Modifiez chaque document depuis son étape responsable.", "Здесь руководство доступно только для чтения. Редактируйте документ через ответственный этап."] ,
  "Design engineering as checks, not mood. Each stage applies these rules and attaches the result as evidence before the next stage opens.": ["Rekayasa desain dinilai lewat pemeriksaan, bukan suasana. Setiap tahap menerapkan aturan ini dan melampirkan hasil sebagai bukti sebelum tahap berikutnya terbuka.", "デザインエンジニアリングを感覚ではなく検査で評価します。各ステージは規則を適用し、結果を証拠として添付してから次を開きます。", "디자인 엔지니어링을 감각이 아닌 검증으로 평가합니다. 각 단계는 규칙을 적용하고 결과를 근거로 첨부한 뒤 다음 단계를 엽니다.", "通过检查而非感觉评估设计工程。每个阶段应用这些规则并附上结果作为证据，然后才开放下一阶段。", "La ingeniería de diseño se evalúa con comprobaciones, no con impresiones. Cada etapa aplica estas reglas y adjunta el resultado como evidencia antes de abrir la siguiente.", "L’ingénierie du design repose sur des vérifications, pas sur des impressions. Chaque étape applique ces règles et joint le résultat comme preuve avant d’ouvrir la suivante.", "Дизайн-инженерия оценивается проверками, а не впечатлением. Каждый этап применяет правила и прикладывает результат как доказательство перед открытием следующего."] ,
  "One primary action per view. If everything is emphasized, nothing is.": ["Satu tindakan utama per tampilan. Jika semua ditekankan, tidak ada yang menonjol.", "各画面の主要操作は一つにします。すべてを強調すると、どれも目立ちません。", "화면마다 주요 동작을 하나만 둡니다. 모두 강조하면 아무것도 눈에 띄지 않습니다.", "每个视图只有一个主要操作。所有内容都被强调，就没有重点。", "Una acción principal por vista. Si todo destaca, nada destaca.", "Une action principale par vue. Si tout est mis en avant, rien ne ressort.", "Одно главное действие на экран. Если выделено всё, не выделено ничего."] ,
  "Default, hover, active, focus, disabled, loading. Every interactive surface has all six, with a visible focus ring.": ["Default, hover, aktif, fokus, nonaktif, dan memuat. Setiap elemen interaktif memiliki keenamnya dan penanda fokus yang terlihat.", "通常、ホバー、アクティブ、フォーカス、無効、読み込みの六状態を用意し、フォーカスを見えるようにします。", "기본, 호버, 활성, 포커스, 비활성, 로딩 상태를 모두 제공하고 포커스 표시를 보이게 합니다.", "默认、悬停、激活、焦点、禁用、加载。每个交互元素都具备六种状态，并显示焦点轮廓。", "Estados normal, hover, activo, foco, deshabilitado y carga. Cada elemento interactivo tiene los seis y un indicador de foco visible.", "États normal, survol, actif, focus, désactivé et chargement. Chaque élément interactif possède les six et un indicateur de focus visible.", "Обычное состояние, наведение, активность, фокус, отключение и загрузка. Каждый интерактивный элемент имеет все шесть и видимую рамку фокуса."] ,
  "Animate only what clarifies hierarchy, state, or feedback. Interruptible, composite-only, reduced-motion respected.": ["Animasikan hanya hal yang memperjelas hierarki, status, atau umpan balik. Animasi harus dapat dihentikan, hanya memakai properti compositing, dan menghormati reduced motion.", "階層、状態、フィードバックを明確にする場合だけ動かします。中断可能にし、合成処理に限定し、視差効果を減らす設定を尊重します。", "계층, 상태, 피드백을 명확히 할 때만 애니메이션을 사용합니다. 중단 가능하고 합성 속성만 사용하며 모션 줄이기 설정을 따릅니다.", "只为明确层级、状态或反馈添加动画。动画必须可中断、仅使用合成属性，并遵循减少动态效果的设置。", "Anima solo lo que aclare jerarquía, estado o respuesta. La animación debe poder interrumpirse, usar solo propiedades de composición y respetar el movimiento reducido.", "Animez uniquement ce qui clarifie la hiérarchie, l’état ou le retour. L’animation doit être interruptible, limitée à la composition et respecter la réduction des animations.", "Анимируйте только то, что поясняет иерархию, состояние или обратную связь. Анимация должна прерываться, использовать только композицию и учитывать настройку уменьшения движения."] ,
  "Long names, zero items, huge counts, emoji, non-Latin text. The layout must not break or shift.": ["Nama panjang, tanpa item, jumlah besar, emoji, dan teks non-Latin. Tata letak tidak boleh rusak atau bergeser.", "長い名前、項目ゼロ、巨大な件数、絵文字、非ラテン文字でもレイアウトが崩れたりずれたりしないようにします。", "긴 이름, 항목 없음, 큰 숫자, 이모지, 비라틴 문자에서도 레이아웃이 깨지거나 이동하지 않아야 합니다.", "长名称、零条目、极大数量、表情符号和非拉丁文字都不能导致布局损坏或偏移。", "Nombres largos, cero elementos, cantidades enormes, emojis y texto no latino. El diseño no debe romperse ni desplazarse.", "Noms longs, liste vide, nombres élevés, émojis et texte non latin. La mise en page ne doit pas se casser ni bouger.", "Длинные имена, отсутствие элементов, большие числа, эмодзи и нелатинский текст не должны ломать или сдвигать макет."] ,
  "Delete decoration that carries no meaning. A transition that exists only to impress is removed.": ["Hapus dekorasi tanpa makna. Hapus transisi yang hanya bertujuan mengesankan.", "意味のない装飾を削除します。見栄えだけのトランジションも取り除きます。", "의미 없는 장식을 삭제합니다. 인상만 주기 위한 전환도 제거합니다.", "删除没有意义的装饰。删除仅为炫技而存在的过渡效果。", "Elimina la decoración sin significado y las transiciones que solo buscan impresionar.", "Supprimez les décorations sans sens et les transitions qui ne servent qu’à impressionner.", "Удаляйте бессмысленный декор и переходы, созданные только ради впечатления."] ,
  "Contrast, focus visible, target size, keyboard order. Never traded away for polish.": ["Kontras, fokus yang terlihat, ukuran target, dan urutan keyboard tidak boleh dikorbankan demi tampilan.", "コントラスト、見えるフォーカス、操作対象の大きさ、キーボード順序を見栄えのために犠牲にしません。", "대비, 보이는 포커스, 대상 크기, 키보드 순서를 시각적 완성도를 위해 포기하지 않습니다.", "对比度、可见焦点、目标尺寸和键盘顺序不能为了视觉效果而牺牲。", "Contraste, foco visible, tamaño de los objetivos y orden del teclado nunca se sacrifican por el acabado visual.", "Le contraste, le focus visible, la taille des cibles et l’ordre du clavier ne sont jamais sacrifiés à l’apparence.", "Контраст, видимый фокус, размер целей и порядок клавиатурной навигации нельзя жертвовать ради внешнего вида."] ,
  " No animation on keyboard actions for delight. No layout shift caused by an entrance. No motion that cannot be interrupted halfway.": [" Jangan tambahkan animasi pada tindakan keyboard hanya untuk kesenangan. Jangan biarkan animasi masuk menggeser tata letak. Gerakan harus dapat dihentikan di tengah.", " キーボード操作を楽しさだけのためにアニメーションしません。登場時にレイアウトをずらさず、動きは途中で中断できるようにします。", " 키보드 동작에 재미만을 위한 애니메이션을 넣지 않습니다. 진입 효과로 레이아웃이 이동해서는 안 되며 모션은 중간에 중단할 수 있어야 합니다.", " 不要仅为取悦用户而给键盘操作添加动画。入场效果不能造成布局偏移，动效必须能在中途被打断。", " No añadas animaciones a acciones de teclado solo para agradar. Las entradas no deben desplazar el diseño. Todo movimiento debe poder interrumpirse a mitad.", " N’animez pas les actions clavier uniquement pour divertir. Une entrée ne doit pas déplacer la mise en page. Tout mouvement doit pouvoir être interrompu à mi-parcours.", " Не добавляйте анимацию к действиям с клавиатуры только ради эффекта. Появление не должно сдвигать макет. Любое движение должно прерываться на полпути."] ,
  "Guide rules ship with the bundle; a project can add its own DESIGN.md rules on top.": ["Aturan panduan tersedia bersama bundle. Proyek dapat menambah aturan sendiri di DESIGN.md.", "ガイドの規則は bundle に含まれます。プロジェクト独自の規則を DESIGN.md に追加できます。", "가이드 규칙은 bundle에 포함됩니다. 프로젝트는 DESIGN.md에 자체 규칙을 추가할 수 있습니다.", "指南规则随 bundle 提供。项目可在 DESIGN.md 中添加自己的规则。", "Las reglas de la guía vienen con el bundle. Cada proyecto puede añadir sus propias reglas en DESIGN.md.", "Les règles du guide sont fournies avec le bundle. Un projet peut ajouter ses propres règles dans DESIGN.md.", "Правила руководства входят в bundle. Проект может добавить собственные правила в DESIGN.md."]
};

for (const [key, values] of Object.entries(paragraphs)) {
  keys.push(key);
  translations.en.push(key);
  for (const [index, language] of ["id", "jp", "kr", "cn", "es", "fr", "ru"].entries()) translations[language].push(values[index]);
}

export const GUIDE_LOCALES = Object.fromEntries(
  Object.entries(translations).map(([language, values]) => [language, Object.fromEntries(keys.map((key, index) => [key, values[index]]))])
);
