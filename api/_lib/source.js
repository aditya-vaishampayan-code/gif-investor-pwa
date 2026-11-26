import { sampleData } from './sample-data.js';
import { fetchSheetData, sheetConfigured } from './sheets.js';
import { normalize, findBrokenRefs } from './model.js';

// The sheet is re-read at most every 30 s per server instance, so edits by the
// team reach the app within about a minute and a half (this + the app's 60 s poll).
const TTL_MS = 30_000;
let cache = null;

export async function loadData() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;
  const source = sheetConfigured() ? 'google-sheet' : 'sample';
  try {
    const raw = source === 'google-sheet' ? await fetchSheetData() : sampleData();
    const normalized = normalize(raw);
    normalized.warnings.push(...findBrokenRefs(normalized));
    const data = { ...normalized, source, syncedAt: new Date().toISOString(), stale: false };
    cache = { at: Date.now(), data };
    return data;
  } catch (err) {
    if (cache) {
      console.error('[davos] sheet refresh failed, serving last good copy:', err.message);
      return { ...cache.data, stale: true };
    }
    throw err;
  }
}
