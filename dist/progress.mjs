// Acquire storage inside the try: the browser can deny even reading localStorage.
export function saveProgress(getStorage,key,progress){
  try {
    getStorage().setItem(key,JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function startingClueMessage(title,digit,cell){
  const row=Math.floor(cell/9)+1, column=cell%9+1;
  return `${title}. Your starting ${digit} is in row ${row}, column ${column}.`;
}

// This preflight catches a stale tab after another tab has saved. It is not
// a distributed lock for exact simultaneous writes.
export function compareAndSave(getStorage,key,expected,progress){
  try {
    const storage=getStorage();
    if(storage.getItem(key)!==(expected??null))return {outcome:'conflict'};
    const raw=JSON.stringify(progress);
    storage.setItem(key,raw);
    return {outcome:'saved',raw};
  }catch{
    return {outcome:'failed'};
  }
}
