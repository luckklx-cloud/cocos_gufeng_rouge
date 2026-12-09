import { _decorator, Component, Node, Vec3 } from 'cc';
import { EnemyView } from './EnemyView';

const { ccclass, property } = _decorator;

/**
 * 敌人简易 AI：朝英雄靠近（近战占位）。
 */
@ccclass('EnemyMotor')
export class EnemyMotor extends Component {
    @property(Node)
    target: Node | null = null;

    @property(EnemyView)
    enemyView: EnemyView | null = null;

    private readonly _pos = new Vec3();
    private readonly _tmp = new Vec3();

    update(dt: number): void {
        const view = this.enemyView ?? this.getComponent(EnemyView);
        if (!view?.alive || !this.target?.isValid) {
            return;
        }
        this.node.getPosition(this._pos);
        this.target.getPosition(this._tmp);
        const dx = this._tmp.x - this._pos.x;
        const dy = this._tmp.y - this._pos.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 8) {
            return;
        }
        const speed = view.moveSpeed;
        this._pos.x += (dx / len) * speed * dt;
        this._pos.y += (dy / len) * speed * dt;
        this.node.setPosition(this._pos);
    }
}
