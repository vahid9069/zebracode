import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const toolsModule = await import('../src/lib/tools.ts');
const { TOOLS, CATEGORIES } = toolsModule;

const enTools = JSON.parse(readFileSync(join(__dirname, '../src/dictionaries/en/tools.json'), 'utf8'));
const enCategories = JSON.parse(readFileSync(join(__dirname, '../src/dictionaries/en/categories.json'), 'utf8'));

const envBase = process.env.NEXT_PUBLIC_BASE_URL || 'https://kit.zebracode.ir';
const baseUrl = (envBase.includes('localhost') ? 'https://kit.zebracode.ir' : envBase).replace(/\/+$/, '');
const toolCount = TOOLS.length;

// 1. Standard llms.txt (Bilingual FA + EN + ZebraCode Ecosystem)
const llmsContent = [
  '# ZebraCode Kit — جعبه ابزار آنلاین عمومی زبراکد',
  `> A privacy-first collection of ${toolCount} free online daily, image, PDF, financial, text, and table utilities that run 100% locally in the browser with zero server uploads. Available in Persian (fa-IR) and English (en).`,
  '',
  '## ZebraCode Ecosystem',
  `- [ZebraCode Kit (Public & Daily Tools — FA)](${baseUrl}/): ${toolCount} client-side utilities in Persian.`,
  `- [ZebraCode Kit (Public & Daily Tools — EN)](${baseUrl}/en/): ${toolCount} client-side utilities in English.`,
  '- [ZebraCode Developer Tools](https://zebracode.ir/): Browser-first toolkit for software engineers (JSON, JWT, SQL, Regex, CSS, Docker, etc.).',
  '- [ZebraCode Technical Blog](https://blog.zebracode.ir/): Practical engineering guides, tutorials, and tool walkthroughs.',
  `- [Full Tool Reference (llms-full.txt)](${baseUrl}/llms-full.txt): Complete bilingual specifications, URLs, and FAQs for all ${toolCount} tools.`,
  '',
  '## Persian Tools (فارسی)',
  ...CATEGORIES.flatMap((cat) => {
    const catTools = TOOLS.filter((t) => t.category === cat.id);
    return [
      `### ${cat.title}`,
      `> ${cat.description}`,
      ...catTools.map((t) => `- [${t.title}](${baseUrl}/${t.slug}/): ${t.shortDescription}`),
      '',
    ];
  }),
  '## English Tools',
  ...CATEGORIES.flatMap((cat) => {
    const catEn = enCategories[cat.id] || cat;
    const catTools = TOOLS.filter((t) => t.category === cat.id);
    return [
      `### ${catEn.title}`,
      `> ${catEn.description}`,
      ...catTools.map((t) => {
        const tEn = enTools[t.slug] || t;
        return `- [${tEn.title}](${baseUrl}/en/${t.slug}/): ${tEn.shortDescription}`;
      }),
      '',
    ];
  }),
].join('\n');

// 2. Comprehensive llms-full.txt (Bilingual FA + EN)
const fullContent = [
  '# ZebraCode Kit — Complete Bilingual AI Reference (llms-full.txt)',
  `> Official machine-readable directory of all ${toolCount} client-side tools on ZebraCode Kit (${baseUrl}/), part of the ZebraCode ecosystem (https://zebracode.ir/ and https://blog.zebracode.ir/).`,
  '',
  ...TOOLS.flatMap((tool) => {
    const tEn = enTools[tool.slug] || {};
    const catEn = enCategories[tool.category]?.title || tool.category;
    return [
      `## ${tEn.title || tool.title} (${tool.title})`,
      `- Slug: \`${tool.slug}\``,
      `- Category: ${catEn} (${tool.category})`,
      `- Persian URL: ${baseUrl}/${tool.slug}/`,
      `- English URL: ${baseUrl}/en/${tool.slug}/`,
      `- Summary (EN): ${tEn.shortDescription || tool.shortDescription}`,
      `- Summary (FA): ${tool.shortDescription}`,
      '- Execution: 100% client-side in browser, free, no signup, zero server uploads.',
      ...(tool.formula ? [`- Formula / Standard: ${tool.formula}`] : []),
      ...(tool.howTo && tool.howTo.length > 0
        ? ['', '### How to use:', ...tool.howTo.map((step, i) => `${i + 1}. ${step}`)]
        : []),
      ...(tool.faq && tool.faq.length > 0
        ? ['', '### FAQ:', ...tool.faq.flatMap((f) => [`**Q: ${f.question}**`, `A: ${f.answer}`, ''])]
        : []),
      '---',
      '',
    ];
  }),
].join('\n');

const outPublicDir = join(__dirname, '../public');
mkdirSync(outPublicDir, { recursive: true });
writeFileSync(join(outPublicDir, 'llms.txt'), llmsContent, 'utf8');
writeFileSync(join(outPublicDir, 'llms-full.txt'), fullContent, 'utf8');

try {
  const outBuildDir = join(__dirname, '../out');
  mkdirSync(outBuildDir, { recursive: true });
  writeFileSync(join(outBuildDir, 'llms.txt'), llmsContent, 'utf8');
  writeFileSync(join(outBuildDir, 'llms-full.txt'), fullContent, 'utf8');
} catch {
  // out directory might not exist yet before build
}

console.log(`✓ kit/public/llms.txt and llms-full.txt generated (${toolCount} tools, bilingual FA & EN).`);
