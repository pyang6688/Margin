// Only explicit edits contain prose. No transcript snapshots go into extension storage.
const MarginState = (() => {
  const prefix = 'margin.1.';
  const portable = location.protocol === 'file:';
  const demo =
    portable || (location.pathname === '/practice.html' && location.protocol === 'chrome-extension:');
  const local = portable
    ? {
        async get(k) {
          const s = localStorage.getItem(k);
          return s ? { [k]: JSON.parse(s) } : {};
        },
        async set(rows) {
          for (const [k, v] of Object.entries(rows)) localStorage.setItem(k, JSON.stringify(v));
        },
        async remove(k) {
          localStorage.removeItem(k);
        },
      }
    : chrome.storage.local;
  function key(id) {
    return prefix + id;
  }
  // Only save identifiers for removed pairs. A saved answer can have its own
  // edit key, independent of the question key, when ChatGPT exposes both IDs.
  function discard(state, id, answerKey) {
    state.deleted[id] = answerKey || true;
    delete state.folds[id];
    delete state.edits[id + ':q'];
    delete state.edits[id + ':a'];
    if (typeof answerKey === 'string') delete state.edits[answerKey];
    if (state.pin === id) state.pin = '';
  }
  function clean(raw = {}) {
    const state = {
      folds: Object.create(null),
      edits: Object.create(null),
      deleted: Object.create(null),
      pin: '',
      open: false,
      axis: 'side',
      side: 0.41,
      stack: 0.42,
    };
    if (!raw || typeof raw !== 'object') return state;
    const id = (s) => typeof s === 'string' && /^[a-zA-Z0-9_:-]{1,160}$/.test(s);
    if (id(raw.pin)) state.pin = raw.pin;
    state.open = raw.open === true;
    state.axis = raw.axis === 'stack' ? 'stack' : 'side';
    for (const p of ['stack', 'side']) {
      if (Number.isFinite(raw[p])) state[p] = Math.max(0.18, Math.min(0.78, raw[p]));
    }
    for (const [k, v] of Object.entries(raw.folds || {})) {
      if (id(k) && (v === 'fold' || v === 'hide')) state.folds[k] = v;
    }
    for (const [k, v] of Object.entries(raw.edits || {})) {
      if (id(k) && typeof v === 'string' && v.length <= 100000) state.edits[k] = v;
    }
    for (const [k, v] of Object.entries(raw.deleted || {})) {
      if (id(k) && k.startsWith('q_') && (v === true || (id(v) && v.startsWith('a_')))) discard(state, k, v);
    }
    return state;
  }
  async function load(chat) {
    return clean((await local.get(key(chat)))[key(chat)] ?? (demo ? sample : {}));
  }
  async function save(chat, state, change) {
    const k = key(chat);
    // An older open tab, a view reset or a layout change must never undo a
    // deletion. Merge individual changes against the saved list under a lock.
    const write = async () => {
      const prior = (await local.get(k))[k];
      const deleted = demo && change?.restart ? {} : clean(prior).deleted;
      if (change?.remove) deleted[change.remove] = state.deleted[change.remove];
      if (change?.undo) delete deleted[change.undo];
      await local.set({ [k]: clean({ ...state, deleted }) });
    };
    if (!portable && navigator.locks) return navigator.locks.request('margin-save-view-v1', write);
    return write();
  }
  function subscribe(callback) {
    if (portable) {
      window.addEventListener('storage', (ev) => {
        if (ev.key?.startsWith(prefix)) callback(ev.key.slice(prefix.length), clean(JSON.parse(ev.newValue)));
      });
    } else {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        for (const [k, c] of Object.entries(changes)) {
          if (k.startsWith(prefix)) callback(k.slice(prefix.length), clean(c.newValue));
        }
      });
    }
  }
  function backup(rows) {
    const data = Object.create(null);
    for (const [k, v] of Object.entries(rows)) {
      if (
        k.startsWith(prefix) &&
        k !== key('practice') &&
        /^[a-zA-Z0-9_-]{1,150}$/.test(k.slice(prefix.length))
      ) {
        data[k] = clean(v);
      }
    }
    return data;
  }
  return { demo, key, load, save, subscribe, backup, clean, discard };
})();
