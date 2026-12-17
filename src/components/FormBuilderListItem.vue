<script setup>
import { resolveListModelPath } from '@/utils/builderUtils';
import {
  LxFlag,
  LxStateDisplay,
  LxPersonDisplay,
  LxIcon,
  LxBadge,
  lxFormatUtils,
  lxStringUtils,
  lxBuilderUtils,
  LxSearchableText,
} from '@dativa-lv/lx-ui';

import { computed, getCurrentInstance, onUnmounted } from 'vue';

const props = defineProps({
  id: { type: String, default: () => lxStringUtils.generateUUID() },
  item: { type: Object, default: () => ({}) },
  itemValue: { type: Object, default: () => ({}) },
  itemName: { type: String, default: '' },
  useStyles: { type: Boolean, default: false },
  row: { type: Object, default: null },
  listPath: { type: String, default: null },
  searchString: { type: String, default: '' }, // Search string for LxSearchableText component
  builderOptions: { type: Object, default: () => ({}) },
});

const source = computed(() => {
  const modelPath = props.itemValue?.lx?.modelPath;
  if (!props.row || !modelPath) return props.item;

  return { [props.itemName]: resolveListModelPath(modelPath, props.row, props.listPath) };
});

// Indicator prop value, based on lx.dataSource:
// 'schema' - only from schema, 'model' - only from model, not set - model overrides schema
function getProp(key) {
  const modelItem = source.value?.[props.itemName];
  // Value can be stored directly in model or as an attribute of the model object
  const modelValue = key === 'value' ? modelItem?.value || modelItem : modelItem?.[key];
  const schemaValue = props.itemValue?.lx?.[key];
  const dataSource = props.itemValue?.lx?.dataSource;
  if (dataSource === 'schema') return schemaValue;
  if (dataSource === 'model') return modelValue;
  return modelValue || schemaValue;
}

function getElementStyles(item) {
  let res = '';
  if (item?.lx?.stackRow) {
    res += `grid-row: ${item?.lx?.stackRow};`;
  }
  if (item?.lx?.stackColumn) {
    res += `grid-column: ${item?.lx?.stackColumn};`;
  }
  return res;
}

function getType(itemValue) {
  if (itemValue?.type === 'boolean') {
    return 'bool';
  }
  if (itemValue?.type === 'array') {
    return 'array';
  }
  if (itemValue?.type === 'string' && itemValue?.format === 'date') {
    return 'date';
  }
  if (
    itemValue?.type === 'string' &&
    (itemValue?.format === 'dateTime' || itemValue?.format === 'date-time')
  ) {
    return 'dateTime';
  }
  return 'default';
}

function listDisplayText(itemValue) {
  return lxFormatUtils.formatValue(
    getProp('value'),
    getType(itemValue),
    itemValue?.lx?.texts
      ? { yes: itemValue?.lx?.texts?.valueYes, no: itemValue?.lx?.texts?.valueNo }
      : undefined
  );
}

function isNotComponent(itemValue) {
  return !['icon', 'flag', 'stateDisplay', 'personDisplay', 'badge'].includes(
    itemValue?.lx?.displayType
  );
}

function getDisplayType(itemValue) {
  const translations = {
    primaryText: 'PrimaryText',
    secondaryText: 'SecondaryText',
  };
  return translations?.[itemValue?.lx?.displayType] || 'Text';
}

