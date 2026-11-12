import {
  DEVELOPMENT_CARD_TYPES,
  RESOURCES,
  type CatanAction,
  type CatanView,
  type PlayableCardType,
  type Resource,
  type ResourceCounts,
} from '@bgp/game-catan';
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useSharedView } from '../shared/useSharedView';
import { playerName, type GameViewProps } from '../types';
import type { IconName } from './art/icons';
import { Board } from './components/Board';
import { CostsGuide } from './components/CostsGuide';
import { Dice } from './components/Dice';
import { DiscardPrompt } from './components/DiscardPrompt';
import { Icon } from './components/Icon';
import { OfferBanner } from './components/OfferBanner';
import { PlayerPanel } from './components/PlayerPanel';
import { ResourceCard, ResourceChip, resourceStyle } from './components/ResourceChip';
import { NO_RESOURCES, ResourceList } from './components/ResourcePicker';
import { Tip } from '../shared/Tip';
import { HintText } from './components/HintText';
import { TradePanel } from './components/TradePanel';
import { useHints, type Hint, type StepHint } from './hints';
import { CARD_ICON, playerColors } from './layout';
import { useCatanText } from './useCatanText';
import { useHandChange } from './useHandChange';
import { otherViewMode, setViewMode, useViewMode } from './viewMode';
import './catan.css';

/** The island in 3D brings its own library, fetched only by whoever looks at it that way. */
const Board3D = lazy(() => import('./components/Board3D'));

/** What the player is about to place on the board. UI state only. */
type Tool = 'road' | 'settlement' | 'city';

const NO_TARGETS: readonly string[] = [];

/** A card that needs a choice before it can be played. UI state only. */
type CardPick = { type: 'invention'; picks: Resource[] } | { type: 'monopoly' } | null;

/** A price as one dot per card, hollow for each card the hand is short of. */
function CostPips({
  cost,
  hand,
}: {
  cost: Readonly<ResourceCounts>;
  hand: Readonly<ResourceCounts>;
}) {
  return (
    <span className="catan-cost" aria-hidden="true">
      {RESOURCES.flatMap((resource) =>
        Array.from({ length: cost[resource] }, (_, index) => (
          <span
            key={`${resource}-${index}`}
            className={index < hand[resource] ? 'catan-cost-pip' : 'catan-cost-pip missing'}
            style={resourceStyle(resource)}
          />
        )),
      )}
    </span>
  );
}

