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
import { resolveFaceSign } from './zhengHangFacing';

const { ccclass, property } = _decorator;

/**
 * arts/characters 下各角色 Spine SkeletonData UUID。
 * 苏墨 ↔ 顾无妄素材已对调：苏墨用 guanfeng，顾无妄用 zuoci_2。
 */
export const HERO_SPINE_UUID: Record<string, string> = {
    zheng_hang: 'c8467a8f-555c-4b0f-ad8d-a849db07c158',
    su_mo: '5da13a7a-ee77-4006-b582-9e5a1d7e5993',
    gu_wu_wang: '4c3c9b7c-7141-4e4d-982a-b83489db42f2',
};

const ANIM = {
    idle: 'idle',
    run: 'run',
    skill: 'win',
    die: 'die',
} as const;

/**
 * 英雄 Spine 表现（郑夯/苏墨/顾无妄共用）：站立 idle / 移动 run / 技能 win / 死亡 die。
 *
 * 面向：
 * - 有存活怪：始终朝最近怪；无怪：跟行走方向
 * - 默认立绘朝左；右侧目标时对 Spine 节点做 X 镜像
 */
@ccclass('ZhengHangSpineView')
export class ZhengHangSpineView extends Component {
    @property(HeroMotor)
    motor: HeroMotor | null = null;

    /** 敌人根节点（由 RunDirector 注入） */
    @property(Node)
    enemyRoot: Node | null = null;

    @property
    skeletonUuid = HERO_SPINE_UUID.zheng_hang;

    /** 相对缩放 */
    @property
    displayScale = 0.55;

    /**
     * 骨骼默认是否朝右。
     * 预制体默认朝左；若改资源可在编辑器勾选。
     */
    @property
    artFacesRight = false;

    private _skeleton: sp.Skeleton | null = null;
    private _spineNode: Node | null = null;
    private _ready = false;
    private _dead = false;
    private _skillPlaying = false;
    private _current = '';
    private _faceSign = 1;
    /** 异步加载世代号：避免选苏墨后郑夯回调覆盖 */
    private _loadToken = 0;
    private _configured = false;
    private readonly _heroWorld = new Vec3();
    private readonly _enemyWorld = new Vec3();
    private readonly _heroLocal = new Vec3();
    private readonly _enemyLocal = new Vec3();

    onLoad(): void {
        this.hideLegacySprite();
        this.ensureSpineNode();
        // 不在此处默认加载郑夯：等 RunDirector.configureHero，避免竞态覆盖
        if (this._configured) {
            return;
        }
        const sk = this._spineNode?.getComponent(sp.Skeleton);
        if (sk?.skeletonData) {
            this._skeleton = sk;
            sk.premultipliedAlpha = false;
            this._ready = true;
            this.playLoop(ANIM.idle);
        }
    }

    onEnable(): void {
        if (this._ready && !this._dead) {
            this.playLoop(ANIM.idle);
            this.syncFacing(true);
        }
    }

    update(): void {
        if (!this._ready || this._dead) {
            return;
        }
        if (!this._skillPlaying) {
            const moving = this.resolveMoving();
            this.playLoop(moving ? ANIM.run : ANIM.idle);
        }
        // 技能期间也要持续面向最近怪
        this.syncFacing(false);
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
        this._skeleton?.setCompleteListener(() => {
            /* no-op */
        });
    }

    public resetAlive(): void {
        this._dead = false;
        this._skillPlaying = false;
        if (this._ready) {
            this.playLoop(ANIM.idle);
            this.syncFacing(true);
        }
    }

