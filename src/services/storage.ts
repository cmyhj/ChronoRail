import type { DataStore, Game, Version, GitHubConfig } from '../types';
import { generateId, getCurrentTimestamp } from '../utils/date';
import { removeRetiredPresets } from '../utils/retiredPresets';
import { isDataStore, isGitHubConfig, isPartialDataStore } from './validation';

const STORAGE_KEY = 'chronorail_data';
const GITHUB_CONFIG_KEY = 'chronorail_github_config';
const DATA_VERSION = 1;

// 默认数据
const defaultData: DataStore = {
  games: [],
  versions: [],
  lastUpdated: getCurrentTimestamp(),
  version: DATA_VERSION,
};

/**
 * 本地存储服务
 */
export const storage = {
  /**
   * 读取本地数据，并在需要时执行迁移及已下架预置游戏清理。
   *
   * @returns 本地存储中的数据；读取或解析失败时返回默认空数据。
   */
  getData(): DataStore {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) return { ...defaultData };
      
      const parsed: unknown = JSON.parse(data);
      if (!isPartialDataStore(parsed)) throw new Error('Invalid stored data format');
      const migrated = parsed.version !== DATA_VERSION ? this.migrateData(parsed) : parsed;
      if (!isDataStore(migrated)) throw new Error('Invalid migrated data format');
      const cleaned = removeRetiredPresets(migrated);
      if (cleaned !== parsed) {
        this.saveData(cleaned);
      }
      return cleaned;
    } catch (error) {
      console.error('Failed to get data from storage:', error);
      return { ...defaultData };
    }
  },

  /**
   * 保存游戏与版本数据，同时清理已下架预置游戏并刷新更新时间。
   *
   * @param data - 待保存的完整数据快照。
   * @returns 写入成功时返回 `true`，失败时记录错误并返回 `false`。
   */
  saveData(data: DataStore): boolean {
    try {
      if (!isDataStore(data)) throw new Error('Invalid data format');
      const updated = {
        ...removeRetiredPresets(data),
        lastUpdated: getCurrentTimestamp(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return true;
    } catch (error) {
      console.error('Failed to save data to storage:', error);
      return false;
    }
  },

  /**
   * 将旧版数据结构迁移为当前存储格式。
   *
   * @param oldData - 旧版完整或部分数据。
   * @returns 已补齐当前格式字段并清理已下架预置游戏的数据。
   */
  migrateData(oldData: Partial<DataStore>): DataStore {
    if (!isPartialDataStore(oldData)) throw new Error('Invalid legacy data format');
    // 这里可以添加数据迁移逻辑
    return removeRetiredPresets({
      games: oldData.games || [],
      versions: oldData.versions || [],
      lastUpdated: getCurrentTimestamp(),
      version: DATA_VERSION,
    });
  },

  /**
   * 从本地存储中清除游戏与版本数据。
   */
  clearData(): boolean {
    try {
      localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (error) {
      console.error('Failed to clear data from storage:', error);
      return false;
    }
  },

  /**
   * 读取本地保存的 GitHub 配置。
   *
   * @returns 已保存的配置；不存在或 JSON 解析失败时返回 `null`。
   */
  getGitHubConfig(): GitHubConfig | null {
    try {
      const config = localStorage.getItem(GITHUB_CONFIG_KEY);
      if (!config) return null;
      const parsed: unknown = JSON.parse(config);
      return isGitHubConfig(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },

  /**
   * 将 GitHub 连接配置写入本地存储。
   *
   * @param config - 要保存的 GitHub 配置。
   * @returns 写入成功时返回 `true`，失败时记录错误并返回 `false`。
   */
  saveGitHubConfig(config: GitHubConfig): boolean {
    try {
      localStorage.setItem(GITHUB_CONFIG_KEY, JSON.stringify(config));
      return true;
    } catch (error) {
      console.error('Failed to save GitHub config to storage:', error);
      return false;
    }
  },

  /**
   * 从本地存储中清除 GitHub 连接配置。
   */
  clearGitHubConfig(): void {
    localStorage.removeItem(GITHUB_CONFIG_KEY);
  },
};

/**
 * 游戏数据操作
 */
export const gameService = {
  /**
   * 获取本地保存的全部游戏。
   *
   * @returns 游戏列表，按存储中的现有顺序返回。
   */
  getAll(): Game[] {
    return storage.getData().games;
  },

  /**
   * 按唯一 ID 查找游戏。
   *
   * @param id - 游戏唯一 ID。
   * @returns 匹配的游戏；不存在时返回 `undefined`。
   */
  getById(id: string): Game | undefined {
    return storage.getData().games.find(g => g.id === id);
  },

  /**
   * 创建并保存一款新游戏，为未提供的可选字段应用默认值。
   *
   * @param gameData - 游戏基础信息；未提供 ID 时自动生成。
   * @returns 已写入本地存储的游戏记录。
   */
  add(gameData: { id?: string; name: string; icon?: string; color?: string; autoFetch?: boolean; fetchSource?: 'mihoyo' | 'manual' }): Game | null {
    const data = storage.getData();
    const newGame: Game = {
      id: gameData.id || generateId(),
      name: gameData.name,
      icon: gameData.icon || 'default',
      color: gameData.color || '#6366f1',
      autoFetch: gameData.autoFetch || false,
      fetchSource: gameData.fetchSource || 'manual',
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp(),
    };
    
    data.games.push(newGame);
    return storage.saveData(data) ? newGame : null;
  },

  /**
   * 合并指定游戏的字段并保存更新。
   *
   * @param id - 要更新的游戏唯一 ID。
   * @param updates - 需要覆盖的游戏字段。
   * @returns 更新后的游戏；ID 不存在时返回 `null`。
   */
  update(id: string, updates: Partial<Game>): Game | null {
    const data = storage.getData();
    const index = data.games.findIndex(g => g.id === id);
    
    if (index === -1) return null;
    
    data.games[index] = {
      ...data.games[index],
      ...updates,
      updatedAt: getCurrentTimestamp(),
    };
    
    return storage.saveData(data) ? data.games[index] : null;
  },

  /**
   * 删除指定游戏及其关联的全部版本。
   *
   * @param id - 要删除的游戏唯一 ID。
   * @returns 找到并删除游戏时返回 `true`，否则返回 `false`。
   */
  delete(id: string): boolean {
    const data = storage.getData();
    const index = data.games.findIndex(g => g.id === id);
    
    if (index === -1) return false;
    
    data.games.splice(index, 1);
    // 同时删除该游戏的所有版本
    data.versions = data.versions.filter(v => v.gameId !== id);
    
    return storage.saveData(data);
  },
};

/**
 * 版本数据操作
 */
export const versionService = {
  /**
   * 获取本地保存的全部游戏版本。
   *
   * @returns 版本列表，按存储中的现有顺序返回。
   */
  getAll(): Version[] {
    return storage.getData().versions;
  },

  /**
   * 获取指定游戏的版本，并按开始日期从新到旧排序。
   *
   * @param gameId - 游戏唯一 ID。
   * @returns 该游戏的版本列表；没有匹配记录时返回空数组。
   */
  getByGameId(gameId: string): Version[] {
    return storage.getData().versions
      .filter(v => v.gameId === gameId)
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  },

  /**
   * 按唯一 ID 查找版本。
   *
   * @param id - 版本唯一 ID。
   * @returns 匹配的版本；不存在时返回 `undefined`。
   */
  getById(id: string): Version | undefined {
    return storage.getData().versions.find(v => v.id === id);
  },

  /**
   * 创建并保存一条新版本记录，自动生成 ID 和时间戳。
   *
   * @param versionData - 不含 ID、创建时间和更新时间的版本信息。
   * @returns 已写入本地存储的版本记录。
   */
  add(versionData: Omit<Version, 'id' | 'createdAt' | 'updatedAt'>): Version | null {
    const data = storage.getData();
    const newVersion: Version = {
      ...versionData,
      id: generateId(),
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp(),
    };
    
    data.versions.push(newVersion);
    return storage.saveData(data) ? newVersion : null;
  },

  /**
   * 合并指定版本的字段并保存更新。
   *
   * @param id - 要更新的版本唯一 ID。
   * @param updates - 需要覆盖的版本字段。
   * @returns 更新后的版本；ID 不存在时返回 `null`。
   */
  update(id: string, updates: Partial<Version>): Version | null {
    const data = storage.getData();
    const index = data.versions.findIndex(v => v.id === id);
    
    if (index === -1) return null;
    
    data.versions[index] = {
      ...data.versions[index],
      ...updates,
      updatedAt: getCurrentTimestamp(),
    };
    
    return storage.saveData(data) ? data.versions[index] : null;
  },

  /**
   * 删除指定版本。
   *
   * @param id - 要删除的版本唯一 ID。
   * @returns 找到并删除版本时返回 `true`，否则返回 `false`。
   */
  delete(id: string): boolean {
    const data = storage.getData();
    const index = data.versions.findIndex(v => v.id === id);
    
    if (index === -1) return false;
    
    data.versions.splice(index, 1);
    return storage.saveData(data);
  },

  /**
   * 按版本开始日期筛选闭区间内的版本记录。
   *
   * @param startDate - 范围起始日期，采用可由 `Date` 解析的字符串。
   * @param endDate - 范围结束日期，采用可由 `Date` 解析的字符串。
   * @returns 开始日期位于指定闭区间内的版本列表。
   */
  getByDateRange(startDate: string, endDate: string): Version[] {
    const data = storage.getData();
    return data.versions.filter(v => {
      const vDate = new Date(v.startDate);
      return vDate >= new Date(startDate) && vDate <= new Date(endDate);
    });
  },
};

/**
 * 数据导入导出
 */
export const dataService = {
  /**
   * 将当前本地数据序列化为格式化的 JSON 字符串。
   *
   * @returns 包含两个空格缩进的完整数据 JSON。
   */
  exportToJson(): string {
    const data = storage.getData();
    return JSON.stringify(data, null, 2);
  },

  /**
   * 解析 JSON 数据并在基本结构有效时覆盖本地存储。
   *
   * @param json - 待导入的数据 JSON 字符串。
   * @returns 解析及保存成功时返回 `true`，否则记录错误并返回 `false`。
   */
  importFromJson(json: string): boolean {
    try {
      const data: unknown = JSON.parse(json);
      if (!isDataStore(data)) {
        throw new Error('Invalid data format');
      }
      
      return storage.saveData(data);
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  },

  /**
   * 将当前数据导出为 JSON 文件并触发浏览器下载。
   *
   * @param filename - 下载时建议使用的文件名，默认为 `chronorail-data.json`。
   */
  downloadJson(filename: string = 'chronorail-data.json'): void {
    const json = this.exportToJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};
