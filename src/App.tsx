import { useState } from 'react';
import { ArrowRight, HelpCircle, Play, Sparkles, UserRound } from 'lucide-react';
import { MazeGame } from './game/MazeGame';
import { Leaderboard } from './components/Leaderboard';
import { getPlayerProgress, saveGlobalScore, startGuestSession, supabaseConfigured } from './lib/supabase';

type Screen = 'home' | 'game';
const savedName = localStorage.getItem('maze-escape-username') ?? '';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [showNameEntry, setShowNameEntry] = useState(false);
  const [username, setUsername] = useState(savedName);
  const [activeName, setActiveName] = useState(savedName);
  const [guestId, setGuestId] = useState<string | null>(null);
  const [startLevel, setStartLevel] = useState(1);
  const [authBusy, setAuthBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [help, setHelp] = useState(false);

  const enterGame = async () => {
    const cleanName = username.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2 || cleanName.length > 18) {
      setNotice('Choose a name between 2 and 18 characters.');
      return;
    }
    setAuthBusy(true);
    setNotice('');
    try {
      const id = supabaseConfigured ? await startGuestSession() : null;
      setGuestId(id);
      const resumeAt = id ? await getPlayerProgress(id) : 1;
      setStartLevel(resumeAt);
      setActiveName(cleanName);
      localStorage.setItem('maze-escape-username', cleanName);
      setScreen('game');
      setShowNameEntry(false);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not start guest session.');
    } finally {
      setAuthBusy(false);
    }
  };

  const onLevelComplete = async (result: { level: number; time: number; moves: number }) => {
    if (!guestId) {
      setNotice('Your run is complete. Connect Supabase to publish it to the global leaderboard.');
      return;
    }
    try {
      await saveGlobalScore(guestId, activeName, result.level, result.time, result.moves);
      setNotice('Your score has been saved to the global leaderboard!');
    } catch (err) {
      console.error('MAZE ESCAPE score submission failed:', err);
      const message = err instanceof Error
        ? err.message
        : typeof err === 'object' && err !== null && 'message' in err && typeof err.message === 'string'
          ? err.message
          : 'Unknown database error. Check the browser console and Supabase policies.';
      setNotice(`Score could not be saved: ${message}`);
    }
  };

  return (
    <main className="app">
      <header className="site-header">
        <a className="logo" href="/" onClick={(event) => { event.preventDefault(); setScreen('home'); setShowNameEntry(false); }}>
          <span className="logo-icon">M</span><span>MAZE<span>ESCAPE</span></span>
        </a>
        <div className="header-right"><span className="online-dot" /> <span>PUZZLE ADVENTURE</span><button className="help-icon" onClick={() => setHelp((v) => !v)} aria-label="How to play"><HelpCircle size={19} /></button></div>
      </header>

      {screen === 'home' && (
        <section className="home-dashboard">
        <div className="landing">
          <div className="landing-copy">
            <div className="eyebrow"><span /> THINK FAST. FIND YOUR WAY.</div>
            <h1>LOST IN<br /><em>THE</em> MAZE<span>.</span></h1>
            <p className="landing-text">One maze. One key. One way out. Find your path through twisting corridors and escape before the maze wins.</p>
            {!showNameEntry ? (
              <div className="landing-actions">
                <button className="btn-primary start-button" onClick={() => { setNotice(''); setShowNameEntry(true); }}><Play size={17} fill="currentColor" /> PLAY AS GUEST <ArrowRight size={18} /></button>
               </div>
            ) : (
              <div className="guest-entry">
                <label htmlFor="guest-name">CHOOSE YOUR PLAYER NAME</label>
                <div className="guest-input-wrap"><UserRound size={17}/><input id="guest-name" value={username} maxLength={18} onChange={(event) => setUsername(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void enterGame(); }} placeholder="Your player name" autoFocus /></div>
                <p>Guest profile · No password required · 2–18 characters</p>
                <button className="btn-primary start-button" disabled={authBusy} onClick={() => void enterGame()}>{authBusy ? 'ENTERING…' : 'ENTER THE MAZE'} <ArrowRight size={18}/></button>
                <button className="cancel-entry" onClick={() => setShowNameEntry(false)}>CANCEL</button>
              </div>
            )}
            {notice && <p className="app-notice">{notice}</p>}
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
        </div>
        <Leaderboard compact />
        </section>
      )}

      {screen === 'game' && (
        <section className="game-section">
          <div className="section-heading"><div><div className="eyebrow"><span /> PLAYER: {activeName.toUpperCase()}</div><h2>FIND YOUR WAY <em>OUT</em></h2></div><div className="game-heading-actions"><button className="back-button" onClick={() => setScreen('home')}>← MAIN MENU</button></div></div>
          {notice && <p className="app-notice game-notice">{notice}</p>}
          <div className="game-dashboard">
            <div className="game-main"><MazeGame key={guestId ?? 'guest'} initialLevel={startLevel} onLevelComplete={(result) => void onLevelComplete(result)} /></div>
            <Leaderboard compact />
          </div>
        </section>
      )}


      {help && <div className="help-popover"><button onClick={() => setHelp(false)}>×</button><strong>HOW TO ESCAPE</strong><p>Use W A S D or the arrow keys to move through the corridors. Find the golden key, then reach the glowing green exit. Walls block your path. Hold a direction to keep moving. Press R to generate a fresh maze.</p></div>}
      <footer className="site-footer"><span>MAZE ESCAPE</span><span>EVERY TURN COUNTS <b>✦</b></span><span>PUZZLE PROTOTYPE · 0.2</span></footer>
    </main>
  );
}