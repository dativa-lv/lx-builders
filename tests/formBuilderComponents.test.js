import { test, expect, afterEach, vi } from 'vitest';
import { LxForm } from '@dativa-lv/lx-ui';
import LxFormBuilder from '@/components/FormBuilder.vue';
import FormBuilderItem from '@/components/FormBuilderItem.vue';
import ViewBuilderContainer from '@/components/ViewBuilderContainer.vue';
import { mount } from '@vue/test-utils';
import { h, reactive } from 'vue';

let wrapper;

afterEach(() => {
  if (wrapper) {
    wrapper.unmount();
    wrapper = null;
  }
});

const buildWrapper = (schema, modelValue, stubs = {}) =>
  mount(
    {
      setup() {
        return () =>
          h(
            LxForm,
            { showHeader: false },
            { default: () => h(LxFormBuilder, { schema, modelValue }) }
          );
      },
    },
    { global: { stubs: { 'router-link': true, teleport: true, ...stubs } } }
  );

const buildSingle = (property, modelValue, stubs) =>
  buildWrapper({ type: 'object', properties: { item: property } }, modelValue, stubs);

const autoCompleteStub = {
  name: 'AutoCompleteUnderTest',
  props: [
    'iconAttribute',
    'tabindex',
    'valueSeparator',
    'kind',
    'searchTrigger',
    'enterKeyHint',
    'inputMask',
    'inputMode',
    'onSearch',
  ],
  emits: ['update:modelValue', 'update:searchString', 'search'],
  template: '<div data-component="lx-auto-complete" />',
};

const autoCompleteStubs = { AutoComplete: autoCompleteStub };

test.each([
  [
    { type: 'string', lx: { displayType: 'link', href: 'https://example.com' } },
    'String link',
    'String link',
  ],
  [
    { type: 'object', lx: { displayType: 'link' } },
    { value: 'Object link', href: 'https://example.com' },
    'Object link',
  ],
])('LxLink renders its label and destination', async (property, value, label) => {
  wrapper = buildSingle(property, { item: value });
  await vi.waitFor(
    () => {
      const link = wrapper.find('.lx-link-wrapper a.lx-link');
      expect(link.attributes('href')).toBe('https://example.com');
      expect(link.text()).toBe(label);
    },
    { timeout: 20000 }
  );
});

