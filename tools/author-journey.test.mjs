import assert from 'node:assert/strict';
import test from 'node:test';
import { authorJourney, singleMoves, solutionCount, solveBySingles } from './author-journey.mjs';
import { readFileSync } from 'node:fs';
import { sets } from '../dist/puzzles.mjs';

const sparsePlaytest = JSON.parse(readFileSync(new URL('./sparse-playtest.json', import.meta.url), 'utf8'));

const pack = authorJourney();
const parse = text => [...text].map(Number);

test('fixed seed reproduces all 82 boards and doorway IDs', () => {
  assert.deepEqual(authorJourney(pack.seed), pack);
  assert.equal(pack.doors.length, 81);
  assert.equal(new Set(pack.doors.map(d => d.id)).size, 81);
  assert.equal(new Set(pack.doors.map(d => d.child.solution)).size, 81);
  assert.equal(new Set(pack.doors.map(d => d.child.givens.replace(/[1-9]/g, '1'))).size, 81);
});

test('every doorway has the right trigger and a uniquely solvable child with a matching given', () => {
  const { doors, parent } = pack;
  assert.equal(solutionCount(parse(parent.givens)), 1);
  assert.equal(solveBySingles(parse(parent.givens)).board.join(''), parent.solution);
  assert.equal(doors.filter(d => d.trigger === 'clue').length, 41);
  assert.equal(doors.filter(d => d.trigger === 'placement').length, 40);
  for (const [cell, door] of doors.entries()) {
    const { anchor, givens, solution } = door.child;
    const board = parse(givens);
    assert.equal(door.cell, cell);
    assert.equal(door.digit, Number(parent.solution[cell]));
    assert.equal(door.trigger, parent.givens[cell] === '0' ? 'placement' : 'clue');
    assert.equal(board[anchor], door.digit);
    assert.equal(board.filter(n => !n).length, [39, 43, 47][cell % 3]);
    assert.equal(board.map(Boolean).join(), board.map(Boolean).reverse().join(), door.id);
    assert.equal(solutionCount(board), 1, door.id);
    assert.equal(solveBySingles(board).board.join(''), solution, door.id);
  }
});

test('different routes can make a forced ordinary placement before finishing all jade doors', () => {
  const jade = pack.doors.filter(d => d.trigger === 'clue');
  const routes = [jade, [...jade].reverse(), [...jade.slice(13), ...jade.slice(0, 13)]];
  const firstOrdinarySquares = new Set();
  for (const route of routes) {
    const visible = Array(81).fill(0);
    const remainingJade = [...route];
    const visited = new Set();
    let revealedWhenInterleaved;
    while (visited.size < 81) {
      // The main board starts empty. Hidden jade can constrain a hidden
      // single's scope, but only ordinary squares can accept a digit.
      const playable = singleMoves(visible).find(move => pack.doors[move.cell].trigger === 'placement');
      const door = playable ? pack.doors[playable.cell] : remainingJade.shift();
      assert.ok(door, 'a valid move or a jade door is always available on this route');
      if (playable) {
        assert.equal(playable.digit, door.digit);
        if (revealedWhenInterleaved === undefined) {
          firstOrdinarySquares.add(door.cell);
          revealedWhenInterleaved = jade.length - remainingJade.length;
        }
      }
      assert.ok(!visited.has(door.id));
      visited.add(door.id);
      visible[door.cell] = door.digit;
    }
    assert.ok(revealedWhenInterleaved < jade.length);
    assert.equal(visible.join(''), pack.parent.solution);
  }
  assert.ok(firstOrdinarySquares.size > 1);
});

test('sparse playtest candidates keep the original solutions and matching doorway digits', () => {
  const expected = { pond: 23, rain: 27, snow: 24, geese: 25 };
  for (const [name, givens] of Object.entries(sparsePlaytest)) {
    const original = sets.wander[name];
    const board = parse(givens);
    assert.equal(board.length, 81);
    assert.equal(board.filter(Boolean).length, expected[name], name);
    assert.notEqual(board[0], 0, name);
    assert.ok(board.every((n, cell) => !n ||
      (!original.blanks.includes(cell) && n === original.solution[cell])), name);
    if (name !== 'pond') {
      assert.ok(board.every((n, cell) => Boolean(n) === Boolean(board[80 - cell])), name);
    }
    assert.equal(solutionCount(board), 1, name);
    const trace = solveBySingles(board);
    assert.deepEqual(trace.board, original.solution, name);
    assert.ok(trace.hiddenSteps > 0, name);
  }
  assert.deepEqual(Object.keys(sparsePlaytest), Object.keys(expected));
});
