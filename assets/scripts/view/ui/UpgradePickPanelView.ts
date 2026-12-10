import {
    _decorator,
    Button,
    Color,
    Component,
    Label,
    Node,
    Sprite,
    UITransform,
} from 'cc';

const { ccclass, property } = _decorator;

/**
 * 升级三选一面板（对应 UpgradePickPanel 预制体结构）。
 * 展示三张卡标题，点击回调由导演订阅。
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
    private _built = false;

    /** 打开并写入三张卡名 */
    public show(titles: string[], onPick: (index: number) => void): void {
        this.ensureBuilt();
        this._onPick = onPick;
        this.node.active = true;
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
        this.node.active = false;
        if (this.panel) {
            this.panel.active = false;
        }
        this._onPick = null;
    }

    public get isOpen(): boolean {
        return this.node.active;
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

    private ensureBuilt(): void {
        if (this._built && this.panel && this.cardButtons.length >= 3 && this.cardLabels.length >= 3) {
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
            sp.color = new Color(0, 0, 0, 180);
            this.node.addChild(dim);
        }

        let panel = this.node.getChildByName('Panel');
        if (!panel) {
            panel = new Node('Panel');
            panel.layer = this.node.layer;
            panel.addComponent(UITransform).setContentSize(900, 420);
            const sp = panel.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(240, 238, 232, 255);
            this.node.addChild(panel);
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
            lab.color = new Color(30, 30, 35, 255);
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            title.setPosition(0, 160, 0);
            panel.addChild(title);
        }

        const buttons: Node[] = [];
        const labels: Label[] = [];
        const xs = [-280, 0, 280];
        for (let i = 0; i < 3; i++) {
            const name = `Card${i}`;
            let card = panel.getChildByName(name);
            if (!card) {
                card = new Node(name);
                card.layer = this.node.layer;
                card.addComponent(UITransform).setContentSize(220, 260);
                const sp = card.addComponent(Sprite);
                sp.sizeMode = Sprite.SizeMode.CUSTOM;
                sp.color = new Color(70, 90, 110, 255);
                card.addComponent(Button);
                const labN = new Node('Label');
                labN.layer = this.node.layer;
                labN.addComponent(UITransform).setContentSize(200, 220);
                const lab = labN.addComponent(Label);
                lab.fontSize = 22;
                lab.lineHeight = 30;
                lab.color = Color.WHITE;
                lab.horizontalAlign = Label.HorizontalAlign.CENTER;
                lab.verticalAlign = Label.VerticalAlign.CENTER;
                lab.overflow = Label.Overflow.SHRINK;
                card.addChild(labN);
                card.setPosition(xs[i], -10, 0);
                panel.addChild(card);
            }
            buttons.push(card);
            const lab = card.getChildByName('Label')?.getComponent(Label);
            if (lab) labels.push(lab);
            card.off(Button.EventType.CLICK);
            const idx = i;
            card.on(Button.EventType.CLICK, () => this.pick(idx), this);
        }
        this.cardButtons = buttons;
        this.cardLabels = labels;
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
