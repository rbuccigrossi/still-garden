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
