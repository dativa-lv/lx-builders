const textInput = '[data-component="lx-text-input"]';
const textArea = '[data-component="lx-text-area"]';
const toggle = '[data-component="lx-toggle"]';
const checkbox = '[data-component="lx-checkbox"]';
const numberInput = '[data-component="lx-number-input"]';
const durationInput = '[data-component="lx-duration-input"]';
const markdown = '[data-component="lx-markdown-text-area"]';
// lx-ui rating has no data-component, only classes
const rating = '.lx-ratings-wrapper';

// simulates typing into the native control inside the component root
const typeInto =
  (selector, text) =>
  async ({ wrapper }) => {
    await wrapper.find(selector).setValue(text);
  };

export default [
  //  text input (string, textInputDefault)
  {
    key: 'inputs: textInput string without value',
    leaf: { type: 'string' },
    selector: textInput,
  },
  {
    key: 'inputs: textInput string with value',
    leaf: { type: 'string' },
    value: 'abc',
    selector: textInput,
  },
  {
    key: 'inputs: textInput string typing replaces the value',
    leaf: { type: 'string' },
    value: 'abc',
    selector: textInput,
    edit: typeInto(`${textInput} input`, 'xyz'),
    expected: 'xyz',
  },
  {
    key: 'inputs: textInput string typing into empty model',
    leaf: { type: 'string' },
    selector: textInput,
    edit: typeInto(`${textInput} input`, 'xyz'),
    expected: 'xyz',
  },
  {
    key: 'inputs: textInput string maxLength',
    leaf: { type: 'string', maxLength: 10 },
    value: 'abc',
    selector: textInput,
  },
  {
    key: 'inputs: textInput string with title and description',
    leaf: { type: 'string', title: 'Name', description: 'Full name' },
    value: 'abc',
    selector: textInput,
  },
  {
    key: 'inputs: textInput string with examples placeholder',
    leaf: { type: 'string', examples: ['John'] },
    selector: textInput,
  },
  {
    key: 'inputs: textInput string with lx placeholder, tooltip and helper text',
    leaf: {
      type: 'string',
      lx: { placeholder: 'Type here', tooltip: 'Tip', helperText: 'Helper' },
    },
    selector: textInput,
  },
  {
    key: 'inputs: textInput string uppercase',
    leaf: { type: 'string', lx: { uppercase: true } },
    value: 'abc',
    selector: textInput,
  },
  {
    key: 'inputs: textInput string disabled',
    leaf: { type: 'string', lx: { disabled: true } },
    value: 'abc',
    selector: textInput,
  },
  {
    key: 'inputs: textInput string readOnly in schema',
    leaf: { type: 'string', readOnly: true },
    value: 'abc',
    selector: textInput,
  },
  {
    key: 'inputs: textInput string readOnly by builder prop',
    leaf: { type: 'string' },
    value: 'abc',
    props: { readOnly: true },
    selector: textInput,
  },
  {
    // non date formats do not change the component, only isDate() formats do
    key: 'inputs: textInput string format email',
    leaf: { type: 'string', format: 'email' },
    value: 'a@b.lv',
    selector: textInput,
  },
  {
    key: 'inputs: textInput string format uri',
    leaf: { type: 'string', format: 'uri' },
    selector: textInput,
  },
  {
    key: 'inputs: textInput string format uuid',
    leaf: { type: 'string', format: 'uuid' },
    selector: textInput,
  },
  {
    // displayType that does not support the type is ignored (numberInput is integer only)
    key: 'inputs: textInput string with unsupported displayType numberInput',
    leaf: { type: 'string', lx: { displayType: 'numberInput' } },
    value: 'abc',
    selector: textInput,
  },
  {
    // displayType checkbox is boolean only
    key: 'inputs: textInput string with unsupported displayType checkbox',
    leaf: { type: 'string', lx: { displayType: 'checkbox' } },
    selector: textInput,
  },

  //  text input (number, decimal mask)
  {
    key: 'inputs: textInput number without value',
    leaf: { type: 'number' },
    selector: textInput,
  },
  {
    key: 'inputs: textInput number with value',
    leaf: { type: 'number' },
    value: 1.5,
    selector: textInput,
  },
  {
    // no edit: the decimal mask (IMask directive) emits a string unless lx.convertToString is false,
    // and typing through the directive in happy-dom is not verified
    key: 'inputs: textInput number convertToString false',
    leaf: { type: 'number', lx: { convertToString: false } },
    value: 1.5,
    selector: textInput,
  },
  {
    key: 'inputs: textInput number with scale and signed',
    leaf: { type: 'number', lx: { scale: 2, signed: true } },
    value: -1.5,
    selector: textInput,
  },
  {
    // numberInput rule is integer only, so number falls through to the text input
    key: 'inputs: textInput number with unsupported displayType numberInput',
    leaf: { type: 'number', lx: { displayType: 'numberInput' } },
    value: 2,
    selector: textInput,
  },

  //  text input (integer, textInputInteger)
  {
    key: 'inputs: textInput integer without value',
    leaf: { type: 'integer' },
    selector: textInput,
  },
  {
    // no edit: the integer mask emits a string unless lx.convertToString is false (not verified in happy-dom)
    key: 'inputs: textInput integer with value',
    leaf: { type: 'integer' },
    value: 5,
    selector: textInput,
  },
  {
    key: 'inputs: textInput integer convertToString false',
    leaf: { type: 'integer', lx: { convertToString: false } },
    value: 5,
    selector: textInput,
  },
  {
    // integer is checked before enum in selectRowComponent, so enum does not give a picker
    key: 'inputs: textInput integer with enum',
    leaf: { type: 'integer', enum: [1, 2, 3] },
    value: 2,
    selector: textInput,
  },
  {
    key: 'inputs: textInput integer with unsupported displayType checkbox',
    leaf: { type: 'integer', lx: { displayType: 'checkbox' } },
    value: 5,
    selector: textInput,
  },
  {
    key: 'inputs: textInput integer readOnly',
    leaf: { type: 'integer', readOnly: true },
    value: 5,
    selector: textInput,
  },

  //  text area
  {
    key: 'inputs: textArea without value',
    leaf: { type: 'string', lx: { kind: 'multiline' } },
    selector: textArea,
  },
  {
    key: 'inputs: textArea with value',
    leaf: { type: 'string', lx: { kind: 'multiline' } },
    value: 'line 1\nline 2',
    selector: textArea,
  },
  {
    key: 'inputs: textArea typing replaces the value',
    leaf: { type: 'string', lx: { kind: 'multiline' } },
    value: 'abc',
    selector: textArea,
    edit: typeInto(`${textArea} textarea`, 'xyz'),
    expected: 'xyz',
  },
  {
    key: 'inputs: textArea typing into empty model',
    leaf: { type: 'string', lx: { kind: 'multiline' } },
    selector: textArea,
    edit: typeInto(`${textArea} textarea`, 'xyz'),
    expected: 'xyz',
  },
  {
    key: 'inputs: textArea maxLength, rows, dynamicHeight',
    leaf: {
      type: 'string',
      maxLength: 100,
      lx: { kind: 'multiline', rows: 5, dynamicHeight: true },
    },
    value: 'abc',
    selector: textArea,
  },
  {
    key: 'inputs: textArea with title and examples',
    leaf: {
      type: 'string',
      title: 'Comment',
      examples: ['Say something'],
      lx: { kind: 'multiline' },
    },
    selector: textArea,
  },
  {
    key: 'inputs: textArea readOnly in schema',
    leaf: { type: 'string', readOnly: true, lx: { kind: 'multiline' } },
    value: 'abc',
    selector: textArea,
  },
  {
    key: 'inputs: textArea readOnly by builder prop',
    leaf: { type: 'string', lx: { kind: 'multiline' } },
    value: 'abc',
    props: { readOnly: true },
    selector: textArea,
  },
  {
    key: 'inputs: textArea disabled',
    leaf: { type: 'string', lx: { kind: 'multiline', disabled: true } },
    value: 'abc',
    selector: textArea,
  },
  {
    // multiline wins over enum / variant / date format (second rule in stringSelect)
    key: 'inputs: textArea multiline wins over enum',
    leaf: { type: 'string', enum: ['a', 'b'], lx: { kind: 'multiline' } },
    value: 'a',
    selector: textArea,
  },
  {
    key: 'inputs: textArea multiline wins over date format',
    leaf: { type: 'string', format: 'date', lx: { kind: 'multiline' } },
    selector: textArea,
  },

  //  toggle (boolean default)
  // no edit for toggle / checkbox: the DOM of the inner control in lx-ui is not verified, so a click cannot be
  // simulated reliably yet (add edit + expected once the run shows the markup)
  {
    key: 'inputs: toggle without value',
    leaf: { type: 'boolean' },
    selector: toggle,
  },
  {
    key: 'inputs: toggle false',
    leaf: { type: 'boolean' },
    value: false,
    selector: toggle,
  },
  {
    key: 'inputs: toggle true',
    leaf: { type: 'boolean' },
    value: true,
    selector: toggle,
  },
  {
    key: 'inputs: toggle null is indeterminate',
    leaf: { type: 'boolean' },
    value: null,
    selector: toggle,
  },
  {
    key: 'inputs: toggle with labelOn, labelOff and title',
    leaf: { type: 'boolean', title: 'Active', lx: { labelOn: 'On', labelOff: 'Off' } },
    value: true,
    selector: toggle,
  },
  {
    key: 'inputs: toggle readOnly in schema',
    leaf: { type: 'boolean', readOnly: true },
    value: true,
    selector: toggle,
  },
  {
    key: 'inputs: toggle readOnly by builder prop',
    leaf: { type: 'boolean' },
    value: false,
    props: { readOnly: true },
    selector: toggle,
  },
  {
    key: 'inputs: toggle disabled',
    leaf: { type: 'boolean', lx: { disabled: true } },
    value: true,
    selector: toggle,
  },
  {
    // rating is integer / number only, so boolean keeps the toggle
    key: 'inputs: toggle boolean with unsupported displayType rating',
    leaf: { type: 'boolean', lx: { displayType: 'rating' } },
    value: true,
    selector: toggle,
  },

  //  checkbox (boolean + displayType checkbox)
  {
    key: 'inputs: checkbox without value',
    leaf: { type: 'boolean', lx: { displayType: 'checkbox', label: 'Check me' } },
    selector: checkbox,
  },
  {
    key: 'inputs: checkbox false',
    leaf: { type: 'boolean', lx: { displayType: 'checkbox', label: 'Check me' } },
    value: false,
    selector: checkbox,
  },
  {
    key: 'inputs: checkbox true',
    leaf: { type: 'boolean', lx: { displayType: 'checkbox', label: 'Check me' } },
    value: true,
    selector: checkbox,
  },
  {
    key: 'inputs: checkbox disabled',
    leaf: { type: 'boolean', lx: { displayType: 'checkbox', label: 'Check me', disabled: true } },
    value: true,
    selector: checkbox,
  },

  //  number input (integer + displayType numberInput)
  // no edit: stepper buttons / typing DOM of lx-number-input is not verified
  {
    key: 'inputs: numberInput without value',
    leaf: { type: 'integer', lx: { displayType: 'numberInput' } },
    selector: numberInput,
  },
  {
    key: 'inputs: numberInput with value',
    leaf: { type: 'integer', lx: { displayType: 'numberInput' } },
    value: 5,
    selector: numberInput,
  },
  {
    key: 'inputs: numberInput with min, max and step',
    leaf: { type: 'integer', lx: { displayType: 'numberInput', min: 0, max: 10, step: 2 } },
    value: 4,
    selector: numberInput,
  },
  {
    key: 'inputs: numberInput without text input',
    leaf: { type: 'integer', lx: { displayType: 'numberInput', hasInput: false } },
    value: 5,
    selector: numberInput,
  },
  {
    key: 'inputs: numberInput readOnly',
    leaf: { type: 'integer', readOnly: true, lx: { displayType: 'numberInput' } },
    value: 5,
    selector: numberInput,
  },
  {
    key: 'inputs: numberInput disabled',
    leaf: { type: 'integer', lx: { displayType: 'numberInput', disabled: true } },
    value: 5,
    selector: numberInput,
  },

  //  duration input (integer + displayType durationInput)
  // no edit: DOM of lx-duration-input is not verified
  {
    key: 'inputs: durationInput without value',
    leaf: { type: 'integer', lx: { displayType: 'durationInput' } },
    selector: durationInput,
  },
  {
    key: 'inputs: durationInput with value',
    leaf: { type: 'integer', lx: { displayType: 'durationInput' } },
    value: 3600,
    selector: durationInput,
  },
  {
    key: 'inputs: durationInput readOnly',
    leaf: { type: 'integer', readOnly: true, lx: { displayType: 'durationInput' } },
    value: 3600,
    selector: durationInput,
  },
  {
    key: 'inputs: durationInput disabled',
    leaf: { type: 'integer', lx: { displayType: 'durationInput', disabled: true } },
    value: 3600,
    selector: durationInput,
  },

  //  markdown text area (string + displayType markdown)
  // no edit: contenteditable editor, typing cannot be simulated with setValue
  {
    key: 'inputs: markdownTextArea without value',
    leaf: { type: 'string', lx: { displayType: 'markdown' } },
    selector: markdown,
  },
  {
    key: 'inputs: markdownTextArea with value',
    leaf: { type: 'string', lx: { displayType: 'markdown' } },
    value: '# Title\n\nSome **bold** text',
    selector: markdown,
  },
  {
    key: 'inputs: markdownTextArea readOnly',
    leaf: { type: 'string', readOnly: true, lx: { displayType: 'markdown' } },
    value: '# Title',
    selector: markdown,
  },

  //  rating (integer / number + displayType rating)
  // no edit: DOM of the stars is not verified
  {
    key: 'inputs: rating integer without value',
    leaf: { type: 'integer', lx: { displayType: 'rating' } },
    selector: rating,
  },
  {
    key: 'inputs: rating integer with value',
    leaf: { type: 'integer', lx: { displayType: 'rating' } },
    value: 3,
    selector: rating,
  },
  {
    // rating rule accepts number as well as integer
    key: 'inputs: rating number with value',
    leaf: { type: 'number', lx: { displayType: 'rating' } },
    value: 4,
    selector: rating,
  },
  {
    key: 'inputs: rating readOnly',
    leaf: { type: 'integer', readOnly: true, lx: { displayType: 'rating' } },
    value: 3,
    selector: rating,
  },
  {
    key: 'inputs: rating disabled',
    leaf: { type: 'integer', lx: { displayType: 'rating', disabled: true } },
    value: 3,
    selector: rating,
  },
];
