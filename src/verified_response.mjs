const names = {
  powers: 'Степени', quadratic_equations: 'Квадратные уравнения',
  logarithms: 'Логарифмы', functions: 'Функции'
};
const label = topic => names[topic] ?? topic;
const score = item => `${item.score}/${item.total}`;

// Classify supported intents independently of the model. Unsupported natural
// language remains best-effort; this is not a general semantic verifier.
export function diagnosticIntent(request) {
  const progress = /прогресс|сравн|улучш|динамик|изменил|progress|compar|improv/i.test(request);
  const analysis = !progress && /ошибк|проанализ|анализ|слаб\S*\s+тем|weak topic|analy[sz]/i.test(request);
  const results = !progress && (analysis || /пробник|результат|балл|test result|score/i.test(request));
  return {progress, analysis, results};
}

export function renderVerifiedResponse({request, state, outcome, status, intent}) {
  const lines = [];
  if (intent.progress) {
    const p = state.progress;
    if (!p) lines.push('Сравнение недоступно: нет проверенных данных двух попыток.');
    else {
      lines.push(`Предыдущая попытка: ${score(p.first)}. Последняя: ${score(p.latest)}.`,
        `Изменение: ${p.scoreChange > 0 ? '+' : ''}${p.scoreChange} балл(ов).`,
        ...p.topicChanges.map(t => `${label(t.topic)}: ${t.previous.correct}/${t.previous.total} → ${t.latest.correct}/${t.latest.total}.`),
        p.recommendedTopic ? `Рекомендуемая тема: ${label(p.recommendedTopic)}.` : 'Нет тем ниже порога 75%.');
    }
  } else if (intent.results) {
    if (!state.results) lines.push('Результат диагностики недоступен.');
    else lines.push(`Результат диагностики: ${score(state.results)}.`,
      ...Object.entries(state.results.byTopic).map(([t,v]) => `${label(t)}: ${v.correct}/${v.total}.`));
    if (intent.analysis) {
      if (!state.analysis) lines.push('Анализ слабых тем не завершён.');
      else lines.push(state.analysis.recommendedTopic
        ? `Рекомендуемая тема: ${label(state.analysis.recommendedTopic)}.`
        : 'Нет тем ниже порога 75%.');
    }
  }
  if (outcome) {
    lines.push(outcome.count ? `Подобрано заданий: ${outcome.selected.length} из ${outcome.count}.`
      : `Подобрано заданий: ${outcome.selected.length}.`);
    const options = /вариант|options|multiple choice/i.test(request);
    for (const [i,q] of outcome.selected.entries()) {
      lines.push(`${i+1}. ${q.question}`);
      if (options) lines.push(q.options.map((v,j)=>`${'ABCD'[j]??j+1}) ${v}`).join('  '));
    }
  }
  if (status !== 'completed') lines.push('Запрос выполнен не полностью или требует проверки.');
  return lines.join('\n');
}
