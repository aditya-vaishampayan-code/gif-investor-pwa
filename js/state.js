const USER_KEY = 'gif_user';
const RATINGS_KEY = 'gif_ratings';

function read(key, fallback) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : fallback;
}

export function getUser() {
  return read(USER_KEY, null);
}

export function login({ name, email }) {
  if (!name?.trim() || !email?.trim()) throw new Error('name and email required');
  const user = { name: name.trim(), email: email.trim(), loginAt: new Date().toISOString() };
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function updateProfile({ name, email }) {
  const current = getUser();
  if (!current) throw new Error('not logged in');
  const updated = {
    ...current,
    name: name?.trim() || current.name,
    email: email?.trim() || current.email,
  };
  localStorage.setItem(USER_KEY, JSON.stringify(updated));
  return updated;
}

export function signOut() {
  localStorage.removeItem(USER_KEY);
}

export function getRatings() {
  return read(RATINGS_KEY, {});
}

export function getRating(startupId) {
  return getRatings()[startupId] ?? null;
}

export function lockRating(startupId, score) {
  if (!Number.isInteger(score) || score < 1 || score > 10) {
    throw new Error('score must be 1-10');
  }
  const ratings = getRatings();
  if (ratings[startupId]) throw new Error('rating already locked');
  ratings[startupId] = { score, lockedAt: new Date().toISOString() };
  localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings));
  return ratings[startupId];
}
