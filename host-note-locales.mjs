const notes = {
  en: {
    started: 'Started {target}', resumed: '{name}, resumed at {resolved} of {total} resolved', initial: '{name} at stage 1 of {total}', complete: 'complete', saved: 'saved at {resolved} of {total}', switched: 'Switched from {from} ({saved}) to {target}',
    approved: 'Approved skip of "{stage}": {reason}', skipped: 'Skipped with approval. Reason: {reason}', noReason: 'No reason given', declined: 'Approval declined', userApproved: 'User approved skipping this stage', nextStage: 'the next stage', blocked: 'Agent tried to start {target}{skill} with {tool} before "{stage}" was finished. Nothing after "{stage}" will run yet.', playbook: 'Playbook step {stage} {state}{detail}', proof: 'Proof ledger updated: {findings} findings, {adversaries} adversaries, {reruns} reruns{run}'
  },
  id: {
    started: 'Memulai {target}', resumed: '{name}, dilanjutkan dengan {resolved} dari {total} tahap selesai', initial: '{name} pada tahap 1 dari {total}', complete: 'selesai', saved: 'tersimpan pada {resolved} dari {total}', switched: 'Beralih dari {from} ({saved}) ke {target}',
    approved: 'Pelewatan "{stage}" disetujui: {reason}', skipped: 'Dilewati dengan persetujuan. Alasan: {reason}', noReason: 'Tidak ada alasan', declined: 'Persetujuan ditolak', userApproved: 'Pengguna menyetujui pelewatan tahap ini', nextStage: 'tahap berikutnya', blocked: 'Agent mencoba memulai {target}{skill} dengan {tool} sebelum "{stage}" selesai. Tahap setelah "{stage}" belum dapat dijalankan.', playbook: 'Langkah playbook {stage} {state}{detail}', proof: 'Catatan bukti diperbarui: {findings} temuan, {adversaries} penguji, {reruns} pengujian ulang{run}'
  },
  jp: {
    started: '{target}を開始', resumed: '{name}を再開、全{total}段階中{resolved}段階が完了', initial: '{name}の全{total}段階中、第1段階', complete: '完了', saved: '全{total}段階中{resolved}段階で保存', switched: '{from}（{saved}）から{target}に切り替え',
    approved: '「{stage}」のスキップを承認: {reason}', skipped: '承認を得てスキップ。理由: {reason}', noReason: '理由なし', declined: '承認を拒否', userApproved: 'ユーザーがこの段階のスキップを承認', nextStage: '次の段階', blocked: 'エージェントが「{stage}」の完了前に{tool}で{target}{skill}を開始しようとしました。「{stage}」以降はまだ実行されません。', playbook: 'Playbookのステップ {stage} {state}{detail}', proof: '証拠台帳を更新: 指摘{findings}件、検証者{adversaries}人、再実行{reruns}回{run}'
  },
  kr: {
    started: '{target} 시작', resumed: '{name} 재개, 총 {total}단계 중 {resolved}단계 완료', initial: '{name}의 총 {total}단계 중 1단계', complete: '완료', saved: '총 {total}단계 중 {resolved}단계에서 저장', switched: '{from}({saved})에서 {target}로 전환',
    approved: '"{stage}" 건너뛰기 승인: {reason}', skipped: '승인 후 건너뜀. 이유: {reason}', noReason: '이유 없음', declined: '승인 거부', userApproved: '사용자가 이 단계 건너뛰기를 승인함', nextStage: '다음 단계', blocked: '에이전트가 "{stage}" 완료 전에 {tool}로 {target}{skill} 시작을 시도했습니다. "{stage}" 이후 단계는 아직 실행되지 않습니다.', playbook: 'Playbook 단계 {stage} {state}{detail}', proof: '증거 기록 업데이트: 발견 {findings}건, 검증자 {adversaries}명, 재실행 {reruns}회{run}'
  },
  cn: {
    started: '已开始{target}', resumed: '{name}已恢复，共{total}个阶段，已完成{resolved}个', initial: '{name}第1阶段，共{total}个阶段', complete: '已完成', saved: '已保存，共{total}个阶段，完成{resolved}个', switched: '从{from}（{saved}）切换至{target}',
    approved: '已批准跳过“{stage}”：{reason}', skipped: '已获批准跳过。原因：{reason}', noReason: '未提供原因', declined: '批准被拒绝', userApproved: '用户批准跳过此阶段', nextStage: '下一阶段', blocked: 'Agent 在“{stage}”完成前尝试使用 {tool} 启动{target}{skill}。“{stage}”之后的阶段暂不能运行。', playbook: 'Playbook 步骤 {stage} {state}{detail}', proof: '证据记录已更新：{findings}项发现，{adversaries}名审查者，{reruns}次重运行{run}'
  },
  es: {
    started: 'Iniciado {target}', resumed: '{name}, reanudado con {resolved} de {total} etapas resueltas', initial: '{name} en la etapa 1 de {total}', complete: 'completado', saved: 'guardado en {resolved} de {total}', switched: 'Cambio de {from} ({saved}) a {target}',
    approved: 'Aprobado omitir «{stage}»: {reason}', skipped: 'Omitido con aprobación. Motivo: {reason}', noReason: 'Sin motivo indicado', declined: 'Aprobación rechazada', userApproved: 'El usuario aprobó omitir esta etapa', nextStage: 'la siguiente etapa', blocked: 'El agente intentó iniciar {target}{skill} con {tool} antes de terminar «{stage}». Las etapas posteriores a «{stage}» aún no se ejecutarán.', playbook: 'Paso del playbook {stage} {state}{detail}', proof: 'Registro de pruebas actualizado: {findings} hallazgos, {adversaries} revisores, {reruns} repeticiones{run}'
  },
  fr: {
    started: 'Démarrage de {target}', resumed: '{name}, repris avec {resolved} étapes résolues sur {total}', initial: '{name} à l’étape 1 sur {total}', complete: 'terminé', saved: 'enregistré à {resolved} sur {total}', switched: 'Passage de {from} ({saved}) à {target}',
    approved: 'Saut de « {stage} » approuvé : {reason}', skipped: 'Étape sautée avec approbation. Motif : {reason}', noReason: 'Aucun motif fourni', declined: 'Approbation refusée', userApproved: 'L’utilisateur a approuvé le saut de cette étape', nextStage: 'l’étape suivante', blocked: 'L’agent a tenté de démarrer {target}{skill} avec {tool} avant la fin de « {stage} ». Les étapes après « {stage} » ne seront pas encore exécutées.', playbook: 'Étape du playbook {stage} {state}{detail}', proof: 'Registre de preuves mis à jour : {findings} constats, {adversaries} examinateurs, {reruns} réexécutions{run}'
  },
  ru: {
    started: 'Запущен {target}', resumed: '{name}, продолжено: завершено {resolved} из {total} этапов', initial: '{name}, этап 1 из {total}', complete: 'завершено', saved: 'сохранено на {resolved} из {total}', switched: 'Переход от {from} ({saved}) к {target}',
    approved: 'Пропуск этапа «{stage}» одобрен: {reason}', skipped: 'Пропущено с одобрения. Причина: {reason}', noReason: 'Причина не указана', declined: 'Одобрение отклонено', userApproved: 'Пользователь одобрил пропуск этого этапа', nextStage: 'следующий этап', blocked: 'Агент попытался запустить {target}{skill} с помощью {tool} до завершения этапа «{stage}». Этапы после «{stage}» пока не запускаются.', playbook: 'Шаг playbook {stage} {state}{detail}', proof: 'Журнал доказательств обновлён: находок {findings}, проверяющих {adversaries}, повторных запусков {reruns}{run}'
  }
};

const runs = {
  en: ' (run {runId})', id: ' (run {runId})', jp: '（実行 {runId}）', kr: ' (실행 {runId})',
  cn: '（运行 {runId}）', es: ' (ejecución {runId})', fr: ' (exécution {runId})', ru: ' (запуск {runId})'
};
for (const language of Object.keys(notes)) notes[language].run = runs[language];

export function hostNote({ language = 'en', key, ...values }) {
  const template = (notes[language] ?? notes.en)[key] ?? notes.en[key];
  if (template === undefined) throw new TypeError(`Unknown host note: ${String(key)}`);
  return template.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
}
