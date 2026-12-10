import type { UpgradeCardDef, UpgradeCardsFile, UpgradeRarity } from '../data/ConfigTypes';

/** 抽到的一张可选卡（含本次稀有度） */
export interface RolledUpgradeCard {
    def: UpgradeCardDef;
    rarity: UpgradeRarity;
    value: number;
    /** 展示用稀有度字 */
    rarityText: string;
    /** 卡名 */
    title: string;
    /** 效果简述 */
    desc: string;
}

/** 局内升级加成（由选卡累加；表现层读取） */
export interface RunUpgradeMods {
    weaponDamagePct: number;
    attackSpeedPct: number;
    maxHpFlat: number;
    damageReducePct: number;
    qiGainPct: number;
    goldDropPct: number;
    /** 专精等扩展字段，键为 effect 名 */
    extras: Record<string, number>;
    /** 卡 ID → 叠层（伤害类最多 3） */
    stacks: Record<string, number>;
}

const FALLBACK: UpgradeCardsFile = {
    specialtyWeight: 0.4,
    rarityWeights: { fan: 0.6, liang: 0.3, qi: 0.1 },
    rarityLabels: { fan: '凡', liang: '良', qi: '奇' },
    common: [
        {
            id: 'C-DMG',
            name: '锋刃',
            damage: true,
            desc: '武器伤害',
            values: { fan: 0.06, liang: 0.1, qi: 0.15 },
            effect: 'weaponDamagePct',
        },
        {
            id: 'C-HP',
            name: '固本',
            damage: false,
            desc: '最大生命',
            values: { fan: 4, liang: 7, qi: 11 },
            effect: 'maxHpFlat',
        },
        {
            id: 'C-QI',
            name: '吐纳',
            damage: false,
            desc: '获气效率',
            values: { fan: 0.08, liang: 0.12, qi: 0.18 },
            effect: 'qiGainPct',
        },
    ],
    specialty: {
        zheng_hang: [
            {
                id: 'W-TW-1',
                name: '厚壁',
                damage: false,
                desc: '铁壁减伤+',
                values: { fan: 0.05, liang: 0.08, qi: 0.1 },
                effect: 'ironWallReducePct',
            },
        ],
        su_mo: [
            {
                id: 'A-SH-1',
                name: '远影',
                damage: false,
                desc: '影遁距离+',
                values: { fan: 0.1, liang: 0.14, qi: 0.18 },
                effect: 'shadowDistPct',
            },
        ],
        gu_wu_wang: [
            {
                id: 'M-SH-1',
                name: '厚气',
                damage: false,
                desc: '气盾吸收+',
                values: { fan: 4, liang: 6, qi: 8 },
                effect: 'qiShieldFlat',
            },
        ],
    },
};

/**
 * 升级三选一纯逻辑（draft-upgrade-cards.md）。
 * 不碰节点，只负责抽卡与加成结算。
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

    static rollThree(
        heroId: string,
        mods: RunUpgradeMods,
        file: UpgradeCardsFile | null,
        damageCardMaxStacks = 3,
    ): RolledUpgradeCard[] {
        const cfg = file ?? FALLBACK;
        const out: RolledUpgradeCard[] = [];
        const used = new Set<string>();
        for (let i = 0; i < 3; i++) {
            const card = this.rollOne(heroId, mods, cfg, damageCardMaxStacks, used);
            if (card) {
                out.push(card);
                used.add(card.def.id + ':' + card.rarity);
            }
        }
        // 保底：不足 3 张时用公共卡填满
        while (out.length < 3) {
            const def = cfg.common[out.length % cfg.common.length];
            const rarity = this.rollRarity(cfg);
            out.push(this.toRolled(def, rarity, cfg));
        }
        return out;
    }

    static apply(card: RolledUpgradeCard, mods: RunUpgradeMods): void {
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
    ): RolledUpgradeCard | null {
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
        // 尽量避免同屏重复 ID
        const prefer = filtered.filter((d) => ![...used].some((u) => u.startsWith(d.id + ':')));
        const list = prefer.length > 0 ? prefer : filtered;
        const def = list[Math.floor(Math.random() * list.length)];
        const rarity = this.rollRarity(cfg);
        return this.toRolled(def, rarity, cfg);
    }

    private static rollRarity(cfg: UpgradeCardsFile): UpgradeRarity {
        const w = cfg.rarityWeights;
        const r = Math.random();
        if (r < w.fan) return 'fan';
        if (r < w.fan + w.liang) return 'liang';
        return 'qi';
    }

    private static toRolled(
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
            def,
            rarity,
            value,
            rarityText: tag,
            title: def.name,
            desc: shown,
        };
    }
}
