import { useEffect, useState } from 'react';
import { ArrowLeft, Crown, RefreshCw, Trophy } from 'lucide-react';
import { getGlobalScores, supabaseConfigured, type Score } from '../lib/supabase';

type Props = { onBack: () => void };

export function Leaderboard({ onBack }: Props) {
  const [scores, setScores] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setScores(await getGlobalScores());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  return (
    <section className="leaderboard-page">
      <div className="leaderboard-heading">
        <div>
          <div className="eyebrow"><span /> THE COMMUNITY</div>
          <h2><Trophy size={28} /> GLOBAL <em>LEADERBOARD</em></h2>
          <p>Only your best run counts. Can you reach the top?</p>
        </div>
        <button className="back-button" onClick={onBack}><ArrowLeft size={14} /> BACK</button>
      </div>
      {!supabaseConfigured && <div className="cloud-notice"><strong>Cloud setup needed</strong><p>Add your Supabase project URL and publishable/anon key to the Codespaces environment. Follow the setup guide in the repository README to enable the shared global rankings.</p></div>}
      <div className="leaderboard-table">
        <div className="leaderboard-row leaderboard-labels"><span>RANK / PLAYER</span><span>LEVEL</span><span>BEST TIME</span><span>MOVES</span></div>
        {loading ? <div className="leaderboard-empty">Loading rankings…</div> : error ? <div className="leaderboard-empty"><p>{error}</p><button className="back-button" onClick={() => void load()}><RefreshCw size={14}/> TRY AGAIN</button></div> : scores.length === 0 ? <div className="leaderboard-empty">No scores yet. Be the first to escape!</div> : scores.map((score, index) => (
          <div className="leaderboard-row" key={score.username + index}>
            <span className="rank-player"><b className={index === 0 ? 'rank-gold' : ''}>{index === 0 ? <Crown size={17}/> : String(index + 1).padStart(2, '0')}</b><strong>{score.username}</strong></span>
            <strong>{score.highest_level}</strong>
            <strong>{Math.floor(score.best_time / 60).toString().padStart(2, '0')}:{(score.best_time % 60).toString().padStart(2, '0')}</strong>
            <strong>{score.best_moves}</strong>
          </div>
        ))}
      </div>
      <p className="leaderboard-footnote">Ranked by highest level, then fastest recorded completion time. Top 50 players shown.</p>
    </section>
  );
}
