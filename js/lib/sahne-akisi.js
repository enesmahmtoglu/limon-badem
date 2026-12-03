export function createFlow(scenes) {
  const listeners = [];
  const flow = {
    current: null, index: -1, busy: false,
    onChange(fn) { listeners.push(fn); },
    async start() { return go(0, true); },
    next() { return go(flow.index + 1); },
    prev() { return go(flow.index - 1); },
    goto(id) { return go(scenes.findIndex((s) => s.id === id)); },
  };

  async function go(i, first = false) {
    if (flow.busy || i < 0 || i >= scenes.length || i === flow.index) return false;
    if (!first && flow.current?.canLeave && !flow.current.canLeave()) return false;
    flow.busy = true;
    try {
      if (flow.current) await flow.current.exit();
      flow.index = i; flow.current = scenes[i];
      await flow.current.enter();
    } finally { flow.busy = false; }
    for (const fn of listeners) fn(flow.index, flow.current.id);
    return true;
  }
  return flow;
}
