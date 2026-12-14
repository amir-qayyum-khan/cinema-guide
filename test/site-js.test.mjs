import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const SITE_JS_PATH = fileURLToPath(new URL('../static/js/site.js', import.meta.url));
const SITE_JS_SRC = fs.readFileSync(SITE_JS_PATH, 'utf8');

class FakeElement {
  constructor(tagName = 'div', ownerDocument = null) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.dataset = {};
    this.attributes = new Map();
    this.style = { cssText: '' };
    this.children = [];
    this.parentNode = null;
    this.hidden = false;
    this.open = false;
    this.tabIndex = 0;
    this.value = '';
    this.readOnly = false;
    this._textContent = '';
    this.className = '';
    this.focused = false;
    this.focusOptions = null;
    this.selected = false;
    this.selectionRange = null;
    this.listeners = new Map();
  }

  get textContent() {
    if (this.children.length === 0) return this._textContent;
    return this._textContent + this.children.map((c) => c.textContent).join('');
  }

  set textContent(v) {
    this._textContent = String(v ?? '');
    this.children = [];
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  remove() {
    if (!this.parentNode) return;
    const idx = this.parentNode.children.indexOf(this);
    if (idx >= 0) this.parentNode.children.splice(idx, 1);
    this.parentNode = null;
  }

  setAttribute(name, val) {
    const str = String(val);
    this.attributes.set(name, str);
    if (name === 'class') this.className = str;
    if (name === 'hidden') this.hidden = true;
    if (name === 'open') this.open = true;
    if (name.startsWith('data-')) {
      const key = name
        .slice(5)
        .replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[key] = str;
    }
  }

  getAttribute(name) {
    if (name === 'class') return this.attributes.get('class') ?? (this.className || null);
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === 'hidden') this.hidden = false;
    if (name === 'open') this.open = false;
  }

  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }

  dispatchEvent(ev) {
    ev.target ??= this;
    for (const fn of this.listeners.get(ev.type) || []) {
      fn(ev);
    }
  }

  focus(opts = null) {
    this.focused = true;
    this.focusOptions = opts;
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
  }

  select() {
    this.selected = true;
  }

  setSelectionRange(start, end) {
    this.selectionRange = [start, end];
  }

  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  matches(selector) {
    return selector
      .split(',')
      .map((s) => s.trim())
      .some((part) => matchesCompound(this, part));
  }

  closest(selector) {
    let cur = this;
    while (cur) {
      if (cur.matches(selector)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  querySelectorAll(selector) {
    const out = [];
    const parts = selector.split(',').map((s) => s.trim());
    const walk = (node) => {
      for (const child of node.children) {
        if (parts.some((p) => matchesDescendant(child, p, this))) {
          out.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

function matchesSimple(el, token) {
  if (!token) return true;
  let rest = token;

  const tagMatch = /^[a-z0-9-]+/i.exec(rest);
  if (tagMatch) {
    if (el.tagName !== tagMatch[0].toUpperCase()) return false;
    rest = rest.slice(tagMatch[0].length);
  }

  while (rest.length > 0) {
    if (rest.startsWith(':not(')) {
      const end = rest.indexOf(')');
      const inner = rest.slice(5, end);
      if (matchesSimple(el, inner)) return false;
      rest = rest.slice(end + 1);
    } else if (rest.startsWith('.')) {
      const m = /^\.([a-zA-Z0-9_-]+)/.exec(rest);
      const classes = (el.className || '').split(/\s+/).filter(Boolean);
      if (!classes.includes(m[1])) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('[')) {
      const end = rest.indexOf(']');
      const expr = rest.slice(1, end);
      const eq = expr.indexOf('=');
      if (eq === -1) {
        if (expr === 'open') {
          if (!el.open) return false;
        } else if (expr === 'hidden') {
          if (!el.hidden) return false;
        } else if (!el.attributes.has(expr)) {
          return false;
        }
      } else {
        const attr = expr.slice(0, eq);
        const val = expr.slice(eq + 1).replace(/^['"]|['"]$/g, '');
        if (el.getAttribute(attr) !== val) return false;
      }
      rest = rest.slice(end + 1);
    } else {
      return false;
    }
  }
  return true;
}

function matchesCompound(el, selector) {
  return matchesDescendant(el, selector, null);
}

function matchesDescendant(el, selector, stopAt) {
  const parts = selector.trim().split(/\s+/);
  if (!matchesSimple(el, parts[parts.length - 1])) return false;
  let cur = el.parentNode;
  for (let i = parts.length - 2; i >= 0; i -= 1) {
    while (cur && cur !== stopAt && !matchesSimple(cur, parts[i])) {
      cur = cur.parentNode;
    }
    if (!cur || cur === stopAt) return false;
    cur = cur.parentNode;
  }
  return true;
}

function createHarness({ clipboard = undefined, execCommand = () => false } = {}) {
  const store = new Map();
  const docListeners = new Map();
  const winListeners = new Map();
  const createdTextareas = [];

  const doc = {
    documentElement: null,
    body: null,
    activeElement: null,
    createElement(tag) {
      const el = new FakeElement(tag, doc);
      if (tag.toLowerCase() === 'textarea') createdTextareas.push(el);
      return el;
    },
    getElementById(id) {
      const walk = (node) => {
        for (const child of node.children) {
          if (child.getAttribute('id') === id) return child;
          const found = walk(child);
          if (found) return found;
        }
        return null;
      };
      return walk(doc.documentElement);
    },
    querySelector(sel) {
      return doc.documentElement.querySelector(sel);
    },
    querySelectorAll(sel) {
      return doc.documentElement.querySelectorAll(sel);
    },
    addEventListener(ev, fn) {
      if (!docListeners.has(ev)) docListeners.set(ev, []);
      docListeners.get(ev).push(fn);
    },
    execCommand,
  };

  doc.documentElement = new FakeElement('html', doc);
  doc.body = new FakeElement('body', doc);
  doc.documentElement.appendChild(doc.body);

  const windowObj = {
    document: doc,
    navigator: clipboard !== undefined ? { clipboard } : {},
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => {
        store.set(k, String(v));
      },
    },
    matchMedia: () => ({ matches: false }),
    setTimeout: () => 1,
    clearTimeout: () => {},
    addEventListener(ev, fn) {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
  };
  windowObj.window = windowObj;

  return {
    doc,
    windowObj,
    createdTextareas,
    runScript() {
      vm.runInNewContext(SITE_JS_SRC, windowObj);
    },
    async dispatchDoc(type, eventInit = {}) {
      let prevented = false;
      const ev = {
        type,
        target: doc.body,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        preventDefault() {
          prevented = true;
        },
        ...eventInit,
      };
      for (const fn of docListeners.get(type) || []) {
        await fn(ev);
      }
      return { prevented };
    },
    async dispatchWin(type, eventInit = {}) {
      const ev = { type, target: windowObj, ...eventInit };
      for (const fn of winListeners.get(type) || []) {
        await fn(ev);
      }
    },
  };
}

describe('static/js/site.js behaviours', () => {
  it('handles copy fallback failures without marking copied and configures iOS textarea selection', async () => {
    const h = createHarness({ execCommand: () => false });
    const btn = h.doc.createElement('button');
    btn.setAttribute('data-copy-text', 'Medium shot of a baker.');
    btn.setAttribute('data-copy-label', 'Kling prompt');
    const lbl = h.doc.createElement('span');
    lbl.setAttribute('class', 'copy-btn-label');
    lbl.textContent = 'Copy Kling prompt';
    btn.appendChild(lbl);

    const status = h.doc.createElement('div');
    status.setAttribute('id', 'copy-status');
    h.doc.body.appendChild(btn);
    h.doc.body.appendChild(status);
    h.runScript();

    await h.dispatchDoc('click', { target: lbl });
    assert.equal(btn.dataset.copied, undefined);
    assert.equal(lbl.textContent, 'Copy Kling prompt');
    assert.equal(status.textContent, '');
    assert.equal(h.createdTextareas.length, 1);
    assert.deepEqual({ ...h.createdTextareas[0].focusOptions }, { preventScroll: true });
    assert.equal(h.createdTextareas[0].selected, true);
    assert.deepEqual(h.createdTextareas[0].selectionRange, [0, 'Medium shot of a baker.'.length]);
    assert.equal(h.createdTextareas[0].parentNode, null);

    // Throwing execCommand is also caught cleanly and still removes textarea
    const hThrow = createHarness({
      execCommand: () => {
        throw new Error('blocked');
      },
    });
    const btn2 = hThrow.doc.createElement('button');
    btn2.setAttribute('data-copy-text', 'Hello');
    const lbl2 = hThrow.doc.createElement('span');
    lbl2.setAttribute('class', 'copy-btn-label');
    lbl2.textContent = 'Copy';
    btn2.appendChild(lbl2);
    hThrow.doc.body.appendChild(btn2);
    hThrow.runScript();

    await hThrow.dispatchDoc('click', { target: btn2 });
    assert.equal(btn2.dataset.copied, undefined);
    assert.equal(hThrow.createdTextareas[0].parentNode, null);
  });

  it('announces copyLabel cleanly without forcing a trailing prompt suffix', async () => {
    const h = createHarness({ execCommand: () => true });
    const status = h.doc.createElement('div');
    status.setAttribute('id', 'copy-status');
    h.doc.body.appendChild(status);

    const makeBtn = (label, copyLabel) => {
      const b = h.doc.createElement('button');
      b.setAttribute('data-copy-text', 'abc');
      if (copyLabel !== undefined) b.setAttribute('data-copy-label', copyLabel);
      const l = h.doc.createElement('span');
      l.setAttribute('class', 'copy-btn-label');
      l.textContent = label;
      b.appendChild(l);
      h.doc.body.appendChild(b);
      return b;
    };

    const phrasingBtn = makeBtn('Copy phrasing', 'Tension phrasing');
    const promptBtn = makeBtn('Copy Kling prompt', 'Kling prompt');
    const emptyBtn = makeBtn('Copy', '');
    h.runScript();

    await h.dispatchDoc('click', { target: phrasingBtn });
    assert.equal(phrasingBtn.dataset.copied, 'true');
    assert.equal(status.textContent, 'Copied Tension phrasing to clipboard');

    await h.dispatchDoc('click', { target: promptBtn });
    assert.equal(status.textContent, 'Copied Kling prompt to clipboard');

    await h.dispatchDoc('click', { target: emptyBtn });
    assert.equal(status.textContent, 'Copied text to clipboard');
  });

  it('ignores modified Arrow keys on tabs and restores filter state on init and pageshow', async () => {
    const h = createHarness();
    const tabsWrap = h.doc.createElement('div');
    tabsWrap.setAttribute('data-tabs', '');
    const tablist = h.doc.createElement('div');
    tablist.setAttribute('role', 'tablist');
    const tab1 = h.doc.createElement('button');
    tab1.setAttribute('role', 'tab');
    tab1.setAttribute('data-tab-target', 'general');
    tab1.setAttribute('aria-selected', 'true');
    const tab2 = h.doc.createElement('button');
    tab2.setAttribute('role', 'tab');
    tab2.setAttribute('data-tab-target', 'kling');
    tab2.setAttribute('aria-selected', 'false');
    tablist.appendChild(tab1);
    tablist.appendChild(tab2);
    tabsWrap.appendChild(tablist);

    const panel1 = h.doc.createElement('div');
    panel1.setAttribute('role', 'tabpanel');
    panel1.setAttribute('data-tab-panel', 'general');
    const panel2 = h.doc.createElement('div');
    panel2.setAttribute('role', 'tabpanel');
    panel2.setAttribute('data-tab-panel', 'kling');
    panel2.hidden = true;
    tabsWrap.appendChild(panel1);
    tabsWrap.appendChild(panel2);
    h.doc.body.appendChild(tabsWrap);

    const filterRoot = h.doc.createElement('div');
    filterRoot.setAttribute('data-filter-root', '');
    const inp = h.doc.createElement('input');
    inp.setAttribute('data-filter-input', '');
    inp.value = 'rain';
    const cnt = h.doc.createElement('span');
    cnt.setAttribute('data-filter-count', '');
    cnt.textContent = 'Showing 2 of 2 techniques';
    const itemRain = h.doc.createElement('div');
    itemRain.setAttribute('data-filter-item', '');
    itemRain.setAttribute('data-filter-text', 'rain storm');
    const itemFog = h.doc.createElement('div');
    itemFog.setAttribute('data-filter-item', '');
    itemFog.setAttribute('data-filter-text', 'fog mist');
    filterRoot.appendChild(inp);
    filterRoot.appendChild(cnt);
    filterRoot.appendChild(itemRain);
    filterRoot.appendChild(itemFog);
    h.doc.body.appendChild(filterRoot);

    h.runScript();

    // Filter ran on init because inp.value was pre-populated
    assert.equal(itemRain.hidden, false);
    assert.equal(itemFog.hidden, true);
    assert.equal(cnt.textContent, 'Showing 1 of 2 techniques');

    // pageshow re-runs filter when browser restores form state
    inp.value = 'fog';
    await h.dispatchWin('pageshow');
    assert.equal(itemRain.hidden, true);
    assert.equal(itemFog.hidden, false);
    assert.equal(cnt.textContent, 'Showing 1 of 2 techniques');

    // Modified ArrowLeft must not intercept browser Back/Forward shortcuts
    for (const mod of ['altKey', 'ctrlKey', 'metaKey']) {
      const res = await h.dispatchDoc('keydown', { key: 'ArrowRight', target: tab1, [mod]: true });
      assert.equal(res.prevented, false);
      assert.equal(tab1.getAttribute('aria-selected'), 'true');
      assert.equal(tab2.getAttribute('aria-selected'), 'false');
    }

    // Unmodified ArrowRight still switches tabs
    const okRes = await h.dispatchDoc('keydown', { key: 'ArrowRight', target: tab1 });
    assert.equal(okRes.prevented, true);
    assert.equal(tab2.getAttribute('aria-selected'), 'true');
  });

  it('closes open nav-drawer on Escape/outside click and keeps static theme toggle aria-label', async () => {
    const h = createHarness();
    const drawer = h.doc.createElement('details');
    drawer.setAttribute('class', 'nav-drawer');
    drawer.open = true;
    const summary = h.doc.createElement('summary');
    summary.textContent = 'Menu';
    const panel = h.doc.createElement('div');
    panel.setAttribute('class', 'nav-drawer-panel');
    const innerLink = h.doc.createElement('a');
    innerLink.textContent = 'Techniques';
    panel.appendChild(innerLink);
    drawer.appendChild(summary);
    drawer.appendChild(panel);

    const outside = h.doc.createElement('div');
    const themeBtn = h.doc.createElement('button');
    themeBtn.setAttribute('type', 'button');
    themeBtn.setAttribute('data-theme-toggle', '');
    themeBtn.setAttribute('aria-pressed', 'false');
    themeBtn.setAttribute('aria-label', 'Light theme');

    h.doc.body.appendChild(drawer);
    h.doc.body.appendChild(outside);
    h.doc.body.appendChild(themeBtn);
    h.runScript();

    // Clicking inside drawer keeps it open
    await h.dispatchDoc('click', { target: innerLink });
    assert.equal(drawer.open, true);

    // Clicking outside closes it
    await h.dispatchDoc('click', { target: outside });
    assert.equal(drawer.open, false);

    // Pressing Escape closes an open drawer and restores focus to summary
    drawer.open = true;
    innerLink.focus();
    await h.dispatchDoc('keydown', { key: 'Escape', target: innerLink });
    assert.equal(drawer.open, false);
    assert.equal(h.doc.activeElement, summary);

    // Theme toggle updates aria-pressed without overwriting static aria-label
    assert.equal(themeBtn.getAttribute('aria-label'), 'Light theme');
    await h.dispatchDoc('click', { target: themeBtn });
    assert.equal(themeBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(themeBtn.getAttribute('aria-label'), 'Light theme');
  });

  it('defaults to dark theme even under OS light preference and toggles hero comparison plate', async () => {
    const h = createHarness();
    h.windowObj.matchMedia = () => ({ matches: true });

    const themeBtn = h.doc.createElement('button');
    themeBtn.setAttribute('type', 'button');
    themeBtn.setAttribute('data-theme-toggle', '');
    themeBtn.setAttribute('aria-pressed', 'false');

    const plate = h.doc.createElement('figure');
    plate.setAttribute('data-hero-plate', '');
    const imgAfter = h.doc.createElement('img');
    imgAfter.setAttribute('class', 'hero-plate-img hero-plate-img--after');
    const hud = h.doc.createElement('span');
    hud.setAttribute('data-plate-hud', '');
    hud.textContent = 'Directed · Low angle';
    const plateBtn = h.doc.createElement('button');
    plateBtn.setAttribute('type', 'button');
    plateBtn.setAttribute('data-plate-toggle', '');
    plateBtn.setAttribute('aria-pressed', 'false');
    plateBtn.textContent = 'Compare default';

    plate.appendChild(imgAfter);
    plate.appendChild(hud);
    plate.appendChild(plateBtn);
    h.doc.body.appendChild(themeBtn);
    h.doc.body.appendChild(plate);

    h.runScript();

    // Dark theme stays default even when matchMedia prefers light
    assert.equal(themeBtn.getAttribute('aria-pressed'), 'false');
    await h.dispatchDoc('click', { target: themeBtn });
    assert.equal(h.doc.documentElement.dataset.theme, 'light');
    assert.equal(themeBtn.getAttribute('aria-pressed'), 'true');

    // Toggle hero plate to default ("before") frame and verify cleanup on transitionend
    await h.dispatchDoc('click', { target: plateBtn });
    assert.equal(plate.dataset.plateState, 'before');
    assert.equal(plate.dataset.plateAnimating, 'true');
    assert.equal(plateBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(plateBtn.textContent, 'Show directed');
    assert.equal(hud.textContent, 'Default · Eye level');

    imgAfter.dispatchEvent({ type: 'transitionend' });
    assert.equal(plate.dataset.plateAnimating, undefined);

    // Toggle back to directed ("after") frame
    await h.dispatchDoc('click', { target: plateBtn });
    assert.equal(plate.dataset.plateState, 'after');
    assert.equal(plateBtn.getAttribute('aria-pressed'), 'false');
    assert.equal(plateBtn.textContent, 'Compare default');
    assert.equal(hud.textContent, 'Directed · Low angle');
  });
});
