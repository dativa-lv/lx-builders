<script setup>
import { computed, ref } from 'vue';
import {
  LxRow,
  LxStack,
  LxTextInput,
  LxTextArea,
  LxToggle,
  LxValuePicker,
  LxDateTimePicker,
  LxPlaceholder,
  LxForm,
  LxList,
  LxModal,
  LxButton,
  LxListItem,
  LxDataGrid,
  LxCamera,
  LxCheckbox,
  LxContentSwitcher,
  LxDataVisualizer,
  LxDropDownMenu,
  LxFileUploader,
  LxFileViewer,
  LxIllustration,
  LxLink,
  LxMap,
  LxMarkdownTextArea,
  LxNumberInput,
  LxQr,
  LxQrScanner,
  LxRating,
  LxRichTextDisplay,
  LxSteps,
  LxVisualPicker,
  LxDurationInput,
  LxDrawPad,
  LxLogoDisplay,
  LxAutoComplete,
  LxDateTimeRange,
  LxChat,
  LxInfoBox,
  lxDevUtils,
  LxCard,
  LxEmptyState,
  LxErrorPage,
  LxLoader,
  LxToolbar,
  LxAppendableListSimple,
  lxGeneralUtils,
  lxFormatUtils,
  LxRadioButton,
  LxConfirmButton,
} from '@dativa-lv/lx-ui';
import useLx from '@/hooks/useLx';
import LxFormBuilderListItem from '@/components/FormBuilderListItem.vue';
import { selectRowComponent } from '@/utils/componentSelectUtils';
import { getStackProps, toAutoCompleteIds } from '@/utils/builderUtils';
import LxViewBuilderContainer from '@/components/ViewBuilderContainer.vue';
import LxBuilderDisplayLayout from '@/components/BuilderDisplayLayout.vue';

const props = defineProps({
  id: { type: String, default: null },
  displaySchema: { type: Object, default: null },
  schema: { type: Object, default: null },
  modelValue: { type: Object, default: null },
  row: { type: Object, default: null },
  name: { type: String, default: null },
  readOnly: { type: Boolean, default: false },
  vv: { type: Object, default: null },
  orderedObject: { type: Object, default: () => {} },
  parentName: { type: String, default: null },
  allowContainers: { type: Boolean, default: false },
  stackDepth: { type: Number, default: 0 },
  containerDepth: { type: Number, default: 0 },
  validations: { type: Object, default: null },
  texts: { type: Object, default: () => {} },
  builderOptions: {
    type: Object,
    default: () => ({
      schemaPath: null,
      componentStack: [],
      useRegistry: false,
    }),
  },
});

const emits = defineEmits(['update:modelValue', 'rowActionClick', 'emit', 'filterBuilderFilter']);

