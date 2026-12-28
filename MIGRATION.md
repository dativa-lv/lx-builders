# LX/UI Builder Migration Guide

## 2.3.18 → 2.4

### Breaking changes

#### Renamed schema and model properties

The builder properties follow the renamed LX/UI props (see the
[LX/UI migration guide](https://github.com/dativa-lv/lx-ui/blob/main/MIGRATION.md)). Rename them in
saved schemas and model values:

| Field          | Before                | After                    | Where                                          |
| -------------- | --------------------- | ------------------------ | ---------------------------------------------- |
| `dropDownMenu` | `groupDefinitions`    | `actionGroupDefinitions` | `lx`, or the model value with `type: 'object'` |
| `fileViewer`   | `zoomLevel`           | `zoom`                   | `lx`                                           |
| `map`          | `showSearch`          | `hasSearch`              | model value                                    |
| `table`        | column `type: 'icon'` | column `type: 'badge'`   | `lx.columnDefinitions`                         |

`groupDefinitions` of lists is unchanged.

#### Nested actions

Actions no longer have `nestedGroupId`, also in the constructor. Define the group with `nested: true` in
the matching group definitions (`actionGroupDefinitions`, `toolbarActionGroupDefinitions`, …) of the
schema, see the LX/UI migration guide.

`groupId` of actions also needs a group definition now, otherwise it is ignored.

#### DOM ids

Stacks in `lx.preHeader` and `lx.postHeader` of a form in `LxViewBuilder` have the ids
`{viewId}-{formName}-pre-header-{name}` and `{viewId}-{formName}-post-header-{name}` (both were
`{viewId}-{formName}-{name}`). LX/UI also changed the ids inside its components, see its migration
guide if your tests or styles use them.

#### LxAutoComplete

LX/UI 2.4 removes the legacy LxAutoComplete (see the LX/UI migration guide). For `autoComplete`
fields:

- The former `mode="new"` implementation is now the only implementation; the `mode` prop
  has been removed and the builder does not use it.
- The model still holds ids (`string`, or an array of ids for `type: 'array'`). LxAutoComplete
  now emits the selected items, and the builder maps them back to their `lx.idAttribute`.
- `lx.preloadedItems` is removed. Put the items to show before typing in `lx.items`.
- `lx.dictionary` is removed and is no longer passed to the component.
- `lx.items` must be an array. Functions are no longer accepted; use `lx.onSearch` to
  handle search queries and update `lx.items` with the results.

```js
// Before
{ type: 'string', lx: { displayType: 'autoComplete', items: loadPeople, preloadedItems: people } }

// After
{ type: 'string', lx: { displayType: 'autoComplete', items: people } }
```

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