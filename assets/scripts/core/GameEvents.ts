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
    /** 玩家请求释放攻击技（续气） */
    SKILL_ATTACK_REQUEST: 'skill_attack_request',
    /** 玩家请求释放防御技（CD） */
    SKILL_DEFEND_REQUEST: 'skill_defend_request',
} as const;
