import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
after(() => server.close());
const { storage, dataService, gameService } = await server.ssrLoadModule('/src/services/storage.ts');
const { isRetiredIdentity, removeRetiredPresets } = await server.ssrLoadModule('/src/utils/retiredPresets.ts');
const { githubService } = await server.ssrLoadModule('/src/services/github.ts');
const { mihoyoService } = await server.ssrLoadModule('/src/services/mihoyo.ts');
const { GAME_CONFIGS, LEGACY_GAME_COLORS, resolvePresetColor } = await server.ssrLoadModule('/src/utils/parser.ts');

// Migration-only fixtures use code points: retired catalog strings must not ship.
const legacyId = String.fromCodePoint(100, 111, 117, 98, 108, 101, 104, 101, 108, 105, 120);
const legacyName = String.fromCodePoint(20108, 37325, 34746, 26059);
const legacyEnglish = String.fromCodePoint(68, 117, 101, 116, 32, 78, 105, 103, 104, 116, 32, 65, 98, 121, 115, 115);
const keep = { id: 'custom', name: '自定义游戏', icon: 'default', autoFetch: true };
const version = gameId => ({
  id: `v-${gameId}`, gameId, version: '1.0', name: '测试版本', startDate: '2026-01-01',
});
const fixture = () => ({
  games: [keep, { id: legacyId, name: legacyName },
    { id: 'renamed', name: legacyEnglish }, { id: 'by-icon', name: '旧记录', icon: legacyId }],
  versions: ['custom', legacyId, 'renamed', 'by-icon'].map(version),
  lastUpdated: '2000-01-01', version: 1,
});
const store = new Map();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key),
  };
});
const check = data => {
  assert.deepEqual(data.games, [keep]);
  assert.deepEqual(data.versions, [version('custom')]);
};

test('retired identities match normalized aliases, unrelated custom games survive', () => {
  for (const value of [legacyId, legacyName, legacyEnglish, ` ${legacyId.toUpperCase()} `]) {
    assert.equal(isRetiredIdentity(value), true);
  }
  for (const value of [undefined, '', 'custom', ...Object.keys(GAME_CONFIGS)]) {
    assert.equal(isRetiredIdentity(value), false);
  }
  check(removeRetiredPresets(fixture()));
  const source = fixture();
  removeRetiredPresets(source);
  assert.equal(source.games.length, 4, 'no mutation');
});

test('existing localStorage is cleaned and persisted on first read, idempotently', () => {
  store.set('chronorail_data', JSON.stringify(fixture()));
  check(storage.getData());
  check(JSON.parse(store.get('chronorail_data')));
  const saved = store.get('chronorail_data');
  check(storage.getData());
  assert.equal(store.get('chronorail_data'), saved);
});

test('old schema migration also drops retired data and linked versions', () => {
  store.set('chronorail_data', JSON.stringify({ ...fixture(), version: 0 }));
  check(storage.getData());
  assert.equal(storage.getData().version, 1);
  check(storage.migrateData(fixture()));
});

test('JSON imports, exports and direct saves cannot restore retired records', () => {
  assert.equal(dataService.importFromJson(JSON.stringify(fixture())), true);
  check(JSON.parse(dataService.exportToJson()));
  storage.saveData(fixture());
  check(JSON.parse(store.get('chronorail_data')));
  storage.saveData({ ...fixture(), games: [keep] });
  assert.deepEqual(storage.getData().versions.map(v => v.gameId), ['custom', 'renamed', 'by-icon']);
  // The retired canonical ID is dropped even without a game record; unrelated
  // orphan records are deliberately preserved rather than guessed to be retired.
});

test('game mutations cannot persist removed identities', () => {
  storage.saveData({ ...fixture(), games: [keep], versions: [version('custom')] });
  gameService.add({ id: legacyId, name: legacyName });
  check(storage.getData());
  gameService.update('custom', { name: legacyEnglish });
  assert.deepEqual(storage.getData().games, []);
  assert.deepEqual(storage.getData().versions, []);
});

test('GitHub pull uses the same sanitization, with no network or remote writes', async () => {
  const original = githubService.getFile;
  try {
    storage.saveGitHubConfig({ token: 'fixture', owner: 'fixture', repo: 'fixture', path: 'fixture.json' });
    githubService.getFile = async () => ({ content: JSON.stringify(fixture()), sha: 'fixture' });
    assert.equal(await githubService.syncFromGitHub(), true);
    check(storage.getData());
  } finally {
    githubService.getFile = original;
  }
});

