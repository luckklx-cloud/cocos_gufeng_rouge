import { _decorator, Component, Label, Node } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 升级三选一面板：展示三张卡标题，点击回调由导演订阅。
 */
@ccclass('UpgradePickPanelView')
export class UpgradePickPanelView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property([Label])
    cardLabels: Label[] = [];

    @property([Node])
    cardButtons: Node[] = [];

    private _onPick: ((index: number) => void) | null = null;

    /** 打开并写入三张卡名 */
    public show(titles: string[], onPick: (index: number) => void): void {
        this._onPick = onPick;
        if (this.panel) {
            this.panel.active = true;
        }
        for (let i = 0; i < this.cardLabels.length; i++) {
            const label = this.cardLabels[i];
            if (label) {
                label.string = titles[i] ?? '';
            }
        }
    }

    public hide(): void {
        if (this.panel) {
            this.panel.active = false;
        }
        this._onPick = null;
    }

    public onClickCard0(): void {
        this.pick(0);
    }

    public onClickCard1(): void {
        this.pick(1);
    }

    public onClickCard2(): void {
        this.pick(2);
    }

    private pick(index: number): void {
        const cb = this._onPick;
        this.hide();
        cb?.(index);
    }
}
