import type { HeroConfig } from '../data/ConfigTypes';
import { QiLogic } from '../logic/QiLogic';
import type { RunUpgradeMods } from '../logic/UpgradePickLogic';

export type DefendSkillKind = 'iron_wall' | 'shadow_step' | 'qi_shield';

export interface DefendActivateResult {
    ok: boolean;
    name: string;
    kind: DefendSkillKind;
    /** CD 未好时剩余秒数 */
    cdLeft: number;
}

export interface IncomingDamageResult {
    /** 实际扣血 */
    taken: number;
    /** 铁壁反弹伤害 */
    reflect: number;
    dead: boolean;
}

/**
 * 局内英雄运行时状态（内存数据，不是组件）。
 * 数值上限来自配置；当前值由逻辑修改。
 */
export class HeroRuntimeState {
    readonly config: HeroConfig;
    hp: number;
    qi: number;
    /** 含升级卡加成后的最大生命 */
    maxHp: number;

    private _defendCd = 0;
    private _ironWallLeft = 0;
    private _qiShield = 0;
    private _qiShieldLeft = 0;
    private _invincibleLeft = 0;
    private _mods: RunUpgradeMods | null = null;

    constructor(config: HeroConfig) {
        this.config = config;
        this.maxHp = config.maxHp;
        this.hp = config.maxHp;
        this.qi = 0;
    }

    /** 绑定升级加成；选卡后调用 syncFromMods */
    bindMods(mods: RunUpgradeMods): void {
        this._mods = mods;
        this.syncFromMods();
    }

    /** 最大生命等随选卡刷新；生命按增量抬高 */
    syncFromMods(): void {
        const bonus = this._mods?.maxHpFlat ?? 0;
        const nextMax = this.config.maxHp + bonus;
        const delta = nextMax - this.maxHp;
        this.maxHp = nextMax;
        if (delta > 0) {
            this.hp = Math.min(this.maxHp, this.hp + delta);
        } else if (this.hp > this.maxHp) {
            this.hp = this.maxHp;
        }
    }

    private qiMult(): number {
        return 1 + (this._mods?.qiGainPct ?? 0);
    }

    private gain(reason: 'hit' | 'kill' | 'hurt'): number {
        return Math.round(QiLogic.gainAmount(this.config, reason) * this.qiMult());
    }

    /** 武器命中获气 */
    onWeaponHit(): void {
        this.qi = QiLogic.addQi(this.qi, this.gain('hit'), this.config.qiMax);
    }

    /** 击杀获气 */
    onKill(): void {
        this.qi = QiLogic.addQi(this.qi, this.gain('kill'), this.config.qiMax);
    }

    /** 受击获气 */
    onHurt(): void {
        this.qi = QiLogic.addQi(this.qi, this.gain('hurt'), this.config.qiMax);
    }

    tick(dt: number): void {
        if (dt <= 0) return;
        this._defendCd = Math.max(0, this._defendCd - dt);
        this._ironWallLeft = Math.max(0, this._ironWallLeft - dt);
        this._qiShieldLeft = Math.max(0, this._qiShieldLeft - dt);
        if (this._qiShieldLeft <= 0) {
            this._qiShield = 0;
        }
        this._invincibleLeft = Math.max(0, this._invincibleLeft - dt);
    }

    get defendCdLeft(): number {
        return this._defendCd;
    }

    get isInvincible(): boolean {
        return this._invincibleLeft > 0;
    }

    /** 冲锋/影遁等短时无敌 */
    grantInvincible(seconds: number): void {
        this._invincibleLeft = Math.max(this._invincibleLeft, Math.max(0, seconds));
    }

    private extra(key: string): number {
        return this._mods?.extras[key] ?? 0;
    }

    /**
     * 按角色开启防御技（draft-numbers.md MVP）。
     * 郑夯铁壁 / 苏墨影遁 / 顾无妄气盾。
     */
    activateDefend(heroId: string): DefendActivateResult {
        if (this._defendCd > 0) {
            return {
                ok: false,
                name: '',
                kind: 'iron_wall',
                cdLeft: this._defendCd,
            };
        }
        if (heroId === 'su_mo') {
            const cdCut = this.extra('shadowCdReducePct');
            this._defendCd = Math.max(2, 8 * (1 - cdCut));
            this._invincibleLeft = Math.max(this._invincibleLeft, 0.3);
            return { ok: true, name: '影遁', kind: 'shadow_step', cdLeft: 0 };
        }
        if (heroId === 'gu_wu_wang') {
            this._defendCd = 12;
            this._qiShield = 18 + this.extra('qiShieldFlat');
            this._qiShieldLeft = 6;
            return { ok: true, name: '气盾', kind: 'qi_shield', cdLeft: 0 };
        }
        // 默认郑夯 · 铁壁
        this._defendCd = 10;
        this._ironWallLeft = 3 + this.extra('ironWallDuration');
        return { ok: true, name: '铁壁', kind: 'iron_wall', cdLeft: 0 };
    }

    /** 影遁距离倍率（含升级） */
    get shadowDistMult(): number {
        return 1 + this.extra('shadowDistPct');
    }

    /**
     * 结算来伤：无敌 → 常驻减伤 → 气盾 → 铁壁 → 扣血。
     */
    applyIncomingDamage(amount: number): IncomingDamageResult {
        if (amount <= 0 || this.hp <= 0) {
            return { taken: 0, reflect: 0, dead: this.hp <= 0 };
        }
        if (this._invincibleLeft > 0) {
            return { taken: 0, reflect: 0, dead: false };
        }

        let dmg = amount;
        const flatDr = this._mods?.damageReducePct ?? 0;
        if (flatDr > 0) {
            dmg = Math.max(0, Math.round(dmg * (1 - flatDr)));
        }

        let reflect = 0;

        if (this._qiShield > 0 && this._qiShieldLeft > 0) {
            const absorbed = Math.min(this._qiShield, dmg);
            this._qiShield -= absorbed;
            dmg -= absorbed;
            if (this._qiShield <= 0) {
                this._qiShield = 0;
                this._qiShieldLeft = 0;
            }
        }

        if (dmg > 0 && this._ironWallLeft > 0) {
            const reduce = 0.35 + this.extra('ironWallReducePct');
            const refPct = 0.2 + this.extra('ironWallReflectPct');
            reflect = Math.round(dmg * refPct);
            dmg = Math.max(0, Math.round(dmg * (1 - Math.min(0.8, reduce))));
        }

        if (dmg <= 0) {
            this.onHurt();
            return { taken: 0, reflect, dead: false };
        }

        this.hp = Math.max(0, this.hp - dmg);
        this.onHurt();
        return { taken: dmg, reflect, dead: this.hp <= 0 };
    }

    /** @deprecated 兼容旧调用；新逻辑请用 applyIncomingDamage */
    takeDamage(amount: number): boolean {
        return this.applyIncomingDamage(amount).dead;
    }

    /** 释放攻击技能后清空续气 */
    consumeQiForAttackSkill(): boolean {
        if (!QiLogic.canCastAttackSkill(this.qi, this.config.qiMax)) {
            return false;
        }
        this.qi = 0;
        return true;
    }
}
