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
import { WeaponCatalog, type WeaponDef } from '../data/WeaponCatalog';
import { resolveActorBodyCenterWorld } from '../view/combat/actorBodyCenter';
import { EnemyView } from '../view/combat/EnemyView';

const { ccclass, property } = _decorator;

const UNIT_TO_PX = 100;

export interface StarterWeaponStats {
    displayName: string;
    rangeUnits: number;
    cooldown: number;
    damageCoeff: number;
    color: Color;
    shortName: string;
    weaponId?: string;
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

interface Projectile {
    node: Node;
    vx: number;
    vy: number;
    life: number;
    hit: boolean;
    spin: number;
}

/**
 * 环绕武器始终留在身边自转；攻击时生成副本子弹射向敌人，命中或飞出后销毁。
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

    private _orbitNode: Node | null = null;
    private _label: Label | null = null;
    private _sprite: Sprite | null = null;
    private _stats: StarterWeaponStats = statsFromDef(WeaponCatalog.pickRandom('zheng_hang'));
    private _angle = 0;
    private _spin = 0;
    private _cd = 0.15;
    private _cdTotal = 0.15;
    private readonly _projectiles: Projectile[] = [];
    private readonly _tmp = new Vec3();
    private readonly _world = new Vec3();
    private readonly _local = new Vec3();
    private _onHit: ((damage: number, worldX: number, worldY: number) => void) | null = null;
    private _spriteFrameSrc: Sprite | null = null;
    /** 升级卡：武器伤害加成 */
    private _damageBonusPct = 0;
    /** 升级卡：攻速加成（缩短 CD） */
    private _attackSpeedPct = 0;

    public configure(
        heroId: string,
        onHit?: (damage: number, worldX: number, worldY: number) => void,
        spriteSrc?: Sprite | null,
        weapon?: WeaponDef | null,
    ): void {
        const def = weapon ?? WeaponCatalog.pickRandom(heroId);
        this._stats = statsFromDef(def);
        // 仅在显式传入时更新；换枪重配时保留原 onHit
        if (onHit) {
            this._onHit = onHit;
        }
        if (spriteSrc) {
            this._spriteFrameSrc = spriteSrc;
        }
        this.clearProjectiles();
        this.ensureOrbitVisual();
        this._cdTotal = 0.15;
        this._cd = 0.15;
    }

    /** 当前环绕武器 id（背包/类型上限用） */
    public get currentWeaponId(): string {
        return this._stats.weaponId ?? '';
    }

    public get displayName(): string {
        return this._stats.displayName;
    }

    public get shortName(): string {
        return this._stats.shortName;
    }

    public get weaponColor(): Color {
        return this._stats.color;
    }

    /** 冷却进度：1=刚进入CD满遮罩，0=可用 */
    public getCdProgress(): number {
        if (this._cdTotal <= 0) return 0;
        return Math.max(0, Math.min(1, this._cd / this._cdTotal));
    }

    public getCdRemaining(): number {
        return Math.max(0, this._cd);
    }

    public isOnCooldown(): boolean {
        return this._cd > 0.02;
    }

    onLoad(): void {
        this.ensureOrbitVisual();
    }

    onDestroy(): void {
        this.clearProjectiles();
        if (this._orbitNode?.isValid) {
            this._orbitNode.destroy();
        }
        this._orbitNode = null;
    }

    /** 子弹/特效挂点（与英雄同层）；环绕武器本身挂在英雄节点下 */
    private resolveParent(): Node | null {
        if (this.visualParent?.isValid) {
            return this.visualParent;
        }
        return this.heroNode?.parent ?? null;
    }

    /** 调试绘制：武器索敌/开火半径（像素） */
    public getAttackRangePx(): number {
        return this.attackRangePx();
    }

    /** 环绕中心：英雄身体中心相对英雄节点本地坐标（Spine 脚点会抬到躯干） */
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
        sp.color = this._stats.color;

