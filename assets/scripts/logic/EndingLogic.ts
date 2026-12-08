import type { GameConstConfig } from '../data/ConfigTypes';

/** 终局种类 */
export type EndingKind = 'true' | 'loop';

/**
 * 终局判定纯逻辑。
 * 真结局：图鉴圣物集齐；否则轮回（假结局路径）。
 */
export class EndingLogic {
    /**
     * @param unlockedRelicCount 图鉴中已解锁圣物数量（跨局）
     * @param gameConst 全局常量（含集齐阈值）
     */
    static resolve(unlockedRelicCount: number, gameConst: GameConstConfig): EndingKind {
        if (unlockedRelicCount >= gameConst.relicCodexCountForTrueEnding) {
            return 'true';
        }
        return 'loop';
    }

    /** 该关 Boss 是否掉圣物（数值来自配置表） */
    static bossDropsRelic(stageIndex: number, gameConst: GameConstConfig): boolean {
        if (!gameConst.relicDropFinalBoss && stageIndex === 5) {
            return false;
        }
        return gameConst.relicDropBossStages.indexOf(stageIndex) >= 0;
    }
}
