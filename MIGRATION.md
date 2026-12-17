# LX/UI Builder Migration Guide

## 2.3.17 → 2.3.18

### Link schema definition

For a link with `type: 'string'`, the model value is now the link text, not the URL.
Move the URL to `lx.href`. You can also set default link text with `lx.value`.

```js
// Before: the model value was the URL
const oldProperties = {
  profile: { type: 'string', lx: { displayType: 'link' } },
};
const oldModelValue = { profile: '/profile' };

// After: the schema provides the URL and the model provides the text
const newProperties = {
  profile: {
    type: 'string',
    lx: { displayType: 'link', href: '/profile' },
  },
};
const newModelValue = { profile: 'View profile' };
```

### Row actions in container and modal fields

Rows now use only `lx.rowActionDefinitions`. In saved schemas, move row actions from
`lx.actionDefinitions` to `lx.rowActionDefinitions` for fields inside appendable lists
(including simple lists), data blocks, and modal editors. Component actions remain in
`lx.actionDefinitions`; if both are needed, define them separately.

```js
// Before
{ type: 'string', lx: { actionDefinitions: [{ id: 'help', name: 'Help' }] } }

// After
{ type: 'string', lx: { rowActionDefinitions: [{ id: 'help', name: 'Help' }] } }
```

## 2.2.15 → 2.3

### Breaking changes

Requires `@dativa-lv/lx-ui` 2.3.0, which renamed `LxNumberSlider` → `LxNumberInput` and `LxDayInput` → `LxDurationInput`.

#### displayType values renamed

To match the component renames above, the `lx.displayType` schema value has also been renamed:

- `'numberSlider'` → `'numberInput'`
- `'dayInput'` → `'durationInput'`

This is a breaking change for **already-saved form schemas** — any stored schema with `lx.displayType: 'numberSlider'` or `'dayInput'` will no longer resolve to a component and must be migrated to the new values before upgrading.

## 2.2.7 → 2.2.8

### Package manager switch: pnpm → Bun

We have migrated from **pnpm** to **[Bun](https://bun.sh/) 1.3.14** as the package manager for LX/BUILDERS library. The `pnpm-lock.yaml` has been replaced with `bun.lock`.

If you are contributing to this project, refer to the [Development Guide](DEVELOPMENT.md) for updated install steps.


## 2.1.8

### Breaking changes

#### ViewBuilder changes

LxViewBuilder form section behavior has been unified.

You must now explicitly define the default section - it is no longer created automatically.
The first defined section will be treated as the default.

See the [ViewBuilder guide](/docs/ViewBuilder.md)  for updated schema examples.

The schema and logic for LxFormBuilder and LxFilterBuilder have remained the same.

## createLxBuilders

Make sure you're using [`myApp.use(createLxBuilders)`](src/main.js) in your project.

Example:
```js
myApp.use(createLxBuilders, {
  environment: 'local',
});
```

## 1.11 → 2.0

### Breaking changes

See the [lx/ui migration guide](https://github.com/dativa-lv/lx-ui/blob/main/MIGRATION.md#111--20) to adapt to all breaking changes.