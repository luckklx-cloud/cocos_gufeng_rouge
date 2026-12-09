/**
 * 配置数据结构类型（与 resources/configs JSON 字段对应）。
 * 只描述数据，不包含玩法计算。
 */

/** 英雄基础面板 */
export interface HeroConfig {
    id: string;
    displayName: string;
    maxHp: number;
    moveSpeed: number;
    qiMax: number;
    qiOnHit: number;
    qiOnKill: number;
    qiOnHurt: number;
    weaponPoolId: string;
}

/** heroes.json 根结构 */
export interface HeroesFile {
    heroes: HeroConfig[];
}

/** 全局常量配置 */
export interface GameConstConfig {
    designWidth: number;
    designHeight: number;
    landscape: boolean;
    backpackCapacity: number;
    maxEquippedWeapons: number;
    maxEquippedRelics: number;
    relicDropBossStages: number[];
    relicDropFinalBoss: boolean;
    relicCodexCountForTrueEnding: number;
    merchantStartStage: number;
    damageCardMaxStacks: number;
}

/** 小怪配置 */
export interface MonsterConfig {
    id: string;
    displayName: string;
    baseHp: number;
    baseAtk: number;
    baseExp: number;
    moveSpeed: number;
    behavior: string;
}

/** monsters.json 根结构 */
export interface MonstersFile {
    stageCoeffs: number[];
    normals: MonsterConfig[];
    spawnPerCombatRoom: { min: number; max: number };
}