test.each([
  {
    component: 'dataBlock',
    stub: 'DataBlock',
    model: { heading: 'Block heading' },
    lx: {
      nameAttribute: 'heading',
      size: 'small',
      badge: 'not for data blocks',
      ariaLabel: 'Details',
      hasSelecting: true,
      selectionKind: 'multiple',
      selectable: false,
      selected: true,
      invalid: true,
      invalidationMessage: 'Invalid details',
    },
    expected: {
      name: 'Block heading',
      size: 'small',
      expandable: true,
      ariaLabel: 'Details',
      hasSelecting: true,
      selectionKind: 'multiple',
      selectable: false,
      selected: true,
      invalid: true,
      invalidationMessage: 'Invalid details',
    },
    excluded: 'badge',
  },
  {
    component: 'appendableList',
    stub: 'AppendableList',
    model: [{ name: 'Item' }],
    lx: {
      columnCount: 2,
      canAddItems: false,
      badge: 'not for lists',
      idAttribute: 'key',
      selectableAttribute: 'allowed',
      actionGroupDefinitions: [{ id: 'item-actions', name: 'Item actions' }],
      toolbarActionGroupDefinitions: [{ id: 'toolbar-actions', name: 'Toolbar actions' }],
      labelId: 'list-label',
      hasVirtualization: false,
    },
    expected: {
      columnCount: 2,
      canAddItems: false,
      readOnly: true,
      idAttribute: 'key',
      selectableAttribute: 'allowed',
      actionGroupDefinitions: [{ id: 'item-actions', name: 'Item actions' }],
      toolbarActionGroupDefinitions: [{ id: 'toolbar-actions', name: 'Toolbar actions' }],
      labelId: 'list-label',
      hasVirtualization: false,
    },
    excluded: 'badge',
  },
  {
    component: 'loaderView',
    stub: 'LoaderView',
    model: {},
    lx: { loading: true, label: 'Loading', canAddItems: false },
    expected: { label: 'Loading', loading: true },
    excluded: 'canAddItems',
  },
])('$component receives its own schema props', async (entry) => {
  const stub = {
    name: 'ContainerUnderTest',
    props: [
      'name',
      'size',
      'expandable',
      'columnCount',
      'canAddItems',
      'readOnly',
      'label',
      'modelValue',
      'badge',
      'loading',
      'ariaLabel',
      'hasSelecting',
      'selectionKind',
      'selectable',
      'selected',
      'invalid',
      'invalidationMessage',
      'idAttribute',
      'selectableAttribute',
      'actionGroupDefinitions',
      'toolbarActionGroupDefinitions',
      'labelId',
      'hasVirtualization',
    ],
    emits: [
      'update:modelValue',
      'actionClick',
      'selectingClick',
      'update:selected',
      'toolbarActionClick',
      'update:selectedValues',
    ],
    template: '<div><slot /></div>',
  };
  wrapper = mount(ViewBuilderContainer, {
    props: {
      id: 'container',
      path: 'item',
      component: entry.component,
      row: { title: 'Container title', lx: entry.lx },
      modelValue: entry.model,
      readOnly: true,
    },
    global: {
      stubs: { [entry.stub]: stub, Form: true, FormBuilder: true },
    },
  });
  await vi.waitFor(
    () => expect(wrapper.findComponent({ name: 'ContainerUnderTest' }).exists()).toBe(true),
    { timeout: 20000 }
  );
  const container = wrapper.findComponent({ name: 'ContainerUnderTest' });
  Object.entries(entry.expected).forEach(([name, value]) => {
    expect(container.props(name)).toEqual(value);
  });
  expect(container.props(entry.excluded)).toBeUndefined();
  if (entry.component === 'appendableList') {
    container.vm.$emit('update:modelValue', [{ name: 'Updated' }]);
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([[{ name: 'Updated' }]]);
    container.vm.$emit('toolbarActionClick', 'refresh', 'value');
    container.vm.$emit('update:selectedValues', { first: true });
    expect(wrapper.emitted('emit')).toEqual([
      ['toolbarActionClick', 'item', 'refresh', 'value'],
      ['update:selectedValues', 'item', { first: true }],
    ]);
  }
  if (entry.component === 'dataBlock') {
    container.vm.$emit('selectingClick', 'container');
    container.vm.$emit('update:selected', false);
    expect(wrapper.emitted('emit')).toEqual([
      ['selectingClick', 'item', 'container'],
      ['update:selected', 'item', false],
    ]);
  }
});

test('data block selection forwards changes without modifying its content model', async () => {
  const model = { name: 'Block' };
  wrapper = mount(ViewBuilderContainer, {
    props: {
      id: 'container',
      path: 'details',
      component: 'dataBlock',
      row: {
        type: 'object',
        properties: {},
        lx: { hasSelecting: true, selectionKind: 'multiple', selected: false },
      },
      modelValue: model,
    },
    global: { stubs: { Form: true, FormBuilder: true } },
  });
  await vi.waitFor(() => expect(wrapper.find('.lx-data-block-header input').exists()).toBe(true), {
    timeout: 20000,
  });
  await wrapper.find('.lx-data-block-header input').setValue(true);
  expect(wrapper.emitted('emit')).toContainEqual(['update:selected', 'details', true]);
  expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  expect(model).toEqual({ name: 'Block' });
});

test('appendable list uses its configured item ID and forwards actions', async () => {
  wrapper = mount(ViewBuilderContainer, {
    props: {
      id: 'container',
      path: 'entries',
      component: 'appendableList',
      row: {
        type: 'array',
        items: { type: 'object', properties: {} },
        lx: { idAttribute: 'code', hasVirtualization: false },
      },
      modelValue: [{ code: 'first', name: 'First' }],
    },
    global: { stubs: { FormBuilder: true } },
  });
  await vi.waitFor(
    () => expect(wrapper.find('.appendable-list-remove button').exists()).toBe(true),
    { timeout: 20000 }
  );
  const item = wrapper.find('.lx-appendable-list-item');
  const itemKey = item.attributes('id');
  expect(item.attributes('data-id')).toBe('first');
  await item.find('.appendable-list-remove button').trigger('click');
  expect(wrapper.emitted('emit')).toContainEqual([
    'actionClick',
    'entries',
    'appendableListDelete',
    { item: 'first', index: itemKey },
  ]);
});

