import type { HeroConfig } from '../data/ConfigTypes';
import { QiLogic } from '../logic/QiLogic';

/**
 * 局内英雄运行时状态（内存数据，不是组件）。
 * 数值上限来自配置；当前值由逻辑修改。
 */
export class HeroRuntimeState {
    readonly config: HeroConfig;
    hp: number;
    qi: number;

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

    /** 受到伤害；死亡返回 true */
    takeDamage(amount: number): boolean {
        if (amount <= 0 || this.hp <= 0) {
            return this.hp <= 0;
        }
        this.hp = Math.max(0, this.hp - amount);
        this.onHurt();
        return this.hp <= 0;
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