if (props.builderOptions?.useRegistry && isNotComponent(props.itemValue)) {
  const instance = getCurrentInstance();
  // Adds default texts to ensure they are available in the builder instance
  lxBuilderUtils.registerBuilderInstance({
    name: getDisplayType(props.itemValue),
    instance,
    props,
    builderName: props.builderOptions?.schemaPath,
    componentStack: props.builderOptions?.componentStack?.concat([
      { id: props?.id, name: getDisplayType(props.itemValue) },
    ]),
    customItemPath: props.builderOptions?.customItemPath,
  });

  onUnmounted(() => {
    lxBuilderUtils.unregisterBuilderInstance(props?.id);
  });
}
</script>
<template>
  <p
    :data-id="id"
    class="lx-primary"
    v-if="itemValue?.lx?.displayType === 'primaryText'"
    :style="useStyles ? getElementStyles(itemValue) : null"
  >
    {{ listDisplayText(itemValue) }}
  </p>
  <p
    :data-id="id"
    class="lx-secondary"
    v-else-if="itemValue?.lx?.displayType === 'secondaryText'"
    :style="useStyles ? getElementStyles(itemValue) : null"
  >
    {{ listDisplayText(itemValue) }}
  </p>

  <LxFlag
    v-else-if="itemValue?.lx?.displayType === 'flag'"
    :value="getProp('value')"
    :size="getProp('size')"
    :title="getProp('title')"
    :meaningful="getProp('meaningful')"
    :locale="getProp('locale')"
    :texts="getProp('texts')"
    :style="useStyles ? getElementStyles(itemValue) : null"
    :builderOptions="builderOptions"
  />

  <LxStateDisplay
    v-else-if="itemValue?.lx?.displayType === 'stateDisplay'"
    :value="getProp('value')"
    :dictionary="getProp('dictionary')"
    :texts="getProp('texts')"
    :style="useStyles ? getElementStyles(itemValue) : null"
    :builderOptions="builderOptions"
  />

  <LxPersonDisplay
    v-else-if="itemValue?.lx?.displayType === 'personDisplay'"
    :value="getProp('value')"
    :name="getProp('name')"
    :kind="getProp('kind')"
    :size="getProp('size')"
    :variant="getProp('variant')"
    :description="getProp('description')"
    :role="getProp('role')"
    :institution="getProp('institution')"
    :icon="getProp('icon')"
    :iconSet="getProp('iconSet')"
    :idAttribute="getProp('idAttribute')"
    :nameAttribute="getProp('nameAttribute')"
    :firstNameAttribute="getProp('firstNameAttribute')"
    :lastNameAttribute="getProp('lastNameAttribute')"
    :descriptionAttribute="getProp('descriptionAttribute')"
    :roleAttribute="getProp('roleAttribute')"
    :institutionAttribute="getProp('institutionAttribute')"
    :iconAttribute="getProp('iconAttribute')"
    :iconSetAttribute="getProp('iconSetAttribute')"
    :maxLength="getProp('maxLength')"
    :customAttributes="getProp('customAttributes')"
    :customRole="getProp('customRole')"
    :focusable="getProp('focusable')"
    :texts="getProp('texts')"
    :style="useStyles ? getElementStyles(itemValue) : null"
    :builderOptions="builderOptions"
  />

  <LxIcon
    v-else-if="itemValue?.lx?.displayType === 'icon'"
    :value="getProp('value')"
    :iconSet="getProp('iconSet')"
    :variant="getProp('variant')"
    :customClass="getProp('customClass')"
    :animation="getProp('animation')"
    :meaningful="getProp('meaningful')"
    :title="getProp('title')"
    :desc="getProp('desc')"
    :texts="getProp('texts')"
    :style="useStyles ? getElementStyles(itemValue) : null"
    :builderOptions="builderOptions"
  />
  <LxBadge
    v-else-if="itemValue?.lx?.displayType === 'badge'"
    :value="getProp('value')"
    :icon="getProp('icon')"
    :iconSet="getProp('iconSet')"
    :tooltip="getProp('tooltip')"
    :type="getProp('type')"
    :tooltipDisabled="getProp('tooltipDisabled')"
    :builderOptions="builderOptions"
  />
  <LxSearchableText
    v-else-if="itemValue?.lx?.displayType === 'searchableText'"
    :value="getProp('value')"
    :searchString="searchString"
  />
  <p
    v-else
    :data-id="id"
    :class="{ 'lx-data': itemValue?.lx?.displayType === 'text' }"
    :style="useStyles ? getElementStyles(itemValue) : null"
  >
    {{ listDisplayText(itemValue) }}
  </p>
</template>
