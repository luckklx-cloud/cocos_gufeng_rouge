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
import { EnemyView } from '../view/combat/EnemyView';

const { ccclass, property } = _decorator;

/** 设计文档距离单位 → 像素 */
const UNIT_TO_PX = 100;

type FlightPhase = 'orbit' | 'fly' | 'return';

export interface StarterWeaponStats {
    displayName: string;
    rangeUnits: number;
    cooldown: number;
    damageCoeff: number;
    color: Color;
    shortName: string;
}

const STARTERS: Record<string, StarterWeaponStats> = {
    zheng_hang: {
        displayName: '开山斧',
        shortName: '斧',
        rangeUnits: 2.2,
        cooldown: 1.2,
        damageCoeff: 1.35,
        color: new Color(255, 200, 60, 255),
    },
    su_mo: {
        displayName: '柳叶飞刀',
        shortName: '刀',
        rangeUnits: 3.5,
        cooldown: 0.7,
        damageCoeff: 1.05,
        color: new Color(160, 220, 255, 255),
    },
    gu_wu_wang: {
        displayName: '炎咒符',
        shortName: '符',
        rangeUnits: 3.6,
        cooldown: 0.85,
        damageCoeff: 1.1,
        color: new Color(255, 120, 60, 255),
    },
};

/**
 * 环绕武器：敌入范围则投掷飞出，命中后返回。
 * 视觉挂在 GameLayer（与 Hero 同级），避免 UI Graphics 子节点不可见。
 */
@ccclass('WeaponOrbitAttack')
export class WeaponOrbitAttack extends Component {
    @property(Node)
    heroNode: Node | null = null;

    @property(Node)
    enemyRoot: Node | null = null;

    /** 武器父节点，通常为 GameLayer */
    @property(Node)
    visualParent: Node | null = null;

    @property
    baseDamage = 12;

    @property
    orbitRadius = 78;

    @property
    orbitSpeedDeg = 150;

    @property
    flySpeed = 780;

    @property
    returnSpeed = 600;

    private _weaponNode: Node | null = null;
    private _label: Label | null = null;
    private _sprite: Sprite | null = null;
    private _stats: StarterWeaponStats = STARTERS.zheng_hang;
    private _phase: FlightPhase = 'orbit';
    private _angle = 0;
    private _cd = 0.15;
    private _target: Node | null = null;
    private _hitDone = false;
    private readonly _tmp = new Vec3();
    private readonly _world = new Vec3();
    private readonly _local = new Vec3();
    private _onHit: ((damage: number) => void) | null = null;
    private _spriteFrameSrc: Sprite | null = null;

    public configure(
        heroId: string,
        onHit?: (damage: number) => void,
        spriteSrc?: Sprite | null,
    ): void {
        this._stats = STARTERS[heroId] ?? STARTERS.zheng_hang;
        this._onHit = onHit ?? null;
        if (spriteSrc) {
            this._spriteFrameSrc = spriteSrc;
        }
        this.ensureWeaponVisual();
        this._phase = 'orbit';
        this._cd = 0.15;
        this._target = null;
        this._hitDone = false;
    }

    public get displayName(): string {
        return this._stats.displayName;
    }

    onLoad(): void {
        this.ensureWeaponVisual();
    }

    onDestroy(): void {
        if (this._weaponNode?.isValid) {
            this._weaponNode.destroy();
        }
        this._weaponNode = null;
    }

    private resolveParent(): Node | null {
        if (this.visualParent?.isValid) {
            return this.visualParent;
        }
        return this.heroNode?.parent ?? null;
    }

    private ensureWeaponVisual(): void {
        const parent = this.resolveParent();
        if (!parent || !this.heroNode?.isValid) {
            return;
        }
        if (this._weaponNode?.isValid) {
            this.applyWeaponLook();
            return;
        }
        const n = new Node('OrbitWeapon');
        n.layer = parent.layer;
        const ui = n.addComponent(UITransform);
        ui.setContentSize(44, 44);

        const sp = n.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        // 借用场景里已有的白底图/门图，保证一定能显示色块
        const src =
            this._spriteFrameSrc ??
            this.heroNode.getComponent(Sprite) ??
            parent.getComponentInChildren(Sprite);
        if (src?.spriteFrame) {
            sp.spriteFrame = src.spriteFrame;
        }
        sp.color = this._stats.color;
        this._sprite = sp;

        const nameN = new Node('Tag');
        nameN.layer = n.layer;
        nameN.addComponent(UITransform).setContentSize(40, 28);
        const lab = nameN.addComponent(Label);
        lab.string = this._stats.shortName;
        lab.fontSize = 22;
        lab.lineHeight = 28;
        lab.color = Color.BLACK;
        nameN.setPosition(0, 0, 0);
        n.addChild(nameN);
        this._label = lab;

        parent.addChild(n);
        // 提到最前，避免被地板盖住
        n.setSiblingIndex(parent.children.length - 1);
        this._weaponNode = n;
        this.applyWeaponLook();
        this.syncOrbitPosition();
    }

