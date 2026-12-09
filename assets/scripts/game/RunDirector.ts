import {
    _decorator,
    Button,
    Color,
    Component,
    Graphics,
    Label,
    Node,
    Sprite,
    SpriteFrame,
    UITransform,
    Vec3,
    Widget,
    director,
    resources,
} from 'cc';
import { ConfigRepository } from '../data/ConfigRepository';
import { GameEvents } from '../core/GameEvents';
import { HeroMotor } from './HeroMotor';
import { RunSession } from './RunSession';
import { CombatTouchAttack } from './CombatTouchAttack';
import { VirtualJoystickView } from '../view/ui/VirtualJoystickView';
import { SkillButtonsView } from '../view/ui/SkillButtonsView';
import { GearMenuView } from '../view/ui/GearMenuView';
import { HeroView } from '../view/combat/HeroView';
import { EnemyView } from '../view/combat/EnemyView';
import { EnemyMotor } from '../view/combat/EnemyMotor';
import type { MonsterConfig } from '../data/ConfigTypes';

const { ccclass, property } = _decorator;

/** 配置未就绪时的占位怪，保证局内一定能刷出可见敌人 */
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

/**
 * 局内导演：选角应用、刷怪、清房开门、齿轮菜单、技能绑定。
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
    doorEnterDistance = 55;

    private _aliveCount = 0;
    private _doorsOpen = false;
    private _roomBusy = false;
    private _doorCooldown = 0;
    private readonly _heroPos = new Vec3();
    private readonly _doorPos = new Vec3();
    private readonly _roomLockPos = new Vec3();
    private readonly _gameLayerLockPos = new Vec3();
    private _gameLayer: Node | null = null;

    onLoad(): void {
        this.lockPlayfield();
        this.ensureEnemyRoot();
        this.bindButtons();
        this.applySelectedHero();
        this.wireMotor();
        this.wireGear();
        this.refreshHud();
        this.startRoom();
    }

    update(dt: number): void {
        // 房间/地图层禁止被误移：每帧钉回初始坐标
        this.enforcePlayfieldLock();
        if (this._doorCooldown > 0) {
            this._doorCooldown = Math.max(0, this._doorCooldown - dt);
        }
        if (!this._doorsOpen || this._roomBusy || this._doorCooldown > 0) {
            return;
        }
        this.checkDoorEnter();
    }

    /** 锁定 GameLayer / Room，避免全屏 Widget 或误绑目标导致“地图在动” */
    private lockPlayfield(): void {
        this._gameLayer = this.roomNode?.parent ?? null;
        if (this._gameLayer) {
            this._gameLayer.getPosition(this._gameLayerLockPos);
            const widget = this._gameLayer.getComponent(Widget);
            if (widget) {
                // 保留初始尺寸，关掉持续对齐，防止层级被每帧改写观感
                widget.enabled = false;
            }
        }
        if (this.roomNode) {
            this.roomNode.getPosition(this._roomLockPos);
            const widget = this.roomNode.getComponent(Widget);
            if (widget) {
                widget.enabled = false;
            }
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
        const ui = n.addComponent(UITransform);
        ui.setContentSize(10, 10);
        this.roomNode.addChild(n);
        this.enemyRoot = n;
    }

    private bindButtons(): void {
        this.bagButton?.node.on(Button.EventType.CLICK, this.onClickBag, this);
        if (this.skillButtons) {
            this.skillButtons.bindButtonClicks();
            this.skillButtons.node.on(GameEvents.SKILL_ATTACK_REQUEST, this.onAttackSkill, this);
            this.skillButtons.node.on(GameEvents.SKILL_DEFEND_REQUEST, this.onDefendSkill, this);
        }
        let atk = this.getComponent(CombatTouchAttack);
        if (!atk) {
            atk = this.addComponent(CombatTouchAttack);
        }
        atk.heroNode = this.heroNode;
        atk.enemyRoot = this.enemyRoot;
    }

    private wireMotor(): void {
        if (!this.heroMotor) {
            return;
        }
        if (this.joystick) {
            this.heroMotor.joystick = this.joystick;
        }
        // 强制只移动英雄，绝不能绑到 Room / GameLayer
        if (this.heroNode) {
            this.heroMotor.target = this.heroNode;
        }
        if (this.roomNode) {
            const ui = this.roomNode.getComponent(UITransform);
            if (ui) {
                this.heroMotor.moveBounds = ui;
            }
        }
    }

    private wireGear(): void {
        if (this.gearMenu && this.heroMotor) {
            this.gearMenu.heroMotor = this.heroMotor;
            this.gearMenu.mainMenuSceneName = this.mainMenuSceneName;
        }
    }

    private applySelectedHero(): void {
        const heroId = RunSession.selectedHeroId;
        let name = heroId;
        let speed = 280;
        if (ConfigRepository.isLoaded) {
            try {
                const cfg = ConfigRepository.getHero(heroId);
                name = cfg.displayName;
                speed = 180 + cfg.moveSpeed;
            } catch {
                name =
                    ({ zheng_hang: '郑夯', su_mo: '苏墨', gu_wu_wang: '顾无妄' } as Record<
                        string,
                        string
                    >)[heroId] ?? heroId;
            }
        } else {
            name =
                ({ zheng_hang: '郑夯', su_mo: '苏墨', gu_wu_wang: '顾无妄' } as Record<string, string>)[
                    heroId
                ] ?? heroId;
        }
        if (this.heroMotor) {
            this.heroMotor.moveSpeed = speed;
        }
        const heroView = this.heroNode?.getComponent(HeroView);
        if (heroView) {
            heroView.heroId = heroId;
            heroView.applyDisplayName(name);
        } else {
            const label = this.heroNode?.getChildByName('Name')?.getComponent(Label);
            if (label) label.string = name;
        }
        this.applyHeroSprite(heroId);
    }

    /** 按选角从 resources/heroes 换皮（场景默认是郑夯图） */
    private applyHeroSprite(heroId: string): void {
        if (!this.heroNode) {
            return;
        }
        const path = `heroes/${heroId}/spriteFrame`;
        resources.load(path, SpriteFrame, (err, sf) => {
            if (err || !sf || !this.heroNode?.isValid) {
                console.warn('[RunDirector] 英雄贴图加载失败', heroId, err);
                return;
            }
            const heroView = this.heroNode.getComponent(HeroView);
            if (heroView) {
                heroView.applySpriteFrame(sf);
                return;
            }
            const sp = this.heroNode.getComponent(Sprite);
            if (!sp) {
                return;
            }
            sp.spriteFrame = sf;
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            const ui = this.heroNode.getComponent(UITransform);
            if (ui) {
                ui.setContentSize(96, 128);
            }
        });
    }

    private refreshHud(): void {
        if (this.stageLabel) {
            this.stageLabel.string = `第${RunSession.stage}关 · ${RunSession.roomIndex}/${RunSession.roomTotal}`;
        }
        if (this.goldLabel) {
            this.goldLabel.string = `金 ${RunSession.gold}`;
        }
        if (this.soulLabel) {
            this.soulLabel.string = `魂 ${RunSession.souls}`;
        }
    }

    private setHint(text: string): void {
        if (this.hintLabel) {
            this.hintLabel.string = text;
        }
    }

    private setDoorVisual(open: boolean): void {
        this._doorsOpen = open;
        for (const door of [this.doorLeft, this.doorRight]) {
            if (!door) continue;
            const sp = door.getComponent(Sprite);
            if (sp) {
                sp.color = open ? new Color(120, 200, 120, 255) : new Color(120, 95, 70, 180);
            }
        }
        this.setHint(open ? '门已开启，靠近门可进入下一间' : '击败全部敌人后开门');
    }

    /** 开一间战斗房：刷怪，关门 */
    public startRoom(): void {
        this._roomBusy = false;
        this.clearEnemies();
        this.heroNode?.setPosition(0, -20, 0);
        this.spawnMonsters();
        this.setDoorVisual(this._aliveCount <= 0);
        this.refreshHud();
        // 换房后短冷却，避免出生点贴门立刻再进
        this._doorCooldown = 0.6;
    }

    private clearEnemies(): void {
        if (!this.enemyRoot) return;
        const kids = this.enemyRoot.children.slice();
        for (const k of kids) {
            k.destroy();
        }
        this._aliveCount = 0;
    }

    private getMonsterPool(): MonsterConfig[] {
        if (ConfigRepository.isLoaded) {
            const pool = ConfigRepository.getAllNormalMonsters();
            if (pool.length > 0) {
                return pool;
            }
        }
        return FALLBACK_MONSTERS;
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

        for (let i = 0; i < count; i++) {
            const cfg = pool[i % pool.length];
            const color = ENEMY_COLORS[i % ENEMY_COLORS.length];
            const node = new Node(`Enemy_${cfg.id}_${i}`);
            node.layer = this.enemyRoot.layer;
            const ui = node.addComponent(UITransform);
            ui.setContentSize(56, 56);

            // 用 Graphics 画色块：不借用地板贴图（那会看起来像「地图在动」），且一定可见
            const g = node.addComponent(Graphics);
            g.fillColor = color;
            g.rect(-28, -28, 56, 56);
            g.fill();
            g.strokeColor = new Color(20, 20, 20, 220);
            g.lineWidth = 2;
            g.rect(-28, -28, 56, 56);
            g.stroke();

            const nameN = new Node('Name');
            nameN.layer = node.layer;
            const nui = nameN.addComponent(UITransform);
            nui.setContentSize(100, 22);
            const lab = nameN.addComponent(Label);
            lab.fontSize = 18;
            lab.lineHeight = 22;
            lab.string = cfg.displayName;
            lab.color = Color.WHITE;
            lab.overflow = Label.Overflow.NONE;
            nameN.setPosition(0, 42, 0);
            node.addChild(nameN);

            const enemy = node.addComponent(EnemyView);
            enemy.nameLabel = lab;
            enemy.setup({
                monsterId: cfg.id,
                displayName: cfg.displayName,
                maxHp: Math.round(cfg.baseHp * coeff),
                atk: Math.round(cfg.baseAtk * coeff),
                moveSpeed: cfg.moveSpeed,
                onDead: (self) => this.onEnemyDead(self),
            });
            const motor = node.addComponent(EnemyMotor);
            motor.target = this.heroNode;
            motor.enemyView = enemy;

            const x = 120 + (i % 3) * 110 + Math.random() * 40;
            const y = -60 + Math.floor(i / 3) * 90 + Math.random() * 30;
            node.setPosition(x, y, 0);
            this.enemyRoot.addChild(node);
            this._aliveCount += 1;
        }
        console.log('[RunDirector] 刷怪', count, 'alive=', this._aliveCount);
        this.setHint(`击败 ${this._aliveCount} 名敌人后开门`);
    }

    private onEnemyDead(_e: EnemyView): void {
        this._aliveCount = Math.max(0, this._aliveCount - 1);
        RunSession.addSouls(1);
        this.refreshHud();
        if (this._aliveCount <= 0) {
            this.setDoorVisual(true);
        } else {
            this.setHint(`还剩 ${this._aliveCount} 名敌人`);
        }
    }

    private checkDoorEnter(): void {
        if (!this.heroNode) return;
        this.heroNode.getPosition(this._heroPos);
        for (const door of [this.doorLeft, this.doorRight]) {
            if (!door?.isValid) continue;
            door.getWorldPosition(this._doorPos);
            const heroWorld = new Vec3();
            this.heroNode.getWorldPosition(heroWorld);
            const dx = heroWorld.x - this._doorPos.x;
            const dy = heroWorld.y - this._doorPos.y;
            if (dx * dx + dy * dy <= this.doorEnterDistance * this.doorEnterDistance) {
                this.enterNextRoom();
                break;
            }
        }
    }

    private enterNextRoom(): void {
        if (this._roomBusy) return;
        this._roomBusy = true;
        const result = RunSession.advanceRoom();
        if (result.stage > 5) {
            this.setHint('已通关全部关卡（结局流程后续接入）');
            this.scheduleOnce(() => director.loadScene(this.mainMenuSceneName), 1.2);
            return;
        }
        console.log('[RunDirector] 进入下一房', result);
        this.startRoom();
    }

    private onClickBag(): void {
        console.log('[RunDirector] 打开背包（面板待挂）');
    }

    private onAttackSkill(): void {
        if (!this.enemyRoot || !this.heroNode) return;
        this.heroNode.getWorldPosition(this._heroPos);
        let best: EnemyView | null = null;
        let bestD = Number.MAX_VALUE;
        for (const child of this.enemyRoot.children) {
            const e = child.getComponent(EnemyView);
            if (!e?.alive) continue;
            child.getWorldPosition(this._doorPos);
            const d =
                (this._doorPos.x - this._heroPos.x) ** 2 +
                (this._doorPos.y - this._heroPos.y) ** 2;
            if (d < bestD) {
                bestD = d;
                best = e;
            }
        }
        best?.takeDamage(25);
        console.log('[RunDirector] 攻击技');
    }

    private onDefendSkill(): void {
        console.log('[RunDirector] 防御技（减伤占位）');
    }
}
