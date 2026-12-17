/* eslint-disable no-restricted-imports */
import { placeholderOnlyInSection } from '../helpers/viewBuilder';

const people = [
  { id: 'one', name: 'One' },
  { id: 'two', name: 'Two' },
  { id: 'three', name: 'Three' },
];

const pickerRoot = '[data-component="lx-date-time-picker"]';
const wrapperOf = (kind) => `${pickerRoot} .lx-date-time-picker-wrapper.${kind}`;

// all string formats that selectRowComponent maps to dateTimePicker (isDate) and the wrapper class of each kind
const dateFormats = [
  { format: 'date', kind: 'lx-date', value: '2025-03-15' },
  { format: 'time', kind: 'lx-time', value: '12:30' },
  { format: 'time-full', kind: 'lx-time', value: '12:30:45' },
  { format: 'date-time', kind: 'lx-date-time', value: '2025-03-15T12:30' },
  { format: 'date-time-full', kind: 'lx-date-time-full', value: '2025-03-15T12:30:45' },
  { format: 'year', kind: 'lx-date' },
  { format: 'month', kind: 'lx-date' },
  { format: 'month-year', kind: 'lx-date-time' },
  { format: 'quarters', kind: 'lx-date' },
  { format: 'birth-date', kind: 'lx-date' },
];

const dateEntries = dateFormats.map(({ format, kind, value }) => ({
  key: `pickers: dateTimePicker ${format}`,
  leaf: { type: 'string', format },
  value,
  selector: wrapperOf(kind),
}));

export default [
  //  dateTimePicker
  ...dateEntries,
  {
    key: 'pickers: dateTimePicker day-month',
    leaf: { type: 'string', format: 'day-month' },
    // day-month is a composite of two dropdown value pickers, not a masked input
    selector: `${pickerRoot} .lx-day-month-picker`,
  },
  {
    key: 'pickers: dateTimePicker date readOnly',
    leaf: { type: 'string', format: 'date', readOnly: true },
    value: '2025-03-15',
    selector: `${pickerRoot} time.date-time-readonly`,
  },
  {
    key: 'pickers: dateTimePicker date-time readOnly',
    leaf: { type: 'string', format: 'date-time', readOnly: true },
    value: '2025-03-15T12:30',
    selector: `${pickerRoot} time.date-time-readonly`,
  },
  {
    key: 'pickers: dateTimePicker date readOnly by builder prop',
    leaf: { type: 'string', format: 'date' },
    value: '2025-03-15',
    props: { readOnly: true },
    selector: `${pickerRoot} time.date-time-readonly`,
  },
  {
    key: 'pickers: dateTimePicker date with title',
    leaf: { type: 'string', format: 'date', title: 'Birthday' },
    value: '2025-03-15',
    selector: wrapperOf('lx-date'),
  },
  {
    key: 'pickers: dateTimePicker date with enum',
    // isDate wins over enum: still a date picker, not a value picker
    leaf: { type: 'string', format: 'date', enum: ['2025-03-15', '2025-03-16'] },
    value: '2025-03-15',
    selector: wrapperOf('lx-date'),
  },

  // dateTimeRange
  {
    key: 'pickers: dateTimeRange with value',
    leaf: { type: 'object', format: 'date', lx: { displayType: 'dateTimeRange' } },
    value: { startDate: '2025-01-01', endDate: '2025-01-31' },
    selector: '[data-component="lx-date-time-range-picker"]',
  },
  {
    key: 'pickers: dateTimeRange without value',
    // renders only if model[name] is truthy; ViewBuilder creates {} for it
    leaf: { type: 'object', format: 'date', lx: { displayType: 'dateTimeRange' } },
    selector: '[data-component="lx-date-time-range-picker"]',
  },

  // valuePicker
  {
    key: 'pickers: valuePicker string enum',
    leaf: { type: 'string', enum: ['one', 'two', 'three'] },
    value: 'two',
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker string lx.items default',
    leaf: { type: 'string', lx: { variant: 'default', items: people } },
    value: 'two',
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker string lx.items dropdown',
    leaf: { type: 'string', lx: { variant: 'dropdown', items: people } },
    value: 'two',
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker string lx.items tiles',
    leaf: { type: 'string', lx: { variant: 'tiles', items: people } },
    value: 'two',
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker string lx.items tags',
    leaf: { type: 'string', lx: { variant: 'tags', items: people } },
    value: 'two',
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker string enum readOnly',
    leaf: { type: 'string', enum: ['one', 'two', 'three'], readOnly: true },
    value: 'two',
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker array enum',
    leaf: { type: 'array', enum: ['one', 'two', 'three'] },
    value: ['two'],
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker array lx.items',
    leaf: { type: 'array', lx: { items: people } },
    value: ['two'],
    selector: '[data-component="lx-value-picker"]',
  },
  {
    key: 'pickers: valuePicker array lx.items tags',
    leaf: { type: 'array', lx: { variant: 'tags', items: people } },
    value: ['two'],
    selector: '[data-component="lx-value-picker"]',
  },

  //  not a value picker (pins the select rules)
  {
    key: 'pickers: lx.variant without items is a placeholder',
    leaf: { type: 'string', lx: { variant: 'dropdown' } },
    value: 'two',
    selector: '.lx-placeholder',
    exceptions: placeholderOnlyInSection,
  },
  {
    key: 'pickers: number enum is a placeholder',
    leaf: { type: 'number', enum: [1, 2, 3] },
    value: 2,
    selector: '.lx-placeholder',
    exceptions: placeholderOnlyInSection,
  },

  //  contentSwitcher
  {
    key: 'pickers: contentSwitcher',
    leaf: { type: 'string', lx: { displayType: 'contentSwitcher', items: people } },
    value: 'two',
    selector: '[data-component="lx-content-switcher"]',
  },
  {
    key: 'pickers: contentSwitcher items',
    leaf: { type: 'string', lx: { displayType: 'contentSwitcher', items: people } },
    value: 'two',
    selector: '[data-component="lx-content-switcher"] .lx-content-switcher-item',
    count: 3,
  },

  //  visualPicker
  {
    key: 'pickers: visualPicker europe',
    leaf: { type: 'string', lx: { displayType: 'visualPicker', kind: 'europe' } },
    value: 'LV',
    // lx-ui has no data-component for it
    selector: '.lx-visual-picker-wrapper',
  },

  //  dropDownMenu
  {
    key: 'pickers: dropDownMenu',
    leaf: {
      type: 'object',
      lx: {
        displayType: 'dropDownMenu',
        label: 'Menu',
        items: [{ label: 'Edit' }, { label: 'Delete' }],
      },
    },
    // DropDownMenu is stubbed for every mount (see mountView), the test checks that the builder selects it
    selector: 'drop-down-menu-stub',
  },

  //  autoComplete
  {
    key: 'pickers: autoComplete',
    leaf: { type: 'string', lx: { displayType: 'autoComplete', items: people } },
    selector: '[data-component="lx-auto-complete"]',
  },
  {
    key: 'pickers: autoComplete readOnly',
    leaf: { type: 'string', readOnly: true, lx: { displayType: 'autoComplete', items: people } },
    value: 'two',
    selector: '[data-component="lx-auto-complete"]',
  },
];
