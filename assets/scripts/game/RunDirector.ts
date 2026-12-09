import {
    _decorator,
    Button,
    Color,
    Component,
    Label,
    Node,
    Sprite,
    UITransform,
    Vec3,
    director,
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

const { ccclass, property } = _decorator;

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
    private readonly _heroPos = new Vec3();
    private readonly _doorPos = new Vec3();

    onLoad(): void {
        this.ensureEnemyRoot();
        this.bindButtons();
        this.applySelectedHero();
        this.wireMotor();
        this.wireGear();
        this.refreshHud();
        this.startRoom();
    }

    update(dt: number): void {
        void dt;
        if (!this._doorsOpen || this._roomBusy) {
            return;
        }
        this.checkDoorEnter();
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
        // 近战占位
        let atk = this.getComponent(CombatTouchAttack);
        if (!atk) {
            atk = this.addComponent(CombatTouchAttack);
        }
        atk.heroNode = this.heroNode;
        atk.enemyRoot = this.enemyRoot;
    }

    private wireMotor(): void {
        if (this.heroMotor && this.joystick) {
            this.heroMotor.joystick = this.joystick;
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
                name = ({ zheng_hang: '郑夯', su_mo: '苏墨', gu_wu_wang: '顾无妄' } as Record<
                    string,
                    string
                >)[heroId] ?? heroId;
            }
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
    }

    private clearEnemies(): void {
        if (!this.enemyRoot) return;
        const kids = this.enemyRoot.children.slice();
        for (const k of kids) {
            k.destroy();
        }
        this._aliveCount = 0;
    }

    private spawnMonsters(): void {
        if (!this.enemyRoot || !ConfigRepository.isLoaded) {
            console.warn('[RunDirector] 无法刷怪：缺 enemyRoot 或配置');
            return;
        }
        const range = ConfigRepository.getSpawnRange();
        const count =
            range.min + Math.floor(Math.random() * (range.max - range.min + 1));
        const pool = ConfigRepository.getAllNormalMonsters();
        const coeff = ConfigRepository.getStageCoeff(RunSession.stage);
        const colors = [
            new Color(180, 70, 70, 255),
            new Color(70, 110, 160, 255),
            new Color(160, 100, 50, 255),
            new Color(120, 80, 140, 255),
        ];
        for (let i = 0; i < count; i++) {
            const cfg = pool[i % pool.length];
            const node = new Node(`Enemy_${cfg.id}_${i}`);
            node.layer = this.enemyRoot.layer;
            const ui = node.addComponent(UITransform);
            ui.setContentSize(56, 56);
            const sp = node.addComponent(Sprite);
            sp.color = colors[i % colors.length];
            // 使用引擎默认白图：无 spriteFrame 时可能不显示，补一个简单色块依赖已有项目 sprite
            // 若无默认图，靠 color 的 Graphic 更好——这里再加 Label 保证可见
            const nameN = new Node('Name');
            nameN.layer = node.layer;
            const nui = nameN.addComponent(UITransform);
            nui.setContentSize(80, 20);
            const lab = nameN.addComponent(Label);
            lab.fontSize = 16;
            lab.string = cfg.displayName;
            lab.color = Color.WHITE;
            nameN.setPosition(0, -40, 0);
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

            // 散布在房间右侧/上方
            const x = 120 + (i % 3) * 110 + Math.random() * 40;
            const y = -60 + Math.floor(i / 3) * 90 + Math.random() * 30;
            node.setPosition(x, y, 0);
            this.enemyRoot.addChild(node);
            this._aliveCount += 1;

            // 尝试挂上默认 spriteFrame（若场景里 Room 有 Sprite 可借用）
            const roomSp = this.roomNode?.getComponent(Sprite);
            if (roomSp?.spriteFrame) {
                sp.spriteFrame = roomSp.spriteFrame;
                sp.sizeMode = 0; // CUSTOM
            }
            void sp;
        }
        console.log('[RunDirector] 刷怪', count, 'alive=', this._aliveCount);
    }

    private onEnemyDead(_e: EnemyView): void {
        this._aliveCount = Math.max(0, this._aliveCount - 1);
        RunSession.addSouls(1);
        this.refreshHud();
        if (this._aliveCount <= 0) {
            this.setDoorVisual(true);
        }
    }

    private checkDoorEnter(): void {
        if (!this.heroNode) return;
        this.heroNode.getPosition(this._heroPos);
        for (const door of [this.doorLeft, this.doorRight]) {
            if (!door?.isValid) continue;
            // 门在 Room 本地坐标；英雄若在 GameLayer 下与 Room 同级，需转换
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
        // MVP：对最近敌人造成一击
        if (!this.enemyRoot || !this.heroNode) return;
        this.heroNode.getPosition(this._heroPos);
        let best: EnemyView | null = null;
        let bestD = Number.MAX_VALUE;
        for (const child of this.enemyRoot.children) {
            const e = child.getComponent(EnemyView);
            if (!e?.alive) continue;
            child.getPosition(this._doorPos);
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
