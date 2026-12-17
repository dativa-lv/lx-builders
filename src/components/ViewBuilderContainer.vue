<script setup>
import { computed, shallowRef, watch } from 'vue';
import { LxForm, LxDataBlock, LxAppendableList, LxLoaderView } from '@dativa-lv/lx-ui';
import LxFormBuilder from '@/components/FormBuilder.vue';
import { applyAppendableListDefaults } from '@/utils/builderUtils';

const props = defineProps({
  id: { type: String, required: true },
  component: { type: String, required: true },
  row: { type: Object, required: true },
  modelValue: { type: [Object, Array], default: null },
  path: { type: String, required: true },
  readOnly: { type: Boolean, default: false },
  vv: { type: Object, default: null },
  texts: { type: Object, default: () => ({}) },
  validations: { type: [Object, Array], default: null },
  stackDepth: { type: Number, default: 0 },
  containerDepth: { type: Number, default: 0 },
  allowContainers: { type: Boolean, default: true },
});
const emits = defineEmits(['update:modelValue', 'rowActionClick', 'emit', 'filterBuilderFilter']);
const components = {
  dataBlock: LxDataBlock,
  appendableList: LxAppendableList,
  loaderView: LxLoaderView,
};
const childContainers = computed(() => props.allowContainers && props.containerDepth === 0);

const listModel = shallowRef();

watch(
  [() => props.modelValue, () => props.row.items, () => props.component],
  ([value, itemSchema, component], previous) => {
    if (component !== 'appendableList') return;
    const previousItems = previous && itemSchema === previous[1] ? previous[0] : undefined;
    const updated = applyAppendableListDefaults(value, props.row, previousItems);
    listModel.value = updated;
    if (updated !== value) emits('update:modelValue', updated);
  },
  { immediate: true, flush: 'sync' }
);

function actionClick(action, value, index) {
  if (props.component === 'dataBlock') emits('emit', 'actionClick', props.path, action, value);
  else if (props.component === 'appendableList')
    emits('emit', 'actionClick', props.path, action, { item: value, index });
}

function updateItem(index, value) {
  const items = [...listModel.value];
  items[index] = value;
  listModel.value = items;
  emits('update:modelValue', items);
}

function updateList(value) {
  const updated = applyAppendableListDefaults(value, props.row, listModel.value);
  listModel.value = updated;
  emits('update:modelValue', updated);
}
</script>

