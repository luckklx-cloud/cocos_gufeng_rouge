import { _decorator, Component, EventTouch, Node, UITransform, Vec2, Vec3 } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 虚拟摇杆：监听触控，输出归一化方向供 HeroMotor 读取。
 */
@ccclass('VirtualJoystickView')
export class VirtualJoystickView extends Component {
    @property(Node)
    stick: Node | null = null;

    @property
    maxRadius = 70;

    /** 当前方向（逻辑层每帧读取） */
    readonly direction = new Vec2(0, 0);

    private _touching = false;
    private _touchId = -1;
    private readonly _tmp = new Vec3();

    onLoad(): void {
        if (!this.getComponent(UITransform)) {
            this.addComponent(UITransform);
        }
    }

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
        this._touchId = e.getID();
        e.propagationStopped = true;
        this.updateStick(e);
    }

    private onTouchMove(e: EventTouch): void {
        if (!this._touching || e.getID() !== this._touchId) {
            return;
        }
        e.propagationStopped = true;
        this.updateStick(e);
    }

    private onTouchEnd(e: EventTouch): void {
        if (this._touchId !== -1 && e.getID() !== this._touchId) {
            return;
        }
        this._touching = false;
        this._touchId = -1;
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
        const p = e.getUILocation();
        this._tmp.set(p.x, p.y, 0);
        ui.convertToNodeSpaceAR(this._tmp, this._tmp);
        let x = this._tmp.x;
        let y = this._tmp.y;
        const len = Math.sqrt(x * x + y * y);
        const max = this.maxRadius;
        if (len > max && len > 0) {
            x = (x / len) * max;
            y = (y / len) * max;
        }
        this.stick.setPosition(x, y, 0);
        if (max > 0) {
            this.direction.set(x / max, y / max);
        }
    }
}
