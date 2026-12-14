/**
 * 局内背包纯逻辑（draft-backpack.md）。
 * 装备栏最多 5；背包格 20；只存武器。
 */

export interface BackpackWeaponItem {
    id: string;
    displayName: string;
    quality: 'fan' | 'liang' | 'qi';
}

export class BackpackLogic {
    readonly equip: (BackpackWeaponItem | null)[] = [null, null, null, null, null];
    readonly bag: (BackpackWeaponItem | null)[] = [];

    constructor(capacity = 20, equipSlots = 5) {
        this.equip.length = 0;
        for (let i = 0; i < equipSlots; i++) this.equip.push(null);
        this.bag.length = 0;
        for (let i = 0; i < capacity; i++) this.bag.push(null);
    }

    /** 开局装备一把武器到第一个空装备栏 */
    equipStarter(item: BackpackWeaponItem): boolean {
        for (let i = 0; i < this.equip.length; i++) {
            if (!this.equip[i]) {
                this.equip[i] = item;
                return true;
            }
        }
        return this.tryAddToBag(item);
    }

    tryAddToBag(item: BackpackWeaponItem): boolean {
        for (let i = 0; i < this.bag.length; i++) {
            if (!this.bag[i]) {
                this.bag[i] = item;
                return true;
            }
        }
        return false;
    }

    get equippedCount(): number {
        return this.equip.filter((x) => !!x).length;
    }

    /** 当前已装备武器列表（按栏位顺序，跳过空槽） */
    equippedWeapons(): BackpackWeaponItem[] {
        const out: BackpackWeaponItem[] = [];
        for (const it of this.equip) {
            if (it) out.push(it);
        }
        return out;
    }

    get bagUsed(): number {
        return this.bag.filter((x) => !!x).length;
    }

    /** 装备+背包中出现过的武器类型 id（用于类型上限 5） */
    ownedWeaponTypeIds(): string[] {
        const ids = new Set<string>();
        for (const it of this.equip) {
            if (it) ids.add(it.id);
        }
        for (const it of this.bag) {
            if (it) ids.add(it.id);
        }
        return [...ids];
    }

    /**
     * 获得武器：装备栏未满则直接装备；已满则进背包。
     * 装备+背包皆满返回 full（draft-backpack：不再接受新武器）。
     */
    tryAcquire(item: BackpackWeaponItem): { ok: boolean; where: 'equip' | 'bag' | 'full' } {
        for (let i = 0; i < this.equip.length; i++) {
            if (!this.equip[i]) {
                this.equip[i] = item;
                return { ok: true, where: 'equip' };
            }
        }
        if (this.tryAddToBag(item)) {
            return { ok: true, where: 'bag' };
        }
        return { ok: false, where: 'full' };
    }
}
