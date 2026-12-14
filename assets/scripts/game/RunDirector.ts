import {
    _decorator,
    Button,
    Color,
    Component,
    Label,
    Node,
    Sprite,
    SpriteFrame,
    UITransform,
    Vec3,
    Widget,
    UIOpacity,
    tween,
    Tween,
    director,
    resources,
} from 'cc';
import { ConfigRepository } from '../data/ConfigRepository';
import { GameEvents } from '../core/GameEvents';
import { HeroMotor } from './HeroMotor';
import { RunSession } from './RunSession';
import type { DoorDir } from './FloorMap';
import { HeroRuntimeState } from './HeroRuntimeState';
import { WeaponOrbitAttack } from './WeaponOrbitAttack';
import { CombatTouchAttack } from './CombatTouchAttack';
import { FloatingText } from '../view/ui/FloatingText';
import { WeaponCdSlotView } from '../view/ui/WeaponCdSlotView';
import { ExpBarView } from '../view/ui/ExpBarView';
import { VirtualJoystickView } from '../view/ui/VirtualJoystickView';
import { SkillButtonsView } from '../view/ui/SkillButtonsView';
import { GearMenuView } from '../view/ui/GearMenuView';
import { HudView } from '../view/ui/HudView';
import { UpgradePickPanelView } from '../view/ui/UpgradePickPanelView';
import { BackpackPanelView } from '../view/ui/BackpackPanelView';
import { ConfirmPopupView } from '../view/ui/ConfirmPopupView';
import { HeroView } from '../view/combat/HeroView';
import { HERO_SPINE_UUID, ZhengHangSpineView } from '../view/combat/ZhengHangSpineView';
import { EnemyView } from '../view/combat/EnemyView';
import { EnemyMotor } from '../view/combat/EnemyMotor';
import { CombatDebugDraw } from '../view/combat/CombatDebugDraw';
import type { HeroConfig, MonsterConfig } from '../data/ConfigTypes';
import { UpgradePickLogic, type RolledUpgradeCard, type RunUpgradeMods } from '../logic/UpgradePickLogic';
import { BackpackLogic } from '../logic/BackpackLogic';
import { WeaponCatalog } from '../data/WeaponCatalog';

const { ccclass, property } = _decorator;

const FALLBACK_MONSTERS: MonsterConfig[] = [
    { id: 'N1', displayName: '乱兵', baseHp: 30, baseAtk: 6, baseExp: 6, moveSpeed: 90, behavior: 'melee' },
    { id: 'N2', displayName: '伏弩手', baseHp: 24, baseAtk: 5, baseExp: 7, moveSpeed: 60, behavior: 'ranged' },
    { id: 'N3', displayName: '符犬', baseHp: 36, baseAtk: 8, baseExp: 7, moveSpeed: 120, behavior: 'melee' },
    { id: 'N4', displayName: '香雾役', baseHp: 28, baseAtk: 6, baseExp: 8, moveSpeed: 80, behavior: 'melee' },
];

const ENEMY_COLORS = [
    new Color(200, 70, 70, 255),
    new Color(70, 120, 190, 255),
    new Color(190, 120, 40, 255),
    new Color(140, 80, 170, 255),
];

const ALL_DIRS: DoorDir[] = ['left', 'right', 'up', 'down'];

/** 门在 Room 本地坐标（铺满 1334×750）：左右竖门、上下横门贴边 */
const DOOR_LOCAL: Record<DoorDir, { x: number; y: number }> = {
    left: { x: -640, y: 0 },
    right: { x: 640, y: 0 },
    up: { x: 0, y: 350 },
    down: { x: 0, y: -350 },
};

const ROOM_SIZE = { width: 1334, height: 750 };

/** 出生点相对门口向内偏移 */
const SPAWN_INSET = 90;

const FALLBACK_HERO: HeroConfig = {
    id: 'zheng_hang',
    displayName: '郑夯',
    maxHp: 120,
    moveSpeed: 100,
    qiMax: 100,
    qiOnHit: 8,
    qiOnKill: 12,
    qiOnHurt: 10,
    weaponPoolId: 'pool_zheng_hang',
};

/**
 * 局内导演：选角、投掷武器、刷怪、四向门换房、受击扣血接 HUD。
 */
@ccclass('RunDirector')
export class RunDirector extends Component {
    @property(Node)
    heroNode: Node | null = null;

    @property(Node)
    roomNode: Node | null = null;

    @property(Node)
    doorLeft: Node | null = null;

    @property(Node)
    doorRight: Node | null = null;

    @property(Node)
    doorUp: Node | null = null;

    @property(Node)
    doorDown: Node | null = null;

    @property(Node)
    enemyRoot: Node | null = null;

    @property(VirtualJoystickView)
    joystick: VirtualJoystickView | null = null;

    @property(HeroMotor)
    heroMotor: HeroMotor | null = null;

    @property(SkillButtonsView)
    skillButtons: SkillButtonsView | null = null;

    @property(Button)
    bagButton: Button | null = null;

    @property(GearMenuView)
    gearMenu: GearMenuView | null = null;

    @property(HudView)
    hudView: HudView | null = null;

    @property(Label)
    stageLabel: Label | null = null;

    @property(Label)
    goldLabel: Label | null = null;

    @property(Label)
    soulLabel: Label | null = null;

    @property(Label)
    hintLabel: Label | null = null;

    @property
    mainMenuSceneName = 'MainMenu';

    @property
    doorEnterDistance = 100;

    private _aliveCount = 0;
    private _doorsOpen = false;
    private _roomBusy = false;
    private _doorCooldown = 0;
    private readonly _heroPos = new Vec3();
    private readonly _doorPos = new Vec3();
    private readonly _roomLockPos = new Vec3();
    private readonly _gameLayerLockPos = new Vec3();
    private _gameLayer: Node | null = null;
    private _heroRuntime: HeroRuntimeState | null = null;
    private _weaponAtk: WeaponOrbitAttack | null = null;
    /** 本房激活的出口方向（清房后可进） */
    private _activeDoors: DoorDir[] = ['left', 'right'];
    private readonly _doorNodes: Partial<Record<DoorDir, Node>> = {};
    private _bagView: BackpackPanelView | null = null;
    private _bagOpen = false;
    private _toastNode: Node | null = null;
    private _toastLabel: Label | null = null;
    private _toastOpacity: UIOpacity | null = null;
    private _toastSeq = 0;
    private _weaponCdSlot: WeaponCdSlotView | null = null;
    private readonly _pauseReasons = new Set<string>();
    private _expBarView: ExpBarView | null = null;
    private _upgradePanel: UpgradePickPanelView | null = null;
    private _roomClearPopup: ConfirmPopupView | null = null;
    private _failPopup: ConfirmPopupView | null = null;
    private _upgradeMods: RunUpgradeMods = UpgradePickLogic.createMods();
    private _upgradeChoices: RolledUpgradeCard[] = [];
    private _upgradeQueue = 0;
    /** 仅 Boss 房清空后待确认进下一关 */
    private _pendingBossClear = false;
    private _backpack: BackpackLogic = new BackpackLogic(20, 5);
    private _heroSpriteFrame: SpriteFrame | null = null;