    /** 按角色切换骨骼；uuid 变化时重新加载（带加载世代，防异步回写错角） */
    public configureHero(heroId: string): void {
        const uuid = HERO_SPINE_UUID[heroId];
        if (!uuid) {
            return;
        }
        this._configured = true;
        if (this.skeletonUuid === uuid && this._ready && this._skeleton?.skeletonData) {
            return;
        }
        this.skeletonUuid = uuid;
        this._ready = false;
        this._current = '';
        this._skeleton = null;
        this.ensureSpineNode();
        const sk = this._spineNode?.getComponent(sp.Skeleton);
        if (sk) {
            sk.skeletonData = null;
        }
        this.loadSkeleton();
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
            const ui = n.addComponent(UITransform);
            ui.setContentSize(160, 180);
            ui.setAnchorPoint(0.5, 0);
            this.node.addChild(n);
            n.setSiblingIndex(0);
            n.setPosition(0, 0, 0);
        }
        this._spineNode = n;
        this.applyFaceScale(this._faceSign);
    }

    private loadSkeleton(): void {
        const wantUuid = this.skeletonUuid;
        const token = ++this._loadToken;
        assetManager.loadAny({ uuid: wantUuid }, (err, data) => {
            if (token !== this._loadToken || this.skeletonUuid !== wantUuid) {
                return;
            }
            if (err || !data || !this.isValid) {
                console.warn('[ZhengHangSpineView] Spine 加载失败', wantUuid, err);
                return;
            }
            if (!this._spineNode?.isValid) {
                this.ensureSpineNode();
            }
            const node = this._spineNode!;
            let sk = node.getComponent(sp.Skeleton);
            if (!sk) {
                sk = node.addComponent(sp.Skeleton);
            }
            sk.skeletonData = data as sp.SkeletonData;
            sk.premultipliedAlpha = false;
            this._skeleton = sk;
            this._ready = true;
            this._current = '';
            this.playLoop(ANIM.idle);
            this.syncFacing(true);
        });
    }

    private resolveMoving(): boolean {
        return this.resolveMotor()?.isMoving ?? false;
    }

    /**
     * 面向：有怪朝最近怪；无怪朝移动方向。
     * @param force 即使符号未变也写回 scale（初始化用）
     */
    private syncFacing(force: boolean): void {
        if (!this._spineNode) {
            return;
        }
        const enemyDx = this.findNearestEnemyDx();
        const moveDx = this.resolveMotor()?.facing.x ?? 0;
        const sign = resolveFaceSign(enemyDx, moveDx, this.artFacesRight);
        if (sign === 0) {
            if (force) {
                this.applyFaceScale(this._faceSign || 1);
            }
            return;
        }
        if (!force && sign === this._faceSign) {
            return;
        }
        this._faceSign = sign;
        this.applyFaceScale(sign);
    }

    private applyFaceScale(sign: number): void {
        if (!this._spineNode) {
            return;
        }
        const s = Math.abs(this.displayScale) * (sign >= 0 ? 1 : -1);
        this._spineNode.setScale(s, Math.abs(this.displayScale), 1);
    }

    /**
     * 最近存活怪相对英雄的水平位移。
     * 优先用与英雄同一父节点下的本地 X（避免 Canvas/相机干扰）；否则退回世界 X。
     */
    private findNearestEnemyDx(): number | null {
        const root = this.enemyRoot;
        if (!root?.isValid) {
            return null;
        }
        const parent = this.node.parent;
        let bestD = Number.MAX_VALUE;
        let bestDx = 0;
        let found = false;

        if (parent?.isValid) {
            this.node.getPosition(this._heroLocal);
            for (const child of root.children) {
                if (!child?.isValid || !child.active) continue;
                const e = child.getComponent(EnemyView);
                if (!e?.alive) continue;
                // 敌人与英雄同挂 GameLayer 时直接比本地坐标；否则把世界坐标转回父节点本地
                if (child.parent === parent) {
                    child.getPosition(this._enemyLocal);
                } else {
                    child.getWorldPosition(this._enemyWorld);
                    parent.inverseTransformPoint(this._enemyLocal, this._enemyWorld);
                }
                const dx = this._enemyLocal.x - this._heroLocal.x;
                const dy = this._enemyLocal.y - this._heroLocal.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < bestD) {
                    bestD = d2;
                    bestDx = dx;
                    found = true;
                }
            }
        } else {
            this.node.getWorldPosition(this._heroWorld);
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
        }

        return found ? bestDx : null;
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
