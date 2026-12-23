<script setup>
import { ref, computed } from 'vue';
import {
  LxTextInput,
  LxValuePicker,
  LxToggle,
  LxButton,
  LxModal,
  LxAppendableList,
  lxFormatUtils,
  LxRow,
  LxDateTimePicker,
  LxForm,
  LxEmptyState,
  LxStack,
  LxTextArea,
  LxAppendableListSimple,
  lxGeneralUtils,
} from '@dativa-lv/lx-ui';
import LxFormBuilder from '@/components/FormBuilder.vue';
import IconSelection from '@/components/constructor/helperComponents/IconSelection.vue';
import {
  columnDefinitionsSizes,
  columnDefinitionsTypes,
  columnDefinitionsKinds,
  badgeDefinitionTypeItems,
  badgeTypeItems,
  iconSetItems,
  getOptionIcon,
  dictionaryTypes,
  stateDisplayShapes,
} from '@/utils/constructorUtils';

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
  componentPropsDefinitions: {
    type: Object,
    default: () => ({}),
  },
  modelValue: {
    type: Object,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  componentName: {
    type: String,
    default: null,
  },
  selectedModel: {
    type: [Object, Array, String, Number, Boolean],
    default: null,
  },
  texts: {
    type: Object,
    default: () => ({
      save: 'Saglabāt',
      close: 'Aizvērt',
      edit: 'Labot',
      editing: 'Labošana',
      searchText: 'Meklēt',
      notFoundSearch: 'Nav atrasts:',
      invalidArrayOfObjects: 'Nederīgs. Ievadiet masīvu ar objektiem',
      removeItem: 'Dzēst ierakstu',
      removeItemHint: 'Nospiediet Delete, lai noņemtu ierakstu',
      addItemButtonTooltip: 'Pievienot ierakstu',
      addButtonLabel: 'Pievienot ierakstu',
      showAllFields: 'Rādīt visus laukus',
      row: 'Rinda',
      column: 'Kolonna',
      autoSize: 'Automātisks izmērs (auto)',
      sizeRatio: 'Izmēra proporcija',
      validations: {
        required: 'Lauks ir obligāts',
        unique: 'Vērtībai jābūt unikālai',
      },
    }),
  },
});

const emits = defineEmits(['update:modelValue', 'update:selectedModel', 'error']);

const model = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emits('update:modelValue', value);
  },
});

function isPropNumber(data) {
  return (
    data.type.name === 'Number' ||
    (Array.isArray(data.type) && data.type.some((type) => type.name === 'Number'))
  );
}

function isPropIcon(data) {
  return data === 'icon' || data === 'emptyStateIcon' || data === 'badgeIcon';
}

function isPropString(data) {
  return (
    (data.type.name === 'String' ||
      (Array.isArray(data.type) && data.type.some((type) => type.name === 'String'))) &&
    !isPropIcon(props.name)
  );
}

function isArrayWithOptions(data) {
  return data.type.name === 'Array' && data?.options && Array.isArray(data?.options);
}

function isPropBoolean(data) {
  return (
    data.type.name === 'Boolean' ||
    (Array.isArray(data.type) && data.type.some((type) => type.name === 'Boolean'))
  );
}

function isPropDate(data) {
  return data.type.name === 'Date';
}

function formatOptions(options) {
  return (options || [])
    .filter((option) => option != null)
    .map((option) => ({
      id: String(option),
      name: String(option),
      icon: getOptionIcon(props.name, option),
    }));
}

function isListOrDataGrid() {
  return props.componentName === 'LxList' || props.componentName === 'LxDataGrid';
}

// The shared modal shows only one editor at a time, so the editors share the model and the list ref
const editorModel = ref(null);
const editorList = ref();

const isActionDefinitionsForToolbar = computed(
  () =>
    props.name === 'toolbarActionDefinitions' ||
    props.name === 'selectionActionDefinitions' ||
    props.componentName === 'LxDrawPad' ||
    props.componentName === 'LxMarkdownTextArea' ||
    props.componentName === 'LxCamera' ||
    props.componentName === 'LxQrScanner' ||
    (props.name === 'actionDefinitions' && isListOrDataGrid())
);

const actionDefinitionsErrors = ref({});

function validateActionDefinitions(actions, isToolbar) {
  const ids = new Set();
  const errors = {};
  actionDefinitionsErrors.value = {};

  actions.forEach((action) => {
    const obj = {};
    if (!action.id) {
      obj.id = props.texts.validations.required;
    } else if (ids.has(action.id)) {
      obj.id = props.texts.validations.unique;
    } else {
      ids.add(action.id);
    }

    if (!action.name) {
      obj.name = props.texts.validations.required;
    }

    // If the action is not for a toolbar, validate that the kind is provided
    if (!action.kind && !isToolbar) {
      obj.kind = props.texts.validations.required;
    }

    if (Object.keys(obj).length > 0) {
      errors[action._lx_appendableKey] = obj;
    }
  });

  actionDefinitionsErrors.value = errors;

  return Object.keys(errors)?.length === 0;
}

function editFormIndex() {
  let res = lxFormatUtils.objectClone(props.modelValue.index);
  res = res.map((x) => {
    if (lxGeneralUtils.isNil(x?.invalid)) {
      return { ...x, invalid: false };
    }
    return x;
  });
  editorModel.value = res;
}

const itemsInvalidMessage = ref(null);

