import {
    _decorator,
    Color,
    Component,
    Label,
    Node,
    Sprite,
    UITransform,
    Vec3,
} from 'cc';
import type { UpgradeRarity } from '../data/ConfigTypes';
import { WeaponCatalog, type WeaponDef } from '../data/WeaponCatalog';
import { resolveActorBodyCenterWorld } from '../view/combat/actorBodyCenter';
import { EnemyView } from '../view/combat/EnemyView';

const { ccclass, property } = _decorator;

const UNIT_TO_PX = 100;
/** 装备上限；5 把时均分周身正好一圈 */
const MAX_ORBIT = 5;

const QUALITY_DMG: Record<UpgradeRarity, number> = {
    fan: 1.0,
    liang: 1.25,
    qi: 1.55,
};

export interface StarterWeaponStats {
    displayName: string;
    rangeUnits: number;
    cooldown: number;
    damageCoeff: number;
    color: Color;
    shortName: string;
    weaponId?: string;
}

export interface OrbitWeaponSpec {
    def: WeaponDef;
    quality?: UpgradeRarity;
}

function statsFromDef(def: WeaponDef): StarterWeaponStats {
    return {
        displayName: def.name,
        shortName: def.shortName,
        rangeUnits: def.rangeUnits,
        cooldown: def.cooldown,
        damageCoeff: def.damageCoeff,
        color: new Color(def.color[0], def.color[1], def.color[2], 255),
        weaponId: def.id,
    };
}

interface OrbitSlot {
    stats: StarterWeaponStats;
    quality: UpgradeRarity;
    node: Node;
    sprite: Sprite | null;
    label: Label | null;
    cd: number;
    cdTotal: number;
}

interface Projectile {
    node: Node;
    vx: number;
    vy: number;
    life: number;
    hit: boolean;
    spin: number;
    damage: number;
}

/**
 * 环绕武器始终留在身边自转；装备最多 5 把，均分周身互不重叠。
 * 各自独立 CD；敌入范围则复制子弹射向该武器索敌目标。
 */
@ccclass('WeaponOrbitAttack')
export class WeaponOrbitAttack extends Component {
    @property(Node)
    heroNode: Node | null = null;

    @property(Node)
    enemyRoot: Node | null = null;

    @property(Node)
    visualParent: Node | null = null;

    @property
    baseDamage = 12;

    @property
    orbitRadius = 78;

    @property
    orbitSpeedDeg = 150;

    @property
    flySpeed = 820;

    /** 武器自身旋转速度（度/秒） */
    @property
    selfSpinDeg = 360;

    @property
    projectileLife = 1.4;

    private readonly _slots: OrbitSlot[] = [];
    private _angle = 0;
    private _spin = 0;
    private readonly _projectiles: Projectile[] = [];
    private readonly _tmp = new Vec3();
    private readonly _world = new Vec3();
    private readonly _local = new Vec3();
    private _onHit: ((damage: number, worldX: number, worldY: number) => void) | null = null;
    private _spriteFrameSrc: Sprite | null = null;
    private _damageBonusPct = 0;
    private _attackSpeedPct = 0;
    private _orbitRoot: Node | null = null;

    /**
     * 初始化回调 / 贴图源；可选传入开局单把或列表。
     * 多武器请随后调用 setEquippedWeapons。
     */
    public configure(
        heroId: string,
        onHit?: (damage: number, worldX: number, worldY: number) => void,
        spriteSrc?: Sprite | null,
        weapon?: WeaponDef | null,
    ): void {
        if (onHit) {
            this._onHit = onHit;
        }
        if (spriteSrc) {
            this._spriteFrameSrc = spriteSrc;
        }
        if (weapon) {
            this.setEquippedWeapons([{ def: weapon, quality: 'fan' }]);
        } else if (this._slots.length === 0) {
            this.setEquippedWeapons([{ def: WeaponCatalog.pickRandom(heroId), quality: 'fan' }]);
        }
    }

