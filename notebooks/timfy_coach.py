"""Choose a completed adaptive CSV. Replay and check it before the API request."""
import csv, json, subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
folder = root / 'evaluation'
files = sorted(folder.glob('adaptive_20*.csv'))
if not files:
    raise FileNotFoundError('Сначала пройди два раунда в разделе 57 или 59.')
for i, path in enumerate(files, 1):
    print(i, path.name)
choice = input('Номер тренировки → ').strip()
if not choice.isdecimal() or not 1 <= int(choice) <= len(files):
    raise ValueError('Выбери номер из списка.')
path = files[int(choice)-1]
with path.open(encoding='utf-8-sig') as f:
    rows = list(csv.DictReader(f))
if len(rows)!=4 or len({r['topic'] for r in rows})!=1:
    raise ValueError('Нужны две пары ответов по одной теме.')
pairs = [[dict(id=int(r['question_id']), answer=r['answer']) for r in rows[i:i+2]] for i in (0,2)]
payload=json.dumps(dict(topic=rows[0]['topic'], submissions=pairs))
def run(name):
    p=subprocess.run(['node','src/'+name+'.mjs'],cwd=root,input=payload,
                     text=True,capture_output=True,timeout=80)
    if p.returncode:
        raise RuntimeError(p.stderr.strip() or p.stdout)
    return json.loads(p.stdout)
state=run('adaptive_practice')
for r in state['history']:
    start = 2 * (r['round'] - 1)
    for row, f in zip(rows[start:start+2], r['feedback']):
        actual = (row['round'],row['difficulty'],row['round_score'],row['correct'].lower())
        expected = (str(r['round']),r['difficulty'],str(r['score']),str(f['correct']).lower())
        if actual != expected:
            raise ValueError('CSV не совпадает с пересчитанным результатом.')
plan=run('practice_coach')
print('Результаты по раундам —', ' → '.join(f"{r['score']}/2" for r in plan['rounds']))
print('Ошибки по номерам —',plan['mistakes'] or 'нет')
q=plan['review']
if q:
    print(f"\nНачни с №{q['id']} · {q['subtopic']}\n{q['question']}")
    for i,step in enumerate(q['steps'],1):
        print(f'{i}. {step}')
else:
    print('Все четыре задания решены верно.')
if plan['target']!=plan['difficulty']:
    print('На целевом уровне нет двух новых заданий. Выбран ближайший доступный.')
print('\nСледующая пара ·',plan['difficulty'])
for q in plan['practice']:
    print(f"№{q['id']}. {q['question']}")
print('\n',plan['trace'])
dest=folder/(path.stem+'_plan.json')
dest.write_text(json.dumps(plan,ensure_ascii=False,indent=2),encoding='utf-8')
print('План сохранён в',dest.name)
