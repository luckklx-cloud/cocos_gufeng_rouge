import type { UpgradeRarity } from './ConfigTypes';

/** 单把武器定义（draft-weapons.md） */
export interface WeaponDef {
    id: string;
    name: string;
    rangeUnits: number;
    cooldown: number;
    damageCoeff: number;
    shortName: string;
    /** RGB 0–255 */
    color: [number, number, number];
}

export interface WeaponsFile {
    maxDistinctTypes: number;
    pools: Record<string, WeaponDef[]>;
}

/** 与 draft-weapons.md / weapons.json 一致的兜底池 */
const FALLBACK_POOLS: Record<string, WeaponDef[]> = {
    zheng_hang: [
        { id: 'kai_shan_fu', name: '开山斧', rangeUnits: 2.2, cooldown: 1.4, damageCoeff: 1.35, shortName: '斧', color: [255, 200, 60] },
        { id: 'lie_shi_fu', name: '裂石斧', rangeUnits: 2.2, cooldown: 1.25, damageCoeff: 1.25, shortName: '斧', color: [240, 180, 50] },
        { id: 'han_di_fu', name: '撼地斧', rangeUnits: 2.4, cooldown: 1.35, damageCoeff: 1.2, shortName: '斧', color: [220, 160, 40] },
        { id: 'hou_bei_dao', name: '厚背刀', rangeUnits: 2.0, cooldown: 1.0, damageCoeff: 1.15, shortName: '刀', color: [200, 210, 220] },
        { id: 'duan_liu_dao', name: '断流刀', rangeUnits: 2.0, cooldown: 0.9, damageCoeff: 1.1, shortName: '刀', color: [180, 200, 230] },
        { id: 'xue_zhan_dao', name: '血斩刀', rangeUnits: 2.0, cooldown: 1.05, damageCoeff: 1.12, shortName: '刀', color: [220, 80, 80] },
        { id: 'zhi_shi_jian', name: '制式长剑', rangeUnits: 2.1, cooldown: 0.85, damageCoeff: 1.05, shortName: '剑', color: [190, 200, 210] },
        { id: 'qing_feng_jian', name: '青锋剑', rangeUnits: 2.1, cooldown: 0.75, damageCoeff: 1.0, shortName: '剑', color: [120, 200, 180] },
        { id: 'zhen_hun_jian', name: '镇魂剑', rangeUnits: 2.2, cooldown: 0.95, damageCoeff: 1.18, shortName: '剑', color: [160, 140, 220] },
    ],
    su_mo: [
        { id: 'liu_ye_fei_dao', name: '柳叶飞刀', rangeUnits: 3.5, cooldown: 0.8, damageCoeff: 1.05, shortName: '刀', color: [160, 220, 255] },
        { id: 'zhui_hun_fei_dao', name: '追魂飞刀', rangeUnits: 3.5, cooldown: 0.9, damageCoeff: 1.12, shortName: '刀', color: [140, 200, 240] },
        { id: 'lian_huan_fei_dao', name: '连环飞刀', rangeUnits: 3.3, cooldown: 0.7, damageCoeff: 0.95, shortName: '刀', color: [120, 190, 230] },
        { id: 'tou_gu_zhen', name: '透骨针', rangeUnits: 3.0, cooldown: 0.6, damageCoeff: 0.9, shortName: '针', color: [200, 220, 230] },
        { id: 'feng_xue_zhen', name: '封穴针', rangeUnits: 3.0, cooldown: 0.7, damageCoeff: 1.0, shortName: '针', color: [180, 200, 220] },
        { id: 'du_cui_zhen', name: '毒淬针', rangeUnits: 3.0, cooldown: 0.85, damageCoeff: 1.05, shortName: '针', color: [120, 200, 100] },
        { id: 'tie_ji_biao', name: '铁脊标', rangeUnits: 4.0, cooldown: 1.1, damageCoeff: 1.15, shortName: '标', color: [160, 160, 170] },
        { id: 'lie_kong_biao', name: '裂空标', rangeUnits: 3.8, cooldown: 1.0, damageCoeff: 1.2, shortName: '标', color: [140, 180, 220] },
        { id: 'hui_feng_biao', name: '回风标', rangeUnits: 3.6, cooldown: 1.05, damageCoeff: 1.08, shortName: '标', color: [170, 210, 200] },
    ],
    gu_wu_wang: [
        { id: 'yan_zhou_fu', name: '炎咒符', rangeUnits: 3.6, cooldown: 0.95, damageCoeff: 1.1, shortName: '符', color: [255, 120, 60] },
        { id: 'bao_yan_fu', name: '爆炎符', rangeUnits: 3.4, cooldown: 1.2, damageCoeff: 1.3, shortName: '符', color: [255, 80, 40] },
        { id: 'xing_huo_fu', name: '星火符', rangeUnits: 3.5, cooldown: 0.75, damageCoeff: 0.95, shortName: '符', color: [255, 160, 80] },
        { id: 'ji_feng_fu', name: '疾风符', rangeUnits: 3.8, cooldown: 0.7, damageCoeff: 1.0, shortName: '符', color: [140, 210, 255] },
        { id: 'xue_feng_fu', name: '削风符', rangeUnits: 3.6, cooldown: 0.85, damageCoeff: 1.08, shortName: '符', color: [120, 190, 240] },
        { id: 'chuan_yun_fu', name: '穿云符', rangeUnits: 4.0, cooldown: 1.0, damageCoeff: 1.12, shortName: '符', color: [100, 170, 230] },
        { id: 'han_lu_fu', name: '寒露符', rangeUnits: 3.5, cooldown: 0.9, damageCoeff: 1.05, shortName: '符', color: [160, 200, 255] },
        { id: 'chao_sheng_fu', name: '潮生符', rangeUnits: 3.5, cooldown: 0.95, damageCoeff: 1.0, shortName: '符', color: [100, 180, 220] },
        { id: 'jing_shui_fu', name: '镜水符', rangeUnits: 3.6, cooldown: 1.05, damageCoeff: 1.15, shortName: '符', color: [180, 220, 240] },
    ],
};