    onLoad(): void {
        this.lockPlayfield();
        this.hideRunChrome();
        this.ensureEnemyRoot();
        this.ensureFourDoors();
        this.expandRoomToFullscreen();
        this.initHeroRuntime();
        this.bindButtons();
        this.applySelectedHero();
        this.wireMotor();
        this.wireGear();
        this.wireWeaponAttack();
        this.wireCombatDebugDraw();
        this.initBackpack();
        this.ensureWeaponCdSlot();
        this.ensureExpBar();
        this.ensureUiPanels();
        this.refreshHud();
        this.emitHeroBars();
        this.startRoom();
    }

    /** 隐藏角色名、右上圣物四槽、正中常驻提示 */
    private hideRunChrome(): void {
        const name = this.heroNode?.getChildByName('Name');
        if (name) name.active = false;
        const relics = this.node.getChildByName('RelicSlots');
        if (relics) relics.active = false;
        if (this.hintLabel) {
            this.hintLabel.node.active = false;
        }
        const hintNode = this.node.getChildByName('HintLabel');
        if (hintNode) hintNode.active = false;
    }

    /** 房间铺满设计分辨率，避免四周留黑 */
    private expandRoomToFullscreen(): void {
        if (!this.roomNode) return;
        const ui = this.roomNode.getComponent(UITransform);
        if (ui) {
            ui.setContentSize(ROOM_SIZE.width, ROOM_SIZE.height);
        }
        const sp = this.roomNode.getComponent(Sprite);
        if (sp) {
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
        }
        if (this._gameLayer) {
            const gui = this._gameLayer.getComponent(UITransform);
            if (gui) {
                gui.setContentSize(ROOM_SIZE.width, ROOM_SIZE.height);
            }
        }
        // 门贴到新边缘
        for (const dir of ALL_DIRS) {
            const n = this._doorNodes[dir];
            if (!n?.isValid) continue;
            const pos = DOOR_LOCAL[dir];
            n.setPosition(pos.x, pos.y, 0);
        }
    }

    update(dt: number): void {
        this.enforcePlayfieldLock();
        this.syncAliveFromScene();
        if (this._doorCooldown > 0) {
            this._doorCooldown = Math.max(0, this._doorCooldown - dt);
        }
        if (this._roomBusy || this.isGamePaused) {
            return;
        }
        this._heroRuntime?.tick(dt);
        this.checkDoorEnter();
    }

    private lockPlayfield(): void {
        this._gameLayer = this.roomNode?.parent ?? null;
        if (this._gameLayer) {
            this._gameLayer.getPosition(this._gameLayerLockPos);
            const widget = this._gameLayer.getComponent(Widget);
            if (widget) widget.enabled = false;
        }
        if (this.roomNode) {
            this.roomNode.getPosition(this._roomLockPos);
            const widget = this.roomNode.getComponent(Widget);
            if (widget) widget.enabled = false;
        }
    }

    private enforcePlayfieldLock(): void {
        if (this._gameLayer?.isValid) {
            this._gameLayer.setPosition(this._gameLayerLockPos);
        }
        if (this.roomNode?.isValid) {
            this.roomNode.setPosition(this._roomLockPos);
        }
    }

    private ensureEnemyRoot(): void {
        if (this.enemyRoot || !this.roomNode) {
            return;
        }
        const n = new Node('Enemies');
        n.layer = this.roomNode.layer;
        n.addComponent(UITransform).setContentSize(10, 10);
        this.roomNode.addChild(n);
        this.enemyRoot = n;
    }

    /** 场景原先只有左右门——补齐上下，并统一登记 */
    private ensureFourDoors(): void {
        if (!this.roomNode) {
            return;
        }
        this._doorNodes.left = this.doorLeft ?? this.roomNode.getChildByName('DoorLeft');
        this._doorNodes.right = this.doorRight ?? this.roomNode.getChildByName('DoorRight');
        this._doorNodes.up = this.doorUp ?? this.roomNode.getChildByName('DoorUp');
        this._doorNodes.down = this.doorDown ?? this.roomNode.getChildByName('DoorDown');

        if (!this._doorNodes.up) {
            this._doorNodes.up = this.createDoorNode('DoorUp', 'up');
        }
        if (!this._doorNodes.down) {
            this._doorNodes.down = this.createDoorNode('DoorDown', 'down');
        }

        this.doorLeft = this._doorNodes.left ?? null;
        this.doorRight = this._doorNodes.right ?? null;
        this.doorUp = this._doorNodes.up ?? null;
        this.doorDown = this._doorNodes.down ?? null;

        for (const dir of ALL_DIRS) {
            const n = this._doorNodes[dir];
            if (!n) continue;
            const pos = DOOR_LOCAL[dir];
            n.setPosition(pos.x, pos.y, 0);
            n.active = true;
        }
        this.normalizeDoorVisuals();
    }

    private createDoorNode(name: string, dir: DoorDir): Node {
        const template = this._doorNodes.left ?? this._doorNodes.right;
        const n = new Node(name);
        n.layer = this.roomNode!.layer;
        const ui = n.addComponent(UITransform);
        // 左右：竖条；上下：横条。不要再旋转，否则方位看起来反了
        if (dir === 'up' || dir === 'down') {
            ui.setContentSize(140, 36);
        } else {
            ui.setContentSize(36, 140);
        }
        n.setRotationFromEuler(0, 0, 0);
        const sp = n.addComponent(Sprite);
        const tplSp = template?.getComponent(Sprite);
        if (tplSp?.spriteFrame) {
            sp.spriteFrame = tplSp.spriteFrame;
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
        }
        sp.color = new Color(120, 95, 70, 180);
        // 方向字，避免上下看错
        const tag = new Node('DirTag');
        tag.layer = n.layer;
        tag.addComponent(UITransform).setContentSize(40, 28);
        const lab = tag.addComponent(Label);
        lab.string = { left: '左', right: '右', up: '上', down: '下' }[dir];
        lab.fontSize = 22;
        lab.lineHeight = 28;
        lab.color = Color.WHITE;
        n.addChild(tag);
        this.roomNode!.addChild(n);
        return n;
    }

