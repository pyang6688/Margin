// Only the visible transcript DOM is used. No requests or ChatGPT session data.
const MarginChat = (() => {
  const region = '[data-app-action-timeline-scroll][role="region"]';
  const thread = '[data-thread-find-target="conversation"]';
  const modern = '[data-turn-key]';
  const legacy =
    '[data-turn="user"],[data-turn="assistant"],article[data-testid^="conversation-turn"],section[data-testid^="conversation-turn"],li[data-message-role]';
  const units = (r) =>
    '[data-chatgpt-search-unit-key$=":' +
    r +
    '"],[data-content-search-unit-key$=":' +
    r +
    '"],[data-message-author-role="' +
    r +
    '"],[data-message-role="' +
    r +
    '"]';
  const bubble = '[data-user-message-bubble="true"],.user-message-bubble,.bg-user-message';
  const response =
    '[data-markdown-text-style="assistant-message"],[data-response-body],.markdown.prose,.markdown';
  const exclude =
    'nav,aside,form,[role="dialog"],[inert],[aria-hidden="true"],[data-app-action-timeline-scroll][role="presentation"],margin-ui,margin-actions,margin-revision';
  const userQ = units('user') + ',' + bubble;
  const answerQ = units('assistant') + ',[data-markdown-text-style="assistant-message"],[data-response-body]';
  const allQ = modern + ',' + legacy + ',' + userQ + ',' + answerQ;
  const find = (root, q) => (root.matches(q) ? root : root.querySelector(q));
  const first = (r, qs) => {
    for (const q of qs) {
      const x = find(r, q);
      if (x) return x;
    }
    return null;
  };
  const hasDraft = (n) =>
    n.querySelector('form[data-chatgpt-composer],#prompt-textarea,[contenteditable="true"][role="textbox"]');
  const ignore =
    'button,textarea,script,style,template,noscript,form,input,select,svg,canvas,iframe,video,audio,object,embed,[role="button"],[hidden],.sr-only,[aria-hidden="true"],margin-actions,margin-ui,margin-revision';
  const valid = (s) =>
    s && /^[\w-]{1,145}$/.test(s) && !/^(true|false|null|undefined|fallback-turn-.*)$/i.test(s);
  function surface() {
    const host =
      document.querySelector(region) || document.querySelector('main:not([inert])') || document.body;
    const root = host.querySelector(thread) || host;
    let id = location.pathname.match(/\/(?:c|chat|conversation|tasks)\/([\w-]+)(?:\/|$)/)?.[1];
    const fromPage =
      root.getAttribute('data-chatgpt-conversation-selection-target') ||
      root
        .querySelector('[data-chatgpt-selection-conversation-id]')
        ?.getAttribute('data-chatgpt-selection-conversation-id');
    // During client-side navigation the URL can advance before the transcript.
    const looksLikeUuid = (v) => /^[0-9a-f-]{32,36}$/i.test(v || '');
    if (looksLikeUuid(id) && looksLikeUuid(fromPage) && id !== fromPage) return { root, id: '' };
    if (!id && valid(fromPage)) id = fromPage;
    if (MarginState.demo) id = 'practice';
    return { root, id: valid(id) ? id : '' };
  }
  // Non-secret, deterministic fallback for layouts with no stable element IDs.
  function stamp(text) {
    let a = 2166136261,
      b = 5381;
    for (let i = 0; i < text.length; i++) {
      const x = text.charCodeAt(i);
      a = Math.imul(a ^ x, 16777619);
      b = Math.imul(b, 33) ^ x;
    }
    return (a >>> 0).toString(36) + '_' + (b >>> 0).toString(36);
  }
  function identity(el) {
    for (const attr of [
      'data-message-id',
      'data-chatgpt-search-message-ids',
      'data-chatgpt-selection-message-id',
      'data-content-search-message-ids',
    ]) {
      const val = find(el, '[' + attr + ']')
        ?.getAttribute(attr)
        ?.match(/[\w-]+/)?.[0];
      if (valid(val)) return val;
    }
    return '';
  }
  function body(n, user) {
    if (user) return first(n, [bubble, '.whitespace-pre-wrap', '[data-message-author-role="user"]']) || n;
    return (
      first(n, [
        '[data-response-body]',
        '[data-markdown-text-style="assistant-message"]',
        '.markdown.prose',
        '.markdown',
        '[data-message-author-role="assistant"]',
      ]) || n
    );
  }
  // The host can insert a whole window of turns at once. Distinguish these
  // mutations from token streaming, tooltip changes and our own controls.
  function insertsTurn(r) {
    if (r.type === 'attributes')
      return r.attributeName !== 'title' && r.attributeName !== 'aria-label' &&
        (r.attributeName !== 'data-testid' || r.target.matches(legacy));
    if (r.type !== 'childList') return false;
    for (const n of r.addedNodes) {
      if (n.nodeType === 1 && (n.matches(allQ) || n.querySelector(allQ))) return true;
    }
    return false;
  }
  function collect(root, recoverId) {
    const out = [],
      counts = new Map();
    let pair = null;
    // Keep only outermost role units. Modern turns contain a whole exchange.
    for (const n of root.querySelectorAll(allQ)) {
      if (n.closest(exclude) || n.parentElement?.closest(allQ) || hasDraft(n)) continue;
      const role =
        n.getAttribute('data-turn') ||
        n.getAttribute('data-message-role') ||
        n.getAttribute('data-message-author-role');
      const user = role === 'user' || (role !== 'assistant' && find(n, userQ));
      if (user) {
        const u = first(n, [units('user'), bubble]) || n;
        const q = body(u, true);
        const tk = n.getAttribute('data-turn-key');
        const message = identity(u);
        let id = message || (valid(tk) ? recoverId?.(tk, q) || tk : '') || n.getAttribute('data-turn-id');
        if (!valid(id)) {
          const label = plain(q).trim();
          if (!label) {
            pair = null;
            continue;
          }
          const code = 'text_' + stamp(label);
          const num = 1 + (counts.get(code) || 0);
          counts.set(code, num);
          id = code + '_' + num;
        }
        id = 'q_' + id;
        pair = { id, q, parts: [], roots: [n] };
        if (message && valid(tk)) pair.turnKey = tk;
        out.push(pair);
        if (n !== q && !n.matches(units('user'))) {
          const found = [...n.querySelectorAll(answerQ)].filter(
            (a) => !a.parentElement?.closest(answerQ) && !a.closest(exclude),
          );
          for (const a of found) {
            const content = body(a, false);
            if (!q.contains(content) && !content.contains(q)) pair.parts.push(content);
          }
          if (!pair.parts.length) {
            const prose = n.querySelector('.markdown.prose,.markdown');
            if (prose && !q.contains(prose)) pair.parts.push(prose);
          }
        }
      } else if (pair && (role === 'assistant' || find(n, answerQ + ',.markdown'))) {
        pair.parts.push(body(n, false));
        pair.roots.push(n);
      }
    }
    // Never modify an ambiguous duplicate or a container that includes another user's prompt.
    const seen = new Set();
    return out.filter((p) => {
      if (seen.has(p.id) || p.roots[0].querySelectorAll('[data-user-message-bubble="true"]').length > 1)
        return false;
      const a = p.parts.at(-1);
      const unit = a?.closest(units('assistant'));
      const id = a && (identity(unit || a) || identity(a));
      // Regenerating the same prompt can produce a different answer.
      p.answerKey = id ? 'a_' + id : p.id + ':a';
      seen.add(p.id);
      return true;
    });
  }

  function math(node) {
    const tex =
      node.querySelector('annotation[encoding="application/x-tex"]')?.textContent ||
      node.getAttribute('data-latex') ||
      node.getAttribute('alttext');
    const display = node.matches('.katex-display,[display="block"]') || !!node.closest('.katex-display');
    return tex ? (display ? '\\[' : '\\(') + tex + (display ? '\\]' : '\\)') : node.textContent;
  }
  const formula = '.katex,.katex-display,math,[data-latex]';
  function plain(root) {
    const text = (n) => {
      if (n.nodeType === 3) return n.data;
      if (n.nodeType !== 1) return '';
      if (n.matches(formula)) return math(n);
      if (n.matches(ignore)) return '';
      if (n.localName === 'br') return '\n';
      if (n.localName === 'img') return n.alt || '[Image]';
      if (n.localName === 'pre')
        return '\n~~~\n' + (n.querySelector('code') || n).textContent.trimEnd() + '\n~~~\n';
      const v = Array.from(n.childNodes, text).join('');
      if (n.localName === 'li') return '• ' + v.trim() + '\n';
      if (n.matches('td,th')) return v + '\t';
      if (n.matches('p,h1,h2,h3,h4,h5,h6,blockquote,div,section,ul,ol,tr,table'))
        return v.trim() ? v.trim() + '\n\n' : '';
      return v;
    };
    return text(root)
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  const richTags = new Set(
    'p br pre code div span h1 h2 h3 h4 h5 h6 strong b em i u s sub sup ul ol li blockquote hr table thead tbody tfoot tr td th dl dt dd kbd mark summary'.split(
      ' ',
    ),
  );
  // A fresh allowlisted tree prevents copied controls, page IDs and remote media from running.
  function project(n) {
    if (n.nodeType === 3) return document.createTextNode(n.data);
    if (n.nodeType !== 1) return null;
    if (n.matches(formula)) {
      const x = document.createElement('span');
      x.textContent = math(n);
      return x;
    }
    if (n.matches(ignore)) return null;
    if (n.localName === 'img') return document.createTextNode(n.alt || '[Image]');
    const el = richTags.has(n.localName)
      ? document.createElement(n.localName)
      : document.createDocumentFragment();
    if (n.matches('pre')) {
      el.textContent = (n.querySelector('code') || n).textContent;
      return el;
    }
    for (const child of n.childNodes) {
      const item = project(child);
      if (item) el.append(item);
    }
    return el;
  }
  function typeset(n) {
    if (!n.textContent.match(/\\[([]|\$/)) return;
    try {
      renderMathInElement(n, {
        output: 'mathml',
        throwOnError: false,
        trust: false,
        strict: 'ignore',
        maxSize: 30,
        maxExpand: 500,
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false },
          { left: '$', right: '$', display: false },
        ],
        errorCallback: () => {},
      });
    } catch {
      /* Keep readable source for unsupported macros. */
    }
  }
  function edited(str) {
    const el = document.createElement('div');
    el.className = 'edited';
    for (const [i, chunk] of str.split(/^(?:~~~|\x60\x60\x60).*$/m).entries()) {
      const block = document.createElement(i % 2 ? 'pre' : 'div');
      block.textContent = chunk;
      if (!(i % 2)) typeset(block);
      el.append(block);
    }
    return el;
  }
  return { surface, collect, insertsTurn, plain, project, typeset, edited, stamp };
})();
