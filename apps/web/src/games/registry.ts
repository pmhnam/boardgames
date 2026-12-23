import { lazy } from 'react';
import type { GameUiDefinition } from './types';
import { AvalonSettingsForm, describeAvalonSettings } from './avalon/SettingsForm';
import { awaitsAvalonViewer } from './avalon/turn';
import { CapSoSettingsForm, describeCapSoSettings } from './cap-so/SettingsForm';
import { capSoRuleText } from './cap-so/text';
import { awaitsCapSoViewer } from './cap-so/turn';
import { CaroSettingsForm, describeCaroSettings } from './caro/SettingsForm';
import { awaitsCaroViewer } from './caro/turn';
import { CatanSettingsForm, describeCatanSettings } from './catan/SettingsForm';
import { awaitsCatanViewer } from './catan/turn';
import { awaitsBangViewer } from './bang/turn';
import { CrewTricksSettingsForm, describeCrewTricksSettings } from './crew-tricks/SettingsForm';
import { awaitsCrewTricksViewer } from './crew-tricks/turn';
import { awaitsGridClaimViewer } from './grid-claim/turn';
import { HarmoniesSettingsForm, describeHarmoniesSettings } from './harmonies/SettingsForm';
import { NoiTuSettingsForm, describeNoiTuSettings } from './noi-tu/SettingsForm';
import { noiTuRuleText } from './noi-tu/text';
import { NOI_TU_OVERTAKEN_RULES, awaitsNoiTuViewer } from './noi-tu/turn';
import { awaitsHarmoniesViewer } from './harmonies/turn';
import { BanTauSettingsForm, describeBanTauSettings } from './ban-tau/SettingsForm';
import { awaitsBanTauViewer } from './ban-tau/turn';
import { OAnQuanSettingsForm, describeOAnQuanSettings } from './o-an-quan/SettingsForm';
import { awaitsOAnQuanViewer } from './o-an-quan/turn';
import { warmSplendorArt } from './splendor/assets';
import { SplendorSettingsForm, describeSplendorSettings } from './splendor/SettingsForm';
import { awaitsSplendorViewer } from './splendor/turn';
import { TimSoSettingsForm, describeTimSoSettings } from './tim-so/SettingsForm';
import { TIM_SO_OVERTAKEN_RULES, awaitsTimSoViewer } from './tim-so/turn';
import { WerewolfSettingsForm, describeWerewolfSettings } from './werewolf/SettingsForm';
import { awaitsWerewolfViewer } from './werewolf/turn';
import { XepSoSettingsForm, describeXepSoSettings } from './xep-so/SettingsForm';
import { xepSoRuleText } from './xep-so/text';
import { awaitsXepSoViewer } from './xep-so/turn';

type GameView = GameUiDefinition['component'];

/**
 * A game's table is fetched when a match of it is on its way, not with the lobby: nobody
 * opening one game should wait for the other six.
 */
function onDemand(load: () => Promise<GameView>): Pick<GameUiDefinition, 'component' | 'preload'> {
  return {
    component: lazy(async () => ({ default: await load() })),
    preload: () => void load(),
  };
}

const splendorView = onDemand(() =>
  import('./splendor/GameView').then((module) => module.SplendorGameView),
);