const rowActionKinds = [
  'dataBlock',
  'appendableList',
  'objectModal',
  'listModal',
  'tableModal',
  'simpleList',
];
test.each(rowActionKinds)('%s rows use only rowActionDefinitions', async (kind) => {
  const rowActions = [{ id: 'help', name: 'Help' }];
  const componentActions = [{ id: 'refresh', name: 'Refresh' }];
  const field = {
    type: 'object',
    title: 'Field',
    lx: {
      displayType: 'toolbar',
      actionDefinitions: componentActions,
      rowActionDefinitions: rowActions,
    },
  };
  const fields = {
    field,
    legacy: {
      type: 'string',
      title: 'Legacy',
      lx: { actionDefinitions: [{ id: 'legacy', name: 'Legacy' }] },
    },
  };
  let row;
  let value;
  if (kind === 'simpleList') {
    row = {
      type: 'array',
      items: {
        type: 'string',
        lx: { actionDefinitions: componentActions, rowActionDefinitions: rowActions },
      },
    };
    value = ['value'];
  } else if (['appendableList', 'listModal', 'tableModal'].includes(kind)) {
    row = {
      type: 'array',
      lx: kind === 'appendableList' ? {} : { displayType: kind },
      items: { type: 'object', properties: fields },
    };
    value = [{ field: {}, legacy: 'value' }];
  } else {
    const objectOptions = {
      objectModal: { displayType: 'modal' },
    };
    row = {
      type: 'object',
      lx: objectOptions[kind] || {},
      properties: fields,
    };
    value = { field: {}, legacy: 'value' };
  }
  const schema = { type: 'object', properties: { item: row } };
  const slot = { template: '<div><slot /></div>' };
  const list = {
    props: ['modelValue'],
    template:
      '<div><slot v-for="(item, index) in modelValue" name="customItem" :item="item" :index="index" /></div>',
  };
  wrapper = mount(FormBuilderItem, {
    props: {
      id: 'builder',
      name: 'item',
      row,
      schema,
      displaySchema: schema,
      modelValue: { item: value },
      allowContainers: true,
      texts: {},
    },
    global: {
      stubs: {
        DataBlock: slot,
        AppendableList: list,
        AppendableListSimple: list,
        Form: slot,
        Modal: slot,
        ListItem: { template: '<div />' },
        List: { template: '<div />' },
        DataGrid: { template: '<div />' },
        Row: {
          name: 'Row',
          props: ['label', 'actionDefinitions'],
          emits: ['actionClick'],
          template: '<div><slot /></div>',
        },
        Toolbar: { name: 'Toolbar', props: ['actionDefinitions'], template: '<div />' },
      },
    },
  });
  await vi.waitFor(() => {
    expect(wrapper.findAllComponents({ name: 'Row' }).length).toBeGreaterThan(0);
  });
  const rows = wrapper.findAllComponents({ name: 'Row' });
  const actionRow =
    kind === 'simpleList' ? rows[0] : rows.find((item) => item.props('label') === 'Field');
  expect(actionRow.props('actionDefinitions')).toEqual(rowActions);
  if (kind !== 'simpleList') {
    expect(rows.find((item) => item.props('label') === 'Legacy').props('actionDefinitions')).toBe(
      undefined
    );
    await vi.waitFor(() => {
      expect(wrapper.findComponent({ name: 'Toolbar' }).props('actionDefinitions')).toEqual(
        componentActions
      );
    });
  }
  actionRow.vm.$emit('actionClick', 'unused', 'help', 'payload');
  const event = wrapper.emitted('rowActionClick')[0];
  expect(event[0]).toBe('help');
  expect(event[1]).toBe('payload');
  if (kind === 'appendableList' || kind === 'simpleList') expect(event[3]).toBe(0);
});

