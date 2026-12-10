import type { HeroConfig } from '../data/ConfigTypes';
import { QiLogic } from '../logic/QiLogic';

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

    private _defendCd = 0;
    private _ironWallLeft = 0;
    private _qiShield = 0;
    private _qiShieldLeft = 0;
    private _invincibleLeft = 0;

    constructor(config: HeroConfig) {
        this.config = config;
        this.hp = config.maxHp;
        this.qi = 0;
    }

    /** 武器命中获气 */
    onWeaponHit(): void {
        const d = QiLogic.gainAmount(this.config, 'hit');
        this.qi = QiLogic.addQi(this.qi, d, this.config.qiMax);
    }

    /** 击杀获气 */
    onKill(): void {
        const d = QiLogic.gainAmount(this.config, 'kill');
        this.qi = QiLogic.addQi(this.qi, d, this.config.qiMax);
    }

    /** 受击获气 */
    onHurt(): void {
        const d = QiLogic.gainAmount(this.config, 'hurt');
        this.qi = QiLogic.addQi(this.qi, d, this.config.qiMax);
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
            this._defendCd = 8;
            this._invincibleLeft = Math.max(this._invincibleLeft, 0.3);
            return { ok: true, name: '影遁', kind: 'shadow_step', cdLeft: 0 };
        }
        if (heroId === 'gu_wu_wang') {
            this._defendCd = 12;
            this._qiShield = 18;
            this._qiShieldLeft = 6;
            return { ok: true, name: '气盾', kind: 'qi_shield', cdLeft: 0 };
        }
        // 默认郑夯 · 铁壁
        this._defendCd = 10;
        this._ironWallLeft = 3;
        return { ok: true, name: '铁壁', kind: 'iron_wall', cdLeft: 0 };
    }

    /**
     * 结算来伤：无敌 → 气盾吸收 → 铁壁减伤/反弹 → 扣血。
     */
    applyIncomingDamage(amount: number): IncomingDamageResult {
        if (amount <= 0 || this.hp <= 0) {
            return { taken: 0, reflect: 0, dead: this.hp <= 0 };
        }
        if (this._invincibleLeft > 0) {
            return { taken: 0, reflect: 0, dead: false };
        }

        let dmg = amount;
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
            reflect = Math.round(dmg * 0.2);
            dmg = Math.max(0, Math.round(dmg * (1 - 0.35)));
        }

        if (dmg <= 0) {
            // 被盾完全挡下也算一次受击获气（防碎伤刷气由数值侧再细化）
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
