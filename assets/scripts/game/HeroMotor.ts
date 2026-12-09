import { _decorator, Component, Node, UITransform, Vec3 } from 'cc';
import { VirtualJoystickView } from '../view/ui/VirtualJoystickView';

const { ccclass, property } = _decorator;

/**
 * 英雄移动：每帧读取摇杆方向，移动目标节点。
 * 速度从编辑器属性读取（后续可改为配置表）。
 */
@ccclass('HeroMotor')
export class HeroMotor extends Component {
    @property(VirtualJoystickView)
    joystick: VirtualJoystickView | null = null;

    @property(Node)
    target: Node | null = null;

    /** 像素/秒（占位初值，正式进配置） */
    @property
    moveSpeed = 280;

    /** 可选：限制在此 UITransform 矩形内（如 Room） */
    @property(UITransform)
    moveBounds: UITransform | null = null;

    private readonly _pos = new Vec3();

    update(dt: number): void {
        const joy = this.joystick;
        // 只允许移动显式绑定的英雄节点；禁止回退到挂载节点（避免误绑到 Room/GameLayer）
        const target = this.target;
        if (!joy || !target?.isValid) {
            return;
        }
        // 安全闸：名字不是 Hero 时拒绝移动（防编辑器误拖引用）
        if (target.name !== 'Hero') {
            console.warn('[HeroMotor] 拒绝移动非英雄节点:', target.name);
            return;
        }
        const dx = joy.direction.x;
        const dy = joy.direction.y;
        if (dx === 0 && dy === 0) {
            return;
        }
        target.getPosition(this._pos);
        this._pos.x += dx * this.moveSpeed * dt;
        this._pos.y += dy * this.moveSpeed * dt;
        this.clampToBounds(this._pos);
        target.setPosition(this._pos);
    }

    private clampToBounds(pos: Vec3): void {
        const bounds = this.moveBounds;
        if (!bounds) {
            return;
        }
        // 留边略小，确保能走到门口触发换房
        const halfW = bounds.width * 0.5 - 20;
        const halfH = bounds.height * 0.5 - 30;
        // bounds 节点本地中心为 (0,0) 时
        if (pos.x > halfW) pos.x = halfW;
        if (pos.x < -halfW) pos.x = -halfW;
        if (pos.y > halfH) pos.y = halfH;
        if (pos.y < -halfH) pos.y = -halfH;
    }
}
