import { describe, expect, it } from 'vitest';
import { Config } from '../../config.js';
import { Task } from '../../task.js';
import { getRawTask, TASK_TYPES } from '../../adapters/parsers/task/CardContentParser.js';
import { HashStyleTaskParser } from '../../adapters/parsers/task/HashStyleTaskParser.js';
import { MarkdownStyleTaskParser } from '../../adapters/parsers/task/MarkdownStyleTaskParser.js';
import { CodeStyleTaskParser } from '../../adapters/parsers/task/CodeStyleTaskParser.js';

const values = [1e21, -1e21, Number.MAX_VALUE, -Number.MAX_VALUE,
  Number.MIN_VALUE, -Number.MIN_VALUE, 0, -0, 12.5, -12.5];
const normalized = value => value === 0 ? 0 : value;

describe.each([
  { name: 'hash', type: TASK_TYPES.HASHTAG, Parser: HashStyleTaskParser, tokenPrefix: '#', beforeText: '## ' },
  { name: 'link', type: TASK_TYPES.MARKDOWN, Parser: MarkdownStyleTaskParser, tokenPrefix: '#', beforeText: '## ' },
  { name: 'code', type: TASK_TYPES.CODE, Parser: CodeStyleTaskParser, tokenPrefix: '', beforeText: '// ' },
])('existing $name order syntax', ({ type, Parser, tokenPrefix, beforeText }) => {
  it.each([undefined, null, ''])('preserves missing order %s without emitting a literal value', order => {
    const config = Config.newDefaultConfig({ keepEmptyPriority: true, settings: { cards: { orderMeta: false } } });
    const raw = getRawTask({ type, tokenPrefix, beforeText, orderMeta: false, order, list: 'TODO', text: 'Keep this title' });
    const parsed = new Parser(config).parseLine(raw, 1);
    expect(parsed, raw).toBeDefined();
    expect(parsed.text).toBe('Keep this title');
    expect(new Task(config, parsed, true).order).toBeUndefined();
  });

  it.each(values)('reads the numeric writer output for %s with the existing parser', order => {
    const config = Config.newDefaultConfig({ keepEmptyPriority: true, settings: { cards: { orderMeta: false } } });
    const raw = getRawTask({ type, tokenPrefix, beforeText, orderMeta: false, order, list: 'TODO', text: 'Keep this title' });
    const parsed = new Parser(config).parseLine(raw, 1);
    expect(parsed, raw).toBeDefined();
    expect(parsed.text).toBe('Keep this title');
    expect(new Task(config, parsed, true).order).toBe(normalized(order));
    expect(raw).not.toMatch(/e\+/);
  });
});

describe.each([false, true])('metadata order writer with existing order = %s', existing => {
  it.each(values)('round-trips %s and permits a second update without a stale exponent suffix', order => {
    const config = Config.newDefaultConfig({ keepEmptyPriority: true, settings: { cards: { orderMeta: true } } });
    const task = new Task(config, {
      text: 'Keep this title', list: 'TODO', order,
      description: ['<!--', ...(existing ? ['order:12'] : []), 'other:retained', '-->'],
      meta: existing ? { order: ['12'] } : {},
    }, true);
    task.updateOrderMeta(config);
    const content = task.descriptionString;
    const matched = new RegExp(Task.getMetaOrderRegex(config)).exec(content);
    expect(matched, content).not.toBeNull();
    expect(Number(matched[2] ?? matched[3])).toBe(normalized(order));
    expect(content).not.toMatch(/e\+/);
    expect(content).toContain('other:retained');

    task.order = 1.25;
    task.updateOrderMeta(config);
    expect(Task.parseMetaData(config, task.descriptionString).order).toEqual(['1.25']);
    expect(task.descriptionString).toContain('other:retained');
    expect(task.descriptionString.match(/order:/g)).toHaveLength(1);
  });
});

describe('previously written positive-exponent metadata', () => {
  it.each(['1e+21', '"1e+21"', '-1e+21'])('updates and clears the complete legacy token %s', value => {
    const config = Config.newDefaultConfig({ keepEmptyPriority: true, settings: { cards: { orderMeta: true } } });
    for (const order of [5, undefined]) {
      const task = new Task(config, { text: 'Title', list: 'TODO', order,
        description: ['<!--', `order:${value}`, 'other:retained', '-->'], meta: { order: [value] } }, true);
      task.updateOrderMeta(config);
      expect(task.descriptionString).not.toContain('e+21');
      expect(Task.parseMetaData(config, task.descriptionString).order).toEqual(order === undefined ? undefined : ['5']);
      expect(task.descriptionString).toContain('other:retained');
    }
  });
});
