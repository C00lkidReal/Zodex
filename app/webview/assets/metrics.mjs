export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(x => String(x).padStart(2, '0')).join('-');
}

export function context(info) {
  const capacity = info?.modelContextWindow, used = info?.last?.totalTokens;
  if (!(capacity > 0) || !Number.isFinite(used) || used < 0) return null;
  return { capacity, used, remaining: Math.max(0, capacity - used), percent: Math.min(100, Math.round(100 * used / capacity)) };
}

const counts = x => ['inputTokens', 'cachedInputTokens', 'outputTokens'].map(k => Math.max(0, Number(x?.[k]) || 0));

// Total counters are cumulative for the thread. Only count new tokens; last is
// the current request, not necessarily the first request made today.
export function record(store, id, info, model, day, baseline) {
  if (!info?.total || !id) return;
  const total = counts(info.total);
  const prev = store.threads[id]?.total ?? (baseline?.total && counts(baseline.total));
  const delta = prev && total.every((v, i) => v >= prev[i]) ? total.map((v, i) => v - prev[i]) : counts(info.last || info.total);
  store.threads[id] = { day, total };
  if (!delta.some(Boolean)) return;
  const rows = store.days[day] ??= [];
  let row = rows.find(r => r.model === model);
  if (!row) rows.push(row = { model, input: 0, cached: 0, output: 0 });
  row.input += delta[0];
  row.cached += Math.min(delta[0], delta[1]);
  row.output += delta[2];
  const oldest = Object.keys(store.days).sort().at(-31);
  if (oldest) {
    for (const d of Object.keys(store.days)) if (d < oldest) delete store.days[d];
    for (const [key, item] of Object.entries(store.threads)) if (item.day < oldest) delete store.threads[key];
  }
}

export function estimate(row, rates) {
  if (!rates || !['input','cached','output'].every(k => Number.isFinite(rates[k]) && rates[k] >= 0)) return null;
  return ((row.input - row.cached) * rates.input + row.cached * rates.cached + row.output * rates.output) / 1e6;
}

export function agents(manager, now = Date.now()) {
  const all = new Map(manager?.threadStore?.threadsById || []);
  for (const chat of manager?.getCachedConversations() || []) {
    const meta = all.get(chat.id);
    all.set(chat.id, { ...meta, ...chat, source: chat.source ?? meta?.source });
  }
  const result = [];
  for (const thread of all.values()) {
    const spawn = thread.source?.subAgent?.thread_spawn;
    if (!spawn?.parent_thread_id) continue;
    const turn = thread.turns?.at(-1);
    const state = thread.threadRuntimeStatus?.type ?? thread.status?.type;
    const status = turn?.status || (state === 'active' ? 'inProgress' : state || 'idle');
    const running = status === 'inProgress';
    const started = turn?.turnStartedAtMs ?? (thread.createdAt < 1e12 ? thread.createdAt * 1000 : thread.createdAt);
    const elapsed = running ? now - started : turn?.durationMs;
    result.push({ id: thread.id, parent: spawn.parent_thread_id, name: spawn.agent_nickname || thread.title || thread.name || spawn.agent_role || 'Agent',
      status, running, started, elapsed, model: thread.latestModel, tokens: thread.latestTokenUsageInfo?.total?.totalTokens });
  }
  return result.sort((a,b) => Number(b.running) - Number(a.running) || b.started - a.started);
}
