/** 房间门方向 */
export type DoorDir = 'left' | 'right' | 'up' | 'down';

/**
 * 本局会话（内存单例）：选角、关卡进度、本局魂等跨场景数据。
 */
export class RunSession {
    private static _selectedHeroId = 'zheng_hang';
    private static _stage = 1;
    private static _roomIndex = 1;
    private static _roomTotal = 6;
    private static _souls = 0;
    private static _gold = 0;
    /** 进入本房时出生侧（对侧于上一房走出的门）；首房为 null */
    private static _spawnSide: DoorDir | null = null;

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
        return RunSession._roomIndex;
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

    static oppositeDoor(dir: DoorDir): DoorDir {
        const map: Record<DoorDir, DoorDir> = {
            left: 'right',
            right: 'left',
            up: 'down',
            down: 'up',
        };
        return map[dir];
    }

    /** 开新局时重置进度（保留图鉴/账户魂由存档层另管） */
    static beginNewRun(heroId: string): void {
        RunSession._selectedHeroId = heroId;
        RunSession._stage = 1;
        RunSession._roomIndex = 1;
        RunSession._roomTotal = 6;
        RunSession._souls = 0;
        RunSession._gold = 0;
        RunSession._spawnSide = null;
    }

    static addSouls(n: number): void {
        RunSession._souls += n;
    }

    /** 进入下一间房；若本关房尽则进下一关并重置房间计数 */
    static advanceRoom(): { stage: number; roomIndex: number; stageCleared: boolean } {
        if (RunSession._roomIndex >= RunSession._roomTotal) {
            RunSession._stage += 1;
            RunSession._roomIndex = 1;
            return {
                stage: RunSession._stage,
                roomIndex: RunSession._roomIndex,
                stageCleared: true,
            };
        }
        RunSession._roomIndex += 1;
        return {
            stage: RunSession._stage,
            roomIndex: RunSession._roomIndex,
            stageCleared: false,
        };
    }

    static reset(): void {
        RunSession._selectedHeroId = 'zheng_hang';
        RunSession._stage = 1;
        RunSession._roomIndex = 1;
        RunSession._souls = 0;
        RunSession._gold = 0;
        RunSession._spawnSide = null;
    }
}
