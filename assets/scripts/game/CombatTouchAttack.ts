import { _decorator, Component, Node, UITransform, Vec3 } from 'cc';
import { EnemyView } from '../view/combat/EnemyView';

const { ccclass, property } = _decorator;

/**
 * MVP 近战：英雄靠近敌人自动造成伤害（环绕武器到位前的占位）。
 */
@ccclass('CombatTouchAttack')
export class CombatTouchAttack extends Component {
    @property(Node)
    heroNode: Node | null = null;

    @property(Node)
    enemyRoot: Node | null = null;

    @property
    attackRange = 70;

    @property
    attackDamage = 12;

    @property
    attackInterval = 0.45;

    private _cd = 0;
    private readonly _hp = new Vec3();
    private readonly _ep = new Vec3();

    update(dt: number): void {
        this._cd -= dt;
        if (this._cd > 0 || !this.heroNode || !this.enemyRoot) {
            return;
        }
        this.heroNode.getPosition(this._hp);
        const children = this.enemyRoot.children;
        for (const child of children) {
            const enemy = child.getComponent(EnemyView);
            if (!enemy?.alive) continue;
            child.getPosition(this._ep);
            const dx = this._ep.x - this._hp.x;
            const dy = this._ep.y - this._hp.y;
            if (dx * dx + dy * dy <= this.attackRange * this.attackRange) {
                enemy.takeDamage(this.attackDamage);
                this._cd = this.attackInterval;
                break;
            }
        }
        void UITransform;
    }
}
