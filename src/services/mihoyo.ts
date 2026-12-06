import type { Banner, Livestream } from '../types';
import dayjs from 'dayjs';
import { isRetiredIdentity } from '../utils/retiredPresets';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isGameVersion(value: unknown): value is GameVersion {
  return isRecord(value)
    && typeof value.version === 'string'
    && typeof value.name === 'string'
    && typeof value.startDate === 'string'
    && (value.endDate === undefined || typeof value.endDate === 'string')
    && (value.banners === undefined || (Array.isArray(value.banners)
      && value.banners.every(banner => isRecord(banner)
        && ['name', 'character', 'startDate', 'endDate'].every(field => typeof banner[field] === 'string'))))
    && (value.livestream === undefined || isRecord(value.livestream));
}

function isGameData(value: unknown): value is GameData {
  return isRecord(value)
    && typeof value.fetchedAt === 'string'
    && isRecord(value.games)
    && Object.values(value.games).every(game => isRecord(game)
      && typeof game.gameId === 'string'
      && typeof game.gameName === 'string'
      && Array.isArray(game.versions) && game.versions.every(isGameVersion));
}

// 数据文件路径
const DATA_URL = '/ChronoRail/data/game-versions.json';

// 页面生命周期内只请求一次
let cachedData: GameData | null = null;

interface GameVersion {
  version: string;
  name: string;
  startDate: string;
  endDate: string;
  banners?: Banner[];
  livestream?: Livestream;
}

interface GameInfo {
  gameId: string;
  gameName: string;
  versions: GameVersion[];
}

interface GameData {
  fetchedAt: string;
  games: Record<string, GameInfo>;
}

/**
 * 游戏数据服务
 */
export const mihoyoService = {
  /**
   * 获取指定游戏当前版本与最近一个未来版本的角色卡池。
   *
   * @param gameId - 预置游戏 ID。
   * @returns 两个版本的角色卡池列表；游戏不存在或读取失败时返回空数组。
   */
  async fetchBanners(gameId: string): Promise<Banner[]> {
    try {
      const data = await this.fetchData();
      const gameData = data.games[gameId];
      if (!gameData) return [];

      const today = dayjs().format('YYYY-MM-DD');
      const banners: Banner[] = [];

      // 当前版本：startDate ≤ today ≤ endDate
      const current = gameData.versions.find(v => v.startDate <= today && v.endDate >= today);
      if (current?.banners) {
        banners.push(...current.banners);
      }

      // 最近一个未来版本：startDate > today，取最小的
      const future = gameData.versions
        .filter(v => v.startDate > today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
      if (future?.banners) {
        banners.push(...future.banners);
      }

      return banners;
    } catch {
      return [];
    }
  },

  /**
   * 获取指定游戏的全部有效版本，并按开始日期降序排列。
   *
   * @param gameId - 预置游戏 ID。
   * @returns 版本历史；游戏不存在或读取失败时返回空数组。
   */
  async fetchVersionHistory(gameId: string): Promise<GameVersion[]> {
    try {
      const data = await this.fetchData();
      const gameData = data.games[gameId];
      if (!gameData) return [];

      return gameData.versions.filter(v => v.startDate).sort((a, b) =>
        b.startDate.localeCompare(a.startDate)
      );
    } catch {
      return [];
    }
  },

  /**
   * 获取版本数据文件，并在页面生命周期内复用首次成功读取的缓存。
   *
   * @returns 已过滤已下架预置游戏的全部版本数据。
   * @throws 当网络请求或响应处理失败时抛出错误，由调用方决定兜底行为。
   */
  async fetchData(): Promise<GameData> {
    if (cachedData) return cachedData;
    const response = await fetch(`${DATA_URL}?t=${Date.now()}`);
    if (!response.ok) throw new Error('Failed to fetch data');
    const data: unknown = await response.json();
    if (!isGameData(data)) throw new Error('Invalid game data format');
    data.games = Object.fromEntries(Object.entries(data.games).filter(([id, game]) =>
      ![id, game.gameId, game.gameName].some(isRetiredIdentity)
    ));
    cachedData = data;
    return cachedData || { fetchedAt: '', games: {} };
  },
};
