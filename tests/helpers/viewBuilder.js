import { afterEach, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { mount } from '@vue/test-utils';
import LxViewBuilder from '@/components/ViewBuilder.vue';

const mounted = [];

afterEach(() => {
  while (mounted.length) {
    const { wrapper, container } = mounted.pop();
    try {
      wrapper.unmount();
    } catch {
      // already unmounted
    }
    container.remove();
  }
});

const noopDirective = {
  beforeMount() {},
  mounted() {},
  beforeUnmount() {},
  unmounted() {},
};

/**
 * lx-ui components are loaded lazily, so the first render in a cold run can take several seconds.
 * vi.waitFor default timeout (1s) is not enough, use this one.
 */
export const until = (fn, timeout = 20000) => vi.waitFor(fn, { timeout, interval: 50 });

/**
 * Mounts LxViewBuilder inside a host that keeps the model like a real v-model consumer would.
 * ViewBuilder creates missing objects (forms, sections, stacks) through update:modelValue,
 * so without a stateful host nested content would never render.
 *
 * @param {Object} schema - schema passed to LxViewBuilder
 * @param {Object} [options]
 * @param {Object} [options.model] - initial modelValue
 * @param {Object} [options.props] - additional LxViewBuilder props
 * @param {Object} [options.global] - additional mount global config
 * @returns {{ wrapper, view, state, getModel, events, setProps }}
 */
export function mountView(schema, { model = null, props = {}, global = {} } = {}) {
  const state = ref(model);
  const schemaRef = ref(schema);
  const extraProps = ref(props);
  const events = { emit: [], rowActionClick: [], update: [] };

  const Host = defineComponent({
    setup() {
      return () =>
        h(LxViewBuilder, {
          schema: schemaRef.value,
          modelValue: state.value,
          ...extraProps.value,
          'onUpdate:modelValue': (value) => {
            events.update.push(value);
            state.value = value;
          },
          onEmit: (...args) => events.emit.push(args),
          onRowActionClick: (...args) => events.rowActionClick.push(args),
        });
    },
  });

  const container = document.createElement('div');
  container.className = 'lx';
  document.body.appendChild(container);

  const wrapper = mount(Host, {
    attachTo: container,
    global: {
      ...global,
      // DropDownMenu measures itself with getComputedStyle on a ref that is null in happy-dom (unhandled rejection)
      stubs:
        Array.isArray(global.stubs) || !global.stubs
          ? [...new Set(['RouterLink', 'teleport', 'DropDownMenu', ...(global.stubs || [])])]
          : {
              ...Object.fromEntries(
                ['RouterLink', 'teleport', 'DropDownMenu'].map((name) => [name, true])
              ),
              ...global.stubs,
            },
      directives: { ClickAway: noopDirective, ...(global.directives || {}) },
    },
  });
  mounted.push({ wrapper, container });

  return {
    wrapper,
    state,
    events,
    view: () => wrapper.findComponent(LxViewBuilder),
    getModel: () => state.value,
    setSchema: (value) => {
      schemaRef.value = value;
    },
    setProps: (value) => {
      extraProps.value = { ...extraProps.value, ...value };
    },
  };
}

// schema fragments

export const stack = (properties, lx = {}) => ({
  type: 'object',
  lx: { displayType: 'stack', ...lx },
  properties,
});

export const section = (properties, lx = {}, extra = {}) => ({
  type: 'object',
  lx: { displayType: 'section', ...lx },
  properties,
  ...extra,
});

export const form = (properties, lx = {}, extra = {}) => ({
  type: 'object',
  lx: { displayType: 'form', ...lx },
  properties,
  ...extra,
});

export const filters = (properties, lx = {}) => ({
  type: 'object',
  lx: { displayType: 'filters', ...lx },
  properties,
});

export const root = (properties, extra = {}) => ({ type: 'object', properties, ...extra });

/**
 * Blocks wrap a node ({ properties, model, path }) into the next level of schema.
 * `path` is the model path of the leaf relative to the node's model.
 * A location is a list of blocks from outer to inner, e.g. ['form', 'section', 'stack'].
 */
const wrapNode = (name, schemaOf, node) => ({
  properties: { [name]: schemaOf(node.properties) },
  model: { [name]: node.model },
  path: [name, ...node.path],
});

export const blocks = {
  stack: (node, depth) => wrapNode(`s${depth}`, (p) => stack(p), node),
  section: (node) => wrapNode('main', (p) => section(p), node),
  'second section': (node) => ({
    properties: { main: section({}), extra: section(node.properties) },
    model: { main: {}, extra: node.model },
    path: ['extra', ...node.path],
  }),
  form: (node) => wrapNode('form', (p) => form(p), node),
  filters: (node) => wrapNode('filters', (p) => filters(p), node),
  // Root-only expander and content containers used by the layout tests.
  expander: (node) =>
    wrapNode(
      'exp',
      (p) => ({
        type: 'object',
        lx: { displayType: 'expander', label: 'Expander', expanded: true },
        properties: p,
      }),
      node
    ),
  loaderView: (node) =>
    wrapNode(
      'loaderView',
      (p) => ({ type: 'object', lx: { displayType: 'loaderView', loading: false }, properties: p }),
      node
    ),
  // object with a value is rendered as LxDataBlock
  dataBlock: (node) =>
    wrapNode('block', (p) => ({ type: 'object', title: 'Block', properties: p }), node),
  // object with a value and displayType 'modal' is rendered as a list item that edits the object in a modal
  objectModal: (node) =>
    wrapNode(
      'obj',
      (p) => ({
        type: 'object',
        title: 'Obj',
        lx: { displayType: 'modal', nameAttribute: 'name' },
        properties: p,
      }),
      { ...node, model: { name: 'Object', ...node.model } }
    ),
  // array of objects is rendered as LxAppendableList, the leaf is a property of the first item
  appendableList: (node) => ({
    properties: { list: { type: 'array', items: { type: 'object', properties: node.properties } } },
    model: { list: [node.model] },
    path: ['list', 0, ...node.path],
  }),
};

/**
 * Builds a location from blocks (outer to inner). `root` is implicit, it is the view itself.
 * @param {string[]} chain - e.g. ['form', 'section', 'stack', 'stack']
 */
export function buildLocation(chain) {
  return {
    key: ['root', ...chain].join('>').replace(/^root>(form|filters)/, '$1'),
    chain,
    build: (leaf, value) => {
      let node = {
        properties: leaf === undefined ? {} : { item: leaf },
        model: value === undefined ? {} : { item: value },
        path: ['item'],
      };
      let stackDepth = chain.filter((block) => block === 'stack').length;
      [...chain].reverse().forEach((block) => {
        node = blocks[block](node, stackDepth);
        if (block === 'stack') stackDepth -= 1;
      });
      return { schema: root(node.properties), model: node.model, path: node.path };
    },
  };
}

/** Places that can hold leaves in the current ViewBuilder, without stacks. */
export const contexts = [
  [],
  ['form', 'section'],
  ['form', 'second section'],
  ['filters', 'section'],
];

/** Stack nesting depths supported by the current ViewBuilder / FormBuilder (2 levels are hard-coded). */
export const stackDepths = [0, 1, 2];

/** Every context x every supported stack depth. */
export const locations = contexts.flatMap((context) =>
  stackDepths.map((depth) => buildLocation([...context, ...Array(depth).fill('stack')]))
);

/**
 * Catalog exceptions for leaves that render as LxPlaceholder (unsupported schema, lx.wrapper 'placeholder').
 * The placeholder is shown only directly in a form / filters section row, elsewhere nothing is rendered.
 */
const nothingRendered = {
  reason: 'placeholder renders nothing outside a section row',
  expected: null,
};
export const placeholderOnlyInSection = Object.fromEntries(
  locations
    .filter((loc) => loc.chain.length === 0 || loc.chain[loc.chain.length - 1] === 'stack')
    .map((loc) => [loc.key, nothingRendered])
);

export const getAtPath = (obj, path) =>
  path.reduce((acc, key) => (acc === null || acc === undefined ? undefined : acc[key]), obj);

/** Waits so that negative assertions (something is NOT rendered) run after lazy components had time to load. */
export const settle = async (ms = 500) => {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
  await vi.waitFor(() => {}, { timeout: 1000 });
};

/** Waits until the rendered html stops changing (lazy lx-ui components finished loading). */
export async function stableHtml(wrapper, { quiet = 500, timeout = 20000 } = {}) {
  const started = Date.now();
  let html = wrapper.html();
  let changedAt = Date.now();
  while (Date.now() - changedAt < quiet && Date.now() - started < timeout) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
    const next = wrapper.html();
    if (next !== html) {
      html = next;
      changedAt = Date.now();
    }
  }
  return html;
}

export function countIn(html, selector) {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container.querySelectorAll(selector).length;
}
