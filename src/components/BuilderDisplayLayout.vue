<script setup>
import { LxStack } from '@dativa-lv/lx-ui';
import { getStackProps } from '@/utils/builderUtils';
import LxFormBuilderListItem from '@/components/FormBuilderListItem.vue';

const props = defineProps({
  id: { type: String, default: undefined },
  properties: { type: Object, default: () => ({}) },
  item: { type: Object, default: () => ({}) },
  row: { type: Object, default: null },
  listPath: { type: String, default: null },
  useStyles: { type: Boolean, default: false },
  nested: { type: Boolean, default: true },
  depth: { type: Number, default: 0 },
  searchString: { type: String, default: '' }, // Search string for LxSearchableText component
  builderOptions: { type: Object, default: () => ({}) },
});

const stackId = (name) => (props.id ? `${props.id}-${name}` : undefined);

function optionsFor(name) {
  const path = props.builderOptions?.customItemPath;
  return path
    ? { ...props.builderOptions, customItemPath: `${path}.${name}` }
    : props.builderOptions;
}

function childOptions(name) {
  const options = optionsFor(name);
  return {
    ...options,
    ...(options?.componentStack && {
      componentStack: [...options.componentStack, { id: stackId(name), name: 'LxStack' }],
    }),
    ...(options?.customItemPath && {
      customItemPath: `${options.customItemPath}.properties`,
    }),
  };
}
</script>

<template>
  <template v-for="(node, name) in properties" :key="name">
    <LxStack
      v-if="nested && depth < 2 && node?.lx?.displayType === 'stack'"
      :id="stackId(name)"
      v-bind="getStackProps(node.lx)"
      :builderOptions="optionsFor(name)"
    >
      <BuilderDisplayLayout
        :id="stackId(name)"
        :properties="node.properties"
        :item="item?.[name]"
        :row="row"
        :listPath="listPath"
        :useStyles="useStyles"
        :depth="depth + 1"
        :searchString="searchString"
        :builderOptions="childOptions(name)"
      />
    </LxStack>
    <LxFormBuilderListItem
      v-else
      :itemValue="node"
      :itemName="name"
      :item="item"
      :row="row"
      :listPath="listPath"
      :useStyles="useStyles"
      :searchString="searchString"
      :builderOptions="optionsFor(name)"
    />
  </template>
</template>