export function CatanGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<CatanView, CatanAction>) {
  const text = useCatanText();
  const hints = useHints();
  const viewMode = useViewMode();
  // Set where the browser turned out unable to draw the island in 3D.
  const [noDepth, setNoDepth] = useState(false);
  const view = useSharedView(message.state);
  const me = message.viewerPlayerId;
  const { legal, turn } = view;
  const playing = view.phase === 'PLAYING';
  const seat = me === null ? undefined : view.players[me];
  const hand = seat?.resources ?? NO_RESOURCES;
  // Whose turn it is, rather than who may click: it does not flicker while an action is sent.
  const mine = playing && turn.activePlayerId === me;
  const canAct = !disabled && playing && seat !== undefined;
  const nameOf = (playerId: string) => playerName(players, playerId);
  const describeCost = (cost: Readonly<ResourceCounts>) =>
    RESOURCES.filter((resource) => cost[resource] > 0)
      .map((resource) => text.amount(cost[resource], resource))
      .join(', ');
  const colors = useMemo(() => playerColors(view.turnOrder), [view.turnOrder]);
  // What the match plays by, apart from everything that moves: the panels that only quote
  // these numbers are then not drawn again for every move.
  const rules = useMemo(
    () => ({
      costs: view.costs,
      victoryPointsToWin: view.victoryPointsToWin,
      longestRouteMinimum: view.longestRouteMinimum,
      largestArmyMinimum: view.largestArmyMinimum,
      discardLimit: view.discardLimit,
    }),
    [
      view.costs,
      view.victoryPointsToWin,
      view.longestRouteMinimum,
      view.largestArmyMinimum,
      view.discardLimit,
    ],
  );

  const [tool, setTool] = useState<Tool | null>(null);
  const [robberHex, setRobberHex] = useState<string | null>(null);
  const [cardPick, setCardPick] = useState<CardPick>(null);
  /** The trade sheet of a narrow screen. A wide one shows the trade panel all the time. */
  const [tradeOpen, setTradeOpen] = useState(false);
  const handChange = useHandChange(hand, message.version);

  const toolTargets: Record<Tool, string[]> = {
    road: legal.roadEdges,
    settlement: legal.settlementVertices,
    city: legal.cityVertices,
  };
  const toolStillUsable = tool !== null && toolTargets[tool].length > 0;

  // A choice only makes sense for the state it was made in. A tool is kept while there is
  // still somewhere to use it, so several roads can be built without picking it again.
  // Put right while the new state is being drawn, so it is drawn once and not twice.
  const [drawnVersion, setDrawnVersion] = useState(message.version);
  if (drawnVersion !== message.version) {
    setDrawnVersion(message.version);
    setRobberHex(null);
    setCardPick(null);
    if (!toolStillUsable) setTool(null);
    if (!legal.canTrade) setTradeOpen(false);
  }

  useEffect(() => {
    if (!tradeOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setTradeOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [tradeOpen]);

  const opening = turn.step === 'SETUP_SETTLEMENT' || turn.step === 'SETUP_ROAD';
  const robbing = Object.keys(legal.robberTargets).length > 0;
  const placingFreeRoads = turn.freeRoads > 0 && legal.roadEdges.length > 0;
  // The steps where the board is the only thing to click, with no tool to pick first.
  const forced = opening || robbing || placingFreeRoads;

  // Where the board may be clicked. It goes by what the rules allow, not by `canAct`: the
  // places stay marked while an action is in flight, and a click on one then does nothing.
  const robberHexes = useMemo(() => Object.keys(legal.robberTargets), [legal.robberTargets]);
  let vertexTargets = NO_TARGETS;
  let edgeTargets = NO_TARGETS;
  let hexTargets = NO_TARGETS;
  if (playing && seat !== undefined) {
    if (turn.step === 'SETUP_SETTLEMENT') vertexTargets = legal.settlementVertices;
    else if (turn.step === 'SETUP_ROAD' || placingFreeRoads) edgeTargets = legal.roadEdges;
    else if (robbing) hexTargets = robberHex === null ? robberHexes : NO_TARGETS;
    else if (tool === 'road') edgeTargets = legal.roadEdges;
    else if (tool === 'settlement') vertexTargets = legal.settlementVertices;
    else if (tool === 'city') vertexTargets = legal.cityVertices;
  }

  const onVertex = (vertex: string) => {
    if (!canAct) return;
    if (turn.step === 'SETUP_SETTLEMENT') sendAction({ type: 'PLACE_SETUP_SETTLEMENT', vertex });
    else if (tool === 'city') sendAction({ type: 'BUILD_CITY', vertex });
    else sendAction({ type: 'BUILD_SETTLEMENT', vertex });
  };
  const onEdge = (edge: string) => {
    if (!canAct) return;
    sendAction(
      turn.step === 'SETUP_ROAD'
        ? { type: 'PLACE_SETUP_ROAD', edge }
        : { type: 'BUILD_ROAD', edge },
    );
  };
  const onHex = (hex: string) => {
    if (!canAct) return;
    const victims = legal.robberTargets[hex] ?? [];
    if (victims.length > 1) setRobberHex(hex);
    else sendAction({ type: 'MOVE_ROBBER', hex, victimId: victims[0] });
  };
  // The board and the trade panel are handed the same functions for as long as they live, so
  // a handler made anew by every render is no reason to draw either of them again.
  const latest = useRef({ onVertex, onEdge, onHex, sendAction });
  latest.current = { onVertex, onEdge, onHex, sendAction };
  const [stable] = useState(() => ({
    vertex: (vertex: string) => latest.current.onVertex(vertex),
    edge: (edge: string) => latest.current.onEdge(edge),
    hex: (hex: string) => latest.current.onHex(hex),
    send: (action: CatanAction) => latest.current.sendAction(action),
    closeTrade: () => setTradeOpen(false),
  }));

  const playCard = (type: PlayableCardType) => {
    if (type === 'knight') sendAction({ type: 'PLAY_KNIGHT' });
    else if (type === 'roadBuilding') sendAction({ type: 'PLAY_ROAD_BUILDING' });
    else if (type === 'invention') setCardPick({ type: 'invention', picks: [] });
    else setCardPick({ type: 'monopoly' });
  };
  const pickResource = (resource: Resource) => {
    if (cardPick?.type === 'monopoly') {
      sendAction({ type: 'PLAY_MONOPOLY', resource });
    } else if (cardPick?.type === 'invention') {
      const picks = [...cardPick.picks, resource];
      if (picks.length < 2) setCardPick({ type: 'invention', picks });
      else sendAction({ type: 'PLAY_INVENTION', resources: picks });
    }
  };

  const activeName = nameOf(turn.activePlayerId);
  const turnTitle = turn.paired
    ? mine
      ? text.yourPairedTurn
      : text.pairedTurnOf(activeName)
    : mine
      ? text.yourTurn
      : text.turnOf(activeName);
  const discarding = Object.keys(turn.pendingDiscards);
  const say = text.status;
  const status = (() => {
    if (!playing) {
      return view.winnerPlayerIds.length > 0 ? say.won(view.winnerPlayerIds.map(nameOf)) : say.over;
    }
    if (legal.mustDiscard > 0) return say.discard(legal.mustDiscard);
    if (turn.step === 'DISCARD') {
      return say.waitingDiscard(discarding.map(nameOf));
    }
    if (legal.canRespond) return say.offersYou(activeName);
    if (!mine) {
      if (turn.offer) return say.hasOffer(activeName);
      if (turn.step === 'SETUP_SETTLEMENT') return say.placingSettlement(activeName);
      if (turn.step === 'SETUP_ROAD') return say.placingRoad(activeName);
      if (turn.step === 'ROBBER') return say.movingRobber(activeName);
      if (turn.step === 'ROLL') return say.aboutToRoll(activeName);
      return turn.paired ? say.pairedBuilding(activeName) : say.building(activeName);
    }
    if (turn.offer) return say.yourOffer;
    if (turn.step === 'SETUP_SETTLEMENT') return say.placeSettlement;
    if (turn.step === 'SETUP_ROAD') return say.placeRoad;
    if (turn.step === 'ROBBER') {
      return robberHex ? say.chooseVictim : say.moveRobber;
    }
    if (turn.freeRoads > 0) {
      return say.freeRoads(turn.freeRoads);
    }
    if (cardPick?.type === 'monopoly') return say.monopoly;
    if (cardPick?.type === 'invention') {
      return say.invention(2 - cardPick.picks.length);
    }
    if (turn.step === 'ROLL') {
      return legal.playableCards.length > 0 ? say.rollOrCard : say.roll;
    }
    if (tool) return say.tool[tool];
    return turn.paired ? say.pairedMain : say.main;
  })();

  // What the "?" beside the status explains: the step itself, where the status only names it.
  const stepHint: StepHint = (() => {
    if (!playing) return 'finished';
    if (turn.step === 'DISCARD') return 'discard';
    if (legal.canRespond) return 'respond';
    // The opening is worth explaining to everyone at the table while it happens.
    if (turn.step === 'SETUP_SETTLEMENT') return 'setupSettlement';
    if (turn.step === 'SETUP_ROAD') return 'setupRoad';
    if (!seat) return 'watching';
    if (!mine) return 'waiting';
    if (turn.offer) return 'offer';
    if (turn.step === 'ROBBER') return 'robber';
    if (turn.freeRoads > 0) return 'freeRoads';
    if (turn.step === 'ROLL') return 'roll';
    return turn.paired ? 'paired' : 'build';
  })();

  const heldCards = DEVELOPMENT_CARD_TYPES.map((type) => ({
    type,
    cards: seat?.developmentCards?.filter((card) => card.type === type) ?? [],
  })).filter((group) => group.cards.length > 0);

  /** A hint for something that is paid for, with its price as the match charges it. */
  const pricedHint = (hint: Hint, item: keyof CatanView['costs']) => (
    <>
      <HintText hint={hint}>
        <span className="catan-tip-cost">
          {hints.cost} <ResourceList counts={view.costs[item]} />
        </span>
      </HintText>
      <span className="muted">{hints.costPips}</span>
    </>
  );

  const toolButton = (kind: Tool, icon: IconName, label: string, hint: Hint) => (
    <Tip hint={pricedHint(hint, kind)}>
      <button
        type="button"
        className={tool === kind ? 'catan-build selected' : 'catan-build secondary'}
        disabled={!canAct || forced || toolTargets[kind].length === 0}
        aria-pressed={tool === kind}
        aria-label={`${label}. ${text.costs(describeCost(view.costs[kind]))}`}
        onClick={() => setTool(tool === kind ? null : kind)}
      >
        <Icon name={icon} />
        <span>{label}</span>
        <CostPips cost={view.costs[kind]} hand={hand} />
      </button>
    </Tip>
  );

  // Whatever needs a choice right now. It sits at the head of the viewer's hand, where it is
  // always in sight; someone only watching sees it over the foot of the board.
  const prompt = (() => {
    if (seat && legal.mustDiscard > 0) {
      return (
        <DiscardPrompt
          hand={hand}
          owed={legal.mustDiscard}
          disabled={disabled}
          onDiscard={(resources) => sendAction({ type: 'DISCARD', resources })}
        />
      );
    }
    // Only while the choice is still open: the hex outlives it by a moment once it is sent.
    const victims = robberHex === null ? undefined : legal.robberTargets[robberHex];
    if (robberHex !== null && victims) {
      return (
        <div className="catan-prompt-body">
          {victims.map((victimId) => (
            <button
              key={victimId}
              type="button"
              disabled={!canAct}
              onClick={() => sendAction({ type: 'MOVE_ROBBER', hex: robberHex, victimId })}
            >
              {text.rob(nameOf(victimId))}
            </button>
          ))}
          <button type="button" className="secondary" onClick={() => setRobberHex(null)}>
            {text.anotherHex}
          </button>
        </div>
      );
    }
    if (cardPick !== null) {
      const taken = (resource: Resource) =>
        cardPick.type === 'invention'
          ? cardPick.picks.filter((pick) => pick === resource).length
          : 0;
      return (
        <div className="catan-prompt-body">
          {RESOURCES.map((resource) => (
            <button
              key={resource}
              type="button"
              className="secondary catan-pick"
              disabled={
                !canAct ||
                (cardPick.type === 'invention' && view.supply[resource] <= taken(resource))
              }
              onClick={() => pickResource(resource)}
            >
              <ResourceChip resource={resource} />
              {text.resource[resource]}
            </button>
          ))}
          <button type="button" className="secondary" onClick={() => setCardPick(null)}>
            {text.cancel}
          </button>
        </div>
      );
    }
    if (turn.offer) {
      return (
        <OfferBanner
          view={view}
          me={me}
          nameOf={nameOf}
          disabled={disabled}
          sendAction={sendAction}
        />
      );
    }
    return null;
  })();

  const boardProps = {
    board: view.board,
    buildings: view.buildings,
    roads: view.roads,
    colors,
    players,
    rolled: turn.roll ? turn.roll[0] + turn.roll[1] : null,
    accent: me === null ? undefined : colors[me],
    vertexTargets,
    edgeTargets,
    hexTargets,
    selectedHex: robberHex,
    onVertex: stable.vertex,
    onEdge: stable.edge,
    onHex: stable.hex,
  };
  // The flat board is also what shows while the island in 3D is on its way, and in its place
  // where the browser cannot draw it.
  const flatBoard = <Board {...boardProps} />;
  const inDepth = viewMode === '3d' && !noDepth;

  return (
    <div className="catan">
      <div className="catan-table">
        <header
          className={mine ? 'catan-status mine' : 'catan-status'}
          style={{ '--seat': colors[turn.activePlayerId] } as CSSProperties}
        >
          <div className="catan-status-text">
            <p className="catan-turn">
              {playing && <span className="catan-seat" aria-hidden="true" />}
              {!playing ? text.gameOver : turnTitle}
              <span className="catan-turn-number">{text.turnNumber(turn.number)}</span>
            </p>
            <p>
              <span className="catan-step" aria-live="polite">
                {status}
              </span>
              {/* A no-break space: the "?" never drops to a line of its own. */}
              {'\u00A0'}
              <Tip press hint={<HintText hint={hints.step[stepHint](view)} />}>
                <button type="button" className="secondary catan-help" aria-label={hints.help}>
                  ?
                </button>
              </Tip>
            </p>
          </div>
          <Tip hint={<HintText hint={hints.dice(view)} />}>
            <Dice roll={turn.roll} turn={turn.number} />
          </Tip>
        </header>

        <div className="catan-side">
          <div className="catan-players">
            {view.turnOrder.map((playerId) => {
              const player = view.players[playerId];
              if (!player) return null;
              return (
                <PlayerPanel
                  key={playerId}
                  name={nameOf(playerId)}
                  player={player}
                  color={colors[playerId] ?? 'transparent'}
                  rules={rules}
                  mine={playerId === me}
                  active={playing && turn.activePlayerId === playerId}
                  pairedNext={playing && turn.pairedPlayerId === playerId}
                  winner={view.winnerPlayerIds.includes(playerId)}
                  longestRoute={view.longestRoutePlayerId === playerId}
                  largestArmy={view.largestArmyPlayerId === playerId}
                  owes={turn.pendingDiscards[playerId] ?? 0}
                  response={turn.offer?.responses[playerId]}
                />
              );
            })}
          </div>
          {playing && (
            <TradePanel
              seat={seat}
              supply={view.supply}
              mayTrade={legal.canTrade}
              mayOffer={legal.canOffer}
              offerOpen={Boolean(turn.offer)}
              disabled={disabled}
              sendAction={stable.send}
              open={tradeOpen}
              onClose={stable.closeTrade}
            />
          )}
          <section className="card catan-bank">
            <h2>
              <Tip hint={<HintText hint={hints.bank} />}>
                <span className="catan-explained">{text.bank}</span>
              </Tip>
            </h2>
            <div className="catan-chips">
              {RESOURCES.map((resource) => (
                <ResourceChip
                  key={resource}
                  resource={resource}
                  count={view.supply[resource]}
                  dim={view.supply[resource] === 0}
                />
              ))}
              <Tip hint={<HintText hint={hints.developmentCard(view.developmentDeckCount)} />}>
                <span
                  className={
                    view.developmentDeckCount === 0 ? 'catan-chip deck dim' : 'catan-chip deck'
                  }
                >
                  <Icon name="card" />
                  <span className="catan-chip-count" aria-hidden="true">
                    {view.developmentDeckCount}
                  </span>
                  <span className="sr-only">{text.deckLeft(view.developmentDeckCount)}</span>
                </span>
              </Tip>
            </div>
            <p className="muted hint">{text.firstTo(view.victoryPointsToWin)}</p>
          </section>
        </div>

        <div className="catan-stage">
          {inDepth ? (
            <Suspense fallback={flatBoard}>
              <Board3D {...boardProps} onUnavailable={() => setNoDepth(true)} />
            </Suspense>
          ) : (
            flatBoard
          )}
          <button
            type="button"
            className="secondary catan-view-tool catan-view-switch"
            aria-pressed={inDepth}
            title={text.viewHint}
            onClick={() => {
              setNoDepth(false);
              setViewMode(otherViewMode(inDepth ? '3d' : '2d'));
            }}
          >
            <Icon name={inDepth ? 'view3d' : 'view2d'} />
            <span>{inDepth ? text.view3d : text.view2d}</span>
          </button>
          {prompt && !seat && <div className="catan-prompt">{prompt}</div>}
        </div>

        {seat && me !== null && (
          <section className="card catan-dock" aria-label={text.dock}>
            {prompt && <div className="catan-prompt">{prompt}</div>}
            <div className="catan-hand">
              <div className="catan-hand-cards">
                {RESOURCES.map((resource) => (
                  <ResourceCard
                    key={resource}
                    resource={resource}
                    count={hand[resource]}
                    change={handChange?.counts[resource]}
                    changeKey={handChange?.key}
                  />
                ))}
              </div>
              {heldCards.length > 0 && (
                <ul className="catan-cards">
                  {heldCards.map(({ type, cards }) => {
                    const playable = type !== 'victoryPoint' && legal.playableCards.includes(type);
                    return (
                      <li key={type}>
                        <Tip hint={<HintText hint={hints.card(type, view)} />}>
                          <span className="catan-card-name">
                            <Icon name={CARD_ICON[type]} />
                            <span>
                              {text.card[type]}
                              {cards.length > 1 && ` ×${cards.length}`}
                            </span>
                          </span>
                        </Tip>
                        {cards.every((card) => card.fresh) && (
                          <span className="catan-card-fresh" title={text.freshHint}>
                            {text.fresh}
                          </span>
                        )}
                        {type !== 'victoryPoint' && (
                          <button
                            type="button"
                            className="secondary"
                            disabled={!canAct || !playable || forced}
                            onClick={() => playCard(type)}
                          >
                            {text.play}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="catan-actions">
              <Tip hint={<HintText hint={hints.rollDice} />}>
                <button
                  type="button"
                  className="catan-action roll"
                  disabled={!canAct || !legal.canRoll}
                  onClick={() => sendAction({ type: 'ROLL_DICE' })}
                >
                  <Icon name="dice" />
                  {text.rollDice}
                </button>
              </Tip>
              <div className="catan-builds" role="group" aria-label={text.build}>
                {toolButton('road', 'road', text.road, hints.road(view))}
                {toolButton('settlement', 'settlement', text.settlement, hints.settlement)}
                {toolButton('city', 'city', text.city, hints.city)}
                <Tip
                  hint={pricedHint(
                    hints.developmentCard(view.developmentDeckCount),
                    'developmentCard',
                  )}
                >
                  <button
                    type="button"
                    className="catan-build secondary"
                    disabled={!canAct || !legal.canBuyDevelopmentCard}
                    aria-label={`${text.buyDevCard}. ${text.costs(describeCost(view.costs.developmentCard))}`}
                    onClick={() => sendAction({ type: 'BUY_DEVELOPMENT_CARD' })}
                  >
                    <Icon name="card" />
                    <span>{text.devCard}</span>
                    <CostPips cost={view.costs.developmentCard} hand={hand} />
                  </button>
                </Tip>
              </div>
              {playing && (
                <Tip hint={<HintText hint={hints.trade} />}>
                  <button
                    type="button"
                    className="secondary catan-action trade"
                    aria-expanded={tradeOpen}
                    onClick={() => setTradeOpen(true)}
                  >
                    <Icon name="swap" />
                    {text.trade}
                  </button>
                </Tip>
              )}
              <Tip hint={<HintText hint={hints.endTurn(view)} />}>
                <button
                  type="button"
                  className="catan-action end"
                  disabled={!canAct || !legal.canEndTurn}
                  onClick={() => sendAction({ type: 'END_TURN' })}
                >
                  {text.endTurn}
                </button>
              </Tip>
            </div>
          </section>
        )}
      </div>

      <CostsGuide view={rules} />
      {tradeOpen && <div className="catan-backdrop" onClick={() => setTradeOpen(false)} />}
    </div>
  );
}
