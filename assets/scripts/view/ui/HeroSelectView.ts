import { _decorator, Button, Color, Component, Sprite, director } from 'cc';
import { RunSession } from '../../game/RunSession';

const { ccclass, property } = _decorator;

/**
 * 选角页：三选一后点「开始本局」进入 Run。
 */
@ccclass('HeroSelectView')
export class HeroSelectView extends Component {
    @property
    runSceneName = 'Run';

    @property
    mainMenuSceneName = 'MainMenu';

    @property(Button)
    confirmButton: Button | null = null;

    @property(Button)
    backButton: Button | null = null;

    @property(Button)
    heroZhengButton: Button | null = null;

    @property(Button)
    heroSuButton: Button | null = null;

    @property(Button)
    heroGuButton: Button | null = null;

    private readonly _selected = new Color(255, 230, 160, 255);
    private readonly _dim = new Color(160, 160, 170, 255);

    onLoad(): void {
        this.bind(this.confirmButton, this.onClickConfirm);
        this.bind(this.backButton, this.onClickBack);
        this.bind(this.heroZhengButton, () => this.select('zheng_hang'));
        this.bind(this.heroSuButton, () => this.select('su_mo'));
        this.bind(this.heroGuButton, () => this.select('gu_wu_wang'));
        this.refresh();
    }

    private bind(btn: Button | null, handler: () => void): void {
        btn?.node.on(Button.EventType.CLICK, handler, this);
    }

    private select(id: string): void {
        RunSession.selectedHeroId = id;
        this.refresh();
    }

    private refresh(): void {
        const id = RunSession.selectedHeroId;
        this.tint(this.heroZhengButton, id === 'zheng_hang');
        this.tint(this.heroSuButton, id === 'su_mo');
        this.tint(this.heroGuButton, id === 'gu_wu_wang');
    }

    private tint(btn: Button | null, on: boolean): void {
        if (!btn) return;
        const sp = btn.getComponent(Sprite);
        if (sp) sp.color = on ? this._selected : this._dim;
        btn.node.setScale(on ? 1.06 : 1, on ? 1.06 : 1, 1);
    }

    public onClickConfirm(): void {
        RunSession.beginNewRun(RunSession.selectedHeroId);
        director.loadScene(this.runSceneName);
    }

    public onClickBack(): void {
        director.loadScene(this.mainMenuSceneName);
    }
}
