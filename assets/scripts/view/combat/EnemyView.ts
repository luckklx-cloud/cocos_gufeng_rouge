import { _decorator, Color, Component, Graphics, Label } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 敌人表现：血量、受击与死亡回调。
 */
@ccclass('EnemyView')
export class EnemyView extends Component {
    @property
    monsterId = 'N1';

    @property(Label)
    nameLabel: Label | null = null;

    @property
    maxHp = 30;

    @property
    atk = 6;

    @property
    moveSpeed = 90;

    private _hp = 30;
    private _alive = true;
    private _onDead: ((self: EnemyView) => void) | null = null;
    private _baseColor = new Color(200, 70, 70, 255);

    get hp(): number {
        return this._hp;
    }

    get alive(): boolean {
        return this._alive;
    }

    public setup(opts: {
        monsterId: string;
        displayName: string;
        maxHp: number;
        atk: number;
        moveSpeed: number;
        onDead?: (self: EnemyView) => void;
    }): void {
        this.monsterId = opts.monsterId;
        this.maxHp = opts.maxHp;
        this._hp = opts.maxHp;
        this.atk = opts.atk;
        this.moveSpeed = opts.moveSpeed;
        this._alive = true;
        this._onDead = opts.onDead ?? null;
        const g = this.getComponent(Graphics);
        if (g) {
            this._baseColor.set(g.fillColor);
        }
        if (this.nameLabel) {
            this.nameLabel.string = opts.displayName;
        }
    }

    public applyDisplayName(name: string): void {
        if (this.nameLabel) {
            this.nameLabel.string = name;
        }
    }

    /** 受到伤害；死亡返回 true */
    public takeDamage(amount: number): boolean {
        if (!this._alive) return true;
        this._hp -= amount;
        const g = this.getComponent(Graphics);
        if (g) {
            g.clear();
            g.fillColor = new Color(255, 160, 160, 255);
            g.rect(-28, -28, 56, 56);
            g.fill();
            this.scheduleOnce(() => {
                if (!g.isValid || !this._alive) return;
                g.clear();
                g.fillColor = this._baseColor;
                g.rect(-28, -28, 56, 56);
                g.fill();
                g.strokeColor = new Color(20, 20, 20, 220);
                g.lineWidth = 2;
                g.rect(-28, -28, 56, 56);
                g.stroke();
            }, 0.08);
        }
        if (this._hp <= 0) {
            this._hp = 0;
            this._alive = false;
            this._onDead?.(this);
            this.node.destroy();
            return true;
        }
        return false;
    }
}
