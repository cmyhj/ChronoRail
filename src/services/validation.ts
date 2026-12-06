import type { DataStore, Game, GitHubConfig, Version } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasStrings(value: Record<string, unknown>, fields: string[]): boolean {
  return fields.every(field => typeof value[field] === 'string');
}

function optionalString(value: Record<string, unknown>, field: string): boolean {
  return value[field] === undefined || typeof value[field] === 'string';
}

function optionalBoolean(value: Record<string, unknown>, field: string): boolean {
  return value[field] === undefined || typeof value[field] === 'boolean';
}

export function isGame(value: unknown): value is Game {
  return isRecord(value)
    && hasStrings(value, ['id', 'name'])
    && optionalString(value, 'icon')
    && optionalString(value, 'color')
    && optionalString(value, 'fetchSource')
    && optionalString(value, 'apiEndpoint')
    && optionalString(value, 'createdAt')
    && optionalString(value, 'updatedAt')
    && optionalBoolean(value, 'autoFetch');
}

export function isVersion(value: unknown): value is Version {
  return isRecord(value)
    && hasStrings(value, ['id', 'gameId', 'version', 'name', 'startDate'])
    && optionalString(value, 'endDate')
    && optionalString(value, 'description')
    && optionalString(value, 'createdAt')
    && optionalString(value, 'updatedAt')
    && optionalBoolean(value, 'isAutoFetched')
    && (value.livestream === undefined || isRecord(value.livestream));
}

export function isDataStore(value: unknown): value is DataStore {
  return isRecord(value)
    && Array.isArray(value.games) && value.games.every(isGame)
    && Array.isArray(value.versions) && value.versions.every(isVersion)
    && typeof value.lastUpdated === 'string'
    && typeof value.version === 'number';
}

export function isPartialDataStore(value: unknown): value is Partial<DataStore> {
  return isRecord(value)
    && (value.games === undefined || (Array.isArray(value.games) && value.games.every(isGame)))
    && (value.versions === undefined || (Array.isArray(value.versions) && value.versions.every(isVersion)));
}

export function isGitHubConfig(value: unknown): value is GitHubConfig {
  return isRecord(value) && hasStrings(value, ['token', 'owner', 'repo', 'path']);
}
