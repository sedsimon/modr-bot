import { describe, test, expect } from '@jest/globals';
import setAdrTitle from '../../lib/setAdrTitle.js';
import { loadADRFixture, parseADRMarkdown } from '../utils/testHelpers.js';

describe('setAdrTitle', () => {
  test('replaces the level-one heading without changing metadata or sections', async () => {
    const { ast } = await loadADRFixture('complex-structure.md');
    const [metadata, , ...sections] = structuredClone(ast.children);

    setAdrTitle({ title: 'Revised decision' })(ast);

    expect(ast.children[1]).toMatchObject({
      type: 'heading',
      depth: 1,
      children: [{ type: 'text', value: 'Revised decision' }]
    });
    expect(ast.children[0]).toEqual(metadata);
    expect(ast.children.slice(2)).toEqual(sections);
  });

  test.each([
    ['an empty string', ''],
    ['a long title', 'a'.repeat(10000)],
    ['Unicode and Markdown characters', '决策 #3: **API** & [data] 🚀']
  ])('preserves %s as literal title text', async (_, title) => {
    const ast = await parseADRMarkdown('# Original title');

    setAdrTitle({ title })(ast);

    expect(ast.children[0].children[0].value).toBe(title);
  });

  test('leaves a document without a level-one heading alone', async () => {
    const ast = await parseADRMarkdown('## Problem\n\nSome context.');
    const original = structuredClone(ast);

    setAdrTitle({ title: 'Unused' })(ast);

    expect(ast).toEqual(original);
  });

  test('throws for a heading without a text child', async () => {
    const ast = await parseADRMarkdown('#');
    expect(() => setAdrTitle({ title: 'New' })(ast)).toThrow(TypeError);
  });

  test('throws for null options without overwriting the title', async () => {
    const ast = await parseADRMarkdown('# Original');
    expect(() => setAdrTitle(null)(ast)).toThrow(TypeError);
    expect(ast.children[0].children[0].value).toBe('Original');
  });
});
