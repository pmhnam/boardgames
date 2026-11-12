import { createViewMode } from '../shared/viewMode';

export { otherViewMode, type ViewMode } from '../shared/viewMode';

/** The island: drawn flat from above, or built in three dimensions. */
const store = createViewMode('catan-view-mode');

export const setViewMode = store.set;
export const useViewMode = store.use;
