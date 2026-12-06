// 游戏配置接口
export interface GameConfig {
  id: string;
  name: string;
  autoFetch: boolean;
  color: string;
  icon: string;
  hidden?: boolean;   // 默认不在时间轴/推荐位显示（数据保留，游戏管理页可展开）
  maintained?: boolean; // false = 不再由定时任务更新数据
}

// 所有支持的游戏配置
export const GAME_CONFIGS = {
  // 米哈游游戏
  genshin: {
    id: 'genshin',
    name: '原神',
    autoFetch: true,
    color: '#82b8e8',
    icon: 'genshin',
  },
  starrail: {
    id: 'starrail',
    name: '崩坏：星穹铁道',
    autoFetch: true,
    color: '#c77d9a',
    icon: 'starrail',
  },
  zzz: {
    id: 'zzz',
    name: '绝区零',
    autoFetch: true,
    color: '#f59e0b',
    icon: 'zzz',
  },
  // 库洛游戏
  wutheringwaves: {
    id: 'wutheringwaves',
    name: '鸣潮',
    autoFetch: true,
    color: '#c9b36a',
    icon: 'wutheringwaves',
    hidden: true,
    maintained: false,
  },
  // 鹰角网络
  arknights: {
    id: 'arknights',
    name: '明日方舟',
    autoFetch: true,
    color: '#06b6d4',
    icon: 'arknights',
  },
  // 深蓝互动
  reverse1999: {
    id: 'reverse1999',
    name: '重返未来:1999',
    autoFetch: true,
    color: '#d97745',
    icon: 'reverse1999',
  },
  // 鹰角网络 - 终末地
  arknights_endfield: {
    id: 'arknights_endfield',
    name: '明日方舟:终末地',
    autoFetch: true,
    color: '#eab308',
    icon: 'arknights_endfield',
  },
  // 异环
  yihuan: {
    id: 'yihuan',
    name: '异环',
    autoFetch: true,
    color: '#2dd4bf',
    icon: 'yihuan',
  },
  // 乐元素 - 白银之城
  silverpalace: {
    id: 'silverpalace',
    name: '白银之城',
    autoFetch: true,
    color: '#f07167',
    icon: 'silverpalace',
  },
  // 蛮啾网络 - 蓝色星原：旅谣
  azurpromilia: {
    id: 'azurpromilia',
    name: '蓝色星原：旅谣',
    autoFetch: true,
    color: '#4f6fc4',
    icon: 'azurpromilia',
  },
  // 网易 - 无限大
  ananta: {
    id: 'ananta',
    name: '无限大',
    autoFetch: true,
    color: '#e13c4a',
    icon: 'ananta',
  },
  // 米哈游 - 星布谷地
  petitplanet: {
    id: 'petitplanet',
    name: '星布谷地',
    autoFetch: true,
    color: '#4da3b8',
    icon: 'petitplanet',
  },
} satisfies Record<string, GameConfig>;

// 所有游戏ID类型
export type GameId = keyof typeof GAME_CONFIGS;

// 旧版默认色，用于迁移已有 localStorage，同时保留用户手动设置的颜色。
export const LEGACY_GAME_COLORS: Record<string, string> = {
  genshin: '#4a90d9',
  starrail: '#e6a23c',
  zzz: '#67c23a',
  wutheringwaves: '#00b4d8',
  arknights: '#f4845f',
  reverse1999: '#7c3aed',
  arknights_endfield: '#f97316',
  yihuan: '#14b8a6',
  silverpalace: '#b0c4d8',
  azurpromilia: '#8796e8',
  ananta: '#c8455e',
  petitplanet: '#e4b85f',
};

export function resolvePresetColor(gameId: string, currentColor?: string): string {
  const config = GAME_CONFIGS[gameId as GameId];
  if (!config) return currentColor || '#6366f1';

  const legacyColor = LEGACY_GAME_COLORS[gameId];
  if (!currentColor || (legacyColor && currentColor.toLowerCase() === legacyColor)) {
    return config.color;
  }
  return currentColor;
}

/**
 * 获取所有预置游戏列表
 */
export function getPresetGames(): GameConfig[] {
  return Object.values(GAME_CONFIGS);
}
