// web/tests/champion-disc-is-the-one-disc.test.ts
//
// Cross-cutting test: the champion logo disc is one shared piece (ADR 0090). The ring in the
// ink, the ring widths and the disc tokens are read only by ChampionDisc, so no page draws its
// own disc.
//
// Tested:
// - The files to scan are found, and the scan cannot pass by finding none
// - Only ChampionDisc reads the ring role, the ring widths or the disc tokens
// - The matchers flag a stray copy and pass the allowed ones
//
// What is covered:
// - Happy path (only the shared piece draws the disc), edge cases (a comment) and the error
//   case (a stray copy is flagged)
//
// Run with: cd web && pnpm exec vitest run tests/champion-disc-is-the-one-disc.test.ts
//
// SEE: web/src/lib/components/ChampionDisc.svelte
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcDir = join(import.meta.dirname, '../src');
const discPath = 'lib/components/ChampionDisc.svelte';

const files = readdirSync(srcDir, { recursive: true, encoding: 'utf8' })
	.map((f) => f.split('\\').join('/'))
	.filter(
		(f) =>
			/\.(svelte|ts|css)$/.test(f) &&
			!f.startsWith('lib/paraglide/') &&
			f !== 'lib/styles/tokens.css'
	);

const uncommented = (text: string): string =>
	text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const readsRing = (text: string): boolean => /var\(--ink-ring\)/.test(uncommented(text));
const readsRingWidth = (text: string): boolean => /--paint-ring-width/.test(uncommented(text));
const readsDiscToken = (text: string): boolean => /--paint-disc-/.test(uncommented(text));

const offenders = (matches: (text: string) => boolean, allowed: string[]): string[] =>
	files.filter((f) => !allowed.includes(f) && matches(readFileSync(join(srcDir, f), 'utf8')));

describe('the champion logo disc is one shared piece', () => {
	it('finds the files to scan, including the shared piece', () => {
		expect(files.length).toBeGreaterThan(50);
		expect(files).toContain(discPath);
	});

	it('flags a stray copy and passes the allowed ones', () => {
		expect(readsRing('.a { box-shadow: 0 0 0 1px var(--ink-ring); }')).toBe(true);
		expect(readsRing('.a { color: var(--ink-text); }')).toBe(false);
		expect(readsRing('/* var(--ink-ring) */')).toBe(false);
		expect(readsRingWidth('.a { width: var(--paint-ring-width); }')).toBe(true);
		expect(readsRingWidth('// --paint-ring-width')).toBe(false);
		expect(readsDiscToken('.a { box-shadow: var(--paint-disc-shadow); }')).toBe(true);
		expect(readsDiscToken('.a { color: red; }')).toBe(false);
	});

	it('reads the ring role only in ChampionDisc', () => {
		expect(readFileSync(join(srcDir, discPath), 'utf8')).toMatch(/var\(--ink-ring\)/);
		expect(offenders(readsRing, [discPath])).toEqual([]);
	});

	it('reads the ring widths only in ChampionDisc', () => {
		expect(offenders(readsRingWidth, [discPath])).toEqual([]);
	});

	it('reads the disc tokens only in ChampionDisc', () => {
		expect(offenders(readsDiscToken, [discPath])).toEqual([]);
	});
});
