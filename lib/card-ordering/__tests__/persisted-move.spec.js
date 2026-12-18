import { afterEach, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Config } from '../../config.js';
import { createFileSystemProject } from '../../project-factory.js';

const fixtures = [];
async function fixture(cards, { shared = false, keepEmptyPriority = false } = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'minimal-persisted-move-'));
  const config = Config.newDefaultConfig({ keepEmptyPriority, settings: { cards: {
    orderMeta: true, metaNewLine: true, defaultList: 'TODO', archiveCompleted: false,
  } } });
  const files = new Map();
  for (const [index, card] of cards.entries()) {
    const file = shared ? 'cards.md' : `${index}.md`;
    const content = `# #${card.list || 'TODO'} ${card.text}\n\nBody for ${card.text}.\n\n<!--\n${card.order == null ? '' : `order:${card.order}\n`}marker:${index}\n-->\n\n`;
    files.set(file, (files.get(file) || '') + content);
  }
  for (const [file, content] of files) await writeFile(path.join(root, file), content);
  const state = { root, projects: [] };
  fixtures.push(state);
  const open = async () => {
    const project = createFileSystemProject({ path: root, config, loadInstalledPlugins: () => {}, loadPluginsNotInstalled: () => {} });
    state.projects.push(project); await project.init(); return project;
  };
  const project = await open();
  const bytes = async () => Object.fromEntries(await Promise.all([...files.keys()].map(async file => [file, await readFile(path.join(root, file), 'utf8')])));
  const restart = async () => { await project.destroy(); return open(); };
  return { project, bytes, restart };
}
afterEach(async () => {
  for (const f of fixtures.splice(0)) {
    for (const p of f.projects) await p.destroy();
    await rm(f.root, { recursive: true, force: true });
  }
});
const titles = (project, list = 'TODO') => project.repo.getTasksInList(list).map(card => card.text);
const find = (project, text) => project.repo.getTasks().find(card => card.text === text);
const changed = (before, after) => Object.keys(before).filter(file => before[file] !== after[file]);

it('changes exactly one file despite a distant duplicate and survives restart', async () => {
  const f = await fixture([0, 10, 20, 20, 30, 40].map((order, i) => ({ text: ['A','B','C','D','E','Moving'][i], order })));
  const before = await f.bytes();
  await f.project.moveTask(find(f.project, 'Moving'), 'TODO', 1);
  expect(changed(before, await f.bytes())).toEqual(['5.md']);
  expect(titles(await f.restart())).toEqual(['A','Moving','B','C','D','E']);
});
it('persists a cross-list move even when its numeric order does not change', async () => {
  const f = await fixture([{ text: 'A', order: 0 }, { text: 'Z', order: 20 }, { text: 'Moving', order: 10, list: 'DOING' }]);
  const before = await f.bytes();
  await f.project.moveTask(find(f.project, 'Moving'), 'TODO', 1);
  expect(changed(before, await f.bytes())).toEqual(['2.md']);
  expect(titles(await f.restart())).toEqual(['A','Moving','Z']);
});
it('does not write or rewrite metadata on a same-list no-op', async () => {
  const f = await fixture([{ text: 'A', order: 10 }, { text: 'B', order: 20 }]);
  const before = await f.bytes();
  const write = vi.spyOn(f.project.repo, 'writeAndAdd');
  await f.project.moveTask(find(f.project, 'A'), 'TODO', 0);
  expect(write).not.toHaveBeenCalled();
  expect(await f.bytes()).toEqual(before);
});
it('removes numeric order when a missing-order title tie represents the move', async () => {
  const f = await fixture([{ text: 'Moving', order: 0 }, { text: 'Alpha' }, { text: 'Zulu' }], { keepEmptyPriority: true });
  const before = await f.bytes();
  await f.project.moveTask(find(f.project, 'Moving'), 'TODO', 1);
  const after = await f.bytes();
  expect(changed(before, after)).toEqual(['0.md']);
  expect(after['0.md']).not.toContain('order:');
  const reopened = await f.restart();
  expect(titles(reopened)).toEqual(['Alpha','Moving','Zulu']);
  expect(find(reopened, 'Moving').order).toBeUndefined();
});
it('preserves other card blocks when cards share a file', async () => {
  const f = await fixture([{ text: 'A', order: 0 }, { text: 'B', order: 10 }, { text: 'Moving', order: 20 }], { shared: true });
  const before = (await f.bytes())['cards.md'];
  await f.project.moveTask(find(f.project, 'Moving'), 'TODO', 1);
  const after = (await f.bytes())['cards.md'];
  expect(after.slice(0, after.indexOf('# #TODO Moving'))).toBe(before.slice(0, before.indexOf('# #TODO Moving')));
  expect(titles(await f.restart())).toEqual(['A','Moving','B']);
});
it('limits precision fallback changes to its nearest feasible window', async () => {
  const f = await fixture([{ text: 'A', order: 0 }, { text: 'Zulu', order: 1 }, { text: 'Alpha', order: 1 + Number.EPSILON }, { text: 'End', order: 10 }, { text: 'Moving', order: 20 }]);
  const before = await f.bytes();
  await f.project.moveTask(find(f.project, 'Moving'), 'TODO', 2);
  expect(changed(before, await f.bytes())).toEqual(['1.md','4.md']);
  expect(titles(await f.restart())).toEqual(['A','Zulu','Moving','Alpha','End']);
});
it.each([0, 1, 2])('persists start/middle/end position %i without unrelated changes', async position => {
  const f = await fixture([{ text: 'A', order: 0 }, { text: 'B', order: 10 }, { text: 'Moving', order: 20, list: 'DOING' }]);
  const before = await f.bytes();
  await f.project.moveTask(find(f.project, 'Moving'), 'TODO', position);
  expect(changed(before, await f.bytes())).toEqual(['2.md']);
  const expected=['A','B'];expected.splice(position,0,'Moving');
  expect(titles(await f.restart())).toEqual(expected);
});
