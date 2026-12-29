import { describe, test, expect } from '@jest/globals';
import YAML from 'yaml';
import { YAMLError } from 'yaml/util';
import setFrontmatter from '../../lib/setFrontmatter.js';
import { loadADRFixture, parseADRMarkdown } from '../utils/testHelpers.js';

describe('setFrontmatter', () => {
  const options = { impact: 'low', status: 'committed' };

  test('updates impact and status while preserving tags, dates and the Markdown body', async () => {
    const { ast } = await loadADRFixture('complex-structure.md');
    const original = YAML.parse(ast.children[0].value);
    const body = structuredClone(ast.children.slice(1));

    setFrontmatter(options)(ast);

    expect(YAML.parse(ast.children[0].value)).toEqual({ ...original, ...options });
    expect(ast.children.slice(1)).toEqual(body);
  });

  test('adds missing fields and round-trips nested data and YAML punctuation', async () => {
    const ast = await parseADRMarkdown(`---
review:
  owners: [Ada, 李]
  required: true
---
# Title`);
    const impact = 'Team: R&D #1\nSecond line';

    setFrontmatter({ impact, status: 'open' })(ast);

    expect(YAML.parse(ast.children[0].value)).toEqual({
      review: { owners: ['Ada', '李'], required: true },
      impact,
      status: 'open'
    });
  });

  test('leaves a document without YAML frontmatter alone', async () => {
    const { ast } = await loadADRFixture('invalid-no-frontmatter.md');
    const original = structuredClone(ast);

    setFrontmatter(options)(ast);

    expect(ast).toEqual(original);
  });

  test('propagates a YAML parse error without overwriting the source', async () => {
    const { ast } = await loadADRFixture('malformed-yaml.md');
    const original = ast.children[0].value;

    expect(() => setFrontmatter(options)(ast)).toThrow(YAMLError);
    expect(ast.children[0].value).toBe(original);
  });

  test('throws for empty frontmatter', async () => {
    const { ast } = await loadADRFixture('empty-frontmatter.md');
    expect(() => setFrontmatter(options)(ast)).toThrow(TypeError);
  });

  test('throws for a scalar instead of a YAML mapping', async () => {
    const ast = await parseADRMarkdown('---\ntrue\n---\n# Title');
    expect(() => setFrontmatter(options)(ast)).toThrow(TypeError);
  });

  test('throws for null options without overwriting existing fields', async () => {
    const { ast } = await loadADRFixture('0005-test-adr-minimal.md');
    expect(() => setFrontmatter(null)(ast)).toThrow(TypeError);
    expect(YAML.parse(ast.children[0].value)).toEqual({ status: 'open' });
  });
});