    /** 按装备栏同步环绕武器（最多 5；均分 360°） */
    public setEquippedWeapons(specs: OrbitWeaponSpec[]): void {
        const list = specs.slice(0, MAX_ORBIT).filter((s) => !!s?.def);
        this.clearProjectiles();
        this.ensureOrbitRoot();
        // 尽量复用节点，避免闪烁
        while (this._slots.length > list.length) {
            const dead = this._slots.pop()!;
            if (dead.node?.isValid) dead.node.destroy();
        }
        for (let i = 0; i < list.length; i++) {
            const spec = list[i];
            const stats = statsFromDef(spec.def);
            const quality = spec.quality ?? 'fan';
            let slot = this._slots[i];
            if (!slot) {
                const node = this.createWeaponNode(`OrbitWeapon_${i}`, this._orbitRoot!);
                slot = {
                    stats,
                    quality,
                    node,
                    sprite: node.getComponent(Sprite),
                    label: node.getChildByName('Tag')?.getComponent(Label) ?? null,
                    cd: 0.15,
                    cdTotal: 0.15,
                };
                this._slots.push(slot);
            } else {
                slot.stats = stats;
                slot.quality = quality;
                slot.cd = Math.min(slot.cd, this.cooldownSeconds(stats));
            }
            this.applySlotLook(slot);
        }
        this.syncAllOrbitPositions();
    }

    public get equippedCount(): number {
        return this._slots.length;
    }

    /** 当前主武器 id（开局同步背包用） */
    public get currentWeaponId(): string {
        return this._slots[0]?.stats.weaponId ?? '';
    }

    public get displayName(): string {
        return this._slots[0]?.stats.displayName ?? '';
    }

    public get shortName(): string {
        return this._slots[0]?.stats.shortName ?? '';
    }

    public get weaponColor(): Color {
        return this._slots[0]?.stats.color ?? new Color(255, 200, 60, 255);
    }

    /** CD 槽：取各枪最长剩余进度（有任一在 CD 即显示） */
    public getCdProgress(): number {
        let best = 0;
        for (const s of this._slots) {
            if (s.cdTotal <= 0) continue;
            best = Math.max(best, Math.max(0, Math.min(1, s.cd / s.cdTotal)));
        }
        return best;
    }

    public getCdRemaining(): number {
        let best = 0;
        for (const s of this._slots) {
            best = Math.max(best, s.cd);
        }
        return best;
    }

    public isOnCooldown(): boolean {
        return this.getCdRemaining() > 0.02;
    }

    onLoad(): void {
        this.ensureOrbitRoot();
    }

    onDestroy(): void {
        this.clearProjectiles();
        this.clearSlots();
        if (this._orbitRoot?.isValid) {
            this._orbitRoot.destroy();
        }
        this._orbitRoot = null;
    }

    private resolveParent(): Node | null {
        if (this.visualParent?.isValid) {
            return this.visualParent;
        }
        return this.heroNode?.parent ?? null;
    }

    /** 调试绘制：取已装备中最远攻击半径 */
    public getAttackRangePx(): number {
        let best = 0;
        for (const s of this._slots) {
            best = Math.max(best, s.stats.rangeUnits * UNIT_TO_PX);
        }
        return best > 0 ? best : 2.2 * UNIT_TO_PX;
    }

    private heroCenterLocal(out: Vec3): void {
        out.set(0, 0, 0);
        if (!this.heroNode?.isValid) {
            return;
        }
        resolveActorBodyCenterWorld(this.heroNode, this._world);
        this.heroNode.inverseTransformPoint(out, this._world);
    }

    private clearProjectiles(): void {
        for (const p of this._projectiles) {
            if (p.node?.isValid) p.node.destroy();
        }
        this._projectiles.length = 0;
    }

    private clearSlots(): void {
        for (const s of this._slots) {
            if (s.node?.isValid) s.node.destroy();
        }
        this._slots.length = 0;
    }

