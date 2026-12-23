import {missionPeriod, weeklyPeriod} from './missions.js';

const aiRewards = [0, 15, 30, 50];
const finalReasons = new Set(['checkmate', 'draw', 'dead-position', 'automatic-draw', 'stalemate-loss', 'repetition', 'natural-draw', 'five', 'score', 'timeout', 'resigned', 'left', 'draw-claim']);

export function settleBoardReward({state, shop, persist}, match) {
  const {matchId, mode, level, players, endedAt, board, status} = match;
  const result = board.result;
  if (status !== 'ended' || !matchId || !finalReasons.has(result?.reason) || ![null, 0, 1].includes(result.winner)) return [];
  const day = missionPeriod(endedAt).key, week = weeklyPeriod(endedAt).key;
  const previous = state.boardRewards;
  const record = structuredClone(previous?.[week] ?? {matches: {}, days: {}, pairs: {}});
  if (Object.hasOwn(record.matches, matchId)) return [];
  const daily = record.days[day] ??= {pvp: {}, ai: {}, pairs: {}};
  const grants = [];
  const add = (player, amount, counters) => {
    if (!player?.id || !player.profileId || !state.wallets[player.profileId] || !amount) return;
    grants.push({player, amount});
    counters[player.id] = (counters[player.id] ?? 0) + 1;
  };
  if (mode === 'human' && players.every(p => p.id && p.profileId) && players[0].id !== players[1].id) {
    const pair = JSON.stringify(players.map(p => p.id).sort());
    if ((daily.pairs[pair] ?? 0) < 2 && (record.pairs[pair] ?? 0) < 5) {
      for (const [side, player] of players.entries()) {
        if ((daily.pvp[player.id] ?? 0) < 10) add(player, result.winner === null ? 20 : result.winner === side ? 60 : 0, daily.pvp);
      }
      if (grants.length) {
        daily.pairs[pair] = (daily.pairs[pair] ?? 0) + 1;
        record.pairs[pair] = (record.pairs[pair] ?? 0) + 1;
      }
    }
  } else if (mode === 'ai' && result.winner === 0 && players[0]?.id && (daily.ai[players[0].id] ?? 0) < 5) {
    add(players[0], aiRewards[level], daily.ai);
  }
  if (!grants.length) return [];
  const staged = grants.map(({player, amount}) => ({player, wallet: shop.stageRewards({accountId: player.id, profileId: player.profileId}, [{id: `board:${matchId}:${player.id}`, currency: 'copper', amount, reason: 'board-game', createdAt: endedAt}]), previous: state.wallets[player.profileId]}));
  record.matches[matchId] = true;
  state.boardRewards = {...previous, [week]: record};
  for (const entry of staged) state.wallets[entry.player.profileId] = entry.wallet;
  try { persist(); } catch (error) {
    if (previous === undefined) delete state.boardRewards; else state.boardRewards = previous;
    for (const entry of staged) state.wallets[entry.player.profileId] = entry.previous;
    throw error;
  }
  return grants.map(({player}) => player.id);
}
