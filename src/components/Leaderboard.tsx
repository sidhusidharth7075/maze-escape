import { useCallback, useEffect, useState } from 'react';
import { Crown, RefreshCw, Trophy, Wifi } from 'lucide-react';
import { getGlobalScores, supabase, supabaseConfigured, type GameScore } from '../lib/supabase';

type Props = { compact?: boolean; gameId?: string; title?: string; mode?: 'maze' | 'sudoku' };

export function Leaderboard({ compact = false, gameId = 'maze-escape', title = 'GAME LEADERBOARD', mode = 'maze' }: Props) {
  const [scores, setScores] = useState<GameScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      setScores(await getGlobalScores(gameId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    void load();
    const client = supabase;
    if (!client) return;
    const channel = client
      .channel(compact ? `leaderboard-${gameId}-home` : `leaderboard-${gameId}-page`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_scores' }, () => { void load(); })
      .subscribe();
    // A light refresh fallback keeps the list fresh if realtime is temporarily disconnected.
    const refresh = window.setInterval(() => { void load(); }, 30000);
    return () => {
      window.clearInterval(refresh);
      void client.removeChannel(channel);
    };
  }, [compact, load]);

  return (
    <aside className={compact ? 'leaderboard-panel leaderboard-compact' : 'leaderboard-panel leaderboard-full'}>
      <div className="leaderboard-panel-heading">
        <div><div className="eyebrow"><span /> THE COMMUNITY</div><h3><Trophy size={18}/> {title}</h3></div>
        <span className="live-indicator"><i /> LIVE</span>
      </div>
      {!supabaseConfigured && <div className="leaderboard-state">Connect Supabase to show global rankings.</div>}
      {supabaseConfigured && loading ? <div className="leaderboard-state">Loading rankings…</div>
        : error ? <div className="leaderboard-state"><p>{error}</p><button className="back-button" onClick={() => void load()}><RefreshCw size={13}/> RETRY</button></div>
        : scores.length === 0 ? <div className="leaderboard-state">No scores yet. Be the first to escape!</div>
        : <div className="leaderboard-list">
          {scores.slice(0, compact ? 10 : 50).map((score, index) => (
            <div className="leaderboard-item" key={score.username + index}>
              <span className={index === 0 ? 'leaderboard-rank rank-gold' : 'leaderboard-rank'}>{index === 0 ? <Crown size={15}/> : String(index + 1).padStart(2, '0')}</span>
              <strong className="leaderboard-player-name">{score.username}</strong>
              {mode === 'sudoku' ? <><span className="leaderboard-level">LV {score.highest_level}</span><span className="leaderboard-time">{score.wins}W · {Math.floor(score.best_time / 60).toString().padStart(2, '0')}:{(score.best_time % 60).toString().padStart(2, '0')}</span></> : <><span className="leaderboard-level">LV {score.highest_level}</span><span className="leaderboard-time">{Math.floor(score.best_time / 60).toString().padStart(2, '0')}:{(score.best_time % 60).toString().padStart(2, '0')}</span></>}
            </div>
          ))}
        </div>}
      <div className="leaderboard-panel-foot"><Wifi size={12}/> Updates automatically when scores change</div>
    </aside>
  );
}
