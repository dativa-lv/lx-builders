/* eslint-disable no-restricted-imports */
import { describe, test, expect, beforeAll } from 'vitest';
import { mountView, locations, until, getAtPath, stableHtml, countIn } from './helpers/viewBuilder';

// CATALOG=<substring of catalog file name> runs only the matching catalog files (handy while writing one)
const onlyCatalog = process.env.CATALOG || '';
const catalog = Object.entries(import.meta.glob('./catalog/*.js', { eager: true }))
  .filter(([file]) => file.includes(onlyCatalog))
  .flatMap(([file, mod]) => (mod.default || []).map((entry) => ({ ...entry, file })));

const exceptionOf = (entry, loc) => entry.exceptions?.[loc.key] ?? entry.exceptions?.['*'];

test('catalog entries have unique keys and a selector', () => {
  const keys = catalog.map((entry) => entry.key);
  expect(keys.length).toBeGreaterThan(0);
  expect(new Set(keys).size).toBe(keys.length);
  catalog.forEach((entry) => {
    expect(entry.leaf, entry.key).toBeTruthy();
    expect(typeof entry.selector, entry.key).toBe('string');
  });
});

test('mounts the view inside the LX application root', async () => {
  const { wrapper } = mountView({ type: 'object', properties: {} });
  await until(() => expect(wrapper.find('.lx-view-layout').exists()).toBe(true));
  const lxRoot = wrapper.find('.lx-view-layout').element.closest('.lx');
  expect(lxRoot).not.toBeNull();
  expect(document.body.contains(lxRoot)).toBe(true);
});

describe.each(locations)('$key', (loc) => {
  // the same location without the leaf, mounted with the same stubs as the entry (cached per stub set)
  const baselines = new Map();
  const baselineOf = (global) => {
    const key = JSON.stringify(global?.stubs ?? null);
    if (!baselines.has(key)) {
      baselines.set(
        key,
        (async () => {
          const { schema, model } = loc.build(undefined);
          const { wrapper } = mountView(schema, { model, global });
          const html = await stableHtml(wrapper, { quiet: 1000 });
          wrapper.unmount();
          return html;
        })()
      );
    }
    return baselines.get(key);
  };

  beforeAll(() => baselineOf(undefined));

  const added = (wrapper, selector, baseline) =>
    wrapper.findAll(selector).length - countIn(baseline, selector);

  test.each(catalog)('renders $key', async (entry) => {
    const { schema, model } = loc.build(entry.leaf, entry.value);
    const { wrapper } = mountView(schema, {
      model,
      props: entry.props,
      global: entry.global,
    });
    const exception = exceptionOf(entry, loc);
    const baseline = await baselineOf(entry.global);

    if (exception) {
      const expected = exception.expected === undefined ? '.lx-placeholder' : exception.expected;
      if (expected) {
        await until(() => {
          expect(added(wrapper, expected, baseline)).toBeGreaterThan(0);
        });
      }
      await stableHtml(wrapper);
      expect(added(wrapper, entry.selector, baseline)).toBe(0);
      return;
    }

    await until(() => {
      expect(added(wrapper, entry.selector, baseline)).toBe(entry.count ?? 1);
    });
  });

  test.each(catalog.filter((entry) => entry.edit))('edits $key', async (entry) => {
    if (exceptionOf(entry, loc)) return;
    const { schema, model, path } = loc.build(entry.leaf, entry.value);
    const { wrapper, getModel } = mountView(schema, {
      model,
      props: entry.props,
      global: entry.global,
    });
    const baseline = await baselineOf(entry.global);
    await until(() => {
      expect(added(wrapper, entry.selector, baseline)).toBe(entry.count ?? 1);
    });
    await entry.edit({ wrapper, until });
    await until(() => {
      expect(getAtPath(getModel(), path)).toEqual(entry.expected);
    });
  });
});
