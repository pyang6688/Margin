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