    /** 校正已有左右门尺寸，并给上下门补标签 */
    private normalizeDoorVisuals(): void {
        for (const dir of ALL_DIRS) {
            const n = this._doorNodes[dir];
            if (!n?.isValid) continue;
            n.setRotationFromEuler(0, 0, 0);
            const ui = n.getComponent(UITransform);
            if (ui) {
                if (dir === 'up' || dir === 'down') {
                    ui.setContentSize(140, 36);
                } else {
                    ui.setContentSize(36, 140);
                }
            }
            let tag = n.getChildByName('DirTag');
            if (!tag) {
                tag = new Node('DirTag');
                tag.layer = n.layer;
                tag.addComponent(UITransform).setContentSize(40, 28);
                const lab = tag.addComponent(Label);
                lab.string = { left: '左', right: '右', up: '上', down: '下' }[dir];
                lab.fontSize = 22;
                lab.lineHeight = 28;
                lab.color = Color.WHITE;
                n.addChild(tag);
            }
        }
    }

    private initHeroRuntime(): void {
        const id = RunSession.selectedHeroId;
        let cfg: HeroConfig = { ...FALLBACK_HERO, id };
        if (ConfigRepository.isLoaded) {
            try {
                cfg = ConfigRepository.getHero(id);
            } catch {
                /* keep fallback */
            }
        } else {
            const names: Record<string, string> = {
                zheng_hang: '郑夯',
                su_mo: '苏墨',
                gu_wu_wang: '顾无妄',
            };
            const hps: Record<string, number> = { zheng_hang: 120, su_mo: 85, gu_wu_wang: 95 };
            cfg = {
                ...FALLBACK_HERO,
                id,
                displayName: names[id] ?? id,
                maxHp: hps[id] ?? 120,
            };
        }
        this._heroRuntime = new HeroRuntimeState(cfg);
        this._heroRuntime.bindMods(this._upgradeMods);
        if (!this.hudView) {
            this.hudView = this.node.getComponentInChildren(HudView);
        }
    }

    private initBackpack(): void {
        const cap = ConfigRepository.isLoaded
            ? ConfigRepository.getGameConst().backpackCapacity
            : 20;
        const slots = ConfigRepository.isLoaded
            ? ConfigRepository.getGameConst().maxEquippedWeapons
            : 5;
        this._backpack = new BackpackLogic(cap, slots);
        // 开局武器已在 wireWeaponAttack 随机并发装；此处与环绕武器同步入装备栏
        const wid = this._weaponAtk?.currentWeaponId || 'kai_shan_fu';
        const name = this._weaponAtk?.displayName ?? '开山斧';
        this._backpack.equipStarter({
            id: wid,
            displayName: name,
            quality: 'fan',
        });
        this.syncOrbitWeapons();
    }

    /** 装备栏 → 环绕武器（最多 5，均分周身） */
    private syncOrbitWeapons(): void {
        if (!this._weaponAtk) return;
        const heroId = RunSession.selectedHeroId;
        const specs = this._backpack.equippedWeapons().map((it) => {
            const def =
                WeaponCatalog.getWeapon(heroId, it.id) ?? WeaponCatalog.pickRandom(heroId);
            return { def, quality: it.quality };
        });
        if (specs.length === 0) {
            specs.push({ def: WeaponCatalog.pickRandom(heroId), quality: 'fan' });
        }
        this._weaponAtk.setEquippedWeapons(specs);
        this._weaponAtk.applyUpgradeMods(
            this._upgradeMods.weaponDamagePct,
            this._upgradeMods.attackSpeedPct,
        );
        this._weaponCdSlot?.refreshFromAttack();
    }

    private ensureUiPanels(): void {
        this._upgradePanel = UpgradePickPanelView.attachToCanvas(this.node);
        this._bagView = BackpackPanelView.attachToCanvas(this.node);
        this._roomClearPopup = ConfirmPopupView.attachToCanvas(this.node, 'RoomClearPopup');
        this._failPopup = ConfirmPopupView.attachToCanvas(this.node, 'FailPopup');
    }

    private bindButtons(): void {
        this.bagButton?.node.on(Button.EventType.CLICK, this.onClickBag, this);
        if (this.skillButtons) {
            this.skillButtons.bindButtonClicks();
            this.skillButtons.node.on(GameEvents.SKILL_ATTACK_REQUEST, this.onAttackSkill, this);
            this.skillButtons.node.on(GameEvents.SKILL_DEFEND_REQUEST, this.onDefendSkill, this);
        }
    }

    private wireWeaponAttack(): void {
        const legacy = this.getComponent(CombatTouchAttack);
        if (legacy) {
            legacy.enabled = false;
        }
        let atk = this.getComponent(WeaponOrbitAttack);
        if (!atk) {
            atk = this.addComponent(WeaponOrbitAttack);
        }
        atk.heroNode = this.heroNode;
        atk.enemyRoot = this.enemyRoot;
        // 子弹挂 GameLayer；环绕武器本身挂在 Hero 下（见 WeaponOrbitAttack）
        atk.visualParent = this.heroNode?.parent ?? this._gameLayer;
        const spriteSrc =
            this.doorLeft?.getComponent(Sprite) ??
            this.heroNode?.getComponent(Sprite) ??
            null;
        // 选角时从本角 9 种武器中随机发 1 把凡品（draft-weapons.md）
        const starter = WeaponCatalog.pickRandom(RunSession.selectedHeroId);
        atk.configure(
            RunSession.selectedHeroId,
            () => {
                // 飘字由 EnemyView.onDamaged 统一弹出，避免重复
                this._heroRuntime?.onWeaponHit();
                this.emitHeroBars();
            },
            spriteSrc,
            starter,
        );
        atk.applyUpgradeMods(this._upgradeMods.weaponDamagePct, this._upgradeMods.attackSpeedPct);
        this._weaponAtk = atk;
    }

