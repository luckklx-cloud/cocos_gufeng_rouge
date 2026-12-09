import { _decorator, Button, Component, Node, director, Label } from 'cc';
import { ConfigRepository } from '../data/ConfigRepository';
import { GameEvents } from '../core/GameEvents';
import { HeroMotor } from './HeroMotor';
import { RunSession } from './RunSession';
import { VirtualJoystickView } from '../view/ui/VirtualJoystickView';
import { SkillButtonsView } from '../view/ui/SkillButtonsView';
import { HeroView } from '../view/combat/HeroView';

const { ccclass, property } = _decorator;

/**
 * 局内导演：在代码里绑定按钮/摇杆，避免场景 ClickEvent 序列化失效。
 */
@ccclass('RunDirector')
export class RunDirector extends Component {
    @property(Node)
    heroNode: Node | null = null;

    @property(VirtualJoystickView)
    joystick: VirtualJoystickView | null = null;

    @property(HeroMotor)
    heroMotor: HeroMotor | null = null;

    @property(SkillButtonsView)
    skillButtons: SkillButtonsView | null = null;

    @property(Button)
    pauseButton: Button | null = null;

    @property(Button)
    bagButton: Button | null = null;

    @property(Node)
    pausePanel: Node | null = null;

    @property
    mainMenuSceneName = 'MainMenu';

    private _paused = false;

    onLoad(): void {
        this.bindButtons();
        this.applySelectedHero();
        this.wireMotor();
    }

    /** 绑定局内按钮（代码监听，不依赖编辑器 ClickEvent） */
    private bindButtons(): void {
        if (this.pauseButton) {
            this.pauseButton.node.on(Button.EventType.CLICK, this.onClickPause, this);
        }
        if (this.bagButton) {
            this.bagButton.node.on(Button.EventType.CLICK, this.onClickBag, this);
        }
        if (this.skillButtons) {
            this.skillButtons.bindButtonClicks();
            this.skillButtons.node.on(GameEvents.SKILL_ATTACK_REQUEST, this.onAttackSkill, this);
            this.skillButtons.node.on(GameEvents.SKILL_DEFEND_REQUEST, this.onDefendSkill, this);
        }
    }

    private wireMotor(): void {
        if (this.heroMotor && this.joystick) {
            this.heroMotor.joystick = this.joystick;
            if (this.heroNode) {
                this.heroMotor.target = this.heroNode;
            }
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
                // 配置表 moveSpeed 为相对值，映射到像素速度
                speed = 180 + cfg.moveSpeed;
            } catch {
                const fallback: Record<string, string> = {
                    zheng_hang: '郑夯',
                    su_mo: '苏墨',
                    gu_wu_wang: '顾无妄',
                };
                name = fallback[heroId] ?? heroId;
            }
        } else {
            const fallback: Record<string, string> = {
                zheng_hang: '郑夯',
                su_mo: '苏墨',
                gu_wu_wang: '顾无妄',
            };
            name = fallback[heroId] ?? heroId;
        }
        if (this.heroMotor) {
            this.heroMotor.moveSpeed = speed;
        }
        const heroView = this.heroNode?.getComponent(HeroView);
        if (heroView) {
            heroView.heroId = heroId;
            heroView.applyDisplayName(name);
            return;
        }
        const label = this.heroNode?.getChildByName('Name')?.getComponent(Label);
        if (label) {
            label.string = name;
        }
    }

    private onClickPause(): void {
        this._paused = !this._paused;
        if (this.heroMotor) {
            this.heroMotor.enabled = !this._paused;
        }
        if (this.pausePanel) {
            this.pausePanel.active = this._paused;
            if (this._paused) {
                director.pause();
            } else {
                director.resume();
            }
        }
        console.log('[RunDirector] 暂停=', this._paused);
    }

    private onClickBag(): void {
        console.log('[RunDirector] 打开背包（面板待挂）');
    }

    private onAttackSkill(): void {
        console.log('[RunDirector] 攻击技请求 hero=', RunSession.selectedHeroId);
    }

    private onDefendSkill(): void {
        console.log('[RunDirector] 防御技请求 hero=', RunSession.selectedHeroId);
    }

    /** 暂停面板：继续 */
    public onClickResume(): void {
        this._paused = false;
        if (this.pausePanel) {
            this.pausePanel.active = false;
        }
        director.resume();
    }

    /** 暂停面板：放弃本局 */
    public onClickAbandon(): void {
        director.resume();
        director.loadScene(this.mainMenuSceneName);
    }
}
