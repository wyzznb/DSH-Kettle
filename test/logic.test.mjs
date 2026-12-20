import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientPath = path.join(here, '..', 'client.js');

let count = 0;
function test(name, fn) {
  try {
    fn();
    count++;
    console.log('  ok   ' + name);
  } catch (err) {
    console.error('  FAIL ' + name);
    throw err;
  }
}

const fakeReact = {
  createElement: () => null,
  useState: () => [null, () => {}],
  useEffect: () => {},
  useMemo: (f) => f(),
  useRef: () => ({ current: null }),
  useCallback: (f) => f,
};

let definition = null;
globalThis.window = {
  __ModuleLoader__: {
    load(def) {
      definition = def;
    },
  },
};
await import(pathToFileURL(clientPath).href);
assert.ok(definition, 'client.js 应调用 __ModuleLoader__.load');
const api = definition.factory((name) => {
  if (name === 'react') return fakeReact;
  throw new Error('unexpected require: ' + name);
});
const T = api.__test;

function E(name, text, children) {
  const el = { localName: name, textContent: text === undefined || text === null ? '' : String(text), children: children || [] };
  for (const c of el.children) c.parentNode = el;
  return el;
}

function makeTableInput(name, sql, limit) {
  return E('step', '', [
    E('name', name),
    E('type', 'TableInput'),
    E('description', ''),
    E('connection', '本地MySQL'),
    E('sql', sql),
    E('limit', String(limit || 0)),
  ]);
}
function makeFilter(name, left, fn, right, trueTo, falseTo) {
  return E('step', '', [
    E('name', name),
    E('type', 'FilterRows'),
    E('send_true_to', trueTo || ''),
    E('send_false_to', falseTo || ''),
    E('compare', '', [
      E('condition', '', [E('negated', 'N'), E('leftvalue', left), E('function', fn), E('rightvalue', right)]),
    ]),
  ]);
}
function makeOutput(name, table) {
  return E('step', '', [E('name', name), E('type', 'TableOutput'), E('connection', '本地MySQL'), E('table', table)]);
}
function makeModel(steps, hops) {
  return {
    kind: 'ktr',
    root: E('transformation'),
    fileName: 'test.ktr',
    items: steps.map((el, idx) => ({
      idx,
      el,
      name: el.children.find((c) => c.localName === 'name').textContent,
      type: el.children.find((c) => c.localName === 'type').textContent,
      x: 0,
      y: 0,
    })),
    hops: hops.map(([from, to]) => ({ el: E('hop'), from, to, enabled: true })),
    connections: [{ name: '本地MySQL' }],
  };
}

test('parseSelectColumns 解析别名与表前缀', () => {
  const cols = T.parseSelectColumns(
    'SELECT a.id AS 患者ID, b.name 姓名, COUNT(*) AS 数量, c.age FROM t JOIN u ON 1=1'
  );
  assert.deepEqual(cols, ['患者ID', '姓名', '数量', 'age']);
  assert.deepEqual(T.parseSelectColumns('select id, name, age from t'), ['id', 'name', 'age']);
  assert.deepEqual(T.parseSelectColumns('select * from t'), []);
  assert.deepEqual(T.parseSelectColumns('select distinct p.id, p.name from p'), ['id', 'name']);
  assert.deepEqual(T.parseSelectColumns(''), []);
});

test('sampleValue 按字段名生成贴合的数据', () => {
  assert.equal(T.sampleValue('姓名', 0), '张三');
  assert.equal(T.sampleValue('患者ID', 0), '1000');
  assert.equal(T.sampleValue('age', 0), '30');
  assert.equal(T.sampleValue('金额', 0), '50.50');
  assert.equal(T.sampleValue('性别', 1), '女');
  assert.equal(T.sampleValue('科室', 2), '儿科');
  assert.equal(T.sampleValue('创建时间', 0), '2026-12-20 08:00:00');
  assert.equal(T.sampleValue('创建时间', 2), '2026-12-20 06:00:00');
  assert.equal(T.sampleValue('备注', 0), '备注-1');
});

test('generateRows 生成指定行数和字段', () => {
  const rows = T.generateRows(['姓名', '年龄'], 3);
  assert.equal(rows.length, 3);
  assert.deepEqual(Object.keys(rows[0]), ['姓名', '年龄']);
  assert.equal(rows[1].姓名, '李四');
  assert.equal(rows[1].年龄, '31');
});

test('evalCond 支持数值比较、取反和字段比较', () => {
  assert.equal(T.evalCond({ age: 20 }, { left: 'age', fn: 'greater', right: '18', negated: false }), true);
  assert.equal(T.evalCond({ age: 18 }, { left: 'age', fn: 'greater', right: '18', negated: false }), false);
  assert.equal(T.evalCond({ age: 18 }, { left: 'age', fn: 'greater', right: '18', negated: true }), true);
  assert.equal(T.evalCond({ a: 5, b: 5 }, { left: 'a', fn: 'equal', right: 'b', negated: false }), true);
  assert.equal(T.evalCond({ name: '张三' }, { left: 'name', fn: 'contains', right: '三', negated: false }), true);
});

