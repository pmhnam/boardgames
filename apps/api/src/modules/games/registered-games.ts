import type { GameModule } from '@bgp/game-core';
import { AvalonGame } from '@bgp/game-avalon';
import { BanTauGame } from '@bgp/game-ban-tau';
import { CapSoGame } from '@bgp/game-cap-so';
import { CaroGame } from '@bgp/game-caro';
import { CatanGame } from '@bgp/game-catan';
import { BangGame } from '@bgp/game-bang';
import { CrewTricksGame } from '@bgp/game-crew-tricks';
import { GridClaimGame } from '@bgp/game-demo';
import { HarmoniesGame } from '@bgp/game-harmonies';
import { NoiTuGame } from '@bgp/game-noi-tu';
import { OAnQuanGame } from '@bgp/game-o-an-quan';
import { SplendorGame } from '@bgp/game-splendor';
import { TimSoGame } from '@bgp/game-tim-so';
import { WerewolfGame } from '@bgp/game-werewolf';
import { XepSoGame } from '@bgp/game-xep-so';

/** The one place the API learns which games exist. Add new game packages here. */
export const registeredGames: GameModule[] = [
  HarmoniesGame,
  SplendorGame,
  WerewolfGame,
  AvalonGame,
  CatanGame,
  BangGame,
  CrewTricksGame,
  CapSoGame,
  CaroGame,
  OAnQuanGame,
  TimSoGame,
  BanTauGame,
  NoiTuGame,
  XepSoGame,
  GridClaimGame,
];
