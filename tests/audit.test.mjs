import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { compareVersions, loadExistingOtherGames, writeDataAtomic } from '../scripts/check-versions.js';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
after(() => server.close());
const { parseLivestreamTime } = await server.ssrLoadModule('/src/utils/livestream.ts');

test('version comparison uses numeric segments instead of decimal parseFloat', () => {
  assert.ok(compareVersions('1.10', '1.9') > 0);
  assert.ok(compareVersions('2.0', '1.99') > 0);
  assert.ok(compareVersions('4.2.1', '4.2') > 0);
  assert.equal(compareVersions('01.02', '1.2'), 0);
  assert.ok(compareVersions('1.2', '1.10') < 0);
});

test('corrupt existing JSON aborts without overwriting the original file', (t) => {
  const directory = fs.mkdtempSync(path.join(
    path.dirname(fileURLToPath(import.meta.url)), '.check-versions-',
  ));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'game-versions.json');
  const original = '{"games":{"manual":{"gameName":"手动游戏","versions":[';
  fs.writeFileSync(file, original, 'utf8');

  assert.throws(() => loadExistingOtherGames(file), /JSON 损坏/);
  assert.equal(fs.readFileSync(file, 'utf8'), original);

  const atomicFile = path.join(directory, 'atomic.json');
  writeDataAtomic(atomicFile, { games: { manual: { versions: [] } } });
  assert.deepEqual(JSON.parse(fs.readFileSync(atomicFile, 'utf8')), {
    games: { manual: { versions: [] } },
  });
  assert.deepEqual(fs.readdirSync(directory).sort(), ['atomic.json', 'game-versions.json']);
});

test('livestream parser keeps strict timezone and calendar validation', () => {
  assert.equal(
    parseLivestreamTime('2030-05-01T21:00:00+08:00'),
    parseLivestreamTime('2030-05-01T13:00:00Z'),
  );
  assert.equal(parseLivestreamTime('2032-02-29T12:00:00Z'), Date.parse('2032-02-29T12:00:00Z'));
  for (const value of ['2030-02-29T12:00:00Z', '2030-01-01T24:00:00Z',
    '2030-01-01T12:00:00+14:01', '2030-01-01T12:00:00-00:00', '2030-01-01T12:00:00']) {
    assert.equal(parseLivestreamTime(value), null, value);
  }
});