// LxChat

const chatUsers = [
  { id: 'bob', name: 'Bob the builder', isAi: true },
  { id: 'tod', name: 'Tod Smith', isMe: true },
];

test('LxChat renders messages from modelValue', async () => {
  wrapper = buildWrapper(
    {
      type: 'object',
      properties: {
        chat: { type: 'array', lx: { displayType: 'chat', userDefinitions: chatUsers } },
      },
    },
    {
      chat: [
        { id: 'm1', text: 'First message text', userId: 'bob', createdAt: '2026-10-27T12:00:00' },
        { id: 'm2', text: 'Second message text', userId: 'tod', createdAt: '2026-10-27T12:01:00' },
      ],
    }
  );

  await vi.waitFor(
    () => {
      expect(wrapper.find('.lx-chat-wrapper').exists()).toBe(true);
      expect(wrapper.text()).toContain('First message text');
      expect(wrapper.text()).toContain('Second message text');
    },
    { timeout: 20000 }
  );
});

test('LxChat applies kind and mode and renders message composer', async () => {
  wrapper = buildWrapper(
    {
      type: 'object',
      properties: {
        chat: {
          type: 'array',
          lx: {
            displayType: 'chat',
            kind: 'comments',
            mode: 'compact',
            userDefinitions: chatUsers,
          },
        },
      },
    },
    {
      chat: [{ id: 'm1', text: 'Comment text', userId: 'bob', createdAt: '2026-10-27T12:00:00' }],
    }
  );
  await vi.waitFor(
    () => {
      expect(wrapper.find('.lx-chat-wrapper').exists()).toBe(true);
    },
    { timeout: 20000 }
  );
  const classes = wrapper.find('.lx-chat-wrapper').classes();
  expect(classes).toContain('lx-chat-comments');
  expect(classes).toContain('lx-chat-mode-compact');
  expect(wrapper.find('.lx-chat-composer').exists()).toBe(true);
});

// LxCard

test('LxCard renders with default kind and label slot', async () => {
  wrapper = buildSingle(
    { type: 'boolean', lx: { displayType: 'card', label: 'Front side' } },
    { item: false }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-card-wrapper').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-card-front').text()).toContain('Front side');
  expect(wrapper.find('.lx-card-wrapper').classes()).not.toContain('lx-card-flipped');
});

test('LxCard applies kind, interactive and flipped state', async () => {
  wrapper = buildSingle(
    {
      type: 'boolean',
      lx: { displayType: 'card', kind: 'clickable', interactive: true, labelReverse: 'Back side' },
    },
    { item: true }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-card-wrapper').exists()).toBe(true);
  });
  const classes = wrapper.find('.lx-card-wrapper').classes();
  expect(classes).toContain('lx-card-clickable');
  expect(classes).toContain('lx-card-interactive');
  expect(classes).toContain('lx-card-flipped');
  expect(wrapper.find('.lx-card-back').text()).toContain('Back side');
});

// LxEmptyState

test('LxEmptyState renders label and description from modelValue', async () => {
  wrapper = buildSingle(
    { type: 'object', lx: { displayType: 'emptyState' } },
    { item: { label: 'Nothing here', description: 'Add something first' } }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-empty-state-wrapper').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-empty-state-data .lx-primary').text()).toBe('Nothing here');
  expect(wrapper.find('.lx-empty-state-data .lx-secondary').text()).toBe('Add something first');
});

test('LxEmptyState renders action buttons and announces label', async () => {
  wrapper = buildSingle(
    { type: 'object', lx: { displayType: 'emptyState' } },
    {
      item: {
        label: 'No results',
        actionDefinitions: [{ id: 'create', name: 'Create new', icon: 'add' }],
        announce: true,
      },
    }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-empty-state-buttons').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-empty-state-buttons').text()).toContain('Create new');
  expect(wrapper.find('[role="status"]').text()).toBe('No results');
});

// LxErrorPage

