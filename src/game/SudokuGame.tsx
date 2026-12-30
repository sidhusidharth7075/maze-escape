import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Lightbulb } from 'lucide-react';

const puzzle = [
  '530070000','600195000','098000060','800060003','400803001',
  '700020006','060000280','000419005','000080079',
];
const solution = [
  '534678912','672195348','198342567','859761423','426853791',
  '713924856','961537284','287419635','345286179',
];

type Board = number[][];
const makeBoard = (): Board => puzzle.map(row => [...row].map(Number));
const fixed = puzzle.map(row => [...row].map(value => value !== '0'));

export function SudokuGame({ onComplete }: { onComplete?: (result: { seconds: number; mistakes: number }) => void }) {
  const [board, setBoard] = useState<Board>(makeBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [complete, setComplete] = useState(false);
  const [showHints, setShowHints] = useState(false);

  useEffect(() => {
    if (complete) return;
    const timer = window.setInterval(() => setSeconds(value => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [complete]);

  const conflicts = useMemo(() => {
    const bad = new Set<string>();
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      const value = board[r][c];
      if (!value || fixed[r][c]) continue;
      const same = board[r].some((v, i) => i !== c && v === value)
        || board.some((row, i) => i !== r && row[c] === value)
        || (() => {
          const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
          for (let y = br; y < br + 3; y++) for (let x = bc; x < bc + 3; x++) if ((y !== r || x !== c) && board[y][x] === value) return true;
          return false;
        })();
      if (same) bad.add(r + '-' + c);
    }
    return bad;
  }, [board]);

  const enter = (value: number) => {
    if (!selected || complete) return;
    const [r, c] = selected;
    if (fixed[r][c]) return;
    const next = board.map(row => [...row]);
    next[r][c] = value;
    setBoard(next);
    if (value && value !== Number(solution[r][c])) setMistakes(v => v + 1);
    const won = next.every((row, y) => row.every((cell, x) => cell === Number(solution[y][x])));
    if (won) {
      setComplete(true);
      onComplete?.({ seconds, mistakes });
    }
  };

  const reset = () => { setBoard(makeBoard()); setSelected(null); setSeconds(0); setMistakes(0); setComplete(false); };
  const hint = () => {
    if (!selected || fixed[selected[0]][selected[1]] || complete) return;
    const [r, c] = selected;
    enter(Number(solution[r][c]));
    setShowHints(true);
  };
  const fmt = (value: number) => String(value).padStart(2, '0');

  return (
    <div className="sudoku-shell">
      <div className="sudoku-hud">
        <div><span>MODE</span><strong>CLASSIC 9×9</strong></div>
        <div><span>TIME</span><strong>{fmt(Math.floor(seconds / 60))}:{fmt(seconds % 60)}</strong></div>
        <div><span>MISTAKES</span><strong>{mistakes}</strong></div>
        <button onClick={reset}><RotateCcw size={14}/> NEW GAME</button>
      </div>
      <div className="sudoku-content">
        <div className="sudoku-board" role="grid" aria-label="Sudoku puzzle">
          {board.map((row, r) => row.map((value, c) => {
            const isSelected = selected?.[0] === r && selected?.[1] === c;
            const peer = selected && (selected[0] === r || selected[1] === c || (Math.floor(selected[0] / 3) === Math.floor(r / 3) && Math.floor(selected[1] / 3) === Math.floor(c / 3)));
            return <button key={r + '-' + c} role="gridcell" aria-label={`Row ${r + 1}, column ${c + 1}, ${value || 'empty'}`} className={['sudoku-cell', fixed[r][c] ? 'given' : 'editable', peer ? 'peer' : '', isSelected ? 'selected' : '', conflicts.has(r + '-' + c) ? 'conflict' : ''].join(' ')} onClick={() => setSelected([r, c])}>{value || ''}</button>;
          }))}
        </div>
        <div className="sudoku-side">
          <div className="sudoku-instructions"><span className="eyebrow"><i/> HOW TO PLAY</span><h3>Fill every row, column and 3×3 box.</h3><p>Use each number from 1 to 9 exactly once in every row, column and box.</p></div>
          <div className="sudoku-numbers">{[1,2,3,4,5,6,7,8,9].map(n => <button key={n} onClick={() => enter(n)} disabled={!selected || complete}>{n}</button>)}<button className="sudoku-erase" onClick={() => enter(0)} disabled={!selected || complete}>⌫</button></div>
          <button className="sudoku-hint" onClick={hint} disabled={!selected || complete}><Lightbulb size={15}/> REVEAL SELECTED CELL</button>
          <p className="sudoku-mistake-note">{showHints ? 'Hint used. Keep going!' : 'Select an empty square, then choose a number.'}</p>
        </div>
      </div>
      {complete && <div className="sudoku-complete"><div className="sudoku-complete-card"><CheckCircle2 size={34}/><span className="eyebrow">PUZZLE COMPLETE</span><h2>BRILLIANT WORK!</h2><p>Solved in {fmt(Math.floor(seconds / 60))}:{fmt(seconds % 60)} with {mistakes} mistakes.</p><button className="btn-primary" onClick={reset}>PLAY AGAIN ↗</button></div></div>}
    </div>
  );
}
