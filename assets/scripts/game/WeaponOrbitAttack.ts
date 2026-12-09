import { _decorator, Color, Component, Graphics, Node, UITransform, Vec3 } from 'cc';
import { EnemyView } from '../view/combat/EnemyView';

const { ccclass, property } = _decorator;

/** 设计文档距离单位 → 像素（房间约 12×5 单位） */
const UNIT_TO_PX = 100;

type FlightPhase = 'orbit' | 'fly' | 'return';

export interface StarterWeaponStats {
    displayName: string;
    rangeUnits: number;
    cooldown: number;
    damageCoeff: number;
    color: Color;
}

const STARTERS: Record<string, StarterWeaponStats> = {
    zheng_hang: {
        displayName: '开山斧',
        rangeUnits: 2.2,
        cooldown: 1.4,
        damageCoeff: 1.35,
        color: new Color(200, 160, 80, 255),
    },
    su_mo: {
        displayName: '柳叶飞刀',
        rangeUnits: 3.5,
        cooldown: 0.8,
        damageCoeff: 1.05,
        color: new Color(180, 200, 220, 255),
    },
    gu_wu_wang: {
        displayName: '炎咒符',
        rangeUnits: 3.6,
        cooldown: 0.95,
        damageCoeff: 1.1,
        color: new Color(220, 120, 70, 255),
    },
};

/**
 * 环绕武器：敌入范围则投掷飞出，命中后返回。
 * 替代旧的近身触碰秒杀（CombatTouchAttack）。
 */
@ccclass('WeaponOrbitAttack')
export class WeaponOrbitAttack extends Component {
    @property(Node)
    heroNode: Node | null = null;

    @property(Node)
    enemyRoot: Node | null = null;

    @property
    baseDamage = 10;

    @property
    orbitRadius = 70;

    @property
    orbitSpeedDeg = 120;

    @property
    flySpeed = 720;

    @property
    returnSpeed = 560;

    private _weaponNode: Node | null = null;
    private _stats: StarterWeaponStats = STARTERS.zheng_hang;
    private _phase: FlightPhase = 'orbit';
    private _angle = 0;
    private _cd = 0.3;
    private _target: Node | null = null;
    private _hitDone = false;
    private readonly _tmp = new Vec3();
    private readonly _world = new Vec3();
    private _onHit: ((damage: number) => void) | null = null;

    public configure(heroId: string, onHit?: (damage: number) => void): void {
        this._stats = STARTERS[heroId] ?? STARTERS.zheng_hang;
        this._onHit = onHit ?? null;
        this.ensureWeaponVisual();
        this._phase = 'orbit';
        this._cd = 0.2;
        this._target = null;
        this._hitDone = false;
    }

    public get displayName(): string {
        return this._stats.displayName;
    }

    onLoad(): void {
        this.ensureWeaponVisual();
    }

    private ensureWeaponVisual(): void {
        if (!this.heroNode?.isValid) {
            return;
        }
        if (this._weaponNode?.isValid) {
            this.redrawWeapon();
            return;
        }
        const n = new Node('OrbitWeapon');
        n.layer = this.heroNode.layer;
        n.addComponent(UITransform).setContentSize(28, 28);
        n.addComponent(Graphics);
        this.heroNode.addChild(n);
        this._weaponNode = n;
        this.redrawWeapon();
    }

    private redrawWeapon(): void {
        const g = this._weaponNode?.getComponent(Graphics);
        if (!g) return;
        g.clear();
        g.fillColor = this._stats.color;
        g.moveTo(0, 14);
        g.lineTo(10, 0);
        g.lineTo(0, -14);
        g.lineTo(-10, 0);
        g.close();
        g.fill();
        g.strokeColor = new Color(30, 30, 30, 230);
        g.lineWidth = 2;
        g.moveTo(0, 14);
        g.lineTo(10, 0);
        g.lineTo(0, -14);
        g.lineTo(-10, 0);
        g.close();
        g.stroke();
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
            const rad = (this._angle * Math.PI) / 180;
            this._weaponNode.setPosition(
                Math.cos(rad) * this.orbitRadius,
                Math.sin(rad) * this.orbitRadius,
                0,
            );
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
        if (!this._target?.isValid) {
            this._phase = 'return';
            return;
        }
        const enemy = this._target.getComponent(EnemyView);
        if (!enemy?.alive) {
            this._phase = 'return';
            return;
        }

        this._target.getWorldPosition(this._tmp);
        this.heroNode.inverseTransformPoint(this._world, this._tmp);
        this._weaponNode.getPosition(this._tmp);
        const dx = this._world.x - this._tmp.x;
        const dy = this._world.y - this._tmp.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        const hitRadius = 36;
        if (len <= hitRadius) {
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
        if (!this._weaponNode) {
            this._phase = 'orbit';
            return;
        }
        const rad = (this._angle * Math.PI) / 180;
        const ox = Math.cos(rad) * this.orbitRadius;
        const oy = Math.sin(rad) * this.orbitRadius;
        this._weaponNode.getPosition(this._tmp);
        const dx = ox - this._tmp.x;
        const dy = oy - this._tmp.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 8) {
            this._weaponNode.setPosition(ox, oy, 0);
            this._phase = 'orbit';
            return;
        }
        const step = Math.min(len, this.returnSpeed * dt);
        this._tmp.x += (dx / len) * step;
        this._tmp.y += (dy / len) * step;
        this._weaponNode.setPosition(this._tmp);
        this._angle += this.orbitSpeedDeg * dt * 0.35;
    }
}