/** The one place the web app learns which games it can render. Add new game UIs here. */
const definitions: GameUiDefinition[] = [
  {
    gameType: 'harmonies',
    card: {
      icon: '🌿',
      hue: 140,
      tagline: {
        vi: 'Xếp cảnh quan, tạo nơi ở cho muông thú.',
        en: 'Build landscapes and give animals a home.',
      },
    },
    ...onDemand(() => import('./harmonies/GameView').then((module) => module.HarmoniesGameView)),
    awaitsViewer: awaitsHarmoniesViewer,
    supportsAutoplay: true,
    SettingsForm: HarmoniesSettingsForm,
    describeSettings: describeHarmoniesSettings,
  },
  {
    gameType: 'splendor',
    card: {
      icon: '💎',
      hue: 265,
      tagline: {
        vi: 'Gom đá quý, mua thẻ, chiêu mộ quý tộc.',
        en: 'Collect gems, buy cards, court the nobles.',
      },
    },
    component: splendorView.component,
    preload: () => {
      splendorView.preload?.();
      warmSplendorArt();
    },
    awaitsViewer: awaitsSplendorViewer,
    supportsAutoplay: true,
    SettingsForm: SplendorSettingsForm,
    describeSettings: describeSplendorSettings,
  },
  {
    gameType: 'werewolf',
    card: {
      icon: '🐺',
      hue: 225,
      tagline: {
        vi: 'Dân làng tìm sói trước khi bị cắn hết.',
        en: 'Villagers hunt the wolves before the wolves get them.',
      },
    },
    ...onDemand(() => import('./werewolf/GameView').then((module) => module.WerewolfGameView)),
    awaitsViewer: awaitsWerewolfViewer,
    SettingsForm: WerewolfSettingsForm,
    describeSettings: describeWerewolfSettings,
    // Nights and votes are everyone acting at once.
    resendOnConflict: true,
  },
  {
    gameType: 'avalon',
    card: {
      icon: '🗡️',
      hue: 45,
      tagline: {
        vi: 'Phe thiện làm nhiệm vụ, phe ác ngầm phá hoại.',
        en: 'The loyal run quests while hidden traitors sabotage them.',
      },
    },
    ...onDemand(() => import('./avalon/GameView').then((module) => module.AvalonGameView)),
    awaitsViewer: awaitsAvalonViewer,
    SettingsForm: AvalonSettingsForm,
    describeSettings: describeAvalonSettings,
    // Everyone votes on a team, and plays quest cards, at once.
    resendOnConflict: true,
  },
  {
    gameType: 'catan',
    card: {
      icon: '🌾',
      hue: 28,
      tagline: {
        vi: 'Thu tài nguyên, xây đường và thành, giao thương.',
        en: 'Gather resources, build roads and cities, and trade.',
      },
    },
    ...onDemand(() => import('./catan/GameView').then((module) => module.CatanGameView)),
    awaitsViewer: awaitsCatanViewer,
    SettingsForm: CatanSettingsForm,
    describeSettings: describeCatanSettings,
    // Hands are discarded to a 7, and a trade offer is answered, by several players at once.
    resendOnConflict: true,
  },
  {
    gameType: 'bang',
    card: {
      icon: '🤠',
      hue: 8,
      tagline: {
        vi: 'Đấu súng miền Tây: ai là phó cảnh sát, ai ngoài vòng pháp luật?',
        en: 'A Wild West shootout: who is a deputy, and who an outlaw?',
      },
    },
    ...onDemand(() => import('./bang/GameView').then((module) => module.BangGameView)),
    awaitsViewer: awaitsBangViewer,
  },
  {
    gameType: 'crew-tricks',
    card: {
      icon: '🤝',
      hue: 175,
      tagline: {
        vi: 'Cả đội đánh bài theo chất, không nói một lời, để hoàn thành nhiệm vụ.',
        en: 'A team plays tricks in silence to get every task done.',
      },
    },
    ...onDemand(() => import('./crew-tricks/GameView').then((module) => module.CrewTricksGameView)),
    awaitsViewer: awaitsCrewTricksViewer,
    supportsAutoplay: true,
    SettingsForm: CrewTricksSettingsForm,
    describeSettings: describeCrewTricksSettings,
    // Anyone may signal between tricks, racing the card that starts the next.
    resendOnConflict: true,
  },
  {
    gameType: 'cap-so',
    card: {
      icon: '🔢',
      hue: 30,
      tagline: {
        vi: 'Ghép cặp số giống nhau hoặc tổng 10, ai nhiều cặp hơn thắng.',
        en: 'Pair equal numbers or ones that make ten; most pairs wins.',
      },
    },
    ...onDemand(() => import('./cap-so/GameView').then((module) => module.CapSoGameView)),
    awaitsViewer: awaitsCapSoViewer,
    supportsAutoplay: true,
    SettingsForm: CapSoSettingsForm,
    describeSettings: describeCapSoSettings,
    ruleText: capSoRuleText,
  },
  {
    gameType: 'caro',
    card: {
      icon: '❌',
      hue: 5,
      tagline: {
        vi: 'Năm quân liền nhau trên giấy kẻ ô là thắng.',
        en: 'Five in a row on squared paper wins.',
      },
    },
    ...onDemand(() => import('./caro/GameView').then((module) => module.CaroGameView)),
    awaitsViewer: awaitsCaroViewer,
    supportsAutoplay: true,
    SettingsForm: CaroSettingsForm,
    describeSettings: describeCaroSettings,
  },
  {
    gameType: 'o-an-quan',
    card: {
      icon: '🪨',
      hue: 95,
      tagline: {
        vi: 'Rải sỏi quanh sân, ăn dân ăn quan như ngày bé.',
        en: 'Sow pebbles round a chalked yard and capture the big stones.',
      },
    },
    ...onDemand(() => import('./o-an-quan/GameView').then((module) => module.OAnQuanGameView)),
    awaitsViewer: awaitsOAnQuanViewer,
    supportsAutoplay: true,
    SettingsForm: OAnQuanSettingsForm,
    describeSettings: describeOAnQuanSettings,
  },
  {
    gameType: 'tim-so',
    card: {
      icon: '🔍',
      hue: 265,
      tagline: {
        vi: 'Đua nhau tìm số theo thứ tự 1, 2, 3… ai khoanh nhiều hơn thắng.',
        en: 'Race to find 1, 2, 3… on a scattered sheet; most numbers wins.',
      },
    },
    ...onDemand(() => import('./tim-so/GameView').then((module) => module.TimSoGameView)),
    awaitsViewer: awaitsTimSoViewer,
    SettingsForm: TimSoSettingsForm,
    describeSettings: describeTimSoSettings,
    // Everyone is after the same number: whoever loses the race is refused, not at fault.
    resendOnConflict: true,
    overtakenRules: TIM_SO_OVERTAKEN_RULES,
  },
  {
    gameType: 'noi-tu',
    card: {
      icon: '🔗',
      hue: 160,
      tagline: {
        vi: 'Nối từ hai tiếng theo vòng, bí từ hay hết giờ là bị loại.',
        en: 'Chain two-syllable Vietnamese words round the table; stall and you are out.',
      },
    },
    ...onDemand(() => import('./noi-tu/GameView').then((module) => module.NoiTuGameView)),
    awaitsViewer: awaitsNoiTuViewer,
    SettingsForm: NoiTuSettingsForm,
    describeSettings: describeNoiTuSettings,
    ruleText: noiTuRuleText,
    supportsAutoplay: true,
    // Everyone votes at once on a word the dictionary lacks.
    resendOnConflict: true,
    overtakenRules: NOI_TU_OVERTAKEN_RULES,
  },
  {
    gameType: 'xep-so',
    card: {
      icon: '🧮',
      hue: 320,
      tagline: {
        vi: 'Xếp quân số thành dãy, thành nhóm, đảo cả bàn để hết quân trước.',
        en: 'Lay number tiles in runs and groups, and rework the table to run out first.',
      },
    },
    ...onDemand(() => import('./xep-so/GameView').then((module) => module.XepSoGameView)),
    awaitsViewer: awaitsXepSoViewer,
    supportsAutoplay: true,
    SettingsForm: XepSoSettingsForm,
    describeSettings: describeXepSoSettings,
    ruleText: xepSoRuleText,
  },
  {
    gameType: 'ban-tau',
    card: {
      icon: '🚢',
      hue: 205,
      tagline: {
        vi: 'Giấu hạm đội trên lưới, bắn qua lại đến khi một bên chìm hết.',
        en: "Hide a fleet on a grid and fire back and forth until one side's is sunk.",
      },
    },
    ...onDemand(() => import('./ban-tau/GameView').then((module) => module.BanTauGameView)),
    awaitsViewer: awaitsBanTauViewer,
    supportsAutoplay: true,
    SettingsForm: BanTauSettingsForm,
    describeSettings: describeBanTauSettings,
    // Both players hide their fleets at once: a fleet sent just after the other is sent again.
    resendOnConflict: true,
  },
  {
    gameType: 'grid-claim',
    card: {
      icon: '🔲',
      hue: 200,
      tagline: {
        vi: 'Game mẫu nhỏ để thử nền tảng.',
        en: 'A tiny sample game for trying the platform.',
      },
      demo: true,
    },
    ...onDemand(() => import('./grid-claim/GameView').then((module) => module.GridClaimGameView)),
    awaitsViewer: awaitsGridClaimViewer,
  },
];

const gameUiRegistry = new Map(definitions.map((definition) => [definition.gameType, definition]));

export function getGameUi(gameType: string): GameUiDefinition | undefined {
  return gameUiRegistry.get(gameType);
}