    /** 浏览 showFPS 打开时进入调试模式，绘制碰撞(红)/攻击范围(蓝) */
    private wireCombatDebugDraw(): void {
        let draw = this.getComponent(CombatDebugDraw);
        if (!draw) {
            draw = this.addComponent(CombatDebugDraw);
        }
        draw.heroNode = this.heroNode;
        draw.enemyRoot = this.enemyRoot;
        draw.weaponAttack = this._weaponAtk;
        draw.drawParent = this.heroNode?.parent ?? this._gameLayer;
    }

    private ensureWeaponCdSlot(): void {
        if (!this._weaponAtk) return;
        const src =
            this.doorLeft?.getComponent(Sprite) ??
            this.heroNode?.getComponent(Sprite) ??
            null;
        this._weaponCdSlot = WeaponCdSlotView.attachToCanvas(this.node, this._weaponAtk, src);
    }

    private ensureExpBar(): void {
        // 清掉旧的手写 ExpBar 节点，改用预制体视图
        const old = this.node.getChildByName('ExpBar');
        if (old && !old.getComponent(ExpBarView)) {
            old.destroy();
        }
        const src =
            this.doorLeft?.getComponent(Sprite) ??
            this.heroNode?.getComponent(Sprite) ??
            null;
        this._expBarView = ExpBarView.attachToCanvas(this.node, src);
        this._expBarView.refresh();
    }

    private refreshExpBar(): void {
        if (!this._expBarView) {
            return;
        }
        this._expBarView.refresh();
    }

    private wireMotor(): void {
        if (!this.heroMotor) return;
        if (this.joystick) this.heroMotor.joystick = this.joystick;
        if (this.heroNode) this.heroMotor.target = this.heroNode;
        if (this.roomNode) {
            const ui = this.roomNode.getComponent(UITransform);
            if (ui) this.heroMotor.moveBounds = ui;
        }
    }

    private wireGear(): void {
        if (this.gearMenu) {
            this.gearMenu.heroMotor = this.heroMotor;
            this.gearMenu.mainMenuSceneName = this.mainMenuSceneName;
            this.gearMenu.pauseHost = this;
        }
    }

    /** 统一暂停：背包/齿轮/设置等；停止局内更新与战斗组件 */
    public setGamePaused(reason: string, paused: boolean): void {
        if (paused) this._pauseReasons.add(reason);
        else this._pauseReasons.delete(reason);
        const isPaused = this._pauseReasons.size > 0;
        if (this.heroMotor) this.heroMotor.enabled = !isPaused;
        if (this._weaponAtk) this._weaponAtk.enabled = !isPaused;
        if (this.enemyRoot?.isValid) {
            for (const child of this.enemyRoot.children) {
                const m = child.getComponent(EnemyMotor);
                if (m) m.enabled = !isPaused;
            }
        }
        this._bagOpen = this._pauseReasons.has('bag');
    }

    public get isGamePaused(): boolean {
        return this._pauseReasons.size > 0;
    }

    private applySelectedHero(): void {
        const heroId = RunSession.selectedHeroId;
        const name = this._heroRuntime?.config.displayName ?? heroId;
        const speed = 180 + (this._heroRuntime?.config.moveSpeed ?? 100);
        if (this.heroMotor) this.heroMotor.moveSpeed = speed;
        const heroView = this.heroNode?.getComponent(HeroView);
        if (heroView) {
            heroView.heroId = heroId;
            // Run 场景不展示角色名
            heroView.applyDisplayName('');
        }
        const nameNode = this.heroNode?.getChildByName('Name');
        if (nameNode) nameNode.active = false;
        this.applyHeroSpine(heroId);
        void name;
    }

    /** 郑夯/苏墨/顾无妄：挂载 Spine 表现并绑定移动组件 */
    private applyHeroSpine(heroId: string): void {
        if (!this.heroNode?.isValid) return;
        let spineView = this.heroNode.getComponent(ZhengHangSpineView);
        const hasSpine = !!HERO_SPINE_UUID[heroId];
        if (!hasSpine) {
            if (spineView) {
                spineView.enabled = false;
                const spineNode = this.heroNode.getChildByName('Spine');
                if (spineNode) spineNode.active = false;
            }
            const sp = this.heroNode.getComponent(Sprite);
            if (sp) sp.enabled = true;
            this.applyHeroSprite(heroId);
            return;
        }
        if (!spineView) {
            spineView = this.heroNode.addComponent(ZhengHangSpineView);
        }
        spineView.enabled = true;
        spineView.motor = this.heroMotor;
        spineView.enemyRoot = this.enemyRoot;
        spineView.configureHero(heroId);
        spineView.resetAlive();
        const spineNode = this.heroNode.getChildByName('Spine');
        if (spineNode) spineNode.active = true;
        const sp = this.heroNode.getComponent(Sprite);
        if (sp) sp.enabled = false;
        // 仍加载静态图供 HUD/飘字等引用
        this.applyHeroSprite(heroId);
    }

    private playZhengHangSkillAnim(): void {
        this.heroNode?.getComponent(ZhengHangSpineView)?.playSkill();
    }

    private applyHeroSprite(heroId: string): void {
        if (!this.heroNode) return;
        resources.load(`heroes/${heroId}/spriteFrame`, SpriteFrame, (err, sf) => {
            if (err || !sf || !this.heroNode?.isValid) {
                console.warn('[RunDirector] 英雄贴图加载失败', heroId, err);
                return;
            }
            this._heroSpriteFrame = sf;
            const heroView = this.heroNode.getComponent(HeroView);
            if (heroView) {
                heroView.applySpriteFrame(sf);
                return;
            }
            const spComp = this.heroNode.getComponent(Sprite);
            if (!spComp) return;
            spComp.spriteFrame = sf;
            spComp.sizeMode = Sprite.SizeMode.CUSTOM;
            this.heroNode.getComponent(UITransform)?.setContentSize(96, 128);
        });
    }

    private refreshHud(): void {
        if (this.stageLabel) {
            this.stageLabel.string = `第${RunSession.stage}关 · ${RunSession.roomIndex}/${RunSession.roomTotal}`;
        }
        if (this.goldLabel) this.goldLabel.string = `金 ${RunSession.gold}`;
        if (this.soulLabel) this.soulLabel.string = `魂 ${RunSession.souls}`;
        this.refreshExpBar();
    }

