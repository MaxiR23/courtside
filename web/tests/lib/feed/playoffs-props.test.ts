// web/tests/lib/feed/playoffs-props.test.ts
//
// Tests for the props layer that turns the playoffs feeds into the playoffs page props.
//
// Tested:
// - The section order of each state, and the sections a missing block hides
// - The finals sections hidden with no finals feed; the conference MVPs alone with no Finals MVP
// - A historical team has no strip and shows its season code; a team that kept its name keeps its colors (ADR 0054)
// - The state line of each state, the stage strip (TBD, ranges, one date, statuses)
// - The picture tables: seeds in feed order, the line markers, clinch tags, — in the preseason
// - A play-in game that is not final has its date and time in the viewer zone
// - The play-in: To be decided slots, places, the 8th seed labels, seed and out notes, the loser flag, links, the collapsed flag
// - The champion hero: label, city and name, subline with the opponent and dates, the feed's accent, one score column per final Finals game, its spoken text (won/lost, no score, Spanish)
// - The finals series: tabs, OT, the champion's wins, video, no chart for a missing or bad curve, the deficit marker
// - The road to the title, the head to head bars, the postseason averages
// - The leaders tabs and the awards cards, the All-NBA team names
// - The bracket: 15 series and 16 round 1 slots in every state, slot labels, Currently and To be decided notes,
//   the loser, the kicker, the headline and lead side, the resolved side colors and filled segments, game cells
//   (G{n}, at the home team, OT tag, winner, score and accent), scheduled games, missing values, the Champion flag
// - Past seasons (the past option): the season tag; no play-in section or stage with a null play-in; the head to head only with a bar value; no seed number for a null seed
// - The current season keeps the head to head of an all-null finals feed and the dash of a null seed
// - Leaders and awards null, the Finals MVP absent: the sections close with no gap
// - The full series page view (toSeriesPageView): hero sides, status, dates, game cards, OT tags, venue fallback,
//   Finals leader lines, past seasons, missing wins, null accents, unknown and undecided series, Spanish
// - The Finals state line and every series card score composed from the wins and the winner (never the feed's English sentence), in Spanish too; a series with missing wins shows a dash
// - Season codes drawn on the leaders, award winners, conference MVPs, Finals MVP, head to head records and averages, falling back to the team code
// - Award names and short codes in Spanish from the award code; English short codes unchanged
// - A scheduled series game with no venue shows its date alone (ADR 0064)
// - Spanish copy
// - The champion hero fill (ADR 0089): the served colors and ink; a null secondary gives a null edge; null colors, null ink, a historical team and a stored feed give none; it never reads team.colors
// - The champion carries the feed's logo into the hero view; a null logo leaves the key out
// - The MVP cards get the team's full name and logo from the bracket, the feed's accent, and the drawn code when the team is not in the bracket
//
// What is covered:
// - Pure logic on invented feeds (tests/lib/feed/fixtures/playoffs-*.json); no clock, no network
//
// Run with: cd web && pnpm exec vitest run tests/lib/feed/playoffs-props.test.ts
//
// SEE: web/src/lib/feed/playoffs-props.ts
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PlayoffsFeed, PlayoffsState } from '../../../src/lib/contract/playoffs';
import type { PlayoffsFinalsFeed } from '../../../src/lib/contract/playoffs-finals';
import {
	awardName,
	awardShortCode,
	toPlayoffsView,
	toSeriesPageView
} from '../../../src/lib/feed/playoffs-props';
import type { PlayoffsView } from '../../../src/lib/playoffs/types';
import { preferLanguages } from '../../prefer-languages';

const read = <T>(name: string): T =>
	JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf8')) as T;

const picture = () => read<PlayoffsFeed>('playoffs-picture.json');
const playin = () => read<PlayoffsFeed>('playoffs-playin.json');
const complete = () => read<PlayoffsFeed>('playoffs-complete.json');
const bracket = () => read<PlayoffsFeed>('playoffs-bracket.json');
const finalsFeed = () => read<PlayoffsFinalsFeed>('playoffs-finals.json');

const view = (feed: PlayoffsFeed, finals: PlayoffsFinalsFeed | null = null): PlayoffsView =>
	toPlayoffsView(feed, finals);

// The Finals series of a feed.
const finalsOf = (f: PlayoffsFeed) => f.bracket.find((series) => series.conference === null)!;

// Gives the Finals games of the complete fixture a score and a winner: QXA (champion points first) wins G1, G2, G4, G5.
const scored = (f: PlayoffsFeed): PlayoffsFeed => {
	const results = [
		[105, 95],
		[110, 100],
		[98, 101],
		[99, 90],
		[102, 97]
	];
	finalsOf(f).games.forEach((game, i) => {
		const [champion, opponent] = results[i];
		const home = game.home.code === 'QXA';
		game.score = home ? { home: champion, away: opponent } : { away: champion, home: opponent };
		game.winner = champion > opponent ? (home ? 'home' : 'away') : home ? 'away' : 'home';
	});
	return f;
};

// A state derived from the complete fixture, with the fields the state sets.
const inState = (
	state: PlayoffsState,
	change: (f: PlayoffsFeed) => void = () => {}
): PlayoffsFeed => {
	const f = complete();
	f.state = state;
	if (state !== 'complete') f.champion = null;
	change(f);
	return f;
};

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllEnvs();
});

describe('toPlayoffsView sections', () => {
	it('orders the sections of the picture state: picture, bracket, play-in, leaders, awards', () => {
		expect(view(picture()).sections).toEqual([
			'picture',
			'bracket',
			'play-in',
			'leaders',
			'awards'
		]);
	});

	it('orders the sections of the play-in and playoffs states with the bracket first', () => {
		const expected = ['bracket', 'play-in', 'leaders', 'awards'];
		expect(view(playin()).sections).toEqual(expected);
		expect(view(inState('playoffs', (f) => (f.currentRound = 1))).sections).toEqual(expected);
	});

	it('orders the sections of the finals state with the hype blocks before the leaders', () => {
		const f = inState('finals');
		expect(view(f, finalsFeed()).sections).toEqual([
			'bracket',
			'play-in',
			'finals-mvp',
			'series',
			'road',
			'head-to-head',
			'leaders',
			'awards'
		]);
	});

	it('orders the sections of the complete state as the design sets', () => {
		expect(view(complete(), finalsFeed()).sections).toEqual([
			'finals-mvp',
			'series',
			'road',
			'head-to-head',
			'leaders',
			'bracket',
			'play-in',
			'awards'
		]);
	});

	it('hides the leaders when the feed has none and the awards when the feed has none', () => {
		const f = picture();
		f.leaders = null;
		expect(view(f).sections).toEqual(['picture', 'bracket', 'play-in', 'awards']);
		f.awards = null;
		expect(view(f).sections).toEqual(['picture', 'bracket', 'play-in']);
		expect(view(f).leaders).toEqual([]);
		expect(view(f).awards).toEqual([]);
	});

	it('hides the finals sections when the finals feed is unavailable and keeps the rest', () => {
		const v = view(complete(), null);
		expect(v.sections).toEqual(['leaders', 'bracket', 'play-in', 'awards']);
		expect(v.series).toEqual([]);
		expect(v.road).toEqual([]);
		expect(v.headToHead).toBeNull();
		expect(v.finalsMvp).toBeNull();
	});

	it('hides the series section when the finals feed lists no game', () => {
		const finals = finalsFeed();
		finals.games = [];
		expect(view(complete(), finals).sections).not.toContain('series');
		expect(view(complete(), finals).sections).toContain('road');
	});

	it('shows the conference finals MVPs alone when the finals feed has no Finals MVP', () => {
		const finals = finalsFeed();
		finals.finalsMvp = null;
		const v = view(complete(), finals);
		expect(v.finalsMvp).toBeNull();
		expect(v.sections).toContain('finals-mvp');
		expect(v.conferenceMvps.map((mvp) => [mvp.key, mvp.name, mvp.label, mvp.team])).toEqual([
			['east', 'Kai Lowe', 'East Finals MVP', 'QXA'],
			['west', 'Moe Nash', 'West Finals MVP', 'QYA']
		]);
	});

	it('hides the Finals MVP section with no Finals MVP and no conference finals MVP', () => {
		const finals = finalsFeed();
		finals.finalsMvp = null;
		const f = complete();
		f.awards = f.awards!.filter((a) => !a.code.endsWith('finals_mvp'));
		const v = view(f, finals);
		expect(v.sections).not.toContain('finals-mvp');
		expect(v.conferenceMvps).toEqual([]);
	});
});

