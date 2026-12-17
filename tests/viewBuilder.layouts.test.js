/* eslint-disable no-restricted-imports */
import { describe, test, expect, beforeAll } from 'vitest';
import { h } from 'vue';
import {
  mountView,
  buildLocation,
  contexts,
  until,
  stableHtml,
  countIn,
  getAtPath,
} from './helpers/viewBuilder';

const catalog = Object.values(import.meta.glob('./catalog/*.js', { eager: true })).flatMap(
  (mod) => mod.default || []
);

// Representative inputs and pickers tested in each layout.
const leaves = [
  'inputs: textInput string with value',
  'inputs: textArea with value',
  'inputs: toggle true',
  'inputs: numberInput with value',
  'inputs: checkbox true',
  'pickers: dateTimePicker date',
  'pickers: valuePicker string enum',
  'pickers: contentSwitcher',
].map((key) => {
  const entry = catalog.find((item) => item.key === key);
  if (!entry) throw new Error(`catalog entry not found: ${key}`);
  return entry;
});

const dataBlock = '[data-component="lx-data-block"]';

// lx-ui Modal fails with "Maximum recursive updates" in happy-dom, the stub renders its content after open()
const ModalStub = {
  name: 'Modal',
  data: () => ({ opened: false }),
  methods: {
    open() {
      this.opened = true;
    },
    close() {
      this.opened = false;
    },
  },
  render() {
    return h(
      'div',
      { 'data-component': 'lx-modal-stub' },
      this.opened ? this.$slots.default?.() : []
    );
  },
};

const openListItem = async (wrapper) => {
  await wrapper.find('.lx-list-item').trigger('click');
  await stableHtml(wrapper, { quiet: 500, timeout: 5000 });
};

/*
 * marker: the container itself must be rendered (the current builders render unknown objects as a dataBlock, so a
 *         leaf found inside is not enough)
 * forbid: must not be rendered at all (fallback of unknown objects)
 * fails:  true for all leaves, or a function (entry, loc) that tells which leaves fail today
 * Containers are tested in the view root and in form / filter sections.
 */
const structures = [
  { name: 'loaderView', chain: ['loaderView'], marker: '.lx-loader-view-wrapper' },
  // at most 2 stacks in a row, a third one is not a stack (falls back to a dataBlock), by design, so it never passes
  {
    name: 'stack x3 (not allowed)',
    chain: ['stack', 'stack', 'stack'],
    forbid: dataBlock,
    fails: true,
  },
  {
    name: 'stack x4 (not allowed)',
    chain: ['stack', 'stack', 'stack', 'stack'],
    forbid: dataBlock,
    fails: true,
  },
  // A loaderView between stacks starts the count again.
  {
    name: 'stack > stack > loaderView > stack > stack',
    chain: ['stack', 'stack', 'loaderView', 'stack', 'stack'],
    marker: '.lx-loader-view-wrapper',
    forbid: dataBlock,
  },
  // any leaf in dataBlock / appendableList
  {
    name: 'dataBlock',
    chain: ['dataBlock'],
  },
  {
    name: 'appendableList',
    chain: ['appendableList'],
  },
  // item edit form of a modal object
  {
    name: 'objectModal',
    chain: ['objectModal'],
    modal: true,
    prepare: openListItem,
  },
];

const locations = [
  ...contexts.flatMap((context) =>
    structures.map((structure) => ({
      ...structure,
      ...buildLocation([...context, ...structure.chain]),
      inContext: context.length > 0,
      contextLocation: buildLocation(context),
    }))
  ),
  ...[0, 1, 2]
    .map((depth) => ({
      name: 'root expander',
      chain: ['expander', ...Array(depth).fill('stack')],
      marker: '[data-component="lx-expander"]',
    }))
    .map((structure) => ({
      ...structure,
      ...buildLocation(structure.chain),
      inContext: false,
      contextLocation: buildLocation([]),
    })),
];

const baselines = new Map();
const baselineOf = (loc) => {
  if (!baselines.has(loc.key)) {
    baselines.set(
      loc.key,
      (async () => {
        const { schema, model } = loc.build(undefined);
        const { wrapper } = mountView(schema, { model });
        const html = await stableHtml(wrapper, { quiet: 500 });
        wrapper.unmount();
        return html;
      })()
    );
  }
  return baselines.get(loc.key);
};

const added = (wrapper, selector, baseline) =>
  wrapper.findAll(selector).length - countIn(baseline, selector);