test('runTest 顺序执行过滤并分流', () => {
  const model = makeModel(
    [
      makeTableInput('读门诊患者', 'SELECT p.patient_id AS 患者ID, p.name AS 姓名, p.age AS 年龄 FROM patients p', 0),
      makeFilter('过滤成人', '年龄', 'greater', '32', '写测试结果', '统计跳过'),
      makeOutput('写测试结果', 'test_result'),
      E('step', '', [E('name', '统计跳过'), E('type', 'Dummy')]),
    ],
    [
      ['读门诊患者', '过滤成人'],
      ['过滤成人', '写测试结果'],
      ['过滤成人', '统计跳过'],
    ]
  );
  const run = T.runTest(model, 5);
  assert.equal(run.ok, true, JSON.stringify(run.errors));
  assert.equal(run.steps.length, 4);
  const filter = run.steps.find((s) => s.name === '过滤成人');
  assert.equal(filter.inputCount, 5);
  assert.equal(filter.outputCount, 2);
  assert.equal(filter.preview.length, 2);
  const out = run.steps.find((s) => s.name === '写测试结果');
  assert.equal(out.inputCount, 2);
  assert.equal(out.outputCount, 2);
  const dummy = run.steps.find((s) => s.name === '统计跳过');
  assert.equal(dummy.inputCount, 3);
});

test('runTest 识别循环并给出错误', () => {
  const model = makeModel(
    [makeTableInput('A', 'select id from t', 0), makeTableInput('B', 'select id from t', 0)],
    [
      ['A', 'B'],
      ['B', 'A'],
    ]
  );
  assert.ok(T.findCycle(model));
  const run = T.runTest(model, 2);
  assert.equal(run.ok, false);
  assert.ok(run.errors.some((e) => e.indexOf('循环') >= 0));
});

test('validateModel 通过合法转换', () => {
  const model = makeModel(
    [
      makeTableInput('读门诊患者', 'SELECT p.name AS 姓名 FROM patients p', 0),
      makeFilter('过滤成人', '年龄', 'greater', '18', '写测试结果', ''),
      makeOutput('写测试结果', 'test_result'),
    ],
    [
      ['读门诊患者', '过滤成人'],
      ['过滤成人', '写测试结果'],
    ]
  );
  const issues = T.validateModel(model);
  assert.equal(issues.filter((i) => i.level === 'error').length, 0, JSON.stringify(issues));
  assert.ok(issues.some((i) => i.level === 'ok'));
});

test('validateModel 报出重复名称与悬空连线', () => {
  const model = makeModel(
    [makeTableInput('读门诊患者', 'select 1 as x from t', 0), makeTableInput('读门诊患者', 'select 1 as x from t', 0)],
    [['读门诊患者', '不存在的步骤']]
  );
  const issues = T.validateModel(model);
  assert.ok(issues.some((i) => i.level === 'error' && i.text.indexOf('名称重复') >= 0));
  assert.ok(issues.some((i) => i.level === 'error' && i.text.indexOf('连线终点不存在') >= 0));
});

test('generateInputData 从 SQL 字段生成测试数据', () => {
  const model = makeModel([makeTableInput('读门诊', 'SELECT p.name AS 姓名, p.age AS 年龄 FROM t p', 0)], []);
  const gen = T.generateInputData(model, 4);
  assert.equal(gen.length, 1);
  assert.deepEqual(gen[0].columns, ['姓名', '年龄']);
  assert.equal(gen[0].rows.length, 4);
});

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

test('addStep 添加转换步骤并自动去重命名', () => {
  const doc = makeFakeDoc();
  const root = doc.createElement('transformation');
  const model = { kind: 'ktr', root, items: [], hops: [], connections: [{ name: '本地MySQL' }] };
  const el1 = T.addStep(doc, model, 'FilterRows', 10, 20);
  const name1 = el1.children.find((c) => c.localName === 'name').textContent;
  assert.equal(name1, T.typeLabel('FilterRows'));
  model.items = [{ name: name1 }, { name: 'FilterRows' }];
  const el2 = T.addStep(doc, model, 'FilterRows', 30, 40);
  const name2 = el2.children.find((c) => c.localName === 'name').textContent;
  assert.equal(name2, T.typeLabel('FilterRows') + ' 2');
  assert.equal(root.children.filter((c) => c.localName === 'step').length, 2);
});

test('addHop 建立跳线并放入 order', () => {
  const doc = makeFakeDoc();
  const root = doc.createElement('transformation');
  const step = doc.createElement('step');
  root.appendChild(step);
  const model = { kind: 'ktr', root, items: [{ name: 'A' }, { name: 'B' }], hops: [], connections: [] };
  T.addHop(doc, model, 'A', 'B');
  const order = root.children.find((c) => c.localName === 'order');
  assert.ok(order);
  assert.equal(order.children.length, 1);
  assert.equal(order.children[0].children.find((c) => c.localName === 'from').textContent, 'A');
  assert.throws(() => T.addHop(doc, model, 'A', 'A'));
});

test('deleteItemEl 删除步骤时一并删除关联跳线', () => {
  const doc = makeFakeDoc();
  const root = doc.createElement('transformation');
  const order = doc.createElement('order');
  const hopA = doc.createElement('hop');
  const hopB = doc.createElement('hop');
  order.appendChild(hopA);
  order.appendChild(hopB);
  root.appendChild(order);
  const stepEl = doc.createElement('step');
  root.appendChild(stepEl);
  const model = {
    kind: 'ktr',
    root,
    items: [{ name: 'A', el: stepEl }, { name: 'B', el: doc.createElement('step') }],
    hops: [
      { from: 'A', to: 'B', el: hopA },
      { from: 'B', to: 'A', el: hopB },
    ],
    connections: [],
  };
  T.deleteItemEl(model, model.items[0]);
  assert.equal(root.children.includes(stepEl), false);
  assert.equal(order.children.length, 0);
});

test('groupColumns 从子元素收集列名', () => {
  const fields = E('fields', '', [
    E('field', '', [E('name', '姓名'), E('type', 'String')]),
    E('field', '', [E('name', '年龄'), E('type', 'Integer')]),
  ]);
  assert.deepEqual(T.groupColumns(fields), ['name', 'type']);
  assert.equal(T.groupChildTag(fields), 'field');
});

console.log('ALL ' + count + ' TESTS PASSED');
