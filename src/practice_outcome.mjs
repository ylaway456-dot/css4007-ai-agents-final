// Read the student's quantity, independent of the model's per-call search limit.
export function practiceRequest(text) {
  const words = {один:1,одно:1,одну:1,два:2,две:2,три:3,четыре:4,пять:5,
    шесть:6,семь:7,восемь:8,девять:9,десять:10,one:1,two:2,three:3,four:4,five:5};
  const s = text.toLowerCase();
  const match = s.match(/(?:^|\s)(\d+|[а-яёa-z]+)\s+(?:(?:сложн|трудн|л[её]гк|прост|средн|hard|easy|medium|practice)[а-яёa-z]*\s+){0,2}(?:задан|задач|пример|упражнен|questions?|problems?|exercises?)/u);
  const count = match ? (words[match[1]] ?? (Number(match[1]) || null)) : null;
  const difficulty = /сложн(?:ых|ые|ое|ую|ый)|трудн|\bhard\b/.test(s) ? 'hard'
    : /л[её]гк|прост(?:ых|ые|ое|ую|ый)|\beasy\b/.test(s) ? 'easy'
    : /средн|\bmedium\b/.test(s) ? 'medium' : null;
  return { count, difficulty };
}

export function evaluatePractice({request, topic, rows, finished, prerequisites, failed}) {
  const { count, difficulty } = practiceRequest(request);
  const unique = new Map();
  for (const q of rows) {
    if (topic && q.topic !== topic) continue;
    if (difficulty && q.difficulty !== difficulty) continue;
    unique.set(q.id, q);
  }
  const selected = [...unique.values()].slice(0, count ?? unique.size);
  const status = !finished ? (failed && !selected.length ? 'failed' : 'unverified')
    : !selected.length ? 'failed'
    : !prerequisites || selected.length < (count ?? 1) ? 'partial' : 'completed';
  return { status, count, selected };
}

// Present the exact verified prompts for direct, quantified practice requests.
export function renderPractice({selected, count}) {
  return [`Подобрано заданий: ${selected.length} из ${count}.`,
    ...selected.map((q,i) => `${i+1}. ${q.question}`)].join('\n');
}
