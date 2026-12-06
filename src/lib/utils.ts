import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * 合并条件类名，并解析 Tailwind 工具类之间的冲突。
 *
 * @param inputs - 条件类名、类名数组或 clsx 支持的其他输入。
 * @returns 经 Tailwind 类名冲突处理后的最终类名字符串。
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
