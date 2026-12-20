// One shared style sheet for all widgets, isolated from the site's styles.
const MarginTheme = (() => {
  const paths = {
    logo: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z M10 3v18m4-13h3m-3 4h3m-3 4h2',
    side: 'M3 5h18v14H3zM12 5v14',
    stack: 'M4 3h16v18H4zM4 12h16',
    fold: 'M5 4l7 5 7-5M5 20l7-5 7 5',
    open: 'M6 9l6-6 6 6M6 15l6 6 6-6',
    peek: 'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
    pin: 'M8 3h8l-1 6 4 4v2H5v-2l4-4-1-6ZM12 15v6',
    hide: 'M3 3l18 18M10 5q7-2 12 7l-3 4M5 7l-3 5q6 10 15 6M9 10q-2 6 5 5',
    edit: 'M4 16l12-12a2 2 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4',
    dots: 'M5 12h.1m6.9 0h.1m6.9 0h.1',
    x: 'M6 6l12 12M6 18L18 6',
    chevron: 'M9 6l6 6-6 6',
    back: 'M10 5l-6 6 6 6M4 11h10q6 0 6 7',
    down: 'M6 9l6 6 6-6',
    library: 'M4 4h16v5H4zM5 9v11h14V9M10 13h4',
    copy: 'M8 10a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM15 5v-.5A1.5 1.5 0 0 0 13.5 3h-9A1.5 1.5 0 0 0 3 4.5v9A1.5 1.5 0 0 0 4.5 15H5',
    check: 'M4 12l5 5L20 6',
    next: 'M6 18L18 6M7 6h11v11',
    minus: 'M5 12h14',
    list: 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
    reset: 'M4 5v6h6M4 11a8 8 0 1 1 1 6',
    clear: 'M4 6h16M10 3h4M6 6l1 15h10l1-15M10 10v7m4-7v7',
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'),
      path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    if (name === 'dots') svg.style.strokeWidth = '4';
    return svg;
  }
  function el(tag, cls = '', text = '') {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function btn(name, txt, tip, fn, cls = '') {
    const n = el('button', cls);
    n.type = 'button';
    n.title = tip || txt;
    n.setAttribute('aria-label', tip || txt);
    if (name) n.append(icon(name));
    if (txt) n.append(el('span', '', txt));
    n.addEventListener('click', (e) => {
      e.stopPropagation();
      fn(e);
    });
    return n;
  }
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(
    [
      ':host{all:initial;--ink:#182923;--muted:#586560;--line:#dedfd9;--paper:#fff;--wash:#f6f7f4;--tone:#e5f3ed;--brand:#146851;--accent:#11694f;--strong:#fff;--red:#aa3d30;--shade:0 4px 18px #132e2710,0 1px 3px #132e2709;color-scheme:light;font:400 13px/1.45 -apple-system,BlinkMacSystemFont,Inter,"Segoe UI",Arial,sans-serif;color:var(--ink);letter-spacing:normal;text-align:left;direction:ltr}',
      ':host([data-dark]){--ink:#e9eeee;--muted:#a9b7b2;--line:#39433f;--paper:#1d2422;--wash:#252f2b;--tone:#263f35;--brand:#91e2c4;--accent:#197358;--red:#ffab9b;--shade:0 5px 22px #0003;color-scheme:dark}',
      '*,*::before,*::after{box-sizing:border-box} [hidden]{display:none!important} *{scrollbar-width:thin;scrollbar-color:var(--line) transparent}',
      'button,select,textarea{font:inherit;color:inherit}button{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid transparent;background:transparent;min-height:30px;padding:4px 9px;border-radius:8px;cursor:pointer;font-weight:550;white-space:nowrap;line-height:1.3;transition:background .12s;color:var(--muted)}button:hover{background:var(--wash);color:var(--ink)}button:disabled{opacity:.45;cursor:default}',
      'button:focus-visible,textarea:focus,select:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--brand);outline-offset:2px}svg{display:block;flex:none;stroke:currentColor;stroke-width:1.75;fill:none;stroke-linejoin:round;stroke-linecap:round;width:16px;height:16px}button:empty{display:none}.only{padding:5px;aspect-ratio:1}.positive{color:var(--brand)}.positive:hover,.on{background:var(--tone);color:var(--brand)}.danger{color:var(--red)}.primary,.primary:hover{background:var(--accent);color:var(--strong)}.primary:hover{filter:brightness(1.1)}',
      '.row,.bar,.inline,.summary,.paneTop,.strip,.toast,.overlayHeader,.footer,.item,.cardHead,.mark,.revisionTitle{display:flex;align-items:center;gap:5px}.grow{flex:1;min-width:0}.cut{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.rule{width:1px;height:18px;background:var(--line);margin:0 2px}',
      '.bar{position:fixed;z-index:2147483501;right:17px;top:62px;padding:4px;background:var(--paper);border:1px solid var(--line);border-radius:13px;box-shadow:var(--shade);gap:1px}.bar.practice{top:16px;right:24px}.bar .primary{font-size:13px;padding:6px 11px}.minimal{border-radius:50%;padding:3px}.minimal svg{width:19px;height:19px}',
      '.inline{min-height:28px;gap:0;padding:2px 12px;font-size:12px;margin:6px 0 1px}.inline button,.summary button,.revisionTitle button{min-height:25px;padding:2px 7px}.inline svg,.summary svg,.revisionTitle svg{width:14px;height:14px}.inline .only{padding:3px}.inline button:hover{background:var(--tone);color:var(--brand)}',
      '.summary{font-size:12px;margin:10px 12px;gap:2px;background:var(--wash);border:1px solid var(--line);border-radius:11px;padding:5px 6px}.summary>button:first-child{justify-content:start;min-width:0;flex:1;color:var(--ink);font-size:13px;font-weight:500}.summary>button:first-child span{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.summary button:hover{background:var(--paper)}.summary button:first-child svg{color:var(--brand)}',
      '.summary,.inline,.cardHead{container-type:inline-size}.inline,.cardHead{flex-wrap:wrap}.summary .deleteQA,.inline .deleteQA,.cardHead .deleteQA{color:var(--red)}button.deleteQA:hover,.inline .deleteQA:hover,.summary .deleteQA:hover{color:var(--red);background:color-mix(in srgb,var(--red) 12%,transparent)}.excerpt{padding:12px 14px;background:var(--wash);border-radius:10px;overflow-wrap:anywhere}.footer .danger{background:var(--red);color:var(--paper)}',
      '@container(max-width:485px){.summary .optional span,.summary .deleteQA span{display:none}.summary button:not(:first-child){padding-inline:5px}}@container(max-width:360px){.inline .deleteQA span{display:none}.inline button{padding-inline:4px}.cardHead .ordinal{font-size:10px;letter-spacing:0}}',
      '.bubble{font-size:11px;font-weight:600;background:var(--tone);color:var(--brand);border-radius:6px;padding:3px 7px}.pinNote{color:var(--brand);font-size:12px}.small{font-size:12px;color:var(--muted);line-height:1.5}.sm{font-size:12px}.revision{padding:10px 15px 14px;background:var(--wash);border:1px solid var(--line);border-radius:12px;margin:6px 0 14px;max-width:100%}.revisionTitle{margin-bottom:9px;font-size:12px}.qrev{margin-left:auto;width:fit-content}.edited{font-size:15px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.pane{position:fixed;right:0;bottom:0;z-index:2147483500;display:flex;flex-direction:column;background:var(--wash);color:var(--ink);border-left:1px solid var(--line);isolation:isolate}.pane.side{top:0;width:var(--size)}.pane.stack{left:0;height:var(--size);border-left:0;border-top:1px solid var(--line)}',
      '.handle{position:absolute;touch-action:none;z-index:3;display:grid;place-items:center}.side .handle{left:-6px;width:12px;top:0;bottom:0;cursor:col-resize}.stack .handle{top:-6px;height:12px;left:0;right:0;cursor:row-resize}.handle::after{content:"";display:block;background:var(--paper);border:1px solid var(--line);border-radius:99px;box-shadow:var(--shade)}.side .handle::after{width:11px;height:54px;background:linear-gradient(var(--muted),var(--muted)) center/2px 24px no-repeat var(--paper)}.stack .handle::after{height:11px;width:54px;background:linear-gradient(var(--muted),var(--muted)) center/24px 2px no-repeat var(--paper)}.handle:hover:after,.handle:focus-visible:after{border-color:var(--brand);background-color:var(--tone)}',
      '.paneTop{padding:0 15px 0 20px;min-height:58px;border-bottom:1px solid var(--line);background:var(--paper);gap:6px}.mark{font-size:15px;letter-spacing:-.02em;gap:9px;font-weight:650}.mark svg{width:21px;height:21px;color:var(--brand);stroke-width:1.85}.paneTop .mark{margin-right:auto}.strip{min-height:46px;padding:7px 19px;border-bottom:1px solid var(--line);background:var(--paper)}.strip>svg{color:var(--brand)}select{display:block;flex:1;min-width:0;padding:5px 6px;border:0;border-radius:6px;background:var(--wash);font-size:12px;text-overflow:ellipsis;cursor:pointer}.strip .cut{font-weight:600;color:var(--brand)}',
      '.pages{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:18px clamp(13px,1.8vw,32px) 60px;outline:0;scroll-padding:12px}.pages:focus-visible{outline-offset:-3px}.sheet{margin:0 auto 16px;max-width:760px;padding:20px clamp(15px,1.6vw,29px);border:1px solid var(--line);border-radius:15px;background:var(--paper)}.sheet .summary{margin:0}.sheet.closed{padding:0;border:0}.cardHead{gap:5px;font-size:12px;margin:-4px 0 8px;color:var(--muted)}.cardHead button{min-height:26px;padding:3px 5px}.cardHead svg{width:14px;height:14px}.ordinal{margin-right:auto;color:var(--brand);font-size:11px;text-transform:uppercase;letter-spacing:.09em;font-weight:650}',
      '.question{font-size:16px;line-height:1.45;font-weight:620;white-space:pre-wrap;overflow-wrap:anywhere;padding-bottom:14px;border-bottom:1px solid var(--line);margin-bottom:14px;letter-spacing:-.013em}.question .edited{font-size:inherit}.answer{font-size:15px;line-height:1.64;overflow-wrap:anywhere}.answer p,.answer ul,.answer ol,.answer pre,.answer blockquote,.answer table{margin:0 0 12px}.answer p:last-child{margin-bottom:0}.answer ul,.answer ol{padding-left:1.5em}.answer li{margin:.3em 0}.answer h1,.answer h2,.answer h3,.answer h4,.answer h5,.answer h6{font-weight:650;line-height:1.35;margin:1.1em 0 .55em;letter-spacing:-.02em}.answer h1,.answer h2{font-size:1.21em}.answer h3{font-size:1.09em}.answer h4,.answer h5,.answer h6{font-size:1em}.answer :is(h1,h2,h3,h4):first-child{margin-top:0}.answer blockquote{border-left:3px solid var(--brand);padding-left:15px}.answer hr{border:0;border-top:1px solid var(--line);margin:16px 0}',
      'code,pre{font:13px/1.55 ui-monospace,Consolas,monospace;background:var(--wash);padding:.12em .3em;border-radius:5px}pre{border:1px solid var(--line);padding:12px;white-space:pre;overflow:auto;max-width:100%}table{display:block;border-collapse:collapse;overflow:auto}th,td{text-align:left;border:1px solid var(--line);padding:5px 8px}th{background:var(--wash)}.katex-display{display:block;margin:12px 0;text-align:center;overflow:auto;white-space:nowrap;padding-block:4px}.katex{font-size:1.12em;white-space:normal}.katex-error{font:13px monospace}.footnote{max-width:620px;text-align:center;margin:0 auto;font-size:12px;color:var(--muted);padding:8px 12px}',
      '.menu{position:fixed;z-index:2147483601;display:flex;flex-direction:column;padding:5px;min-width:200px;max-height:80vh;overflow:auto;border-radius:14px;background:var(--paper);border:1px solid var(--line);box-shadow:0 8px 34px #14292320,0 2px 5px #14292310}.menu button{justify-content:start;font-weight:500;color:var(--ink);width:100%;gap:10px;padding:8px 10px}.menu button:hover{background:var(--wash)}.menu button.danger{color:var(--red)}.menu hr{height:1px;border:0;background:var(--line);width:100%;margin:4px 0}',
      'dialog{padding:21px;border:1px solid var(--line);background:var(--paper);border-radius:19px;width:min(540px,94vw);max-width:95vw;color:var(--ink);box-shadow:0 24px 85px #0002}dialog::backdrop{background:#10231e52;backdrop-filter:blur(2px)}.overlayHeader{margin-bottom:12px}.overlayHeader h2{font-size:18px;margin:0;letter-spacing:-.025em}.footer{margin-top:17px;justify-content:end}.footer button{padding:7px 13px}.help{color:var(--muted);font-size:13px;line-height:1.5;margin:8px 0 14px}textarea{resize:vertical;background:var(--wash);border:1px solid var(--line);padding:12px;width:100%;border-radius:9px;min-height:170px;max-height:50vh;font-size:14px;line-height:1.6}.items{max-height:55vh;overflow:auto}.item{padding:10px 0;border-top:1px solid var(--line);gap:12px}.item button{background:var(--wash);color:var(--brand)}',
      '.toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);border-radius:12px;padding:9px 13px;box-shadow:var(--shade);background:#172f28;color:white;z-index:2147483640;max-width:88vw;gap:12px;font-weight:500}.toast button{color:#9fe8cb;font-weight:650;padding:4px 6px;min-height:24px}.toast button:hover{background:#285445}.toast svg{width:15px;height:15px}',
      '@media(max-width:750px){.bar{right:8px}.bar.practice{right:10px}.paneTop{padding:0 10px;min-height:48px;gap:2px}.summary{margin-inline:4px}.summary .optional span{display:none}.inline{padding-inline:4px}.mark{font-size:14px}.strip{padding:6px 12px;min-height:40px}}',
      ':host([data-mg-place="prompt"]) .inline{justify-content:flex-end;margin:0;padding:0}:host([data-mg-place="answer"]) .inline{justify-content:flex-start;margin:3px 0 0;padding:0}',
      ':host([data-mg-joined]) .inline{border-inline-start:1px solid var(--line);container-type:normal;flex-wrap:nowrap;gap:1px;min-height:0;margin:0;padding:0 0 0 4px;display:inline-flex;align-items:center;line-height:1;white-space:nowrap}',
      ':host([data-mg-joined]) .inline button{min-height:26px;padding:3px 6px;gap:5px;font-size:12px;flex:none}:host([data-mg-joined]) .inline svg{width:15px;height:15px}:host([data-mg-joined]) .inline button.only{padding:4px}',
      ':host([data-mg-compact]) .inline button span,:host([data-mg-compact]) .inline .bubble{display:none}:host([data-mg-compact]) .inline button{padding:4px;min-height:26px;min-width:26px}',
      ':host([data-mg-tiny]) .inline{gap:0;padding-left:1px}:host([data-mg-tiny]) .inline button{min-width:21px;min-height:22px;padding:2px}:host([data-mg-tiny]) .inline svg{width:14px;height:14px}',
    ].join('\n'),
  );
  function host(tag) {
    const h = el(tag);
    const root = h.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [sheet];
    dark(h);
    return h;
  }
  function dark(h) {
    const html = document.documentElement;
    h.toggleAttribute(
      'data-dark',
      html.classList.contains('dark') ||
        html.getAttribute('data-theme') === 'dark' ||
        (!html.classList.contains('light') &&
          html.getAttribute('data-theme') !== 'light' &&
          (getComputedStyle(html).colorScheme === 'dark' ||
            matchMedia('(prefers-color-scheme: dark)').matches)),
    );
  }
  return { icon, el, btn, host, dark };
})();
