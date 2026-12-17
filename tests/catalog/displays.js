/* eslint-disable no-restricted-imports */
import { placeholderOnlyInSection } from '../helpers/viewBuilder';

const steps = [
  { id: 'one', name: 'One' },
  { id: 'two', name: 'Two' },
];

const person = { type: 'object', properties: { name: { type: 'string' } } };

export default [
  //  indicators (FormBuilderListItem)
  {
    key: 'displays: primaryText',
    leaf: { type: 'string', lx: { displayType: 'primaryText' } },
    value: 'Hello',
    selector: 'p.lx-primary',
  },
  {
    key: 'displays: secondaryText',
    leaf: { type: 'string', lx: { displayType: 'secondaryText' } },
    value: 'Hello',
    selector: 'p.lx-secondary',
  },
  {
    key: 'displays: text',
    leaf: { type: 'string', lx: { displayType: 'text' } },
    value: 'Hello',
    selector: 'p.lx-data',
  },
  {
    key: 'displays: flag string',
    leaf: { type: 'string', lx: { displayType: 'flag' } },
    value: 'lv',
    selector: '[data-component="lx-flag"]',
  },
  {
    key: 'displays: flag object',
    leaf: { type: 'object', lx: { displayType: 'flag' } },
    value: { value: 'lv', size: 'small' },
    selector: '[data-component="lx-flag"]',
  },
  {
    key: 'displays: stateDisplay',
    leaf: {
      type: 'string',
      lx: { displayType: 'stateDisplay', dictionary: [{ value: 'ok', displayName: 'OK' }] },
    },
    value: 'ok',
    selector: '[data-component="lx-state-display"]',
  },
  {
    key: 'displays: personDisplay string',
    leaf: { type: 'string', lx: { displayType: 'personDisplay' } },
    value: 'Jane Doe',
    selector: '[data-component="lx-person-display"]',
  },
  {
    key: 'displays: personDisplay object',
    leaf: { type: 'object', lx: { displayType: 'personDisplay' } },
    value: { value: { firstName: 'Jane', lastName: 'Doe' } },
    selector: '[data-component="lx-person-display"]',
  },
  {
    key: 'displays: icon',
    leaf: { type: 'string', lx: { displayType: 'icon' } },
    value: 'add',
    selector: '[data-component="lx-icon"]',
  },
  {
    key: 'displays: badge',
    leaf: { type: 'string', lx: { displayType: 'badge' } },
    value: '3',
    selector: '[data-component="lx-badge"]',
  },

  //  other displays
  {
    key: 'displays: button string',
    leaf: { type: 'string', lx: { displayType: 'button' } },
    value: 'Save',
    selector: '[data-component="lx-button"]',
  },
  {
    key: 'displays: button object',
    leaf: { type: 'object', lx: { displayType: 'button' } },
    value: { label: 'Save', icon: 'save' },
    selector: '[data-component="lx-button"]',
  },
  {
    key: 'displays: illustration',
    leaf: { type: 'string', lx: { displayType: 'illustration' } },
    value: 'info',
    // lx-ui illustration has no class or data-component, its svg transition is stubbed in tests
    selector: 'transition-stub[name="illustration-default"]',
  },
  {
    key: 'displays: link',
    leaf: { type: 'string', lx: { displayType: 'link', href: 'https://example.com' } },
    value: 'Example link',
    selector: '.lx-link-wrapper a.lx-link[href="https://example.com"]',
  },
  {
    key: 'displays: qr',
    leaf: { type: 'string', lx: { displayType: 'qr' } },
    value: 'hello',
    selector: '.lx-qr-wrapper svg',
  },
  {
    key: 'displays: richTextDisplay',
    leaf: { type: 'string', lx: { displayType: 'richTextDisplay' } },
    value: '<p>Hello</p>',
    selector: 'article.lx-rich-text-wrapper',
  },
  {
    key: 'displays: steps',
    leaf: { type: 'string', lx: { displayType: 'steps', items: steps } },
    value: 'one',
    selector: '[data-component="lx-steps"]',
  },
  {
    key: 'displays: logoDisplay',
    leaf: { type: 'string', lx: { displayType: 'logoDisplay' } },
    value: 'LX',
    // lx-ui logo display has no class or data-component of its own
    selector: 'picture',
  },
  {
    key: 'displays: infoBox',
    leaf: { type: 'object', lx: { displayType: 'infoBox' } },
    value: { label: 'Info', description: 'Something' },
    selector: '[data-component="lx-info-box"]',
  },
  {
    key: 'displays: card',
    leaf: { type: 'boolean', lx: { displayType: 'card', label: 'Card' } },
    value: false,
    selector: '[data-component="lx-card"]',
  },
  {
    key: 'displays: emptyState',
    leaf: { type: 'object', lx: { displayType: 'emptyState' } },
    value: { label: 'Nothing here' },
    selector: '[data-component="lx-empty-state"]',
  },
  {
    key: 'displays: errorPage',
    leaf: { type: 'object', lx: { displayType: 'errorPage' } },
    value: { kind: '404' },
    selector: 'article.lx-error-landing',
  },
  {
    key: 'displays: loader',
    leaf: { type: 'string', lx: { displayType: 'loader', loading: true } },
    selector: '[data-component="lx-loader"]',
  },
  {
    key: 'displays: toolbar',
    leaf: {
      type: 'object',
      lx: { displayType: 'toolbar', actionDefinitions: [{ id: 'add', icon: 'add', name: 'Add' }] },
    },
    value: {},
    selector: '[data-component="lx-toolbar"]',
  },

  //  object / array blocks
  {
    key: 'displays: dataBlock',
    leaf: { type: 'object', title: 'Person', properties: { name: { type: 'string' } } },
    value: { name: 'Jane' },
    selector: '[data-component="lx-data-block"]',
  },
  {
    key: 'displays: modal object without value is a button',
    leaf: {
      type: 'object',
      lx: { displayType: 'modal' },
      properties: { name: { type: 'string' } },
    },
    selector: '[data-component="lx-button"]',
  },
  {
    key: 'displays: modal object with value is a list',
    leaf: {
      type: 'object',
      lx: { displayType: 'modal' },
      properties: { name: { type: 'string' } },
    },
    value: { name: 'Jane' },
    selector: '.lx-list-item-wrapper',
  },
  {
    key: 'displays: appendableList',
    leaf: { type: 'array', items: person },
    value: [{ name: 'Jane' }],
    selector: '[data-component="lx-appendable-list"]',
  },
  {
    key: 'displays: smallAppendableList',
    leaf: { type: 'array', items: { type: 'string' } },
    value: ['one'],
    selector: '.lx-appendable-list-simple',
  },
  {
    key: 'displays: lx.wrapper placeholder',
    leaf: { type: 'string', lx: { wrapper: 'placeholder' } },
    value: 'Hello',
    selector: '.lx-placeholder',
    exceptions: placeholderOnlyInSection,
  },
];
