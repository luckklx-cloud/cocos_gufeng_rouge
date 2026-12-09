import { _decorator, Button, Component, Node, director } from 'cc';
import { RunSession } from '../../game/RunSession';
import { HeroMotor } from '../../game/HeroMotor';
import { CodexPanelView } from './CodexPanelView';
import { SettingsPanelView } from './SettingsPanelView';

const { ccclass, property } = _decorator;

/** 由 RunDirector 实现：统一暂停/恢复局内逻辑 */
export interface GamePauseHost {
    setGamePaused(reason: string, paused: boolean): void;
}

@ccclass('GearMenuView')
export class GearMenuView extends Component {
    @property(Button)
    gearButton: Button | null = null;

    @property(Node)
    panel: Node | null = null;

    @property(Button)
    exitButton: Button | null = null;

    @property(Button)
    codexButton: Button | null = null;

    @property(Button)
    settingsButton: Button | null = null;

    @property(Button)
    closeButton: Button | null = null;

    @property(Node)
    codexPanel: Node | null = null;

    @property(Node)
    settingsPanel: Node | null = null;

    @property(HeroMotor)
    heroMotor: HeroMotor | null = null;

    @property
    mainMenuSceneName = 'MainMenu';

    /** 运行时注入，避免循环依赖硬引用类型 */
    pauseHost: GamePauseHost | null = null;

    private _open = false;

    onLoad(): void {
        if (this.panel) this.panel.active = false;
        if (this.codexPanel) this.codexPanel.active = false;
        if (this.settingsPanel) this.settingsPanel.active = false;
        this.gearButton?.node.on(Button.EventType.CLICK, this.toggle, this);
        this.exitButton?.node.on(Button.EventType.CLICK, this.onExit, this);
        this.codexButton?.node.on(Button.EventType.CLICK, this.onCodex, this);
        this.settingsButton?.node.on(Button.EventType.CLICK, this.onSettings, this);
        this.closeButton?.node.on(Button.EventType.CLICK, this.close, this);
    }

    public toggle(): void {
        if (this._open) this.close();
        else this.open();
    }

    public open(): void {
        this._open = true;
        if (this.panel) this.panel.active = true;
        this.pauseHost?.setGamePaused('gear', true);
        if (this.heroMotor) this.heroMotor.enabled = false;
    }

    public close(): void {
        this._open = false;
        if (this.panel) this.panel.active = false;
        if (this.codexPanel) this.codexPanel.active = false;
        if (this.settingsPanel) this.settingsPanel.active = false;
        this.pauseHost?.setGamePaused('gear', false);
        this.pauseHost?.setGamePaused('settings', false);
        if (this.heroMotor) this.heroMotor.enabled = true;
    }

    public onExit(): void {
        console.log('[GearMenu] 退出本局，本局魂=', RunSession.souls, '（保留）');
        this.pauseHost?.setGamePaused('gear', false);
        this.pauseHost?.setGamePaused('settings', false);
        this.close();
        director.loadScene(this.mainMenuSceneName);
    }

    public onCodex(): void {
        if (this.settingsPanel) this.settingsPanel.active = false;
        this.pauseHost?.setGamePaused('settings', false);
        const view = this.codexPanel?.getComponent(CodexPanelView);
        if (view) view.show();
        else if (this.codexPanel) this.codexPanel.active = true;
    }

    public onSettings(): void {
        if (this.codexPanel) this.codexPanel.active = false;
        // 打开设置时暂停游戏
        this.pauseHost?.setGamePaused('settings', true);
        if (this.heroMotor) this.heroMotor.enabled = false;
        const view = this.settingsPanel?.getComponent(SettingsPanelView);
        if (view) {
            view.show();
            // 关闭设置时恢复 settings 暂停位（若齿轮仍开则仍暂停）
            const closeBtn = view.closeButton;
            closeBtn?.node.off(Button.EventType.CLICK);
            closeBtn?.node.on(
                Button.EventType.CLICK,
                () => {
                    view.hide();
                    this.pauseHost?.setGamePaused('settings', false);
                    if (this._open && this.heroMotor) this.heroMotor.enabled = false;
                    else if (!this._open && this.heroMotor) this.heroMotor.enabled = true;
                },
                this,
            );
        } else if (this.settingsPanel) {
            this.settingsPanel.active = true;
        }
    }
}
