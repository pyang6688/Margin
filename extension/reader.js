(() => {
  'use strict';
  if (document.querySelector('margin-ui')) return;
  const S = MarginState,
    C = MarginChat,
    { el, icon, btn, host, dark } = MarginTheme;
  const ui = host('margin-ui'),
    root = ui.shadowRoot;
  document.body.append(ui);
  const bar = el('div', 'bar' + (S.demo ? ' practice' : ''));
  const pane = el('section', 'pane'),
    handle = el('div', 'handle'),
    top = el('div', 'paneTop'),
    strip = el('div', 'strip');
  const pages = el('div', 'pages'),
    bottom = el(
      'div',
      'footnote',
      'The reference pane shows text loaded during this visit. Scroll the chat to load older exchanges.',
    );
  const menu = el('div', 'menu'),
    modal = el('dialog'),
    toast = el('div', 'toast');
  bar.setAttribute('aria-label', 'Margin tools');
  pane.setAttribute('aria-label', 'Chat reference');
  menu.setAttribute('aria-label', 'More actions');
  toast.setAttribute('role', 'status');
  handle.tabIndex = 0;
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-label', 'Resize reference pane');
  handle.title = 'Drag to resize · Double-click for equal panes · Arrow keys to adjust';
  pages.tabIndex = 0;
  pages.setAttribute('aria-label', 'Reference messages');
  pane.append(handle, top, strip, pages);
  root.append(bar, pane, menu, modal, toast);
  bar.hidden = pane.hidden = menu.hidden = toast.hidden = true;
  const grow = () => el('div', 'grow');
  const line = () => el('div', 'rule');
  const button = (i, t, f, c = '') => btn(i, '', t, f, 'only ' + c);
  let settings = S.clean(),
    chat = '',
    transcript = null,
    seq = 0,
    loaded = false,
    minimal = false;
  let active = new Map(),
    order = [],
    snapshots = new Map(),
    peek = new Set(),
    titles = new Map();
  let saved = '',
    pending = 0,
    alertTimer = 0,
    anchorBtn = null,
    headerStamp = '',
    stage = 0;
  let lastExternal = null;
  const priorNodes = new WeakMap();
  // Only for this visit. A recycled row may regain its message ID a frame
  // after it regains the prompt. Never match by position or prompt alone.
  const knownTurns = new Map();
  let lastOffsets = new WeakMap();
  function recoverId(key, question) {
    const id = knownTurns.get(key);
    if (id && settings.folds[id] === 'fold' && titles.get(id) && titles.get(id) === C.plain(question))
      return id.slice(2);
    return '';
  }
  const savedLabel = (id) => settings.edits[id + ':q'] || titles.get(id) || 'Exchange …' + id.slice(-6);
  const shorten = (t, len = 96) => {
    const s = t.replace(/\s+/g, ' ').trim();
    return s.slice(0, len) + (s.length > len ? '…' : '');
  };
  const current = (id) => active.get(id);
  const removed = (id) => !!settings.deleted[id];
  const omitted = (id) => removed(id) || settings.folds[id] === 'hide';
  const formatCount = () => Object.values(settings.folds).filter((x) => x === 'hide').length;
  function dismissToast() {
    clearTimeout(alertTimer);
    toast.hidden = true;
    toast.replaceChildren();
  }
  function notify(text, undo, delay) {
    dismissToast();
    toast.replaceChildren(el('span', '', text));
    if (undo)
      toast.append(
        btn('back', 'Undo', 'Undo last change', () => {
          dismissToast();
          undo();
        }),
      );
    toast.append(button('x', 'Dismiss', dismissToast));
    toast.hidden = false;
    alertTimer = setTimeout(dismissToast, delay ?? (undo ? 5900 : 3800));
  }
  function persist(deletion, rollback) {
    if (!chat || !loaded) return;
    const k = chat,
      v = S.clean(settings);
    saved = JSON.stringify(v);
    pending++;
    const generation = seq;
    S.save(k, v, deletion)
      .catch(() => {
        if (k === chat && generation === seq) {
          saved = '';
          rollback?.();
          notify('Chrome could not save this change. Check extension storage.');
        }
      })
      .finally(() => {
        pending--;
        if (!pending && lastExternal) {
          const [id, other] = lastExternal;
          lastExternal = null;
          if (id === chat && JSON.stringify(other) !== saved)
            S.load(id)
              .then((s) => sync(id, s))
              .catch(() => {});
        }
      });
  }
  function sync(id, v) {
    if (id !== chat || !loaded || JSON.stringify(v) === saved) return;
    if (pending) {
      lastExternal = [id, v];
      return;
    }
    saved = JSON.stringify(v);
    if (Object.keys(v.deleted).some((key) => !removed(key))) {
      closeMenu();
      if (modal.open) modal.close();
      dismissToast();
    }
    settings = v;
    peek.clear();
    refresh();
  }
  S.subscribe(sync);
  function closeMenu() {
    menu.hidden = true;
    anchorBtn = null;
  }
  function options(e, items) {
    if (!menu.hidden && anchorBtn === e.currentTarget) {
      closeMenu();
      return;
    }
    anchorBtn = e.currentTarget;
    const rect = anchorBtn.getBoundingClientRect();
    menu.origin = rect.top;
    menu.replaceChildren();
    for (const it of items) {
      if (!it) continue;
      if (it === '-') {
        menu.append(el('hr'));
        continue;
      }
      const [sym, label, go, cl] = it;
      menu.append(
        btn(
          sym,
          label,
          label,
          () => {
            closeMenu();
            go();
          },
          cl || '',
        ),
      );
    }
    menu.hidden = false;
    menu.style.left = '0px';
    menu.style.top = '0px';
    const w = menu.offsetWidth,
      h = menu.offsetHeight;
    menu.style.left = Math.max(6, Math.min(innerWidth - w - 8, rect.right - w + 10)) + 'px';
    menu.style.top =
      Math.max(
        6,
        Math.min(
          innerHeight - h - 6,
          rect.bottom + h + 10 > innerHeight ? rect.top - h - 6 : rect.bottom + 5,
        ),
      ) + 'px';
    menu.querySelector('button')?.focus({ preventScroll: true });
  }
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!menu.hidden && !e.composedPath().includes(menu) && !e.composedPath().includes(anchorBtn))
        closeMenu();
    },
    true,
  );
  function dismissMovedMenu() {
    if (
      !menu.hidden &&
      (!anchorBtn?.isConnected || Math.abs(anchorBtn.getBoundingClientRect().top - menu.origin) > 2)
    )
      closeMenu();
  }
  document.addEventListener('scroll', dismissMovedMenu, true);
  document.addEventListener('scroll', (e) => {
    const box = e.target === document ? document.scrollingElement : e.target;
    if (loaded && box?.contains(transcript)) lastOffsets.set(box, box.scrollTop);
  }, { capture: true, passive: true });
  pages.addEventListener('scroll', dismissMovedMenu);
  document.addEventListener(
    'keydown',
    (ev) => {
      if (ev.key !== 'Escape' || modal.open) return;
      if (!menu.hidden) {
        anchorBtn?.focus({ preventScroll: true });
        closeMenu();
      } else if (peek.size && !ev.target.closest('input,textarea,[contenteditable=true]')) {
        peek.clear();
        refresh();
      } else return;
      ev.stopPropagation();
      ev.preventDefault();
    },
    true,
  );
  modal.addEventListener('keydown', (e) => e.stopPropagation());
  modal.addEventListener('close', () => {
    if (!modal.open) modal.replaceChildren();
  });
  function dialog(title, desc) {
    closeMenu();
    modal.replaceChildren();
    const heading = el('div', 'overlayHeader');
    const titleNode = el('h2', '', title);
    titleNode.id = 'mg_title';
    modal.setAttribute('aria-labelledby', 'mg_title');
    heading.append(
      titleNode,
      grow(),
      button('x', 'Close dialog', () => modal.close()),
    );
    modal.append(heading, el('p', 'help', desc));
    if (!modal.open) modal.showModal();
  }
  function edit(id, role) {
    const pair = current(id),
      q = role === 'q',
      k = q ? id + ':q' : pair?.answerKey;
    if (!pair || (!q && !pair.parts.length)) return;
    const source = q ? C.plain(pair.q) : pair.parts.map(C.plain).join('\n\n');
    dialog(
      q ? 'Edit question locally' : 'Edit answer locally',
      'Only your view changes. The new text stays in this Chrome profile. Use plain text and wrap math in \\(…\\) or \\[…\\].',
    );
    const field = el('textarea');
    field.value = settings.edits[k] ?? source;
    field.maxLength = 100000;
    field.spellcheck = false;
    field.setAttribute('aria-label', 'Local text');
    const foot = el('div', 'footer');
    const accept = btn(
      'check',
      'Save locally',
      'Save locally',
      () => {
        const value = field.value;
        if (!value.trim() || value.length > 100000) {
          field.focus();
          return;
        }
        const previous = settings.edits[k];
        if (value === source) delete settings.edits[k];
        else settings.edits[k] = value;
        modal.close();
        persist();
        refresh();
        notify('Local view updated', () => {
          if (previous === undefined) delete settings.edits[k];
          else settings.edits[k] = previous;
          persist();
          refresh();
        });
      },
      'primary',
    );
    const hint = el('div', 'small');
    const check = () => {
      accept.disabled = !field.value.trim() || field.value.length > 100000;
      hint.textContent =
        field.value.length > 100000
          ? 'Shorten the text to 100,000 characters.'
          : 'Formatting is simplified. You can restore the original at any time.';
    };
    field.addEventListener('input', check);
    check();
    field.addEventListener('keydown', (ev) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') {
        ev.preventDefault();
        accept.click();
      }
    });
    if (settings.edits[k])
      foot.append(
        btn(
          'reset',
          'Restore original',
          'Restore original',
          () => {
            modal.close();
            revert(k);
          },
          'danger',
        ),
      );
    foot.append(
      grow(),
      btn('', 'Cancel', 'Cancel', () => modal.close()),
      accept,
    );
    modal.append(field, hint, foot);
    field.focus();
    field.setSelectionRange(0, 0);
  }
  function revert(k) {
    const prev = settings.edits[k];
    delete settings.edits[k];
    persist();
    refresh();
    notify('Original restored', () => {
      settings.edits[k] = prev;
      persist();
      refresh();
    });
  }
  function manage() {
    dialog(
      'Hidden exchanges',
      'Only hidden in this browser. You can restore a question and its reply together.',
    );
    const list = el('div', 'items');
    const ids = Object.keys(settings.folds).filter((k) => settings.folds[k] === 'hide');
    if (!ids.length) list.append(el('p', 'help', 'Nothing hidden in this chat.'));
    for (const id of ids) {
      const row = el('div', 'item');
      row.append(
        el('div', 'grow', shorten(savedLabel(id), 130)),
        btn('back', 'Restore', 'Restore exchange', () => {
          change(id, '');
          if (formatCount()) manage();
          else modal.close();
        }),
      );
      list.append(row);
    }
    modal.append(list);
    const foot = el('div', 'footer');
    if (ids.length > 1)
      foot.append(
        btn(
          'back',
          'Restore all',
          'Restore all hidden exchanges',
          () => {
            ids.forEach((id) => delete settings.folds[id]);
            modal.close();
            persist();
            refresh();
          },
          'positive',
        ),
      );
    foot.append(btn('', 'Done', 'Done', () => modal.close(), 'primary'));
    modal.append(foot);
  }
  function resetChat() {
    dialog(
      'Reset this chat?',
      'Reset local edits, folds, hidden items and split settings for this chat. Deleted Q&As will stay out of your Margin view.',
    );
    const foot = el('div', 'footer');
    foot.append(
      btn('', 'Cancel', 'Cancel', () => modal.close()),
      btn(
        'reset',
        'Reset view',
        'Reset this view',
        () => {
          const prev = settings;
          modal.close();
          peek.clear();
          settings = S.clean({ deleted: prev.deleted });
          persist();
          refresh();
          notify('View reset', () => {
            settings = prev;
            persist();
            refresh();
          });
        },
        'danger',
      ),
    );
    modal.append(foot);
  }
  function change(id, mode) {
    if (removed(id)) return;
    const previous = settings.folds[id],
      oldPin = settings.pin;
    peek.delete(id);
    if (mode) settings.folds[id] = mode;
    else delete settings.folds[id];
    if (mode === 'hide' && settings.pin === id) settings.pin = '';
    persist();
    refresh();
    if (mode === 'hide')
      notify('Exchange hidden in this browser', () => {
        if (previous) settings.folds[id] = previous;
        else delete settings.folds[id];
        if (oldPin === id) settings.pin = id;
        persist();
        refresh();
      });
  }
  function deleteButton(id, compact = false) {
    const control = btn(
      'clear',
      compact ? '' : 'Delete Q&A',
      'Delete Q&A',
      () => requestDelete(id),
      'deleteQA danger' + (compact ? ' only' : ''),
    );
    control.title = 'Delete this Q&A from Margin on this device. ChatGPT keeps the original.';
    control.setAttribute('aria-description', control.title);
    return control;
  }
  function requestDelete(id) {
    if (!loaded || removed(id) || C.surface().id !== chat) return;
    const pair = current(id) || snapshots.get(id);
    if (!pair) return;
    const answerKey = pair.answerKey?.startsWith('a_') ? pair.answerKey : true;
    const keys = [id + ':q', id + ':a'];
    if (answerKey !== true) keys.push(answerKey);
    const edits = Object.fromEntries(
      keys.filter((k) => Object.hasOwn(settings.edits, k)).map((k) => [k, settings.edits[k]]),
    );
    const generation = seq;
    function commit() {
      if (generation !== seq || removed(id) || C.surface().id !== chat) return;
      const priorFold = settings.folds[id],
        wasPinned = settings.pin === id;
      const priorTitle = titles.get(id);
      // A reference may be the last loaded copy if a long chat was windowed.
      const reference = !current(id) && snapshots.get(id);
      const restore = () => {
        if (generation !== seq || !removed(id)) return;
        delete settings.deleted[id];
        if (priorFold) settings.folds[id] = priorFold;
        if (wasPinned && !settings.pin) settings.pin = id;
        if (priorTitle) titles.set(id, priorTitle);
        if (reference && settings.open) snapshots.set(id, reference);
        Object.assign(settings.edits, edits);
        refresh();
      };
      const drop = () => {
        S.discard(settings, id, answerKey);
        refresh();
      };
      drop();
      persist({ remove: id }, restore);
      notify(
        'Q&A removed from Margin. ChatGPT keeps the original.',
        () => {
          restore();
          persist({ undo: id }, drop);
        },
        8000,
      );
    }
    if (!Object.keys(edits).length) return commit();
    dialog(
      'Delete this Q&A from Margin?',
      'This also deletes your saved local edits to this exchange. ChatGPT keeps the original question and answer.',
    );
    const foot = el('div', 'footer');
    const cancel = btn('', 'Cancel', 'Cancel', () => modal.close());
    foot.append(
      cancel,
      btn(
        'clear',
        'Delete Q&A and edits',
        'Delete Q&A and edits',
        () => {
          modal.close();
          commit();
        },
        'danger',
      ),
    );
    modal.append(el('div', 'excerpt', shorten(savedLabel(id), 160)), foot);
    cancel.focus();
  }
  function togglePeek(id) {
    if (peek.has(id)) peek.delete(id);
    else peek.add(id);
    refresh();
  }
  function pin(id) {
    const clear = settings.open && settings.pin === id;
    settings.pin = clear ? '' : id;
    settings.open = true;
    persist();
    refresh();
    pages.scrollTop = 0;
  }
  function split(axis) {
    // When opening, start near the passage under the reader's eyes.
    let near;
    if (!settings.open && !settings.pin) {
      const target = innerHeight * 0.32;
      near = [...active.values()].find(
        (p) => !omitted(p.id) && p.roots.at(-1).getBoundingClientRect().bottom > target,
      )?.id;
    }
    if (axis) settings.axis = axis;
    settings.open = true;
    persist();
    refresh();
    const card = snapshots.get(near)?.node;
    if (card?.isConnected)
      pages.scrollTop += card.getBoundingClientRect().top - pages.getBoundingClientRect().top - 16;
  }
  function closeSplit() {
    settings.open = false;
    closeMenu();
    persist();
    refresh();
  }
  function extra(e, id) {
    const live = current(id);
    options(e, [
      ['pin', settings.open && settings.pin === id ? 'Unpin' : 'Pin in reference', () => pin(id)],
      live && ['edit', 'Edit question locally', () => edit(id, 'q')],
      live?.parts.length && ['edit', 'Edit answer locally', () => edit(id, 'a')],
      '-',
      [
        settings.folds[id] ? 'open' : 'fold',
        settings.folds[id] ? 'Expand exchange' : 'Collapse exchange',
        () => change(id, settings.folds[id] ? '' : 'fold'),
      ],
      ['hide', 'Hide exchange', () => change(id, 'hide')],
      ['clear', 'Delete Q&A from Margin', () => requestDelete(id), 'danger'],
    ]);
  }
  function mainMenu(e) {
    const folded = Object.values(settings.folds).includes('fold');
    options(e, [
      ['side', 'Side by side', () => split('side')],
      ['stack', 'Stacked', () => split('stack')],
      '-',
      ['library', 'Hidden exchanges (' + formatCount() + ')', manage],
      folded && [
        'open',
        'Expand all folded',
        () => {
          const old = Object.keys(settings.folds).filter((k) => settings.folds[k] === 'fold');
          old.forEach((k) => delete settings.folds[k]);
          peek.clear();
          persist();
          refresh();
          notify('All folds expanded', () => {
            old.forEach((k) => (settings.folds[k] = 'fold'));
            persist();
            refresh();
          });
        },
      ],
      !settings.open && [
        'minus',
        'Minimize toolbar',
        () => {
          minimal = true;
          headerStamp = '';
          refresh();
        },
      ],
      ['reset', 'Reset this chat', resetChat, 'danger'],
    ]);
  }
  function summary(id) {
    const s = el('div', 'summary');
    const label = shorten(savedLabel(id), 120) || 'Folded question';
    s.append(
      btn('chevron', label, 'Peek at ' + label, () => togglePeek(id)),
      btn('peek', 'Peek', 'Peek temporarily', () => togglePeek(id), 'optional positive'),
      btn('open', 'Expand', 'Expand permanently', () => change(id, ''), 'optional'),
      deleteButton(id),
      button('dots', 'Exchange options', (ev) => extra(ev, id)),
    );
    return s;
  }
  function foldFromRow(id, closePeek = false) {
    if (closePeek) togglePeek(id);
    else change(id, 'fold');
    // After folding a many-screen reply from its footer, keep its summary reachable.
    const tools = current(id)?.tools;
    if (tools?.isConnected && tools.hasAttribute('data-mg-summary')) {
      tools.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
  }
  function inline(id) {
    if (settings.folds[id] === 'fold' && !peek.has(id)) return summary(id);
    const row = el('div', 'inline'),
      pinned = settings.open && settings.pin === id;
    if (peek.has(id))
      row.append(
        el('span', 'bubble', 'Preview'),
        btn('fold', 'Close peek', 'Close peek', () => foldFromRow(id, true), 'positive'),
        btn('open', 'Keep open', 'Keep expanded', () => change(id, '')),
      );
    else row.append(btn('fold', 'Collapse', 'Collapse exchange', () => foldFromRow(id)));
    row.append(
      btn(
        'pin',
        pinned ? 'Pinned' : 'Pin',
        pinned ? 'Unpin' : 'Pin in reference',
        () => pin(id),
        pinned ? 'on' : '',
      ),
      deleteButton(id),
      button('dots', 'Exchange options', (ev) => extra(ev, id)),
    );
    return row;
  }
  function revision(p, role, targets) {
    const key = role === 'a' ? p.answerKey : p.id + ':q';
    const text = settings.edits[key],
      before = targets[0],
      name = role === 'q' ? 'question' : 'answer';
    let copy = p[role + 'copy'];
    if (!text || !before) {
      copy?.remove();
      p[role + 'copy'] = null;
      for (const n of targets) n.removeAttribute('data-mg-off');
      return;
    }
    if (!copy) copy = p[role + 'copy'] = host('margin-revision');
    if (copy.nextSibling !== before) before.before(copy);
    if (copy.value !== text) {
      copy.value = text;
      const content = el('div', 'revision ' + (role === 'q' ? 'qrev' : ''));
      const title = el('div', 'revisionTitle');
      title.append(
        el('span', 'bubble', 'Local edit'),
        grow(),
        btn('edit', 'Edit', 'Edit ' + name + ' locally', () => edit(p.id, role)),
        btn('reset', 'Restore original', 'Restore original ' + name, () => revert(key)),
      );
      content.append(title, C.edited(text));
      copy.shadowRoot.replaceChildren(content);
    }
    for (const n of targets) n.setAttribute('data-mg-off', '');
  }
  function release(p, keepFold) {
    MarginPlacement.forget(p);
    p.tools?.remove();
    p.tail?.remove();
    p.qcopy?.remove();
    p.acopy?.remove();
    for (const n of [...p.roots, p.q, ...p.parts]) {
      n.removeAttribute('data-mg-off');
      if (n !== keepFold) n.removeAttribute('data-mg-fold');
    }
  }
  function decorate(p) {
    const { id, roots } = p,
      first = roots[0];
    if (removed(id)) {
      // Only suppress the host's nodes. Removing React-owned nodes would break
      // subsequent updates, including newly streamed answers.
      for (const root of roots) {
        root.removeAttribute('data-mg-fold');
        root.toggleAttribute('data-mg-off', true);
      }
      MarginPlacement.forget(p);
      for (const name of ['tools', 'tail', 'qcopy', 'acopy']) {
        p[name]?.remove();
        p[name] = null;
      }
      return;
    }
    const folded = settings.folds[id] === 'fold' && !peek.has(id);
    const hidden = settings.folds[id] === 'hide';
    const inside = first !== p.q && ![...first.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    first.toggleAttribute('data-mg-fold', inside && folded);
    for (const r of roots) r.toggleAttribute('data-mg-off', hidden || (folded && (!inside || r !== first)));
    if (hidden || folded) {
      MarginPlacement.forget(p);
      p.tail?.remove();
      p.qcopy?.remove();
      p.acopy?.remove();
    }
    if (hidden) {
      p.tools?.remove();
      return;
    }

    // Both surfaces dispatch to the same exchange ID and share state. A folded
    // pair has just one summary, kept inside the measured turn where possible.
    const sig = JSON.stringify([
      folded,
      peek.has(id),
      settings.open && settings.pin === id,
      folded ? shorten(savedLabel(id), 120) : '',
    ]);
    const controls = (key, position) => {
      const bar = p[key] || (p[key] = host('margin-actions'));
      if (bar.sig !== sig) {
        bar.sig = sig;
        bar.dataset.mgPlace = position;
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', 'Margin ' + position + ' controls');
        bar.toggleAttribute('data-mg-summary', folded);
        bar.toggleAttribute(
          'data-mg-small',
          !folded && !peek.has(id) && !(settings.open && settings.pin === id),
        );
        bar.shadowRoot.replaceChildren(inline(id));
      }
      return bar;
    };
    const prompt = controls('tools', folded ? 'summary' : 'prompt');
    if (folded) {
      for (const attr of ['data-mg-joined', 'data-mg-compact', 'data-mg-tiny']) prompt.removeAttribute(attr);
      if (inside) {
        if (prompt.parentNode !== first) first.prepend(prompt);
      } else if (prompt.nextSibling !== first) first.before(prompt);
      return;
    }
    revision(p, 'q', [p.q]);
    revision(p, 'a', p.parts);
    if (p.parts.length) controls('tail', 'answer');
    MarginPlacement.place(p);
  }

  // Keep read-only copies just for this visit, so a reference can outlive a virtualized turn.
  function remember(p) {
    const title = titles.get(p.id);
    let s = snapshots.get(p.id);
    if (!s || s.title !== title || p.dirty || s.answerKey !== p.answerKey) {
      const answer = el('div', 'answer');
      for (const part of p.parts) {
        const clean = C.project(part);
        if (clean) answer.append(clean);
      }
      C.typeset(answer);
      if (!s) s = { node: el('article', 'sheet') };
      Object.assign(s, { title, answerKey: p.answerKey, answer, signature: '' });
      snapshots.set(p.id, s);
      p.dirty = false;
    }
  }
  function showCard(id, s, i) {
    const orPin = settings.pin === id;
    const collapsed = settings.folds[id] === 'fold' && !peek.has(id) && !orPin;
    const changed = settings.edits[s.answerKey],
      text = savedLabel(id);
    const sig = JSON.stringify([collapsed, orPin, settings.folds[id], peek.has(id), text, changed, i]);
    if (s.signature !== sig) {
      s.signature = sig;
      s.node.classList.toggle('closed', collapsed);
      if (collapsed) s.node.replaceChildren(summary(id));
      else {
        const info = el('div', 'cardHead');
        info.append(
          el('span', 'ordinal', orPin ? 'Pinned exchange' : 'Exchange ' + String(i + 1).padStart(2, '0')),
        );
        if (settings.edits[id + ':q'] || changed) info.append(el('span', 'bubble', 'Local edit'));
        if (peek.has(id)) info.append(btn('fold', 'Close peek', 'Close peek', () => togglePeek(id)));
        if (!orPin)
          info.append(
            button(
              settings.folds[id] ? 'open' : 'fold',
              settings.folds[id] ? 'Expand permanently' : 'Collapse exchange',
              () => change(id, settings.folds[id] ? '' : 'fold'),
            ),
          );
        info.append(
          button('pin', orPin ? 'Unpin exchange' : 'Pin exchange', () => pin(id), orPin ? 'on' : ''),
          deleteButton(id, true),
          button('dots', 'Exchange options', (ev) => extra(ev, id)),
        );
        const question = el('div', 'question', text);
        C.typeset(question);
        s.node.replaceChildren(info, question);
        if (changed) s.node.append(C.edited(changed));
        else if (s.answer.textContent.trim()) s.node.append(s.answer);
        else s.node.append(el('p', 'small', 'The reply will appear here when it loads.'));
      }
    }
    return s.node;
  }
  function renderReference() {
    for (const p of active.values()) if (!removed(p.id)) remember(p);
    const ids = order.filter((id) => snapshots.has(id) && !omitted(id));
    const one = settings.pin;
    const visible = one ? (ids.includes(one) ? [one] : []) : ids;
    const stripKey = JSON.stringify([one, ids.map((id) => [id, shorten(savedLabel(id), 70)])]);
    if (strip.key !== stripKey) {
      strip.key = stripKey;
      strip.replaceChildren();
      if (one) {
        strip.append(
          icon('pin'),
          el('div', 'cut grow', shorten(savedLabel(one), 85)),
          btn('list', 'All exchanges', 'Show all exchanges', () => pin(one), 'positive sm'),
        );
      } else {
        const select = el('select');
        select.setAttribute('aria-label', 'Jump to an exchange');
        select.append(new Option('Jump to an exchange  ·  ' + ids.length, ''));
        ids.forEach((id, i) => select.append(new Option(i + 1 + '   ' + shorten(savedLabel(id), 70), id)));
        select.addEventListener('change', () => {
          const item = snapshots.get(select.value)?.node;
          if (item)
            pages.scrollTop += item.getBoundingClientRect().top - pages.getBoundingClientRect().top - 15;
          select.value = '';
        });
        strip.append(
          icon('list'),
          select,
          button('down', 'Latest loaded reply', () => {
            pages.scrollTop = pages.scrollHeight;
          }),
        );
      }
    }
    const children = visible.map((id, i) => showCard(id, snapshots.get(id), i));
    bottom.textContent = one
      ? children.length
        ? 'Pinned here while you scroll the live chat.'
        : 'This pin is saved. Scroll to the original question in the chat to load its text, or choose All exchanges.'
      : children.length
        ? 'Only questions loaded during this visit appear here. Scroll the live chat to bring in earlier replies.'
        : formatCount()
          ? 'Nothing visible. Open Hidden exchanges to restore a question.'
          : active.size && [...active.keys()].every(removed)
            ? 'No remaining Q&As in this part of the chat.'
            : 'Waiting for a question. Scroll the chat to load messages.';
    children.push(bottom);
    const keep = new Set(children);
    for (const child of [...pages.children]) if (!keep.has(child)) child.remove();
    children.forEach((node, i) => {
      if (pages.children[i] !== node) pages.insertBefore(node, pages.children[i] || null);
    });
  }

  // Size the app and the reader independently. No DOM reparenting of the original chat.
  const html = document.documentElement;
  let fitted = [],
    fitRoot = null,
    layoutAxis = '',
    drag = null;
  function clearFit() {
    for (const n of fitted) {
      n.removeAttribute('data-mg-fit');
      n.removeAttribute('data-mg-edge');
    }
    fitted = [];
    fitRoot = null;
    html.removeAttribute('data-mg-axis');
    html.style.removeProperty('--mg-size');
  }
  function fit() {
    if (fitRoot === transcript && fitted.length) return;
    clearFit();
    fitRoot = transcript;
    const box =
      transcript?.closest('[data-app-action-timeline-scroll][role="region"]') ||
      transcript?.closest('main') ||
      transcript;
    for (let n = box; n && n !== document.body && n !== html; n = n.parentElement) {
      const style = getComputedStyle(n);
      if (style.position === 'fixed' && parseFloat(style.right) === 0 && parseFloat(style.bottom) === 0)
        n.setAttribute('data-mg-edge', '');
      fitted.push(n);
      n.setAttribute('data-mg-fit', '');
    }
  }
  function geometry(frac) {
    if (!settings.open) return;
    fit();
    const side = layoutAxis === 'side',
      size = side ? innerWidth : innerHeight;
    const min = Math.min(Math.round(size * 0.42), side ? 310 : 192);
    const max = Math.max(min, Math.min(Math.round(size * 0.78), size - (side ? 470 : 295)));
    const target = Math.round(Math.min(max, Math.max(min, size * (frac ?? settings[layoutAxis]))));
    html.dataset.mgAxis = layoutAxis;
    html.style.setProperty('--mg-size', target + 'px');
    pane.className = 'pane ' + layoutAxis;
    pane.style.setProperty('--size', target + 'px');
    handle.setAttribute('aria-valuenow', Math.round((100 * target) / size));
    handle.setAttribute('aria-valuemin', Math.round((100 * min) / size));
    handle.setAttribute('aria-valuemax', Math.round((100 * max) / size));
    handle.setAttribute('aria-orientation', side ? 'vertical' : 'horizontal');
    return target / size;
  }
  function pointer(e) {
    return layoutAxis === 'side' ? 1 - e.clientX / innerWidth : 1 - e.clientY / innerHeight;
  }
  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, start: pointer(e), initial: geometry() };
    html.dataset.mgDrag = layoutAxis;
  });
  handle.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.frac = geometry(drag.initial + pointer(e) - drag.start);
  });
  function stopDrag(e) {
    if (!drag || (e && drag.id !== e.pointerId)) return;
    if (drag.frac != null && settings.open && e?.type !== 'pointercancel') {
      settings[layoutAxis] = drag.frac;
      persist();
    }
    drag = null;
    html.removeAttribute('data-mg-drag');
    geometry();
  }
  for (const evt of ['pointerup', 'lostpointercapture', 'pointercancel'])
    handle.addEventListener(evt, stopDrag);
  handle.addEventListener('dblclick', () => {
    settings[layoutAxis] = geometry(0.5);
    persist();
  });
  handle.addEventListener('keydown', (ev) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(ev.key)) return;
    ev.preventDefault();
    ev.stopPropagation();
    const f =
      ev.key === 'Home'
        ? 0
        : ev.key === 'End'
          ? 1
          : geometry() + (['ArrowLeft', 'ArrowUp'].includes(ev.key) ? 0.04 : -0.04);
    settings[layoutAxis] = geometry(f);
    persist();
  });
  function header() {
    layoutAxis = innerWidth < 780 ? 'stack' : settings.axis;
    const count = formatCount();
    const key = JSON.stringify([layoutAxis, count, settings.open, minimal, S.demo, innerWidth < 780]);
    if (headerStamp === key) return;
    headerStamp = key;
    const h = () =>
      btn(
        'library',
        count ? String(count) : '',
        'Hidden exchanges',
        manage,
        'sm ' + (count ? 'positive' : 'only'),
      );
    bar.hidden = settings.open;
    pane.hidden = !settings.open;
    if (settings.open) {
      const title = el('div', 'mark');
      title.append(icon('logo'), el('span', '', 'Reference'));
      const isSide = layoutAxis === 'side';
      const rotate = button(
        isSide ? 'stack' : 'side',
        isSide ? 'Switch to stacked' : 'Switch to side by side',
        () => {
          if (innerWidth < 780) {
            notify('Widen this window for side-by-side reading.');
            return;
          }
          split(isSide ? 'stack' : 'side');
        },
      );
      top.replaceChildren(
        title,
        h(),
        rotate,
        button('dots', 'Reader options', mainMenu),
        line(),
        button('x', 'Close split', closeSplit),
      );
    } else {
      bar.classList.toggle('minimal', minimal);
      if (minimal)
        bar.replaceChildren(
          button(
            'logo',
            'Show Margin toolbar',
            () => {
              minimal = false;
              refresh();
            },
            'positive',
          ),
        );
      else
        bar.replaceChildren(
          btn(layoutAxis, 'Split', 'Split this chat', () => split(), 'primary'),
          h(),
          button('dots', 'Reader options', mainMenu),
        );
    }
  }
  let hasSavedRows = false;
  function refresh() {
    if (!loaded || !chat) return;
    hasSavedRows = Object.keys(settings.folds).length > 0 || Object.keys(settings.deleted).length > 0;
    for (const id of Object.keys(settings.deleted)) {
      snapshots.delete(id);
      peek.delete(id);
      titles.delete(id);
    }
    for (const p of active.values()) decorate(p);
    header();
    if (settings.open) {
      geometry();
      renderReference();
    } else {
      if (fitRoot) clearFit();
      snapshots.clear();
      pages.replaceChildren();
      strip.key = '';
    }
  }
  function cleanup() {
    loaded = false;
    seq++;
    closeMenu();
    dismissToast();
    modal.close();
    drag = null;
    html.removeAttribute('data-mg-drag');
    // An SPA may retain the previous conversation for a moment after the URL changes.
    for (const p of active.values()) {
      priorNodes.set(p.q, { chat, id: p.id, text: titles.get(p.id) });
      release(p);
    }
    active.clear();
    knownTurns.clear();
    lastOffsets = new WeakMap();
    hasSavedRows = false;
    peek.clear();
    snapshots.clear();
    titles.clear();
    order = [];
    pages.replaceChildren();
    strip.replaceChildren();
    strip.key = '';
    clearFit();
    bar.hidden = true;
    pane.hidden = true;
    headerStamp = '';
    minimal = false;
    chat = '';
    settings = S.clean();
    saved = '';
    transcript = null;
  }
  // On remount, a previously folded exchange can be measured at its full height
  // before this scan. Keep a visible turn fixed while restoring saved folds.
  function preserveReadingPosition(pairs) {
    if (!active.size) return;
    const changing = new Set();
    for (const p of pairs) {
      const hide = removed(p.id) || settings.folds[p.id] === 'hide';
      const fold = settings.folds[p.id] === 'fold' && !peek.has(p.id);
      if (!hide && !fold) continue;
      for (const node of p.roots) {
        if (!node.hasAttribute('data-mg-off') && !node.hasAttribute('data-mg-fold')) changing.add(node);
      }
    }
    if (!changing.size) return;
    const doc = document.scrollingElement;
    let box = transcript;
    while (box && box !== doc) {
      if (box.scrollHeight > box.clientHeight && /^(auto|scroll|overlay)$/.test(getComputedStyle(box).overflowY))
        break;
      box = box.parentElement;
    }
    if (!box || box.scrollTop <= 0 || box.scrollHeight - box.clientHeight - box.scrollTop <= 1) return;
    // If the host has not raised scrollTop for the transient full-height
    // row, folding it already restores the old view. Subtracting its height
    // again would move the reader upward once per replacement.
    const previous = lastOffsets.get(box);
    if (previous !== undefined && box.scrollTop <= previous + 1) return;
    const origin = () => box === doc ? 0 : box.getBoundingClientRect().top + box.clientTop;
    const top = origin(), bottom = top + box.clientHeight;
    if (![...changing].some(n => n.getBoundingClientRect().top < top)) return;
    for (const p of pairs) {
      for (const node of p.roots) {
        if (changing.has(node)) continue;
        const rect = node.getBoundingClientRect();
        if (rect.height <= 0 || rect.bottom <= top || rect.top >= bottom) continue;
        const y = rect.top - top;
        return () => {
          if (!box.isConnected || !box.contains(node) || !node.getClientRects().length) return;
          // Native anchoring can already have compensated for some or all of the change.
          const delta = node.getBoundingClientRect().top - origin() - y;
          if (delta < -1) {
            const target = box.scrollTop + delta;
            // scrollHeight rounds fractional heights. Avoid accumulating a
            // pixel of drift when the same turn is repeatedly recycled.
            const exact = previous !== undefined && Math.abs(target - previous) <= 1;
            box.scrollTo({ top: exact ? previous : target, behavior: 'instant' });
          }
          lastOffsets.set(box, box.scrollTop);
        };
      }
    }
  }
  function mount(surface) {
    transcript = surface.root;
    const pairs = C.collect(transcript, recoverId).filter((p) => {
      const old = priorNodes.get(p.q);
      return !old || old.chat === chat || old.id !== p.id || old.text !== C.plain(p.q);
    });
    const restorePosition = preserveReadingPosition(pairs);
    const next = new Map(
      pairs.map((p) => {
        p.dirty = true;
        return [p.id, p];
      }),
    );
    for (const [id, old] of active) {
      const p = next.get(id);
      if (
        p &&
        old.answerKey === p.answerKey &&
        old.q === p.q &&
        p.roots.length === old.roots.length &&
        p.roots.every((n, i) => n === old.roots[i]) &&
        old.parts.length === p.parts.length &&
        p.parts.every((n, i) => n === old.parts[i])
      )
        next.set(id, old);
      else if (p && old.tools?.hasAttribute('data-mg-summary') && settings.folds[id] === 'fold' && !peek.has(id)) {
        // Keep the existing row and controls if just the answer subtree changed.
        p.tools = old.tools;
        old.tools = null;
        release(old, p.roots[0]);
      } else release(old);
    }
    active = next;
    let prev = '';
    const ids = [...active.keys()];
    for (const [id, p] of active) {
      if (!order.includes(id)) {
        const after = prev ? order.indexOf(prev) + 1 : -1;
        const following = after === -1 ? ids.find((k) => order.includes(k)) : null;
        if (after >= 0) order.splice(after, 0, id);
        else if (following) order.splice(order.indexOf(following), 0, id);
        else order.push(id);
      }
      prev = id;
      if (p.turnKey) knownTurns.set(p.turnKey, id);
      if (removed(id)) continue;
      const text = C.plain(p.q);
      if (text || !titles.has(id)) titles.set(id, text || 'Question');
    }
    refresh();
    restorePosition?.();
  }
  async function scan() {
    stage = 0;
    if (!ui.isConnected) document.body.append(ui);
    const surface = C.surface();
    if (chat !== surface.id) {
      cleanup();
      chat = surface.id;
      if (!chat) return;
      const id = chat,
        generation = seq;
      let value,
        failed = false;
      try {
        value = await S.load(id);
      } catch {
        value = S.clean();
        failed = true;
      }
      if (seq !== generation || C.surface().id !== id) {
        queue();
        return;
      }
      settings = value;
      saved = JSON.stringify(value);
      loaded = true;
      mount(C.surface());
      if (failed) notify('Storage unavailable. This session may not persist.');
    } else if (loaded) mount(surface);
  }
  function queue(wait = 95) {
    if (stage) return;
    stage = setTimeout(scan, wait);
  }
  let immediateScans = 0;
  const observer = new MutationObserver((records) => {
    let needsScan = false;
    let restoreNow = false;
    for (const r of records) {
      if (r.type === 'attributes' && r.target === html) {
        if (r.attributeName === 'class' || r.attributeName === 'data-theme')
          document.querySelectorAll('margin-actions,margin-ui,margin-revision').forEach(dark);
        continue;
      }
      const n = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      if (!n || n.closest('margin-ui,margin-actions,margin-revision,[contenteditable="true"],form,textarea'))
        continue;
      if (
        r.type === 'childList' &&
        [...r.addedNodes, ...r.removedNodes].every(
          (a) => a.nodeType === 1 && a.matches('margin-ui,margin-actions,margin-revision'),
        )
      ) {
        // If the page removed just our summary, repair it. Ignore moves and
        // removals that we made while switching between open and folded.
        if (n.hasAttribute('data-mg-fold') && !n.querySelector(':scope > margin-actions[data-mg-summary]'))
          needsScan = restoreNow = true;
        continue;
      }
      if (!restoreNow && hasSavedRows && (transcript?.contains(n) || !transcript?.isConnected))
        restoreNow = C.insertsTurn(r);
      if (settings.open) {
        for (const p of active.values()) {
          if (p.parts.some((part) => part.contains(n))) {
            p.dirty = true;
            break;
          }
        }
      }
      needsScan = true;
    }
    // Restore saved folds before the first paint or ResizeObserver measurement.
    // Limit same-task reentry if another observer keeps replacing our changes.
    if (restoreNow && loaded && immediateScans < 3) {
      immediateScans++;
      if (immediateScans === 1) setTimeout(() => { immediateScans = 0; }, 0);
      clearTimeout(stage);
      scan();
    } else if (needsScan) queue();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [
      'data-turn-key',
      'data-testid',
      'aria-label',
      'title',
      'data-chatgpt-search-unit-key',
      'data-user-message-bubble',
      'data-message-id',
      'data-turn-id',
      'data-content-search-message-ids',
      'data-chatgpt-selection-message-id',
      'data-content-search-unit-key',
      'data-message-author-role',
      'data-chatgpt-search-message-ids',
      'data-turn',
      'data-message-role',
      'data-chatgpt-conversation-selection-target',
    ],
  });
  observer.observe(html, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  addEventListener('resize', () => {
    closeMenu();
    if (loaded) {
      header();
      if (!drag) geometry();
    }
  });
  addEventListener('popstate', () => queue(0));
  addEventListener('pageshow', () => queue(0));
  if (window.navigation) window.navigation.addEventListener('currententrychange', () => queue(0));
  let path = location.pathname;
  setInterval(() => {
    if (path !== location.pathname) {
      path = location.pathname;
      queue(0);
    }
  }, 800);
  if (!S.demo)
    chrome.runtime.onMessage.addListener((msg, sender, reply) => {
      if (sender.id !== chrome.runtime.id || msg?.type !== 'margin') return;
      if (!chat || !loaded) {
        reply({ ready: false });
        return;
      }
      if (msg.action === 'native') {
        if (settings.open) closeSplit();
        reply({ url: location.origin + location.pathname });
        return;
      }
      if (msg.action === 'split') settings.open ? closeSplit() : split();
      if (msg.action === 'hidden') manage();
      if (msg.action === 'show') {
        minimal = false;
        refresh();
      }
      if (msg.action === 'rescan') queue(0);
      reply({
        ready: true,
        open: settings.open,
        count: active.size,
        hidden: formatCount(),
        deleted: [...active.keys()].filter(removed).length,
      });
    });
  scan();
})();
