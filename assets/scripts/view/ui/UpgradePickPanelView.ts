import {
    _decorator,
    Color,
    Component,
    Node,
    Sprite,
    UITransform,
    Label,
} from 'cc';
import {
    UpgradeOptionCardView,
    type UpgradeCardRarityVisual,
} from './UpgradeOptionCardView';
import { applyUiSolidBg } from './UiSolidBg';

const { ccclass, property } = _decorator;

export interface UpgradeCardShowInfo {
    rarity: UpgradeCardRarityVisual;
    rarityText: string;
    title: string;
    desc: string;
}

/**
 * 升级三选一面板：三张选项卡使用 UpgradeOptionCard 形态（有卡面背景）。
 */
@ccclass('UpgradePickPanelView')
export class UpgradePickPanelView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property([UpgradeOptionCardView])
    cards: UpgradeOptionCardView[] = [];

    private _onPick: ((index: number) => void) | null = null;
    private _built = false;

    /** 打开并写入三张卡内容 */
    public show(infos: UpgradeCardShowInfo[], onPick: (index: number) => void): void {
        this.ensureBuilt();
        this._onPick = onPick;
        this.node.active = true;
        if (this.panel) this.panel.active = true;
        for (let i = 0; i < this.cards.length; i++) {
            const card = this.cards[i];
            const info = infos[i];
            if (!card || !info) continue;
            card.applyContent(info.rarity, info.rarityText, info.title, info.desc);
            card.bindClick(() => this.pick(i));
        }
    }

    public hide(): void {
        this.node.active = false;
        if (this.panel) this.panel.active = false;
        this._onPick = null;
    }

    public get isOpen(): boolean {
        return this.node.active;
    }

    private pick(index: number): void {
        const cb = this._onPick;
        this.hide();
        cb?.(index);
    }

    private ensureBuilt(): void {
        if (this._built && this.panel && this.cards.length >= 3) {
            return;
        }
        const rootUi = this.getComponent(UITransform) ?? this.addComponent(UITransform);
        rootUi.setContentSize(1334, 750);

        let dim = this.node.getChildByName('Dim');
        if (!dim) {
            dim = new Node('Dim');
            dim.layer = this.node.layer;
            dim.addComponent(UITransform).setContentSize(1334, 750);
            const sp = dim.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            this.node.addChild(dim);
            applyUiSolidBg(sp, 'black', new Color(255, 255, 255, 180));
        }

        let panel = this.node.getChildByName('Panel');
        if (!panel) {
            panel = new Node('Panel');
            panel.layer = this.node.layer;
            panel.addComponent(UITransform).setContentSize(960, 460);
            const sp = panel.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            this.node.addChild(panel);
            // 深色底板：黑底 + 暖灰 tint
            applyUiSolidBg(sp, 'black', new Color(45, 42, 40, 230));
        }
        this.panel = panel;

        let title = panel.getChildByName('Title');
        if (!title) {
            title = new Node('Title');
            title.layer = this.node.layer;
            title.addComponent(UITransform).setContentSize(600, 40);
            const lab = title.addComponent(Label);
            lab.string = '升级三选一';
            lab.fontSize = 30;
            lab.color = new Color(245, 235, 210, 255);
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            title.setPosition(0, 180, 0);
            panel.addChild(title);
        }

        const xs = [-280, 0, 280];
        const list: UpgradeOptionCardView[] = [];
        for (let i = 0; i < 3; i++) {
            const view = UpgradeOptionCardView.create(panel, `Card${i}`);
            view.node.setPosition(xs[i], -20, 0);
            list.push(view);
        }
        this.cards = list;
        this._built = true;
    }

    public static attachToCanvas(canvas: Node): UpgradePickPanelView {
        let node = canvas.getChildByName('UpgradePickPanel');
        if (!node) {
            node = new Node('UpgradePickPanel');
            node.layer = canvas.layer;
            canvas.addChild(node);
        }
        let view = node.getComponent(UpgradePickPanelView);
        if (!view) view = node.addComponent(UpgradePickPanelView);
        view.ensureBuilt();
        node.active = false;
        node.setSiblingIndex(canvas.children.length - 1);
        return view;
    }
}
