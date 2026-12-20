// Provide the same native-style Copy target in the bundled practice chat.
for (const prompt of document.querySelectorAll('[data-user-message-bubble]')) {
  const row = MarginTheme.el('div', 'sample-actions');
  const copy = MarginTheme.btn('copy', '', 'Copy', async () => {
    try {
      await navigator.clipboard.writeText(MarginChat.plain(prompt));
      copy.replaceChildren(MarginTheme.icon('check'));
      setTimeout(() => copy.replaceChildren(MarginTheme.icon('copy')), 1300);
    } catch {
      copy.title = 'Select and copy the sample question manually.';
    }
  });
  copy.dataset.testid = 'copy-turn-action-button';
  row.append(copy);
  prompt.after(row);
}
for (const item of document.querySelectorAll('[data-response-body]')) MarginChat.typeset(item);
const sample = {
  open: true,
  axis: 'side',
  side: 0.41,
  stack: 0.42,
  pin: 'q_setup',
  folds: { q_setup: 'fold', q_meaning: 'fold' },
};
document.getElementById('reset').addEventListener('click', async () => {
  try {
    await MarginState.save('practice', sample, { restart: true });
  } catch {}
  location.reload();
});