    private emitHeroBars(): void {
        const rt = this._heroRuntime;
        if (!rt) return;
        const hpPayload = { current: Math.ceil(rt.hp), max: rt.maxHp };
        const qiPayload = { current: Math.ceil(rt.qi), max: rt.config.qiMax };
        const hudNode = this.hudView?.node;
        if (hudNode?.isValid) {
            hudNode.emit(GameEvents.HERO_HP_CHANGED, hpPayload);
            hudNode.emit(GameEvents.HERO_QI_CHANGED, qiPayload);
        }
        this.hudView?.applyHp(hpPayload.current, hpPayload.max);
        this.hudView?.applyQi(qiPayload.current, qiPayload.max);
    }

    private setHint(text: string): void {
        // 正中常驻提示关闭；改左上角弹出后淡出
        if (this.hintLabel) {
            this.hintLabel.node.active = false;
        }
        this.showToast(text);
    }

    private ensureToast(): void {
        if (this._toastNode?.isValid) {
            return;
        }
        const n = new Node('ToastHint');
        n.layer = this.node.layer;
        n.addComponent(UITransform).setContentSize(420, 40);
        const lab = n.addComponent(Label);
        lab.fontSize = 22;
        lab.lineHeight = 28;
        lab.color = Color.WHITE;
        lab.horizontalAlign = Label.HorizontalAlign.LEFT;
        lab.overflow = Label.Overflow.SHRINK;
        const op = n.addComponent(UIOpacity);
        op.opacity = 0;
        // 左上角：Canvas 中心坐标系
        n.setPosition(-520, 320, 0);
        this.node.addChild(n);
        n.setSiblingIndex(this.node.children.length - 1);
        this._toastNode = n;
        this._toastLabel = lab;
        this._toastOpacity = op;
    }

    private showToast(text: string): void {
        this.ensureToast();
        if (!this._toastNode || !this._toastLabel || !this._toastOpacity) {
            return;
        }
        this._toastSeq += 1;
        const seq = this._toastSeq;
        this._toastLabel.string = text;
        this._toastNode.active = true;
        this._toastOpacity.opacity = 255;
        // 从上往下弹入
        this._toastNode.setPosition(-520, 360, 0);
        Tween.stopAllByTarget(this._toastNode);
        Tween.stopAllByTarget(this._toastOpacity);
        tween(this._toastNode)
            .to(0.22, { position: new Vec3(-520, 300, 0) })
            .start();
        tween(this._toastOpacity)
            .delay(2.5)
            .to(0.5, { opacity: 0 })
            .call(() => {
                if (seq === this._toastSeq && this._toastNode?.isValid) {
                    this._toastNode.active = false;
                }
            })
            .start();
    }

    private spawnDamageFloatWorld(worldX: number, worldY: number, amount: number): void {
        const parent = this._gameLayer ?? this.heroNode?.parent ?? this.node;
        if (!parent?.isValid) return;
        const world = new Vec3(worldX, worldY, 0);
        const local = new Vec3();
        parent.inverseTransformPoint(local, world);
        FloatingText.spawnDamage(parent, local, amount);
    }

    private spawnDamageFloatAtNode(target: Node, amount: number): void {
        const parent = this._gameLayer ?? this.heroNode?.parent ?? this.node;
        if (!parent?.isValid || !target?.isValid) return;
        const world = new Vec3();
        target.getWorldPosition(world);
        const local = new Vec3();
        parent.inverseTransformPoint(local, world);
        FloatingText.spawnDamage(parent, local, amount);
    }

    /** 只显示真正有邻房的方向；没有邻房就不放门 */
    private rollActiveDoors(): void {
        const floor = RunSession.ensureFloor();
        this._activeDoors = floor.doorDirs();
        // 保底：生成图异常时至少留一个出口
        if (this._activeDoors.length === 0) {
            console.warn('[RunDirector] 当前房无邻接门，强制右门');
            this._activeDoors = ['right'];
        }
    }

    private applyDoorVisibility(open: boolean): void {
        this._doorsOpen = open;
        const floor = RunSession.ensureFloor();
        for (const dir of ALL_DIRS) {
            const n = this._doorNodes[dir];
            if (!n?.isValid) continue;
            const active = this._activeDoors.indexOf(dir) >= 0;
            n.active = active;
            if (!active) continue;
            const toBoss = floor.isNeighborBoss(dir);
            const sp = n.getComponent(Sprite);
            if (sp) {
                if (toBoss) {
                    // Boss 门：开门金红、未开深紫
                    sp.color = open
                        ? new Color(220, 70, 60, 255)
                        : new Color(120, 50, 140, 200);
                } else {
                    sp.color = open
                        ? new Color(120, 200, 120, 255)
                        : new Color(120, 95, 70, 180);
                }
            }
            this.ensureBossDoorTag(n, toBoss);
        }
    }

    /** 通往 Boss 房的门加「Boss」标签 */
    private ensureBossDoorTag(door: Node, show: boolean): void {
        let tag = door.getChildByName('BossTag');
        if (!show) {
            if (tag) tag.active = false;
            return;
        }
        if (!tag) {
            tag = new Node('BossTag');
            tag.layer = door.layer;
            tag.addComponent(UITransform).setContentSize(64, 28);
            const lab = tag.addComponent(Label);
            lab.string = 'Boss';
            lab.fontSize = 20;
            lab.lineHeight = 26;
            lab.color = new Color(255, 220, 120, 255);
            lab.isBold = true;
            door.addChild(tag);
            tag.setPosition(0, 0, 0);
        }
        tag.active = true;
        const lab = tag.getComponent(Label);
        if (lab) lab.string = 'Boss';
    }

    private spawnHeroAtEntry(): void {
        const side = RunSession.spawnSide;
        if (!side || !this.heroNode) {
            this.heroNode?.setPosition(0, -20, 0);
            return;
        }
        const door = DOOR_LOCAL[side];
        let x = door.x;
        let y = door.y;
        if (side === 'left') x += SPAWN_INSET;
        if (side === 'right') x -= SPAWN_INSET;
        if (side === 'up') y -= SPAWN_INSET;
        if (side === 'down') y += SPAWN_INSET;
        this.heroNode.setPosition(x, y, 0);
    }

