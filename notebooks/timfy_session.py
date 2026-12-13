"""Run this file from a Colab cell with %run or runpy.run_path."""
from pathlib import Path
import subprocess
import json
import csv
from datetime import datetime, timezone

root = Path(__file__).resolve().parents[1]
names = dict(logarithms='Логарифмы', powers='Степени',
             quadratic_equations='Квадратные уравнения', functions='Функции')
levels = dict(easy='базовый', medium='средний', hard='сложный')

def evaluate(submissions, topic=None):
    payload = dict(submissions=submissions)
    if topic is not None:
        payload['topic'] = topic
    proc = subprocess.run(['node', 'src/adaptive_practice.mjs'], cwd=root,
                          input=json.dumps(payload), capture_output=True,
                          text=True, timeout=15)
    if proc.returncode:
        raise ValueError(proc.stderr.strip())
    return json.loads(proc.stdout)

def train(topic=None):
    submissions = []
    state = evaluate(submissions, topic)
    print('Тема —', names[state['topic']])
    while state['status'] == 'awaiting_answers':
        print(f"\nРаунд {len(submissions)+1}/2 · Уровень — {levels[state['difficulty']]}")
        answers = []
        for q in state['questions']:
            print(f"\n№{q['id']}. {q['question']}")
            for letter, option in zip('ABCD',q['options']):
                print(f'  {letter}) {option}')
            while True:
                answer = input('Твой ответ (A/B/C/D) → ').strip().upper()
                if answer in ('A','B','C','D'):
                    break
                print('Введи одну латинскую букву.')
            answers.append(dict(id=q['id'],answer=answer))
        submissions.append(answers)
        state = evaluate(submissions,topic)
        r = state['history'][-1]
        print(f"\nРезультат — {r['score']}/2")
        for f in r['feedback']:
            if f['correct']:
                print(f"№{f['id']} — верно")
                continue
            print(f"\n№{f['id']} · {f['subtopic']}")
            print(f"Твой ответ — {f['chosen']}. Верный вариант — {f['key']}) {f['expected']}")
            for i,step in enumerate(f['steps'],1):
                print(f'  {i}. {step}')
        if state['status']=='awaiting_answers':
            print(['Повторим основы.', 'Закрепим тему на том же уровне.',
                   'Оба ответа верны. Усложним задания.'][r['score']])
    if state['status']!='completed':
        print('Недостаточно новых заданий для полного раунда.')
        return state
    directory = root / 'evaluation'
    directory.mkdir(exist_ok=True)
    path = directory / datetime.now(timezone.utc).strftime('adaptive_%Y%m%d_%H%M%S_%f.csv')
    with path.open('w', newline='', encoding='utf-8') as file:
        writer = csv.writer(file)
        writer.writerow(['topic','round','difficulty','question_id','answer','correct','round_score'])
        for r, pair in zip(state['history'],submissions):
            for f,a in zip(r['feedback'],pair):
                writer.writerow([state['topic'],r['round'],r['difficulty'],f['id'],a['answer'],f['correct'],r['score']])
    print('\nИтого —',sum(r['score'] for r in state['history']), 'из 4')
    print('Результаты сохранены в',path)
    return state

if __name__ == '__main__':
    result = train()
