import type { AvalonView } from '@bgp/game-avalon';
import type { BanTauView } from '@bgp/game-ban-tau';
import type { BangView } from '@bgp/game-bang';
import type { CapSoView } from '@bgp/game-cap-so';
import type { CaroView } from '@bgp/game-caro';
import type { CatanView } from '@bgp/game-catan';
import type { CrewTricksView } from '@bgp/game-crew-tricks';
import type { GridClaimView } from '@bgp/game-demo';
import type { HarmoniesView } from '@bgp/game-harmonies';
import type { NoiTuView } from '@bgp/game-noi-tu';
import type { OAnQuanView } from '@bgp/game-o-an-quan';
import type { SplendorView } from '@bgp/game-splendor';
import type { TimSoView } from '@bgp/game-tim-so';
import type { WerewolfView } from '@bgp/game-werewolf';
import type { XepSoView } from '@bgp/game-xep-so';
import { describe, expect, it } from 'vitest';
import { awaitsAvalonViewer } from './avalon/turn';
import { awaitsBanTauViewer } from './ban-tau/turn';
import { awaitsBangViewer } from './bang/turn';
import { awaitsCapSoViewer } from './cap-so/turn';
import { awaitsCaroViewer } from './caro/turn';
import { awaitsCatanViewer } from './catan/turn';
import { awaitsCrewTricksViewer } from './crew-tricks/turn';
import { awaitsGridClaimViewer } from './grid-claim/turn';
import { awaitsHarmoniesViewer } from './harmonies/turn';
import { awaitsNoiTuViewer } from './noi-tu/turn';
import { awaitsOAnQuanViewer } from './o-an-quan/turn';
import { awaitsSplendorViewer } from './splendor/turn';
import { awaitsTimSoViewer } from './tim-so/turn';
import { awaitsWerewolfViewer } from './werewolf/turn';
import { awaitsXepSoViewer } from './xep-so/turn';

// Each function reads a few fields of a large view; only those are filled in here.
const view = <T>(fields: unknown) => fields as T;

describe('games that take turns', () => {
  const playing = { phase: 'PLAYING', turn: { activePlayerId: 'p1' } };
  const over = { phase: 'FINISHED', turn: { activePlayerId: 'p1' } };

  it('splendor waits on whoever holds the turn, until it is over', () => {
    expect(awaitsSplendorViewer(view<SplendorView>(playing), 'p1')).toBe(true);
    expect(awaitsSplendorViewer(view<SplendorView>(playing), 'p2')).toBe(false);
    expect(awaitsSplendorViewer(view<SplendorView>(over), 'p1')).toBe(false);
  });

  it('harmonies waits on whoever holds the turn, until it is over', () => {
    expect(awaitsHarmoniesViewer(view<HarmoniesView>(playing), 'p1')).toBe(true);
    expect(awaitsHarmoniesViewer(view<HarmoniesView>(playing), 'p2')).toBe(false);
    expect(awaitsHarmoniesViewer(view<HarmoniesView>(over), 'p1')).toBe(false);
  });

  it('caro waits on whoever holds the turn, until it is over', () => {
    expect(awaitsCaroViewer(view<CaroView>(playing), 'p1')).toBe(true);
    expect(awaitsCaroViewer(view<CaroView>(playing), 'p2')).toBe(false);
    expect(awaitsCaroViewer(view<CaroView>(over), 'p1')).toBe(false);
  });

  it('ô ăn quan waits on whoever holds the turn, until it is over', () => {
    expect(awaitsOAnQuanViewer(view<OAnQuanView>(playing), 'p1')).toBe(true);
    expect(awaitsOAnQuanViewer(view<OAnQuanView>(playing), 'p2')).toBe(false);
    expect(awaitsOAnQuanViewer(view<OAnQuanView>(over), 'p1')).toBe(false);
  });

  it('grid claim waits on whoever holds the turn, until it is over', () => {
    expect(awaitsGridClaimViewer(view<GridClaimView>(playing), 'p1')).toBe(true);
    expect(awaitsGridClaimViewer(view<GridClaimView>(playing), 'p2')).toBe(false);
    expect(awaitsGridClaimViewer(view<GridClaimView>(over), 'p1')).toBe(false);
  });
});

