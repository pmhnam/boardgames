import type { NoiTuAction, NoiTuView } from '@bgp/game-noi-tu';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '../../shared/i18n/useT';
import { useCountdown } from '../shared/useCountdown';
import { useSharedView } from '../shared/useSharedView';
import { playerName, type GameViewProps } from '../types';
import { NOI_TU_TEXT } from './text';
import { wordToSend } from './word';
import './noi-tu.css';

/**
 * Whether the last vote's outcome still bears on the table: the word it let in is the newest,
 * or the speaker it refused is still looking for another.
 */
function voteStillNews(view: NoiTuView): boolean {
  const vote = view.lastVote;
  if (!vote) return false;
  if (vote.accepted) {
    const latest = view.chain[view.chain.length - 1];
    return latest?.word === vote.word && latest.viaVote;
  }
  return view.speakerId === vote.playerId && view.dictionaryOnly;
}

export function NoiTuGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<NoiTuView, NoiTuAction>) {
  const view = useSharedView(message.state);
  const text = NOI_TU_TEXT[useLocale()];
  const viewerId = message.viewerPlayerId ?? null;
  const nameOf = (playerId: string) => playerName(players, playerId);
  const finished = view.phase === 'FINISHED';
  // Replay frames carry no server time: a past match has no clock to show.
  const live = message.serverNow !== undefined;

  // The clock that runs now: the vote's while one is open, else the speaker's.
  const runningAt = finished || !live ? null : (view.vote?.deadline ?? view.turnDeadline);
  const totalMs = (view.vote ? view.voteSeconds : view.turnSeconds) * 1000;
  const left = useCountdown(runningAt, message.serverNow);
  const fraction = left === null ? 0 : Math.min(1, left / totalMs);
  const seconds = left === null ? 0 : Math.ceil(left / 1000);

  const [draft, setDraft] = useState('');
  const [confirmingGiveUp, setConfirmingGiveUp] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const chainEnd = useRef<HTMLLIElement>(null);

  // A new word on the chain: the old draft is spent, and the newest word comes into sight.
  const chainLength = view.chain.length;
  useEffect(() => {
    setDraft('');
    setConfirmingGiveUp(false);
    chainEnd.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [chainLength]);

  const canSay = view.legal.say && !disabled;
  useEffect(() => {
    if (view.legal.say) input.current?.focus();
  }, [view.legal.say, view.speakerId, view.dictionaryOnly]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const word = wordToSend(view.syllable, draft);
    if (!canSay || word === null) return;
    sendAction({ type: 'SAY', word });
  }

  const speakerName = view.speakerId ? nameOf(view.speakerId) : '';
  const urgent = left !== null && left <= 5000;
  const lastVote = view.lastVote;

  return (
    <div className="stack noi-tu">
      {!finished && (
        <div className={view.legal.say ? 'noi-prompt mine' : 'noi-prompt'} role="status">
          <div className="noi-prompt-who">
            {view.speakerId === viewerId ? text.yourTurn : text.theirTurn(speakerName)}
          </div>
          <div className="noi-prompt-syllable">
            <span className="muted">{text.follow}</span> <strong>{view.syllable}</strong>
          </div>
          {live && (
            <div
              className={urgent ? 'noi-clock urgent' : 'noi-clock'}
              role="timer"
              aria-label={text.secondsLeft(seconds)}
            >
              <div className="noi-clock-bar" style={{ transform: `scaleX(${fraction})` }} />
              <span className="noi-clock-text">{seconds}</span>
            </div>
          )}
        </div>
      )}

      {finished && view.winnerId && (
        <div className="noi-outcome" role="status">
          <strong>
            {view.winnerId === viewerId ? text.youWon : text.winner(nameOf(view.winnerId))}
          </strong>
          <span className="muted">
            {text.chainLength(view.chain.filter((link) => link.playerId !== null).length)}
          </span>
        </div>
      )}

      <ol className="noi-players">
        {view.players.map((player) => (
          <li
            key={player.playerId}
            className={[
              'noi-player',
              player.playerId === view.speakerId ? 'speaking' : '',
              player.out ? 'out' : '',
              player.playerId === view.winnerId ? 'winner' : '',
            ].join(' ')}
          >
            <span className="noi-player-name">
              {nameOf(player.playerId)}
              {player.playerId === viewerId && <span className="muted"> ★</span>}
            </span>
            <span className="muted">
              {player.out && player.outReason
                ? `${text.out} · ${text.outReason[player.outReason]}`
                : text.words(player.words)}
            </span>
          </li>
        ))}
      </ol>

      {view.vote && (
        <div className="noi-vote" role="status">
          {view.vote.playerId === viewerId ? (
            <span>{text.voteYours(view.vote.word)}</span>
          ) : (
            <span>{text.voteAsk(nameOf(view.vote.playerId), view.vote.word)}</span>
          )}
          {view.legal.vote ? (
            <div className="row wrap">
              <button
                type="button"
                disabled={disabled}
                onClick={() => sendAction({ type: 'VOTE', accept: true })}
              >
                {text.voteAccept}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={disabled}
                onClick={() => sendAction({ type: 'VOTE', accept: false })}
              >
                {text.voteReject}
              </button>
            </div>
          ) : (
            <span className="muted">
              {text.voteWaiting(view.vote.votedIds.length, view.vote.voterIds.length)}
            </span>
          )}
        </div>
      )}

      {!view.vote && lastVote && voteStillNews(view) && (
        <span className={lastVote.accepted ? 'noi-verdict accepted' : 'noi-verdict refused'}>
          {lastVote.accepted ? text.voteAccepted(lastVote.word) : text.voteRejected(lastVote.word)}
        </span>
      )}

      {view.legal.say && (
        <form className="noi-say" onSubmit={submit}>
          <label className="noi-say-field">
            <span className="noi-say-prefix">{view.syllable}</span>
            <input
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={text.placeholder}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              maxLength={30}
              aria-label={`${text.follow} ${view.syllable}`}
            />
          </label>
          <button type="submit" disabled={!canSay || wordToSend(view.syllable, draft) === null}>
            {text.say}
          </button>
          {confirmingGiveUp ? (
            <span className="row noi-give-up">
              <span>{text.giveUpConfirm}</span>
              <button
                type="button"
                className="danger"
                disabled={disabled}
                onClick={() => sendAction({ type: 'GIVE_UP' })}
              >
                {text.giveUp}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setConfirmingGiveUp(false)}
              >
                {text.cancel}
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="secondary"
              disabled={disabled}
              onClick={() => setConfirmingGiveUp(true)}
            >
              {text.giveUp}
            </button>
          )}
        </form>
      )}
      {view.legal.say && view.dictionaryOnly && (
        <span className="muted noi-dictionary-only">{text.dictionaryOnly}</span>
      )}

      <ol className="noi-chain" aria-live="polite">
        {view.chain.map((link, index) => {
          const last = index === view.chain.length - 1;
          return (
            <li
              key={`${index}-${link.word}`}
              ref={last ? chainEnd : undefined}
              className={[
                'noi-link',
                link.playerId === null ? 'start' : '',
                last ? 'latest' : '',
              ].join(' ')}
              title={
                link.playerId === null
                  ? text.startWord
                  : `${nameOf(link.playerId)}${link.viaVote ? ` · ${text.viaVote}` : ''}`
              }
            >
              <span className="noi-link-word">{link.word}</span>
              {link.viaVote && <span aria-label={text.viaVote}> ✓</span>}
              {link.playerId !== null && (
                <span className="noi-link-who">{nameOf(link.playerId)}</span>
              )}
            </li>
          );
        })}
      </ol>

      {viewerId === null && live && !finished && <span className="muted">{text.spectating}</span>}
      <p className="muted noi-rules">{text.rules}</p>
    </div>
  );
}
