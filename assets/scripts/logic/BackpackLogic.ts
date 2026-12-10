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

    get bagUsed(): number {
        return this.bag.filter((x) => !!x).length;
    }
}
