import type { UpgradeCardDef, UpgradeCardsFile, UpgradeRarity } from '../data/ConfigTypes';
import { WeaponCatalog, type WeaponDef } from '../data/WeaponCatalog';

/** 抽到的一张可选卡（含本次稀有度；武器卡带 weapon） */
export interface RolledUpgradeCard {
    kind: 'stat' | 'weapon';
    def: UpgradeCardDef;
    rarity: UpgradeRarity;
    value: number;
    rarityText: string;
    title: string;
    desc: string;
    /** 武器卡时有值 */
    weapon?: WeaponDef;
}

/** 局内升级加成（由选卡累加；表现层读取） */
export interface RunUpgradeMods {
    weaponDamagePct: number;
    attackSpeedPct: number;
    maxHpFlat: number;
    damageReducePct: number;
    qiGainPct: number;
    goldDropPct: number;
    extras: Record<string, number>;
    stacks: Record<string, number>;
}

const FALLBACK: UpgradeCardsFile = {
    specialtyWeight: 0.4,
    weaponCardWeight: 0.22,
    rarityWeights: { fan: 0.6, liang: 0.3, qi: 0.1 },
    rarityLabels: { fan: '凡', liang: '良', qi: '奇' },
    common: [
        { id: 'C-DMG', name: '锋刃', damage: true, desc: '武器伤害', values: { fan: 0.06, liang: 0.1, qi: 0.15 }, effect: 'weaponDamagePct' },
        { id: 'C-ASPD', name: '疾攻', damage: false, desc: '攻速', values: { fan: 0.05, liang: 0.08, qi: 0.12 }, effect: 'attackSpeedPct' },
        { id: 'C-HP', name: '固本', damage: false, desc: '最大生命', values: { fan: 4, liang: 7, qi: 11 }, effect: 'maxHpFlat' },
        { id: 'C-DR', name: '护体', damage: false, desc: '常驻减伤', values: { fan: 0.03, liang: 0.05, qi: 0.08 }, effect: 'damageReducePct' },
        { id: 'C-QI', name: '吐纳', damage: false, desc: '获气效率', values: { fan: 0.08, liang: 0.12, qi: 0.18 }, effect: 'qiGainPct' },
        { id: 'C-GOLD', name: '觅金', damage: false, desc: '掉金', values: { fan: 0.08, liang: 0.12, qi: 0.2 }, effect: 'goldDropPct' },
    ],
    specialty: {
        zheng_hang: [
            { id: 'W-CH-1', name: '加长冲锋', damage: false, desc: '冲锋距离+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'chargeDistPct' },
            { id: 'W-CH-2', name: '撞伤', damage: true, desc: '冲锋碰撞伤害+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'chargeDamagePct' },
            { id: 'W-CH-3', name: '猛撞', damage: false, desc: '击退距离+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'chargeKnockPct' },
            { id: 'W-TW-1', name: '厚壁', damage: false, desc: '铁壁减伤+', values: { fan: 0.05, liang: 0.08, qi: 0.1 }, effect: 'ironWallReducePct' },
            { id: 'W-TW-2', name: '反震', damage: true, desc: '铁壁反弹+', values: { fan: 0.05, liang: 0.08, qi: 0.1 }, effect: 'ironWallReflectPct' },
            { id: 'W-TW-3', name: '久御', damage: false, desc: '铁壁持续+', values: { fan: 0.4, liang: 0.6, qi: 0.8 }, effect: 'ironWallDuration' },
        ],
        su_mo: [
            { id: 'A-BL-1', name: '扩阵', damage: false, desc: '飞星范围+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'bladeRangePct' },
            { id: 'A-BL-2', name: '利刃', damage: true, desc: '飞星伤害+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'bladeDamagePct' },
            { id: 'A-SH-1', name: '远影', damage: false, desc: '影遁距离+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'shadowDistPct' },
            { id: 'A-SH-2', name: '疾影', damage: false, desc: '影遁CD-', values: { fan: 0.08, liang: 0.12, qi: 0.16 }, effect: 'shadowCdReducePct' },
        ],
        gu_wu_wang: [
            { id: 'M-TH-1', name: '天罚', damage: true, desc: '雷阵伤害+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'thunderPct' },
            { id: 'M-TH-2', name: '久雷', damage: false, desc: '雷阵持续+', values: { fan: 0.4, liang: 0.6, qi: 0.8 }, effect: 'thunderDuration' },
            { id: 'M-TH-3', name: '扩雷', damage: false, desc: '雷阵半径+', values: { fan: 0.1, liang: 0.14, qi: 0.18 }, effect: 'thunderRangePct' },
            { id: 'M-SH-1', name: '厚气', damage: false, desc: '气盾吸收+', values: { fan: 4, liang: 6, qi: 8 }, effect: 'qiShieldFlat' },
        ],
    },
};

/**
 * 升级三选一（draft-upgrade-cards.md + draft-weapons.md）。
 * 可抽：公共/专精数值卡，以及本角武器池武器卡。
 */
export class UpgradePickLogic {
    static createMods(): RunUpgradeMods {
        return {
            weaponDamagePct: 0,
            attackSpeedPct: 0,
            maxHpFlat: 0,
            damageReducePct: 0,
            qiGainPct: 0,
            goldDropPct: 0,
            extras: {},
            stacks: {},
        };
    }

    /**
     * @param ownedWeaponTypeIds 已拥有的武器类型 id（装备+背包），用于类型上限 5
     */
    static rollThree(
        heroId: string,
        mods: RunUpgradeMods,
        file: UpgradeCardsFile | null,
        damageCardMaxStacks = 3,
        ownedWeaponTypeIds: string[] = [],
    ): RolledUpgradeCard[] {
        const cfg = file ?? FALLBACK;
        const out: RolledUpgradeCard[] = [];
        const used = new Set<string>();
        for (let i = 0; i < 3; i++) {
            const card = this.rollOne(heroId, mods, cfg, damageCardMaxStacks, used, ownedWeaponTypeIds);
            if (card) {
                out.push(card);
                used.add(card.def.id + ':' + card.rarity);
            }
        }
        while (out.length < 3) {
            const def = cfg.common[out.length % cfg.common.length];
            const rarity = this.rollRarity(cfg);
            out.push(this.toStatRolled(def, rarity, cfg));
        }
        return out;
    }

    static apply(card: RolledUpgradeCard, mods: RunUpgradeMods): void {
        if (card.kind === 'weapon') {
            // 武器入包由导演处理；这里只记叠层占位
            mods.stacks[card.def.id] = (mods.stacks[card.def.id] ?? 0) + 1;
            return;
        }
        const id = card.def.id;
        mods.stacks[id] = (mods.stacks[id] ?? 0) + 1;
        const v = card.value;
        switch (card.def.effect) {
            case 'weaponDamagePct':
                mods.weaponDamagePct += v;
                break;
            case 'attackSpeedPct':
                mods.attackSpeedPct += v;
                break;
            case 'maxHpFlat':
                mods.maxHpFlat += v;
                break;
            case 'damageReducePct':
                mods.damageReducePct += v;
                break;
            case 'qiGainPct':
                mods.qiGainPct += v;
                break;
            case 'goldDropPct':
                mods.goldDropPct += v;
                break;
            default:
                mods.extras[card.def.effect] = (mods.extras[card.def.effect] ?? 0) + v;
                break;
        }
    }

    private static rollOne(
        heroId: string,
        mods: RunUpgradeMods,
        cfg: UpgradeCardsFile,
        maxStacks: number,
        used: Set<string>,
        ownedWeaponTypeIds: string[],
    ): RolledUpgradeCard | null {
        const weaponWeight = cfg.weaponCardWeight ?? FALLBACK.weaponCardWeight ?? 0.22;
        const weaponPool = WeaponCatalog.rollableWeapons(heroId, ownedWeaponTypeIds);
        if (weaponPool.length > 0 && Math.random() < weaponWeight) {
            const wcard = this.rollWeaponCard(heroId, cfg, used, ownedWeaponTypeIds);
            if (wcard) return wcard;
        }

        const wantSpecialty = Math.random() < cfg.specialtyWeight;
        const pool = wantSpecialty
            ? (cfg.specialty[heroId] ?? []).concat(cfg.common)
            : cfg.common.slice();
        const filtered = pool.filter((d) => {
            const stacks = mods.stacks[d.id] ?? 0;
            if (d.damage && stacks >= maxStacks) return false;
            return true;
        });
        if (filtered.length === 0) return null;
        const prefer = filtered.filter((d) => ![...used].some((u) => u.startsWith(d.id + ':')));
        const list = prefer.length > 0 ? prefer : filtered;
        const def = list[Math.floor(Math.random() * list.length)];
        const rarity = this.rollRarity(cfg);
        return this.toStatRolled(def, rarity, cfg);
    }

    private static rollWeaponCard(
        heroId: string,
        cfg: UpgradeCardsFile,
        used: Set<string>,
        ownedWeaponTypeIds: string[],
    ): RolledUpgradeCard | null {
        let pool = WeaponCatalog.rollableWeapons(heroId, ownedWeaponTypeIds);
        const unused = pool.filter((w) => ![...used].some((u) => u.startsWith('WP-' + w.id + ':')));
        if (unused.length > 0) pool = unused;
        if (pool.length === 0) return null;
        const weapon = pool[Math.floor(Math.random() * pool.length)];
        const rarity = this.rollRarity(cfg);
        const tag = WeaponCatalog.qualityLabel(rarity, cfg.rarityLabels);
        const def: UpgradeCardDef = {
            id: 'WP-' + weapon.id,
            name: weapon.name,
            pool: 'weapon',
            damage: false,
            desc: '获得武器',
            values: { fan: 0, liang: 0, qi: 0 },
            effect: 'grantWeapon',
        };
        return {
            kind: 'weapon',
            def,
            rarity,
            value: 0,
            rarityText: tag,
            title: weapon.name,
            desc: `武器卡 · ${tag}品 · 加入装备/背包`,
            weapon,
        };
    }

    private static rollRarity(cfg: UpgradeCardsFile): UpgradeRarity {
        const w = cfg.rarityWeights;
        const r = Math.random();
        if (r < w.fan) return 'fan';
        if (r < w.fan + w.liang) return 'liang';
        return 'qi';
    }

    private static toStatRolled(
        def: UpgradeCardDef,
        rarity: UpgradeRarity,
        cfg: UpgradeCardsFile,
    ): RolledUpgradeCard {
        const value = def.values[rarity];
        const tag = cfg.rarityLabels[rarity] ?? rarity;
        const shown =
            def.effect.includes('Pct') || def.effect.includes('pct')
                ? `${def.desc} +${Math.round(value * 100)}%`
                : `${def.desc} +${value}`;
        return {
            kind: 'stat',
            def,
            rarity,
            value,
            rarityText: tag,
            title: def.name,
            desc: shown,
        };
    }
}
