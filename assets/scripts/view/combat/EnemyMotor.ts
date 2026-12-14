import { _decorator, Component, Node, Vec3 } from 'cc';
import { resolveActorBodyCenterWorld } from './actorBodyCenter';
import { EnemyView } from './EnemyView';

const { ccclass, property } = _decorator;

/**
 * 敌人简易 AI：朝英雄靠近；贴近时触发接触伤害回调。
 */
@ccclass('EnemyMotor')
export class EnemyMotor extends Component {
    @property(Node)
    target: Node | null = null;

    @property(EnemyView)
    enemyView: EnemyView | null = null;

    /** 接触半径（世界像素） */
    @property
    contactRadius = 52;

    @property
    contactInterval = 0.55;

    /** 由导演注入：对英雄造成伤害 */
    onContactHero: ((damage: number) => void) | null = null;

    private _contactCd = 0;
    private readonly _world = new Vec3();
    private readonly _targetWorld = new Vec3();
    private readonly _local = new Vec3();

    update(dt: number): void {
        const view = this.enemyView ?? this.getComponent(EnemyView);
        if (!view?.alive || !this.target?.isValid) {
            return;
        }
        const parent = this.node.parent;
        if (!parent) {
            return;
        }

        // 接触判定用身体中心（Spine 角色抬到躯干）；位移仍用节点原点
        resolveActorBodyCenterWorld(this.node, this._world);
        resolveActorBodyCenterWorld(this.target, this._targetWorld);
        const cdx = this._targetWorld.x - this._world.x;
        const cdy = this._targetWorld.y - this._world.y;
        const contactLen = Math.sqrt(cdx * cdx + cdy * cdy);

        this._contactCd = Math.max(0, this._contactCd - dt);
        if (contactLen <= this.contactRadius && this._contactCd <= 0 && this.onContactHero) {
            this.onContactHero(view.atk);
            this._contactCd = this.contactInterval;
        }

        this.node.getWorldPosition(this._world);
        this.target.getWorldPosition(this._targetWorld);
        const dx = this._targetWorld.x - this._world.x;
        const dy = this._targetWorld.y - this._world.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 8) {
            return;
        }
        const speed = view.moveSpeed;
        this._world.x += (dx / len) * speed * dt;
        this._world.y += (dy / len) * speed * dt;
        parent.inverseTransformPoint(this._local, this._world);
        this.node.setPosition(this._local);
    }
}