function editItems() {
  editorModel.value = isListOrDataGrid()
    ? JSON.stringify(props.selectedModel, null, 2)
    : lxFormatUtils.objectClone(props.modelValue[props.name] || []);
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateArrayOfObjects(value) {
  let parsedValue = value;

  if (typeof parsedValue === 'string') {
    try {
      parsedValue = JSON.parse(parsedValue);
    } catch {
      return false;
    }
  }

  return Array.isArray(parsedValue) && parsedValue.every((item) => isPlainObject(item));
}

function parseItemsModel(value) {
  if (typeof value !== 'string') {
    return value;
  }

  if (!value.trim()) {
    return [];
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function saveListItems() {
  const parsedItems = parseItemsModel(editorModel.value);

  if (parsedItems === null || !validateArrayOfObjects(parsedItems)) {
    itemsInvalidMessage.value = props.texts?.invalidArrayOfObjects;
    emits('error', 'itemsValidation');
    return false;
  }

  emits('update:selectedModel', parsedItems);
  return true;
}

const textsSchema = ref(null);

function flattenObjectHierarchyToSchema(source) {
  const properties = {};

  function flattenRecursive(current, parentPath = '') {
    if (!isPlainObject(current)) {
      return;
    }

    Object.entries(current).forEach(([key, value]) => {
      const path = parentPath ? `${parentPath}.${key}` : key;
      if (isPlainObject(value)) {
        flattenRecursive(value, path);
      } else {
        properties[path] = { type: 'string' };
      }
    });
  }

  flattenRecursive(source);

  return {
    type: 'object',
    properties,
  };
}

function mergeOptionsRecursive(schemaTexts, defaultTexts) {
  const result = {};

  function mergeRecursive(currentSchema, currentDefault, parentPath = '') {
    if (!isPlainObject(currentDefault)) {
      return;
    }

    Object.entries(currentDefault).forEach(([key, defaultValue]) => {
      const path = parentPath ? `${parentPath}.${key}` : key;
      const schemaValue = isPlainObject(currentSchema) ? currentSchema[key] : undefined;

      if (isPlainObject(defaultValue)) {
        mergeRecursive(schemaValue, defaultValue, path);
      } else if (schemaValue === undefined) {
        result[path] = lxFormatUtils.objectClone(defaultValue);
      } else {
        result[path] = lxFormatUtils.objectClone(schemaValue);
      }
    });
  }

  mergeRecursive(schemaTexts, defaultTexts);

  return result;
}

function unflattenDotNotationObject(flatObject) {
  const result = {};

  if (!isPlainObject(flatObject)) {
    return result;
  }

  Object.entries(flatObject).forEach(([flatKey, value]) => {
    if (!flatKey.includes('.')) {
      result[flatKey] = lxFormatUtils.objectClone(value);
      return;
    }

    const parts = flatKey.split('.').filter(Boolean);
    let current = result;

    parts.forEach((part, index) => {
      const isLeaf = index === parts.length - 1;
      if (isLeaf) {
        current[part] = lxFormatUtils.objectClone(value);
        return;
      }

      if (!isPlainObject(current[part])) {
        current[part] = {};
      }

      current = current[part];
    });
  });

  return result;
}

function editTexts() {
  const defaultTexts = props.item?.options || {};
  textsSchema.value = flattenObjectHierarchyToSchema(defaultTexts);
  editorModel.value = mergeOptionsRecursive(props.modelValue.texts, defaultTexts);
}

const textSearchModel = ref('');
const filteredTextsSchema = computed(() => {
  if (!textSearchModel.value) {
    return textsSchema.value;
  }
  return {
    properties: Object.fromEntries(
      Object.entries(textsSchema.value.properties).filter(([key]) =>
        key.toLowerCase().includes(textSearchModel.value.toLowerCase())
      )
    ),
  };
});

const actionDefinitionsKindItems = computed(() => {
  if (isActionDefinitionsForToolbar.value || props.componentName === 'LxRow') {
    return [
      {
        id: 'primary',
        name: 'primary',
      },
      {
        id: 'secondary',
        name: 'secondary',
      },
      {
        id: 'tertiary',
        name: 'tertiary',
      },
      {
        id: 'ghost',
        name: 'ghost',
      },
      {
        id: 'toggle',
        name: 'toggle',
      },
    ];
  }

  return [
    {
      id: 'primary',
      name: 'primary',
    },
    {
      id: 'secondary',
      name: 'secondary',
    },
    {
      id: 'tertiary',
      name: 'tertiary',
    },
    {
      id: 'additional',
      name: 'additional',
    },
  ];
});

function getValuePickerVariant(options) {
  if (
    props.name === 'columnSpan' ||
    props.name === 'rowSpan' ||
    props.name === 'columnCount' ||
    props.name === 'cadenceOfMinutes' ||
    props.name === 'cadenceOfSeconds'
  )
    return 'tags';
  if (
    props.name === 'orientation' ||
    props.name === 'horizontalAlignment' ||
    props.name === 'verticalAlignment'
  )
    return 'indicator';
  return options.length > 5 ? 'dropdown' : 'default';
}

const actionModalToggleValue = ref(false);
const selectionModalToggleValue = ref(false);
const listActionsModalToggleValue = ref(false);
const itemsStatesModalToggleValue = ref(false);

function getAppendableListTexts() {
  return {
    removeItem: props.texts?.removeItem,
    removeItemHint: props.texts?.removeItemHint,
    addItemButtonTooltip: props.texts?.addItemButtonTooltip,
    addButtonLabel: props.texts?.addButtonLabel,
  };
}

function editStackConfig() {
  let res = lxFormatUtils.objectClone(props.modelValue[props.name] || []);
  res = res.map((x) => ({ auto: x === 'auto', value: x === 'auto' ? null : x }));
  editorModel.value = res;
}

function addDefaultValues(value) {
  editorModel.value = value?.map((x) => (lxGeneralUtils.isNil(x.auto) ? { ...x, auto: true } : x));
}

const AREA_OPTIONS = [
  { id: 'left', name: 'left' },
  { id: 'right', name: 'right' },
];

const GROUP_KIND_OPTIONS = [
  { id: 'button', name: 'button' },
  { id: 'tags', name: 'tags' },
];

const editorFieldErrors = ref({});

function validateEditorField(rows, field) {
  const values = new Set();
  const errors = {};

  rows.forEach((row) => {
    const obj = {};
    const value = lxGeneralUtils.isNil(row[field]) ? '' : String(row[field]);
    if (!value.trim()) {
      obj[field] = props.texts.validations.required;
    } else if (values.has(value)) {
      obj[field] = props.texts.validations.unique;
    } else {
      values.add(value);
    }
    if (Object.keys(obj).length > 0) {
      const { _lx_appendableKey: key } = row;
      errors[key] = obj;
    }
  });

  editorFieldErrors.value = errors;

  return Object.keys(errors).length === 0;
}

const modalActions = [
  { id: 'save', name: props.texts.save, kind: 'primary' },
  { id: 'close', name: props.texts.close, kind: 'secondary' },
];

const ACTION_DEFINITION_PROPS = [
  'actionDefinitions',
  'toolbarActionDefinitions',
  'selectionActionDefinitions',
  'emptyStateActionDefinitions',
];

const ACTION_GROUP_DEFINITION_PROPS = [
  'actionGroupDefinitions',
  'toolbarActionGroupDefinitions',
  'selectionActionGroupDefinitions',
  'emptyStateActionGroupDefinitions',
];

const editorRequiredField = computed(() => {
  if (props.name === 'specialDates') return 'category';
  if (
    ACTION_GROUP_DEFINITION_PROPS.includes(props.name) ||
    props.name === 'itemsStates' ||
    props.name === 'fastFilters' ||
    props.name === 'searchItems' ||
    (props.name === 'dictionary' &&
      (props.componentName === 'LxDateTimePicker' || props.componentName === 'LxMarkdownTextArea'))
  ) {
    return 'id';
  }
  if (props.name === 'preloadedItems' || (props.name === 'items' && !isListOrDataGrid())) {
    return props.modelValue?.idAttribute || 'id';
  }
  return null;
});

// Props that are edited in the shared modal
const EDITABLE_PROPS = new Set([
  'index',
  'items',
  'texts',
  'groupDefinitions',
  'columnDefinitions',
  'badgeDefinitions',
  'verticalConfig',
  'horizontalConfig',
  'dictionary',
  'specialDates',
  'itemsStates',
  'allowedFileExtensions',
  'fastFilters',
  'searchItems',
  'customAttributes',
  'searchAttributes',
  'preloadedItems',
  ...ACTION_DEFINITION_PROPS,
  ...ACTION_GROUP_DEFINITION_PROPS,
]);

function getListItemsIds() {
  const items =
    props.componentName === 'LxList'
      ? props.modelValue?.items || []
      : props.modelValue?.modelValue || [];
  return items?.map((item) => {
    const itemId = item[props.modelValue.idAttribute || 'id'];
    return { id: itemId, name: itemId };
  });
}

// Converts itemsStates object to array for editing -> { 4: { expanded: true } } -> [{ id: 4, expanded: true }]
function editItemsStates() {
  const itemIds = getListItemsIds();

  editorModel.value = Object.entries(props.modelValue[props.name] || {}).map(([key, state]) => ({
    // Keys of the object are always strings, so use the id of the item to match the picker values
    id: itemIds.find((x) => String(x.id) === key)?.id ?? key,
    ...state,
  }));
}

// Converts the edited array back to itemsStates object, rows without id are skipped
function itemsStatesArrayToObject(rows) {
  return Object.fromEntries(
    rows.filter((row) => !lxGeneralUtils.isNil(row.id)).map(({ id, ...state }) => [id, state])
  );
}

const editModal = ref();

// Loads the edited value of the prop into the shared editor model and opens the modal
function openEditor() {
  itemsInvalidMessage.value = null;
  editorFieldErrors.value = {};

  if (props.name === 'index') {
    editFormIndex();
  } else if (props.name === 'items') {
    editItems();
  } else if (props.name === 'texts') {
    editTexts();
  } else if (props.name === 'verticalConfig' || props.name === 'horizontalConfig') {
    editStackConfig();
  } else if (props.name === 'itemsStates') {
    editItemsStates();
  } else {
    editorModel.value = lxFormatUtils.objectClone(props.modelValue[props.name] || []);
  }

  editModal.value.open();
}

// Saves the edited value of the prop, returns false if it is not valid
function saveEditorModel() {
  // Items of lists and data grids are saved as selectedModel, not into the prop
  if (props.name === 'items' && isListOrDataGrid()) {
    return saveListItems();
  }

  if (props.name === 'texts') {
    model.value.texts = unflattenDotNotationObject(editorModel.value);
    return true;
  }

  const requiredField = editorRequiredField.value;
  if (requiredField && !validateEditorField(editorModel.value, requiredField)) {
    return false;
  }

  if (
    ACTION_DEFINITION_PROPS.includes(props.name) &&
    props.name !== 'emptyStateActionDefinitions' &&
    !validateActionDefinitions(editorModel.value, isActionDefinitionsForToolbar.value)
  ) {
    emits('error', 'actionDefinitionsValidation');
    return false;
  }

  if (props.name === 'allowedFileExtensions') {
    model.value[props.name] = editorModel.value;
    return true;
  }

  const res = editorList.value.clearModel(editorModel.value);
  const isStackConfig = props.name === 'verticalConfig' || props.name === 'horizontalConfig';

  if (isStackConfig) {
    model.value[props.name] = res.map((x) => (x.auto ? 'auto' : x.value));
  } else if (props.name === 'itemsStates') {
    model.value[props.name] = itemsStatesArrayToObject(res);
  } else {
    model.value[props.name] = res;
  }
  return true;
}

function editModalActionClicked(action) {
  if (action === 'save' && saveEditorModel()) {
    editModal.value.close();
  }
}
</script>

<template>
  <LxDateTimePicker
    v-model="model[name]"
    kind="dateTime"
    v-if="(isPropString(item) || isPropDate(item)) && (name === 'minDate' || name === 'maxDate')"
  />
  <LxTextInput v-model="model[name]" v-else-if="isPropString(item) && !item.options" />
  <LxTextInput
    v-model="model[name]"
    mask="integer"
    :convertToString="false"
    v-else-if="!item.options && isPropNumber(item)"
  />
  <LxToggle v-model="model[name]" v-else-if="isPropBoolean(item)" />
  <LxValuePicker
    v-model="model[name]"
    :items="formatOptions(item.options)"
    v-else-if="
      item.options && (isPropString(item) || isPropNumber(item) || isArrayWithOptions(item))
    "
    :variant="getValuePickerVariant(item.options)"
    :nullable="item.options.includes(null)"
    :convertToString="!isPropString(item)"
    :selectionKind="isArrayWithOptions(item) ? 'multiple' : 'single'"
  />
  <IconSelection v-if="isPropIcon(props.name)" v-model="model[name]" />
  <template v-if="EDITABLE_PROPS.has(name)">
    <LxButton :label="texts.edit" kind="secondary" icon="edit" @click="openEditor" />
    <LxModal
      ref="editModal"
      :label="texts?.editing"
      :size="name === 'groupDefinitions' || name === 'columnDefinitions' ? 'm' : 'l'"
      :actionDefinitions="modalActions"
      :texts="{ close: texts.close }"
      @actionClick="editModalActionClicked"
      @close="textSearchModel = ''"
    >
      <template v-if="name === 'index'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="4"
          requiredMode="none"
          :readOnly="true"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id">
              <p class="lx-data">{{ item.id }}</p>
            </LxRow>
            <LxRow label="name">
              <LxTextInput v-model="item.name" />
            </LxRow>
            <LxRow label="invalid">
              <LxToggle v-model="item.invalid" />
            </LxRow>
            <LxRow label="invalidationMessage">
              <LxTextInput v-model="item.invalidationMessage" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>
      <template v-if="ACTION_DEFINITION_PROPS.includes(name)">
        <LxAppendableList
          v-if="
            props.name === 'emptyStateActionDefinitions' ||
            (props.name === 'actionDefinitions' &&
              (props.componentName === 'LxForm' ||
                props.componentName === 'LxSection' ||
                props.componentName === 'LxRow'))
          "
          ref="editorList"
          v-model="editorModel"
          :columnCount="8"
          requiredMode="required-asterisk"
          :toolbarActionDefinitions="[
            {
              id: 'advanced',
              kind: 'toggle',
              value: actionModalToggleValue,
              title: texts.showAllFields,
            },
          ]"
          :texts="getAppendableListTexts()"
          @toolbarActionClick="(_, x) => (actionModalToggleValue = x)"
        >
          <template #customItem="{ item }">
            <LxRow label="id" columnSpan="2" :required="true">
              <LxTextInput
                v-model="item.id"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.id"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.id"
              />
            </LxRow>
            <LxRow
              label="name"
              :columnSpan="props.name !== 'emptyStateActionDefinitions' ? '2' : '4'"
              :required="true"
            >
              <LxTextInput
                v-model="item.name"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.name"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.name"
              />
            </LxRow>
            <LxRow label="icon" columnSpan="2">
              <IconSelection v-model="item.icon" :iconSet="item?.iconSet" />
            </LxRow>

            <LxRow
              v-if="props.name !== 'emptyStateActionDefinitions'"
              label="kind"
              columnSpan="2"
              :required="!isActionDefinitionsForToolbar"
            >
              <LxValuePicker
                v-model="item.kind"
                variant="dropdown"
                :items="actionDefinitionsKindItems"
                :nullable="isActionDefinitionsForToolbar"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.kind"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.kind"
              />
            </LxRow>

            <LxRow label="iconSet" columnSpan="2" v-if="actionModalToggleValue">
              <LxValuePicker v-model="item.iconSet" variant="dropdown" :items="iconSetItems" />
            </LxRow>

            <LxRow label="title" columnSpan="2" v-if="actionModalToggleValue">
              <LxTextInput v-model="item.title" />
            </LxRow>

            <LxRow label="badge" columnSpan="2" v-if="actionModalToggleValue">
              <LxTextInput v-model="item.badge" />
            </LxRow>
            <LxRow label="badgeType" columnSpan="2" v-if="actionModalToggleValue">
              <LxValuePicker v-model="item.badgeType" variant="dropdown" :items="badgeTypeItems" />
            </LxRow>
            <LxRow label="badgeIcon" columnSpan="2" v-if="actionModalToggleValue">
              <IconSelection v-model="item.badgeIcon" />
            </LxRow>
            <LxRow label="badgeTitle" columnSpan="2" v-if="actionModalToggleValue">
              <LxTextInput v-model="item.badgeTitle" />
            </LxRow>

            <LxRow label="destructive" v-if="actionModalToggleValue">
              <LxToggle v-model="item.destructive" />
            </LxRow>

            <LxRow label="disabled" v-if="actionModalToggleValue">
              <LxToggle v-model="item.disabled" />
            </LxRow>
            <LxRow label="loading" v-if="actionModalToggleValue">
              <LxToggle v-model="item.loading" />
            </LxRow>
            <LxRow label="busy" v-if="actionModalToggleValue">
              <LxToggle v-model="item.busy" />
            </LxRow>
          </template>
        </LxAppendableList>
        <LxAppendableList
          v-if="props.name === 'actionDefinitions' && isListOrDataGrid()"
          ref="editorList"
          v-model="editorModel"
          :columnCount="8"
          requiredMode="required-asterisk"
          :toolbarActionDefinitions="[
            {
              id: 'advanced',
              kind: 'toggle',
              value: listActionsModalToggleValue,
              title: texts.showAllFields,
            },
          ]"
          :texts="getAppendableListTexts()"
          @toolbarActionClick="(_, x) => (listActionsModalToggleValue = x)"
        >
          <template #customItem="{ item }">
            <LxRow label="id" columnSpan="2" :required="true">
              <LxTextInput
                v-model="item.id"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.id"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.id"
              />
            </LxRow>
            <LxRow label="name" columnSpan="2" :required="true">
              <LxTextInput
                v-model="item.name"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.name"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.name"
              />
            </LxRow>

            <LxRow label="icon" columnSpan="2">
              <IconSelection v-model="item.icon" :iconSet="item?.iconSet" />
            </LxRow>

            <LxRow label="kind" columnSpan="2" :required="!isActionDefinitionsForToolbar">
              <LxValuePicker
                v-model="item.kind"
                variant="dropdown"
                :items="actionDefinitionsKindItems"
                :nullable="isActionDefinitionsForToolbar"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.kind"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.kind"
              />
            </LxRow>
            <LxRow label="iconSet" columnSpan="2" v-if="listActionsModalToggleValue">
              <LxValuePicker v-model="item.iconSet" variant="dropdown" :items="iconSetItems" />
            </LxRow>
            <LxRow label="title" columnSpan="2" v-if="listActionsModalToggleValue">
              <LxTextInput v-model="item.title" />
            </LxRow>

            <LxRow label="enableByAttribute" columnSpan="2" v-if="listActionsModalToggleValue">
              <LxTextInput v-model="item.enableByAttribute" />
            </LxRow>
            <LxRow label="visibleByAttribute" columnSpan="2" v-if="listActionsModalToggleValue">
              <LxTextInput v-model="item.visibleByAttribute" />
            </LxRow>

            <LxRow label="badgeType" columnSpan="2" v-if="listActionsModalToggleValue">
              <LxValuePicker v-model="item.badgeType" variant="dropdown" :items="badgeTypeItems" />
            </LxRow>
            <LxRow label="badge" columnSpan="2" v-if="listActionsModalToggleValue">
              <LxTextInput v-model="item.badge" />
            </LxRow>

            <LxRow label="badgeIcon" columnSpan="2" v-if="listActionsModalToggleValue">
              <IconSelection v-model="item.badgeIcon" />
            </LxRow>
            <LxRow label="badgeTitle" columnSpan="2" v-if="listActionsModalToggleValue">
              <LxTextInput v-model="item.badgeTitle" />
            </LxRow>

            <LxRow label="destructive" v-if="listActionsModalToggleValue">
              <LxToggle v-model="item.destructive" />
            </LxRow>
            <LxRow label="disabled" v-if="listActionsModalToggleValue">
              <LxToggle v-model="item.disabled" />
            </LxRow>
            <LxRow label="loading" v-if="listActionsModalToggleValue">
              <LxToggle v-model="item.loading" />
            </LxRow>
            <LxRow label="busy" v-if="listActionsModalToggleValue">
              <LxToggle v-model="item.busy" />
            </LxRow>
          </template>
        </LxAppendableList>
        <LxAppendableList
          v-else-if="isActionDefinitionsForToolbar"
          ref="editorList"
          v-model="editorModel"
          :columnCount="8"
          requiredMode="required-asterisk"
          :toolbarActionDefinitions="[
            {
              id: 'advanced',
              kind: 'toggle',
              value: selectionModalToggleValue,
              title: texts.showAllFields,
            },
          ]"
          :texts="getAppendableListTexts()"
          @toolbarActionClick="(_, x) => (selectionModalToggleValue = x)"
        >
          <template #customItem="{ item }">
            <LxRow label="id" columnSpan="2" :required="true">
              <LxTextInput
                v-model="item.id"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.id"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.id"
              />
            </LxRow>
            <LxRow label="name" columnSpan="2" :required="true">
              <LxTextInput
                v-model="item.name"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.name"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.name"
              />
            </LxRow>

            <LxRow label="icon" columnSpan="2">
              <IconSelection v-model="item.icon" :iconSet="item?.iconSet" />
            </LxRow>

            <LxRow label="kind" columnSpan="2" :required="!isActionDefinitionsForToolbar">
              <LxValuePicker
                v-model="item.kind"
                variant="dropdown"
                :items="actionDefinitionsKindItems"
                :nullable="isActionDefinitionsForToolbar"
                :invalid="!!actionDefinitionsErrors?.[item?._lx_appendableKey]?.kind"
                :invalidationMessage="actionDefinitionsErrors?.[item?._lx_appendableKey]?.kind"
              />
            </LxRow>
            <LxRow label="iconSet" columnSpan="2" v-if="selectionModalToggleValue">
              <LxValuePicker v-model="item.iconSet" variant="dropdown" :items="iconSetItems" />
            </LxRow>
            <LxRow label="title" columnSpan="2" v-if="selectionModalToggleValue">
              <LxTextInput v-model="item.title" />
            </LxRow>
            <LxRow label="area" columnSpan="2" v-if="selectionModalToggleValue">
              <LxValuePicker
                v-model="item.area"
                :items="AREA_OPTIONS"
                :nullable="true"
                variant="dropdown"
              />
            </LxRow>
            <LxRow label="value" columnSpan="2" v-if="selectionModalToggleValue">
              <LxToggle v-model="item.value" />
            </LxRow>

            <LxRow label="badgeType" columnSpan="2" v-if="selectionModalToggleValue">
              <LxValuePicker v-model="item.badgeType" variant="dropdown" :items="badgeTypeItems" />
            </LxRow>
            <LxRow label="badge" columnSpan="2" v-if="selectionModalToggleValue">
              <LxTextInput v-model="item.badge" />
            </LxRow>

            <LxRow label="badgeIcon" columnSpan="2" v-if="selectionModalToggleValue">
              <IconSelection v-model="item.badgeIcon" />
            </LxRow>
            <LxRow label="badgeTitle" columnSpan="2" v-if="selectionModalToggleValue">
              <LxTextInput v-model="item.badgeTitle" />
            </LxRow>

            <LxRow label="groupId" columnSpan="2" v-if="selectionModalToggleValue">
              <LxTextInput v-model="item.groupId" />
            </LxRow>

            <LxRow label="priority" columnSpan="2" v-if="selectionModalToggleValue">
              <LxTextInput v-model="item.priority" mask="integer" :convertToString="false" />
            </LxRow>

            <LxRow label="nonResponsive" columnSpan="2" v-if="selectionModalToggleValue">
              <LxToggle v-model="item.nonResponsive" />
            </LxRow>

            <LxRow label="destructive" v-if="selectionModalToggleValue">
              <LxToggle v-model="item.destructive" />
            </LxRow>
            <LxRow label="disabled" v-if="selectionModalToggleValue">
              <LxToggle v-model="item.disabled" />
            </LxRow>
            <LxRow label="loading" v-if="selectionModalToggleValue">
              <LxToggle v-model="item.loading" />
            </LxRow>
            <LxRow label="busy" v-if="selectionModalToggleValue">
              <LxToggle v-model="item.busy" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>

      <template v-if="name === 'items'">
        <div v-if="isListOrDataGrid()" class="items-modal-grid">
          <LxTextArea
            v-model="editorModel"
            :rows="20"
            :dynamicHeight="true"
            :invalid="!!itemsInvalidMessage"
            :invalidationMessage="itemsInvalidMessage"
          />
          <div class="pseudo-form">
            <div
              v-for="key in Object.keys(componentPropsDefinitions ?? {})?.filter((key) =>
                key?.includes('Attribute')
              )"
              :key="key"
            >
              <label :for="key">{{ key }}</label>
              <LxTextInput v-model="model[key]" :id="key" />
            </div>
          </div>
        </div>

        <LxAppendableList
          v-else
          ref="editorList"
          v-model="editorModel"
          :columnCount="4"
          requiredMode="required-asterisk"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <template v-if="componentName === 'LxContentSwitcher'">
              <LxRow label="id" :required="true">
                <LxTextInput
                  v-model="item[props.modelValue?.idAttribute || 'id']"
                  :invalid="
                    !!editorFieldErrors[item._lx_appendableKey]?.[
                      props.modelValue?.idAttribute || 'id'
                    ]
                  "
                  :invalidationMessage="
                    editorFieldErrors[item._lx_appendableKey]?.[
                      props.modelValue?.idAttribute || 'id'
                    ]
                  "
                />
              </LxRow>
              <LxRow label="name" :required="true">
                <LxTextInput v-model="item[props.modelValue?.nameAttribute || 'name']" />
              </LxRow>
              <LxRow label="icon">
                <IconSelection v-model="item.icon" :iconSet="item?.iconSet" />
              </LxRow>
              <LxRow label="iconSet">
                <LxValuePicker v-model="item.iconSet" variant="dropdown" :items="iconSetItems" />
              </LxRow>
            </template>
            <template v-else>
              <LxRow label="id" columnSpan="1" :required="true">
                <LxTextInput
                  v-model="item[props.modelValue?.idAttribute || 'id']"
                  :invalid="
                    !!editorFieldErrors[item._lx_appendableKey]?.[
                      props.modelValue?.idAttribute || 'id'
                    ]
                  "
                  :invalidationMessage="
                    editorFieldErrors[item._lx_appendableKey]?.[
                      props.modelValue?.idAttribute || 'id'
                    ]
                  "
                />
              </LxRow>
              <LxRow label="name" columnSpan="2">
                <LxTextInput v-model="item[props.modelValue?.nameAttribute || 'name']" />
              </LxRow>
              <LxRow label="description" columnSpan="1">
                <LxTextInput
                  v-model="item[props.modelValue?.descriptionAttribute || 'description']"
                />
              </LxRow>
            </template>
          </template>
        </LxAppendableList>
      </template>
      <template v-if="name === 'groupDefinitions' || name === 'columnDefinitions'">
        <LxAppendableList
          v-if="props.name === 'groupDefinitions'"
          ref="editorList"
          v-model="editorModel"
          :columnCount="3"
          requiredMode="none"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id">
              <LxTextInput v-model="item.id" />
            </LxRow>
            <LxRow label="name">
              <LxTextInput v-model="item.name" />
            </LxRow>
            <LxRow label="badge">
              <LxTextInput v-model="item.badge" />
            </LxRow>
            <LxRow label="badgeIcon">
              <IconSelection v-model="item.badgeIcon" />
            </LxRow>

            <LxRow label="badgeType">
              <LxValuePicker v-model="item.badgeType" variant="dropdown" :items="badgeTypeItems" />
            </LxRow>
            <LxRow label="badgeTitle">
              <LxTextInput v-model="item.badgeTitle" />
            </LxRow>
            <!-- TODO: missing expanded attribute -->
          </template>
        </LxAppendableList>

        <LxAppendableList
          v-else
          ref="editorList"
          v-model="editorModel"
          :columnCount="4"
          requiredMode="none"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id">
              <LxTextInput v-model="item.id" />
            </LxRow>
            <LxRow label="attributeName">
              <LxTextInput v-model="item.attributeName" />
            </LxRow>
            <LxRow label="attributeDescription">
              <LxTextInput v-model="item.attributeDescription" />
            </LxRow>
            <LxRow label="name">
              <LxTextInput v-model="item.name" />
            </LxRow>
            <LxRow label="title">
              <LxTextInput v-model="item.title" />
            </LxRow>
            <!-- TODO: add dictionary attribute -->

            <LxRow label="kind">
              <LxValuePicker
                v-model="item.kind"
                variant="dropdown"
                :items="columnDefinitionsKinds"
                :nullable="true"
              />
            </LxRow>

            <LxRow label="type">
              <LxValuePicker
                v-model="item.type"
                variant="dropdown"
                :items="columnDefinitionsTypes"
                :nullable="true"
              />
            </LxRow>
            <LxRow label="size">
              <LxValuePicker
                v-model="item.size"
                variant="dropdown"
                :items="columnDefinitionsSizes"
                :nullable="true"
              />
            </LxRow>

            <!-- TODO: add "option" attribute -->

            <LxRow label="sortingTooltips">
              <LxTextInput v-model="item.sortingTooltips" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>

      <template v-if="name === 'texts'">
        <LxForm :columnCount="3" kind="stripped">
          <LxRow columnSpan="3" :hideLabel="true">
            <LxStack horizontalAlignment="stretch">
              <LxTextInput
                v-model="textSearchModel"
                kind="search"
                :placeholder="texts.searchText"
              />
              <LxEmptyState
                :label="`${texts?.notFoundSearch} ${textSearchModel}`"
                v-if="!Object.keys(filteredTextsSchema?.properties || {}).length"
              />
            </LxStack>
          </LxRow>
          <LxFormBuilder v-model="editorModel" :schema="filteredTextsSchema" />
        </LxForm>
      </template>

      <template v-if="name === 'badgeDefinitions'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="3"
          requiredMode="none"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id">
              <LxTextInput v-model="item.id" />
            </LxRow>
            <LxRow label="name">
              <LxTextInput v-model="item.name" />
            </LxRow>
            <LxRow label="icon">
              <IconSelection v-model="item.icon" :iconSet="item?.iconSet" />
            </LxRow>
            <LxRow label="iconSet">
              <LxValuePicker v-model="item.iconSet" :items="iconSetItems" variant="dropdown" />
            </LxRow>
            <LxRow label="title">
              <LxTextInput v-model="item.title" />
            </LxRow>
            <LxRow label="type">
              <LxValuePicker
                v-model="item.type"
                :items="badgeDefinitionTypeItems"
                variant="dropdown"
                :nullable="true"
              />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>

      <template v-if="name === 'verticalConfig' || name === 'horizontalConfig'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="4"
          requiredMode="none"
          :texts="getAppendableListTexts()"
          @update:modelValue="addDefaultValues"
        >
          <template #customItem="{ item, index }">
            <LxRow>
              <p class="lx-data">
                {{ props.name === 'verticalConfig' ? texts?.row : texts?.column }} {{ index + 1 }}
              </p>
            </LxRow>
            <LxRow :label="texts?.autoSize">
              <LxToggle v-model="item.auto" />
            </LxRow>
            <LxRow :label="texts?.sizeRatio" v-if="!item?.auto">
              <LxTextInput v-model="item.value" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>

      <template v-if="name === 'dictionary'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="componentName === 'LxStateDisplay' ? 4 : 3"
          requiredMode="required-asterisk"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <template v-if="componentName === 'LxDateTimePicker'">
              <LxRow label="id" required>
                <LxTextInput
                  v-model="item.id"
                  :invalid="!!editorFieldErrors[item._lx_appendableKey]?.id"
                  :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.id"
                />
              </LxRow>

              <LxRow label="name">
                <LxTextInput v-model="item.name" />
              </LxRow>
              <LxRow label="displayType">
                <LxValuePicker
                  v-model="item.displayType"
                  :items="dictionaryTypes"
                  :nullable="true"
                  variant="dropdown"
                />
              </LxRow>
            </template>

            <template v-if="componentName === 'LxStateDisplay'">
              <LxRow label="value">
                <LxTextInput v-model="item.value" />
              </LxRow>
              <LxRow label="displayName">
                <LxTextInput v-model="item.displayName" />
              </LxRow>
              <LxRow label="displayType">
                <LxValuePicker
                  v-model="item.displayType"
                  variant="dropdown"
                  :nullable="true"
                  :items="dictionaryTypes"
                />
              </LxRow>
              <LxRow label="displayShape">
                <LxValuePicker
                  v-model="item.displayShape"
                  variant="dropdown"
                  :nullable="true"
                  :items="stateDisplayShapes"
                />
              </LxRow>
            </template>
            <template v-if="componentName === 'LxMarkdownTextArea'">
              <LxRow label="id" required>
                <LxTextInput
                  v-model="item.id"
                  :invalid="!!editorFieldErrors[item._lx_appendableKey]?.id"
                  :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.id"
                />
              </LxRow>
              <LxRow label="name">
                <LxTextInput v-model="item.name" />
              </LxRow>
              <LxRow label="description">
                <LxTextInput v-model="item.description" />
              </LxRow>
              <LxRow label="value">
                <LxTextInput v-model="item.value" />
              </LxRow>

              <LxRow label="displayType">
                <LxValuePicker
                  v-model="item.displayType"
                  variant="dropdown"
                  :nullable="true"
                  :items="dictionaryTypes"
                />
              </LxRow>
            </template>
          </template>
        </LxAppendableList>
      </template>
      <template v-if="ACTION_GROUP_DEFINITION_PROPS.includes(name)">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="3"
          requiredMode="required-asterisk"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id" required>
              <LxTextInput
                v-model="item.id"
                :invalid="!!editorFieldErrors[item._lx_appendableKey]?.id"
                :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.id"
              />
            </LxRow>
            <LxRow label="name">
              <LxTextInput v-model="item.name" />
            </LxRow>
            <LxRow label="area">
              <LxValuePicker
                v-model="item.area"
                variant="dropdown"
                :nullable="true"
                :items="AREA_OPTIONS"
              />
            </LxRow>
            <LxRow label="nested">
              <LxToggle v-model="item.nested" />
            </LxRow>
            <LxRow label="icon" v-if="item.nested">
              <IconSelection v-model="item.icon" :iconSet="item?.iconSet" />
            </LxRow>
            <LxRow label="iconSet" v-if="item.nested">
              <LxValuePicker v-model="item.iconSet" variant="dropdown" :items="iconSetItems" />
            </LxRow>
            <LxRow label="disabled" v-if="item.nested">
              <LxToggle v-model="item.disabled" />
            </LxRow>
            <LxRow label="kind">
              <LxValuePicker
                v-model="item.kind"
                variant="dropdown"
                :nullable="true"
                :items="GROUP_KIND_OPTIONS"
              />
            </LxRow>
            <LxRow label="groupId">
              <LxTextInput v-model="item.groupId" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>
      <template v-if="name === 'specialDates'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="3"
          requiredMode="required-asterisk"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="category" required>
              <LxTextInput
                v-model="item.category"
                :invalid="!!editorFieldErrors[item._lx_appendableKey]?.category"
                :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.category"
              />
            </LxRow>
            <LxRow label="dates">
              <LxAppendableListSimple v-model="item.dates" :texts="getAppendableListTexts()">
                <template #customItem="{ index }">
                  <LxRow hideLabel> <LxDateTimePicker v-model="item.dates[index]" /> </LxRow>
                </template>
              </LxAppendableListSimple>
            </LxRow>
          </template>
        </LxAppendableList>
      </template>
      <template v-if="name === 'itemsStates'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="componentName === 'LxList' ? 8 : 4"
          requiredMode="required-asterisk"
          :toolbarActionDefinitions="
            componentName === 'LxList'
              ? []
              : [
                  {
                    id: 'advanced',
                    kind: 'toggle',
                    value: itemsStatesModalToggleValue,
                    title: texts.showAllFields,
                  },
                ]
          "
          :texts="getAppendableListTexts()"
          @toolbarActionClick="(_, x) => (itemsStatesModalToggleValue = x)"
        >
          <template #customItem="{ item }">
            <template v-if="componentName === 'LxList'">
              <LxRow label="id" required columnSpan="4">
                <LxValuePicker
                  v-model="item.id"
                  variant="dropdown"
                  :nullable="true"
                  :items="getListItemsIds()"
                  :invalid="!!editorFieldErrors[item._lx_appendableKey]?.id"
                  :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.id"
                />
              </LxRow>
              <LxRow label="expanded">
                <LxToggle v-model="item.expanded" />
              </LxRow>
              <LxRow label="busy">
                <LxToggle v-model="item.busy" />
              </LxRow>
              <LxRow label="invalid">
                <LxToggle v-model="item.invalid" />
              </LxRow>
              <LxRow label="disabled">
                <LxToggle v-model="item.disabled" />
              </LxRow>
            </template>
            <template v-else>
              <LxRow label="id" required>
                <LxValuePicker
                  v-model="item.id"
                  variant="dropdown"
                  :nullable="true"
                  :items="getListItemsIds()"
                  :invalid="!!editorFieldErrors[item._lx_appendableKey]?.id"
                  :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.id"
                />
              </LxRow>
              <LxRow label="description" columnSpan="2">
                <LxTextInput v-model="item.description" />
              </LxRow>
              <LxRow label="busy">
                <LxToggle v-model="item.busy" />
              </LxRow>
              <LxRow label="loading">
                <LxToggle v-model="item.loading" />
              </LxRow>
              <LxRow label="draft">
                <LxToggle v-model="item.draft" />
              </LxRow>

              <LxRow label="invalid">
                <LxToggle v-model="item.invalid" />
              </LxRow>
              <LxRow label="invalidDescription">
                <LxTextInput v-model="item.invalidDescription" />
              </LxRow>
              <LxRow label="loaderKind" v-if="itemsStatesModalToggleValue">
                <LxValuePicker
                  v-model="item.loaderKind"
                  variant="dropdown"
                  :nullable="true"
                  :items="[
                    { id: 'indeterminate', name: 'indeterminate' },
                    { id: 'progress', name: 'progress' },
                  ]"
                />
              </LxRow>
              <LxRow label="value" v-if="itemsStatesModalToggleValue">
                <LxTextInput v-model="item.value" mask="decimal" />
              </LxRow>
              <LxRow label="faked" v-if="itemsStatesModalToggleValue">
                <LxToggle v-model="item.faked" />
              </LxRow>
              <LxRow label="fakedDuration" v-if="itemsStatesModalToggleValue">
                <LxTextInput v-model="item.fakedDuration" mask="integer" />
              </LxRow>
            </template>
          </template>
        </LxAppendableList>
      </template>
      <template v-if="name === 'allowedFileExtensions' || name === 'searchAttributes'">
        <LxAppendableListSimple
          ref="editorList"
          v-model="editorModel"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ index }">
            <LxRow :hideLabel="true">
              <LxTextInput
                v-model="editorModel[index]"
                :placeholder="name === 'allowedFileExtensions' ? '.pdf' : ''"
              />
            </LxRow>
          </template>
        </LxAppendableListSimple>
      </template>
      <template v-if="name === 'fastFilters'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="2"
          requiredMode="required-asterisk"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id" required>
              <LxTextInput
                v-model="item[model.fastIdAttribute]"
                :invalid="!!editorFieldErrors[item._lx_appendableKey]?.id"
                :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.id"
              />
            </LxRow>
            <LxRow label="name">
              <LxTextInput v-model="item[model.fastNameAttribute]" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>

      <template v-if="name === 'searchItems'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="2"
          requiredMode="required-asterisk"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id" required>
              <LxTextInput
                v-model="item.id"
                :invalid="!!editorFieldErrors[item._lx_appendableKey]?.id"
                :invalidationMessage="editorFieldErrors[item._lx_appendableKey]?.id"
              />
            </LxRow>
            <LxRow label="name">
              <LxTextInput v-model="item.name" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>
      <template v-if="name === 'customAttributes'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="2"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="name" required>
              <LxTextInput v-model="item.name" />
            </LxRow>
            <LxRow label="attributeName">
              <LxTextInput v-model="item.attributeName" />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>

      <template v-if="name === 'preloadedItems'">
        <LxAppendableList
          ref="editorList"
          v-model="editorModel"
          :columnCount="4"
          requiredMode="required-asterisk"
          :texts="getAppendableListTexts()"
        >
          <template #customItem="{ item }">
            <LxRow label="id" required>
              <LxTextInput
                v-model="item[props.modelValue?.idAttribute || 'id']"
                :invalid="
                  !!editorFieldErrors[item._lx_appendableKey]?.[
                    props.modelValue?.idAttribute || 'id'
                  ]
                "
                :invalidationMessage="
                  editorFieldErrors[item._lx_appendableKey]?.[props.modelValue?.idAttribute || 'id']
                "
              />
            </LxRow>
            <LxRow label="name" columnSpan="2">
              <LxTextInput v-model="item[props.modelValue?.nameAttribute || 'name']" />
            </LxRow>
            <LxRow label="description">
              <LxTextInput
                v-model="item[props.modelValue?.descriptionAttribute || 'description']"
              />
            </LxRow>
          </template>
        </LxAppendableList>
      </template>
    </LxModal>
  </template>
</template>
