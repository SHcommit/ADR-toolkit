// Fixed operation names only. No payloads, paths, exceptions or document text.
function createDiagnostics(now = Date.now) {
  const waiting = new Set();
  const stages = Object.fromEntries(['index','search','read','save','move','preview']
    .map(name => [name, {attempts:0, failures:0, lastMs:null}]));
  let queue = Promise.resolve(), running = false, indexedAt = null;
  function exclusive(action) {
    const ticket = {at:now()};
    waiting.add(ticket);
    const pending = queue.then(async () => {
      waiting.delete(ticket);
      running = true;
      try { return await action(); }
      finally { running = false; }
    });
    queue = pending.catch(() => {});
    return pending;
  }
  async function measure(stage, action) {
    const stats = stages[stage];
    stats.attempts++;
    const started=now();
    try {
      const result = await action();
      if (stage === 'index') indexedAt = now();
      return result;
    } catch (error) {
      stats.failures++;
      throw error;
    } finally {stats.lastMs=Math.max(0,now()-started);}
  }
  function snapshot() {
    const first = waiting.values().next().value;
    return {stages:JSON.parse(JSON.stringify(stages)), indexedAt, running,
      waiting:waiting.size, oldestMs:first ? Math.max(0,now()-first.at) : 0};
  }
  return {exclusive, measure, snapshot};
}
module.exports = {createDiagnostics};
