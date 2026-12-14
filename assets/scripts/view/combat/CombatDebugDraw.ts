import {
    _decorator,
    Color,
    Component,
    Graphics,
    Node,
    UITransform,
    Vec3,
} from 'cc';
import { isCombatDebugMode } from '../../game/DebugMode';
import { WeaponOrbitAttack } from '../../game/WeaponOrbitAttack';
import { EnemyMotor } from './EnemyMotor';
import { EnemyView } from './EnemyView';

const { ccclass, property } = _decorator;

const RED = new Color(255, 64, 64, 220);
const BLUE = new Color(64, 160, 255, 220);

/**
 * 调试模式（浏览 showFPS 打开）下绘制：
 * - 红：角色 / 怪物碰撞体
 * - 蓝：武器攻击范围 / 怪物接触攻击范围
 */
@ccclass('CombatDebugDraw')
export class CombatDebugDraw extends Component {
    @property(Node)
    heroNode: Node | null = null;

    @property(Node)
    enemyRoot: Node | null = null;

    @property(WeaponOrbitAttack)
    weaponAttack: WeaponOrbitAttack | null = null;

    @property(Node)
    drawParent: Node | null = null;

    private _g: Graphics | null = null;
    private _layer: Node | null = null;
    private readonly _world = new Vec3();
    private readonly _local = new Vec3();
    private _wasDebug = false;

    onDestroy(): void {
        this.clearLayer();
    }

    update(): void {
        const debug = isCombatDebugMode();
        if (!debug) {
            if (this._wasDebug) {
                this.clearLayer();
                this._wasDebug = false;
            }
            return;
        }
        this._wasDebug = true;
        this.ensureGraphics();
        this.redraw();
    }

    private clearLayer(): void {
        if (this._layer?.isValid) {
            this._layer.destroy();
        }
        this._layer = null;
        this._g = null;
    }

    private ensureGraphics(): void {
        const parent = this.drawParent ?? this.heroNode?.parent ?? this.node;
        if (!parent?.isValid) {
            return;
        }
        if (this._layer?.isValid && this._g && this._layer.parent === parent) {
            return;
        }
        this.clearLayer();
        const layer = new Node('CombatDebugDraw');
        layer.layer = parent.layer;
        layer.addComponent(UITransform).setContentSize(10, 10);
        parent.addChild(layer);
        layer.setSiblingIndex(parent.children.length - 1);
        this._g = layer.addComponent(Graphics);
        this._layer = layer;
    }

    private redraw(): void {
        const g = this._g;
        const parent = this._layer?.parent;
        if (!g || !parent?.isValid) {
            return;
        }
        g.clear();
        g.lineWidth = 2;

        if (this.heroNode?.isValid) {
            this.contentCenterInParent(this.heroNode, parent, this._local);
            const bodyR = this.bodyRadius(this.heroNode);
            this.strokeCircle(g, this._local.x, this._local.y, bodyR, RED);
            const atkR = this.weaponAttack?.getAttackRangePx() ?? 0;
            if (atkR > 0) {
                this.strokeCircle(g, this._local.x, this._local.y, atkR, BLUE);
            }
        }

        const root = this.enemyRoot;
        if (!root?.isValid) {
            return;
        }
        for (const child of root.children) {
            if (!child?.isValid || !child.active) continue;
            const view = child.getComponent(EnemyView);
            if (!view?.alive) continue;
            this.contentCenterInParent(child, parent, this._local);
            this.strokeCircle(g, this._local.x, this._local.y, this.bodyRadius(child), RED);
            const motor = child.getComponent(EnemyMotor);
            const contactR = motor?.contactRadius ?? 52;
            this.strokeCircle(g, this._local.x, this._local.y, contactR, BLUE);
        }
    }

    private bodyRadius(node: Node): number {
        const ui = node.getComponent(UITransform);
        if (!ui) {
            return 40;
        }
        return Math.max(16, Math.min(ui.contentSize.width, ui.contentSize.height) * 0.45);
    }

    /** 节点内容中心转换到 drawParent 本地坐标 */
    private contentCenterInParent(node: Node, parent: Node, out: Vec3): void {
        const ui = node.getComponent(UITransform);
        const ox = ui ? (0.5 - ui.anchorPoint.x) * ui.contentSize.width : 0;
        const oy = ui ? (0.5 - ui.anchorPoint.y) * ui.contentSize.height : 0;
        if (node.parent === parent) {
            node.getPosition(out);
            out.x += ox;
            out.y += oy;
            return;
        }
        node.getWorldPosition(this._world);
        // 无旋转/缩放时本地偏移近似可直接加到世界坐标（本局 UI 层满足）
        this._world.x += ox;
        this._world.y += oy;
        parent.inverseTransformPoint(out, this._world);
    }

    private strokeCircle(g: Graphics, x: number, y: number, r: number, color: Color): void {
        g.strokeColor = color;
        g.circle(x, y, r);
        g.stroke();
    }
}