        const tag = new Node('Tag');
        tag.layer = n.layer;
        tag.addComponent(UITransform).setContentSize(40, 28);
        const lab = tag.addComponent(Label);
        lab.string = this._stats.shortName;
        lab.fontSize = 22;
        lab.lineHeight = 28;
        lab.color = Color.BLACK;
        n.addChild(tag);
        parent.addChild(n);
        return n;
    }

    private ensureOrbitVisual(): void {
        if (!this.heroNode?.isValid) {
            return;
        }
        // 环绕武器挂在英雄节点下，保证始终以角色为中心（不吃 GameLayer/Room 坐标系差）
        if (this._orbitNode?.isValid) {
            if (this._orbitNode.parent !== this.heroNode) {
                this._orbitNode.setParent(this.heroNode);
            }
            this.applyOrbitLook();
            return;
        }
        const n = this.createWeaponNode('OrbitWeapon', this.heroNode);
        this._orbitNode = n;
        this._sprite = n.getComponent(Sprite);
        this._label = n.getChildByName('Tag')?.getComponent(Label) ?? null;
        this.applyOrbitLook();
        this.syncOrbitPosition();
    }

    private applyOrbitLook(): void {
        if (this._sprite) {
            this._sprite.color = this._stats.color;
        }
        if (this._label) {
            this._label.string = this._stats.shortName;
        }
    }

    private orbitOffset(out: Vec3): void {
        const rad = (this._angle * Math.PI) / 180;
        out.set(Math.cos(rad) * this.orbitRadius, Math.sin(rad) * this.orbitRadius, 0);
    }

    private syncOrbitPosition(): void {
        if (!this._orbitNode || !this.heroNode) return;
        if (this._orbitNode.parent !== this.heroNode) {
            this._orbitNode.setParent(this.heroNode);
        }
        this.orbitOffset(this._tmp);
        this.heroCenterLocal(this._local);
        this._orbitNode.setPosition(
            this._tmp.x + this._local.x,
            this._tmp.y + this._local.y,
            0,
        );
        this._orbitNode.setRotationFromEuler(0, 0, this._spin);
    }

    update(dt: number): void {
        if (!this.heroNode?.isValid) {
            return;
        }
        this.ensureOrbitVisual();
        this._cd = Math.max(0, this._cd - dt);
        this._angle += this.orbitSpeedDeg * dt;
        this._spin = (this._spin + this.selfSpinDeg * dt) % 360;
        if (this._orbitNode?.isValid) {
            this.syncOrbitPosition();
        }
        if (this._cd <= 0) {
            this.tryFireProjectile();
        }
        this.updateProjectiles(dt);
    }

    private attackRangePx(): number {
        return this._stats.rangeUnits * UNIT_TO_PX;
    }

    /** 由导演在选卡后同步升级加成 */
    public applyUpgradeMods(damagePct: number, attackSpeedPct: number): void {
        this._damageBonusPct = Math.max(0, damagePct);
        this._attackSpeedPct = Math.max(0, attackSpeedPct);
    }

    private damageAmount(): number {
        return Math.round(this.baseDamage * this._stats.damageCoeff * (1 + this._damageBonusPct));
    }

    private cooldownSeconds(): number {
        const spd = 1 + this._attackSpeedPct;
        return this._stats.cooldown / Math.max(0.25, spd);
    }

    private tryFireProjectile(): void {
        const enemy = this.findNearestEnemy(this.attackRangePx());
        if (!enemy || !this._orbitNode?.isValid) {
            return;
        }
        const parent = this.resolveParent();
        if (!parent) {
            return;
        }

        // 环绕武器不消失：复制一份射出去（挂到与英雄同层，避免跟着英雄转）
        const projNode = this.createWeaponNode('WeaponProjectile', parent);
        this._orbitNode.getWorldPosition(this._world);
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
        });
        this._cdTotal = this.cooldownSeconds();
        this._cd = this._cdTotal;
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
                        const dmg = this.damageAmount();
                        // 击杀会销毁节点：先缓存世界坐标再结算伤害
                        child.getWorldPosition(this._world);
                        const wx = this._world.x;
                        const wy = this._world.y;
                        e.takeDamage(dmg);
                        this._onHit?.(dmg, wx, wy);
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
