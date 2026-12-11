import {
    _decorator,
    assetManager,
    Component,
    Node,
    Sprite,
    UITransform,
    Vec3,
    sp,
} from 'cc';
import { HeroMotor } from '../../game/HeroMotor';
import { EnemyView } from './EnemyView';

const { ccclass, property } = _decorator;

/** arts/characters/zhenghang 下 Spine 资源 UUID */
const ZHENG_HANG_SKELETON_UUID = 'c8467a8f-555c-4b0f-ad8d-a849db07c158';

const ANIM = {
    idle: 'idle',
    run: 'run',
    skill: 'win',
    die: 'die',
} as const;

/**
 * 郑夯 Spine 表现：站立 idle / 移动 run / 技能 win / 死亡 die。
 * 面向：有存活怪时始终朝最近怪；无怪时才跟移动方向。
 */
@ccclass('ZhengHangSpineView')
export class ZhengHangSpineView extends Component {
    @property(HeroMotor)
    motor: HeroMotor | null = null;

    /** 敌人根节点（由 RunDirector 注入，用于找最近怪） */
    @property(Node)
    enemyRoot: Node | null = null;

    @property
    skeletonUuid = ZHENG_HANG_SKELETON_UUID;

    /** 相对预制体的缩放（Spine 原始尺寸偏大时下调） */
    @property
    displayScale = 0.55;

    private _skeleton: sp.Skeleton | null = null;
    private _spineNode: Node | null = null;
    private _ready = false;
    private _dead = false;
    private _skillPlaying = false;
    private _current = '';
    private readonly _heroWorld = new Vec3();
    private readonly _enemyWorld = new Vec3();

    onLoad(): void {
        this.hideLegacySprite();
        this.ensureSpineNode();
        this.loadSkeleton();
    }

    onEnable(): void {
        if (this._ready && !this._dead) {
            this.playLoop(ANIM.idle);
        }
    }

    update(): void {
        if (!this._ready || this._dead || this._skillPlaying) {
            return;
        }
        const moving = this.resolveMoving();
        this.playLoop(moving ? ANIM.run : ANIM.idle);
        this.syncFacing();
    }

    /** 施放技能：播放 win，结束后回到 idle/run */
    public playSkill(): void {
        if (!this._ready || this._dead || !this._skeleton) {
            return;
        }
        this._skillPlaying = true;
        this.setAnim(ANIM.skill, false);
        this._skeleton.setCompleteListener(() => {
            if (this._dead) {
                return;
            }
            this._skillPlaying = false;
            this.clearCompleteListener();
            const moving = this.resolveMoving();
            this.playLoop(moving ? ANIM.run : ANIM.idle);
        });
    }

    /** 死亡：播放 die（不循环） */
    public playDie(): void {
        if (!this._ready || !this._skeleton) {
            return;
        }
        this._dead = true;
        this._skillPlaying = false;
        this.clearCompleteListener();
        this.setAnim(ANIM.die, false);
    }

    private clearCompleteListener(): void {
        // Spine 监听无法置 null 时用空函数覆盖
        this._skeleton?.setCompleteListener(() => {
            /* no-op */
        });
    }

    public resetAlive(): void {
        this._dead = false;
        this._skillPlaying = false;
        if (this._ready) {
            this.playLoop(ANIM.idle);
        }
    }

    private hideLegacySprite(): void {
        const spComp = this.getComponent(Sprite);
        if (spComp) {
            spComp.enabled = false;
        }
    }

    private ensureSpineNode(): void {
        let n = this.node.getChildByName('Spine');
        if (!n) {
            n = new Node('Spine');
            n.layer = this.node.layer;
            n.addComponent(UITransform);
            this.node.addChild(n);
            // 放在 Name 之下、作为主视觉
            n.setSiblingIndex(0);
        }
        n.setScale(this.displayScale, this.displayScale, 1);
        this._spineNode = n;
    }

    private loadSkeleton(): void {
        assetManager.loadAny({ uuid: this.skeletonUuid }, (err, data) => {
            if (err || !data || !this.isValid) {
                console.warn('[ZhengHangSpineView] Spine 加载失败', this.skeletonUuid, err);
                return;
            }
            const skeletonData = data as sp.SkeletonData;
            if (!this._spineNode?.isValid) {
                this.ensureSpineNode();
            }
            const node = this._spineNode!;
            let sk = node.getComponent(sp.Skeleton);
            if (!sk) {
                sk = node.addComponent(sp.Skeleton);
            }
            sk.skeletonData = skeletonData;
            sk.premultipliedAlpha = false;
            this._skeleton = sk;
            this._ready = true;
            this.playLoop(ANIM.idle);
        });
    }

    private resolveMoving(): boolean {
        if (this.motor) {
            return this.motor.isMoving;
        }
        // 局内：从同场景 HeroMotor 找（RunDirector 挂在 Canvas）
        const motors = this.node.scene?.getComponentsInChildren(HeroMotor) ?? [];
        for (const m of motors) {
            if (m.target === this.node || !m.target) {
                return m.isMoving;
            }
        }
        return false;
    }

    /**
     * 面向规则：
     * 1) 场上有存活怪 → 始终朝最近怪（比世界坐标 X）
     * 2) 无怪 → 向哪边走面向哪边（HeroMotor.facing）
     */
    private syncFacing(): void {
        if (!this._spineNode) {
            return;
        }
        let faceX: number | null = this.findNearestEnemyFaceX();
        if (faceX == null) {
            const motor = this.resolveMotor();
            const fx = motor?.facing.x ?? 0;
            if (Math.abs(fx) < 0.01) {
                return;
            }
            faceX = fx;
        }
        // Spine 默认朝右；向左时翻面
        const sx = Math.abs(this.displayScale) * (faceX < 0 ? -1 : 1);
        this._spineNode.setScale(sx, this.displayScale, 1);
    }

    /** 最近存活怪相对英雄的水平方向；无怪返回 null */
    private findNearestEnemyFaceX(): number | null {
        const root = this.enemyRoot;
        if (!root?.isValid) {
            return null;
        }
        this.node.getWorldPosition(this._heroWorld);
        let bestD = Number.MAX_VALUE;
        let bestDx = 0;
        let found = false;
        for (const child of root.children) {
            if (!child?.isValid || !child.active) continue;
            const e = child.getComponent(EnemyView);
            if (!e?.alive) continue;
            child.getWorldPosition(this._enemyWorld);
            const dx = this._enemyWorld.x - this._heroWorld.x;
            const dy = this._enemyWorld.y - this._heroWorld.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD) {
                bestD = d2;
                bestDx = dx;
                found = true;
            }
        }
        if (!found) {
            return null;
        }
        if (Math.abs(bestDx) < 0.5) {
            // 几乎正上/正下：保持当前朝向
            return null;
        }
        return bestDx;
    }

    private resolveMotor(): HeroMotor | null {
        if (this.motor) {
            return this.motor;
        }
        const motors = this.node.scene?.getComponentsInChildren(HeroMotor) ?? [];
        for (const m of motors) {
            if (m.target === this.node || !m.target) {
                return m;
            }
        }
        return null;
    }

    private playLoop(name: string): void {
        if (this._current === name) {
            return;
        }
        this.setAnim(name, true);
    }

    private setAnim(name: string, loop: boolean): void {
        if (!this._skeleton) {
            return;
        }
        this._current = name;
        this._skeleton.setAnimation(0, name, loop);
    }
}
