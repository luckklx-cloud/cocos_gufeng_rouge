import { profiler } from 'cc';

/**
 * 浏览预览里打开 showFPS / Profiler 面板时视为「调试模式」。
 * 碰撞/攻击范围等调试绘制仅在此模式下启用。
 */
export function isCombatDebugMode(): boolean {
    try {
        return !!profiler?.isShowingStats?.();
    } catch {
        return false;
    }
}
