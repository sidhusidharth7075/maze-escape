import { useState } from 'react';
import { MazeGame } from './game/MazeGame';
import { ArrowRight, HelpCircle, Play, Sparkles } from 'lucide-react';

export default function App() {
  const [playing, setPlaying] = useState(false);
  const [help, setHelp] = useState(false);

  return (
    <main className="app">
      <header className="site-header">
        <a className="logo" href="/" onClick={(e) => { e.preventDefault(); setPlaying(false); }}>
          <span className="logo-icon">M</span><span>MAZE<span>ESCAPE</span></span>
        </a>
        <div className="header-right"><span className="online-dot" /> <span>PUZZLE ADVENTURE</span><button className="help-icon" onClick={() => setHelp((v) => !v)} aria-label="How to play"><HelpCircle size={19} /></button></div>
      </header>

      {!playing ? (
        <section className="landing">
          <div className="landing-copy">
            <div className="eyebrow"><span /> THINK FAST. FIND YOUR WAY.</div>
            <h1>LOST IN<br /><em>THE</em> MAZE<span>.</span></h1>
            <p className="landing-text">One maze. One key. One way out. Find your path through twisting corridors and escape before the maze wins.</p>
            <button className="btn-primary start-button" onClick={() => setPlaying(true)}><Play size={17} fill="currentColor" /> START YOUR ESCAPE <ArrowRight size={18} /></button>
            <div className="landing-facts"><div><strong>01</strong><span>FIND THE KEY</span></div><div><strong>02</strong><span>UNLOCK THE EXIT</span></div><div><strong>03</strong><span>ESCAPE!</span></div></div>
          </div>
          <div className="landing-art" aria-hidden="true">
            <div className="art-grid" />
            <div className="maze-preview">
              {['111111111','100010001','101010101','101000101','101110101','100010001','111111111'].map((line, i) => [...line].map((cell, j) => <span key={i + '-' + j} className={cell === '1' ? 'preview-wall' : 'preview-floor'} />))}
              <span className="preview-player">●</span><span className="preview-key">✦</span><span className="preview-exit">◎</span>
            </div>
            <div className="art-label label-key"><Sparkles size={13} /> GOLDEN KEY</div><div className="art-label label-exit">EXIT PORTAL ↗</div>
            <div className="art-orbit" />
          </div>
        </section>
      ) : (
        <section className="game-section">
          <div className="section-heading"><div><div className="eyebrow"><span /> THE CHALLENGE BEGINS</div><h2>FIND YOUR WAY <em>OUT</em></h2></div><button className="back-button" onClick={() => setPlaying(false)}>← MAIN MENU</button></div>
          <MazeGame />
        </section>
      )}

      {help && <div className="help-popover"><button onClick={() => setHelp(false)}>×</button><strong>HOW TO ESCAPE</strong><p>Use W A S D or the arrow keys to move through the corridors. Find the golden key, then reach the glowing green exit. Walls block your path. Press R to generate a fresh maze.</p></div>}
      <footer className="site-footer"><span>MAZE ESCAPE</span><span>EVERY TURN COUNTS <b>✦</b></span><span>PUZZLE PROTOTYPE · 0.1</span></footer>
    </main>
  );
}