    public startRoom(): void {
        this._roomBusy = false;
        RunSession.ensureFloor();
        this.clearEnemies();
        this.rollActiveDoors();
        this.spawnHeroAtEntry();
        const room = RunSession.floor.current;
        if (room.cleared) {
            // 已清房间：不刷怪，门直接开
            this._aliveCount = 0;
            this.applyDoorVisibility(true);
        } else {
            this.spawnMonsters();
            this.syncAliveFromScene();
            this.applyDoorVisibility(this._aliveCount <= 0);
            if (this._aliveCount <= 0) {
                RunSession.floor.markCurrentCleared();
            }
        }
        this.refreshHud();
        this.emitHeroBars();
        this._doorCooldown = 0.7;
        if (this._weaponAtk) {
            this._weaponAtk.enemyRoot = this.enemyRoot;
        }
        const spine = this.heroNode?.getComponent(ZhengHangSpineView);
        if (spine) {
            spine.enemyRoot = this.enemyRoot;
        }
        const debugDraw = this.getComponent(CombatDebugDraw);
        if (debugDraw) {
            debugDraw.enemyRoot = this.enemyRoot;
            debugDraw.heroNode = this.heroNode;
            debugDraw.weaponAttack = this._weaponAtk;
        }
    }

    private clearEnemies(): void {
        if (!this.enemyRoot) return;
        for (const k of this.enemyRoot.children.slice()) {
            k.destroy();
        }
        this._aliveCount = 0;
    }

    private getMonsterPool(): MonsterConfig[] {
        if (ConfigRepository.isLoaded) {
            const pool = ConfigRepository.getAllNormalMonsters();
            if (pool.length > 0) return pool;
        }
        return FALLBACK_MONSTERS;
    }

    private onHeroContactDamage(amount: number, source?: EnemyView): void {
        const rt = this._heroRuntime;
        if (!rt || rt.hp <= 0) return;
        const result = rt.applyIncomingDamage(amount);
        this.emitHeroBars();
        if (result.taken > 0 && this.heroNode) {
            this.spawnDamageFloatAtNode(this.heroNode, result.taken);
        }
        if (result.reflect > 0 && source?.alive) {
            source.takeDamage(result.reflect);
        }
        if (result.dead) {
            if (RunSession.selectedHeroId === 'zheng_hang') {
                this.heroNode?.getComponent(ZhengHangSpineView)?.playDie();
            }
            this.showFailPopup();
        }
    }

    private spawnMonsters(): void {
        if (!this.enemyRoot) {
            console.warn('[RunDirector] 无法刷怪：缺 enemyRoot');
            return;
        }
        const range = ConfigRepository.isLoaded
            ? ConfigRepository.getSpawnRange()
            : { min: 3, max: 5 };
        const count = range.min + Math.floor(Math.random() * (range.max - range.min + 1));
        const pool = this.getMonsterPool();
        const coeff = ConfigRepository.isLoaded ? ConfigRepository.getStageCoeff(RunSession.stage) : 1;

        // 刷怪避开英雄出生点
        const hx = this.heroNode?.position.x ?? 0;
        const hy = this.heroNode?.position.y ?? 0;

        for (let i = 0; i < count; i++) {
            const cfg = pool[i % pool.length];
            const color = ENEMY_COLORS[i % ENEMY_COLORS.length];
            const node = new Node(`Enemy_${cfg.id}_${i}`);
            node.layer = this.enemyRoot.layer;
            node.addComponent(UITransform).setContentSize(56, 56);

            // 用 Sprite 色块（Graphics 在部分环境下不可见，导致“无怪却不开门”）
            const sp = node.addComponent(Sprite);
            const src =
                this.doorLeft?.getComponent(Sprite) ??
                this.heroNode?.getComponent(Sprite) ??
                null;
            if (src?.spriteFrame) {
                sp.spriteFrame = src.spriteFrame;
                sp.sizeMode = Sprite.SizeMode.CUSTOM;
            }
            sp.color = color;

            const nameN = new Node('Name');
            nameN.layer = node.layer;
            nameN.addComponent(UITransform).setContentSize(100, 22);
            const lab = nameN.addComponent(Label);
            lab.fontSize = 22;
            lab.lineHeight = 26;
            lab.string = cfg.displayName;
            lab.color = Color.WHITE;
            nameN.setPosition(0, 42, 0);
            node.addChild(nameN);
            if (!sp.spriteFrame) {
                lab.fontSize = 28;
                lab.string = `【${cfg.displayName}】`;
            }

            const enemy = node.addComponent(EnemyView);
            enemy.nameLabel = lab;
            const gold = 3 + Math.floor(Math.random() * 4); // 3~6
            const goldMul = 1 + this._upgradeMods.goldDropPct;
            enemy.setup({
                monsterId: cfg.id,
                displayName: cfg.displayName,
                maxHp: Math.round(cfg.baseHp * coeff),
                atk: Math.round(cfg.baseAtk * coeff),
                moveSpeed: cfg.moveSpeed,
                // draft-monsters：基准经验 × 关卡系数
                expReward: Math.max(1, Math.round((Number(cfg.baseExp) || 6) * coeff)),
                goldReward: Math.max(1, Math.round(gold * coeff * goldMul)),
                onDead: (self) => this.onEnemyDead(self),
                onDamaged: (amt, self) => this.spawnDamageFloatAtNode(self.node, amt),
            });
            const motor = node.addComponent(EnemyMotor);
            motor.target = this.heroNode;
            motor.enemyView = enemy;
            motor.onContactHero = (dmg) => this.onHeroContactDamage(dmg, enemy);

            let x = 120 + (i % 3) * 110 + Math.random() * 40;
            let y = -60 + Math.floor(i / 3) * 90 + Math.random() * 30;
            // 若太靠近出生点，翻到对侧
            if ((x - hx) * (x - hx) + (y - hy) * (y - hy) < 160 * 160) {
                x = -x;
                y = -y;
            }
            node.setPosition(x, y, 0);
            this.enemyRoot.addChild(node);
            this._aliveCount += 1;
        }
        console.log('[RunDirector] 刷怪', count, 'alive=', this._aliveCount);
    }

