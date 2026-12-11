import {
    _decorator,
    Component,
    EventKeyboard,
    Input,
    KeyCode,
    Node,
    UITransform,
    Vec3,
    input,
} from 'cc';
import { VirtualJoystickView } from '../view/ui/VirtualJoystickView';

const { ccclass, property } = _decorator;

/**
 * 英雄移动：摇杆 + 方向键 + WASD 并存。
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
    /** 最近一次有效移动朝向（技能位移用） */
    private readonly _facing = new Vec3(1, 0, 0);
    private _keyLeft = false;
    private _keyRight = false;
    private _keyUp = false;
    private _keyDown = false;
    private _moving = false;

    /** 单位朝向向量，默认朝右 */
    public get facing(): Readonly<Vec3> {
        return this._facing;
    }

    /** 当前是否在移动（供郑夯等 Spine 切 idle/run） */
    public get isMoving(): boolean {
        return this._moving;
    }

    onEnable(): void {
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    onDisable(): void {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        this._keyLeft = false;
        this._keyRight = false;
        this._keyUp = false;
        this._keyDown = false;
        this._moving = false;
    }

    private onKeyDown(e: EventKeyboard): void {
        switch (e.keyCode) {
            case KeyCode.ARROW_LEFT:
            case KeyCode.KEY_A:
                this._keyLeft = true;
                break;
            case KeyCode.ARROW_RIGHT:
            case KeyCode.KEY_D:
                this._keyRight = true;
                break;
            case KeyCode.ARROW_UP:
            case KeyCode.KEY_W:
                this._keyUp = true;
                break;
            case KeyCode.ARROW_DOWN:
            case KeyCode.KEY_S:
                this._keyDown = true;
                break;
            default:
                break;
        }
    }

    private onKeyUp(e: EventKeyboard): void {
        switch (e.keyCode) {
            case KeyCode.ARROW_LEFT:
            case KeyCode.KEY_A:
                this._keyLeft = false;
                break;
            case KeyCode.ARROW_RIGHT:
            case KeyCode.KEY_D:
                this._keyRight = false;
                break;
            case KeyCode.ARROW_UP:
            case KeyCode.KEY_W:
                this._keyUp = false;
                break;
            case KeyCode.ARROW_DOWN:
            case KeyCode.KEY_S:
                this._keyDown = false;
                break;
            default:
                break;
        }
    }

    update(dt: number): void {
        const target = this.target;
        if (!target?.isValid) {
            return;
        }
        if (target.name !== 'Hero') {
            console.warn('[HeroMotor] 拒绝移动非英雄节点:', target.name);
            return;
        }

        let dx = this.joystick?.direction.x ?? 0;
        let dy = this.joystick?.direction.y ?? 0;

        // WASD / 方向键与摇杆并存：叠加后归一化
        let kx = 0;
        let ky = 0;
        if (this._keyLeft) kx -= 1;
        if (this._keyRight) kx += 1;
        if (this._keyUp) ky += 1;
        if (this._keyDown) ky -= 1;
        dx += kx;
        dy += ky;

        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 0.0001) {
            this._moving = false;
            return;
        }
        if (len > 1) {
            dx /= len;
            dy /= len;
        }
        this._facing.x = dx;
        this._facing.y = dy;
        this._moving = true;

        target.getPosition(this._pos);
        this._pos.x += dx * this.moveSpeed * dt;
        this._pos.y += dy * this.moveSpeed * dt;
        this.clampToBounds(this._pos);
        target.setPosition(this._pos);
    }

    /** 技能瞬移等：按边界钳制写回位置 */
    public clampHeroPosition(pos: Vec3): void {
        this.clampToBounds(pos);
    }

    private clampToBounds(pos: Vec3): void {
        const bounds = this.moveBounds;
        if (!bounds) {
            return;
        }
        const halfW = bounds.width * 0.5 - 8;
        const halfH = bounds.height * 0.5 - 8;
        if (pos.x > halfW) pos.x = halfW;
        if (pos.x < -halfW) pos.x = -halfW;
        if (pos.y > halfH) pos.y = halfH;
        if (pos.y < -halfH) pos.y = -halfH;
    }
}
