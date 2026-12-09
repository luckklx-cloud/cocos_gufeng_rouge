import { _decorator, Component, Node, Vec3 } from 'cc';
import { EnemyView } from './EnemyView';

const { ccclass, property } = _decorator;

/**
 * 敌人简易 AI：朝英雄靠近（近战占位）。
 * 用世界坐标算方向，再写回本地坐标，避免英雄与敌人父节点不同导致“乱飞像地图在动”。
 */
@ccclass('EnemyMotor')
export class EnemyMotor extends Component {
    @property(Node)
    target: Node | null = null;

    @property(EnemyView)
    enemyView: EnemyView | null = null;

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
