import { _decorator, Component, Node } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 环绕武器槽：挂到英雄子节点，按半径旋转（占位转速，正式数值读配置）。
 */
@ccclass('WeaponOrbitView')
export class WeaponOrbitView extends Component {
    @property(Node)
    weaponVisual: Node | null = null;

    @property
    orbitRadius = 80;

    @property
    angularSpeedDeg = 90;

    private _angle = 0;

    update(dt: number): void {
        this._angle += this.angularSpeedDeg * dt;
        const rad = (this._angle * Math.PI) / 180;
        const x = Math.cos(rad) * this.orbitRadius;
        const y = Math.sin(rad) * this.orbitRadius;
        if (this.weaponVisual) {
            this.weaponVisual.setPosition(x, y, 0);
        } else {
            this.node.setPosition(x, y, 0);
        }
    }
}
