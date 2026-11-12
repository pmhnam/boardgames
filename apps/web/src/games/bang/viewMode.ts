import { createViewMode } from '../shared/viewMode';

export { otherViewMode, type ViewMode } from '../shared/viewMode';

/** The BANG! table: flat, or in depth from the viewer's chair. */
const store = createViewMode('bang-view-mode');

export const setViewMode = store.set;
export const useViewMode = store.use;