const model = computed({
  get() {
    if (!props.modelValue) return {};
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

const modalRefs = ref({});
const arrayModelValue = ref({});

function examplesValue(row) {
  if (row?.lx?.placeholder) return row?.lx?.placeholder;
  if (Array.isArray(row?.examples)) return row?.examples[0];
  return row?.examples;
}

function isReadOnly(row) {
  if (row?.readOnly === null || row?.readOnly === undefined) return props.readOnly;
  return row?.readOnly;
}
function stringNumberMask(mask, type) {
  if (!mask && type === 'number') return 'decimal';
  if (!mask && type === 'string') return 'default';
  return mask;
}

function componentSelect(row, name, log = false) {
  const excludedDisplayTypes = [];
  if (!props.allowContainers || props.stackDepth >= 2) excludedDisplayTypes.push('stack');
  if (!props.allowContainers || props.containerDepth >= 1) excludedDisplayTypes.push('loaderView');
  return selectRowComponent(row, {
    value: model.value?.[name],
    excludedDisplayTypes,
    onUnrendered: () => {
      if (name && log)
        lxDevUtils.log(
          `Property '${name}' couldn't be rendered`,
          useLx().getGlobals()?.environment,
          'warn'
        );
    },
  });
}

const selectedComponent = computed(() => componentSelect(props.row, props.name, true));
const containerComponents = ['loaderView', 'dataBlock', 'appendableList'];

function rowActionClicked(action, value, schemaName, index) {
  emits(
    'rowActionClick',
    action,
    value,
    props.parentName ? `${props.parentName}.${schemaName}` : schemaName,
    index
  );
}

function componentEmit(emitName, key, value = undefined, additionalParams = undefined) {
  emits(
    'emit',
    emitName,
    props.parentName ? `${props.parentName}.${key}` : key,
    value,
    additionalParams
  );
}

function enumToObject(value) {
  const res = [];
  value?.enum?.forEach((x) => {
    const obj = { id: x, name: x };
    res.push(obj);
  });
  return res;
}

function deleteObject(name) {
  delete model.value[name];
}

function initializeObject(name) {
  const res = {};
  Object.entries(props.displaySchema?.properties[name])?.forEach(([key]) => {
    res[key] = '';
  });
  model.value[name] = res;
}

function openObjectModal(name, rawName) {
  if (!model.value[rawName]) {
    initializeObject(rawName);
  }
  modalRefs.value[name].open();
}

function deleteArrayObject(action, value, name, actionDefinitions = undefined) {
  if (actionDefinitions && actionDefinitions?.length > 0) {
    componentEmit(action, name, value);
  } else if (action === 'remove') {
    if (props.displaySchema?.properties[name]?.lx?.idAttribute) {
      const index = model.value[name].findIndex(
        (x) => x[props.displaySchema?.properties[name]?.lx?.idAttribute] === value
      );
      if (index !== -1) {
        model.value[name].splice(index, 1);
      }
    } else {
      const index = model.value[name].findIndex((x) => x?.id === value);
      if (index !== -1) {
        model.value[name].splice(index, 1);
      }
    }
  }
}

function getListItemId(item, name) {
  return item?.[props.displaySchema?.properties[name]?.lx?.idAttribute || 'id'];
}

function saveNewElement(name) {
  if (!model.value[name]) model.value[name] = [];
  model.value[name].push(arrayModelValue.value[`${props.id}-${name}`]);
  modalRefs.value[`${props.id}-${name}`].close();
}

function listModalAction(action, value, name, actionDefinitions = undefined) {
  if (actionDefinitions && actionDefinitions?.length > 0) {
    componentEmit(action, name, value);
  }
  if (action === 'click') {
    let obj = {};
    if (props.displaySchema?.properties[name]?.lx?.idAttribute) {
      obj = model.value[name].find(
        (x) => x[props.displaySchema?.properties[name]?.lx?.idAttribute] === value
      );
    } else {
      obj = model.value[name].find((x) => x.id === value);
    }
    const res = `${props.id}-${name}`;
    arrayModelValue.value[res] = obj;
    modalRefs.value[res].open();
  } else if (action === 'remove') {
    deleteArrayObject(action, value, name);
  }
}

function getColumnDefinitions(def, columnDef) {
  const res = [];
  if (columnDef && Array.isArray(columnDef) && columnDef.length > 0) {
    return columnDef;
  }
  if (def) {
    Object.entries(def)?.forEach(([key, value]) => {
      const obj = {};
      obj.id = key;
      obj.attributeName = key;
      obj.name = value?.title;
      obj.size = value?.size;
      obj.kind = value?.kind;
      if (value.type === 'string') obj.type = 'default';
      else if (value.type === 'integer') obj.type = 'number';
      else if (value.type === 'number') obj.type = 'decimal';
      else if (value.type === 'boolean') obj.type = 'bool';
      if (obj.type) res.push(obj);
    });
  }
  return res;
}

const newObject = ref(false);

function addArrayObject(name) {
  newObject.value = true;
  const temp = ref({});
  const res = `${props.id}-${name}`;
  arrayModelValue.value[res] = temp;
  modalRefs.value[res].open();
}

function dataGridActions(action, id, additionalParameter, name, actionDefinitions = undefined) {
  if (actionDefinitions && actionDefinitions?.length > 0) {
    componentEmit('actionClick', name, action, id);
  } else {
    if (action === 'open') {
      listModalAction('click', id, name);
    }
    if (action === 'remove') {
      deleteArrayObject(action, id, name);
    }
  }
}

const isInvalid = computed(() => {
  if (props.validations?.[props.name]) return true;
  if (!props.vv?.value?.modelClone) return false;
  if (props.parentName) {
    const parentKeys = props.parentName.split('.');
    let parentObj = props.vv.value.modelClone;
    parentObj = parentKeys.reduce((obj, key) => (obj ? obj[key] : undefined), parentObj);
    return parentObj?.[props.name]?.$error;
  }
  return props.vv.value.modelClone?.[props.name]?.$error;
});

const invalidMessage = computed(() => {
  if (props.validations?.[props.name]) return props.validations?.[props.name];
  let res = null;
  if (!props.vv?.value?.modelClone) return null;
  if (props.parentName) {
    const parentKeys = props.parentName.split('.');
    let parentObj = props.vv.value.modelClone;
    parentObj = parentKeys.reduce((obj, key) => (obj ? obj[key] : undefined), parentObj);
    return parentObj?.[props.name]?.$errors?.[0]?.$message;
  }
  res = props.vv.value.modelClone?.[props.name]?.$errors?.[0]?.$message;

  return res;
});

function getCustomVariant(row) {
  if (row?.lx?.hasCustomItems) {
    if (!row?.lx?.variant?.endsWith('-custom')) return `${row?.lx?.variant || 'default'}-custom`;
  }
  return row?.lx?.variant;
}

const getActions = computed(() => {
  const actions = [
    {
      id: 'saveElement',
      name: props.texts.saveElement,
      kind: 'primary',
    },
  ];
  return newObject.value ? actions : null;
});

function handleModalActionClick(action, name) {
  if (action === 'saveElement') {
    saveNewElement(name);
  }
}

function getDataGridScrollable(displaySchema, name) {
  if (lxGeneralUtils.isBoolean(displaySchema?.properties?.[name]?.lx?.scrollable))
    return displaySchema?.properties?.[name]?.lx?.scrollable;
  return displaySchema?.properties?.[name]?.items?.properties
    ? Object?.keys(displaySchema?.properties?.[name]?.items?.properties)?.length > 4
    : null;
}

const searchString = ref('');

function updateSearchString(value, name) {
  searchString.value = value;
  componentEmit('update:searchString', name, value);
}

// A null builderOptions value disables constructor metadata for the whole subtree.
const builderNameComputed = computed(() => {
  if (props.builderOptions === null && props.parentName) return `${props.parentName}.${props.name}`;
  if (props.builderOptions?.schemaPath) return `${props.builderOptions?.schemaPath}.${props.name}`;
  return props.name;
});

const builderOptions = computed(() =>
  props.builderOptions === null
    ? undefined
    : {
        componentStack: props.builderOptions?.componentStack,
        schemaPath: builderNameComputed.value,
        useRegistry: props.builderOptions?.useRegistry,
      }
);

const stackChildOptions = computed(() =>
  props.builderOptions === null
    ? null
    : {
        ...builderOptions.value,
        componentStack: [
          ...(builderOptions.value.componentStack || []),
          { id: `${props.id}-${props.name}`, name: 'LxStack' },
        ],
      }
);

function resolveObjectModel(modelVal, mainAttribute) {
  if (typeof modelVal === 'string' && modelVal) {
    return modelVal;
  }
  if (typeof modelVal === 'object' && modelVal && mainAttribute in modelVal) {
    return modelVal[mainAttribute];
  }
  return null;
}

// Model path of the list, used to resolve custom item `lx.modelPath`
// (builderNameComputed contains 'null'/'undefined' when the parent builder has no schemaPath)
const listModelPath = computed(() =>
  builderNameComputed.value
    ?.split('.')
    .filter((part) => part && part !== 'null' && part !== 'undefined')
    .join('.')
);
</script>
<template>
  <LxStack
    v-if="selectedComponent === 'stack'"
    :id="`${id}-${name}`"
    v-bind="getStackProps(row?.lx)"
    :builderOptions="builderOptions"
  >
    <template v-for="(item, itemName) in row.properties" :key="itemName">
      <FormBuilderItem
        v-if="model[name]"
        :id="`${id}-${name}`"
        v-model="model[name]"
        :schema="row"
        :displaySchema="row"
        :orderedObject="row.properties"
        :row="item"
        :name="itemName"
        :parentName="parentName ? `${parentName}.${name}` : name"
        :readOnly="isReadOnly(row)"
        :vv="vv"
        :validations="validations?.[name]"
        :texts="texts"
        :builderOptions="stackChildOptions"
        :stackDepth="stackDepth + 1"
        :containerDepth="containerDepth"
        :allowContainers="allowContainers"
        @rowActionClick="(a, b, c, d) => emits('rowActionClick', a, b, c, d)"
        @emit="(a, b, c, d) => emits('emit', a, b, c, d)"
        @filterBuilderFilter="emits('filterBuilderFilter')"
      />
    </template>
  </LxStack>
  <LxViewBuilderContainer
    v-else-if="containerComponents.includes(selectedComponent)"
    :id="`${id}-${name}`"
    v-model="model[name]"
    :component="selectedComponent"
    :row="row"
    :path="parentName ? `${parentName}.${name}` : name"
    :readOnly="isReadOnly(row)"
    :vv="vv"
    :texts="texts"
    :validations="validations?.[name]"
    :allowContainers="
      allowContainers &&
      !(
        selectedComponent === 'dataBlock' &&
        ['stack', 'expander', 'loaderView'].includes(row?.lx?.displayType)
      )
    "
    :containerDepth="containerDepth"
    :stackDepth="0"
    @rowActionClick="(a, b, c, d) => emits('rowActionClick', a, b, c, d)"
    @emit="(a, b, c, d) => emits('emit', a, b, c, d)"
    @filterBuilderFilter="emits('filterBuilderFilter')"
  />
  <!-- TODO: if type number / decimal / integer then conferToString - false -->
  <LxTextInput
    v-else-if="selectedComponent === 'textInputDefault'"
    :id="`${id}-${name}`"
    :mask="
      stringNumberMask(
        displaySchema?.properties[name]?.lx?.mask,
        displaySchema?.properties[name]?.type
      )
    "
    :maxlength="displaySchema?.properties[name]?.maxLength"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :scale="displaySchema?.properties[name]?.lx?.scale"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :uppercase="displaySchema?.properties[name]?.lx?.uppercase"
    :convert-to-string="displaySchema?.properties[name]?.lx?.convertToString"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :signed="displaySchema?.properties[name]?.lx?.signed"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :custom-mask-value="displaySchema?.properties[name]?.lx?.customMaskValue"
    :autocomplete="displaySchema?.properties[name]?.lx?.autocomplete"
    :options="displaySchema?.properties[name]?.lx?.options"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @keyup.enter="emits('filterBuilderFilter')"
    :required="displaySchema?.properties[name]?.lx?.required"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
  />
  <LxTextArea
    v-else-if="selectedComponent === 'textArea'"
    :id="`${id}-${name}`"
    :maxlength="displaySchema?.properties[name]?.maxLength"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :rows="displaySchema?.properties[name]?.lx?.rows"
    :dynamic-height="displaySchema?.properties[name]?.lx?.dynamicHeight"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @keyup.enter="emits('filterBuilderFilter')"
    :required="displaySchema?.properties[name]?.lx?.required"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
  />
  <LxDateTimePicker
    v-else-if="selectedComponent === 'dateTimePicker'"
    :id="`${id}-${name}`"
    :kind="displaySchema?.properties[name]?.format"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :min-date="displaySchema?.properties[name]?.lx?.minDate"
    :max-date="displaySchema?.properties[name]?.lx?.maxDate"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :time-adjust="displaySchema?.properties[name]?.lx?.timeAdjust"
    :clear-if-not-exact="displaySchema?.properties[name]?.lx?.clearIfNotExact"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    :locale="displaySchema?.properties[name]?.lx?.locale"
    :special-dates="displaySchema?.properties[name]?.lx?.specialDates"
    :dictionary="displaySchema?.properties[name]?.lx?.dictionary"
    :variant="displaySchema?.properties[name]?.lx?.variant"
    :cadenceOfMinutes="displaySchema?.properties[name]?.lx?.cadenceOfMinutes"
    :cadenceOfSeconds="displaySchema?.properties[name]?.lx?.cadenceOfSeconds"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :readOnly="isReadOnly(row)"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :builderOptions="builderOptions"
    v-model="model[name]"
    :required="displaySchema?.properties[name]?.lx?.required"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
  />
  <LxTextInput
    v-else-if="selectedComponent === 'textInputInteger'"
    :id="`${id}-${name}`"
    mask="integer"
    :maxlength="displaySchema?.properties[name]?.maxLength"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :scale="displaySchema?.properties[name]?.lx?.scale"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :uppercase="displaySchema?.properties[name]?.lx?.uppercase"
    :convert-to-string="displaySchema?.properties[name]?.lx?.convertToString"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @keyup.enter="emits('filterBuilderFilter')"
    :required="displaySchema?.properties[name]?.lx?.required"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :autocomplete="displaySchema?.properties[name]?.lx?.autocomplete"
    :customMaskValue="displaySchema?.properties[name]?.lx?.customMaskValue"
    :options="displaySchema?.properties[name]?.lx?.options"
    :signed="displaySchema?.properties[name]?.lx?.signed"
  />
  <LxToggle
    v-else-if="selectedComponent === 'toggle'"
    :id="`${id}-${name}`"
    :size="displaySchema?.properties[name]?.lx?.size"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    :builderOptions="builderOptions"
    v-model="model[name]"
    :label="displaySchema?.properties[name]?.lx?.label"
    :role="displaySchema?.properties[name]?.lx?.role"
    :required="displaySchema?.properties[name]?.lx?.required"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
  >
    <template #on>
      <span v-if="row?.lx?.labelOn">{{ row?.lx?.labelOn }}</span>
      <span v-else>Jā</span>
    </template>
    <template #off>
      <span v-if="row?.lx?.labelOff">{{ row?.lx?.labelOff }}</span>
      <span v-else>Nē</span>
    </template>
    <template #indeterminate>
      <span v-if="row?.lx?.labelIndeterminate">{{ row?.lx?.labelIndeterminate }}</span>
      <span v-else-if="isReadOnly(displaySchema?.properties[name])">
        <p class="lx-data">—</p>
      </span>
      <span v-else>—</span>
    </template>
  </LxToggle>
  <LxValuePicker
    v-else-if="selectedComponent === 'valuePicker'"
    :id="`${id}-${name}`"
    :selectionKind="displaySchema?.properties[name]?.type === 'array' ? 'multiple' : 'single'"
    :items="
      displaySchema?.properties[name]?.lx?.items || enumToObject(displaySchema?.properties[name])
    "
    :id-attribute="displaySchema?.properties[name]?.lx?.idAttribute"
    :name-attribute="displaySchema?.properties[name]?.lx?.nameAttribute"
    :icon-attribute="displaySchema?.properties[name]?.lx?.iconAttribute"
    :icon-set-attribute="displaySchema?.properties[name]?.lx?.iconSetAttribute"
    :category-attribute="displaySchema?.properties[name]?.lx?.categoryAttribute"
    :description-attribute="displaySchema?.properties[name]?.lx?.descriptionAttribute"
    :variant="getCustomVariant(displaySchema?.properties[name])"
    :has-search="displaySchema?.properties[name]?.lx?.hasSearch"
    :always-as-array="displaySchema?.properties[name]?.lx?.alwaysAsArray"
    :nullable="displaySchema?.properties[name]?.lx?.nullable"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :search-attributes="displaySchema?.properties[name]?.lx?.searchAttributes"
    :has-select-all="displaySchema?.properties[name]?.lx?.hasSelectAll"
    :read-only-render-type="displaySchema?.properties[name]?.lx?.readOnlyRenderType"
    :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :builderOptions="builderOptions"
    v-model="model[name]"
    :required="displaySchema?.properties[name]?.lx?.required"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :groupId="displaySchema?.properties[name]?.lx?.groupId"
    :standalone="displaySchema?.properties[name]?.lx?.standalone"
    :searchString="displaySchema?.properties[name]?.lx?.searchString"
    @update:searchString="(value) => updateSearchString(value, name)"
  >
    <template
      #customItem="item"
      v-if="displaySchema?.properties[name]?.lx?.hasCustomItems === 'default'"
    >
      <LxStack
        v-bind="getStackProps(displaySchema?.properties[name]?.lx?.stack)"
        :mode="displaySchema?.properties[name]?.lx?.stack?.mode || 'grid'"
      >
        <LxBuilderDisplayLayout
          :properties="displaySchema?.properties[name]?.lx?.customItems?.properties"
          :item="item"
          :nested="false"
          :useStyles="true"
          :searchString="searchString"
        />
      </LxStack>
    </template>
    <template
      #customItem="item"
      v-else-if="displaySchema?.properties[name]?.lx?.hasCustomItems === 'nested'"
    >
      <LxBuilderDisplayLayout
        :properties="displaySchema?.properties[name]?.lx?.customItems?.properties"
        :item="item"
        :searchString="searchString"
      />
    </template>
  </LxValuePicker>

  <div v-else-if="selectedComponent === 'objectButton' || selectedComponent === 'objectList'">
    <LxListItem
      v-if="selectedComponent === 'objectList'"
      :value="model[name]"
      :label="model[name][displaySchema?.properties[name].lx.nameAttribute] || model[name]?.name"
      :description="
        model[name][displaySchema?.properties[name].lx.descriptionAttribute] ||
        model[name]?.description
      "
      icon="edit"
      :clickable="true"
      :actionDefinitions="[
        { id: 'remove', name: 'remove', icon: 'remove-item', destructive: true },
      ]"
      @action-click="deleteObject(name)"
      @click="openObjectModal(`${id}-${name}`, name)"
    />

    <LxButton
      v-if="selectedComponent === 'objectButton'"
      :label="texts?.addObject"
      icon="add-item"
      kind="ghost"
      @click="openObjectModal(`${id}-${name}`, name)"
    />
    <LxModal :id="`${id}-${name}`" :ref="(el) => (modalRefs[`${id}-${name}`] = el)">
      <LxForm
        :showHeader="false"
        :showFooter="false"
        :column-count="displaySchema?.properties[name]?.lx?.formColumnCount"
        kind="stripped"
      >
        <template
          v-for="(item, itemName) in displaySchema?.properties[name]?.properties"
          :key="itemName"
        >
          <LxPlaceholder v-if="componentSelect(item, itemName) === 'lxPlaceholder'" />
          <LxRow
            v-else
            :label="item?.title ? item?.title : itemName"
            :rowSpan="item?.lx?.rowSpan"
            :columnSpan="item?.lx?.columnSpan"
            :hideLabel="item?.lx?.hideLabel"
            :orientation="item?.lx?.rowOrientation"
            :inputId="item?.lx?.inputId"
            :actionDefinitions="item?.lx?.rowActionDefinitions"
            :actionGroupDefinitions="item?.lx?.rowActionGroupDefinitions"
            @actionClick="(a, b, c) => rowActionClicked(b, c, `${name}.${itemName}`, undefined)"
          >
            <FormBuilderItem
              :id="`${id}-${name}`"
              :modelValue="model[name]"
              :displaySchema="displaySchema?.properties[name]"
              :row="item"
              :name="itemName"
              :readOnly="readOnly"
              :vv="vv"
              :parentName="parentName ? `${parentName}.${name}` : name"
              :texts="texts"
              :builderOptions="null"
              @rowActionClick="(a, b, c, d) => emits('rowActionClick', a, b, c, d)"
              @emit="(a, b, c, d) => emits('emit', a, b, c, d)"
              @filterBuilderFilter="emits('filterBuilderFilter')"
            />
          </LxRow>
        </template>
      </LxForm>
    </LxModal>
  </div>
  <LxList
    v-else-if="selectedComponent === 'arrayList'"
    :id="`${id}-${name}`"
    :items="model[name]"
    :actionDefinitions="
      displaySchema?.properties[name]?.lx?.actionDefinitions || [
        { id: 'remove', name: texts?.deleteElement, icon: 'remove-item', destructive: true },
      ]
    "
    :idAttribute="displaySchema?.properties[name]?.lx?.idAttribute"
    :nameAttribute="displaySchema?.properties[name]?.lx?.nameAttribute"
    :descriptionAttribute="displaySchema?.properties[name]?.lx?.descriptionAttribute"
    :hrefAttribute="displaySchema?.properties[name]?.lx?.hrefAttribute"
    :groupAttribute="displaySchema?.properties[name]?.lx?.groupAttribute"
    :clickableAttribute="displaySchema?.properties[name]?.lx?.clickableAttribute"
    :iconAttribute="displaySchema?.properties[name]?.lx?.iconAttribute"
    :iconSetAttribute="displaySchema?.properties[name]?.lx?.iconSetAttribute"
    :tooltipAttribute="displaySchema?.properties[name]?.lx?.tooltipAttribute"
    :categoryAttribute="displaySchema?.properties[name]?.lx?.categoryAttribute"
    :childrenAttribute="displaySchema?.properties[name]?.lx?.childrenAttribute"
    :hasChildrenAttribute="displaySchema?.properties[name]?.lx?.hasChildrenAttribute"
    :selectableAttribute="displaySchema?.properties[name]?.lx?.selectableAttribute"
    :orderAttribute="displaySchema?.properties[name]?.lx?.orderAttribute"
    :hasSearch="displaySchema?.properties[name]?.lx?.hasSearch"
    :groupDefinitions="
      displaySchema?.properties[name]?.lx?.groupDefinitions
        ? lxFormatUtils.objectClone(displaySchema?.properties[name]?.lx?.groupDefinitions)
        : null
    "
    :icon="displaySchema?.properties[name]?.lx?.icon"
    :iconSet="displaySchema?.properties[name]?.lx?.iconSet"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :emptyStateIcon="displaySchema?.properties[name]?.lx?.emptyStateIcon"
    :listType="displaySchema?.properties[name]?.lx?.listType || '1'"
    :searchString="displaySchema?.properties[name]?.lx?.searchString"
    :searchSide="displaySchema?.properties[name]?.lx?.searchSide"
    :loading="displaySchema?.properties[name]?.lx?.loading"
    :busy="displaySchema?.properties[name]?.lx?.busy"
    :hideFilteredItems="displaySchema?.properties[name]?.lx?.hideFilteredItems"
    :includeUnspecifiedGroups="displaySchema?.properties[name]?.lx?.includeUnspecifiedGroups"
    :toolbarActionDefinitions="displaySchema?.properties[name]?.lx?.toolbarActionDefinitions"
    :actionsLayout="displaySchema?.properties[name]?.lx?.actionsLayout"
    :emptyStateActionDefinitions="displaySchema?.properties[name]?.lx?.emptyStateActionDefinitions"
    :showLoadMore="displaySchema?.properties[name]?.lx?.showLoadMore"
    :hasSelecting="displaySchema?.properties[name]?.lx?.hasSelecting"
    :selectionKind="displaySchema?.properties[name]?.lx?.selectionKind"
    :selectionActionDefinitions="displaySchema?.properties[name]?.lx?.selectionActionDefinitions"
    :itemsStates="displaySchema?.properties[name]?.lx?.itemsStates"
    :mode="displaySchema?.properties[name]?.lx?.mode"
    :searchMode="displaySchema?.properties[name]?.lx?.searchMode"
    :hasSkipLink="displaySchema?.properties[name]?.lx?.hasSkipLink"
    :hasVirtualization="displaySchema?.properties[name]?.lx?.hasVirtualization"
    :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
    :actionGroupDefinitions="displaySchema?.properties[name]?.lx?.actionGroupDefinitions"
    :toolbarActionGroupDefinitions="
      displaySchema?.properties[name]?.lx?.toolbarActionGroupDefinitions
    "
    :selectionActionGroupDefinitions="
      displaySchema?.properties[name]?.lx?.selectionActionGroupDefinitions
    "
    :emptyStateActionGroupDefinitions="
      displaySchema?.properties[name]?.lx?.emptyStateActionGroupDefinitions
    "
    :searchItems="displaySchema?.properties[name]?.lx?.searchItems"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    :builderOptions="builderOptions"
    @actionClick="
      (val, item) =>
        deleteArrayObject(val, item, name, displaySchema?.properties[name]?.lx?.actionDefinitions)
    "
    @toolbarActionClick="(a, b) => componentEmit('toolbarActionClick', name, a, b)"
    @emptyStateActionClick="(a, b) => componentEmit('emptyStateActionClick', name, a, b)"
    @selectionChange="(selection) => componentEmit('selectionChange', name, selection)"
    @selectionActionClick="(a, b) => componentEmit('selectionActionClick', name, a, b)"
    @loadMore="() => componentEmit('loadMore', name)"
    @update:searchString="(a) => updateSearchString(a, name)"
    @update:itemsStates="(a) => componentEmit('update:itemsStates', name, a)"
    @search="(a) => componentEmit('search', name, a)"
  >
    <template
      #customItem="item"
      v-if="displaySchema?.properties[name]?.lx?.hasCustomItems === 'default'"
    >
      <LxStack
        v-bind="getStackProps(displaySchema?.properties[name]?.lx?.stack)"
        :mode="displaySchema?.properties[name]?.lx?.stack?.mode || 'grid'"
        :builderOptions="
          props.builderOptions === null
            ? undefined
            : {
                componentStack: props.builderOptions?.componentStack,
                schemaPath: `${builderNameComputed}.stack`,
                useRegistry: props.builderOptions?.useRegistry,
              }
        "
      >
        <LxBuilderDisplayLayout
          :properties="displaySchema?.properties[name]?.items?.properties"
          :item="item"
          :row="item"
          :listPath="listModelPath"
          :nested="false"
          :useStyles="true"
          :searchString="searchString"
        />
      </LxStack>
    </template>
    <template
      #customItem="item"
      v-else-if="displaySchema?.properties[name]?.lx?.hasCustomItems === 'nested'"
    >
      <LxBuilderDisplayLayout
        :id="`${id}-${name}-${getListItemId(item, name)}`"
        :properties="displaySchema?.properties[name]?.items?.properties"
        :item="item"
        :row="item"
        :listPath="listModelPath"
        :searchString="searchString"
        :builderOptions="
          props.builderOptions === null
            ? undefined
            : {
                componentStack: [{ id: `${id}-${name}`, name: 'LxList' }],
                schemaPath: `${builderNameComputed}`,
                useRegistry: props.builderOptions?.useRegistry,
                customItemPath: 'items.properties',
              }
        "
      />
    </template>
  </LxList>
  <div v-else-if="selectedComponent === 'arrayListModal'">
    <LxList
      :items="model[name]"
      :actionDefinitions="
        displaySchema?.properties[name]?.lx?.actionDefinitions || [
          { id: 'remove', name: texts?.deleteElement, icon: 'remove-item', destructive: true },
        ]
      "
      :idAttribute="displaySchema?.properties[name]?.lx?.idAttribute"
      :nameAttribute="displaySchema?.properties[name]?.lx?.nameAttribute"
      :descriptionAttribute="displaySchema?.properties[name]?.lx?.descriptionAttribute"
      :hrefAttribute="displaySchema?.properties[name]?.lx?.hrefAttribute"
      :groupAttribute="displaySchema?.properties[name]?.lx?.groupAttribute"
      :clickableAttribute="displaySchema?.properties[name]?.lx?.nameAttribute || 'name'"
      :iconAttribute="displaySchema?.properties[name]?.lx?.iconAttribute"
      :iconSetAttribute="displaySchema?.properties[name]?.lx?.iconSetAttribute"
      :tooltipAttribute="displaySchema?.properties[name]?.lx?.tooltipAttribute"
      :categoryAttribute="displaySchema?.properties[name]?.lx?.categoryAttribute"
      :childrenAttribute="displaySchema?.properties[name]?.lx?.childrenAttribute"
      :hasChildrenAttribute="displaySchema?.properties[name]?.lx?.hasChildrenAttribute"
      :selectableAttribute="displaySchema?.properties[name]?.lx?.selectableAttribute"
      :orderAttribute="displaySchema?.properties[name]?.lx?.orderAttribute"
      :hasSearch="displaySchema?.properties[name]?.lx?.hasSearch"
      :groupDefinitions="
        displaySchema?.properties[name]?.lx?.groupDefinitions
          ? lxFormatUtils.objectClone(displaySchema?.properties[name]?.lx?.groupDefinitions)
          : null
      "
      :icon="displaySchema?.properties[name]?.lx?.icon"
      :iconSet="displaySchema?.properties[name]?.lx?.iconSet"
      :kind="displaySchema?.properties[name]?.lx?.kind"
      :emptyStateIcon="displaySchema?.properties[name]?.lx?.emptyStateIcon"
      :listType="displaySchema?.properties[name]?.lx?.listType || '1'"
      :searchString="displaySchema?.properties[name]?.lx?.searchString"
      :searchSide="displaySchema?.properties[name]?.lx?.searchSide"
      :loading="displaySchema?.properties[name]?.lx?.loading"
      :busy="displaySchema?.properties[name]?.lx?.busy"
      :hideFilteredItems="displaySchema?.properties[name]?.lx?.hideFilteredItems"
      :includeUnspecifiedGroups="
        displaySchema?.properties[name]?.lx?.includeUnspecifiedGroups ??
        displaySchema?.properties[name]?.lx?.includeUnspecifiedGroup
      "
      :toolbarActionDefinitions="displaySchema?.properties[name]?.lx?.toolbarActionDefinitions"
      :actionsLayout="displaySchema?.properties[name]?.lx?.actionsLayout"
      :emptyStateActionDefinitions="
        displaySchema?.properties[name]?.lx?.emptyStateActionDefinitions
      "
      :showLoadMore="displaySchema?.properties[name]?.lx?.showLoadMore"
      :hasSelecting="displaySchema?.properties[name]?.lx?.hasSelecting"
      :selectionKind="displaySchema?.properties[name]?.lx?.selectionKind"
      :selectionActionDefinitions="displaySchema?.properties[name]?.lx?.selectionActionDefinitions"
      :itemsStates="displaySchema?.properties[name]?.lx?.itemsStates"
      :mode="displaySchema?.properties[name]?.lx?.mode"
      :searchMode="displaySchema?.properties[name]?.lx?.searchMode"
      :hasSkipLink="displaySchema?.properties[name]?.lx?.hasSkipLink"
      :hasVirtualization="displaySchema?.properties[name]?.lx?.hasVirtualization"
      :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
      :actionGroupDefinitions="displaySchema?.properties[name]?.lx?.actionGroupDefinitions"
      :toolbarActionGroupDefinitions="
        displaySchema?.properties[name]?.lx?.toolbarActionGroupDefinitions
      "
      :selectionActionGroupDefinitions="
        displaySchema?.properties[name]?.lx?.selectionActionGroupDefinitions
      "
      :emptyStateActionGroupDefinitions="
        displaySchema?.properties[name]?.lx?.emptyStateActionGroupDefinitions
      "
      :searchItems="displaySchema?.properties[name]?.lx?.searchItems"
      :labelId="displaySchema?.properties[name]?.lx?.labelId"
      :texts="displaySchema?.properties[name]?.lx?.texts"
      @actionClick="
        (val, item) =>
          listModalAction(val, item, name, displaySchema?.properties[name]?.lx?.actionDefinitions)
      "
      @toolbarActionClick="(a, b) => componentEmit('toolbarActionClick', name, a, b)"
      @emptyStateActionClick="(a, b) => componentEmit('emptyStateActionClick', name, a, b)"
      @selectionChange="(selection) => componentEmit('selectionChange', name, selection)"
      @selectionActionClick="(a, b) => componentEmit('selectionActionClick', name, a, b)"
      @loadMore="() => componentEmit('loadMore', name)"
      @update:searchString="(a) => updateSearchString(a, name)"
      @update:itemsStates="(a) => componentEmit('update:itemsStates', name, a)"
      @search="(a) => componentEmit('search', name, a)"
    >
      <template #toolbar>
        <LxButton
          v-if="!displaySchema?.properties[name]?.lx?.hideAddButton"
          icon="add-item"
          :label="texts?.addElement"
          kind="ghost"
          @click="addArrayObject(name)"
        />
      </template>
      <template
        #customItem="item"
        v-if="displaySchema?.properties[name]?.lx?.hasCustomItems === 'default'"
      >
        <LxStack
          v-bind="getStackProps(displaySchema?.properties[name]?.lx?.stack)"
          :mode="displaySchema?.properties[name]?.lx?.stack?.mode || 'grid'"
        >
          <LxBuilderDisplayLayout
            :properties="displaySchema?.properties[name]?.items?.properties"
            :item="item"
            :nested="false"
            :useStyles="true"
            :searchString="searchString"
          />
        </LxStack>
      </template>
      <template
        #customItem="item"
        v-else-if="displaySchema?.properties[name]?.lx?.hasCustomItems === 'nested'"
      >
        <LxBuilderDisplayLayout
          :properties="displaySchema?.properties[name]?.items?.properties"
          :item="item"
          :searchString="searchString"
        />
      </template>
    </LxList>
    <LxModal
      :ref="(el) => (modalRefs[`${id}-${name}`] = el)"
      :actionDefinitions="getActions"
      @close="newObject = false"
      @actionClick="handleModalActionClick($event, name)"
    >
      <LxForm
        :showHeader="false"
        :showFooter="false"
        :column-count="displaySchema?.properties[name]?.lx?.formColumnCount"
        kind="stripped"
      >
        <template
          v-for="(itemValue, itemName) in displaySchema?.properties[name]?.items?.properties"
          :key="itemName"
        >
          <LxPlaceholder v-if="componentSelect(itemValue, itemName) === 'lxPlaceholder'" />
          <LxRow
            v-else
            :label="itemValue?.title ? itemValue?.title : itemName"
            :rowSpan="itemValue?.lx?.rowSpan"
            :columnSpan="itemValue?.lx?.columnSpan"
            :hideLabel="itemValue?.lx?.hideLabel"
            :orientation="itemValue?.lx?.rowOrientation"
            :inputId="itemValue?.lx?.inputId"
            :actionDefinitions="itemValue?.lx?.rowActionDefinitions"
            :actionGroupDefinitions="itemValue?.lx?.rowActionGroupDefinitions"
            @actionClick="(a, b, c) => rowActionClicked(b, c, `${name}.${itemName}`, undefined)"
          >
            <FormBuilderItem
              :id="`${id}-${name}`"
              :modelValue="arrayModelValue[`${id}-${name}`]"
              :displaySchema="displaySchema?.properties[name]?.items"
              :row="itemValue"
              :name="itemName"
              :readOnly="readOnly"
              :vv="vv"
              :parentName="parentName ? `${parentName}.${name}` : name"
              :texts="texts"
              :builderOptions="null"
              @rowActionClick="(a, b, c, d) => emits('rowActionClick', a, b, c, d)"
              @emit="(a, b, c, d) => emits('emit', a, b, c, d)"
              @filterBuilderFilter="emits('filterBuilderFilter')"
            />
          </LxRow>
        </template>
      </LxForm>
    </LxModal>
  </div>
  <LxDataGrid
    v-else-if="selectedComponent === 'arrayTable'"
    :items="model[name]"
    :label="displaySchema?.properties[name]?.lx?.label"
    :description="displaySchema?.properties[name]?.lx?.description"
    :idAttribute="displaySchema?.properties[name]?.lx?.idAttribute"
    :columnDefinitions="
      getColumnDefinitions(
        displaySchema?.properties[name]?.items?.properties,
        displaySchema?.properties[name]?.lx?.columnDefinitions
      )
    "
    :scrollable="getDataGridScrollable(displaySchema, name)"
    :loading="displaySchema?.properties[name]?.lx?.loading"
    :busy="displaySchema?.properties[name]?.lx?.busy"
    :skeletonRowCount="displaySchema?.properties[name]?.lx?.skeletonRowCount"
    :showHeader="displaySchema?.properties[name]?.lx?.showHeader"
    :showToolbar="displaySchema?.properties[name]?.lx?.showToolbar ?? true"
    :showItemsCountSelector="displaySchema?.properties[name]?.lx?.showItemsCountSelector"
    :pageCurrent="displaySchema?.properties[name]?.lx?.pageCurrent"
    :clickableRole="displaySchema?.properties[name]?.lx?.clickableRole"
    :actionAdditionalParameter="displaySchema?.properties[name]?.lx?.actionAdditionalParameter"
    :showStatusbar="displaySchema?.properties[name]?.lx?.showStatusbar"
    :showAllColumns="displaySchema?.properties[name]?.lx?.showAllColumns"
    :hasSorting="displaySchema?.properties[name]?.lx?.hasSorting"
    :sortingIgnoreEmpty="displaySchema?.properties[name]?.lx?.sortingIgnoreEmpty"
    :itemsPerPage="displaySchema?.properties[name]?.lx?.itemsPerPage"
    :itemsTotal="displaySchema?.properties[name]?.lx?.itemsTotal"
    :sortingMode="displaySchema?.properties[name]?.lx?.sortingMode"
    :actionDefinitions="displaySchema?.properties[name]?.lx?.actionDefinitions"
    :defaultActionName="displaySchema?.properties[name]?.lx?.defaultActionName"
    :toolbarActionDefinitions="displaySchema?.properties[name]?.lx?.toolbarActionDefinitions"
    :selectionActionDefinitions="displaySchema?.properties[name]?.lx?.selectionActionDefinitions"
    :hasVirtualization="displaySchema?.properties[name]?.lx?.hasVirtualization"
    :stickyHeader="displaySchema?.properties[name]?.lx?.stickyHeader"
    :hasPaging="displaySchema?.properties[name]?.lx?.hasPaging"
    :hasSelecting="displaySchema?.properties[name]?.lx?.hasSelecting"
    :selectionKind="displaySchema?.properties[name]?.lx?.selectionKind"
    :sortingSide="displaySchema?.properties[name]?.lx?.sortingSide"
    :emptyStateActionDefinitions="displaySchema?.properties[name]?.lx?.emptyStateActionDefinitions"
    :emptyStateIcon="displaySchema?.properties[name]?.lx?.emptyStateIcon"
    :hasSearch="displaySchema?.properties[name]?.lx?.hasSearch"
    :searchMode="displaySchema?.properties[name]?.lx?.searchMode"
    :searchString="displaySchema?.properties[name]?.lx?.searchString"
    :locale="displaySchema?.properties[name]?.lx?.locale"
    :fullBleed="displaySchema?.properties[name]?.lx?.fullBleed"
    :badgeDefinitions="displaySchema?.properties[name]?.lx?.badgeDefinitions"
    :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
    :categoryAttribute="displaySchema?.properties[name]?.lx?.categoryAttribute"
    :selectableAttribute="displaySchema?.properties[name]?.lx?.selectableAttribute"
    :actionGroupDefinitions="displaySchema?.properties[name]?.lx?.actionGroupDefinitions"
    :toolbarActionGroupDefinitions="
      displaySchema?.properties[name]?.lx?.toolbarActionGroupDefinitions
    "
    :selectionActionGroupDefinitions="
      displaySchema?.properties[name]?.lx?.selectionActionGroupDefinitions
    "
    :emptyStateActionGroupDefinitions="
      displaySchema?.properties[name]?.lx?.emptyStateActionGroupDefinitions
    "
    :searchItems="displaySchema?.properties[name]?.lx?.searchItems"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    :builderOptions="builderOptions"
    @actionClick="(val, item, _) => componentEmit('actionClick', name, val, item)"
    @toolbarActionClick="(val) => componentEmit('toolbarActionClick', name, val)"
    @selectionActionClick="(val, items) => componentEmit('selectionActionClick', name, val, items)"
    @update:searchString="(val) => updateSearchString(val, name)"
    @search="(val) => componentEmit('search', name, val)"
    @selectPage="(val) => componentEmit('selectPage', name, val)"
    @sortingChange="(val) => componentEmit('sortingChange', name, val)"
    @selectionChange="(val) => componentEmit('selectionChange', name, val)"
    @itemsPerPageChange="(val) => componentEmit('itemsPerPageChange', name, val)"
    @emptyStateActionClick="(val) => componentEmit('emptyStateActionClick', name, val)"
  />
  <div v-else-if="selectedComponent === 'arrayTableModal'">
    <LxDataGrid
      :items="model[name]"
      :label="displaySchema?.properties[name]?.lx?.label"
      :description="displaySchema?.properties[name]?.lx?.description"
      :idAttribute="displaySchema?.properties[name]?.lx?.idAttribute"
      :columnDefinitions="
        getColumnDefinitions(
          displaySchema?.properties[name]?.items?.properties,
          displaySchema?.properties[name]?.lx?.columnDefinitions
        )
      "
      :scrollable="getDataGridScrollable(displaySchema, name)"
      :loading="displaySchema?.properties[name]?.lx?.loading"
      :busy="displaySchema?.properties[name]?.lx?.busy"
      :skeletonRowCount="displaySchema?.properties[name]?.lx?.skeletonRowCount"
      :showHeader="displaySchema?.properties[name]?.lx?.showHeader"
      :showToolbar="displaySchema?.properties[name]?.lx?.showToolbar ?? true"
      :showItemsCountSelector="displaySchema?.properties[name]?.lx?.showItemsCountSelector"
      :pageCurrent="displaySchema?.properties[name]?.lx?.pageCurrent"
      :clickableRole="displaySchema?.properties[name]?.lx?.clickableRole"
      :actionAdditionalParameter="displaySchema?.properties[name]?.lx?.actionAdditionalParameter"
      :showStatusbar="displaySchema?.properties[name]?.lx?.showStatusbar"
      :showAllColumns="displaySchema?.properties[name]?.lx?.showAllColumns"
      :hasSorting="displaySchema?.properties[name]?.lx?.hasSorting"
      :sortingIgnoreEmpty="displaySchema?.properties[name]?.lx?.sortingIgnoreEmpty"
      :itemsPerPage="displaySchema?.properties[name]?.lx?.itemsPerPage"
      :itemsTotal="displaySchema?.properties[name]?.lx?.itemsTotal"
      :sortingMode="displaySchema?.properties[name]?.lx?.sortingMode"
      :actionDefinitions="
        displaySchema?.properties[name]?.lx?.actionDefinitions || [
          { id: 'open', name: texts?.addElement, icon: 'open' },
          { id: 'remove', name: texts?.deleteElement, icon: 'remove-item', destructive: true },
        ]
      "
      :defaultActionName="displaySchema?.properties[name]?.lx?.defaultActionName || 'open'"
      :toolbarActionDefinitions="displaySchema?.properties[name]?.lx?.toolbarActionDefinitions"
      :selectionActionDefinitions="displaySchema?.properties[name]?.lx?.selectionActionDefinitions"
      :hasVirtualization="displaySchema?.properties[name]?.lx?.hasVirtualization"
      :stickyHeader="displaySchema?.properties[name]?.lx?.stickyHeader"
      :hasPaging="displaySchema?.properties[name]?.lx?.hasPaging"
      :hasSelecting="displaySchema?.properties[name]?.lx?.hasSelecting"
      :selectionKind="displaySchema?.properties[name]?.lx?.selectionKind"
      :sortingSide="displaySchema?.properties[name]?.lx?.sortingSide"
      :emptyStateActionDefinitions="
        displaySchema?.properties[name]?.lx?.emptyStateActionDefinitions
      "
      :emptyStateIcon="displaySchema?.properties[name]?.lx?.emptyStateIcon"
      :hasSearch="displaySchema?.properties[name]?.lx?.hasSearch"
      :searchMode="displaySchema?.properties[name]?.lx?.searchMode"
      :searchString="displaySchema?.properties[name]?.lx?.searchString"
      :locale="displaySchema?.properties[name]?.lx?.locale"
      :fullBleed="displaySchema?.properties[name]?.lx?.fullBleed"
      :badgeDefinitions="displaySchema?.properties[name]?.lx?.badgeDefinitions"
      :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
      :categoryAttribute="displaySchema?.properties[name]?.lx?.categoryAttribute"
      :selectableAttribute="displaySchema?.properties[name]?.lx?.selectableAttribute"
      :actionGroupDefinitions="displaySchema?.properties[name]?.lx?.actionGroupDefinitions"
      :toolbarActionGroupDefinitions="
        displaySchema?.properties[name]?.lx?.toolbarActionGroupDefinitions
      "
      :selectionActionGroupDefinitions="
        displaySchema?.properties[name]?.lx?.selectionActionGroupDefinitions
      "
      :emptyStateActionGroupDefinitions="
        displaySchema?.properties[name]?.lx?.emptyStateActionGroupDefinitions
      "
      :searchItems="displaySchema?.properties[name]?.lx?.searchItems"
      :texts="displaySchema?.properties[name]?.lx?.texts"
      @actionClick="
        (val, item, additional) =>
          dataGridActions(
            val,
            item,
            additional,
            name,
            displaySchema?.properties[name]?.lx?.actionDefinitions
          )
      "
      @toolbarActionClick="(val) => componentEmit('toolbarActionClick', name, val)"
      @selectionActionClick="
        (val, items) => componentEmit('selectionActionClick', name, val, items)
      "
      @update:searchString="(val) => updateSearchString(val, name)"
      @search="(val) => componentEmit('search', name, val)"
      @selectPage="(val) => componentEmit('selectPage', name, val)"
      @sortingChange="(val) => componentEmit('sortingChange', name, val)"
      @selectionChange="(val) => componentEmit('selectionChange', name, val)"
      @itemsPerPageChange="(val) => componentEmit('itemsPerPageChange', name, val)"
      @emptyStateActionClick="(val) => componentEmit('emptyStateActionClick', name, val)"
    >
      <template #toolbar>
        <LxButton
          v-if="!displaySchema?.properties[name]?.lx?.hideAddButton"
          icon="add-item"
          :label="texts?.addElement"
          kind="ghost"
          @click="addArrayObject(name)"
        />
      </template>
    </LxDataGrid>
    <LxModal
      :ref="(el) => (modalRefs[`${id}-${name}`] = el)"
      :actionDefinitions="getActions"
      @close="newObject = false"
      @actionClick="handleModalActionClick($event, name)"
    >
      <LxForm
        :showHeader="false"
        :showFooter="false"
        :column-count="displaySchema?.properties[name]?.lx?.formColumnCount"
        kind="stripped"
      >
        <template
          v-for="(itemValue, itemName) in displaySchema?.properties[name]?.items?.properties"
          :key="itemName"
        >
          <LxPlaceholder v-if="componentSelect(itemValue, itemName) === 'lxPlaceholder'" />
          <LxRow
            v-else
            :label="itemValue?.title ? itemValue?.title : itemName"
            :rowSpan="itemValue?.lx?.rowSpan"
            :columnSpan="itemValue?.lx?.columnSpan"
            :hideLabel="itemValue?.lx?.hideLabel"
            :orientation="itemValue?.lx?.rowOrientation"
            :inputId="itemValue?.lx?.inputId"
            :action-definitions="itemValue?.lx?.rowActionDefinitions"
            :actionGroupDefinitions="itemValue?.lx?.rowActionGroupDefinitions"
            @action-click="(a, b, c) => rowActionClicked(b, c, `${name}.${itemName}`, undefined)"
          >
            <FormBuilderItem
              :id="`${id}-${name}`"
              :modelValue="arrayModelValue[`${id}-${name}`]"
              :displaySchema="displaySchema?.properties[name]?.items"
              :row="itemValue"
              :name="itemName"
              :readOnly="readOnly"
              :vv="vv"
              :parentName="parentName ? `${parentName}.${name}` : name"
              :texts="texts"
              :builderOptions="null"
              @rowActionClick="(a, b, c, d) => emits('rowActionClick', a, b, c, d)"
              @emit="(a, b, c, d) => emits('emit', a, b, c, d)"
              @filterBuilderFilter="emits('filterBuilderFilter')"
            />
          </LxRow>
        </template>
      </LxForm>
    </LxModal>
  </div>
  <LxAppendableListSimple
    v-else-if="selectedComponent === 'smallAppendableList'"
    v-model="model[name]"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :columnCount="displaySchema?.properties[name]?.lx?.columnCount"
    :kind="displaySchema?.properties[name]?.lx?.kind || 'compact'"
    :requiredMode="displaySchema?.properties[name]?.lx?.requiredMode"
    :canAddItems="displaySchema?.properties[name]?.lx?.canAddItems"
    :texts="displaySchema?.properties[name]?.lx?.texts"
  >
    <template #customItem="{ index }">
      <LxPlaceholder
        v-if="componentSelect(row?.items, name) === 'lxPlaceholder'"
        class="lx-placeholder"
      />
      <LxRow
        v-else
        :hideLabel="true"
        :rowSpan="row?.items?.lx?.rowSpan"
        :columnSpan="row?.items?.lx?.columnSpan"
        :actionDefinitions="row?.items?.lx?.rowActionDefinitions"
        @actionClick="(a, b, c) => rowActionClicked(b, c, name, index)"
      >
        <LxTextInput
          v-if="componentSelect(row?.items, name) === 'textInputDefault'"
          :mask="stringNumberMask(row?.items?.lx?.mask, row?.items?.type)"
          :maxlength="row?.items?.maxLength"
          :kind="row?.items?.lx?.kind"
          :tooltip="row?.items?.lx?.tooltip"
          :scale="row?.items?.lx?.scale"
          :disabled="row?.items?.lx?.disabled"
          :uppercase="row?.items?.lx?.uppercase"
          :convert-to-string="row?.items?.lx?.convertToString"
          :placeholder="examplesValue(row?.items)"
          :signed="row?.items?.lx?.signed"
          :readOnly="isReadOnly(row?.items)"
          :custom-mask-value="row?.items?.lx?.customMaskValue"
          :autocomplete="row?.items?.lx?.autocomplete"
          :options="row?.items?.lx?.options"
          :helperText="row?.items?.lx?.helperText"
          :helperTextKind="row?.items?.lx?.helperTextKind"
          :texts="row?.items?.lx?.texts"
          v-model="model[name][index]"
          :required="row?.items?.lx?.required"
          :labelId="row?.items?.lx?.labelId"
        />
        <LxTextInput
          v-else-if="componentSelect(row?.items, name) === 'textInputInteger'"
          mask="integer"
          :maxlength="row?.items?.maxLength"
          :kind="row?.items?.lx?.kind"
          :tooltip="row?.items?.lx?.tooltip"
          :scale="row?.items?.lx?.scale"
          :disabled="row?.items?.lx?.disabled"
          :uppercase="row?.items?.lx?.uppercase"
          :convert-to-string="row?.items?.lx?.convertToString"
          :placeholder="examplesValue(row?.items)"
          :signed="row?.items?.lx?.signed"
          :readOnly="isReadOnly(row?.items)"
          :helperText="row?.items?.lx?.helperText"
          :helperTextKind="row?.items?.lx?.helperTextKind"
          :texts="row?.items?.lx?.texts"
          v-model="model[name][index]"
          :required="row?.items?.lx?.required"
          :labelId="row?.items?.lx?.labelId"
          :autocomplete="row?.items?.lx?.autocomplete"
          :customMaskValue="row?.items?.lx?.customMaskValue"
          :options="row?.items?.lx?.options"
        />
        <LxToggle
          v-else-if="componentSelect(row?.items, name) === 'toggle'"
          :size="row?.items?.lx?.size"
          :disabled="row?.items?.lx?.disabled"
          :tooltip="row?.items?.lx?.tooltip"
          :helperText="row?.items?.lx?.helperText"
          :helperTextKind="row?.items?.lx?.helperTextKind"
          :readOnly="isReadOnly(row?.items)"
          :texts="row?.items?.lx?.texts"
          v-model="model[name][index]"
          :label="row?.items?.lx?.label"
          :role="row?.items?.lx?.role"
          :required="row?.items?.lx?.required"
          :labelId="row?.items?.lx?.labelId"
        >
          <template #on>
            <span v-if="row?.items?.lx?.labelOn">{{ row?.items?.lx?.labelOn }}</span>
            <span v-else>Jā</span>
          </template>
          <template #off>
            <span v-if="row?.items?.lx?.labelOff">{{ row?.items?.lx?.labelOff }}</span>
            <span v-else>Nē</span>
          </template>
          <template #indeterminate>
            <span v-if="row?.items?.lx?.labelIndeterminate">
              {{ row?.items?.lx?.labelIndeterminate }}
            </span>
            <span v-else-if="isReadOnly(row?.items)">
              <p class="lx-data">—</p>
            </span>
            <span v-else>—</span>
          </template>
        </LxToggle>
        <LxDateTimePicker
          v-else-if="componentSelect(row?.items, name) === 'dateTimePicker'"
          :kind="row?.items?.format"
          :tooltip="row?.items?.lx?.tooltip"
          :placeholder="examplesValue(row?.items)"
          :min-date="row?.items?.lx?.minDate"
          :max-date="row?.items?.lx?.maxDate"
          :disabled="row?.items?.lx?.disabled"
          :time-adjust="row?.items?.lx?.timeAdjust"
          :clear-if-not-exact="row?.items?.lx?.clearIfNotExact"
          :locale="row?.items?.lx?.locale"
          :special-dates="row?.items?.lx?.specialDates"
          :dictionary="row?.items?.lx?.dictionary"
          :cadenceOfMinutes="row?.items?.lx?.cadenceOfMinutes"
          :cadenceOfSeconds="row?.items?.lx?.cadenceOfSeconds"
          :variant="row?.items?.lx?.variant"
          :helperText="row?.items?.lx?.helperText"
          :helperTextKind="row?.items?.lx?.helperTextKind"
          :texts="row?.items?.lx?.texts"
          :readOnly="isReadOnly(row?.items)"
          v-model="model[name][index]"
          :required="row?.items?.lx?.required"
          :labelId="row?.items?.lx?.labelId"
        />
      </LxRow>
    </template>
  </LxAppendableListSimple>

  <LxAutoComplete
    v-else-if="selectedComponent === 'autoComplete'"
    :id="`${id}-${name}`"
    :items="displaySchema?.properties[name]?.lx?.items"
    :idAttribute="displaySchema?.properties[name]?.lx?.idAttribute"
    :nameAttribute="displaySchema?.properties[name]?.lx?.nameAttribute"
    :iconAttribute="displaySchema?.properties[name]?.lx?.iconAttribute"
    :groupId="displaySchema?.properties[name]?.lx?.groupId"
    :queryMinLength="displaySchema?.properties[name]?.lx?.queryMinLength"
    :queryMaxLength="displaySchema?.properties[name]?.lx?.queryMaxLength"
    :queryDebounce="displaySchema?.properties[name]?.lx?.queryDebounce"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :tooltipAttribute="displaySchema?.properties[name]?.lx?.tooltipAttribute"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :invalid="isInvalid"
    :invalidationMessage="invalidMessage"
    :loading="displaySchema?.properties[name]?.lx?.loading"
    :hasDetails="displaySchema?.properties[name]?.lx?.hasDetails"
    :selectionKind="displaySchema?.properties[name]?.type === 'array' ? 'multiple' : 'single'"
    :tabindex="displaySchema?.properties[name]?.lx?.tabindex"
    :valueSeparator="displaySchema?.properties[name]?.lx?.valueSeparator"
    :detailMode="displaySchema?.properties[name]?.lx?.detailMode"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :searchTrigger="displaySchema?.properties[name]?.lx?.searchTrigger"
    :enterKeyHint="displaySchema?.properties[name]?.lx?.enterKeyHint"
    :required="displaySchema?.properties[name]?.lx?.required"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :hasSelectAll="displaySchema?.properties[name]?.lx?.hasSelectAll"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    :searchAttributes="displaySchema?.properties[name]?.lx?.searchAttributes"
    :enableAdditionalText="displaySchema?.properties[name]?.lx?.enableAdditionalText"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :searchString="displaySchema?.properties[name]?.lx?.searchString"
    :inputMask="displaySchema?.properties[name]?.lx?.inputMask"
    :inputMode="displaySchema?.properties[name]?.lx?.inputMode"
    :modelValue="model[name]"
    :builderOptions="builderOptions"
    @update:modelValue="
      model[name] = toAutoCompleteIds($event, displaySchema?.properties[name]?.lx?.idAttribute)
    "
    @openDetails="(a) => componentEmit('openDetails', name, a)"
    @update:searchString="(a) => updateSearchString(a, name)"
    v-on="
      displaySchema?.properties[name]?.lx?.onSearch
        ? { search: (query) => componentEmit('search', name, query) }
        : {}
    "
  />
  <LxButton
    v-else-if="selectedComponent === 'button'"
    :id="`${id}-${name}`"
    :label="model[name]?.label || model[name] || displaySchema?.properties[name]?.lx?.label"
    :title="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.title
        : displaySchema?.properties[name]?.lx?.title
    "
    :busyTooltip="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.busyTooltip
        : displaySchema?.properties[name]?.lx?.busyTooltip
    "
    :icon="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.icon
        : displaySchema?.properties[name]?.lx?.icon
    "
    :iconSet="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.iconSet
        : displaySchema?.properties[name]?.lx?.iconSet
    "
    :iconVariant="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.iconVariant
        : displaySchema?.properties[name]?.lx?.iconVariant
    "
    :kind="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.kind
        : displaySchema?.properties[name]?.lx?.kind
    "
    :variant="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.variant
        : displaySchema?.properties[name]?.lx?.variant
    "
    :size="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.size
        : displaySchema?.properties[name]?.lx?.size
    "
    :destructive="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.destructive
        : displaySchema?.properties[name]?.lx?.destructive
    "
    :href="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.href
        : displaySchema?.properties[name]?.lx?.href
    "
    :disabled="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.disabled
        : displaySchema?.properties[name]?.lx?.disabled
    "
    :loading="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.loading
        : displaySchema?.properties[name]?.lx?.loading
    "
    :busy="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.busy
        : displaySchema?.properties[name]?.lx?.busy
    "
    :badge="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.badge
        : displaySchema?.properties[name]?.lx?.badge
    "
    :badgeIcon="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.badgeIcon
        : displaySchema?.properties[name]?.lx?.badgeIcon
    "
    :badgeType="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.badgeType
        : displaySchema?.properties[name]?.lx?.badgeType
    "
    :badgeTitle="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.badgeTitle
        : displaySchema?.properties[name]?.lx?.badgeTitle
    "
    :active="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.active
        : displaySchema?.properties[name]?.lx?.active
    "
    :tabindex="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.tabindex
        : displaySchema?.properties[name]?.lx?.tabindex
    "
    :customClass="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.customClass
        : displaySchema?.properties[name]?.lx?.customClass
    "
    :openInNewTab="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.openInNewTab
        : displaySchema?.properties[name]?.lx?.openInNewTab
    "
    @click="(_, b) => componentEmit('click', name, b)"
  />
  <LxCamera
    v-else-if="selectedComponent === 'camera'"
    :id="`${id}-${name}`"
    :cameraSwitcherMode="displaySchema?.properties[name]?.lx?.cameraSwitcherMode"
    :hasFlashlightToggle="displaySchema?.properties[name]?.lx?.hasFlashlightToggle"
    :imageSize="displaySchema?.properties[name]?.lx?.imageSize"
    :preferencesId="displaySchema?.properties[name]?.lx?.preferencesId"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :actionDefinitions="displaySchema?.properties[name]?.lx?.actionDefinitions"
    :actionGroupDefinitions="displaySchema?.properties[name]?.lx?.actionGroupDefinitions"
    :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @actionClick="(a, b) => componentEmit('actionClick', name, a, b)"
  />
  <LxCheckbox
    v-else-if="selectedComponent === 'checkbox'"
    :id="`${id}-${name}`"
    :groupId="displaySchema?.properties[name]?.lx?.groupId"
    :label="displaySchema?.properties[name]?.lx?.label"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :value="displaySchema?.properties[name]?.lx?.value"
    :tabindex="displaySchema?.properties[name]?.lx?.tabindex"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @click="() => componentEmit('click', name)"
  />
  <LxContentSwitcher
    v-else-if="selectedComponent === 'contentSwitcher'"
    :id="`${id}-${name}`"
    :items="displaySchema?.properties[name]?.lx?.items"
    :idAttribute="displaySchema?.properties[name]?.lx?.idAttribute"
    :nameAttribute="displaySchema?.properties[name]?.lx?.nameAttribute"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :icon="displaySchema?.properties[name]?.lx?.icon"
    :iconSet="displaySchema?.properties[name]?.lx?.iconSet"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    v-model="model[name]"
    :builderOptions="builderOptions"
  />
  <LxDataVisualizer
    v-else-if="selectedComponent === 'dataVisualizer'"
    :id="`${id}-${name}`"
    :kind="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.kind
        : displaySchema?.properties[name]?.lx?.kind
    "
    :items="model?.[name]?.items || model?.[name] || displaySchema?.properties[name]?.lx?.items"
    :thresholds="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.thresholds
        : displaySchema?.properties[name]?.lx?.thresholds
    "
    :showValues="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.showValues
        : displaySchema?.properties[name]?.lx?.showValues
    "
    :idAttribute="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.idAttribute
        : displaySchema?.properties[name]?.lx?.idAttribute
    "
    :nameAttribute="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.nameAttribute
        : displaySchema?.properties[name]?.lx?.nameAttribute
    "
    :colorAttribute="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.colorAttribute
        : displaySchema?.properties[name]?.lx?.colorAttribute
    "
    :valueAttribute="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.valueAttribute
        : displaySchema?.properties[name]?.lx?.valueAttribute
    "
    :showLegend="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.showLegend
        : displaySchema?.properties[name]?.lx?.showLegend
    "
    :targets="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.targets
        : displaySchema?.properties[name]?.lx?.targets
    "
    :maxValue="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.maxValue
        : displaySchema?.properties[name]?.lx?.maxValue
    "
    :mode="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.mode
        : displaySchema?.properties[name]?.lx?.mode
    "
    :texts="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.texts
        : displaySchema?.properties[name]?.lx?.texts
    "
    @click="(a) => componentEmit('click', name, a)"
  />
  <LxDateTimeRange
    v-else-if="selectedComponent === 'dateTimeRange' && model[name]"
    :id="`${id}-${name}`"
    v-model:startDate="model[name].startDate"
    v-model:endDate="model[name].endDate"
    :kind="displaySchema?.properties[name]?.format"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :minDate="displaySchema?.properties[name]?.lx?.minDate"
    :maxDate="displaySchema?.properties[name]?.lx?.maxDate"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :timeAdjust="displaySchema?.properties[name]?.lx?.timeAdjust"
    :locale="displaySchema?.properties[name]?.lx?.locale"
    :rangeMonth="displaySchema?.properties[name]?.lx?.rangeMonth"
    :required="displaySchema?.properties[name]?.lx?.required"
    :clearIfNotExact="displaySchema?.properties[name]?.lx?.clearIfNotExact"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    :builderOptions="builderOptions"
    @outOfRange:startDate="(x) => componentEmit('outOfRange:startDate', name, x)"
    @outOfRange:endDate="(x) => componentEmit('outOfRange:endDate', name, x)"
    @outOfRange="(x) => componentEmit('outOfRange', name, x)"
  />
  <LxDropDownMenu
    v-else-if="selectedComponent === 'dropDownMenu'"
    :placement="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.placement
        : displaySchema?.properties[name]?.lx?.placement
    "
    :disabled="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.disabled
        : displaySchema?.properties[name]?.lx?.disabled
    "
    :triggerClick="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.triggerClick
        : displaySchema?.properties[name]?.lx?.triggerClick
    "
    :offsetSkid="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.offsetSkid
        : displaySchema?.properties[name]?.lx?.offsetSkid
    "
    :actionDefinitions="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.actionDefinitions
        : displaySchema?.properties[name]?.lx?.actionDefinitions
    "
    :actionGroupDefinitions="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.actionGroupDefinitions
        : displaySchema?.properties[name]?.lx?.actionGroupDefinitions
    "
    @actionClick="(a, b) => componentEmit('actionClick', name, a, b)"
  >
    <LxButton
      :id="`${id}-${name}`"
      :label="model[name]?.label || model[name] || displaySchema?.properties[name]?.lx?.label"
      :title="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.title
          : displaySchema?.properties[name]?.lx?.title
      "
      :busyTooltip="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.busyTooltip
          : displaySchema?.properties[name]?.lx?.busyTooltip
      "
      :icon="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.icon
          : displaySchema?.properties[name]?.lx?.icon
      "
      :iconSet="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.iconSet
          : displaySchema?.properties[name]?.lx?.iconSet
      "
      :iconVariant="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.iconVariant
          : displaySchema?.properties[name]?.lx?.iconVariant
      "
      :kind="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.kind
          : displaySchema?.properties[name]?.lx?.kind
      "
      :variant="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.variant
          : displaySchema?.properties[name]?.lx?.variant
      "
      :size="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.size
          : displaySchema?.properties[name]?.lx?.size
      "
      :destructive="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.destructive
          : displaySchema?.properties[name]?.lx?.destructive
      "
      :href="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.href
          : displaySchema?.properties[name]?.lx?.href
      "
      :disabled="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.disabled
          : displaySchema?.properties[name]?.lx?.disabled
      "
      :loading="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.loading
          : displaySchema?.properties[name]?.lx?.loading
      "
      :busy="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.busy
          : displaySchema?.properties[name]?.lx?.busy
      "
      :badge="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.badge
          : displaySchema?.properties[name]?.lx?.badge
      "
      :badgeType="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.badgeType
          : displaySchema?.properties[name]?.lx?.badgeType
      "
      :active="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.active
          : displaySchema?.properties[name]?.lx?.active
      "
      :tabindex="-1"
      :customClass="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.customClass
          : displaySchema?.properties[name]?.lx?.customClass
      "
      :openInNewTab="
        displaySchema?.properties[name]?.type === 'object'
          ? model[name]?.openInNewTab
          : displaySchema?.properties[name]?.lx?.openInNewTab
      "
    />
    <template #panel>
      <LxButton
        v-for="(item, index) in displaySchema?.properties[name]?.lx?.items"
        :key="index"
        :label="item?.label"
        :title="item?.title"
        :busyTooltip="item?.busyTooltip"
        :icon="item?.icon"
        :iconSet="item?.iconSet"
        :iconVariant="item?.iconVariant"
        :kind="item?.kind"
        :variant="item?.variant"
        :size="item?.size"
        :destructive="item?.destructive"
        :href="item?.href"
        :disabled="item?.disabled"
        :loading="item?.loading"
        :busy="item?.busy"
        :badge="item?.badge"
        :badgeType="item?.badgeType"
        :active="item?.active"
        :tabindex="item?.tabindex"
        :customClass="item?.customClass"
        :openInNewTab="item?.openInNewTab"
        @click="() => componentEmit('click', `${name}.${index}`, item?.id || item?.label)"
      />
    </template>
  </LxDropDownMenu>

  <LxFileUploader
    v-else-if="selectedComponent === 'file'"
    :id="`${id}-${name}`"
    :selectionKind="displaySchema?.properties[name]?.lx?.selectionKind"
    :mode="displaySchema?.properties[name]?.lx?.mode"
    :maxlength="displaySchema?.properties[name]?.maxLength"
    :draggable="displaySchema?.properties[name]?.lx?.draggable"
    :dataType="displaySchema?.properties[name]?.lx?.dataType"
    :hasSearch="displaySchema?.properties[name]?.lx?.hasSearch"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :loading="displaySchema?.properties[name]?.lx?.loading"
    :busy="displaySchema?.properties[name]?.lx?.busy"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :allowedFileExtensions="displaySchema?.properties[name]?.lx?.allowedFileExtensions"
    :maxFileSize="displaySchema?.properties[name]?.lx?.maxFileSize"
    :hasDownloadButton="displaySchema?.properties[name]?.lx?.hasDownloadButton"
    :showMeta="displaySchema?.properties[name]?.lx?.showMeta"
    :maxSizeForMeta="displaySchema?.properties[name]?.lx?.maxSizeForMeta"
    :hasCamera="displaySchema?.properties[name]?.lx?.hasCamera"
    :cameraSwitcherMode="displaySchema?.properties[name]?.lx?.cameraSwitcherMode"
    :hasFlashlightToggle="displaySchema?.properties[name]?.lx?.hasFlashlightToggle"
    :itemsStates="displaySchema?.properties[name]?.lx?.itemsStates"
    :imageSize="displaySchema?.properties[name]?.lx?.imageSize"
    :preferencesId="displaySchema?.properties[name]?.lx?.preferencesId"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @onError="(a, b) => componentEmit('onError', name, a, b)"
    @downloadFile="(a) => componentEmit('downloadFile', name, a)"
    @update:itemsStates="(a) => componentEmit('update:itemsStates', name, a)"
  />
  <LxFileViewer
    v-else-if="selectedComponent === 'fileViewer'"
    :id="`${id}-${name}`"
    :scrollable="displaySchema?.properties[name]?.lx?.scrollable"
    :width="displaySchema?.properties[name]?.lx?.width"
    :height="displaySchema?.properties[name]?.lx?.height"
    :fileName="displaySchema?.properties[name]?.lx?.fileName"
    :showPrintButton="displaySchema?.properties[name]?.lx?.showPrintButton"
    :showFullScreenButton="displaySchema?.properties[name]?.lx?.showFullScreenButton"
    :primaryDownloadButton="displaySchema?.properties[name]?.lx?.primaryDownloadButton"
    :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
    :zoom="displaySchema?.properties[name]?.lx?.zoom"
    :downloadType="displaySchema?.properties[name]?.lx?.downloadType"
    :preloadLibs="displaySchema?.properties[name]?.lx?.preloadLibs"
    v-model="model[name]"
    @download="(a) => componentEmit('download', name, a)"
  />

  <LxIllustration
    v-else-if="selectedComponent === 'illustration'"
    :value="model?.[name]?.value || model?.[name] || displaySchema?.properties[name]?.lx?.value"
    :class="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.class
        : displaySchema?.properties[name]?.lx?.class
    "
    :animation="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.animation
        : displaySchema?.properties[name]?.lx?.animation
    "
  />
  <LxLink
    v-else-if="selectedComponent === 'link'"
    :href="model?.[name]?.href || displaySchema?.properties[name]?.lx?.href"
  >
    {{ model?.[name]?.value || model?.[name] || displaySchema?.properties[name]?.lx?.value }}
  </LxLink>

  <LxMap
    v-else-if="selectedComponent === 'map'"
    :id="`${id}-${name}`"
    :baseLayerDefinitions="model[name].baseLayerDefinitions"
    v-model:selectedBaseLayer="model[name].selectedBaseLayer"
    :overlayLayerDefinitions="model[name].overlayLayerDefinitions"
    v-model:selectedOverlayLayers="model[name].selectedOverlayLayers"
    v-model:zoom="model[name].zoom"
    v-model:center="model[name].center"
    :objectDefinitions="model[name].objectDefinitions"
    :hasSearch="model[name].hasSearch"
    :showToolbar="model[name].showToolbar"
    :ignoreThemeChange="model[name].ignoreThemeChange"
    :hasUserLocation="model[name].hasUserLocation"
    :actionDefinitions="model[name].actionDefinitions"
    :stickyToolbar="model[name].stickyToolbar"
    :texts="model[name].texts"
    @search="(a) => componentEmit('search', name, a)"
    @actionClick="(a, b) => componentEmit('actionClick', name, a, b)"
  />
  <LxMarkdownTextArea
    v-else-if="selectedComponent === 'markdownTextArea'"
    :id="`${id}-${name}`"
    :placeholder="examplesValue(displaySchema?.properties[name])"
    :rows="displaySchema?.properties[name]?.lx?.rows"
    :maxlength="displaySchema?.properties[name]?.maxLength"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :showColorPicker="displaySchema?.properties[name]?.lx?.showColorPicker"
    :invalid="isInvalid"
    :invalidation-message="invalidMessage"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :showLinkEditor="displaySchema?.properties[name]?.lx?.showLinkEditor"
    :tooltip="displaySchema?.properties[name]?.lx?.tooltip"
    :showPlaceholderPicker="displaySchema?.properties[name]?.lx?.showPlaceholderPicker"
    :showImagePicker="displaySchema?.properties[name]?.lx?.showImagePicker"
    :showUnderlineToggle="displaySchema?.properties[name]?.lx?.showUnderlineToggle"
    :showHeadingPicker="displaySchema?.properties[name]?.lx?.showHeadingPicker"
    :imageMaxSize="displaySchema?.properties[name]?.lx?.imageMaxSize"
    :dictionary="displaySchema?.properties[name]?.lx?.dictionary"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
    :actionDefinitions="displaySchema?.properties[name]?.lx?.actionDefinitions"
    :actionGroupDefinitions="displaySchema?.properties[name]?.lx?.actionGroupDefinitions"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @notification="(a) => componentEmit('notification', name, a)"
    @preparedImage="
      (a, b, c, d) => componentEmit('preparedImage', name, { base64: a, id: b, alt: c, title: d })
    "
    @actionClick="(a, b) => componentEmit('actionClick', name, a, b)"
  />
  <LxNumberInput
    v-else-if="selectedComponent === 'numberInput'"
    :id="`${id}-${name}`"
    :min="displaySchema?.properties[name]?.lx?.min"
    :max="displaySchema?.properties[name]?.lx?.max"
    :step="displaySchema?.properties[name]?.lx?.step"
    :stepMultiplier="displaySchema?.properties[name]?.lx?.stepMultiplier"
    :hasInput="displaySchema?.properties[name]?.lx?.hasInput"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :disableArrowKeys="displaySchema?.properties[name]?.lx?.disableArrowKeys"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
  />
  <LxQr
    v-else-if="selectedComponent === 'qr'"
    :id="`${id}-${name}`"
    :value="model?.[name]?.value || model?.[name] || displaySchema?.properties[name]?.lx?.value"
    :size="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.size
        : displaySchema?.properties[name]?.lx?.size
    "
    :ignoreTheme="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.ignoreTheme
        : displaySchema?.properties[name]?.lx?.ignoreTheme
    "
  />
  <LxQrScanner
    v-else-if="selectedComponent === 'qrScanner'"
    :id="`${id}-${name}`"
    :formats="model?.[name]?.formats || displaySchema?.properties[name]?.lx?.formats"
    :hasFileUploader="
      model?.[name]?.hasFileUploader || displaySchema?.properties[name]?.lx?.hasFileUploader
    "
    :selectionKind="
      model?.[name]?.selectionKind || displaySchema?.properties[name]?.lx?.selectionKind
    "
    :cameraSwitcherMode="
      model?.[name]?.cameraSwitcherMode || displaySchema?.properties[name]?.lx?.cameraSwitcherMode
    "
    :hasFlashlightToggle="
      model?.[name]?.hasFlashlightToggle || displaySchema?.properties[name]?.lx?.hasFlashlightToggle
    "
    :showAlerts="model?.[name]?.showAlerts || displaySchema?.properties[name]?.lx?.showAlerts"
    :labelId="model?.[name]?.labelId || displaySchema?.properties[name]?.lx?.labelId"
    :stickyToolbar="
      model?.[name]?.stickyToolbar || displaySchema?.properties[name]?.lx?.stickyToolbar
    "
    :actionDefinitions="
      model?.[name]?.actionDefinitions || displaySchema?.properties[name]?.lx?.actionDefinitions
    "
    :actionGroupDefinitions="
      model?.[name]?.actionGroupDefinitions ||
      displaySchema?.properties[name]?.lx?.actionGroupDefinitions
    "
    :helperText="model?.[name]?.helperText || displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="
      model?.[name]?.helperTextKind || displaySchema?.properties[name]?.lx?.helperTextKind
    "
    :texts="model?.[name]?.texts || displaySchema?.properties[name]?.lx?.texts"
    :builderOptions="builderOptions"
    @value="(a) => componentEmit('value', name, a)"
    @error="(a) => componentEmit('error', name, a)"
    @actionClick="(a, b) => componentEmit('actionClick', name, a, b)"
  />
  <LxRating
    v-else-if="selectedComponent === 'rating'"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :variant="displaySchema?.properties[name]?.lx?.variant"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :focusable="displaySchema?.properties[name]?.lx?.focusable"
    :invalid="isInvalid"
    :invalidationMessage="invalidMessage"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
  />
  <LxRichTextDisplay
    v-else-if="selectedComponent === 'richTextDisplay'"
    :id="`${id}-${name}`"
    :value="model?.[name]?.value || model?.[name] || displaySchema?.properties[name]?.lx?.value"
    :loading="
      displaySchema?.properties[name]?.type === 'object'
        ? model?.[name]?.loading
        : displaySchema?.properties[name]?.lx?.loading
    "
    :escapeHtml="
      displaySchema?.properties[name]?.type === 'object'
        ? model?.[name]?.escapeHtml
        : displaySchema?.properties[name]?.lx?.escapeHtml
    "
  />
  <LxSteps
    v-else-if="selectedComponent === 'steps'"
    :id="`${id}-${name}`"
    :items="displaySchema?.properties[name]?.lx?.items"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :idAttribute="displaySchema?.properties[name]?.lx?.idAttribute"
    :nameAttribute="displaySchema?.properties[name]?.lx?.nameAttribute"
    :descriptionAttribute="displaySchema?.properties[name]?.lx?.descriptionAttribute"
    :stateAttribute="displaySchema?.properties[name]?.lx?.stateAttribute"
    :loading="displaySchema?.properties[name]?.lx?.loading"
    :busy="displaySchema?.properties[name]?.lx?.busy"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    v-model="model[name]"
  />
  <LxVisualPicker
    v-else-if="selectedComponent === 'visualPicker'"
    :id="`${id}-${name}`"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :mode="displaySchema?.properties[name]?.lx?.mode"
    :selectionKind="displaySchema?.properties[name]?.type === 'array' ? 'multiple' : 'single'"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
  />

  <LxDurationInput
    v-else-if="selectedComponent === 'durationInput'"
    :id="`${id}-${name}`"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :readOnly="isReadOnly(displaySchema?.properties[name])"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :variant="displaySchema?.properties[name]?.lx?.variant"
    :invalid="isInvalid"
    :invalidationMessage="invalidMessage"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
  />
  <LxDrawPad
    v-else-if="selectedComponent === 'drawPad'"
    :id="`${id}-${name}`"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :width="displaySchema?.properties[name]?.lx?.width"
    :height="displaySchema?.properties[name]?.lx?.height"
    :instrument="displaySchema?.properties[name]?.lx?.instrument"
    :color="displaySchema?.properties[name]?.lx?.color"
    :showInstruments="displaySchema?.properties[name]?.lx?.showInstruments"
    :showColorPicker="displaySchema?.properties[name]?.lx?.showColorPicker"
    :showClearAll="displaySchema?.properties[name]?.lx?.showClearAll"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    :stickyToolbar="displaySchema?.properties[name]?.lx?.stickyToolbar"
    :helperText="displaySchema?.properties[name]?.lx?.helperText"
    :helperTextKind="displaySchema?.properties[name]?.lx?.helperTextKind"
    :actionDefinitions="displaySchema?.properties[name]?.lx?.actionDefinitions"
    :actionGroupDefinitions="displaySchema?.properties[name]?.lx?.actionGroupDefinitions"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    v-model="model[name]"
    :builderOptions="builderOptions"
    @actionClick="(a, b) => componentEmit('actionClick', name, a, b)"
    @update:instrument="(a) => componentEmit('update:instrument', name, a)"
    @update:color="(a) => componentEmit('update:color', name, a)"
  />
  <LxLogoDisplay
    v-else-if="selectedComponent === 'logoDisplay'"
    :value="model?.[name]?.value || model?.[name] || displaySchema?.properties[name]?.lx?.value"
    :kind="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.kind
        : displaySchema?.properties[name]?.lx?.kind
    "
    :size="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.size
        : displaySchema?.properties[name]?.lx?.size
    "
    :theme="
      displaySchema?.properties[name]?.type === 'object'
        ? model[name]?.theme
        : displaySchema?.properties[name]?.lx?.theme
    "
  />
  <LxChat
    v-else-if="selectedComponent === 'chat'"
    :id="`${id}-${name}`"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :mode="displaySchema?.properties[name]?.lx?.mode"
    :userDefinitions="displaySchema?.properties[name]?.lx?.userDefinitions"
    :avatarKind="displaySchema?.properties[name]?.lx?.avatarKind"
    :messageText="displaySchema?.properties[name]?.lx?.messageText"
    :items="model[name] || displaySchema?.properties[name]?.lx?.items"
    :loading="displaySchema?.properties[name]?.lx?.loading"
    :busy="displaySchema?.properties[name]?.lx?.busy"
    :messageGrouping="displaySchema?.properties[name]?.lx?.messageGrouping"
    :messageGroupingInterval="displaySchema?.properties[name]?.lx?.messageGroupingInterval"
    :clarifyingQuestionsBuilder="displaySchema?.properties[name]?.lx?.clarifyingQuestionsBuilder"
    :messageActionDefinitions="displaySchema?.properties[name]?.lx?.messageActionDefinitions"
    :typing="displaySchema?.properties[name]?.lx?.typing"
    :typingUsers="displaySchema?.properties[name]?.lx?.typingUsers"
    :typingActionDefinitions="displaySchema?.properties[name]?.lx?.typingActionDefinitions"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    @send="(a) => componentEmit('send', name, a)"
    @clarifyingQuestionSubmit="(a) => componentEmit('clarifyingQuestionSubmit', name, a)"
    @messageActionClick="(a) => componentEmit('messageActionClick', name, a)"
    @typingActionClick="(a) => componentEmit('typingActionClick', name, a)"
  />

  <LxInfoBox
    v-else-if="selectedComponent === 'infoBox'"
    :id="`${id}-${name}`"
    :label="model[name]?.label || displaySchema?.properties[name]?.lx?.label"
    :description="model[name]?.description || displaySchema?.properties[name]?.lx?.description"
    :variant="model[name]?.variant || displaySchema?.properties[name]?.lx?.variant"
    :kind="model[name]?.kind || displaySchema?.properties[name]?.lx?.kind"
    :actionDefinitions="
      model[name]?.actionDefinitions || displaySchema?.properties[name]?.lx?.actionDefinitions
    "
    :texts="displaySchema?.properties[name]?.lx?.texts"
  />

  <LxCard
    v-else-if="selectedComponent === 'card'"
    :id="`${id}-${name}`"
    v-model="model[name]"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :interactive="displaySchema?.properties[name]?.lx?.interactive"
    :texts="displaySchema?.properties[name]?.lx?.texts"
  >
    <template #default v-if="row?.lx?.label">
      <span>{{ row?.lx?.label }}</span>
    </template>
    <template #reverse v-if="row?.lx?.labelReverse">
      <span>{{ row?.lx?.labelReverse }}</span>
    </template>
  </LxCard>

  <LxEmptyState
    v-else-if="selectedComponent === 'emptyState'"
    :id="`${id}-${name}`"
    :label="model[name]?.label || displaySchema?.properties[name]?.lx?.label"
    :description="model[name]?.description || displaySchema?.properties[name]?.lx?.description"
    :icon="model[name]?.icon || displaySchema?.properties[name]?.lx?.icon"
    :actionDefinitions="
      model[name]?.actionDefinitions || displaySchema?.properties[name]?.lx?.actionDefinitions
    "
    :announce="model[name]?.announce || displaySchema?.properties[name]?.lx?.announce"
    :texts="displaySchema?.properties[name]?.lx?.texts"
    @actionClick="(a) => componentEmit('actionClick', name, a)"
  />

  <LxErrorPage
    v-else-if="selectedComponent === 'errorPage'"
    :id="`${id}-${name}`"
    :kind="model[name]?.kind || displaySchema?.properties[name]?.lx?.kind"
    :icon="model[name]?.icon || displaySchema?.properties[name]?.lx?.icon"
    :title="model[name]?.title || displaySchema?.properties[name]?.lx?.title"
    :description="model[name]?.description || displaySchema?.properties[name]?.lx?.description"
    :actionDefinitions="
      model[name]?.actionDefinitions || displaySchema?.properties[name]?.lx?.actionDefinitions
    "
    :texts="displaySchema?.properties[name]?.lx?.texts"
    @actionClick="(a) => componentEmit('actionClick', name, a)"
  />

  <LxLoader
    v-else-if="selectedComponent === 'loader'"
    :id="`${id}-${name}`"
    :loading="displaySchema?.properties[name]?.lx?.loading"
    :size="displaySchema?.properties[name]?.lx?.size"
    :variant="displaySchema?.properties[name]?.lx?.variant"
    :kind="displaySchema?.properties[name]?.lx?.kind"
    :label="displaySchema?.properties[name]?.lx?.label"
    :description="displaySchema?.properties[name]?.lx?.description"
    :fakedDuration="displaySchema?.properties[name]?.lx?.fakedDuration"
    :faked="displaySchema?.properties[name]?.lx?.faked"
    :state="displaySchema?.properties[name]?.lx?.state"
    :ariaHidden="displaySchema?.properties[name]?.lx?.ariaHidden"
    v-model="model[name]"
  />

  <LxToolbar
    v-else-if="selectedComponent === 'toolbar'"
    :id="`${id}-${name}`"
    :actionDefinitions="
      model[name]?.actionDefinitions || displaySchema?.properties[name]?.lx?.actionDefinitions
    "
    :noBorders="model[name]?.noBorders || displaySchema?.properties[name]?.lx?.noBorders"
    :disabled="model[name]?.disabled || displaySchema?.properties[name]?.lx?.disabled"
    :loading="model[name]?.loading || displaySchema?.properties[name]?.lx?.loading"
    :busy="model[name]?.busy || displaySchema?.properties[name]?.lx?.busy"
    :hasSearch="model[name]?.hasSearch || displaySchema?.properties[name]?.lx?.hasSearch"
    :searchString="model[name]?.searchString || displaySchema?.properties[name]?.lx?.searchString"
    :searchSide="model[name]?.searchSide || displaySchema?.properties[name]?.lx?.searchSide"
    :searchMode="model[name]?.searchMode || displaySchema?.properties[name]?.lx?.searchMode"
    :useSearchDebounce="
      model[name]?.useSearchDebounce || displaySchema?.properties[name]?.lx?.useSearchDebounce
    "
    :searchItems="model[name]?.searchItems || displaySchema?.properties[name]?.lx?.searchItems"
    :hasSelectAll="model[name]?.hasSelectAll || displaySchema?.properties[name]?.lx?.hasSelectAll"
    :sticky="model[name]?.sticky || displaySchema?.properties[name]?.lx?.sticky"
    :selectionState="
      model[name]?.selectionState || displaySchema?.properties[name]?.lx?.selectionState
    "
    :selectAllSide="
      model[name]?.selectAllSide || displaySchema?.properties[name]?.lx?.selectAllSide
    "
    :selectAllVariant="
      model[name]?.selectAllVariant || displaySchema?.properties[name]?.lx?.selectAllVariant
    "
    :defaultArea="model[name]?.defaultArea || displaySchema?.properties[name]?.lx?.defaultArea"
    :wrapperRef="model[name]?.wrapperRef || displaySchema?.properties[name]?.lx?.wrapperRef"
    :customClass="model[name]?.customClass || displaySchema?.properties[name]?.lx?.customClass"
    :texts="model[name]?.texts || displaySchema?.properties[name]?.lx?.texts"
    @actionClick="(a, b) => componentEmit('actionClick', name, a, b)"
    @search="(a) => componentEmit('search', name, a)"
    @selectAll="componentEmit('selectAll', name)"
    @deselectAll="componentEmit('deselectAll', name)"
    @update:searchString="(a) => updateSearchString(a, name)"
    @searchExpandedChange="(a) => componentEmit('searchExpandedChange', name, a)"
  />

  <LxRadioButton
    v-else-if="selectedComponent === 'radio'"
    :groupId="displaySchema?.properties[name]?.lx?.groupId"
    :label="displaySchema?.properties[name]?.lx?.label"
    :disabled="displaySchema?.properties[name]?.lx?.disabled"
    :required="displaySchema?.properties[name]?.lx?.required"
    :value="displaySchema?.properties[name]?.lx?.value"
    :tabindex="displaySchema?.properties[name]?.lx?.tabindex"
    :labelId="displaySchema?.properties[name]?.lx?.labelId"
    v-model="model[name]"
    @click="() => componentEmit('click', name)"
  />

  <LxConfirmButton
    v-else-if="selectedComponent === 'confirmButton'"
    :id="`${id}-${name}`"
    :label="resolveObjectModel(model[name], 'label') || displaySchema?.properties[name]?.lx?.label"
    :title="model[name]?.title || displaySchema?.properties[name]?.lx?.title"
    :busyTooltip="model[name]?.busyTooltip || displaySchema?.properties[name]?.lx?.busyTooltip"
    :icon="model[name]?.icon || displaySchema?.properties[name]?.lx?.icon"
    :iconSet="model[name]?.iconSet || displaySchema?.properties[name]?.lx?.iconSet"
    :iconVariant="model[name]?.iconVariant || displaySchema?.properties[name]?.lx?.iconVariant"
    :kind="model[name]?.kind || displaySchema?.properties[name]?.lx?.kind"
    :variant="model[name]?.variant || displaySchema?.properties[name]?.lx?.variant"
    :destructive="model[name]?.destructive || displaySchema?.properties[name]?.lx?.destructive"
    :disabled="model[name]?.disabled || displaySchema?.properties[name]?.lx?.disabled"
    :loading="model[name]?.loading || displaySchema?.properties[name]?.lx?.loading"
    :busy="model[name]?.busy || displaySchema?.properties[name]?.lx?.busy"
    :ariaLabel="model[name]?.ariaLabel || displaySchema?.properties[name]?.lx?.ariaLabel"
    :badge="model[name]?.badge || displaySchema?.properties[name]?.lx?.badge"
    :badgeIcon="model[name]?.badgeIcon || displaySchema?.properties[name]?.lx?.badgeIcon"
    :badgeType="model[name]?.badgeType || displaySchema?.properties[name]?.lx?.badgeType"
    :badgeTitle="model[name]?.badgeTitle || displaySchema?.properties[name]?.lx?.badgeTitle"
    :active="model[name]?.active || displaySchema?.properties[name]?.lx?.active"
    :tabindex="model[name]?.tabindex || displaySchema?.properties[name]?.lx?.tabindex"
    :customClass="model[name]?.customClass || displaySchema?.properties[name]?.lx?.customClass"
    :dialogKind="model[name]?.dialogKind || displaySchema?.properties[name]?.lx?.dialogKind"
    :texts="model[name]?.texts || displaySchema?.properties[name]?.lx?.texts"
    @click="() => componentEmit('click', name)"
    @cancel="() => componentEmit('cancel', name)"
  />

  <LxFormBuilderListItem
    v-else-if="selectedComponent === 'indicator'"
    :item="model"
    :itemValue="row"
    :itemName="name"
    :builderOptions="builderOptions"
  />
</template>
