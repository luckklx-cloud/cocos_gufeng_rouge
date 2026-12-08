import { _decorator, Component, EventTouch, Node, UITransform, Vec2, Vec3 } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 虚拟摇杆表现：拖动摇杆头，输出归一化方向（供移动逻辑订阅）。
 * 不直接改角色位置，保持 View / Logic 分离。
 */
@ccclass('VirtualJoystickView')
export class VirtualJoystickView extends Component {
    @property(Node)
    stick: Node | null = null;

    @property
    maxRadius = 70;

    /** 当前方向（只读，逻辑层每帧读取） */
    readonly direction = new Vec2(0, 0);

    private _touching = false;
    private readonly _tmp = new Vec3();

    onEnable(): void {
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }

    onDisable(): void {
        this.node.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.node.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.off(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }

    private onTouchStart(e: EventTouch): void {
        this._touching = true;
        this.updateStick(e);
    }

    private onTouchMove(e: EventTouch): void {
        if (!this._touching) {
            return;
        }
        this.updateStick(e);
    }

    private onTouchEnd(): void {
        this._touching = false;
        this.direction.set(0, 0);
        if (this.stick) {
            this.stick.setPosition(0, 0, 0);
        }
    }

    private updateStick(e: EventTouch): void {
        const ui = this.node.getComponent(UITransform);
        if (!ui || !this.stick) {
            return;
        }
        const loc = e.getUILocation();
        this._tmp.set(loc.x, loc.y, 0);
        ui.convertToNodeSpaceAR(this._tmp, this._tmp);
        const len = Math.sqrt(this._tmp.x * this._tmp.x + this._tmp.y * this._tmp.y);
        const max = this.maxRadius;
        if (len > max && len > 0) {
            this._tmp.x = (this._tmp.x / len) * max;
            this._tmp.y = (this._tmp.y / len) * max;
        }
        this.stick.setPosition(this._tmp.x, this._tmp.y, 0);
        if (max > 0) {
            this.direction.set(this._tmp.x / max, this._tmp.y / max);
        }
    }
}