// components are loaded lazily, load them once so the checks below do not depend on the load time
beforeAll(async () => {
  await Promise.all(
    leaves.map(async (entry) => {
      const { schema, model } = buildLocation([]).build(entry.leaf, entry.value);
      const { wrapper } = mountView(schema, { model, props: entry.props, global: entry.global });
      await stableHtml(wrapper, { quiet: 500 });
      wrapper.unmount();
    })
  );
});

describe.each(locations)('$key', (loc) => {
  const failsFor = (entry) => (typeof loc.fails === 'function' ? loc.fails(entry, loc) : loc.fails);

  test.each(leaves)('renders $key', async (entry) => {
    const baseline = await baselineOf(loc);
    // the layout of the context can contain the same component (filters are an expander)
    const chrome = await baselineOf(loc.contextLocation);
    const { schema, model } = loc.build(entry.leaf, entry.value);
    const stubs = loc.modal
      ? {
          ...Object.fromEntries((entry.global?.stubs || []).map((name) => [name, true])),
          Modal: ModalStub,
        }
      : entry.global?.stubs;
    const { wrapper } = mountView(schema, {
      model,
      props: entry.props,
      global: { ...entry.global, stubs },
    });

    const assertRendered = () => {
      expect(added(wrapper, entry.selector, baseline)).toBe(entry.count ?? 1);
      if (loc.marker) expect(added(wrapper, loc.marker, chrome)).toBe(1);
      if (loc.forbid) expect(wrapper.findAll(loc.forbid).length).toBe(0);
    };
    if (loc.prepare) {
      await stableHtml(wrapper, { quiet: 500, timeout: 5000 });
      await loc.prepare(wrapper);
    }
    if (loc.key === 'filters>section>appendableList') {
      await until(() =>
        expect(wrapper.find('[data-component="lx-appendable-list"]').exists()).toBe(true)
      );
      await wrapper.find('.lx-filter-wrapper .lx-head').trigger('click');
      // Happy DOM does not notify the virtualized list when its hidden filter is opened.
      window.dispatchEvent(new Event('resize'));
    }
    if (failsFor(entry)) {
      await stableHtml(wrapper, { quiet: 600, timeout: 5000 });
      // test.fails can not be chosen per test.each row, so the expectation is inverted by hand
      expect(assertRendered, 'now supported, remove it from the failing list').toThrow();
    } else {
      await until(assertRendered);
    }
  });
});

test('root expander renders editable stacks without an automatic form', async () => {
  const location = buildLocation(['expander', 'stack', 'stack']);
  const { schema, path } = location.build({ type: 'string', default: 'Initial' });
  schema.properties.exp.properties.s1.properties.s2.required = ['item'];
  const { wrapper, getModel, view } = mountView(schema, { model: {} });

  await until(() => {
    expect(wrapper.find('[data-component="lx-text-input"] input').exists()).toBe(true);
    expect(getAtPath(getModel(), path)).toBe('Initial');
  });
  const expander = wrapper.find('[data-component="lx-expander"]');
  expect(expander.find('form').exists()).toBe(false);
  expect(expander.findAll('.lx-stack')).toHaveLength(2);
  const header = expander.find('.lx-head');
  expect(header.attributes('aria-label')).toBe('Expander');
  expect(header.attributes('aria-expanded')).toBe('true');
  await header.trigger('click');
  expect(header.attributes('aria-expanded')).toBe('false');
  await header.trigger('click');
  expect(header.attributes('aria-expanded')).toBe('true');
  await wrapper.find('[data-component="lx-text-input"] input').setValue('Updated');
  expect(getAtPath(getModel(), path)).toBe('Updated');
  expect(view().vm.validateModel()).toEqual([]);
  await wrapper.find('[data-component="lx-text-input"] input').setValue('');
  expect(view().vm.validateModel()).toEqual([
    expect.objectContaining({
      propertyPath: `modelClone.${path.join('.')}`,
      validator: 'required',
    }),
  ]);
});

test('root expander forwards configuration and events', async () => {
  const { schema, model } = buildLocation(['expander']).build({ type: 'string' }, 'Value');
  const options = {
    ariaLabel: 'Details',
    region: true,
    invalid: true,
    invalidationMessage: 'Invalid details',
    renderMode: 'dynamic',
    hasShortlistReset: true,
    actionDefinitions: [{ id: 'refresh', name: 'Refresh' }],
    actionGroupDefinitions: [{ id: 'actions', name: 'Actions' }],
  };
  Object.assign(schema.properties.exp.lx, options);
  const { wrapper, events } = mountView(schema, {
    model,
    global: {
      stubs: {
        Expander: {
          name: 'ExpanderUnderTest',
          props: Object.keys(options),
          emits: ['resetFilters', 'actionClick'],
          template: '<div><slot /></div>',
        },
      },
    },
  });
  await until(() =>
    expect(wrapper.findComponent({ name: 'ExpanderUnderTest' }).exists()).toBe(true)
  );
  const expander = wrapper.findComponent({ name: 'ExpanderUnderTest' });
  Object.entries(options).forEach(([name, value]) => {
    expect(expander.props(name)).toEqual(value);
  });
  expander.vm.$emit('resetFilters');
  expander.vm.$emit('actionClick', 'refresh');
  expect(events.emit).toEqual([
    ['resetFilters', 'exp', undefined, undefined],
    ['actionClick', 'exp', 'refresh', undefined],
  ]);
});

