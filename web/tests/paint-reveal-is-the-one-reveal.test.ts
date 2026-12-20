// web/tests/paint-reveal-is-the-one-reveal.test.ts
//
// Cross-cutting test: the champion paint reveal is one shared piece (ADR 0089). The ink roles,
// their registration and the reveal shapes live in web/src/lib/hero/reveal.ts, and only
// PaintReveal plays it, so no page writes its own copy.
//
// Tested:
// - The files to scan are found, and the scan cannot pass by finding none
// - Only reveal.ts declares an ink role or registers a property
// - Only PaintReveal uses the paint action
// - No component writes a circle or polygon clip-path: the reveal shapes live only in the presets
// - The matchers flag a stray copy and pass the allowed ones
//
// What is covered:
// - Happy path (only the shared piece holds the reveal), edge cases (a comment) and the error
//   case (a stray copy is flagged)
//
// Run with: cd web && pnpm exec vitest run tests/paint-reveal-is-the-one-reveal.test.ts
//
// SEE: web/src/lib/hero/reveal.ts, web/src/lib/components/PaintReveal.svelte
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcDir = join(import.meta.dirname, '../src');
const revealPath = 'lib/hero/reveal.ts';
const layerPath = 'lib/components/PaintReveal.svelte';

const files = readdirSync(srcDir, { recursive: true, encoding: 'utf8' })
	.map((f) => f.split('\\').join('/'))
	.filter((f) => /\.(svelte|ts)$/.test(f) && !f.startsWith('lib/paraglide/'));

const uncommented = (text: string): string =>
	text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const declaresRole = (text: string): boolean =>
	/--ink-(text|muted|accent|accent-light|rule|ring)\s*:/.test(uncommented(text)) ||
	/registerProperty/.test(uncommented(text));
const usesPaint = (text: string): boolean => /use:paint\b/.test(uncommented(text));
const writesCircleClip = (text: string): boolean =>
	/clip-path\s*:[^;]*(circle|polygon)\(/.test(uncommented(text)) ||
	/clipPath[^\n]*(circle|polygon)\(/.test(uncommented(text));

const offenders = (matches: (text: string) => boolean, allowed: string[]): string[] =>
	files.filter((f) => !allowed.includes(f) && matches(readFileSync(join(srcDir, f), 'utf8')));

describe('the champion paint reveal is one shared piece', () => {
	it('finds the files to scan, including the shared piece', () => {
		expect(files.length).toBeGreaterThan(50);
		expect(files).toContain(revealPath);
		expect(files).toContain(layerPath);
		expect(relative(srcDir, join(srcDir, revealPath))).toBe(revealPath);
	});

	it('flags a stray copy and passes the allowed ones', () => {
		expect(declaresRole('.a { --ink-text: red; }')).toBe(true);
		expect(declaresRole('CSS.registerProperty({})')).toBe(true);
		expect(declaresRole('.a { color: var(--ink-text); }')).toBe(false);
		expect(declaresRole('// --ink-text: red;')).toBe(false);
		expect(usesPaint('<div use:paint={{}}></div>')).toBe(true);
		expect(usesPaint('<!-- nothing -->')).toBe(false);
		expect(writesCircleClip('.a { clip-path: circle(10% at 0 0); }')).toBe(true);
		expect(writesCircleClip('.a { clip-path: polygon(0 0, 1px 1px); }')).toBe(true);
		expect(writesCircleClip('.a { clip-path: inset(50%); }')).toBe(false);
	});

	it('declares an ink role or registers a property only in reveal.ts', () => {
		expect(readFileSync(join(srcDir, revealPath), 'utf8')).toMatch(/registerProperty/);
		expect(offenders(declaresRole, [revealPath])).toEqual([]);
	});

	it('uses the paint action only in PaintReveal', () => {
		expect(readFileSync(join(srcDir, layerPath), 'utf8')).toMatch(/use:paint/);
		expect(offenders(usesPaint, [layerPath])).toEqual([]);
	});

	it('writes no circle or polygon clip-path outside the presets', () => {
		expect(readFileSync(join(srcDir, revealPath), 'utf8')).toMatch(/circle\(/);
		expect(offenders(writesCircleClip, [revealPath])).toEqual([]);
	});
});