    private onEnemyDead(e: EnemyView): void {
        const gold = Math.max(0, Math.round(Number(e.goldReward) || 0));
        const exp = Math.max(0, Math.round(Number(e.expReward) || 0));
        // 确保尸体立刻消失
        if (e.node?.isValid) {
            e.node.active = false;
            if (e.node.parent) e.node.removeFromParent();
            e.node.destroy();
        }
        this.syncAliveFromScene();
        this._heroRuntime?.onKill();
        RunSession.addGold(gold);
        const levels = RunSession.addExp(exp);
        // 先刷新 HUD/经验条，再飘字（避免飘字异常打断经验显示）
        this.refreshHud();
        this.refreshExpBar();
        this.emitHeroBars();
        this.spawnGoldFloat(gold);
        this.spawnExpFloat(exp);
        if (levels > 0) {
            this._upgradeQueue += levels;
        }
        if (this._aliveCount <= 0) {
            this.onCombatRoomCleared();
        } else {
            this.tryShowUpgradePick();
        }
    }

    /**
     * 清房：普通房只开门（可走门进出，不弹「房间完成」）；
     * Boss 房则在升级选完后弹通关确认，再进下一关。
     */
    private onCombatRoomCleared(): void {
        const floor = RunSession.floor;
        const isBoss = floor.isCurrentBoss();
        floor.markCurrentCleared();
        this.applyDoorVisibility(true);
        this.tryShowUpgradePick();
        if (isBoss) {
            this._pendingBossClear = true;
            if (this._upgradeQueue <= 0) {
                this.showBossClearConfirm();
            }
        }
    }

    private tryShowUpgradePick(): void {
        if (this._upgradeQueue <= 0) return;
        if (this._upgradePanel?.isOpen) return;
        if (this._failPopup?.isOpen) return;
        const maxStacks = ConfigRepository.isLoaded
            ? ConfigRepository.getGameConst().damageCardMaxStacks
            : 3;
        this._upgradeChoices = UpgradePickLogic.rollThree(
            RunSession.selectedHeroId,
            this._upgradeMods,
            ConfigRepository.getUpgradeCards(),
            maxStacks,
            this._backpack.ownedWeaponTypeIds(),
        );
        this.setGamePaused('upgrade', true);
        this._upgradePanel?.show(
            this._upgradeChoices.map((c) => ({
                rarity: c.rarity,
                rarityText: c.kind === 'weapon' ? `武·${c.rarityText}` : c.rarityText,
                title: c.title,
                desc: c.desc,
            })),
            (index) => this.onUpgradePicked(index),
        );
    }

    private onUpgradePicked(index: number): void {
        const card = this._upgradeChoices[index] ?? this._upgradeChoices[0];
        if (card) {
            if (card.kind === 'weapon' && card.weapon) {
                const got = this._backpack.tryAcquire({
                    id: card.weapon.id,
                    displayName: card.weapon.name,
                    quality: card.rarity,
                });
                UpgradePickLogic.apply(card, this._upgradeMods);
                if (!got.ok) {
                    this.setHint(`背包已满，无法获得：${card.weapon.name}`);
                } else {
                    if (got.where === 'equip') {
                        this.syncOrbitWeapons();
                    }
                    this.setHint(
                        got.where === 'equip'
                            ? `装备武器：${card.weapon.name}（${card.rarityText}）`
                            : `武器入包：${card.weapon.name}（${card.rarityText}）`,
                    );
                }
            } else {
                UpgradePickLogic.apply(card, this._upgradeMods);
                this._heroRuntime?.syncFromMods();
                this._weaponAtk?.applyUpgradeMods(
                    this._upgradeMods.weaponDamagePct,
                    this._upgradeMods.attackSpeedPct,
                );
                this.emitHeroBars();
                this.setHint(`获得：${card.def.name}`);
            }
        }
        this._upgradeQueue = Math.max(0, this._upgradeQueue - 1);
        this._upgradeChoices = [];
        if (this._upgradeQueue > 0) {
            this.tryShowUpgradePick();
            return;
        }
        this.setGamePaused('upgrade', false);
        if (this._pendingBossClear) {
            this.showBossClearConfirm();
        }
    }

    private showBossClearConfirm(): void {
        if (!this._pendingBossClear) return;
        if (this._roomClearPopup?.isOpen) return;
        const title = RunSession.stage >= 5 ? '最终 Boss 击败' : 'Boss 已击败';
        const body =
            RunSession.stage >= 5
                ? `第${RunSession.stage}关 Boss 已打倒。确认后结束本局（结局流程后续接入）。`
                : `第${RunSession.stage}关 Boss 已打倒。确认后进入下一关。`;
        this.setGamePaused('boss_clear', true);
        this._roomClearPopup?.show(title, body, '继续', () => {
            this._pendingBossClear = false;
            this.setGamePaused('boss_clear', false);
            this.advanceAfterBossClear();
        });
    }

    /** Boss 通关确认后进入下一关 */
    private advanceAfterBossClear(): void {
        if (RunSession.stage >= 5) {
            this.setHint('已通关全部关卡（结局流程后续接入）');
            this._roomBusy = true;
            this.scheduleOnce(() => director.loadScene(this.mainMenuSceneName), 1.2);
            return;
        }
        RunSession.forceNextStage('left');
        this._roomBusy = false;
        this.startRoom();
        this.setHint(`进入第${RunSession.stage}关`);
    }

    private showFailPopup(): void {
        this._roomBusy = true;
        this.setGamePaused('fail', true);
        this._failPopup?.show(
            '游戏失败',
            '角色已倒下。本局结束（魂保留规则后续接入）。',
            '返回主界面',
            () => {
                this.setGamePaused('fail', false);
                director.loadScene(this.mainMenuSceneName);
            },
        );
    }

    private spawnGoldFloat(amount: number): void {
        if (amount <= 0 || !this.heroNode?.isValid) return;
        const parent = this._gameLayer ?? this.heroNode.parent ?? this.node;
        if (!parent?.isValid) return;
        const world = new Vec3();
        this.heroNode.getWorldPosition(world);
        const local = new Vec3();
        parent.inverseTransformPoint(local, world);
        local.y += 36;
        FloatingText.spawn(parent, local, `+${amount}金`, new Color(255, 210, 80, 255), 22);
    }

    private spawnExpFloat(amount: number): void {
        if (amount <= 0 || !this.heroNode?.isValid) return;
        const parent = this._gameLayer ?? this.heroNode.parent ?? this.node;
        if (!parent?.isValid) return;
        const world = new Vec3();
        this.heroNode.getWorldPosition(world);
        const local = new Vec3();
        parent.inverseTransformPoint(local, world);
        local.y += 60;
        FloatingText.spawn(parent, local, `+${amount}经验`, new Color(120, 200, 255, 255), 22);
    }

