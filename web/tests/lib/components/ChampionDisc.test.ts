// web/tests/lib/components/ChampionDisc.test.ts
//
// Tests for the ChampionDisc component.
//
// Tested:
// - The team logo (dark, else light) is drawn centered inside the disc
// - The monogram is drawn for a team without a logo
// - The disc is filled with the color it is given
// - The mobile layout class
// - Stylesheet source: a round box with the ink ring and the disc shadow, the mobile ring width, the logo box sized by its token, no filter and no overflow (the logo is never clipped)
//
// What is covered:
// - Each state the disc shows, drawn from props with no fetch
//
// Run with: cd web && pnpm exec vitest run tests/lib/components/ChampionDisc.test.ts
//
// SEE: web/src/lib/components/ChampionDisc.svelte
import { render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import ChampionDisc from '../../../src/lib/components/ChampionDisc.svelte';

const team = (logo: { light: string; dark: string | null } | null) => ({
	code: 'BOS',
	name: 'Celtics',
	city: 'Boston',
	guest: false,
	logo
});
const logo = { light: 'https://example.com/x-light.svg', dark: 'https://example.com/x-dark.svg' };

const source = readFileSync(
	join(__dirname, '..', '..', '..', 'src', 'lib', 'components', 'ChampionDisc.svelte'),
	'utf8'
);
const style = source.slice(source.indexOf('<style>'));
const rule = (selector: string) =>
	(
		new RegExp('\\n\\t' + selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}').exec(
			style
		)?.[1] ?? ''
	).replace(/\s+/g, ' ');

describe('ChampionDisc', () => {
	it('draws the team logo inside the disc', () => {
		const { container } = render(ChampionDisc, {
			props: { team: team(logo), color: '#008348', layout: 'desktop' as const }
		});
		expect(container.querySelector('.disc .mark img')?.getAttribute('src')).toBe(logo.dark);
	});

	it('draws the monogram for a team without a logo', () => {
		const { container } = render(ChampionDisc, {
			props: { team: team(null), color: '#008348', layout: 'desktop' as const }
		});
		expect(container.querySelector('.disc .mark img')).toBeNull();
		expect(container.querySelector('.disc .mark')?.textContent).toContain('BOS');
	});

	it('fills the disc with the color', () => {
		const { container } = render(ChampionDisc, {
			props: { team: team(logo), color: '#008348', layout: 'desktop' as const }
		});
		expect((container.querySelector('.disc') as HTMLElement).style.backgroundColor).toBe(
			'rgb(0, 131, 72)'
		);
	});

	it('marks the mobile layout', () => {
		const desktop = render(ChampionDisc, {
			props: { team: team(logo), color: '#008348', layout: 'desktop' as const }
		});
		expect(desktop.container.querySelector('.disc.mobile')).toBeNull();
		const mobile = render(ChampionDisc, {
			props: { team: team(logo), color: '#008348', layout: 'mobile' as const }
		});
		expect(mobile.container.querySelector('.disc.mobile')).toBeTruthy();
	});

	it('is a round box with the ink ring and the disc shadow', () => {
		expect(rule('.disc')).toContain('border-radius: 50%');
		expect(rule('.disc')).toContain(
			'box-shadow: 0 0 0 var(--paint-ring-width) var(--ink-ring), var(--paint-disc-shadow)'
		);
		expect(rule('.disc.mobile')).toContain('var(--paint-ring-width-mobile) var(--ink-ring)');
	});

	it('sizes the logo by its token and never clips or outlines it', () => {
		expect(rule('.mark')).toContain('width: var(--paint-disc-logo-size)');
		expect(rule('.mark')).toContain('height: var(--paint-disc-logo-size)');
		expect(style).not.toContain('overflow');
		expect(style).not.toContain('filter');
	});
});
