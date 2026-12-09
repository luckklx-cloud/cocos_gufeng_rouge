import { _decorator, Button, Component, director } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 主界面（仅入口页）：开始游戏 → 选角页；天赋/图鉴/设置。
 */
@ccclass('MainMenuView')
export class MainMenuView extends Component {
    @property
    heroSelectSceneName = 'HeroSelect';

    @property(Button)
    startButton: Button | null = null;

    @property(Button)
    talentButton: Button | null = null;

    @property(Button)
    codexButton: Button | null = null;

    @property(Button)
    settingsButton: Button | null = null;

    onLoad(): void {
        this.bind(this.startButton, this.onClickStart);
        this.bind(this.talentButton, this.onClickTalent);
        this.bind(this.codexButton, this.onClickCodex);
        this.bind(this.settingsButton, this.onClickSettings);
    }

    private bind(btn: Button | null, handler: () => void): void {
        btn?.node.on(Button.EventType.CLICK, handler, this);
    }

    public onClickStart(): void {
        director.loadScene(this.heroSelectSceneName);
    }

    public onClickTalent(): void {
        console.log('[MainMenu] 天赋（面板待挂）');
    }

    public onClickCodex(): void {
        console.log('[MainMenu] 图鉴（面板待挂）');
    }

    public onClickSettings(): void {
        console.log('[MainMenu] 设置（面板待挂）');
    }
}
