import type { GitHubConfig } from '../types';
import { storage } from './storage';
import { isDataStore } from './validation';

const GITHUB_API_BASE = 'https://api.github.com';

export interface GitHubWriteResult {
  success: boolean;
  status?: number;
  code: 'not_configured' | 'http_error' | 'network_error' | 'success';
}

/**
 * GitHub API服务
 */
export const githubService = {
  /**
   * 读取当前保存的 GitHub 配置。
   *
   * @returns GitHub 配置；尚未配置或读取失败时返回 `null`。
   */
  getConfig(): GitHubConfig | null {
    return storage.getGitHubConfig();
  },

  /**
   * 保存 GitHub 连接配置。
   *
   * @param config - 包含令牌、仓库信息及数据文件路径的配置。
   */
  saveConfig(config: GitHubConfig): boolean {
    return storage.saveGitHubConfig(config);
  },

  /**
   * 清除本地保存的 GitHub 连接配置。
   */
  clearConfig(): void {
    storage.clearGitHubConfig();
  },

  /**
   * 检查 GitHub 令牌、仓库所有者和仓库名是否均已配置。
   *
   * @returns 必需配置齐全时返回 `true`，否则返回 `false`。
   */
  isConfigured(): boolean {
    const config = this.getConfig();
    return !!(config?.token && config?.owner && config?.repo);
  },

  /**
   * 从已配置仓库读取文本文件及其当前提交 SHA。
   *
   * @param path - 相对于仓库根目录的文件路径。
   * @returns 文件内容和 SHA；未配置、文件不存在或请求失败时返回 `null`。
   */
  async getFile(path: string): Promise<{ content: string; sha: string } | null> {
    const config = this.getConfig();
    if (!config) return null;

    try {
      const response = await fetch(
        `${GITHUB_API_BASE}/repos/${config.owner}/${config.repo}/contents/${path}`,
        {
          headers: {
            Authorization: `token ${config.token}`,
            Accept: 'application/vnd.github.v3+json',
          },
        }
      );

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json();
      const content = atob(data.content);
      
      return {
        content,
        sha: data.sha,
      };
    } catch (error) {
      console.error('Failed to get file from GitHub:', error);
      return null;
    }
  },

  /**
   * 在已配置仓库中创建文件，或根据 SHA 更新已有文件。
   *
   * @param path - 相对于仓库根目录的文件路径。
   * @param content - 要写入的 UTF-8 文本内容。
   * @param sha - 已有文件的当前 SHA；省略时尝试创建新文件。
   * @returns 包含成功状态、HTTP 状态与分类错误码的结果。
   */
  async upsertFile(path: string, content: string, sha?: string): Promise<GitHubWriteResult> {
    const config = this.getConfig();
    if (!config) return { success: false, code: 'not_configured' };

    try {
      const body: { message: string; content: string; sha?: string } = {
        message: `Update ${path} [skip ci]`,
        content: btoa(unescape(encodeURIComponent(content))),
      };

      if (sha) {
        body.sha = sha;
      }

      const response = await fetch(
        `${GITHUB_API_BASE}/repos/${config.owner}/${config.repo}/contents/${path}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `token ${config.token}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        console.error(`Failed to upsert file to GitHub: HTTP ${response.status}`);
        return { success: false, status: response.status, code: 'http_error' };
      }
      return { success: true, status: response.status, code: 'success' };
    } catch (error) {
      console.error('Failed to upsert file to GitHub:', error);
      return { success: false, code: 'network_error' };
    }
  },

  /**
   * 读取 GitHub 配置路径中的数据文件并覆盖到本地存储。
   *
   * @returns 成功读取并保存时返回 `true`；配置缺失、文件不存在或任一环节失败时返回 `false`。
   */
  async syncFromGitHub(): Promise<boolean> {
    try {
      const config = this.getConfig();
      if (!config) return false;

      const result = await this.getFile(config.path);
      if (!result) return false;

      const data: unknown = JSON.parse(result.content);
      if (!isDataStore(data)) throw new Error('Invalid remote data format');
      return storage.saveData(data);
    } catch (error) {
      console.error('Failed to sync from GitHub:', error);
      return false;
    }
  },

  /**
   * 将本地游戏与版本数据写入 GitHub 配置路径对应的文件。
   *
   * @returns 配置有效且写入成功时返回 `true`，否则返回 `false`。
   */
  async syncToGitHub(): Promise<boolean> {
    try {
      const config = this.getConfig();
      if (!config) return false;

      const data = storage.getData();
      const content = JSON.stringify(data, null, 2);

      // 获取当前文件SHA（如果存在）
      const existing = await this.getFile(config.path);
      const sha = existing?.sha;

      return (await this.upsertFile(config.path, content, sha)).success;
    } catch (error) {
      console.error('Failed to sync to GitHub:', error);
      return false;
    }
  },

  /**
   * 请求已配置仓库的基本信息，验证 GitHub 连接是否可用。
   *
   * @returns 包含成功状态和中文说明的连接检查结果。
   */
  async testConnection(): Promise<{ success: boolean; message: string }> {
    const config = this.getConfig();
    if (!config) {
      return { success: false, message: '未配置GitHub' };
    }

    try {
      const response = await fetch(
        `${GITHUB_API_BASE}/repos/${config.owner}/${config.repo}`,
        {
          headers: {
            Authorization: `token ${config.token}`,
            Accept: 'application/vnd.github.v3+json',
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          return { success: false, message: 'Token无效或已过期' };
        }
        if (response.status === 404) {
          return { success: false, message: '仓库不存在或无权访问' };
        }
        return { success: false, message: `连接失败: ${response.status}` };
      }

      return { success: true, message: '连接成功' };
    } catch {
      return { success: false, message: '网络错误' };
    }
  },
};
