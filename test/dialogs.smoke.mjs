import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientPath = path.join(here, '..', 'client.js');

const fakeReact = {
  createElement: (type, props, ...kids) => {
    const p = Object.assign({}, props || {});
    if (kids.length === 1) p.children = kids[0];
    else if (kids.length > 1) p.children = kids;
    return { type, props: p };
  },
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useEffect: () => {},
  useMemo: (f) => f(),
  useRef: (v) => ({ current: v }),
  useCallback: (f) => f,
};

function deepRender(node) {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const c of node) deepRender(c);
    return;
  }
  if (typeof node.type === 'function') {
    const out = node.type(node.props);
    deepRender(out);
    return;
  }
  if (node.props) deepRender(node.props.children);
}

let definition = null;
globalThis.window = {
  __ModuleLoader__: {
    load(def) {
      definition = def;
    },
  },
};
await import(pathToFileURL(clientPath).href);
const api = definition.factory((name) => {
  if (name === 'react') return fakeReact;
  throw new Error('unexpected require: ' + name);
});
const T = api.__test;

function makeFakeDoc() {
  function el(name) {
    return {
      localName: name,
      children: [],
      _text: '',
      parentNode: null,
      get textContent() {
        return this._text + this.children.map((c) => c.textContent).join('');
      },
      set textContent(v) {
        this.children.length = 0;
        this._text = v == null ? '' : String(v);
      },
      get firstElementChild() {
        return this.children[0] || null;
      },
      appendChild(c) {
        if (c.parentNode) c.parentNode.removeChild(c);
        c.parentNode = this;
        this.children.push(c);
        return c;
      },
      insertBefore(c, ref) {
        if (c.parentNode) c.parentNode.removeChild(c);
        c.parentNode = this;
        const i = ref ? this.children.indexOf(ref) : -1;
        if (i < 0) this.children.push(c);
        else this.children.splice(i, 0, c);
        return c;
      },
      removeChild(c) {
        const i = this.children.indexOf(c);
        if (i >= 0) this.children.splice(i, 1);
        c.parentNode = null;
        return c;
      },
      remove() {
        if (this.parentNode) this.parentNode.removeChild(this);
      },
      cloneNode() {
        const copy = el(this.localName);
        copy._text = this._text;
        for (const c of this.children) copy.appendChild(c.cloneNode(true));
        return copy;
      },
    };
  }
  return { createElement: el, importNode: (n) => n };
}

let checked = 0;

// 1) every palette entry can be created with defaults
for (const kind of ['ktr', 'kjb']) {
  for (const group of T.PALETTE[kind]) {
    for (const type of group.types) {
      const doc = makeFakeDoc();
      const root = doc.createElement(kind === 'ktr' ? 'transformation' : 'job');
      const model = { kind, root, items: [], hops: [], connections: [{ name: 'MySQL' }] };
      const el = T.addStep(doc, model, type, 10, 20);
      assert.ok(el, kind + '/' + type + ' 创建失败');
      assert.equal(el.localName, kind === 'ktr' ? 'step' : 'entry');
      checked++;
    }
  }
}

// 2) every registered step editor can read a freshly created step and render
for (const type of Object.keys(T.STEP_EDITORS)) {
  const doc = makeFakeDoc();
  const root = doc.createElement('transformation');
  const model = { kind: 'ktr', root, items: [], hops: [], connections: [{ name: 'MySQL' }] };
  const el = T.addStep(doc, model, type === 'XMLInput' ? 'GetXMLData' : type === 'GetSystemInfo' ? 'SystemInfo' : type, 10, 20);
  const item = {
    idx: 0,
    el,
    name: el.children.find((c) => c.localName === 'name').textContent,
    type: el.children.find((c) => c.localName === 'type').textContent,
    x: 10,
    y: 20,
  };
  model.items.push(item);
  const Comp = T.STEP_EDITORS[type];
  const out = Comp({
    model,
    item,
    mutate: (fn) => { fn(el); return 1; },
    onSelect: () => {},
    onClose: () => {},
    onCancel: () => {},
    showToast: () => {},
  });
  deepRender(out);
  checked++;
}

// 3) round-trip write/read for key steps
{
  const doc = makeFakeDoc();
  const root = doc.createElement('transformation');
  const model = { kind: 'ktr', root, items: [], hops: [], connections: [{ name: 'MySQL' }] };
  const el = T.addStep(doc, model, 'GetXMLData', 0, 0);
  el.children.find((c) => c.localName === 'loopxpath').textContent = '/root/item';
  const d = T.readXmlInputDraft(el);
  assert.equal(d.loopxpath, '/root/item');
  assert.ok(Array.isArray(d.fields));
}

// 4) all dialog-only helper exports exist
for (const fn of ['readTableInputDraft', 'readTableOutputDraft', 'readConstantDraft', 'readSystemInfoDraft', 'readXmlInputDraft', 'readSelectValuesDraft', 'readValueMapperDraft', 'readJsonOutputDraft']) {
  assert.equal(typeof T[fn], 'function', fn + ' 未导出');
}

console.log('SMOKE OK (' + checked + ' checks)');
