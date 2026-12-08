/**
 * 全局事件名常量。
 * 逻辑层抛事件，表现层监听，避免互相硬引用节点。
 */
export const GameEvents = {
    /** 英雄生命变化：{ current, max } */
    HERO_HP_CHANGED: 'hero_hp_changed',
    /** 续气变化：{ current, max } */
    HERO_QI_CHANGED: 'hero_qi_changed',
    /** 请求刷新 HUD（无参数或附带原因字符串） */
    HUD_REFRESH: 'hud_refresh',
} as const;