<template>
  <component
    :is="components[component]"
    :id="id"
    v-bind="{
      ...(component === 'dataBlock'
        ? {
            size: row?.lx?.size,
            icon: row?.lx?.icon,
            iconSet: row?.lx?.iconSet,
            uppercase: row?.lx?.uppercase,
            disabled: row?.lx?.disabled,
            loading: row?.lx?.loading,
            busy: row?.lx?.busy,
            ariaLabel: row?.lx?.ariaLabel,
            hasSelecting: row?.lx?.hasSelecting,
            selectionKind: row?.lx?.selectionKind,
            selectable: row?.lx?.selectable,
            selected: row?.lx?.selected,
            invalid: row?.lx?.invalid,
            invalidationMessage: row?.lx?.invalidationMessage,
            actionDefinitions: row?.lx?.actionDefinitions,
            actionGroupDefinitions: row?.lx?.actionGroupDefinitions,
            texts: row?.lx?.texts,
            expandable: true,
            name: modelValue?.[row?.lx?.nameAttribute] || modelValue?.name,
            description: modelValue?.[row?.lx?.descriptionAttribute] || modelValue?.description,
          }
        : {}),
      ...(component === 'appendableList'
        ? {
            modelValue: listModel,
            readOnly,
            expandable: row?.lx?.expandable,
            idAttribute: row?.lx?.idAttribute,
            nameAttribute: row?.lx?.nameAttribute,
            descriptionAttribute: row?.lx?.descriptionAttribute,
            iconAttribute: row?.lx?.iconAttribute,
            hideRemoveAttribute: row?.lx?.hideRemoveAttribute,
            removeEnableByAttribute: row?.lx?.removeEnableByAttribute,
            removeVisibleByAttribute: row?.lx?.removeVisibleByAttribute,
            columnCount: row?.lx?.columnCount,
            kind: row?.lx?.kind,
            requiredMode: row?.lx?.requiredMode,
            canAddItems: row?.lx?.canAddItems,
            uppercase: row?.lx?.uppercase,
            defaultExpanded: row?.lx?.defaultExpanded,
            expandedAttribute: row?.lx?.expandedAttribute,
            actionDefinitions: row?.lx?.actionDefinitions,
            actionGroupDefinitions: row?.lx?.actionGroupDefinitions,
            toolbarActionDefinitions: row?.lx?.toolbarActionDefinitions,
            toolbarActionGroupDefinitions: row?.lx?.toolbarActionGroupDefinitions,
            hasSelecting: row?.lx?.hasSelecting,
            selectionKind: row?.lx?.selectionKind,
            selectableAttribute: row?.lx?.selectableAttribute,
            invalidAttribute: row?.lx?.invalidAttribute,
            selectedValues: row?.lx?.selectedValues,
            labelId: row?.lx?.labelId,
            stickyToolbar: row?.lx?.stickyToolbar,
            hasVirtualization: row?.lx?.hasVirtualization,
            texts: row?.lx?.texts,
          }
        : {}),
      ...(component === 'loaderView'
        ? {
            size: row?.lx?.size,
            variant: row?.lx?.variant,
            kind: row?.lx?.kind,
            label: row?.lx?.label,
            description: row?.lx?.description,
            faked: row?.lx?.faked,
            fakedDuration: row?.lx?.fakedDuration,
            state: row?.lx?.state,
            texts: row?.lx?.texts,
            loading: !!row?.lx?.loading,
          }
        : {}),
    }"
    @update:modelValue="(value) => component === 'appendableList' && updateList(value)"
    @actionClick="actionClick"
    @toolbarActionClick="
      (action, value) => emits('emit', 'toolbarActionClick', path, action, value)
    "
    @selectingClick="(value) => emits('emit', 'selectingClick', path, value)"
    @update:selected="(value) => emits('emit', 'update:selected', path, value)"
    @update:selectedValues="(value) => emits('emit', 'update:selectedValues', path, value)"
  >
    <LxForm
      v-if="component !== 'appendableList'"
      :showHeader="false"
      :showFooter="false"
      :columnCount="row?.lx?.formColumnCount"
      kind="stripped"
    >
      <LxFormBuilder
        :id="id"
        :modelValue="modelValue"
        :schema="row"
        :parentName="path"
        :parentVv="vv"
        :readOnly="readOnly"
        :validations="validations"
        :texts="texts"
        :allowContainers="childContainers"
        :containerDepth="containerDepth + 1"
        :mode="childContainers ? 'default' : 'view-builder'"
        :builderOptions="null"
        @update:modelValue="(value) => emits('update:modelValue', value)"
        @rowActionClick="(a, b, c, d) => emits('rowActionClick', a, b, c, d)"
        @emit="(a, b, c, d) => emits('emit', a, b, c, d)"
        @filterBuilderFilter="emits('filterBuilderFilter')"
      />
    </LxForm>
    <template #customItem="{ item, index }">
      <!-- Defaults are applied to the entire list before rendering its items. -->
      <LxFormBuilder
        :id="`${id}-${index}`"
        :modelValue="item"
        :schema="row.items"
        :parentName="path"
        :parentVv="vv"
        :readOnly="readOnly"
        :validations="validations?.[index]"
        :texts="texts"
        :allowContainers="childContainers"
        :containerDepth="containerDepth + 1"
        mode="view-builder"
        :builderOptions="null"
        @update:modelValue="(value) => updateItem(index, value)"
        @rowActionClick="(a, b, c) => emits('rowActionClick', a, b, c, index)"
        @emit="(a, b, c, d) => emits('emit', a, b, c, d)"
        @filterBuilderFilter="emits('filterBuilderFilter')"
      />
    </template>
  </component>
</template>
