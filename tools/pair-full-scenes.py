"""Pair selected, credited artwork with the campaign. No network calls."""
from pathlib import Path
import json, re, shutil, sys

root=Path(__file__).resolve().parents[1]
pack=json.loads(Path(sys.argv[1]).read_text())
quotes=json.loads(Path(sys.argv[2]).read_text())
themes=[
  r'light|dawn|sun|night|moon|lamp|dusk|morning|sunset|evening|afternoon|shadow|blue',
  r'snow|ice|winter|cold|frost',
  r'tree|pine|forest|branch|moss|willow|bamboo|hillside',
  r'bird|goose|geese|crane|duck|kingfisher|owl|swallow|sparrow|egret',
  r'water|pond|river|lake|sea|waves?|harbou?r|ripple|stream|current|cascade|waterfall',
  r'boat|boats|fishing|ferry|ships?|harbou?r',
  r'rain|drip|eaves|wet|mist|showers?',
  r'mount|hill|summit|valley|fuji|peak|sky|cloud',
  r'flower|petal|blossom|spring|plum|peony|iris|cherry|lotus|lily',
  r'path|road|bridge|steps?|trail|street|village|climb|travel',
  r'room|window|doors?|bench|house|threshold|sill|temple|shrine|home',
  r'field|harvest|fruit|seed|autumn|persimmon|rice|leaves',
]
def tag(s):
    return {i for i,pattern in enumerate(themes) if re.search(r'\b(?:'+pattern+r')\b',s,re.I)}
def name_key(s):
    s=re.sub(r'\(.*?\)','',s).lower()
    if 'kambara' in s and 'snow' in s:return 'kambara-evening-snow'
    return re.sub(r'[^a-z0-9]+','',s)
unique={}
for directory in sys.argv[3:]:
    folder=Path(directory)
    file=folder/'manifest.json'
    if not file.is_file():continue
    for art in json.loads(file.read_text()):
        k=name_key(art['title'])
        if (k not in unique and art['license']=='CC0 1.0'
                and art['id'] not in {'cma-118800','cma-290127','aic-100626','cma-120223','cma-122938','cma-95377','cma-152501'}):
            unique[k]=(art,folder)
print('Distinct eligible works:',len(unique))
if len(unique)<81:raise RuntimeError('Not enough individually credited prints')
available=list(unique.values())
if len(quotes)!=81 or len(set(quotes))!=81:raise RuntimeError('Expected 81 distinct reflections')
# Match stronger themes first so broad landscape lines don't consume rarer subjects.
qtags=[tag(q) for q in quotes]
def score(q,art):
    text=art['title']+' '+art['alt']
    return len(q & tag(text))*3+len(q & tag(art['title']))*2
preference=lambda i:sum(1 for a,_ in available if score(qtags[i],a)>0)
matched={}
opening=next((i for i,(art,_) in enumerate(available) if 'Mishima: Morning Mist' in art['title']),None)
if opening is not None:matched[0]=available.pop(opening)
for i in sorted((i for i in range(81) if i not in matched),key=lambda i:(not bool(qtags[i]),preference(i)==0,preference(i),i)):
    index=max(range(len(available)),key=lambda j:score(qtags[i],available[j][0]))
    matched[i]=available.pop(index)
scenes={}
for i,door in enumerate(pack['doors']):
    art,folder=matched[i]
    for key in ('board','full'):
        destination=root/'dist/art'/art[key]
        if (folder/art[key]).resolve()!=destination.resolve():shutil.copy2(folder/art[key],destination)
    title=art['title']
    scenes[door['id']]={
        'title':title,'quote':'“'+quotes[i]+'”',
        'board':art['board'],'standard':art['full'],'desktop':art['full'],
        'alt':art['alt'],'action':title+'. Return to the garden',
        'width':art['width'],'height':art['height'],'source':art['source'],
        'license':art['license'],'credit':art['credit'],
        'creditShort':' · '.join(art['credit'].split(' · ')[:3]),
        'rightsRecord':art['rights_record'],
    }
(root/'dist/full-scenes.mjs').write_text(
   '// Curated public-domain artwork and original reflections; see the credits page.\n'
   +'export const fullScenes='+json.dumps(scenes,ensure_ascii=False,indent=2)+';\n')
