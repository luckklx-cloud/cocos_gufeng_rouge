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

/** 升级卡稀有度（凡/良/奇） */
export type UpgradeRarity = 'fan' | 'liang' | 'qi';

/** 单张升级卡定义（upgrade_cards.json） */
export interface UpgradeCardDef {
    id: string;
    name: string;
    pool?: string;
    damage: boolean;
    desc: string;
    values: Record<UpgradeRarity, number>;
    effect: string;
}

export interface UpgradeCardsFile {
    specialtyWeight: number;
    /** 升级三选一抽中武器卡的基础权重（未满 5 类型时） */
    weaponCardWeight?: number;
    rarityWeights: Record<UpgradeRarity, number>;
    rarityLabels: Record<UpgradeRarity, string>;
    common: UpgradeCardDef[];
    specialty: Record<string, UpgradeCardDef[]>;
}
