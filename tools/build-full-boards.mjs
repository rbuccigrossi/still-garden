import { pathToFileURL } from 'node:url';

const cells = Array.from({ length: 81 }, (_, i) => i);
const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const rows = digits.map((_, i) => cells.slice(i * 9, i * 9 + 9));
const columns = digits.map((_, i) => rows.map(row => row[i]));
const boxes = digits.map((_, i) => rows.slice(3 * Math.floor(i / 3), 3 * Math.floor(i / 3) + 3)
  .flatMap(row => row.slice(3 * (i % 3), 3 * (i % 3) + 3)));
const units = [...rows, ...columns, ...boxes];
const peers = cells.map(cell => [...new Set(units.filter(unit => unit.includes(cell)).flat())]
  .filter(other => other !== cell));

function candidates(board, cell) {
  const seen = new Set(peers[cell].map(other => board[other]));
  return digits.filter(digit => !seen.has(digit));
}

// Use a small seeded PRNG for reproducible editorial work, not runtime randomness.
function randomFor(label) {
  let state = 2166136261;
  for (const char of label) state = Math.imul(state ^ char.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let v = Math.imul(state ^ (state >>> 15), state | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Branch on the least ambiguous empty square. Used for generation and to
// count solutions independently of the human-style singles check.
function search(input, limit, random) {
  const board = [...input];
  let count = 0, first = null;
  function visit() {
    let choice = -1, options = null;
    for (const cell of cells) {
      if (board[cell]) continue;
      const next = candidates(board, cell);
      if (!next.length) return;
      if (!options || next.length < options.length) {
        choice = cell;
        options = next;
        if (next.length === 1) break;
      }
    }
    if (choice < 0) {
      if (++count === 1) first = [...board];
      return;
    }
    for (const digit of random ? shuffle(options, random) : options) {
      board[choice] = digit;
      visit();
      if (count >= limit) break;
    }
    board[choice] = 0;
  }
  if (cells.every(cell => !board[cell] || candidates(board, cell).includes(board[cell]))) visit();
  return { count, first };
}
export const solutionCount = board => search(board, 2).count;

export function singleMoves(board) {
  const options = cells.map(cell => board[cell] ? [] : candidates(board, cell));
  const moves = new Map();
  const add = (cell, digit, technique) => {
    const key = cell * 10 + digit;
    if (!moves.has(key)) moves.set(key, { cell, digit, technique });
  };
  for (const cell of cells) {
    if (options[cell].length === 1) add(cell, options[cell][0], 'naked');
  }
  for (const unit of units) {
    for (const digit of digits) {
      const possible = unit.filter(cell => options[cell].includes(digit));
      if (possible.length === 1) add(possible[0], digit, 'hidden');
    }
  }
  return [...moves.values()];
}

export function solveBySingles(input) {
  const board = [...input];
  let hiddenSteps = 0;
  while (board.includes(0)) {
    const [move] = singleMoves(board);
    if (!move) break;
    board[move.cell] = move.digit;
    if (move.technique === 'hidden') hiddenSteps++;
  }
  return { board, hiddenSteps };
}

function symmetricChild(digit, label, blankTarget) {
  const random = randomFor(label);
  for (let attempt = 0; attempt < 75; attempt++) {
    const anchor = Math.floor(random() * 81);
    const seeded = cells.map(cell => cell === anchor ? digit : 0);
    const solution = search(seeded, 1, random).first;
    const board = [...solution];
    // An odd target needs the center blank; keep the anchor and its opposite.
    if (anchor === 40) continue;
    if (blankTarget % 2) board[40] = 0;
    let blanks = blankTarget % 2;
    for (const cell of shuffle(cells.slice(0, 40), random)) {
      if (blanks >= blankTarget) break;
      const opposite = 80 - cell;
      if (cell === anchor || opposite === anchor) continue;
      board[cell] = board[opposite] = 0;
      if (solveBySingles(board).board.includes(0)) {
        board[cell] = solution[cell];
        board[opposite] = solution[opposite];
      } else {
        blanks += 2;
      }
    }
    if (blanks === blankTarget && solutionCount(board) === 1) {
      return { anchor, givens: board.join(''), solution: solution.join('') };
    }
  }
  throw new Error('Could not generate the requested child: ' + label);
}

export function authorJourney(seed = 'still-garden-full-01') {
  const solution = '528479136419635728367182945643958217892714563175263489954326871231897654786541392';
  const givens = '500470136010035008367102940040058207800700563075260000054306870230000650000040002';
  const doors = cells.map(cell => {
    const id = 'r' + (1 + Math.floor(cell / 9)) + 'c' + (1 + cell % 9);
    const digit = Number(solution[cell]);
    const tier = cell===0?'deliberate':cell%13===0?'quiet':cell%7===0?'deliberate':cell%3===1?'quiet':'steady';
    const target = {quiet:39,steady:47,deliberate:51}[tier] + (cell%2)*2;
    const child = cell===0
      ? {anchor:55,givens:'000600000000000023230017580500000230600030008027000005052490061910000000000006000',solution:'875623194169584723234917586548761239691235478327849615752498361916352847483176952'}
      : symmetricChild(digit, seed + ':' + id, target);
    return { id, cell, digit, trigger: givens[cell]==='0'?'placement':'clue', child };
  });
  return { version: 1, seed, parent: { givens, solution }, doors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(authorJourney(process.argv[2]), null, 2));
}