describe('toPlayoffsView header', () => {
	it('writes the state line of each state, with the Finals game and summary when sent', () => {
		expect(view(picture()).header.stateLine).toBe('Playoff picture');
		expect(view(playin()).header.stateLine).toBe('Play-In');
		const round = (n: number | null) =>
			view(inState('playoffs', (f) => (f.currentRound = n))).header.stateLine;
		expect(round(1)).toBe('First round');
		expect(round(2)).toBe('Conference semifinals');
		expect(round(3)).toBe('Conference finals');
		expect(round(null)).toBe('Playoffs');
		expect(view(inState('finals')).header.stateLine).toBe(
			'NBA Finals · Game 5 · QXA wins series 4–1'
		);
		const before = inState('finals', (f) => {
			f.finalsGame = null;
			f.finalsSummary = null;
		});
		expect(view(before).header.stateLine).toBe('NBA Finals');
		expect(view(complete()).header.stateLine).toBe('Complete');
		expect(view(picture()).header.season).toBe('2026-27');
	});

	it('writes the stage strip with TBD dates and Next for the play-in in the picture state', () => {
		const stages = view(picture()).header.stages;
		expect(stages.map((s) => [s.label, s.dates, s.statusLabel])).toEqual([
			['Play-In', 'TBD', 'Next'],
			['Round 1', 'TBD', 'Upcoming'],
			['Conf. semis', 'TBD', 'Upcoming'],
			['Conf. finals', 'TBD', 'Upcoming'],
			['Finals', 'TBD', 'Upcoming']
		]);
		expect(stages.map((s) => s.key)).toEqual(['playin', 'round_1', 'round_2', 'round_3', 'finals']);
	});

	it('writes stage dates as a range, or one date when the stage has one day', () => {
		const f = complete();
		f.stages[0].lastDate = f.stages[0].firstDate;
		const stages = view(f).header.stages;
		expect(stages[0].dates).toBe('Apr 14');
		expect(stages[1].dates).toBe('Apr 18 – May 3');
		expect(stages[4].statusLabel).toBe('Complete');
	});

	it('builds the champion hero: label, city, name, subline and a column per final game', () => {
		const hero = view(scored(complete())).header.hero!;
		expect(hero.label).toBe('2027 NBA Champions');
		expect(hero.city).toBe('Harbor');
		expect(hero.name).toBe('Owls');
		expect(hero.team.code).toBe('QXA');
		expect(hero.subline).toBe('Won the series 4–1 over Summit · Jun 4 – Jun 19');
		expect(hero.games.map((g) => [g.label, g.score, g.win])).toEqual([
			['G1', '105–95', true],
			['G2', '110–100', true],
			['G3', '98–101', false],
			['G4', '99–90', true],
			['G5', '102–97', true]
		]);
		expect(hero.games.map((g) => g.spoken)).toEqual([
			'Game 1, 105–95, won',
			'Game 2, 110–100, won',
			'Game 3, 98–101, lost',
			'Game 4, 99–90, won',
			'Game 5, 102–97, won'
		]);
	});

	it('reads the hero columns in Spanish', () => {
		preferLanguages(['es']);
		const hero = view(scored(complete())).header.hero!;
		expect(hero.games[2]!.spoken).toBe('Partido 3, 98–101, perdido');
		expect(hero.games[0]!.spoken).toBe('Partido 1, 105–95, ganado');
	});

	it('builds the hero of a seven game series', () => {
		const f = scored(complete());
		const finals = finalsOf(f);
		(finals.games as unknown[]).push(
			{ ...finals.games[4]!, id: 'g106', number: 6 },
			{ ...finals.games[3]!, id: 'g107', number: 7 }
		);
		f.champion!.losses = 3;
		const hero = view(f).header.hero!;
		expect(hero.games).toHaveLength(7);
		expect(hero.subline).toBe('Won the series 4–3 over Summit · Jun 4 – Jun 19');
	});

	it('copies the accent of the champion and computes no color', () => {
		const f = complete();
		f.champion!.accent = '#1d4e89';
		expect(view(f).header.hero!.accent).toBe('#1d4e89');
		f.champion!.accent = null;
		expect(f.champion!.team.colors.primary).not.toBeNull();
		expect(view(f).header.hero!.accent).toBeNull();
	});

	describe('champion hero fill', () => {
		const painted = (
			colors: { primary: string; secondary: string | null } | null,
			ink: 'light' | 'dark' | null
		) => {
			const f = complete();
			f.champion!.colors = colors;
			f.champion!.ink = ink;
			return f;
		};

		it('is the served identity colors and ink', () => {
			const f = painted({ primary: '#0077c0', secondary: '#c4ced4' }, 'dark');
			expect(view(f).header.hero!.fill).toEqual({
				color: '#0077c0',
				edge: '#c4ced4',
				ink: 'dark'
			});
		});

		it('has no edge without a secondary', () => {
			const f = painted({ primary: '#0077c0', secondary: null }, 'light');
			expect(view(f).header.hero!.fill).toEqual({ color: '#0077c0', edge: null, ink: 'light' });
		});

		it('is null without colors, without ink and for a historical team', () => {
			expect(view(painted(null, 'light')).header.hero!.fill).toBeNull();
			expect(
				view(painted({ primary: '#0077c0', secondary: null }, null)).header.hero!.fill
			).toBeNull();
			const f = painted({ primary: '#0077c0', secondary: null }, 'light');
			f.champion!.team.historical = true;
			expect(view(f).header.hero!.fill).toBeNull();
		});

		it('never reads the colors of the team', () => {
			const f = painted({ primary: '#0077c0', secondary: '#c4ced4' }, 'light');
			f.champion!.team.colors = { primary: '#111111', secondary: '#222222' };
			expect(view(f).header.hero!.fill?.color).toBe('#0077c0');
			expect(view(f).header.hero!.fill?.edge).toBe('#c4ced4');
		});

		it('is null for a stored feed without the keys', () => {
			expect(view(complete()).header.hero!.fill).toBeNull();
		});
	});

	it('gives the Finals MVP the full name and the logo of its team from the bracket', () => {
		const f = complete();
		const logo = { light: 'https://cdn.example.com/qxa.svg', dark: null };
		finalsOf(f).top.team!.logo = logo;
		const mvp = view(f, finalsFeed()).finalsMvp!;
		expect(mvp.teamName).toBe('Harbor Owls');
		expect(mvp.mark.code).toBe('QXA');
		expect(mvp.mark.logo).toEqual(logo);
	});

	it('gives each conference MVP its team from any series of the bracket', () => {
		const cards = view(complete(), finalsFeed()).conferenceMvps;
		expect(cards.map((c) => [c.teamName, c.mark.code])).toEqual([
			['Harbor Owls', 'QXA'],
			['Summit Wolves', 'QYA']
		]);
	});

	it('falls back to the drawn code with no logo when the team is not in the bracket', () => {
		const f = complete();
		f.awards!.find((a) => a.code === 'east_finals_mvp')!.winners[0]!.teamCode = 'QZZ';
		f.awards!.find((a) => a.code === 'west_finals_mvp')!.winners[0]!.teamCode = null;
		const [east, west] = view(f, finalsFeed()).conferenceMvps;
		expect(east!.teamName).toBe('QZZ');
		expect(east!.mark).toEqual({ code: 'QZZ', name: null, city: null, guest: false });
		expect(west!.teamName).toBe('—');
		expect(west!.mark).toEqual({ code: '—', name: null, city: null, guest: false });
	});

	it('copies the accent of each MVP and computes no color', () => {
		const f = complete();
		const finals = finalsFeed();
		finals.finalsMvp!.accent = '#1d4e89';
		f.awards!.find((a) => a.code === 'east_finals_mvp')!.winners[0]!.accent = '#5a2d82';
		let v = view(f, finals);
		expect(v.finalsMvp!.accent).toBe('#1d4e89');
		expect(v.conferenceMvps[0]!.accent).toBe('#5a2d82');
		finals.finalsMvp!.accent = null;
		f.awards!.find((a) => a.code === 'east_finals_mvp')!.winners[0]!.accent = null;
		expect(finalsOf(f).top.team!.colors.primary).not.toBeNull();
		v = view(f, finals);
		expect(v.finalsMvp!.accent).toBeNull();
		expect(v.conferenceMvps[0]!.accent).toBeNull();
		expect(v.conferenceMvps[1]!.accent).toBeNull();
	});

	it('gives a historical team its season code on the mark', () => {
		const f = complete();
		const team = finalsOf(f).top.team!;
		team.historical = true;
		team.seasonCode = 'QXH';
		expect(view(f, finalsFeed()).finalsMvp!.mark.historicalCode).toBe('QXH');
	});

	it('shows — for a final game with no score, leaves out a game not final and falls back on the opponent name', () => {
		const f = complete();
		const finals = finalsOf(f);
		finals.games[4]!.status = 'scheduled';
		finals.bottom.team!.city = null;
		const hero = view(f).header.hero!;
		expect(hero.games.map((g) => [g.score, g.win])).toEqual([
			['—', false],
			['—', false],
			['—', false],
			['—', false]
		]);
		expect(hero.games.every((g) => g.spoken.includes('—'))).toBe(true);
		expect(hero.subline).toContain('over Wolves · ');
	});

	it('shows — for the opponent and no games without a Finals series', () => {
		const f = complete();
		f.bracket = f.bracket.filter((series) => series.conference !== null) as typeof f.bracket;
		const hero = view(f).header.hero!;
		expect(hero.games).toEqual([]);
		expect(hero.subline).toBe('Won the series 4–1 over — · Jun 4 – Jun 19');
	});

	it('shows — for a game where neither side is the champion', () => {
		const f = scored(complete());
		const game = finalsOf(f).games[0]!;
		game.home.code = 'QZZ';
		game.away.code = 'QYY';
		const hero = view(f).header.hero!;
		expect(hero.games[0]).toMatchObject({ score: '—', win: false });
	});

	it('has no hero before the postseason is complete', () => {
		expect(view(picture()).header.hero).toBeNull();
	});
});