    private ensureOrbitRoot(): void {
        if (!this.heroNode?.isValid) {
            return;
        }
        if (this._orbitRoot?.isValid) {
            if (this._orbitRoot.parent !== this.heroNode) {
                this._orbitRoot.setParent(this.heroNode);
            }
            return;
        }
        const root = new Node('OrbitWeapons');
        root.layer = this.heroNode.layer;
        this.heroNode.addChild(root);
        this._orbitRoot = root;
    }

    private createWeaponNode(name: string, parent: Node): Node {
        const n = new Node(name);
        n.layer = parent.layer;
        n.addComponent(UITransform).setContentSize(44, 44);
        const sp = n.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        const src =
            this._spriteFrameSrc ??
            this.heroNode?.getComponent(Sprite) ??
            parent.getComponentInChildren(Sprite);
        if (src?.spriteFrame) {
            sp.spriteFrame = src.spriteFrame;
        }
        sp.color = Color.WHITE;

        const tag = new Node('Tag');
        tag.layer = n.layer;
        tag.addComponent(UITransform).setContentSize(40, 28);
        const lab = tag.addComponent(Label);
        lab.string = '';
        lab.fontSize = 20;
        lab.lineHeight = 26;
        lab.color = Color.BLACK;
        n.addChild(tag);
        parent.addChild(n);
        return n;
    }

    private applySlotLook(slot: OrbitSlot): void {
        if (slot.sprite) {
            slot.sprite.color = slot.stats.color;
        }
        if (slot.label) {
            slot.label.string = slot.stats.shortName;
        }
    }

    /** n 把武器均分 360°，保证不重叠；5 把正好覆盖周身 */
    private slotBaseAngle(index: number): number {
        const n = Math.max(1, this._slots.length);
        return (360 / n) * index;
    }

    private syncAllOrbitPositions(): void {
        if (!this.heroNode?.isValid || !this._orbitRoot?.isValid) return;
        if (this._orbitRoot.parent !== this.heroNode) {
            this._orbitRoot.setParent(this.heroNode);
        }
        this.heroCenterLocal(this._local);
        this._orbitRoot.setPosition(this._local.x, this._local.y, 0);

        for (let i = 0; i < this._slots.length; i++) {
            const slot = this._slots[i];
            if (!slot.node?.isValid) continue;
            const ang = this._angle + this.slotBaseAngle(i);
            const rad = (ang * Math.PI) / 180;
            slot.node.setPosition(
                Math.cos(rad) * this.orbitRadius,
                Math.sin(rad) * this.orbitRadius,
                0,
            );
            slot.node.setRotationFromEuler(0, 0, this._spin);
        }
    }

    update(dt: number): void {
        if (!this.heroNode?.isValid) {
            return;
        }
        this.ensureOrbitRoot();
        this._angle += this.orbitSpeedDeg * dt;
        this._spin = (this._spin + this.selfSpinDeg * dt) % 360;
        this.syncAllOrbitPositions();

        for (const slot of this._slots) {
            slot.cd = Math.max(0, slot.cd - dt);
            if (slot.cd <= 0) {
                this.tryFireFromSlot(slot);
            }
        }
        this.updateProjectiles(dt);
    }

    public applyUpgradeMods(damagePct: number, attackSpeedPct: number): void {
        this._damageBonusPct = Math.max(0, damagePct);
        this._attackSpeedPct = Math.max(0, attackSpeedPct);
    }

    private damageAmount(slot: OrbitSlot): number {
        const q = QUALITY_DMG[slot.quality] ?? 1;
        return Math.round(
            this.baseDamage * slot.stats.damageCoeff * q * (1 + this._damageBonusPct),
        );
    }

    private cooldownSeconds(stats: StarterWeaponStats): number {
        const spd = 1 + this._attackSpeedPct;
        return stats.cooldown / Math.max(0.25, spd);
    }

