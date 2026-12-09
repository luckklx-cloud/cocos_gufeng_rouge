import { _decorator, Button, Color, Component, Sprite, director } from 'cc';
import { RunSession } from '../../game/RunSession';

const { ccclass, property } = _decorator;

/**
 * 主界面：开始本局 / 角色三选一。
 * 按钮在 onLoad 里用代码绑定，避免场景 ClickEvent 丢失导致全不可点。
 */
@ccclass('MainMenuView')
export class MainMenuView extends Component {
    @property
    runSceneName = 'Run';

    @property(Button)
    startButton: Button | null = null;

    @property(Button)
    talentButton: Button | null = null;

    @property(Button)
    codexButton: Button | null = null;

    @property(Button)
    settingsButton: Button | null = null;

    @property(Button)
    heroZhengButton: Button | null = null;

    @property(Button)
    heroSuButton: Button | null = null;

    @property(Button)
    heroGuButton: Button | null = null;

    private readonly _normal = new Color(255, 255, 255, 255);
    private readonly _selected = new Color(255, 230, 160, 255);
    private readonly _dim = new Color(160, 160, 170, 255);

    onLoad(): void {
        this.bindButton(this.startButton, this.onClickStart);
        this.bindButton(this.talentButton, this.onClickTalent);
        this.bindButton(this.codexButton, this.onClickCodex);
        this.bindButton(this.settingsButton, this.onClickSettings);
        this.bindButton(this.heroZhengButton, this.onSelectZhengHang);
        this.bindButton(this.heroSuButton, this.onSelectSuMo);
        this.bindButton(this.heroGuButton, this.onSelectGuWuWang);
        this.refreshHeroHighlight();
    }

    private bindButton(btn: Button | null, handler: () => void): void {
        if (!btn) {
            return;
        }
        btn.node.on(Button.EventType.CLICK, handler, this);
    }

    public onClickStart(): void {
        director.loadScene(this.runSceneName);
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

    public onSelectZhengHang(): void {
        RunSession.selectedHeroId = 'zheng_hang';
        this.refreshHeroHighlight();
    }

    public onSelectSuMo(): void {
        RunSession.selectedHeroId = 'su_mo';
        this.refreshHeroHighlight();
    }

    public onSelectGuWuWang(): void {
        RunSession.selectedHeroId = 'gu_wu_wang';
        this.refreshHeroHighlight();
    }

    /** 选中高亮，未选中变暗，给玩家明确反馈 */
    private refreshHeroHighlight(): void {
        const id = RunSession.selectedHeroId;
        this.tintHero(this.heroZhengButton, id === 'zheng_hang');
        this.tintHero(this.heroSuButton, id === 'su_mo');
        this.tintHero(this.heroGuButton, id === 'gu_wu_wang');
    }

    private tintHero(btn: Button | null, selected: boolean): void {
        if (!btn) {
            return;
        }
        const sp = btn.getComponent(Sprite) ?? btn.node.getComponent(Sprite);
        if (sp) {
            sp.color = selected ? this._selected : this._dim;
        }
        // 轻微选中框感：略放大
        btn.node.setScale(selected ? 1.06 : 1, selected ? 1.06 : 1, 1);
        void this._normal;
    }
}