test('root expander supports dynamic rendering, validation and header actions', async () => {
  const { schema, model } = buildLocation(['expander']).build({ type: 'string' }, 'Value');
  Object.assign(schema.properties.exp.lx, {
    expanded: false,
    ariaLabel: 'Details panel',
    region: true,
    invalid: true,
    invalidationMessage: 'Invalid details',
    renderMode: 'dynamic',
    hasShortlistReset: true,
    actionDefinitions: [{ id: 'refresh', name: 'Refresh', icon: 'refresh' }],
  });
  const { wrapper, events } = mountView(schema, { model });
  await until(() => {
    expect(wrapper.find('.lx-expander-action').exists()).toBe(true);
    expect(wrapper.find('.lx-expander-head-actions button').exists()).toBe(true);
  });
  const expander = wrapper.find('[data-component="lx-expander"]');
  expect(expander.classes()).toContain('lx-region');
  expect(expander.classes()).toContain('lx-invalid');
  expect(expander.find('.lx-head').attributes('aria-label')).toBe('Details panel');
  expect(expander.find('.lx-body').exists()).toBe(false);
  await expander.find('.lx-expander-action').trigger('click');
  await expander.find('.lx-expander-head-actions button').trigger('click');
  expect(events.emit).toEqual([
    ['resetFilters', 'exp', undefined, undefined],
    ['actionClick', 'exp', 'refresh', undefined],
  ]);
  await expander.find('.lx-head').trigger('click');
  await until(() => expect(expander.find('[data-component="lx-text-input"]').exists()).toBe(true));
  expect(expander.text()).toContain('Invalid details');
});

test('root expander forwards child events with their full path', async () => {
  const location = buildLocation(['expander', 'stack']);
  const { schema, model } = location.build({ type: 'string', lx: { displayType: 'button' } }, 'Go');
  const { wrapper, events } = mountView(schema, { model });
  await until(() => expect(wrapper.find('[data-component="lx-button"]').exists()).toBe(true));
  await wrapper.find('[data-component="lx-button"]').trigger('click');
  expect(events.emit[0]).toEqual(['click', 'exp.s1.item', undefined, undefined]);
});

test('root expander passes read-only state to nested inputs', async () => {
  const location = buildLocation(['expander', 'stack']);
  const { schema, model } = location.build({ type: 'string' }, 'Value');
  const { wrapper } = mountView(schema, { model, props: { readOnly: true } });
  await until(() => expect(wrapper.find('[data-component="lx-text-input"]').exists()).toBe(true));
  const input = wrapper.find('[data-component="lx-text-input"]');
  expect(input.text()).toContain('Value');
  expect(input.find('input').exists()).toBe(false);
});

test('root expander can contain a data block', async () => {
  const location = buildLocation(['expander', 'stack', 'dataBlock']);
  const { schema, model } = location.build({ type: 'string' }, 'Value');
  const { wrapper } = mountView(schema, { model });
  await until(() => {
    expect(wrapper.find(dataBlock).exists()).toBe(true);
    expect(wrapper.find('[data-component="lx-text-input"]').exists()).toBe(true);
  });
});

test.each([
  { name: 'stack', chain: ['stack'] },
  { name: 'form section', chain: ['form', 'section'] },
  { name: 'another expander', chain: ['expander'] },
])('nested expander uses the existing object fallback in $name', async ({ chain }) => {
  const location = buildLocation([...chain, 'expander']);
  const { schema, model } = location.build({ type: 'string' }, 'Value');
  const { wrapper } = mountView(schema, {
    model,
    global: {
      stubs: { DataBlock: { template: '<div data-test="fallback"><slot /></div>' } },
    },
  });
  await until(() => expect(wrapper.find('[data-test="fallback"]').exists()).toBe(true));
  expect(wrapper.findAll('[data-component="lx-expander"]')).toHaveLength(
    chain[0] === 'expander' ? 1 : 0
  );
});
