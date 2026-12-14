/** 房间门方向 */
export type DoorDir = 'left' | 'right' | 'up' | 'down';

/** 房间类型（draft-difficulty-rooms：距出生最远 = Boss） */
export type RoomKind = 'combat' | 'boss';

export interface FloorRoom {
    id: number;
    x: number;
    y: number;
    /** 该方向是否有邻房 */
    links: Partial<Record<DoorDir, string>>;
    cleared: boolean;
    visited: boolean;
    kind: RoomKind;
}

function keyOf(x: number, y: number): string {
    return `${x},${y}`;
}

const DIR_DELTA: Record<DoorDir, { x: number; y: number }> = {
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
    up: { x: 0, y: 1 },
    down: { x: 0, y: -1 },
};

const OPPOSITE: Record<DoorDir, DoorDir> = {
    left: 'right',
    right: 'left',
    up: 'down',
    down: 'up',
};

/**
 * 本关房间图：只在真正有邻房的方向留门。
 */
export class FloorMap {
    readonly rooms = new Map<string, FloorRoom>();
    currentKey = '0,0';
    readonly roomTotal: number;

    private constructor(roomTotal: number) {
        this.roomTotal = roomTotal;
    }

    static generate(roomTotal = 6): FloorMap {
        const map = new FloorMap(roomTotal);
        const start: FloorRoom = {
            id: 0,
            x: 0,
            y: 0,
            links: {},
            cleared: false,
            visited: true,
            kind: 'combat',
        };
        map.rooms.set(keyOf(0, 0), start);
        map.currentKey = keyOf(0, 0);

        const dirs: DoorDir[] = ['left', 'right', 'up', 'down'];
        let guard = 0;
        while (map.rooms.size < roomTotal && guard < 200) {
            guard += 1;
            const existing = Array.from(map.rooms.values());
            const base = existing[Math.floor(Math.random() * existing.length)];
            // 打乱方向
            for (let i = dirs.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
            }
            let placed = false;
            for (const dir of dirs) {
                const nx = base.x + DIR_DELTA[dir].x;
                const ny = base.y + DIR_DELTA[dir].y;
                const nk = keyOf(nx, ny);
                if (map.rooms.has(nk)) {
                    continue;
                }
                const room: FloorRoom = {
                    id: map.rooms.size,
                    x: nx,
                    y: ny,
                    links: {},
                    cleared: false,
                    visited: false,
                    kind: 'combat',
                };
                map.rooms.set(nk, room);
                base.links[dir] = nk;
                room.links[OPPOSITE[dir]] = keyOf(base.x, base.y);
                placed = true;
                break;
            }
            if (!placed) {
                // 尝试给已有房间补连（偶发死角）
                continue;
            }
        }
        // 距出生曼哈顿距离最远的一房标为 Boss（并列取 id 最大）
        let best: FloorRoom | null = null;
        let bestScore = -1;
        for (const r of map.rooms.values()) {
            if (r.id === 0) continue;
            const score = Math.abs(r.x) + Math.abs(r.y);
            if (score > bestScore || (score === bestScore && (!best || r.id > best.id))) {
                bestScore = score;
                best = r;
            }
        }
        if (best) {
            best.kind = 'boss';
        } else if (map.rooms.size > 1) {
            // 保底：非出生房里 id 最大者
            let fallback: FloorRoom | null = null;
            for (const r of map.rooms.values()) {
                if (r.id === 0) continue;
                if (!fallback || r.id > fallback.id) fallback = r;
            }
            if (fallback) fallback.kind = 'boss';
        }
        return map;
    }

    /** 当前是否 Boss 房 */
    isCurrentBoss(): boolean {
        return this.current.kind === 'boss';
    }

    get current(): FloorRoom {
        return this.rooms.get(this.currentKey)!;
    }

    /** 某方向邻房是否 Boss（用于门上特殊标记） */
    isNeighborBoss(dir: DoorDir): boolean {
        const key = this.current.links[dir];
        if (!key) return false;
        return this.rooms.get(key)?.kind === 'boss';
    }

    /** 当前房可显示的门方向（必须有邻房） */
    doorDirs(): DoorDir[] {
        return Object.keys(this.current.links) as DoorDir[];
    }

    clearedCount(): number {
        let n = 0;
        for (const r of this.rooms.values()) {
            if (r.cleared) n += 1;
        }
        return n;
    }

    markCurrentCleared(): void {
        this.current.cleared = true;
    }

    /** 朝某方向进入邻房；成功返回邻房，失败 null */
    move(dir: DoorDir): FloorRoom | null {
        const nextKey = this.current.links[dir];
        if (!nextKey) {
            return null;
        }
        const next = this.rooms.get(nextKey);
        if (!next) {
            return null;
        }
        this.currentKey = nextKey;
        next.visited = true;
        return next;
    }

    allCleared(): boolean {
        return this.clearedCount() >= this.roomTotal;
    }
}