test('LxErrorPage renders description from modelValue', async () => {
  wrapper = buildSingle(
    { type: 'object', lx: { displayType: 'errorPage' } },
    { item: { kind: '404', description: 'Custom error description' } }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-error-landing').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-description').text()).toBe('Custom error description');
});

test('LxErrorPage renders action definitions', async () => {
  wrapper = buildSingle(
    { type: 'object', lx: { displayType: 'errorPage' } },
    {
      item: {
        kind: '500',
        actionDefinitions: [{ id: 'retry', name: 'Retry', kind: 'primary' }],
      },
    }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-error-action-definitions').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-error-action-definitions').text()).toContain('Retry');
});

// LxLoader

test('LxLoader renders indeterminate loader when loading', async () => {
  wrapper = buildSingle(
    { type: 'number', lx: { displayType: 'loader', loading: true } },
    { item: 0 }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-loader-wrapper').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-loader-indeterminate').exists()).toBe(true);
  expect(wrapper.find('.lx-loader-large').exists()).toBe(true);
});

test('LxLoader renders progress kind with model value, size and label', async () => {
  wrapper = buildSingle(
    {
      type: 'number',
      lx: { displayType: 'loader', kind: 'progress', size: 's', label: 'Uploading' },
    },
    { item: 0.5 }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-loader-progress').exists()).toBe(true);
  });
  expect(wrapper.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('0.5');
  expect(wrapper.find('.lx-loader-small').exists()).toBe(true);
  expect(wrapper.find('.lx-loader-wrapper').attributes('aria-label')).toBe('Uploading');
});

// LxToolbar

test('LxToolbar renders with toolbar role and actions', async () => {
  wrapper = buildSingle(
    { type: 'object', lx: { displayType: 'toolbar' } },
    {
      item: {
        actionDefinitions: [
          { id: 'one', name: 'Action one', icon: 'flash', kind: 'primary' },
          { id: 'two', name: 'Action two', icon: 'bug', area: 'right' },
        ],
      },
    }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-component-toolbar').exists()).toBe(true);
  });
  expect(wrapper.find('[role="toolbar"]').exists()).toBe(true);
  expect(wrapper.text()).toContain('Action one');
});

test('LxToolbar applies noBorders, sticky and customClass', async () => {
  wrapper = buildSingle(
    { type: 'object', lx: { displayType: 'toolbar' } },
    { item: { noBorders: true, sticky: true, customClass: 'my-toolbar', actionDefinitions: [] } }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-component-toolbar').exists()).toBe(true);
  });
  const classes = wrapper.find('.lx-component-toolbar').classes();
  expect(classes).toContain('lx-toolbar-no-borders');
  expect(classes).toContain('lx-component-toolbar-sticky');
  expect(classes).toContain('my-toolbar');
});

// Indicators in a plain row

test('indicator primaryText', async () => {
  wrapper = buildSingle(
    { type: 'string', lx: { displayType: 'primaryText' } },
    { item: 'Primary value' }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('p.lx-primary').exists()).toBe(true);
  });
  expect(wrapper.find('p.lx-primary').text()).toBe('Primary value');
});

test('indicator secondaryText', async () => {
  wrapper = buildSingle(
    { type: 'string', lx: { displayType: 'secondaryText' } },
    { item: 'Secondary value' }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('p.lx-secondary').exists()).toBe(true);
  });
  expect(wrapper.find('p.lx-secondary').text()).toBe('Secondary value');
});

test('indicator flag', async () => {
  wrapper = buildSingle(
    { type: 'string', lx: { displayType: 'flag', size: 'l', title: 'Latvia' } },
    { item: 'lv' }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-flag').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-flag').classes()).toContain('lx-flag-l');
  expect(wrapper.find('.lx-flag .lx-flag-image').attributes('aria-label')).toBe('Latvia');
});

test('indicator stateDisplay', async () => {
  wrapper = buildSingle(
    {
      type: 'string',
      lx: {
        displayType: 'stateDisplay',
        dictionary: [
          { value: 'active', displayName: 'Active', displayType: 'green', displayShape: 'circle' },
        ],
      },
    },
    { item: 'active' }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-state').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-state').classes()).toContain('lx-state-green');
  expect(wrapper.find('.lx-state-text').text()).toBe('Active');
});

