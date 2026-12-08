import type { HeroConfig } from '../data/ConfigTypes';

/**
 * 续气相关纯逻辑。
 * 不依赖节点与 UI，便于单测与调数值。
 */
export class QiLogic {
    /**
     * 根据事件类型计算应增加的续气。
     * @param hero 英雄配置（含 qiOnHit 等数值）
     * @param reason 获气来源
     */
    static gainAmount(hero: HeroConfig, reason: 'hit' | 'kill' | 'hurt'): number {
        switch (reason) {
            case 'hit':
                return hero.qiOnHit;
            case 'kill':
                return hero.qiOnKill;
            case 'hurt':
                return hero.qiOnHurt;
            default:
                return 0;
        }
    }

    /**
     * 叠加续气并钳制在 [0, qiMax]。
     */
    static addQi(current: number, delta: number, qiMax: number): number {
        const next = current + delta;
        if (next < 0) {
            return 0;
        }
        if (next > qiMax) {
            return qiMax;
        }
        return next;
    }

    /** 是否已蓄满，可放攻击技能 */
    static canCastAttackSkill(current: number, qiMax: number): boolean {
        return current >= qiMax;
    }
}
