import { lxFormatUtils } from '@dativa-lv/lx-ui';
import { isDate, selectRowComponent } from '@/utils/componentSelectUtils';

export { isDate };

export function getStackProps(config) {
  return {
    orientation: config?.orientation,
    kind: config?.kind,
    mode: config?.mode,
    horizontalAlignment: config?.horizontalAlignment,
    verticalAlignment: config?.verticalAlignment,
    horizontalConfig: config?.horizontalConfig,
    verticalConfig: config?.verticalConfig,
  };
}

// eslint-disable-next-line no-underscore-dangle
const appendableKey = (item) => item?._lx_appendableKey;

export function applyAppendableListDefaults(items, schema, previousItems) {
  if (items === undefined || items === null) return [];
  if (!Array.isArray(items)) return items;

  const previousArray = Array.isArray(previousItems) ? previousItems : [];
  const previous = new Set(previousArray);
  const previousKeys = new Set(previousArray.map(appendableKey));
  let changed = false;
  const result = items.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
    const key = appendableKey(item);
    const previousAtIndex = previousArray[index];
    // LX/UI assigns item keys on mount, so existing items may initially have no key.
    if (
      previous.has(item) ||
      (key !== undefined && key !== null && previousKeys.has(key)) ||
      (previousAtIndex && appendableKey(previousAtIndex) == null)
    ) {
      return item;
    }
    // eslint-disable-next-line no-use-before-define
    const updated = applyFormDefaults(item, schema.items);
    if (updated !== item) changed = true;
    return updated;
  });
  return changed ? result : items;
}

export function applyFormDefaults(model, schema) {
  let result = model;
  const set = (key, value) => {
    if (result === model) result = { ...model };
    result[key] = value;
  };

  Object.entries(schema?.properties || {}).forEach(([key, property]) => {
    let value = result[key];
    if (property?.lx?.displayType === 'dateTimeRange' && (value === undefined || value === null)) {
      value = {};
      set(key, value);
    }
    if (
      property?.default !== undefined &&
      (value === undefined || value === null || (Array.isArray(value) && value.length === 0))
    ) {
      value =
        property.default !== null && typeof property.default === 'object'
          ? lxFormatUtils.objectClone(property.default)
          : property.default;
      set(key, value);
    }
    if (property?.properties && ['stack', 'loaderView'].includes(property?.lx?.displayType)) {
      const current = value || {};
      const updated = applyFormDefaults(current, property);
      if (updated !== value) set(key, updated);
    }
    if (selectRowComponent(property, { value }) === 'appendableList') {
      const updated = applyAppendableListDefaults(value, property);
      if (updated !== value) set(key, updated);
    }
  });
  return result;
}

/**
 * Converts list custom item `lx.modelPath` (model dot notation from the root) into keys relative to the list row.
 * The path has to start with the model path of the list.
 * e.g. ('list.person.firstName', 'list') -> ['person', 'firstName']
 * e.g. ('list', 'list') -> [] (the row itself)
 * @param {string} modelPath - Model path from the root, e.g. 'list.name'.
 * @param {string} listPath - Model path of the list, e.g. 'list'.
 * @returns {string[] | null} Row relative keys, or null if the path doesn't point inside the list row.
 */
export function getListRowKeys(modelPath, listPath) {
  if (typeof modelPath !== 'string' || typeof listPath !== 'string') return null;
  const parts = modelPath.split('.').filter(Boolean);
  const listParts = listPath.split('.').filter(Boolean);
  if (!parts.length || !listParts.length || parts.length < listParts.length) return null;
  if (listParts.some((part, index) => parts[index] !== part)) return null;

  return parts.slice(listParts.length);
}

/**
 * Resolves the value in the list row referenced by `lx.modelPath`.
 * @param {string} modelPath - Model path from the root, e.g. 'list.name'.
 * @param {object} row - Current list row.
 * @param {string} listPath - Model path of the list, e.g. 'list'.
 * @returns {*} Referenced value or undefined.
 */
export function resolveListModelPath(modelPath, row, listPath) {
  const keys = getListRowKeys(modelPath, listPath);
  if (!keys) return undefined;

  return keys.reduce(
    (value, key) => (value === null || value === undefined ? undefined : value[key]),
    row
  );
}

// LxAutoComplete emits the selected items; builder models keep their ids
export function toAutoCompleteIds(value, idAttribute = 'id') {
  const toId = (item) => (item !== null && typeof item === 'object' ? item[idAttribute] : item);
  return Array.isArray(value) ? value.map(toId) : toId(value ?? null);
}
