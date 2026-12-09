import { FloorMap } from './FloorMap';
import type { DoorDir } from './FloorMap';

export type { DoorDir };

/**
 * 本局会话（内存单例）：选角、关卡进度、本局魂等跨场景数据。
 */
export class RunSession {
    private static _selectedHeroId = 'zheng_hang';
    private static _stage = 1;
    private static _roomTotal = 6;
    private static _souls = 0;
    private static _gold = 0;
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

    /** 进度：已访问房间序号（1-based） */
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
        RunSession._spawnSide = null;
        RunSession._floor = FloorMap.generate(RunSession._roomTotal);
    }

    static ensureFloor(): FloorMap {
        return RunSession.floor;
    }

    static addSouls(n: number): void {
        RunSession._souls += n;
    }

    /** 朝有邻房的方向移动；本关全清后再出门则进下一关 */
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

    static reset(): void {
        RunSession._selectedHeroId = 'zheng_hang';
        RunSession._stage = 1;
        RunSession._souls = 0;
        RunSession._gold = 0;
        RunSession._spawnSide = null;
        RunSession._floor = null;
    }
}
