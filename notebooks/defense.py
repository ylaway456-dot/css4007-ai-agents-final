"""Run from the project root with Python 3.10+ and Node 22+."""
from pathlib import Path
import csv, json, os, re, subprocess, sys, runpy
root = Path(__file__).resolve().parents[1]
ev = root / 'evaluation'
stem = 'adaptive_20261213_080554_169522'

def node(args, data=None, timeout=30):
    p=subprocess.run(['node',*args],cwd=root,text=True,capture_output=True,
        input=json.dumps(data) if data is not None else None,timeout=timeout)
    if p.returncode:
        print(p.stdout)
        raise RuntimeError(p.stderr[:300] or 'Incomplete run. Check the trace above.')
    return p.stdout

def require(ok,label):
    if not ok: raise ValueError('Check failed: '+label)

def replay(path):
    with path.open(encoding='utf-8-sig') as f: rows=list(csv.DictReader(f))
    require(len(rows)==4 and len({r['topic'] for r in rows})==1,'session length or topic')
    payload={'topic':rows[0]['topic'],'submissions':[
        [{'id':int(r['question_id']),'answer':r['answer']} for r in rows[i:i+2]]
        for i in (0,2)]}
    state=json.loads(node(['src/adaptive_practice.mjs'],payload))
    for i,r in enumerate(rows):
        rd=state['history'][i//2]
        require([rd['difficulty'],rd['score'],rd['round'],rd['feedback'][i%2]['correct']]==
          [r['difficulty'],int(r['round_score']),int(r['round']),r['correct']=='True'],'CSV replay')
    return payload,state

def show(plan,payload):
    # Match the plan to the current bank, including the exercise text.
    code="""import {prepare} from './src/practice_coach.mjs';
    import {practiceBank} from './src/practice_bank.mjs';
    import {readFileSync} from 'node:fs';
    const p=prepare(JSON.parse(readFileSync(0,'utf8')));
    p.reviews=p.errors.map(e=>{const q=practiceBank.find(x=>x.id===e.id);
      return {id:q.id,question:q.question,subtopic:q.subtopic,steps:q.solution}});
    console.log(JSON.stringify(p))"""
    allowed=json.loads(node(['--input-type=module','-e',code],payload))
    require(all(plan[k]==allowed[k] for k in ['topic','rounds','difficulty','target']),'levels')
    require(plan['mistakes']==[q['id'] for q in allowed['errors']],'mistakes')
    review=plan['review']
    require(review in allowed['reviews'] if allowed['reviews'] else review is None,'review')
    qs=plan['practice']
    require(plan['status']=='completed' and len(qs)==2 and qs[0]!=qs[1] and
            all(q in allowed['candidates'] for q in qs),'fresh questions')
    print('Round scores:', ' → '.join(str(r['score'])+'/2' for r in plan['rounds']))
    print('Mistakes:',plan['mistakes'])
    if review:
        print('Review #'+str(review['id']),review['question'])
        for step in review['steps']: print('  ',step)
    if plan['difficulty']!=plan['target']: print('Target level exhausted. Using the nearest available pair.')
    print('Next practice ·',plan['difficulty'])
    for q in qs: print('  #'+str(q['id']),q['question'])
    print('Verified against the bank and session history.')
    print('Coach trace:',plan['trace'])

def offline():
    print('REPLAY  |  No API call. The agent traces are from the recorded experiments.')
    for name in ['restricted_execution','normal_execution','insufficient_data_after']:
        text=(ev/(name+'.txt')).read_text()
        print(name,' · '.join(re.findall(r'^Selected tool: (.+)$',text,re.M)),
              '→',re.search('Stopping reason: (.+)',text)[1],
              '| completed:',re.search('Verified completion: (.+)',text)[1])
    print('Insufficient data: requested 5, retrieved 2, status partial.')
    for path in sorted(ev.glob('adaptive_20261213_08*.csv')):
        if path.stem not in [stem,'adaptive_20261213_080357_763860','adaptive_20261213_080523_449925']: continue
        _,state=replay(path)
        a,b=state['history']
        print(f"Recomputed: {a['difficulty']} {a['score']}/2 → {b['difficulty']} {b['score']}/2")
    payload,_=replay(ev/(stem+'.csv'))
    print('Earlier recorded coach decision')
    show(json.loads((ev/(stem+'_plan.json')).read_text()),payload)
    print('Recorded interactive defense · 13 Dec 2026')
    recorded=json.loads((ev/'defense_20261213_081945_449970.json').read_text())
    require(recorded['session']=='adaptive_20261213_081943_955026.csv','recording reference')
    require('Verified completion: true' in recorded['agent'] and 'Score: 5 / 8' in recorded['agent'],'recorded diagnosis')
    print('Diagnostic tools:', ' → '.join(re.findall(r'^Selected tool: (.+)$',recorded['agent'],re.M)))
    show(recorded['plan'],replay(ev/recorded['session'])[0])

def live(interactive=False):
    if not os.getenv('OPENAI_API_KEY'): raise RuntimeError('OPENAI_API_KEY required for live mode.')
    goal='Получи мой результат пробника, проанализируй ошибки и назови самую слабую тему. Пока без упражнений.'
    log=node(['src/timfy_agent.mjs',goal],timeout=120)
    print(log)
    topic=re.search(r'^Recommended: (\w+)$',log,re.M)
    require(topic and 'Verified completion: true' in log,'diagnostic recommendation')
    topic=topic[1]
    if interactive:
        train=runpy.run_path(str(root/'notebooks/timfy_session.py'))['train']
        before=set(ev.glob('adaptive_20*.csv'))
        train(topic)
        path,=set(ev.glob('adaptive_20*.csv'))-before
    else:
        print('Using the recorded practice answers from the moderate scenario.')
        path=ev/(stem+'.csv')
    payload,_=replay(path)
    require(payload['topic']==topic,'practice topic')
    plan=json.loads(node(['src/practice_coach.mjs'],payload,80))
    show(plan,payload)
    from datetime import datetime,timezone
    dest=ev/('defense_'+datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S_%f')+'.json')
    dest.write_text(json.dumps(dict(goal=goal,agent=log,session=path.name,plan=plan),ensure_ascii=False,indent=2))
    print('Saved',dest.name)

if __name__=='__main__':
    if '--live' in sys.argv: live('--interactive' in sys.argv)
    else: offline()
