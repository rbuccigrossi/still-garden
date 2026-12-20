import { fullScenes } from './full-scenes.mjs?v=82';

const list=document.getElementById('campaign-art');
const seen=new Set();
for(const work of Object.values(fullScenes)){
  if(seen.has(work.source))continue;
  seen.add(work.source);
  const li=document.createElement('li');
  const link=document.createElement('a');
  link.href=work.source;
  link.textContent=work.title;
  const detail=document.createTextNode(' · '+work.credit+' · '+work.license);
  li.append(link,detail);
  list.append(li);
}
