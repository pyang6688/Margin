'use strict';
const byId = (id) => document.getElementById(id),
  S = MarginState;
const info = (txt) => (byId('info').textContent = txt);
let data = null;
async function openPanel() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const send = (action) => chrome.tabs.sendMessage(tab.id, { type: 'margin', action });
  const status = await send('status');
  if (!status?.ready) throw Error('No saved chat here');
  byId('state').textContent = status.count
    ? 'This tab has ' + status.count + ' loaded ' + (status.count === 1 ? 'exchange.' : 'exchanges.')
    : 'Waiting for messages. Try scrolling the chat or use two live tabs if available.';
  if (status.deleted) byId('state').textContent += ' ' + status.deleted + ' removed from your view.';
  byId('split').disabled = false;
  byId('split').textContent = status.open ? 'Close reference pane' : 'Split this chat';
  byId('hidden').disabled = false;
  byId('hidden').textContent = 'Hidden exchanges (' + status.hidden + ')';
  for (const id of ['split', 'hidden'])
    byId(id).onclick = async () => {
      try {
        await send(id);
        window.close();
      } catch {
        info('Refresh the chat and try again.');
      }
    };
  if (
    typeof chrome.tabs.createSplit === 'function' &&
    (tab.splitViewId == null || tab.splitViewId === -1) &&
    !tab.pinned
  ) {
    byId('native').hidden = false;
    byId('native').onclick = async () => {
      try {
        const { url } = await send('native');
        if (!url || new URL(url).origin !== 'https://chatgpt.com') throw Error();
        await chrome.tabs.create({ url, splitWithTabId: tab.id, windowId: tab.windowId });
        window.close();
      } catch {
        info('Could not split these tabs. Use the in-page Split control.');
      }
    };
  }
}
openPanel().catch(() => {
  byId('state').textContent =
    'Open a saved chat on chatgpt.com. If it was already open when you installed Margin, refresh it.';
});
byId('practice').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('practice.html') });
byId('export').onclick = async () => {
  try {
    const rows = S.backup(await chrome.storage.local.get(null));
    const blob = new Blob([JSON.stringify({ format: 'Margin-1', chats: rows }, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Margin-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    info('Exported settings for ' + Object.keys(rows).length + ' chats. Practice chat excluded.');
  } catch {
    info('Could not export this backup.');
  }
};
byId('import').onclick = () => byId('file').click();
byId('file').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  data = null;
  byId('verify').hidden = true;
  info('');
  try {
    if (file.size > 12 * 1024 * 1024) throw Error();
    const bundle = JSON.parse(await file.text());
    if (
      bundle.format !== 'Margin-1' ||
      !bundle.chats ||
      Array.isArray(bundle.chats) ||
      typeof bundle.chats !== 'object'
    )
      throw Error();
    const rows = S.backup(bundle.chats),
      keys = Object.keys(rows);
    if (
      keys.length !== Object.keys(bundle.chats).length ||
      !keys.length ||
      keys.some((k) => !bundle.chats[k] || !bundle.chats[k].folds || !bundle.chats[k].edits)
    )
      throw Error();
    const current = await chrome.storage.local.get(keys);
    byId('summary').textContent =
      'Import ' +
      keys.length +
      ' saved chats? This replaces the local view for ' +
      Object.keys(current).length +
      ' matching chats. Existing deletions stay in effect.';
    data = rows;
    byId('verify').hidden = false;
  } catch {
    info('Choose a valid, nonempty Margin JSON backup under 12 MB.');
  }
};
byId('cancel').onclick = () => {
  data = null;
  byId('verify').hidden = true;
};
byId('apply').onclick = async () => {
  if (!data) return;
  try {
    const current = await chrome.storage.local.get(Object.keys(data));
    const merged = Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k,
        S.clean({ ...v, deleted: { ...v.deleted, ...S.clean(current[k]).deleted } }),
      ]),
    );
    await chrome.storage.local.set(merged);
    info('Imported your saved views.');
    byId('cancel').click();
  } catch {
    info('Import failed. Check available extension storage.');
  }
};
