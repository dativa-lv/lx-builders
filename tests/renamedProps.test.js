/* eslint-disable no-restricted-imports */
import { afterEach, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import LxFormBuilder from '@/components/FormBuilder.vue';
import { mountView, stack, until } from './helpers/viewBuilder';

let wrapper;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

const groups = [{ id: 'main', name: 'Main' }];

test.each([
  [
    'DropDownMenu',
    { type: 'string', lx: { displayType: 'dropDownMenu', actionGroupDefinitions: groups } },
    'Menu',
    'actionGroupDefinitions',
    groups,
  ],
  [
    'DropDownMenu',
    { type: 'object', lx: { displayType: 'dropDownMenu' } },
    { label: 'Menu', actionGroupDefinitions: groups },
    'actionGroupDefinitions',
    groups,
  ],
  ['FileViewer', { type: 'string', lx: { displayType: 'fileViewer', zoom: 2 } }, '', 'zoom', 2],
  ['Map', { type: 'object', lx: { displayType: 'map' } }, { hasSearch: true }, 'hasSearch', true],
])('%s gets %o', async (component, field, value, prop, expected) => {
  const stub = { name: 'FieldUnderTest', props: [prop], template: '<div />' };
  wrapper = mount(LxFormBuilder, {
    props: { schema: { type: 'object', properties: { field } }, modelValue: { field: value } },
    global: { stubs: { [component]: stub, RouterLink: true } },
  });

  await vi.waitFor(
    () => expect(wrapper.findComponent({ name: 'FieldUnderTest' }).exists()).toBe(true),
    { timeout: 20000 }
  );
  expect(wrapper.findComponent({ name: 'FieldUnderTest' }).props(prop)).toEqual(expected);
});

test('the same stack in preHeader and postHeader gets different ids', async () => {
  const header = { properties: { info: stack({ name: { type: 'string' } }) } };
  mountView(
    {
      type: 'object',
      properties: {
        form: {
          type: 'object',
          title: 'Form',
          lx: { displayType: 'form', preHeader: header, postHeader: header },
          properties: {},
        },
      },
    },
    { props: { id: 'view' } }
  );

  await until(() => {
    expect(document.querySelectorAll('[id="view-form-pre-header-info"]')).toHaveLength(1);
    expect(document.querySelectorAll('[id="view-form-post-header-info"]')).toHaveLength(1);
  });
});
