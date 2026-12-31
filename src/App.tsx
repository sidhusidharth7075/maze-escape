import { Leaderboard } from './components/Leaderboard';
import { useEffect, useState } from 'react';
import { ArrowRight, Gamepad2, HelpCircle, LockKeyhole, Mail, Play, Sparkles, UserRound } from 'lucide-react';
import { MazeGame } from './game/MazeGame';
import { SudokuGame } from './game/SudokuGame';
import { getPlayerAccountName, getPlayerProgress, registerWithEmail, verifySignupOtp, saveGlobalScore, saveSudokuScore, signInWithEmail, signOutAccount, supabase, supabaseConfigured } from './lib/supabase';

type Screen = 'home' | 'game' | 'sudoku';
type AuthMode = 'register' | 'login';
const savedName = localStorage.getItem('maze-escape-username') ?? '';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [checkingSession, setCheckingSession] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('register');
  const [username, setUsername] = useState(savedName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [activeName, setActiveName] = useState(savedName);
  const [guestId, setGuestId] = useState<string | null>(null);
  const [startLevel, setStartLevel] = useState(1);
  const [sudokuLevel, setSudokuLevel] = useState(1);
  const [authBusy, setAuthBusy] = useState(false);
  const [otpPending, setOtpPending] = useState(false);
  const [otp, setOtp] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [help, setHelp] = useState(false);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        if (!supabase) return;
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!active || !session?.user || session.user.is_anonymous || !session.user.email_confirmed_at) {
          if (session?.user?.is_anonymous) {
            await supabase.auth.signOut({ scope: 'local' });
          }
          return;
        }

        const id = session.user.id;
        const fallbackName =
          session.user.user_metadata?.username ||
          session.user.email?.split('@')[0]?.slice(0, 18) ||
          'Player';
        const [resumeAt, sudokuResumeAt, playerName] = await Promise.all([
          getPlayerProgress(id),
          getPlayerProgress(id, 'sudoku'),
          getPlayerAccountName(id, fallbackName),
        ]);
        if (!active) return;

        setGuestId(id);
        setStartLevel(resumeAt);
        setSudokuLevel(sudokuResumeAt);
        setActiveName(playerName);
        localStorage.setItem('maze-escape-username', playerName);
        setScreen('home');
      } catch (err) {
        console.error('Could not restore MAZE ESCAPE session:', err);
        if (active) setNotice('We could not restore your saved session. Please sign in again.');
      } finally {
        if (active) setCheckingSession(false);
      }
    };

    void restoreSession();
    return () => { active = false; };
  }, []);

  const enterAccount = async () => {
    const cleanName = username.trim().replace(/\\s+/g, ' ');
    const cleanEmail = (otpPending ? pendingEmail : email).trim().toLowerCase();
    if (!supabaseConfigured) {
      setNotice('Account services are unavailable. Check your Supabase environment settings.');
      return;
    }
    if (!otpPending && authMode === 'register' && (cleanName.length < 2 || cleanName.length > 18)) {
      setNotice('Choose a player name between 2 and 18 characters.');
      return;
    }
    if (!cleanEmail || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(cleanEmail)) {
      setNotice('Enter a valid email address.');
      return;
    }
    if (!otpPending && password.length < 8) {
      setNotice('Your password must be at least 8 characters.');
      return;
    }
    if (otpPending && !/^\\d{6,8}$/.test(otp.trim())) {
      setNotice('Enter the verification code from your email.');
      return;
    }

    setAuthBusy(true);
    setNotice('');
    try {
      let id: string;
      let playerName = cleanName;

      if (authMode === 'register' && !otpPending) {
        const result = await registerWithEmail(cleanEmail, password, cleanName);
        if (result.emailConfirmationRequired || !result.userId) {
          setPendingEmail(cleanEmail);
          setOtpPending(true);
          setOtp('');
          setNotice('We sent a verification code to your email. Enter it below to activate your account.');
          return;
        }
        id = result.userId;
      } else if (authMode === 'register' && otpPending) {
        id = await verifySignupOtp(cleanEmail, otp.trim());
        playerName = cleanName || pendingEmail.split('@')[0].slice(0, 18);
        setOtpPending(false);
        setOtp('');
      } else {
        id = await signInWithEmail(cleanEmail, password);
        playerName = await getPlayerAccountName(id, localStorage.getItem('maze-escape-username') || cleanEmail.split('@')[0].slice(0, 18));
      }

      setGuestId(id);
      const [resumeAt, sudokuResumeAt] = await Promise.all([getPlayerProgress(id), getPlayerProgress(id, 'sudoku')]);
      setStartLevel(resumeAt);
      setSudokuLevel(sudokuResumeAt);
      setActiveName(playerName);
      localStorage.setItem('maze-escape-username', playerName);
      setScreen('home');
      setShowAuth(false);
      setPassword('');
      setOtpPending(false);
      setOtp('');
      setPendingEmail('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not authenticate. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const onLevelComplete = async (result: { level: number; time: number; moves: number }) => {
    if (!guestId) {
      setNotice('Your run is complete, but your account is not connected. Sign in again to save progress.');
      return;
    }
    try {
      await saveGlobalScore(guestId, activeName, result.level, result.time, result.moves);
      setNotice('Your score has been saved to the global leaderboard!');
    } catch (err) {
      console.error('MAZE ESCAPE score submission failed:', err);
      const message = err instanceof Error ? err.message : 'Unknown database error. Check the browser console and Supabase policies.';
      setNotice(`Score could not be saved: ${message}`);
    }
  };

  const leaveAccount = async () => {
    try {
      await signOutAccount();
      setGuestId(null);
      setScreen('home');
      setShowAuth(true);
      setAuthMode('login');
      setNotice('You have signed out. Sign in with your email to continue your saved progress.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not sign out.');
    }
  };

  if (checkingSession) {
    return (
      <main className="app">
        <section className="landing-copy" aria-live="polite">
          <div className="eyebrow"><span /> MAZE ESCAPE</div>
          <h1>RESTORING<br /><em>YOUR</em> SESSION<span>.</span></h1>
          <p className="landing-text">Checking your saved player session…</p>
        </section>
      </main>
    );
  }

  return (
    <main className="app">
      <header className="site-header">
        <a className="logo" href="/" onClick={(event) => { event.preventDefault(); setScreen('home'); setShowAuth(false); }}>
          <span className="logo-icon">M</span><span>MAZE<span>ESCAPE</span></span>
        </a>
        <div className="header-right"><span className="online-dot" /> <span>MULTI-GAME ARCADE</span>{guestId && <button className="account-signout" onClick={() => void leaveAccount()}>SIGN OUT</button>}<button className="help-icon" onClick={() => setHelp((v) => !v)} aria-label="How to play"><HelpCircle size={19} /></button></div>
      </header>

      {screen === 'home' && (
        <section className="home-dashboard">
          <div className="home-main">
            <div className="landing">
              <div className="landing-copy">
                <div className="eyebrow"><span /> {guestId ? `WELCOME BACK, ${activeName.toUpperCase()}` : 'YOUR NEXT ADVENTURE STARTS HERE'}</div>
                <h1>{guestId ? <>READY TO<br /><em>PLAY</em> AGAIN<span>?</span></> : <>LOST IN<br /><em>THE</em> MAZE<span>.</span></>}</h1>
                <p className="landing-text">{guestId ? 'Your account is ready. Jump back into your maze, or explore the growing collection of games.' : 'One account. A growing world of games. Find your next challenge, track your progress, and compete with the community.'}</p>
                {!showAuth ? (
                  <div className="landing-actions">
                    {guestId ? (
                      <button className="btn-primary start-button" onClick={() => { setNotice(''); setScreen('game'); }}><Play size={17} fill="currentColor" /> OPEN MAZE ESCAPE <ArrowRight size={18} /></button>
                    ) : (
                      <>
                        <button className="btn-primary start-button" onClick={() => { setNotice(''); setShowAuth(true); setAuthMode('register'); }}><Play size={17} fill="currentColor" /> CREATE ACCOUNT <ArrowRight size={18} /></button>
                        <button className="account-login-link" onClick={() => { setNotice(''); setShowAuth(true); setAuthMode('login'); }}>ALREADY HAVE AN ACCOUNT? SIGN IN</button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="guest-entry account-entry">
                    <div className="auth-tabs">
                      <button className={authMode === 'register' ? 'active' : ''} disabled={otpPending} onClick={() => { setAuthMode('register'); setNotice(''); }}>CREATE ACCOUNT</button>
                      <button className={authMode === 'login' ? 'active' : ''} disabled={otpPending} onClick={() => { setAuthMode('login'); setNotice(''); }}>SIGN IN</button>
                    </div>
                    {authMode === 'register' && !otpPending && <><label htmlFor="account-name">PLAYER NAME</label><div className="guest-input-wrap"><UserRound size={17}/><input id="account-name" value={username} maxLength={18} onChange={(event) => setUsername(event.target.value)} placeholder="Your player name" /></div></>}
                    <label htmlFor="account-email">EMAIL ADDRESS</label>
                    <div className="guest-input-wrap"><Mail size={17}/><input id="account-email" type="email" autoComplete="email" value={otpPending ? pendingEmail : email} readOnly={otpPending} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
                    {otpPending ? <>
                      <label htmlFor="account-otp">EMAIL VERIFICATION CODE</label>
                      <div className="guest-input-wrap"><LockKeyhole size={17}/><input id="account-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\\D/g, '').slice(0, 8))} onKeyDown={(event) => { if (event.key === 'Enter') void enterAccount(); }} placeholder="Enter the code from your email" /></div>
                      <p>Enter the one-time code sent to {pendingEmail}. Check your spam folder if you cannot find it.</p>
                    </> : <>
                      <label htmlFor="account-password">PASSWORD</label>
                      <div className="guest-input-wrap"><LockKeyhole size={17}/><input id="account-password" type="password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void enterAccount(); }} placeholder="At least 8 characters" /></div>
                      <p>{authMode === 'register' ? 'One account keeps your game progress together.' : 'Sign in to access your games and saved progress.'}</p>
                    </>}
                    <button className="btn-primary start-button" disabled={authBusy} onClick={() => void enterAccount()}>{authBusy ? 'PLEASE WAIT…' : otpPending ? 'VERIFY EMAIL & CONTINUE' : authMode === 'register' ? 'REGISTER & SEND CODE' : 'SIGN IN & PLAY'} <ArrowRight size={18}/></button>
                    <button className="cancel-entry" onClick={() => { setShowAuth(false); setNotice(''); }}>CANCEL</button>
                  </div>
                )}
                {notice && <p className="app-notice">{notice}</p>}
                <div className="landing-facts"><div><strong>01</strong><span>DISCOVER</span></div><div><strong>02</strong><span>PLAY</span></div><div><strong>03</strong><span>COMPETE</span></div></div>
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
            <section className="arcade-rankings">
              <div className="library-heading">
                <div><div className="eyebrow"><span /> THE COMMUNITY</div><h2>ARCADE <em>LEADERBOARDS</em></h2></div>
                <span className="library-count">RANKINGS BY GAME</span>
              </div>
              <div className="arcade-ranking-grid">
                <Leaderboard compact gameId="maze-escape" title="MAZE ESCAPE" />
                <Leaderboard compact gameId="sudoku" title="SUDOKU" mode="sudoku" />
              </div>
            </section>
            <section className="game-library">
              <div className="library-heading"><div><div className="eyebrow"><span /> THE ARCADE</div><h2>CHOOSE YOUR <em>GAME</em></h2></div><span className="library-count">02 PLAYABLE · MORE COMING SOON</span></div>
              <div className="game-card-grid">
                <article className="game-card game-card-live">
                  <div className="game-card-art maze-card-art"><div className="mini-maze">✦</div><span className="game-status"><i /> PLAYABLE</span></div>
                  <div className="game-card-copy"><div className="game-card-kicker">PUZZLE · STRATEGY</div><h3>MAZE ESCAPE</h3><p>Find the golden key, solve the maze, and race to the exit.</p><button className="game-card-play" onClick={() => { setNotice(''); setScreen('game'); }}>PLAY NOW <ArrowRight size={16}/></button></div>
                </article>
                <article className="game-card game-card-live">
                  <div className="game-card-art sudoku-card-art"><div className="sudoku-card-grid">1 2 3<br/>4 5 6<br/>7 8 9</div><span className="game-status"><i /> PLAYABLE</span></div>
                  <div className="game-card-copy"><div className="game-card-kicker">NUMBER · LOGIC</div><h3>SUDOKU</h3><p>Fill the 9×9 grid. Every row, column and box needs numbers 1–9.</p><button className="game-card-play" onClick={() => { setNotice(''); setScreen('sudoku'); }}>PLAY NOW <ArrowRight size={16}/></button></div>
                </article>
                <article className="game-card game-card-soon">
                  <div className="game-card-art arena-card-art"><Gamepad2 size={48}/><span className="game-status">IN DEVELOPMENT</span></div>
                  <div className="game-card-copy"><div className="game-card-kicker">PARTY · MULTIPLAYER</div><h3>CHAOS ARENA</h3><p>Fast, funny multiplayer challenges are planned for the arcade.</p><span className="game-card-disabled">COMING SOON</span></div>
                </article>
                <article className="game-card game-card-soon">
                  <div className="game-card-art mystery-card-art"><Sparkles size={48}/><span className="game-status">NEW WORLD</span></div>
                  <div className="game-card-copy"><div className="game-card-kicker">MORE ADVENTURES</div><h3>UP NEXT</h3><p>More games will appear here and use the same player account.</p><span className="game-card-disabled">STAY TUNED</span></div>
                </article>
              </div>
            </section>
          </div>
        </section>
      )}

      {screen === 'game' && (
        <section className="game-section">
          <div className="section-heading"><div><div className="eyebrow"><span /> PLAYER: {activeName.toUpperCase()}</div><h2>FIND YOUR WAY <em>OUT</em></h2></div><div className="game-heading-actions"><button className="back-button" onClick={() => setScreen('home')}>← MAIN MENU</button></div></div>
          {notice && <p className="app-notice game-notice">{notice}</p>}
          <div className="game-dashboard">
            <div className="game-main"><MazeGame key={guestId ?? 'account'} initialLevel={startLevel} onLevelComplete={(result) => void onLevelComplete(result)} /></div>
            <Leaderboard compact gameId="maze-escape" title="MAZE ESCAPE RANKINGS" />
          </div>
        </section>
      )}

      {screen === 'sudoku' && (
        <section className="game-section">
          <div className="section-heading"><div><div className="eyebrow"><span /> PLAYER: {activeName.toUpperCase()}</div><h2>NUMBER <em>LOGIC</em></h2></div><div className="game-heading-actions"><button className="back-button" onClick={() => setScreen('home')}>← GAME LIBRARY</button></div></div>
          {notice && <p className="app-notice game-notice">{notice}</p>}
          <div className="game-dashboard">
            <div className="game-main"><SudokuGame key={sudokuLevel} level={sudokuLevel} onComplete={(result) => {
              if (!guestId) { setNotice('Puzzle completed. Sign in to save your Sudoku score.'); return; }
              void saveSudokuScore(guestId, activeName, result.level, result.seconds, result.mistakes)
                .then(() => setNotice(`Sudoku level ${result.level} saved to your leaderboard!`))
                .catch((err) => setNotice('Sudoku score could not be saved: ' + (err instanceof Error ? err.message : 'Unknown error')));
            }} onNext={() => { setSudokuLevel(level => level + 1); setNotice(''); }} /></div>
            <Leaderboard compact gameId="sudoku" title="SUDOKU RANKINGS" mode="sudoku" />
          </div>
        </section>
      )}

      {help && <div className="help-popover"><button onClick={() => setHelp(false)}>×</button><strong>HOW TO ESCAPE</strong><p>Use W A S D or the arrow keys to move through the corridors. Find the golden key, then reach the glowing green exit. Walls block your path. Hold a direction to keep moving. Press R to generate a fresh maze.</p></div>}
      <footer className="site-footer"><span>MAZE ESCAPE</span><span>EVERY TURN COUNTS <b>✦</b></span><span>PUZZLE PROTOTYPE · 0.2</span></footer>
    </main>
  );
}
