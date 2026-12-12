import { describe, expect, it } from 'vitest';
import { CATEGORIES, TOOLS, getLocalizedTools, getToolBySlug } from '@/lib/tools';
import { getDictionary } from '@/i18n/getDictionary';
import { calculateTextStatistics, convertToAllCases } from '@/lib/case-converter/converter';

const PERSIAN_RE = /[\u0600-\u06FF]/;

describe('ZebraCode Kit registry & i18n integrity', () => {
  it('registers 51 unique tools across valid categories', () => {
    const slugs = new Set(TOOLS.map((t) => t.slug));
    const categoryIds = new Set(CATEGORIES.map((c) => c.id));
    expect(TOOLS.length).toBeGreaterThanOrEqual(51);
    expect(slugs.size).toBe(TOOLS.length);
    for (const tool of TOOLS) {
      expect(categoryIds.has(tool.category)).toBe(true);
    }
  });

  it('has complete FA and EN dictionary entries with zero Persian badge leakage on EN', async () => {
    const [faDict, enDict] = await Promise.all([getDictionary('fa'), getDictionary('en')]);
    const faTools = getLocalizedTools(faDict);
    const enTools = getLocalizedTools(enDict);

    expect(faTools).toHaveLength(TOOLS.length);
    expect(enTools).toHaveLength(TOOLS.length);

    for (const tool of enTools) {
      expect(enDict.tools[tool.slug]).toBeDefined();
      expect(faDict.tools[tool.slug]).toBeDefined();
      expect(PERSIAN_RE.test(tool.title)).toBe(false);
      expect(PERSIAN_RE.test(tool.shortDescription)).toBe(false);
      if (tool.badge) {
        expect(PERSIAN_RE.test(tool.badge)).toBe(false);
      }
    }
  });

  it('resolves localized single tool metadata by slug', async () => {
    const enDict = await getDictionary('en');
    const tool = getToolBySlug('image-compressor', enDict);
    expect(tool).toBeDefined();
    expect(tool?.title).toBe('Online Image Compressor');
    expect(tool?.badge).toBe('Popular');
  });
});

describe('CaseConverter engine', () => {
  it('calculates text statistics and localized case results cleanly', () => {
    const stats = calculateTextStatistics('hello world\nsecond line');
    expect(stats.words).toBe(4);
    expect(stats.lines).toBe(2);
    expect(stats.charactersWithSpaces).toBe(23);

    const enResults = convertToAllCases('user profile token', 'en');
    const faResults = convertToAllCases('user profile token', 'fa');
    expect(enResults.length).toBeGreaterThan(5);
    expect(enResults.every((item) => Boolean(item.label && item.description))).toBe(true);
    expect(faResults.every((item) => Boolean(item.label && item.description))).toBe(true);
    expect(enResults.find((item) => item.id === 'camel')?.value).toBe('userProfileToken');
    expect(enResults.find((item) => item.id === 'snake')?.value).toBe('user_profile_token');
  });
});
