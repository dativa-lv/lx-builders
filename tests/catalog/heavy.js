const chatUsers = [
  { id: 'bob', name: 'Bob the builder', isAi: true },
  { id: 'tod', name: 'Tod Smith', isMe: true },
];

const chatMessages = [
  { id: 'm1', text: 'First message text', userId: 'bob', createdAt: '2026-10-27T12:00:00' },
  { id: 'm2', text: 'Second message text', userId: 'tod', createdAt: '2026-10-27T12:01:00' },
];

const rows = [
  { id: 1, name: 'Alpha', city: 'Riga' },
  { id: 2, name: 'Beta', city: 'Tallinn' },
];

const rowProperties = {
  id: { type: 'integer', title: 'Id' },
  name: { type: 'string', title: 'Name' },
  city: { type: 'string', title: 'City' },
};

// lx-ui exports async wrappers, stubs match the inner component name (Map, QrScanner).
// happy-dom has no real layout / canvas: leaflet throws "Map container not found" and the qr scanner throws on a
// null 2d context, so these components are stubbed; the test still checks that the builder selects and places them
const stubbed = (name) => ({ stubs: ['RouterLink', 'teleport', name] });

const visualizerItems = [
  { id: 'a', name: 'Alpha', value: 10 },
  { id: 'b', name: 'Beta', value: 20 },
];

export default [
  // chat
  {
    key: 'heavy: chat',
    leaf: { type: 'array', lx: { displayType: 'chat', userDefinitions: chatUsers } },
    value: chatMessages,
    selector: '.lx-chat-wrapper',
  },
  {
    key: 'heavy: chat without value',
    leaf: { type: 'array', lx: { displayType: 'chat', userDefinitions: chatUsers } },
    selector: '.lx-chat-wrapper',
  },
  {
    key: 'heavy: chat comments compact',
    leaf: {
      type: 'array',
      items: { type: 'object' },
      lx: { displayType: 'chat', kind: 'comments', mode: 'compact', userDefinitions: chatUsers },
    },
    value: chatMessages,
    selector: '.lx-chat-wrapper.lx-chat-comments.lx-chat-mode-compact',
  },

  // map
  {
    key: 'heavy: map',
    leaf: { type: 'object', lx: { displayType: 'map' } },
    value: {},
    global: stubbed('Map'),
    selector: 'map-stub',
  },

  // camera
  {
    key: 'heavy: camera',
    leaf: { type: 'string', lx: { displayType: 'camera' } },
    selector: '.lx-camera-wrapper',
  },

  // qrScanner
  {
    key: 'heavy: qrScanner',
    leaf: { type: 'object', lx: { displayType: 'qrScanner' } },
    global: stubbed('QrScanner'),
    selector: 'qr-scanner-stub',
  },
  {
    key: 'heavy: qrScanner with value options',
    leaf: { type: 'object', lx: { displayType: 'qrScanner' } },
    value: { hasFileUploader: true },
    global: stubbed('QrScanner'),
    selector: 'qr-scanner-stub',
  },

  // drawPad
  {
    key: 'heavy: drawPad',
    leaf: { type: 'string', lx: { displayType: 'drawPad' } },
    selector: '.lx-drawpad-wrapper',
  },

  // fileViewer
  {
    key: 'heavy: fileViewer',
    leaf: { type: 'string', lx: { displayType: 'fileViewer' } },
    selector: '.lx-file-viewer',
  },

  // dataVisualizer
  {
    key: 'heavy: dataVisualizer array',
    leaf: {
      type: 'array',
      lx: { displayType: 'dataVisualizer', kind: 'bars-horizontal', valueAttribute: 'value' },
    },
    value: visualizerItems,
    selector: '.lx-data-visualizer',
  },
  {
    key: 'heavy: dataVisualizer array lx.items',
    leaf: {
      type: 'array',
      lx: {
        displayType: 'dataVisualizer',
        kind: 'bars-horizontal',
        valueAttribute: 'value',
        items: visualizerItems,
      },
    },
    selector: '.lx-data-visualizer',
  },
  {
    key: 'heavy: dataVisualizer object',
    leaf: { type: 'object', lx: { displayType: 'dataVisualizer' } },
    value: { kind: 'bars-horizontal', valueAttribute: 'value', items: visualizerItems },
    selector: '.lx-data-visualizer',
  },

  // fileUploader
  {
    key: 'heavy: fileUploader',
    leaf: { type: 'array', lx: { displayType: 'file' } },
    selector: '.lx-file-upload-wrapper',
  },
  {
    key: 'heavy: fileUploader with value',
    leaf: { type: 'array', lx: { displayType: 'file' } },
    value: [],
    selector: '.lx-file-upload-wrapper',
  },

  // arrayList / arrayTable
  {
    key: 'heavy: arrayList',
    leaf: {
      type: 'array',
      items: { type: 'object', properties: rowProperties },
      lx: { displayType: 'list', idAttribute: 'id', nameAttribute: 'name' },
    },
    value: rows,
    selector: '.lx-list-wrapper',
  },
  {
    key: 'heavy: arrayTable',
    leaf: {
      type: 'array',
      items: { type: 'object', properties: rowProperties },
      lx: { displayType: 'table', idAttribute: 'id' },
    },
    value: rows,
    selector: '.lx-data-grid-wrapper',
  },
];
