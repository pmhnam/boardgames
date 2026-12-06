import type { GameValidationResult } from '@bgp/game-core';
import { cellAt, isInsideBoard, toPosition, type Cell, type Position } from '../domain/board.js';
import { CaroRuleCodes } from '../domain/errors.js';

interface PlacementBoard {
  cells: readonly Cell[];
  size: number;
}

/** Placement legality only; whose turn it is belongs to turn.rules. */
export function validatePlacement(board: PlacementBoard, position: Position): GameValidationResult {
  if (!isInsideBoard(board.size, position)) {
    return {
      valid: false,
      code: CaroRuleCodes.InvalidPosition,
      message: 'Position is outside the board.',
    };
  }
  if (cellAt(board.cells, board.size, position) !== null) {
    return {
      valid: false,
      code: CaroRuleCodes.CellOccupied,
      message: 'That cell already has a stone.',
    };
  }
  return { valid: true };
}

/** Every empty cell. */
export function getLegalPositions(board: PlacementBoard): Position[] {
  const positions: Position[] = [];
  board.cells.forEach((cell, index) => {
    if (cell === null) positions.push(toPosition(board.size, index));
  });
  return positions;
}