    /** 按场景真实存活敌人数校正；看不见/已毁的怪不会卡住开门 */
    private syncAliveFromScene(): void {
        let alive = 0;
        if (this.enemyRoot?.isValid) {
            for (const child of this.enemyRoot.children.slice()) {
                if (!child.isValid) continue;
                const e = child.getComponent(EnemyView);
                if (e?.alive) {
                    alive += 1;
                } else {
                    // 清掉已死亡却仍挂在树上的残留
                    child.active = false;
                    child.destroy();
                }
            }
        }
        this._aliveCount = alive;
        if (alive <= 0 && !this._doorsOpen && !this._roomBusy) {
            RunSession.ensureFloor().markCurrentCleared();
            this.applyDoorVisibility(true);
        }
    }

    private checkDoorEnter(): void {
        if (!this.heroNode) return;
        // Boss 通关确认中禁止蹭门；普通房清完可正常走门
        if (this._pendingBossClear) return;
        // Hero 与 Room 同在 GameLayer 且原点一致：用本地坐标比世界坐标更稳
        this.heroNode.getPosition(this._heroPos);
        const enterR = Math.max(100, this.doorEnterDistance);
        const nearR = enterR + 40;
        let nearest: DoorDir | null = null;
        let nearestD = Number.MAX_VALUE;
        for (const dir of this._activeDoors) {
            const door = this._doorNodes[dir];
            if (!door?.isValid || !door.active) continue;
            const dp = DOOR_LOCAL[dir];
            const dx = this._heroPos.x - dp.x;
            const dy = this._heroPos.y - dp.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < nearestD) {
                nearestD = d2;
                nearest = dir;
            }
        }
        if (nearest == null) {
            return;
        }
        if (nearestD > nearR * nearR) {
            return;
        }
        if (!this._doorsOpen) {
            this.syncAliveFromScene();
        }
        if (!this._doorsOpen) {
            return;
        }
        if (this._doorCooldown > 0) {
            return;
        }
        if (nearestD <= enterR * enterR) {
            this.enterNextRoom(nearest);
        } else {
        }
    }

    private enterNextRoom(exitDir: DoorDir): void {
        if (this._roomBusy) return;
        // 没有邻房的门根本不应存在；再防一次
        if (!RunSession.ensureFloor().current.links[exitDir]) {
            this.setHint('此方向没有房间');
            return;
        }
        this._roomBusy = true;
        const result = RunSession.enterDoor(exitDir);
        if (!result.moved) {
            this._roomBusy = false;
            this.setHint('此方向没有房间');
            return;
        }
        if (result.stage > 5) {
            this.setHint('已通关全部关卡（结局流程后续接入）');
            this.scheduleOnce(() => director.loadScene(this.mainMenuSceneName), 1.2);
            return;
        }
        console.log('[RunDirector] 进入邻房', result, 'spawnSide=', RunSession.spawnSide);
        this.startRoom();
    }

    private onClickBag(): void {
        this.toggleBag();
    }

    private toggleBag(): void {
        if (!this._bagView) {
            this._bagView = BackpackPanelView.attachToCanvas(this.node);
        }
        if (this._bagView.isOpen) {
            this._bagView.close();
            return;
        }
        // 失败/升级中不打开背包
        if (this._failPopup?.isOpen || this._upgradePanel?.isOpen) return;
        this._bagView.refresh(this._backpack, RunSession.gold, this._heroSpriteFrame);
        this.setGamePaused('bag', true);
        this._bagView.open(() => {
            this.setGamePaused('bag', false);
        });
    }

    private onAttackSkill(): void {
        if (this.isGamePaused || this._roomBusy) return;
        if (!this.enemyRoot || !this.heroNode?.isValid || !this._heroRuntime) {
            this.setHint('无法释放攻击技');
            return;
        }
        if (!this._heroRuntime.consumeQiForAttackSkill()) {
            this.setHint('续气不足，无法释放攻击技');
            this.emitHeroBars();
            return;
        }
        this.emitHeroBars();
        // MVP：打最近存活怪一段伤害（角色专属攻击技后续按 characters.md 细化）
        this.heroNode.getWorldPosition(this._heroPos);
        let best: EnemyView | null = null;
        let bestD = Number.MAX_VALUE;
        for (const child of this.enemyRoot.children.slice()) {
            if (!child?.isValid) continue;
            const e = child.getComponent(EnemyView);
            if (!e?.alive) continue;
            child.getWorldPosition(this._doorPos);
            const dx = this._doorPos.x - this._heroPos.x;
            const dy = this._doorPos.y - this._heroPos.y;
            const d = dx * dx + dy * dy;
            if (d < bestD) {
                bestD = d;
                best = e;
            }
        }
        this.playZhengHangSkillAnim();
        if (best) {
            best.takeDamage(25);
            this.setHint('续气技释放');
        } else {
            this.setHint('续气技释放（附近无敌人）');
        }
    }

    private onDefendSkill(): void {
        if (this.isGamePaused || this._roomBusy) return;
        const rt = this._heroRuntime;
        if (!rt || !this.heroNode?.isValid) {
            this.setHint('无法释放防御技');
            return;
        }
        const heroId = RunSession.selectedHeroId;
        const result = rt.activateDefend(heroId);
        if (!result.ok) {
            this.setHint(`防御技冷却中（${Math.ceil(result.cdLeft)}s）`);
            return;
        }

        // draft-numbers / characters.md 最小可用：
        // 郑夯铁壁=减伤+反弹；苏墨影遁=朝向瞬移+短无敌；顾无妄气盾=吸收伤害
        if (result.kind === 'shadow_step') {
            const dist = 3.5 * 100 * (this._heroRuntime?.shadowDistMult ?? 1); // 单位→像素
            const face = this.heroMotor?.facing;
            let fx = face?.x ?? 1;
            let fy = face?.y ?? 0;
            const len = Math.sqrt(fx * fx + fy * fy) || 1;
            fx /= len;
            fy /= len;
            this.heroNode.getPosition(this._heroPos);
            this._heroPos.x += fx * dist;
            this._heroPos.y += fy * dist;
            this.heroMotor?.clampHeroPosition(this._heroPos);
            this.heroNode.setPosition(this._heroPos);
        }

        this.playZhengHangSkillAnim();
        this.emitHeroBars();
        this.setHint(`${result.name}！`);
    }
}