test('stale remote catalogs are filtered before caching or timeline merge', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ fetchedAt: '2026-01-01', games: {
      [legacyId]: { gameId: legacyId, gameName: legacyName, versions: [] },
      alias: { gameId: 'alias', gameName: legacyEnglish, versions: [] },
      custom: { gameId: 'custom', gameName: keep.name, versions: [] },
    } }) });
    assert.deepEqual(Object.keys((await mihoyoService.fetchData()).games), ['custom']);
    assert.deepEqual(await mihoyoService.fetchVersionHistory(legacyId), []);
    assert.deepEqual(await mihoyoService.fetchBanners(legacyId), []);
  } finally {
    globalThis.fetch = original;
  }
});

test('invalid local and imported data never overwrite the last valid snapshot', () => {
  const valid = { ...fixture(), games: [keep], versions: [version('custom')] };
  storage.saveData(valid);
  const saved = store.get('chronorail_data');
  store.set('chronorail_data', '{"games":"broken","versions":[]}');
  assert.deepEqual(storage.getData().games, []);
  assert.equal(store.get('chronorail_data'), '{"games":"broken","versions":[]}');
  assert.equal(dataService.importFromJson('{"games":[null],"versions":[]}'), false);
  assert.equal(store.get('chronorail_data'), '{"games":"broken","versions":[]}');
  store.set('chronorail_data', saved);
  assert.equal(dataService.importFromJson('{"games":[],"versions":{}}'), false);
  assert.equal(store.get('chronorail_data'), saved);
  store.set('chronorail_github_config', '["not","a","config"]');
  assert.equal(storage.getGitHubConfig(), null);
});

test('invalid remote payload preserves local data', async () => {
  storage.saveData({ ...fixture(), games: [keep], versions: [version('custom')] });
  const saved = store.get('chronorail_data');
  const original = githubService.getFile;
  try {
    githubService.getFile = async () => ({ content: '{"games":"broken","versions":[]}', sha: 'fixture' });
    assert.equal(await githubService.syncFromGitHub(), false);
    assert.equal(store.get('chronorail_data'), saved);
  } finally {
    githubService.getFile = original;
  }
});

test('preset colors are distinct and legacy defaults migrate without overwriting custom colors', () => {
  const colors = Object.values(GAME_CONFIGS).map((config) => config.color.toLowerCase());
  assert.equal(new Set(colors).size, 12);

  for (const [gameId, config] of Object.entries(GAME_CONFIGS)) {
    assert.equal(resolvePresetColor(gameId, LEGACY_GAME_COLORS[gameId]), config.color);
    assert.equal(resolvePresetColor(gameId), config.color);
    assert.equal(resolvePresetColor(gameId, '#123456'), '#123456');
  }
  assert.equal(resolvePresetColor('custom', '#123456'), '#123456');
  assert.equal(resolvePresetColor('custom'), '#6366f1');
});

test('production catalog has twelve presets and no retired records or resources', async () => {
  const catalog = JSON.parse(await readFile('public/data/game-versions.json', 'utf8'));
  assert.equal(Object.keys(GAME_CONFIGS).length, 12);
  assert.equal(GAME_CONFIGS.petitplanet.name, '星布谷地');
  const petitVersions = catalog.games.petitplanet.versions;
  // 该游戏按季更新，不锁定具体条目数：只要求保留「公测」起步记录且日期降序
  const petitLaunch = petitVersions.find((v) => v.version === '公测');
  assert.ok(petitLaunch, 'petitplanet 缺少公测记录');
  assert.equal(petitLaunch.name, '公测开启');
  assert.equal(petitLaunch.startDate, '2026-12-04');
  assert.deepEqual(
    petitVersions.map((v) => v.startDate),
    [...petitVersions.map((v) => v.startDate)].sort().reverse(),
  );
  assert.deepEqual(Object.keys(catalog.games).sort(), Object.keys(GAME_CONFIGS).sort());
  for (const file of ['public/data/game-versions.json', 'public/data/chronorail.json',
    'src/components/Common/gameData.tsx', 'docs/livestream-sources.md']) {
    const text = await readFile(file, 'utf8');
    for (const value of [legacyId, legacyName, legacyEnglish]) {
      assert.equal(text.toLowerCase().includes(value.toLowerCase()), false, file);
    }
  }
});