describe('awaitsCatanViewer', () => {
  const idle = { mustDiscard: 0, canRespond: false };
  const catan = (fields: { phase?: string; step?: string; legal?: object }) =>
    view<CatanView>({
      phase: fields.phase ?? 'PLAYING',
      turn: { activePlayerId: 'p1', step: fields.step ?? 'MAIN' },
      legal: { ...idle, ...fields.legal },
    });

  it('waits on whoever holds the turn', () => {
    expect(awaitsCatanViewer(catan({}), 'p1')).toBe(true);
    expect(awaitsCatanViewer(catan({}), 'p2')).toBe(false);
  });

  it('waits on anyone who owes cards to a 7, and only on them', () => {
    const owing = catan({ step: 'DISCARD', legal: { mustDiscard: 4 } });
    expect(awaitsCatanViewer(owing, 'p2')).toBe(true);
    expect(awaitsCatanViewer(catan({ step: 'DISCARD' }), 'p1')).toBe(false);
  });

  it('waits on a player with an offer to answer', () => {
    expect(awaitsCatanViewer(catan({ legal: { canRespond: true } }), 'p2')).toBe(true);
  });

  it('waits on nobody once it is over', () => {
    expect(awaitsCatanViewer(catan({ phase: 'FINISHED' }), 'p1')).toBe(false);
  });
});