/**
 * 角色武器池（draft-weapons.md）。
 * JSON 加载后由 ConfigRepository 注入；未加载时用兜底。
 */
export class WeaponCatalog {
    private static _file: WeaponsFile | null = null;

    static setFile(file: WeaponsFile | null): void {
        this._file = file;
    }

    static maxDistinctTypes(): number {
        return this._file?.maxDistinctTypes ?? 5;
    }

    static poolForHero(heroId: string): WeaponDef[] {
        const fromFile = this._file?.pools?.[heroId];
        if (fromFile?.length) {
            return fromFile.slice();
        }
        return (FALLBACK_POOLS[heroId] ?? FALLBACK_POOLS.zheng_hang).slice();
    }

    static getWeapon(heroId: string, weaponId: string): WeaponDef | null {
        return this.poolForHero(heroId).find((w) => w.id === weaponId) ?? null;
    }

    static pickRandom(heroId: string): WeaponDef {
        const pool = this.poolForHero(heroId);
        return pool[Math.floor(Math.random() * pool.length)] ?? FALLBACK_POOLS.zheng_hang[0];
    }

    /** 三选一可出的武器：未满类型上限时可出新类型；满后只出已有类型（合成） */
    static rollableWeapons(heroId: string, ownedTypeIds: string[]): WeaponDef[] {
        const pool = this.poolForHero(heroId);
        const owned = new Set(ownedTypeIds);
        const maxTypes = this.maxDistinctTypes();
        if (owned.size >= maxTypes) {
            const onlyOwned = pool.filter((w) => owned.has(w.id));
            return onlyOwned.length > 0 ? onlyOwned : pool;
        }
        return pool;
    }

    static qualityLabel(q: UpgradeRarity, labels?: Record<UpgradeRarity, string>): string {
        return labels?.[q] ?? ({ fan: '凡', liang: '良', qi: '奇' }[q] ?? q);
    }
}
