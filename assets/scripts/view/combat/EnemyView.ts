import { _decorator, Color, Component, Label, Sprite } from 'cc';

const { ccclass, property } = _decorator;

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

    @property
    expReward = 6;

    @property
    goldReward = 4;

    private _hp = 30;
    private _alive = true;
    private _onDead: ((self: EnemyView) => void) | null = null;
    private _onDamaged: ((amount: number, self: EnemyView) => void) | null = null;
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
        expReward?: number;
        goldReward?: number;
        onDead?: (self: EnemyView) => void;
        onDamaged?: (amount: number, self: EnemyView) => void;
    }): void {
        this.monsterId = opts.monsterId;
        this.maxHp = opts.maxHp;
        this._hp = opts.maxHp;
        this.atk = opts.atk;
        this.moveSpeed = opts.moveSpeed;
        this.expReward = opts.expReward ?? 6;
        this.goldReward = opts.goldReward ?? 4;
        this._alive = true;
        this._onDead = opts.onDead ?? null;
        this._onDamaged = opts.onDamaged ?? null;
        const sp = this.getComponent(Sprite);
        if (sp) {
            this._baseColor.set(sp.color);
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

    public takeDamage(amount: number): boolean {
        if (!this._alive) return true;
        this._hp -= amount;
        this._onDamaged?.(amount, this);
        const sp = this.getComponent(Sprite);
        if (sp) {
            sp.color = new Color(255, 160, 160, 255);
            this.scheduleOnce(() => {
                if (sp.isValid && this._alive) {
                    sp.color = this._baseColor;
                }
            }, 0.08);
        }
        if (this._hp <= 0) {
            this._hp = 0;
            this._alive = false;
            // 立刻隐藏并从父节点摘掉，避免尸体留在地上
            this.node.active = false;
            const gold = this.goldReward;
            const exp = this.expReward;
            // 回调前缓存奖励（destroy 后仍可用缓存值由外部已读属性）
            this.goldReward = gold;
            this.expReward = exp;
            this._onDead?.(this);
            this.node.removeFromParent();
            this.node.destroy();
            return true;
        }
        return false;
    }
}