describe('games that ask each player what they owe', () => {
  it('bang waits on a player with a prompt', () => {
    const bang = (prompt: string | null, phase = 'PLAYING') =>
      view<BangView>({ phase, me: { legal: { prompt } } });
    expect(awaitsBangViewer(bang('PLAY'))).toBe(true);
    expect(awaitsBangViewer(bang(null))).toBe(false);
    expect(awaitsBangViewer(bang('PLAY', 'FINISHED'))).toBe(false);
    expect(awaitsBangViewer(view<BangView>({ phase: 'PLAYING', me: null }))).toBe(false);
  });

  it('tim-so waits on every player at once, until it is over', () => {
    const timSo = (phase: string) => view<TimSoView>({ phase, playerIds: ['p1', 'p2'] });
    expect(awaitsTimSoViewer(timSo('PLAYING'), 'p1')).toBe(true);
    expect(awaitsTimSoViewer(timSo('PLAYING'), 'p2')).toBe(true);
    expect(awaitsTimSoViewer(timSo('PLAYING'), 'p3')).toBe(false);
    expect(awaitsTimSoViewer(timSo('FINISHED'), 'p1')).toBe(false);
  });

  it('noi-tu waits on the speaker, or on voters who have not voted yet', () => {
    const noiTu = (phase: string, vote: unknown = null) =>
      view<NoiTuView>({ phase, speakerId: 'p1', vote });
    expect(awaitsNoiTuViewer(noiTu('SAYING'), 'p1')).toBe(true);
    expect(awaitsNoiTuViewer(noiTu('SAYING'), 'p2')).toBe(false);
    const voting = noiTu('VOTING', { voterIds: ['p2', 'p3'], votedIds: ['p2'] });
    expect(awaitsNoiTuViewer(voting, 'p1')).toBe(false);
    expect(awaitsNoiTuViewer(voting, 'p2')).toBe(false);
    expect(awaitsNoiTuViewer(voting, 'p3')).toBe(true);
    expect(awaitsNoiTuViewer(noiTu('FINISHED'), 'p1')).toBe(false);
  });

  it('cap-so waits on whoever holds the turn, until it is over', () => {
    const capSo = (phase: string) => view<CapSoView>({ phase, activePlayerId: 'p1' });
    expect(awaitsCapSoViewer(capSo('PLAYING'), 'p1')).toBe(true);
    expect(awaitsCapSoViewer(capSo('PLAYING'), 'p2')).toBe(false);
    expect(awaitsCapSoViewer(capSo('FINISHED'), 'p1')).toBe(false);
  });

  it('xep-so waits on whoever holds the turn, until it is over', () => {
    const xepSo = (phase: string) => view<XepSoView>({ phase, activePlayerId: 'p1' });
    expect(awaitsXepSoViewer(xepSo('PLAYING'), 'p1')).toBe(true);
    expect(awaitsXepSoViewer(xepSo('PLAYING'), 'p2')).toBe(false);
    expect(awaitsXepSoViewer(xepSo('FINISHED'), 'p1')).toBe(false);
  });

  it('crew-tricks waits on a player with a prompt, never for a signal', () => {
    const crew = (prompt: string | null, phase = 'PLAYING') =>
      view<CrewTricksView>({ phase, me: { legal: { prompt, signalCardIds: ['c1'] } } });
    expect(awaitsCrewTricksViewer(crew('PLAY_CARD'))).toBe(true);
    expect(awaitsCrewTricksViewer(crew('TAKE_TASK', 'DRAFT'))).toBe(true);
    expect(awaitsCrewTricksViewer(crew(null))).toBe(false);
    expect(awaitsCrewTricksViewer(crew('PLAY_CARD', 'FINISHED'))).toBe(false);
    expect(awaitsCrewTricksViewer(view<CrewTricksView>({ phase: 'PLAYING', me: null }))).toBe(
      false,
    );
  });

  it('werewolf waits on a player who owes an action', () => {
    const werewolf = (action: string | null, phase = 'NIGHT') =>
      view<WerewolfView>({ phase, me: { legal: { action } } });
    expect(awaitsWerewolfViewer(werewolf('VOTE'))).toBe(true);
    expect(awaitsWerewolfViewer(werewolf(null))).toBe(false);
    expect(awaitsWerewolfViewer(werewolf('VOTE', 'FINISHED'))).toBe(false);
    expect(awaitsWerewolfViewer(view<WerewolfView>({ phase: 'NIGHT', me: null }))).toBe(false);
  });

  it('avalon waits on a player with anything to do', () => {
    const nothing = {
      propose: null,
      vote: null,
      quest: null,
      ladyTargets: [],
      assassinTargets: [],
    };
    const avalon = (legal: object) => view<AvalonView>({ legal: { ...nothing, ...legal } });
    expect(awaitsAvalonViewer(avalon({}))).toBe(false);
    expect(awaitsAvalonViewer(avalon({ propose: { teamSize: 2 } }))).toBe(true);
    expect(awaitsAvalonViewer(avalon({ vote: { proposal: 1 } }))).toBe(true);
    expect(awaitsAvalonViewer(avalon({ quest: { quest: 1, canFail: false } }))).toBe(true);
    expect(awaitsAvalonViewer(avalon({ ladyTargets: ['p2'] }))).toBe(true);
    expect(awaitsAvalonViewer(avalon({ assassinTargets: ['p2'] }))).toBe(true);
  });
});

describe('awaitsBanTauViewer', () => {
  const banTau = (fields: object) =>
    view<BanTauView>({ playerIds: ['p1', 'p2'], turn: { activePlayerId: 'p1' }, ...fields });

  it('waits on each player until their fleet is hidden', () => {
    const placing = banTau({ phase: 'PLACING', ready: [false, true] });
    expect(awaitsBanTauViewer(placing, 'p1')).toBe(true);
    expect(awaitsBanTauViewer(placing, 'p2')).toBe(false);
  });

  it('then waits on whoever is firing, until it is over', () => {
    const firing = banTau({ phase: 'FIRING', ready: [true, true] });
    expect(awaitsBanTauViewer(firing, 'p1')).toBe(true);
    expect(awaitsBanTauViewer(firing, 'p2')).toBe(false);
    expect(awaitsBanTauViewer(banTau({ phase: 'FINISHED', ready: [true, true] }), 'p1')).toBe(
      false,
    );
  });

  it('never waits on someone not seated', () => {
    expect(awaitsBanTauViewer(banTau({ phase: 'PLACING', ready: [false, false] }), 'p9')).toBe(
      false,
    );
  });
});