describe('toPlayoffsView picture', () => {
	it('keeps seeds 1 to 10 in feed order with the playoff and play-in line markers', () => {
		const tables = view(picture()).picture;
		expect(tables.map((t) => t.title)).toEqual(['East', 'West']);
		const east = tables[0].rows;
		expect(east.map((r) => r.seed)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
		expect(east.map((r) => r.line)).toEqual([
			null,
			null,
			null,
			null,
			null,
			'playoffs',
			null,
			null,
			null,
			'playin'
		]);
		expect(east[0]).toMatchObject({ record: '56-26', gamesBehind: '—' });
		expect(east[1].gamesBehind).toBe('2.0');
		expect(east.map((r) => r.clinch?.code ?? null).slice(0, 3)).toEqual(['z', 'y', 'x']);
		expect(east[0].strip).toEqual({ primary: '#1d4e89', secondary: '#f2c14e' });
	});

	it('writes — in every value and no clinch tag in the preseason', () => {
		const f = picture();
		for (const table of f.picture) {
			for (const row of table.rows) {
				row.seed = null;
				row.wins = null;
				row.losses = null;
				row.gamesBehind = null;
				row.clinch = null;
			}
		}
		const row = view(f).picture[0].rows[2];
		expect(row).toMatchObject({ seed: '—', record: '—', gamesBehind: '—', clinch: null });
		expect(view(f).picture[0].rows[5].line).toBe('playoffs');
	});
});

describe('toPlayoffsView play-in', () => {
	it('labels undecided play-in slots To be decided with the regular season place', () => {
		const east = view(picture()).playIn[0];
		expect(east.title).toBe('East');
		const first = east.games[0];
		expect(first.title).toBe('7th vs 8th');
		expect(first.top).toMatchObject({
			team: null,
			label: 'To be decided',
			place: '7th',
			currently: 'Currently QXG'
		});
		expect(first.bottom.place).toBe('8th');
		expect(first.when).toBeNull();
		expect(first.linked).toBe(false);
		const west = view(playin()).playIn[1].games[1];
		expect(west.top).toMatchObject({ place: '9th', currently: null });
	});

	it('gives a play-in game that is not final its date and time in the viewer zone', () => {
		const game = view(playin()).playIn[0].games[2];
		expect(game.when).toBe('Apr 17 · 7:30 PM');
		vi.stubEnv('TZ', 'Europe/Madrid');
		expect(view(playin()).playIn[0].games[2].when).toBe('Apr 18 · 1:30 AM');
	});

	it('labels the 8th seed game slots Loser of 7th vs 8th and Winner of 9th vs 10th', () => {
		const game = view(picture()).playIn[0].games[2];
		expect(game.title).toBe('8th seed game');
		expect(game.top.place).toBe('Loser of 7th vs 8th');
		expect(game.bottom.place).toBe('Winner of 9th vs 10th');
	});

	it('writes the play-in notes QXG → No. 7 and QXJ out once a game is final', () => {
		const east = view(playin()).playIn[0];
		expect(east.games[0].notes).toEqual([{ text: 'QXG → No. 7', kind: 'seed' }]);
		expect(east.games[0].top).toMatchObject({ label: 'QXG', place: null });
		expect(east.games[0].score).toEqual({ top: '108', bottom: '101' });
		expect(east.games[0].when).toBeNull();
		expect(east.games[1].notes).toEqual([{ text: 'QXI out', kind: 'out' }]);
		expect(east.games[1].score).toEqual({ top: '97', bottom: '99' });
		const done = view(complete()).playIn[0].games[2];
		expect(done.notes).toEqual([
			{ text: 'QXH → No. 8', kind: 'seed' },
			{ text: 'QXJ out', kind: 'out' }
		]);
	});

	it('flags the loser of a final play-in game only, and titles each column by conference', () => {
		const east = view(playin()).playIn[0];
		expect(east.games[0].top.loser).toBe(false);
		expect(east.games[0].bottom.loser).toBe(true);
		expect(east.games[2].top.loser).toBe(false);
		expect(east.games[2].bottom.loser).toBe(false);
		expect(view(playin()).playIn.map((card) => card.title)).toEqual(['East', 'West']);
	});

	it('shows the date and the tip time of a game that is not final', () => {
		const game = view(playin()).playIn[0].games[2];
		expect(game.when).toMatch(/^Apr 17 · \d{1,2}:\d{2} [AP]M/);
		expect(game.score).toBeNull();
		expect(game.top.label).toBe('QXH');
	});

	it('links a play-in game only when its detail is available', () => {
		const f = playin();
		f.playIn![0].games[1].game!.detailAvailable = true;
		const games = view(f).playIn[0].games;
		expect(games.map((g) => g.linked)).toEqual([false, true, false]);
		expect(games[1].gameId).toBe('g2');
	});

	it('has no play-in section and no play-in view when the feed has none', () => {
		const f = complete();
		f.playIn = null;
		const v = view(f);
		expect(v.sections).not.toContain('play-in');
		expect(v.playIn).toEqual([]);
		expect(view(complete()).sections).toContain('play-in');
	});

	it('collapses the play-in after round 1 starts', () => {
		expect(view(picture()).playInCollapsed).toBe(false);
		expect(view(playin()).playInCollapsed).toBe(false);
		for (const state of ['playoffs', 'finals', 'complete'] as const) {
			expect(view(inState(state)).playInCollapsed).toBe(true);
		}
	});
});

describe('toPlayoffsView finals series', () => {
	it('writes one game tab per game the finals feed lists, with OT and the champion wins in accent', () => {
		const series = view(complete(), finalsFeed()).series;
		expect(series.map((g) => [g.tab, g.winner, g.score, g.overtime, g.championWon])).toEqual([
			['G1', 'QXA', '112–104', false, true],
			['G2', 'QXA', '107–98', false, true],
			['G3', 'QXA', '110–101', false, true],
			['G4', 'QYA', '102–99', true, false],
			['G5', 'QXA', '106–94', false, true]
		]);
		expect(series[0].scoreLine).toBe('QYA 104 – 112 QXA');
	});

	it('gives a game the highlight video when the feed has one and none otherwise', () => {
		const series = view(complete(), finalsFeed()).series;
		expect(series[2].video).toMatchObject({
			title: 'Example highlights G3',
			channel: 'Example Channel',
			thumbnail: 'https://video.example.com/t/3.jpg'
		});
		expect(series[0].video).toBeNull();
		const finals = finalsFeed();
		finals.games[0]!.highlights = [];
		expect(view(complete(), finals).series[0].video).toBeNull();
	});

	it('writes the game leaders with their names and links only when the game exists', () => {
		const series = view(complete(), finalsFeed()).series;
		expect(series[0].leaders?.away).toMatchObject({
			firstName: 'Aaron',
			lastName: 'Away1',
			points: 25
		});
		expect(series[4].leaders).toBeNull();
		expect(series[0].linked).toBe(true);
		expect(series[0].gameId).toBe('g101');
	});

	it('draws no chart when the win probability is missing', () => {
		const series = view(complete(), finalsFeed()).series;
		expect(series[1].chart).toBeNull();
		expect(series[0].chart).not.toBeNull();
	});

	it('draws no chart for a malformed curve', () => {
		const finals = finalsFeed();
		finals.games[0]!.winProbability!.points[1]!.winProbability = 2;
		expect(view(complete(), finals).series[0].chart).toBeNull();
		const early = finalsFeed();
		early.games[0]!.winProbability!.periods.endElapsedSeconds = 100;
		expect(view(complete(), early).series[0].chart).toBeNull();
	});

	it('places the largest deficit marker at its second of the game', () => {
		const series = view(complete(), finalsFeed()).series;
		expect(series[0].chart?.deficit).toEqual({ label: 'Largest deficit: 12', left: 900 / 2880 });
		expect(series[3].chart?.deficit).toBeNull();
		expect(series[0].chart?.boundaries?.periods).toHaveLength(4);
	});

	it('writes the Finals MVP card with — per missing value and the best game in accent', () => {
		const mvp = view(complete(), finalsFeed()).finalsMvp!;
		expect(mvp.name).toBe('Kai Lowe');
		expect(mvp.stats.map((s) => [s.key, s.value, s.accent])).toEqual([
			['ppg', '27.5', false],
			['best', '41', true],
			['rebast', '8.2 · 6.8', false],
			['games', '5', false]
		]);
		const finals = finalsFeed();
		finals.finalsMvp!.bestGame = null;
		finals.finalsMvp!.points = null;
		const missing = view(complete(), finals).finalsMvp!;
		expect(missing.stats.map((s) => s.value)).toEqual(['—', '—', '8.2 · 6.8', '5']);
	});
});

describe('toPlayoffsView road and head to head', () => {
	it('writes the road to the title with seeds, records and W or L results, losses muted', () => {
		const road = view(complete(), finalsFeed()).road;
		expect(road[0].name).toBe('Harbor Owls');
		expect(road[0].seedLine).toBe('#1 seed · 64-18');
		expect(road[0].postseason).toBe('16-6');
		expect(road[0].series.map((s) => [s.round, s.opponentSeed, s.result, s.loss])).toEqual([
			['Round 1', '#8', '4–0 W', false],
			['Conference semifinals', '#4', '4–2 W', false],
			['Conference finals', '#2', '4–3 W', false],
			['NBA Finals', '#2', '4–1 W', false]
		]);
		expect(road[1].postseason).toBe('—');
	});

	it('marks a lost series as a loss', () => {
		const finals = finalsFeed();
		finals.road[1].series[0]!.result = 'loss';
		const row = view(complete(), finals).road[1].series[0];
		expect(row.loss).toBe(true);
		expect(row.result.endsWith(' L')).toBe(true);
	});

	it('shows the rows a finalist road has when a series is missing', () => {
		const road = view(complete(), finalsFeed()).road;
		expect(road[0].series).toHaveLength(4);
		expect(road[1].series).toHaveLength(3);
	});

	it('writes — for a series without a result and a seedLine without seed or record', () => {
		const finals = finalsFeed();
		finals.road[0].series[0]!.wins = null;
		finals.road[0].series[0]!.result = null;
		finals.road[0].series[0]!.opponentSeed = null;
		finals.road[0].seed = null;
		finals.road[0].regularSeason = null;
		const road = view(complete(), finals).road[0];
		expect(road.series[0]).toMatchObject({ result: '—', opponentSeed: '—', loss: false });
		expect(road.seedLine).toBe('—');
	});

	it('writes the eight bars in feed order with the better side colored and — for a missing value', () => {
		const h2h = view(complete(), finalsFeed()).headToHead!;
		expect(h2h.records).toEqual([
			{ team: 'QXA', record: '16-6' },
			{ team: 'QYA', record: '—' }
		]);
		expect(h2h.bars.map((b) => b.label)).toEqual([
			'Points per game',
			'FG%',
			'eFG%',
			'Assists',
			'Rebounds',
			'Blocks',
			'Steals',
			'Technical fouls'
		]);
		expect(h2h.bars[0].sides).toEqual([
			{ value: '112.4', share: 1, better: true, color: '#1d4e89' },
			{ value: '104.1', share: 104.1 / 112.4, better: false, color: '#2e4057' }
		]);
		expect(h2h.bars[1].sides.map((s) => s.value)).toEqual(['48.1%', '45.2%']);
		const missing = h2h.bars[3];
		expect(missing.sides[1]).toMatchObject({ value: '—', share: 0, better: false });
		expect(missing.sides[0].better).toBe(false);
		expect(h2h.bars[5].sides[1]).toMatchObject({ value: '0.0', share: 0 });
	});

	it('marks the lower side better for technical fouls as the feed sends it', () => {
		const tech = view(complete(), finalsFeed()).headToHead!.bars[7];
		expect(tech.sides.map((s) => [s.value, s.better])).toEqual([
			['2', true],
			['5', false]
		]);
		expect(tech.sides[1].share).toBe(1);
	});

	it('falls back to no color for a team without a primary color', () => {
		const finals = finalsFeed();
		finals.road[0].team.colors.primary = null;
		expect(view(complete(), finals).headToHead!.bars[0].sides[0].color).toBeNull();
	});

	it('writes the postseason averages per finalist with — for a player without stats, last', () => {
		const averages = view(complete(), finalsFeed()).headToHead!.averages!;
		expect(averages.map((a) => a.key)).toEqual(['QXA', 'QYA']);
		expect(averages[0].rows[0]).toMatchObject({
			name: 'Kai Lowe',
			points: '27.5',
			rebounds: '8.2',
			assists: '6.8',
			blocks: '1.2',
			fieldGoalPct: '51.2%'
		});
		const last = averages[0].rows[2];
		expect(last).toMatchObject({
			name: 'Ned Oakes',
			points: '—',
			rebounds: '—',
			assists: '—',
			blocks: '—',
			fieldGoalPct: '—'
		});
		expect(averages[0].rows[1].photo).toBeNull();
	});

	it('gives null averages when the finals feed has none', () => {
		const finals = finalsFeed();
		finals.averages = null;
		const head = view(complete(), finals).headToHead!;
		expect(head.averages).toBeNull();
		expect(head.records).toHaveLength(2);
		expect(head.bars.length).toBeGreaterThan(0);
	});
});

describe('toPlayoffsView leaders and awards', () => {
	it('builds nine leader tabs with the first leader and the ranks the feed has', () => {
		const tabs = view(picture()).leaders;
		expect(tabs.map((t) => t.label)).toEqual([
			'Points',
			'Rebounds',
			'Assists',
			'Steals',
			'Blocks',
			'Field goal %',
			'3-pointers made',
			'Double-doubles',
			'Minutes'
		]);
		expect(tabs[0].first).toMatchObject({
			rank: '1',
			name: 'Leader points 1',
			team: 'QXA',
			value: '30.0'
		});
		expect(tabs[0].rest.map((r) => r.rank)).toEqual(['2', '3']);
		expect(tabs[1].rest).toHaveLength(4);
		expect(tabs[2].first).toBeNull();
		expect(tabs[2].rest).toEqual([]);
	});

	it('keeps a rank gap as the feed sends it', () => {
		const f = picture();
		f.leaders![0].leaders[1]!.rank = 3;
		expect(view(f).leaders[0].rest.map((r) => r.rank)).toEqual(['3', '3']);
	});

	it('writes an award card per award with its short code and team awards as lists', () => {
		const awards = view(complete()).awards;
		expect(awards.map((a) => [a.name, a.code, a.kind])).toEqual([
			['Most Valuable Player', 'MVP', 'player'],
			['Finals MVP', 'FMVP', 'player'],
			['East finals MVP', 'ECF MVP', 'player'],
			['West finals MVP', 'WCF MVP', 'player'],
			['Twyman-Stokes Teammate Award', null, 'player'],
			['All-NBA 1st Team', null, 'team']
		]);
		const team = awards[5];
		expect(team.winners).toHaveLength(5);
		expect(team.winners[1]).toMatchObject({ name: 'Eli Fox', team: 'QYA' });
		expect(awards[0].winners).toEqual([{ id: 'a1', name: 'Ada Byrne', photo: null, team: 'QXA' }]);
	});

	it('shows only the first winner of a player award', () => {
		const f = picture();
		f.awards![0].winners = [
			{
				playerId: 'x1',
				name: 'One',
				photoUrl: null,
				teamCode: 'QXA',
				seasonCode: null,
				accent: null
			},
			{
				playerId: 'x2',
				name: 'Two',
				photoUrl: null,
				teamCode: null,
				seasonCode: null,
				accent: null
			}
		];
		expect(view(f).awards[0].winners.map((w) => w.name)).toEqual(['One']);
	});

	it('names the All-NBA team by its number', () => {
		const f = picture();
		const base = f.awards![1];
		f.awards = [2, 3].map((team) => ({ ...base, team }));
		f.awards.push(
			{ ...base, code: 'all_rookie', team: 2 },
			{ ...base, code: 'all_defensive', team: 1 }
		);
		f.awards.push({ ...base, code: 'cup_all_tournament', team: null });
		expect(view(f).awards.map((a) => a.name)).toEqual([
			'All-NBA 2nd Team',
			'All-NBA 3rd Team',
			'All-Rookie 2nd Team',
			'All-Defensive 1st Team',
			'NBA Cup All-Tournament Team'
		]);
		f.awards = [{ ...base, team: null }];
		expect(view(f).awards[0].name).toBe('—');
	});
});

describe('toPlayoffsView bracket', () => {
	const card = (id: string, feed = bracket()) =>
		view(feed).bracket.series.find((series) => series.id === id)!;

	it('has 15 series, 30 sides and 16 round 1 slots in every state', () => {
		for (const feed of [picture(), playin(), bracket(), complete()]) {
			const series = view(feed).bracket.series;
			expect(series).toHaveLength(15);
			expect(series.flatMap((entry) => [entry.top, entry.bottom])).toHaveLength(30);
			expect(series.filter((entry) => entry.id.includes('-r1-'))).toHaveLength(8);
		}
	});

	it('labels the slots of each key', () => {
		expect(card('west-r1-1').bottom.label).toBe('West play-in winner');
		expect(card('east-r2-1').bottom.label).toBe('Winner of East R1 2');
		expect(card('east-r3').top.label).toBe('Winner of East semifinal 1');
		expect(card('finals').top.label).toBe('Winner of East finals');
		expect(card('west-r3').bottom.label).toBe('Winner of West semifinal 2');
		expect(card('east-r2-2').top.label).toBe('Winner of East R1 3');
		expect(view(playin()).bracket.series[0].top.label).toBe('East #1 seed');
	});

	it('writes a missing part of a slot label as a dash', () => {
		const feed = bracket();
		feed.bracket[11].top.label.seed = null;
		expect(card('west-r1-1', feed).top.team).not.toBeNull();
		feed.bracket[11].top.team = null;
		expect(card('west-r1-1', feed).top.label).toBe('West #— seed');
	});

	it('names an undecided side Currently a team when the feed says so, else To be decided', () => {
		const feed = playin();
		feed.bracket[0].top.currently = feed.playIn![0].games[0].top.team;
		const v = view(feed).bracket.series[0];
		expect(v.top.note).toBe('Currently QXG');
		expect(v.bottom.note).toBe('To be decided');
		expect(card('east-r2-1').top.note).toBeNull();
	});

	it('marks the loser of a complete series only', () => {
		const series = card('east-r1-1');
		expect(series.top.loser).toBe(false);
		expect(series.bottom.loser).toBe(true);
		expect(card('east-r1-2').bottom.loser).toBe(false);
		expect(card('east-r2-2').bottom.loser).toBe(false);
	});

	it('lists the games played and the next one, none for the games not scheduled', () => {
		const series = card('east-r1-2');
		expect(series.games).toHaveLength(5);
		expect(series.score).toBe('Series tied 2–2');
		expect(series.games.at(-1)?.final).toBe(false);
		expect(card('east-r1-4').games).toEqual([]);
	});

	it('writes the wins, and a dash for a missing seed or wins', () => {
		expect(card('east-r1-3').top.wins).toBe('0');
		expect(card('east-r1-3').top.seed).toBe('3');
		expect(card('east-r1-4').top.wins).toBe('—');
		expect(card('east-r1-4').bottom.seed).toBe('—');
		expect(card('east-r2-2').top.seed).toBe('');
		expect(card('east-r2-2').top.wins).toBe('');
	});

	it('scores a series from its wins and winner, never the feed sentence, else with a dash', () => {
		expect(card('east-r1-1').score).toBe('QXA wins series 4–1');
		expect(card('east-r1-3').score).toBe('Series tied 0–0');
		expect(card('east-r1-4').score).toBe('—');
	});

	it('flags the overtime game', () => {
		const games = card('east-r1-1').games;
		expect(games[2].overtime).toBe(true);
		expect(games[0].overtime).toBe(false);
	});

	it('labels each game G{n} and at the home team', () => {
		const games = card('east-r1-1').games;
		expect(games.map((game) => game.number)).toEqual(['G1', 'G2', 'G3', 'G4', 'G5']);
		expect(games.map((game) => game.at)).toEqual([
			'at QXA',
			'at QXA',
			'at QXH',
			'at QXH',
			'at QXA'
		]);
	});

	it('writes the OT tag from the exact count, the flag on an old feed, and none in regulation', () => {
		const feed = bracket();
		feed.bracket[0].games[0]!.overtimePeriods = 2;
		const games = card('east-r1-1', feed).games;
		expect(games[0].overtimeTag).toBe('2OT');
		expect(games[2].overtimeTag).toBe('OT');
		expect(games[1].overtimeTag).toBeNull();
		feed.bracket[0].games[1]!.overtimePeriods = 0;
		expect(card('east-r1-1', feed).games[1].overtimeTag).toBeNull();
	});

	it('gives the game winner its logo team, its score first and its side accent', () => {
		const feed = bracket();
		feed.bracket[0].accent = { top: '#112233', bottom: '#445566' };
		const games = card('east-r1-1', feed).games;
		expect(games[0].winner).toMatchObject({ code: 'QXA', score: '105–98' });
		expect(games[0].winner?.team.code).toBe('QXA');
		expect(games[0].accent).toBe('#112233');
		expect(games[2].winner).toMatchObject({ code: 'QXH', score: '112–110' });
		expect(games[2].accent).toBe('#445566');
		expect(games[3].winner).toMatchObject({ code: 'QXA', score: '104–99' });
		expect(games[3].accent).toBe('#112233');
	});

	it('gives a game with no winner no winner team and no accent', () => {
		const feed = bracket();
		feed.bracket[1].accent = { top: '#112233', bottom: '#445566' };
		const game = card('east-r1-2', feed).games[4];
		expect(game.winner).toBeNull();
		expect(game.accent).toBeNull();
	});

	it('gives a winner no accent when the series has none', () => {
		const game = card('east-r1-1').games[0];
		expect(game.winner?.code).toBe('QXA');
		expect(game.accent).toBeNull();
	});

	it("reads each side's resolved color from the feed, null with no accent or no team", () => {
		const feed = bracket();
		feed.bracket[0].accent = { top: '#112233', bottom: '#445566' };
		const series = card('east-r1-1', feed);
		expect(series.top.accent).toBe('#112233');
		expect(series.bottom.accent).toBe('#445566');
		expect(card('east-r1-1').top.accent).toBeNull();
		expect(card('east-r2-2', feed).top.accent).toBeNull();
	});

	it('counts the filled segments from the wins, 0 for missing wins', () => {
		expect(card('east-r1-1').top.filled).toBe(4);
		expect(card('east-r1-1').bottom.filled).toBe(1);
		expect(card('east-r1-3').top.filled).toBe(0);
		expect(card('east-r1-4').top.filled).toBe(0);
		expect(card('east-r2-2').top.filled).toBe(0);
	});

	it('writes the headline and the lead side: winner, leader, tie and missing wins', () => {
		const won = card('east-r1-1');
		expect(won.headline).toBe('QXA wins 4–1');
		expect(won.lead).toBe('top');
		const feed = bracket();
		feed.bracket[1].top.wins = 1;
		feed.bracket[1].bottom.wins = 3;
		const leading = card('east-r1-2', feed);
		expect(leading.headline).toBe('QXE leads 3–1');
		expect(leading.lead).toBe('bottom');
		const tied = card('east-r1-2');
		expect(tied.headline).toBe('Series tied 2–2');
		expect(tied.lead).toBe('top');
		expect(card('east-r1-4').headline).toBe('—');
		expect(card('east-r1-4').lead).toBe('top');
	});

	it('takes the lead from the winner when the bottom side won', () => {
		const feed = bracket();
		feed.bracket[0].winner = 'QXH';
		expect(card('east-r1-1', feed).lead).toBe('bottom');
		expect(card('east-r1-1', feed).headline).toBe('QXH wins 1–4');
	});

	it('writes the kicker from the last postseason date', () => {
		expect(view(bracket()).bracket.kicker).toBe('2027 NBA Playoffs');
	});

	it('mutes the losing side of a final game and writes its scores', () => {
		const game = card('east-r1-1').games[0];
		expect(game.away).toEqual({ code: 'QXH', score: '98', loser: true });
		expect(game.home).toEqual({ code: 'QXA', score: '105', loser: false });
		expect(game.when).toBeNull();
	});

	it('gives a scheduled game with no venue the date alone', () => {
		const feed = bracket();
		const series = feed.bracket.find((entry) => entry.id === 'east-r1-2')!;
		series.games[4]!.venue = null;
		expect(card('east-r1-2', feed).games[4].when).toBe('Apr 28');
	});

	it('gives a scheduled game its date and venue, and no loser', () => {
		const game = card('east-r1-2').games[4];
		expect(game.final).toBe(false);
		expect(game.when).toBe('Apr 28 · Example Arena');
		expect(game.away.score).toBe('—');
		expect(game.away.loser).toBe(false);
		expect(game.home.loser).toBe(false);
	});

	it('writes a final game with no score as dashes', () => {
		const finals = view(complete()).bracket.series.find((series) => series.final)!;
		expect(finals.games[0].away.score).toBe('—');
		expect(finals.games[0].home.score).toBe('—');
	});

	it('links a game only when the feed has its detail', () => {
		const games = card('east-r1-2').games;
		expect(games[0]).toMatchObject({ gameId: 'b201', linked: true });
		expect(games[4]).toMatchObject({ gameId: 'b205', linked: false });
	});

	it('tells a series with two teams, one team and none apart', () => {
		expect(card('east-r1-1').decided).toBe('both');
		expect(card('east-r2-1').decided).toBe('one');
		expect(card('east-r2-2').decided).toBe('none');
		expect(card('west-r1-1').decided).toBe('one');
	});

	it('titles each round and names the card from its titles and sides', () => {
		expect(card('east-r1-1').roundTitle).toBe('East · Round 1');
		expect(card('west-r2-1').roundTitle).toBe('West · Conference semifinals');
		expect(card('finals').roundTitle).toBe('NBA Finals');
		expect(card('east-r1-1').name).toBe('East · Round 1 · QXA · QXH');
	});

	it('flags the Champion only for a complete Finals', () => {
		const finals = (feed: PlayoffsFeed) =>
			view(feed).bracket.series.find((series) => series.final)!;
		expect(finals(complete()).champion).toBe(true);
		expect(finals(bracket()).champion).toBe(false);
		expect(card('east-r1-1').champion).toBe(false);
		expect(card('east-r1-1').complete).toBe(true);
	});

	it('writes the bracket in Spanish', () => {
		preferLanguages(['es-ES']);
		const games = card('east-r1-1').games;
		expect(games[0].number).toBe('P1');
		expect(games[0].at).toBe('en QXA');
		expect(view(bracket()).bracket.kicker).toBe('Playoffs de la NBA 2027');
		const feed = bracket();
		feed.bracket[0].games[0]!.overtimePeriods = 2;
		expect(card('east-r1-1', feed).games[0].overtimeTag).toBe('2TE');
		expect(card('east-r1-1').headline).toBe('QXA gana 4–1');
		expect(card('west-r1-1').bottom.label).toBe('Ganador del play-in del Oeste');
	});
});

describe('toPlayoffsView Spanish', () => {
	it('renders the Spanish strings', () => {
		preferLanguages(['es-ES']);
		const v = view(complete(), finalsFeed());
		expect(v.header.stateLine).toBe('Completa');
		expect(v.header.hero?.label).toBe('Campeones de la NBA 2027');
		expect(v.header.hero?.subline).toMatch(/^Ganó la serie 4–1 ante Summit · /);
		expect(v.header.hero?.games[0].label).toBe('P1');
		expect(v.header.stages[1].label).toBe('Ronda 1');
		expect(v.series[0].tab).toBe('P1');
		expect(v.headToHead?.bars[0].label).toBe('Puntos por partido');
		expect(v.playIn[1].games[0].top.place).toBe('7.º');
		expect(v.road[0].series[0].result).toBe('4–0 G');
		expect(v.road[0].series[0].opponentSeed).toBe('n.º 8');
	});

	it('ends a lost road row with the Spanish loss letter', () => {
		preferLanguages(['es-ES']);
		const finals = finalsFeed();
		finals.road[1].series[0]!.result = 'loss';
		expect(view(complete(), finals).road[1].series[0].result.endsWith(' P')).toBe(true);
	});
});

describe('toPlayoffsView past seasons', () => {
	const past = { past: true };
	const emptyBars = (): PlayoffsFinalsFeed => {
		const f = finalsFeed();
		for (const bar of f.headToHead.bars) for (const entry of bar.values) entry.value = null;
		return f;
	};
	const withSeedless = (): PlayoffsFeed => {
		const f = complete();
		const series = f.bracket.find((entry) => entry.top.team !== null);
		if (!series) throw new Error('fixture');
		series.top.seed = null;
		series.bottom.seed = 3;
		return f;
	};
	const topOf = (v: PlayoffsView, f: PlayoffsFeed) => {
		const id = f.bracket.find((entry) => entry.top.team !== null)!.id;
		return v.bracket.series.find((entry) => entry.id === id)!;
	};

	it('writes the season tag on a past season and none otherwise', () => {
		expect(toPlayoffsView(complete(), null, past).header.tag).toBe('Season 2026-27');
		expect(view(complete()).header.tag).toBeNull();
	});

	it('writes the season tag in Spanish', () => {
		preferLanguages(['es']);
		expect(toPlayoffsView(complete(), null, past).header.tag).toBe('Temporada 2026-27');
	});

	it('gives a historical team no strip and its season code, and a team that kept its name its colors', () => {
		const f = complete();
		const series = f.bracket.find((entry) => entry.top.team !== null)!;
		const team = series.top.team!;
		const id = series.id;
		const side = (feed: PlayoffsFeed) =>
			toPlayoffsView(feed, null, past).bracket.series.find((entry) => entry.id === id)!.top;
		const kept = side(f);
		expect(kept.strip).not.toBeNull();
		expect(kept.label).toBe(team.code);
		team.seasonCode = 'SEA';
		team.historical = true;
		const historical = side(f);
		expect(historical.strip).toBeNull();
		expect(historical.label).toBe('SEA');
	});

	it('keeps its season code on the mark', () => {
		const f = complete();
		f.champion!.team.seasonCode = 'SEA';
		f.champion!.team.historical = true;
		const hero = toPlayoffsView(f, null, past).header.hero!;
		expect(hero.team).toMatchObject({ code: 'QXA', historicalCode: 'SEA' });
	});

	it('draws no play-in section and no play-in stage when the play-in is null', () => {
		const f = complete();
		f.playIn = null;
		const v = toPlayoffsView(f, null, past);
		expect(v.sections).not.toContain('play-in');
		expect(v.header.stages.map((stage) => stage.key)).not.toContain('playin');
		expect(v.header.stages).toHaveLength(4);
		expect(view(complete()).header.stages).toHaveLength(5);
	});

	it('hides the head to head with no bar value on a past season, and keeps it with one', () => {
		const none = toPlayoffsView(complete(), emptyBars(), past);
		expect(none.sections).not.toContain('head-to-head');
		expect(none.headToHead).toBeNull();
		const one = emptyBars();
		one.headToHead.bars[0]!.values[0]!.value = 1.5;
		const kept = toPlayoffsView(complete(), one, past);
		expect(kept.sections).toContain('head-to-head');
		expect(kept.headToHead).not.toBeNull();
	});

	it('keeps the head to head of an all-null finals feed on the current season', () => {
		const finals = emptyBars();
		const v = view(complete(), finals);
		expect(v.sections).toEqual([
			'finals-mvp',
			'series',
			'road',
			'head-to-head',
			'leaders',
			'bracket',
			'play-in',
			'awards'
		]);
		expect(v.headToHead).not.toBeNull();
		expect(toPlayoffsView(complete(), finals, past).headToHead).toBeNull();
	});

	it('closes the sections with no gap when leaders, awards and the play-in are null', () => {
		const f = complete();
		f.leaders = null;
		f.awards = null;
		expect(toPlayoffsView(f, finalsFeed(), past).sections).toEqual([
			'finals-mvp',
			'series',
			'road',
			'head-to-head',
			'bracket',
			'play-in'
		]);
		f.playIn = null;
		expect(toPlayoffsView(f, finalsFeed(), past).sections).toEqual([
			'finals-mvp',
			'series',
			'road',
			'head-to-head',
			'bracket'
		]);
	});

	it('has no finals MVP when neither the finals nor the awards carry one', () => {
		const f = complete();
		f.awards = (f.awards ?? []).filter((award) => !award.code.endsWith('finals_mvp'));
		const finals = finalsFeed();
		finals.finalsMvp = null;
		const v = toPlayoffsView(f, finals, past);
		expect(v.conferenceMvps).toEqual([]);
		expect(v.sections).not.toContain('finals-mvp');
	});

	it('draws no seed number for a null seed on a past season, and the number otherwise', () => {
		const f = withSeedless();
		const v = toPlayoffsView(f, null, past);
		expect(topOf(v, f).top.seed).toBe('');
		expect(topOf(v, f).bottom.seed).toBe('3');
	});

	it('keeps the dash for a null seed on the current season', () => {
		const f = withSeedless();
		const v = view(f);
		expect(topOf(v, f).top.seed).toBe('—');
		expect(topOf(v, f).bottom.seed).toBe('3');
	});
});

describe('toPlayoffsView composed series summaries', () => {
	const finalsSeries = (f: PlayoffsFeed) => f.bracket.find((series) => series.conference === null)!;

	it('writes a 4-3 Finals card score from the wins and the winner and never the feed sentence', () => {
		const f = complete();
		const series = finalsSeries(f);
		series.summary = 'QXA WINS SERIES 4-3 (English sentinel)';
		series.top.wins = 4;
		series.bottom.wins = 3;
		series.winner = series.top.team!.code;
		const score = view(f, finalsFeed()).bracket.series.find((card) => card.final)!.score;
		expect(score).toBe(`${series.top.team!.code} wins series 4–3`);
		preferLanguages(['es-ES']);
		expect(view(f, finalsFeed()).bracket.series.find((card) => card.final)!.score).toBe(
			`${series.top.team!.code} gana la serie 4–3`
		);
	});

	it('shows a dash when a side has no wins', () => {
		const f = complete();
		const series = finalsSeries(f);
		series.summary = 'English sentinel';
		series.top.wins = null;
		expect(view(f, finalsFeed()).bracket.series.find((card) => card.final)!.score).toBe('—');
	});

	it('writes the Finals state line from the Finals series, not from the feed summary', () => {
		const f = inState('finals');
		f.finalsSummary = 'English sentinel';
		const series = finalsSeries(f);
		series.top.wins = 3;
		series.bottom.wins = 2;
		series.winner = null;
		expect(view(f).header.stateLine).toBe(
			`NBA Finals · Game 5 · ${series.top.team!.code} leads series 3–2`
		);
		preferLanguages(['es-ES']);
		expect(view(f).header.stateLine).toContain('lidera la serie 3–2');
	});

	it('writes the state line without the summary when the Finals series has no wins', () => {
		const f = inState('finals');
		finalsSeries(f).top.wins = null;
		expect(view(f).header.stateLine).toBe('NBA Finals');
	});
});

describe('toPlayoffsView season codes', () => {
	it('draws the season code of a leader and an award winner, else the team code', () => {
		const f = complete();
		f.leaders![0]!.leaders[0]!.seasonCode = 'NO';
		f.awards![0]!.winners[0].seasonCode = 'NO';
		const v = view(f, finalsFeed());
		expect(v.leaders[0].first?.team).toBe('NO');
		expect(v.leaders[0].rest[0].team).toBe('QYA');
		expect(v.awards[0].winners[0].team).toBe('NO');
	});

	it('draws the season code of the conference MVPs, the Finals MVP, the records and the averages', () => {
		const f = complete();
		for (const award of f.awards!) {
			if (award.code.endsWith('east_finals_mvp')) award.winners[0].seasonCode = 'NO';
		}
		const finals = finalsFeed();
		finals.finalsMvp!.seasonCode = 'NJ';
		finals.headToHead.records[0].seasonCode = 'NJ';
		finals.averages![0].seasonCode = 'NO';
		const v = view(f, finals);
		expect(v.conferenceMvps.find((mvp) => mvp.key === 'east')?.team).toBe('NO');
		expect(v.finalsMvp?.team).toBe('NJ');
		expect(v.headToHead?.records[0].team).toBe('NJ');
		expect(v.headToHead?.records[1].team).toBe('QYA');
		expect(v.headToHead?.averages![0].label).toBe('NO');
		expect(v.headToHead?.averages![0].key).toBe('QXA');
	});
});

describe('toPlayoffsView award names and codes', () => {
	it('writes the Spanish short codes from the award code', () => {
		preferLanguages(['es-ES']);
		const codes = Object.fromEntries(
			view(complete(), finalsFeed()).awards.map((award) => [award.key, award.code])
		);
		expect(codes.mvp).toBe('MVP');
		expect(codes.finals_mvp).toBe('MVP FINALES');
		expect(codes.east_finals_mvp).toBe('MVP ESTE');
		expect(codes.west_finals_mvp).toBe('MVP OESTE');
	});

	it('keeps the English short codes', () => {
		const codes = Object.fromEntries(
			view(complete(), finalsFeed()).awards.map((award) => [award.key, award.code])
		);
		expect(codes.finals_mvp).toBe('FMVP');
		expect(codes.east_finals_mvp).toBe('ECF MVP');
	});

	it('writes the award names and short codes of every code through the exported helpers', () => {
		const expected = {
			dpoy: 'JDA',
			roy: 'NDA',
			sixth_man: 'SHA',
			mip: 'JMM',
			cpoy: 'JCA',
			all_star_mvp: 'MVP ALL-STAR',
			cup_mvp: 'MVP COPA'
		} as const;
		preferLanguages(['es-ES']);
		for (const [code, short] of Object.entries(expected)) {
			expect(awardShortCode(code as keyof typeof expected)).toBe(short);
			expect(awardName(code as keyof typeof expected, null)).not.toBeNull();
		}
		expect(awardName('all_defensive', 2)).toBe('Mejor quinteto defensivo (2.º)');
		expect(awardName('all_defensive', 9)).toBeNull();
		expect(awardShortCode('twyman_stokes')).toBeNull();
	});
});

describe('toPlayoffsView team logos', () => {
	it("carries the feed's logo of the champion into the hero, and no key for a null logo", () => {
		const withLogo = inState('complete', (f) => {
			f.champion!.team.logo = { light: 'https://example.com/a-light.svg', dark: null };
		});
		expect(view(withLogo).header.hero!.team.logo).toEqual({
			light: 'https://example.com/a-light.svg',
			dark: null
		});
		const plain = inState('complete', (f) => {
			f.champion!.team.logo = null;
		});
		expect('logo' in view(plain).header.hero!.team).toBe(false);
	});
});

describe('toSeriesPageView', () => {
	const series = (id: string, f: PlayoffsFeed = bracket()) => {
		const found = f.bracket.find((s) => s.id === id)!;
		return found;
	};
	const withAccent = () => {
		const f = bracket();
		series('east-r1-1', f).accent = { top: '#112233', bottom: '#445566' };
		return f;
	};
	const page = (
		f: PlayoffsFeed,
		id: string,
		finals: PlayoffsFinalsFeed | null = null,
		past = false
	) => toSeriesPageView(f, finals, id, { past })!;

	it('draws a complete series', () => {
		const v = page(withAccent(), 'east-r1-1');
		expect(v.kicker).toBe('2027 NBA Playoffs');
		expect(v.round).toBe('East · Round 1');
		expect(v.top).toMatchObject({
			code: 'QXA',
			seed: 'No. 1 seed',
			wins: '4',
			lead: true,
			loser: false,
			accent: '#112233'
		});
		expect(v.bottom).toMatchObject({
			code: 'QXH',
			seed: 'No. 8 seed',
			wins: '1',
			lead: false,
			loser: true,
			accent: '#445566'
		});
		expect(v.status).toBe('QXA wins the series 4–1');
		expect(v.dates).toBe('Apr 19 – Apr 28');
		expect(v.games.map((g) => g.title)).toEqual(['Game 1', 'Game 2', 'Game 3', 'Game 4', 'Game 5']);
		const g1 = v.games[0];
		expect(g1.meta).toBe('Apr 19 · Example Arena');
		expect(g1.sides.map((s) => [s.code, s.score, s.loser])).toEqual([
			['QXA', '105', false],
			['QXH', '98', true]
		]);
		expect(g1).toMatchObject({ gameId: 'b101', linked: true, key: 'b101', leaders: null });
		expect(g1.rule).toEqual({ accent: '#112233' });
		expect(v.games[2].rule).toEqual({ accent: '#445566' });
	});

	it('writes a tie and a lead', () => {
		const tied = page(bracket(), 'east-r1-2');
		expect(tied.status).toBe('Series tied 2–2');
		expect(tied.top.lead).toBe(true);
		expect(tied.bottom.lead).toBe(true);
		const f = bracket();
		series('east-r1-2', f).top.wins = 3;
		const led = page(f, 'east-r1-2');
		expect(led.status).toBe('QXD leads 3–2');
		expect(led.top.lead).toBe(true);
		expect(led.bottom.lead).toBe(false);
		expect(led.bottom.loser).toBe(false);
	});

	it('tags overtime games', () => {
		const f = bracket();
		const games = series('east-r1-1', f).games;
		expect(page(f, 'east-r1-1').games.map((g) => g.overtimeTag)).toEqual([
			null,
			null,
			'OT',
			null,
			null
		]);
		games[2]!.overtimePeriods = 2;
		expect(page(f, 'east-r1-1').games[2].overtimeTag).toBe('2OT');
		games[2]!.overtimePeriods = 0;
		games[2]!.overtime = false;
		expect(page(f, 'east-r1-1').games[2].overtimeTag).toBeNull();
	});

	it('names the home team when the venue is missing', () => {
		const f = bracket();
		series('east-r1-1', f).games[0]!.venue = null;
		expect(page(f, 'east-r1-1').games[0].meta).toBe('Apr 19 · at QXA');
	});

	it('draws a scheduled game with dashes and no rule', () => {
		const g = page(bracket(), 'east-r1-3').games[0];
		expect(g.sides.map((s) => [s.score, s.loser])).toEqual([
			['—', false],
			['—', false]
		]);
		expect(g.rule).toBeNull();
		expect(g.linked).toBe(false);
	});

	it('returns null for an unknown or undecided series', () => {
		const f = bracket();
		expect(toSeriesPageView(f, null, 'east-r2-1')).toBeNull();
		expect(toSeriesPageView(f, null, 'east-r2-2')).toBeNull();
		expect(toSeriesPageView(f, null, 'nope')).toBeNull();
		expect(toSeriesPageView(f, null, '')).toBeNull();
	});

	it('writes the Finals leaders in the order of the sides', () => {
		const f = scored(complete());
		const v = page(f, 'finals', finalsFeed());
		expect(v.games[0].leaders).toBe('Bea Home1 27 PTS · Aaron Away1 25 PTS');
		expect(v.games[2].leaders).toBe('Aaron Away3 27 PTS · Bea Home3 25 PTS');
		expect(v.games[4].leaders).toBeNull();
		expect(page(f, 'finals').games.every((g) => g.leaders === null)).toBe(true);
	});

	it('gives no leader line to a series other than the Finals', () => {
		const v = page(bracket(), 'east-r1-1', finalsFeed());
		expect(v.games.every((g) => g.leaders === null)).toBe(true);
	});

	it('draws no seed line for a null seed on a past season, a dash on the current one', () => {
		expect(page(bracket(), 'east-r1-4', null, true).bottom.seed).toBeNull();
		expect(page(bracket(), 'east-r1-4').bottom.seed).toBe('No. — seed');
	});

	it('has no status and a dash for a missing win count', () => {
		const f = bracket();
		series('east-r1-1', f).bottom.wins = null;
		const v = page(f, 'east-r1-1');
		expect(v.status).toBeNull();
		expect(v.bottom.wins).toBe('—');
	});

	it('has no dates for a series with no games', () => {
		const f = bracket();
		const s = series('east-r1-1', f);
		(s as { games: unknown[] }).games = [];
		expect(page(f, 'east-r1-1').dates).toBeNull();
		expect(page(f, 'east-r1-1').games).toEqual([]);
	});

	it('has a null accent when the series has none', () => {
		const v = page(bracket(), 'east-r1-1');
		expect(v.top.accent).toBeNull();
		expect(v.bottom.accent).toBeNull();
		expect(v.games[0].rule).toEqual({ accent: null });
	});

	it('writes the Spanish strings', () => {
		preferLanguages(['es-ES']);
		const f = bracket();
		const games = series('east-r1-1', f).games;
		games[2]!.overtimePeriods = 2;
		games[0]!.venue = null;
		const v = page(f, 'east-r1-1');
		expect(v.status).toBe('QXA gana la serie 4–1');
		expect(v.games[0].title).toBe('Partido 1');
		expect(v.games[2].overtimeTag).toBe('2TE');
		expect(v.games[0].meta.endsWith('en QXA')).toBe(true);
	});
});