    private applyWeaponLook(): void {
        if (this._sprite) {
            this._sprite.color = this._stats.color;
            if (!this._sprite.spriteFrame) {
                const src =
                    this._spriteFrameSrc ??
                    this.heroNode?.getComponent(Sprite) ??
                    null;
                if (src?.spriteFrame) {
                    this._sprite.spriteFrame = src.spriteFrame;
                    this._sprite.sizeMode = Sprite.SizeMode.CUSTOM;
                }
            }
        }
        if (this._label) {
            this._label.string = this._stats.shortName;
        }
        this._weaponNode?.getComponent(UITransform)?.setContentSize(44, 44);
    }

    /** 环绕点：英雄本地偏移 → 父节点坐标 */
    private orbitOffset(out: Vec3): void {
        const rad = (this._angle * Math.PI) / 180;
        out.set(
            Math.cos(rad) * this.orbitRadius,
            Math.sin(rad) * this.orbitRadius,
            0,
        );
    }

    private syncOrbitPosition(): void {
        if (!this._weaponNode || !this.heroNode) return;
        const parent = this.resolveParent();
        if (!parent) return;
        this.orbitOffset(this._tmp);
        this.heroNode.getPosition(this._local);
        this._local.x += this._tmp.x;
        this._local.y += this._tmp.y;
        // Hero 与 GameLayer 同级父；若 visualParent 就是 hero.parent，直接用
        if (this.heroNode.parent === parent) {
            this._weaponNode.setPosition(this._local);
            return;
        }
        // 否则经世界坐标转换
        this.heroNode.getWorldPosition(this._world);
        this._world.x += this._tmp.x;
        this._world.y += this._tmp.y;
        parent.inverseTransformPoint(this._local, this._world);
        this._weaponNode.setPosition(this._local);
    }

    update(dt: number): void {
        if (!this.heroNode?.isValid) {
            return;
        }
        this.ensureWeaponVisual();
        if (!this._weaponNode?.isValid) {
            return;
        }

        if (this._phase === 'orbit') {
            this._cd = Math.max(0, this._cd - dt);
            this._angle += this.orbitSpeedDeg * dt;
            this.syncOrbitPosition();
            if (this._cd <= 0) {
                this.tryStartThrow();
            }
            return;
        }

        if (this._phase === 'fly') {
            this.stepFly(dt);
            return;
        }

        this.stepReturn(dt);
    }

    private attackRangePx(): number {
        return this._stats.rangeUnits * UNIT_TO_PX;
    }

    private damageAmount(): number {
        return Math.round(this.baseDamage * this._stats.damageCoeff);
    }

    private tryStartThrow(): void {
        const enemy = this.findNearestEnemy(this.attackRangePx());
        if (!enemy) {
            return;
        }
        this._target = enemy.node;
        this._phase = 'fly';
        this._hitDone = false;
        this._cd = this._stats.cooldown;
    }

    private findNearestEnemy(rangePx: number): EnemyView | null {
        if (!this.enemyRoot || !this.heroNode) {
            return null;
        }
        this.heroNode.getWorldPosition(this._world);
        let best: EnemyView | null = null;
        let bestD = rangePx * rangePx;
        for (const child of this.enemyRoot.children) {
            const e = child.getComponent(EnemyView);
            if (!e?.alive) continue;
            child.getWorldPosition(this._tmp);
            const d =
                (this._tmp.x - this._world.x) ** 2 + (this._tmp.y - this._world.y) ** 2;
            if (d <= bestD) {
                bestD = d;
                best = e;
            }
        }
        return best;
    }

    private stepFly(dt: number): void {
        if (!this._weaponNode || !this.heroNode) {
            this._phase = 'orbit';
            return;
        }
        const parent = this.resolveParent();
        if (!parent) {
            this._phase = 'orbit';
            return;
        }
        if (!this._target?.isValid) {
            this._phase = 'return';
            return;
        }
        const enemy = this._target.getComponent(EnemyView);
        if (!enemy?.alive) {
            this._phase = 'return';
            return;
        }

        this._target.getWorldPosition(this._world);
        parent.inverseTransformPoint(this._local, this._world);
        this._weaponNode.getPosition(this._tmp);
        const dx = this._local.x - this._tmp.x;
        const dy = this._local.y - this._tmp.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len <= 40) {
            if (!this._hitDone) {
                this._hitDone = true;
                const dmg = this.damageAmount();
                enemy.takeDamage(dmg);
                this._onHit?.(dmg);
            }
            this._phase = 'return';
            this._target = null;
            return;
        }
        const step = Math.min(len, this.flySpeed * dt);
        this._tmp.x += (dx / len) * step;
        this._tmp.y += (dy / len) * step;
        this._weaponNode.setPosition(this._tmp);
    }

    private stepReturn(dt: number): void {
        if (!this._weaponNode || !this.heroNode) {
            this._phase = 'orbit';
            return;
        }
        this._angle += this.orbitSpeedDeg * dt * 0.35;
        this.orbitOffset(this._tmp);
        this.heroNode.getPosition(this._local);
        const ox = this._local.x + this._tmp.x;
        const oy = this._local.y + this._tmp.y;
        this._weaponNode.getPosition(this._world);
        const dx = ox - this._world.x;
        const dy = oy - this._world.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 10) {
            this._weaponNode.setPosition(ox, oy, 0);
            this._phase = 'orbit';
            return;
        }
        const step = Math.min(len, this.returnSpeed * dt);
        this._world.x += (dx / len) * step;
        this._world.y += (dy / len) * step;
        this._weaponNode.setPosition(this._world);
    }
}
