import { FloorMap } from './FloorMap';
import type { DoorDir } from './FloorMap';

export type { DoorDir };

/** 升到下级所需经验（设计文档 MVP） */
const EXP_TO_NEXT = [20, 35, 55, 80, 110, 145, 185, 230, 280];

/**
 * 本局会话（内存单例）：选角、关卡进度、金币/经验/魂等跨场景数据。
 */
export class RunSession {
    private static _selectedHeroId = 'zheng_hang';
    private static _stage = 1;
    private static _roomTotal = 6;
    private static _souls = 0;
    private static _gold = 0;
    private static _level = 1;
    private static _exp = 0;
    private static _spawnSide: DoorDir | null = null;
    private static _floor: FloorMap | null = null;

    static get selectedHeroId(): string {
        return RunSession._selectedHeroId;
    }

    static set selectedHeroId(id: string) {
        RunSession._selectedHeroId = id;
    }

    static get stage(): number {
        return RunSession._stage;
    }

    static get roomIndex(): number {
        const floor = RunSession._floor;
        if (!floor) return 1;
        let visited = 0;
        for (const r of floor.rooms.values()) {
            if (r.visited) visited += 1;
        }
        return Math.max(1, visited);
    }

    static get roomTotal(): number {
        return RunSession._roomTotal;
    }

    static get souls(): number {
        return RunSession._souls;
    }

    static get gold(): number {
        return RunSession._gold;
    }

    static get level(): number {
        return RunSession._level;
    }

    static get exp(): number {
        return RunSession._exp;
    }

    static get expToNext(): number {
        const idx = Math.min(EXP_TO_NEXT.length - 1, Math.max(0, RunSession._level - 1));
        if (RunSession._level > EXP_TO_NEXT.length) {
            return 280 + (RunSession._level - 10) * 70;
        }
        return EXP_TO_NEXT[idx] ?? 20;
    }

    /** 0~1 当前级经验进度 */
    static get expProgress(): number {
        const need = RunSession.expToNext;
        if (need <= 0) return 0;
        return Math.max(0, Math.min(1, RunSession._exp / need));
    }

    static get spawnSide(): DoorDir | null {
        return RunSession._spawnSide;
    }

    static set spawnSide(side: DoorDir | null) {
        RunSession._spawnSide = side;
    }

    static get floor(): FloorMap {
        if (!RunSession._floor) {
            RunSession._floor = FloorMap.generate(RunSession._roomTotal);
        }
        return RunSession._floor;
    }

    static oppositeDoor(dir: DoorDir): DoorDir {
        const map: Record<DoorDir, DoorDir> = {
            left: 'right',
            right: 'left',
            up: 'down',
            down: 'up',
        };
        return map[dir];
    }

    static beginNewRun(heroId: string): void {
        RunSession._selectedHeroId = heroId;
        RunSession._stage = 1;
        RunSession._roomTotal = 6;
        RunSession._souls = 0;
        RunSession._gold = 0;
        RunSession._level = 1;
        RunSession._exp = 0;
        RunSession._spawnSide = null;
        RunSession._floor = FloorMap.generate(RunSession._roomTotal);
    }

    static ensureFloor(): FloorMap {
        return RunSession.floor;
    }

    static addSouls(n: number): void {
        RunSession._souls += Math.max(0, n);
    }

    static addGold(n: number): void {
        RunSession._gold += Math.max(0, n);
    }

    /** 增加经验；返回升了几级（draft-monsters.md 曲线） */
    static addExp(n: number): number {
        const gain = Math.round(Number(n));
        if (!Number.isFinite(gain) || gain <= 0) return 0;
        RunSession._exp += gain;
        let levels = 0;
        while (RunSession._exp >= RunSession.expToNext) {
            RunSession._exp -= RunSession.expToNext;
            RunSession._level += 1;
            levels += 1;
        }
        return levels;
    }

    static enterDoor(dir: DoorDir): {
        stage: number;
        roomIndex: number;
        stageCleared: boolean;
        moved: boolean;
    } {
        const floor = RunSession.ensureFloor();
        if (!floor.current.links[dir]) {
            return {
                stage: RunSession._stage,
                roomIndex: RunSession.roomIndex,
                stageCleared: false,
                moved: false,
            };
        }

        if (floor.allCleared()) {
            RunSession._stage += 1;
            RunSession._spawnSide = RunSession.oppositeDoor(dir);
            RunSession._floor = FloorMap.generate(RunSession._roomTotal);
            return {
                stage: RunSession._stage,
                roomIndex: 1,
                stageCleared: true,
                moved: true,
            };
        }

        RunSession._spawnSide = RunSession.oppositeDoor(dir);
        const next = floor.move(dir);
        return {
            stage: RunSession._stage,
            roomIndex: RunSession.roomIndex,
            stageCleared: false,
            moved: !!next,
        };
    }

    /** 整关清空后强制进入下一关（无可用门时的兜底） */
    static forceNextStage(spawnSide: DoorDir = 'left'): void {
        RunSession._stage += 1;
        RunSession._spawnSide = spawnSide;
        RunSession._floor = FloorMap.generate(RunSession._roomTotal);
    }

    static reset(): void {
        RunSession._selectedHeroId = 'zheng_hang';
        RunSession._stage = 1;
        RunSession._souls = 0;
        RunSession._gold = 0;
        RunSession._level = 1;
        RunSession._exp = 0;
        RunSession._spawnSide = null;
        RunSession._floor = null;
    }
}
