import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrthographicCamera } from 'three';
import { Float, Sparkles } from '@react-three/drei';
import { cellIsWall, cellKey, createMaze, type Cell, type Maze } from './maze';

const CELL = 1.1;

function toWorld(maze: Maze, cell: Cell) {
  return {
    x: (cell.col - (maze.cols - 1) / 2) * CELL,
    z: (cell.row - (maze.rows - 1) / 2) * CELL,
  };
}

function TopCamera({ maze }: { maze: Maze }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const extent = Math.max(maze.rows, maze.cols) * CELL;
    const ortho = camera as OrthographicCamera;
    camera.position.set(0, extent * 1.42, 0.001);
    camera.up.set(0, 0, -1);
    camera.lookAt(0, 0, 0);
    // Fit the entire maze inside the available canvas, with breathing room
    // so the outside boundary walls are never cropped by the board.
    ortho.zoom = Math.min(size.width, size.height) / (extent * 1.18);
    camera.updateProjectionMatrix();
  }, [camera, maze, size.width, size.height]);
  return null;
}

function MazeWorld({ maze, playerCell, hasKey }: { maze: Maze; playerCell: Cell; hasKey: boolean }) {
  const walls = useMemo(() => {
    const items: Cell[] = [];
    maze.grid.forEach((line, row) => line.forEach((value, col) => {
      if (value === 1) items.push({ row, col });
    }));
    return items;
  }, [maze]);
  const start = toWorld(maze, maze.start);
  const key = toWorld(maze, maze.key);
  const exit = toWorld(maze, maze.exit);
  const player = toWorld(maze, playerCell);

  return (
    <>
      <TopCamera maze={maze} />
      <ambientLight intensity={1.7} />
      <directionalLight position={[-8, 18, 9]} intensity={2.3} castShadow shadow-mapSize={[2048, 2048]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow>
        <planeGeometry args={[maze.cols * CELL, maze.rows * CELL]} />
        <meshStandardMaterial color="#222d49" roughness={0.95} />
      </mesh>
      {walls.map((wall) => {
        const p = toWorld(maze, wall);
        return (
          <group key={cellKey(wall)} position={[p.x, 0.58, p.z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[CELL * 0.98, 1.25, CELL * 0.98]} />
              <meshStandardMaterial color="#647ba9" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.64, 0]}>
              <boxGeometry args={[CELL * 0.98, 0.045, CELL * 0.98]} />
              <meshStandardMaterial color="#a7c0ed" emissive="#344c7b" emissiveIntensity={0.35} />
            </mesh>
          </group>
        );
      })}
      <group position={[start.x, 0.01, start.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.28, 0.4, 24]} />
          <meshStandardMaterial color="#82e8c2" emissive="#32a77c" emissiveIntensity={0.4} />
        </mesh>
      </group>
      {!hasKey && (
        <Float speed={2.2} rotationIntensity={0.35} floatIntensity={0.28}>
          <group position={[key.x, 0.42, key.z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.2, 0.065, 10, 24]} />
              <meshStandardMaterial color="#ffe16c" metalness={0.65} roughness={0.25} emissive="#a87518" emissiveIntensity={0.45} />
            </mesh>
            <mesh position={[0.24, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <boxGeometry args={[0.11, 0.35, 0.11]} />
              <meshStandardMaterial color="#ffe16c" metalness={0.6} />
            </mesh>
            <Sparkles count={10} scale={0.9} size={2.2} color="#ffe16c" />
          </group>
        </Float>
      )}
      <group position={[exit.x, 0.08, exit.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.43, 32]} />
          <meshStandardMaterial color={hasKey ? '#83f4b4' : '#fb7597'} emissive={hasKey ? '#34c987' : '#b42d56'} emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.08, 24]} />
          <meshStandardMaterial color={hasKey ? '#83f4b4' : '#fb7597'} emissive={hasKey ? '#34c987' : '#b42d56'} emissiveIntensity={0.7} />
        </mesh>
      </group>
      <group position={[player.x, 0.05, player.z]}>
        <mesh castShadow position={[0, 0.31, 0]}>
          <sphereGeometry args={[0.34, 22, 18]} />
          <meshStandardMaterial color="#ffbd59" roughness={0.65} />
        </mesh>
        <mesh castShadow position={[-0.12, 0.49, 0.18]}>
          <sphereGeometry args={[0.065, 12, 10]} />
          <meshStandardMaterial color="#25243a" />
        </mesh>
        <mesh castShadow position={[0.12, 0.49, 0.18]}>
          <sphereGeometry args={[0.065, 12, 10]} />
          <meshStandardMaterial color="#25243a" />
        </mesh>
        <mesh position={[0, 0.43, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.065, 0.016, 7, 14, Math.PI]} />
          <meshStandardMaterial color="#9b4c4b" />
        </mesh>
      </group>
    </>
  );
}