test('indicator personDisplay', async () => {
  wrapper = buildSingle(
    { type: 'object', lx: { displayType: 'personDisplay' } },
    { item: { name: 'John Smith', description: 'Developer' } }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-person-display-wrapper').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-person-display-name').text()).toBe('John Smith');
});

test('indicator icon', async () => {
  wrapper = buildSingle(
    { type: 'string', lx: { displayType: 'icon', iconSet: 'cds', desc: 'Flash icon description' } },
    { item: 'flash' }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('svg[data-component="lx-icon"]').exists()).toBe(true);
  });
  expect(wrapper.find('svg[data-component="lx-icon"] desc').text()).toBe('Flash icon description');
});

test('indicator badge', async () => {
  wrapper = buildSingle(
    { type: 'string', lx: { displayType: 'badge', tooltip: 'Unread count' } },
    { item: '5' }
  );
  await vi.waitFor(() => {
    expect(wrapper.find('.lx-badge').exists()).toBe(true);
  });
  expect(wrapper.find('.lx-badge-text').text()).toBe('5');
  expect(wrapper.find('.lx-badge-type-number').exists()).toBe(true);
  expect(wrapper.find('.lx-badge').attributes('aria-label')).toBe('Unread count');
});

test.each([
  ['single', { type: 'string' }, { id: 'two', name: 'Two' }, 'two'],
  ['multiple', { type: 'array' }, [{ id: 'one' }, 'two'], ['one', 'two']],
  ['idAttribute', { type: 'string', idAttribute: 'code' }, { code: 'B', name: 'Bee' }, 'B'],
])(
  'autoComplete keeps ids in the model (%s)',
  async (_, { type, idAttribute }, picked, expected) => {
    wrapper = buildSingle(
      {
        type,
        lx: {
          displayType: 'autoComplete',
          idAttribute,
          items: [
            { id: 'one', code: 'A', name: 'One' },
            { id: 'two', code: 'B', name: 'Two' },
          ],
        },
      },
      { item: null },
      autoCompleteStubs
    );
    await vi.waitFor(
      () => expect(wrapper.find('[data-component="lx-auto-complete"]').exists()).toBe(true),
      { timeout: 20000 }
    );
    wrapper.findComponent(autoCompleteStub).vm.$emit('update:modelValue', picked);
    expect(wrapper.findComponent(FormBuilderItem).props('modelValue').item).toEqual(expected);
  }
);

test('autoComplete filters locally until a search listener is enabled', async () => {
  const lx = reactive({
    displayType: 'autoComplete',
    items: [
      { id: 'alpha', name: 'Alpha' },
      { id: 'beta', name: 'Beta' },
    ],
    queryDebounce: 0,
    onSearch: null,
  });
  wrapper = buildSingle(
    { type: 'string', lx },
    { item: null },
    {
      Popper: {
        props: ['show'],
        template: '<div><slot /><slot v-if="show" name="content" /></div>',
      },
    }
  );
  await vi.waitFor(
    () => expect(wrapper.find('[data-component="lx-auto-complete"] input').exists()).toBe(true),
    { timeout: 20000 }
  );
  const input = wrapper.find('[data-component="lx-auto-complete"] input');
  await input.trigger('click');
  await input.setValue('Alpha');
  await vi.waitFor(() => {
    const options = wrapper.findAll('[role="option"]').map((option) => option.text());
    expect(options).toEqual(['Alpha']);
  });
  const builderItem = wrapper.findComponent(FormBuilderItem);
  expect(builderItem.emitted('emit')?.some(([event]) => event === 'search')).toBeFalsy();

  lx.onSearch = vi.fn();
  await input.setValue('Beta');
  await vi.waitFor(() => {
    const options = wrapper.findAll('[role="option"]').map((option) => option.text());
    expect(options).toEqual(['Alpha', 'Beta']);
    expect(builderItem.emitted('emit')).toContainEqual(['search', 'item', 'Beta', undefined]);
  });
});
