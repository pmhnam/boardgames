import type { Orientation, ShipPlacement } from '@bgp/game-ban-tau';
import type { CSSProperties, PointerEvent } from 'react';
import type { BanTauText } from './text';

interface FleetTrayProps {
  text: BanTauText;
  fleet: number[];
  draft: (ShipPlacement | null)[];
  selected: number | null;
  /** The ship being dragged, while it is. */
  dragging: number | null;
  orientation: Orientation;
  fleetOk: boolean;
  disabled: boolean;
  onPick(ship: number): void;
  onShipPointerDown(ship: number, event: PointerEvent<HTMLButtonElement>): void;
  onRotate(): void;
  onShuffle(): void;
  onClear(): void;
  onReady(): void;
}

/** The ships still to hide, and what to do with them. */
export function FleetTray({
  text,
  fleet,
  draft,
  selected,
  dragging,
  orientation,
  fleetOk,
  disabled,
  onPick,
  onShipPointerDown,
  onRotate,
  onShuffle,
  onClear,
  onReady,
}: FleetTrayProps) {
  const placed = draft.filter(Boolean).length;
  return (
    <div className="bt-tray">
      <div className="bt-tray-head">
        <strong>{text.placeTitle}</strong>
        <span className="muted">{text.placedCount(placed, fleet.length)}</span>
      </div>
      <p className="muted hint bt-hint">{text.placeHint}</p>
      <ul className="bt-dock-ships">
        {fleet.map((length, ship) => (
          <li key={ship}>
            <button
              type="button"
              className={[
                'secondary bt-ship-pick',
                selected === ship ? 'selected' : '',
                draft[ship] ? 'placed' : '',
                dragging === ship ? 'dragging' : '',
              ].join(' ')}
              aria-pressed={selected === ship}
              onClick={() => onPick(ship)}
              onPointerDown={(event) => onShipPointerDown(ship, event)}
            >
              <span className="bt-ship-bar" style={{ '--bt-length': length } as CSSProperties} />
              <span>{text.shipLabel(length)}</span>
              {draft[ship] && (
                <span className="bt-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="row wrap bt-tray-actions">
        <button type="button" className="secondary" onClick={onRotate}>
          <span
            className={`bt-rotate-icon ${orientation === 'H' ? 'h' : 'v'}`}
            aria-hidden="true"
          />
          {text.rotate} · {orientation === 'H' ? text.horizontal : text.vertical}
        </button>
        <button type="button" className="secondary" onClick={onShuffle}>
          {text.shuffle}
        </button>
        <button type="button" className="secondary" onClick={onClear}>
          {text.clear}
        </button>
        <button
          type="button"
          className={fleetOk ? 'bt-ready pulse' : 'bt-ready'}
          disabled={!fleetOk || disabled}
          onClick={onReady}
        >
          {text.ready}
        </button>
      </div>
    </div>
  );
}