    private tryFireFromSlot(slot: OrbitSlot): void {
        if (!slot.node?.isValid) return;
        const rangePx = slot.stats.rangeUnits * UNIT_TO_PX;
        const enemy = this.findNearestEnemy(rangePx);
        if (!enemy) {
            return;
        }
        const parent = this.resolveParent();
        if (!parent) {
            return;
        }

        const projNode = this.createWeaponNode('WeaponProjectile', parent);
        const projSp = projNode.getComponent(Sprite);
        if (projSp) projSp.color = slot.stats.color;
        const projLab = projNode.getChildByName('Tag')?.getComponent(Label);
        if (projLab) projLab.string = slot.stats.shortName;

        slot.node.getWorldPosition(this._world);
        parent.inverseTransformPoint(this._tmp, this._world);
        projNode.setPosition(this._tmp);
        projNode.setRotationFromEuler(0, 0, this._spin);

        enemy.node.getWorldPosition(this._world);
        parent.inverseTransformPoint(this._local, this._world);
        let dx = this._local.x - this._tmp.x;
        let dy = this._local.y - this._tmp.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        dx /= len;
        dy /= len;

        this._projectiles.push({
            node: projNode,
            vx: dx * this.flySpeed,
            vy: dy * this.flySpeed,
            life: this.projectileLife,
            hit: false,
            spin: this._spin,
            damage: this.damageAmount(slot),
        });
        slot.cdTotal = this.cooldownSeconds(slot.stats);
        slot.cd = slot.cdTotal;
    }

    private findNearestEnemy(rangePx: number): EnemyView | null {
        if (!this.enemyRoot || !this.heroNode) {
            return null;
        }
        resolveActorBodyCenterWorld(this.heroNode, this._world);
        let best: EnemyView | null = null;
        let bestD = rangePx * rangePx;
        for (const child of this.enemyRoot.children) {
            const e = child.getComponent(EnemyView);
            if (!e?.alive) continue;
            resolveActorBodyCenterWorld(child, this._tmp);
            const d =
                (this._tmp.x - this._world.x) ** 2 + (this._tmp.y - this._world.y) ** 2;
            if (d <= bestD) {
                bestD = d;
                best = e;
            }
        }
        return best;
    }

    private updateProjectiles(dt: number): void {
        const parent = this.resolveParent();
        if (!parent) {
            return;
        }
        for (let i = this._projectiles.length - 1; i >= 0; i--) {
            const p = this._projectiles[i];
            if (!p.node?.isValid) {
                this._projectiles.splice(i, 1);
                continue;
            }
            p.life -= dt;
            p.spin = (p.spin + this.selfSpinDeg * 1.6 * dt) % 360;
            p.node.getPosition(this._tmp);
            this._tmp.x += p.vx * dt;
            this._tmp.y += p.vy * dt;
            p.node.setPosition(this._tmp);
            p.node.setRotationFromEuler(0, 0, p.spin);

            if (!p.hit && this.enemyRoot) {
                for (const child of this.enemyRoot.children) {
                    const e = child.getComponent(EnemyView);
                    if (!e?.alive) continue;
                    child.getWorldPosition(this._world);
                    parent.inverseTransformPoint(this._local, this._world);
                    const dx = this._local.x - this._tmp.x;
                    const dy = this._local.y - this._tmp.y;
                    if (dx * dx + dy * dy <= 42 * 42) {
                        p.hit = true;
                        child.getWorldPosition(this._world);
                        const wx = this._world.x;
                        const wy = this._world.y;
                        e.takeDamage(p.damage);
                        this._onHit?.(p.damage, wx, wy);
                        break;
                    }
                }
            }

            const out =
                Math.abs(this._tmp.x) > 720 ||
                Math.abs(this._tmp.y) > 420 ||
                p.life <= 0 ||
                p.hit;
            if (out) {
                p.node.destroy();
                this._projectiles.splice(i, 1);
            }
        }
    }
}
