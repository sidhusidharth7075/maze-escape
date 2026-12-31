import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && anonKey);
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

export type Score = {
  username: string;
  highest_level: number;
  best_time: number;
  best_moves: number;
  updated_at: string;
};

export type GameScore = Score & { score: number; wins: number };


export async function startGuestSession() {
  if (!supabase) return null;
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return session.user.id;
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (!data.user) throw new Error('Supabase did not return a user for the guest session.');
  return data.user.id;
}


export async function savePlayerProfile(userId: string, username: string) {
  if (!supabase) throw new Error('Account services are not configured.');
  const cleanName = username.trim().replace(/\\s+/g, ' ');
  if (cleanName.length < 2 || cleanName.length > 18) {
    throw new Error('Player name must be between 2 and 18 characters.');
  }
  const { error } = await supabase.from('player_profiles').upsert({
    user_id: userId,
    username: cleanName,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (error) {
    if (error.code === '23505') throw new Error('That player name is already taken. Choose another name.');
    throw error;
  }
  return cleanName;
}

export async function getPlayerProfileName(userId: string, fallback: string) {
  if (!supabase) return fallback;
  const { data, error } = await supabase.from('player_profiles')
    .select('username').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data?.username || fallback;
}

export async function saveGlobalScore(userId: string, username: string, level: number, time: number, moves: number) {
  if (!supabase) throw new Error('Global leaderboard is not configured yet.');
  const { data: current, error: readError } = await supabase
    .from('game_scores').select('*').eq('game_id', 'maze-escape').eq('user_id', userId).maybeSingle();
  if (readError) throw readError;

  const isHigher = !current || level > current.highest_level;
  const sameLevelFaster = current && level === current.highest_level && time < current.best_time;
  const next = {
    game_id: 'maze-escape',
    user_id: userId,
    username,
    score: Math.max(level, current?.score ?? 0),
    highest_level: Math.max(level, current?.highest_level ?? 0),
    best_time: isHigher ? time : sameLevelFaster ? time : current?.best_time ?? time,
    best_moves: isHigher ? moves : sameLevelFaster ? moves : current?.best_moves ?? moves,
    wins: current?.wins ?? 0,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from('game_scores').upsert(next, { onConflict: 'game_id,user_id' });
  if (error) throw error;
}

export async function getPlayerProgress(userId: string, gameId = 'maze-escape') {
  if (!supabase) return 1;
  const { data, error } = await supabase
    .from('game_scores')
    .select('highest_level')
    .eq('game_id', gameId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return Math.max(1, (data?.highest_level ?? 0) + 1);
}

export async function getGlobalScores(gameId = 'maze-escape') {
  if (!supabase) throw new Error('Global leaderboard is not configured yet.');
  let query = supabase
    .from('game_scores')
    .select('username, highest_level, best_time, best_moves, updated_at, score, wins')
    .eq('game_id', gameId);
  query = gameId === 'sudoku'
    ? query.order('highest_level', { ascending: false }).order('wins', { ascending: false }).order('best_time', { ascending: true })
    : query.order('highest_level', { ascending: false }).order('best_time', { ascending: true });
  const { data, error } = await query.limit(50);
  if (error) throw error;
  return (data ?? []) as GameScore[];
}


export async function saveSudokuScore(userId: string, username: string, level: number, seconds: number, mistakes: number) {
  if (!supabase) throw new Error('Global leaderboard is not configured yet.');
  const { data: current, error: readError } = await supabase
    .from('game_scores').select('score, wins, highest_level, best_time, best_moves')
    .eq('game_id', 'sudoku').eq('user_id', userId).maybeSingle();
  if (readError) throw readError;
  const { error } = await supabase.from('game_scores').upsert({
    game_id: 'sudoku',
    user_id: userId,
    username,
    score: (current?.score ?? 0) + 1,
    wins: (current?.wins ?? 0) + 1,
    highest_level: Math.max(current?.highest_level ?? 0, level),
    best_time: current?.best_time ? Math.min(current.best_time, seconds) : seconds,
    best_moves: current?.best_moves ? Math.min(current.best_moves, mistakes) : mistakes,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'game_id,user_id' });
  if (error) throw error;
}

export async function registerWithEmail(email: string, password: string, username: string) {
  if (!supabase) throw new Error('Account services are not configured.');
  // Registration always creates an email/password account; never upgrades an anonymous session.
  // Clear any leftover guest session first so it cannot be mistaken for the new account.
  const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
  if (signOutError) throw signOutError;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  if (data.session?.user) {
    await savePlayerProfile(data.session.user.id, username);
  }
  return {
    userId: data.session?.user.id ?? null,
    sessionActive: Boolean(data.session),
    emailConfirmationRequired: !data.session,
  };
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error('Account services are not configured.');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const metadataName = typeof data.user.user_metadata?.username === 'string'
    ? data.user.user_metadata.username
    : email.split('@')[0].slice(0, 18);
  const username = await savePlayerProfile(data.user.id, metadataName);
  return { userId: data.user.id, username };
}

export async function signOutAccount() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getPlayerAccountName(userId: string, fallback: string) {
  if (!supabase) return fallback;
  const { data: profile, error: profileError } = await supabase
    .from('player_profiles').select('username').eq('user_id', userId).maybeSingle();
  if (profileError) throw profileError;
  if (profile?.username) return profile.username;
  const { data, error } = await supabase
    .from('game_scores')
    .select('username')
    .eq('game_id', 'maze-escape')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.username || fallback;
}
