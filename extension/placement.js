// Find each message's native actions without moving, cloning, or clicking any of them.
const MarginPlacement = (() => {
  const button = 'button,[role="button"]';
  const ignore =
    'pre,code,table,.markdown,[data-markdown-text-style],[data-user-message-bubble],[role="menu"],[role="dialog"],[hidden],[inert],form,margin-revision,margin-actions,[data-testid*="code-block"],[data-code-block]';
  const role = (name) =>
    '[data-turn="' +
    name +
    '"],[data-message-author-role="' +
    name +
    '"],[data-message-role="' +
    name +
    '"],[data-chatgpt-search-unit-key$=":' +
    name +
    '"],[data-content-search-unit-key$=":' +
    name +
    '"]';
  const user = role('user'),
    assistant = role('assistant');
  const precedes = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const copyText =
    /^(?:copy(?: (?:message|prompt|response|answer|text|to clipboard))?|copied!?|复制(?:消息|提示词|回复|内容)?|複製(?:訊息|回覆)?|已复制|copier|copiar|kopieren|copia|コピー|복사|копировать)$/iu;

  function isCopy(b) {
    if (b.closest(ignore)) return false;
    const meta = [b.dataset.testid, b.dataset.action, b.dataset.stateAction].filter(Boolean).join(' ');
    if (/code|snippet|table|link|equation|citation|formula|document/i.test(meta)) return false;
    if (/(?:^|[-_ ])copy(?:$|[-_ ])/i.test(meta)) return true;
    return (
      ['aria-label', 'title', 'data-tooltip', 'data-tooltip-content'].some((k) =>
        copyText.test((b.getAttribute(k) || '').trim()),
      ) || copyText.test(b.textContent.trim())
    );
  }

  function findCopies(p) {
    const first = p.roots[0],
      last = p.roots.at(-1),
      answer = p.parts.at(-1);
    let promptCopy = null,
      answerCopy = null;
    for (const root of new Set([first, last])) {
      for (const b of root.querySelectorAll(button)) {
        if (!isCopy(b)) continue;
        const a = b.closest(assistant);
        if (a || root !== first || (answer && precedes(p.parts[0], b) && !b.closest(user))) {
          // The toolbar belongs to the final response, never an intermediate reasoning step.
          if (answer && root === last && precedes(answer, b)) answerCopy = b;
        } else if (root === first && !promptCopy) {
          promptCopy = b;
        }
      }
    }
    return { promptCopy, answerCopy };
  }

  // Keep the tool group beside Copy, outside tooltip wrappers. For answers, preserve
  // the native order of Copy, rating, share, etc. and join the end of their row.
  function dock(copy, p, atEnd) {
    let child = copy,
      single = copy;
    for (let row = copy.parentElement; row && !row.matches('main,body,form'); row = row.parentElement) {
      if (row.contains(p.q) || p.parts.some((a) => row.contains(a))) break;
      const siblings = Array.from(row.children).filter(
        (n) =>
          n !== child &&
          !n.matches('margin-actions,margin-revision,[hidden]') &&
          (n.matches(button) || n.querySelector(button)),
      );
      if (siblings.length || row.matches('[role="toolbar"]')) {
        if (getComputedStyle(row).flexDirection.startsWith('column')) break;
        if (atEnd) for (const n of siblings) if (precedes(child, n)) child = n;
        return child;
      }
      // Copy may be inside a flex tooltip wrapper with no siblings of its own.
      if (row.matches('.flex,.inline-flex') || getComputedStyle(row).display.includes('flex')) single = child;
      child = row;
    }
    return single;
  }

  function after(node, anchor) {
    if (anchor.nextSibling !== node) anchor.after(node);
  }

  // Observe message widths, not the toolbar itself. This also works when the
  // split divider moves without a window resize.
  const widths = new WeakMap();
  const sizes = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const p = widths.get(target);
      if (!p || !contentRect.width) continue;
      p.width = contentRect.width;
      if (p.tailSlot?.isConnected) dockTail(p);
      fit(p);
    }
  });
  function dockTail(p) {
    const anchor = p.tailSlot;
    const row = anchor.parentElement;
    const preview = !!p.tail.shadowRoot.querySelector('.bubble');
    const below =
      row && !row.contains(p.parts.at(-1)) && (p.width || innerWidth) < p.nativeWidth + (preview ? 130 : 110);
    p.tail.toggleAttribute('data-mg-joined', !below);
    after(p.tail, below ? row : anchor);
  }
  function fit(p) {
    const w = p.width || innerWidth;
    for (const bar of [p.tools, p.tail]) {
      if (!bar?.isConnected || !bar.hasAttribute('data-mg-joined')) continue;
      const end = bar === p.tail;
      const preview = !!bar.shadowRoot.querySelector('.bubble');
      const min = (end ? Math.max(540, p.nativeWidth + 305) : 420) + (preview ? 130 : 0);
      bar.toggleAttribute('data-mg-compact', w < min);
      bar.toggleAttribute('data-mg-tiny', w < (end ? 380 : 245));
    }
  }
  function forget(p) {
    p.tailSlot = null;
    const target = p.roots[0];
    if (widths.get(target) !== p) return;
    sizes.unobserve(target);
    widths.delete(target);
  }

  function place(p) {
    const { promptCopy, answerCopy } = findCopies(p);
    const first = p.roots[0],
      last = p.parts.at(-1);
    const prompt = p.tools,
      tail = p.tail;
    const joined = (node, target) => {
      if (!node) return;
      node.toggleAttribute('data-mg-joined', !!target);
      if (!target) {
        node.removeAttribute('data-mg-compact');
        node.removeAttribute('data-mg-tiny');
      }
    };
    const qButton = promptCopy && !promptCopy.closest('[data-mg-off]') && promptCopy;
    const aButton = answerCopy && !answerCopy.closest('[data-mg-off]') && answerCopy;
    joined(prompt, qButton);
    if (qButton) after(prompt, dock(qButton, p, false));
    else {
      // No native actions yet, or a minimalist layout. Stay below the prompt
      // and outside the prompt text, even while a local revision is visible.
      const group = p.q.closest(user);
      const anchor = group && first.contains(group) && !p.parts.some((a) => group.contains(a)) ? group : p.q;
      after(prompt, anchor);
    }
    if (last && tail) {
      p.tailSlot = aButton ? dock(aButton, p, true) : null;
      if (p.tailSlot) {
        p.nativeWidth = p.tailSlot.parentElement.querySelectorAll(button).length * 36;
        dockTail(p);
      } else {
        joined(tail, false);
        after(tail, last);
      }
    }
    if (qButton || aButton) {
      if (widths.get(first) !== p) {
        widths.set(first, p);
        sizes.observe(first);
      }
      fit(p);
    } else forget(p);
  }
  return { place, forget };
})();
