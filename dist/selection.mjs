import {select,place,canPlace,valueAt,complete} from './puzzles.mjs?v=wander';

export const selection=()=>({digit:null,target:null});
export function clearSelection(p){p.digit=null;p.target=null;}
export function tapCell(state,p,i){
  const move=select(state,i);
  if(!move)return 'idle';
  if(move==='descend'){clearSelection(p);return move;}
  if(state.finished||complete(state,state.mode))return 'focus';
  const value=valueAt(state,i);
  if(value){p.digit=value;p.target=null;return 'locked';}
  if(!canPlace(state,i))return 'focus';
  if(p.digit!==null){
    const move=place(state,p.digit);
    if(move==='descend')clearSelection(p);
    return move;
  }
  p.target=i;return 'target';
}
export function tapDigit(state,p,n){
  if(!Number.isInteger(n)||n<1||n>9||state.finished||complete(state,state.mode))return 'idle';
  if(p.target!==null&&canPlace(state,p.target)){
    state.selected=p.target;
    const move=place(state,n);
    if(move==='descend')clearSelection(p);
    else if(move!=='wrong')p.target=null;
    return move;
  }
  p.target=null;
  p.digit=p.digit===n?null:n;
  return p.digit===null?'unlocked':'locked';
}