type Phase = 'playing' | 'won';
type MazeGameProps = { initialLevel?: number; onLevelComplete?: (result: { level: number; time: number; moves: number }) => void };
export function MazeGame({ initialLevel = 1, onLevelComplete }: MazeGameProps) {
  const [level, setLevel] = useState(initialLevel);
  const [seed, setSeed] = useState(0);
  const maze = useMemo(() => createMaze(level + seed), [level, seed]);
  const [playerCell, setPlayerCell] = useState<Cell>(maze.start);
  const [hasKey, setHasKey] = useState(false);
  const [phase, setPhase] = useState<Phase>('playing');
  const [seconds, setSeconds] = useState(0);
  const [moves, setMoves] = useState(0);
  const position = useRef<Cell>(maze.start);
  const keyRef = useRef(false);
  const phaseRef = useRef<Phase>('playing');
  const dragging = useRef(false);

  const reset = useCallback((nextLevel = level) => {
    setLevel(nextLevel);
    setSeed((v) => v + 1);
    const start = { row: 1, col: 1 };
    position.current = start;
    setPlayerCell(start);
    setHasKey(false);
    keyRef.current = false;
    setPhase('playing');
    phaseRef.current = 'playing';
    setSeconds(0);
    setMoves(0);
  }, [level]);

  const onMove = useCallback((direction: string) => {
    if (phaseRef.current !== 'playing') return;
    const delta = direction === 'up' ? [-1, 0] : direction === 'down' ? [1, 0] : direction === 'left' ? [0, -1] : [0, 1];
    const next = { row: position.current.row + delta[0], col: position.current.col + delta[1] };
    if (cellIsWall(maze, next.row, next.col)) return;

    position.current = next;
    setPlayerCell(next);
    setMoves((v) => v + 1);
    if (!keyRef.current && cellKey(next) === cellKey(maze.key)) {
      keyRef.current = true;
      setHasKey(true);
    }
    if (keyRef.current && cellKey(next) === cellKey(maze.exit)) {
      phaseRef.current = 'won';
      setPhase('won');
      onLevelComplete?.({ level, time: seconds, moves: moves + 1 });
    }
  }, [maze, level, seconds, moves, onLevelComplete]);


  const moveTowardPointer = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || phaseRef.current !== 'playing') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const extent = Math.max(maze.rows, maze.cols) * CELL * 1.18;
    const scale = extent / Math.min(rect.width, rect.height);
    const worldX = (event.clientX - rect.left - rect.width / 2) * scale;
    const worldZ = (event.clientY - rect.top - rect.height / 2) * scale;
    const target = {
      col: Math.max(0, Math.min(maze.cols - 1, Math.round(worldX / CELL + (maze.cols - 1) / 2))),
      row: Math.max(0, Math.min(maze.rows - 1, Math.round(worldZ / CELL + (maze.rows - 1) / 2))),
    };

    // Advance one cell at a time so dragging can never pass through a wall.
    let safety = maze.rows + maze.cols;
    while (safety-- > 0 && (position.current.row !== target.row || position.current.col !== target.col)) {
      const rowDiff = target.row - position.current.row;
      const colDiff = target.col - position.current.col;
      const direction = Math.abs(colDiff) > Math.abs(rowDiff)
        ? (colDiff < 0 ? 'left' : 'right')
        : (rowDiff < 0 ? 'up' : 'down');
      const before = position.current;
      onMove(direction);
      if (position.current === before || (position.current.row === before.row && position.current.col === before.col)) break;
    }
  }, [maze, onMove]);

  useEffect(() => {
    let repeatTimer: number | undefined;
    let heldDirection: string | null = null;
    const stopMoving = () => {
      if (repeatTimer !== undefined) window.clearInterval(repeatTimer);
      repeatTimer = undefined;
      heldDirection = null;
    };
    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const directions: Record<string, string> = {
        w: 'up', arrowup: 'up',
        s: 'down', arrowdown: 'down',
        a: 'left', arrowleft: 'left',
        d: 'right', arrowright: 'right',
      };
      if (key === 'r') {
        event.preventDefault();
        stopMoving();
        reset(level);
        return;
      }
      const direction = directions[key];
      if (direction) {
        event.preventDefault();
        if (heldDirection !== direction) {
          stopMoving();
          heldDirection = direction;
          onMove(direction);
          repeatTimer = window.setInterval(() => onMove(direction), 145);
        }
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) stopMoving();
    };
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', stopMoving);
    return () => {
      stopMoving();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', stopMoving);
    };
  }, [level, onMove, reset]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (phaseRef.current === 'playing') setSeconds((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="maze-shell">
      <div className="maze-top-hud">
        <div><span className="hud-label">LEVEL</span><strong>{String(level).padStart(2, '0')}</strong></div>
        <div><span className="hud-label">TIME</span><strong>{Math.floor(seconds / 60).toString().padStart(2, '0')}:{(seconds % 60).toString().padStart(2, '0')}</strong></div>
        <div><span className="hud-label">MOVES</span><strong>{moves}</strong></div>
        <div className={hasKey ? 'key-state found' : 'key-state'}>{hasKey ? 'KEY FOUND' : 'KEY MISSING'}</div>
      </div>
      <div className="maze-board" onPointerDown={(event) => { if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return; dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); moveTowardPointer(event); }} onPointerMove={moveTowardPointer} onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }} style={{ cursor: dragging.current ? 'grabbing' : 'grab' }}>
        <Canvas orthographic camera={{ position: [0, 20, 0], zoom: 42, near: 0.1, far: 100 }} dpr={[1, 1.5]} shadows>
          <color attach="background" args={['#19233d']} />
          <MazeWorld maze={maze} playerCell={playerCell} hasKey={hasKey} />
        </Canvas>
        {phase === 'won' && (
          <div className="maze-win-overlay">
            <div className="maze-win-card">
              <span className="eyebrow">LEVEL COMPLETE</span>
              <h2>YOU ESCAPED!</h2>
              <p>You found the key in {moves} moves and {seconds} seconds.</p>
              <button className="btn-primary" onClick={() => reset(level + 1)}>NEXT LEVEL <span>↗</span></button>
            </div>
          </div>
        )}
        <button className="restart-button" onClick={() => reset(level)}>↻ RESTART</button>
      </div>
      <div className="maze-controls">
        <div className="desktop-controls"><span className="control-key">W A S D</span><span>or</span><span className="control-key">ARROWS</span><span>MOVE · DRAG MOUSE</span><span className="control-key">R</span><span>RESTART</span></div>
        <div className="dpad">
          <button aria-label="Move up" onClick={() => onMove('up')}>↑</button>
          <div><button aria-label="Move left" onClick={() => onMove('left')}>←</button><button aria-label="Move down" onClick={() => onMove('down')}>↓</button><button aria-label="Move right" onClick={() => onMove('right')}>→</button></div>
        </div>
        <div className="objective-note">{hasKey ? 'The exit is unlocked. Find the green portal!' : 'Find the golden key to unlock the exit.'}</div>
      </div>
    </div>
  );
}