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

export type UpgradeCardRarityVisual = 'fan' | 'liang' | 'qi';

/**
 * 升级选项卡预制体视图：带卡面背景 / 稀有度色带 / 标题 / 描述，不是纯文字。
 */
@ccclass('UpgradeOptionCardView')
export class UpgradeOptionCardView extends Component {
    @property(Sprite)
    frame: Sprite | null = null;

    @property(Sprite)
    background: Sprite | null = null;

    @property(Sprite)
    rarityBar: Sprite | null = null;

    @property(Label)
    rarityLabel: Label | null = null;

    @property(Label)
    titleLabel: Label | null = null;

    @property(Label)
    descLabel: Label | null = null;

    private _built = false;
    private _onClick: (() => void) | null = null;

    public bindClick(onClick: () => void): void {
        this.ensureBuilt();
        this._onClick = onClick;
        const btn = this.getComponent(Button) ?? this.addComponent(Button);
        this.node.off(Button.EventType.CLICK);
        this.node.on(Button.EventType.CLICK, () => this._onClick?.(), this);
        void btn;
    }

    public applyContent(
        rarity: UpgradeCardRarityVisual,
        rarityText: string,
        title: string,
        desc: string,
    ): void {
        this.ensureBuilt();
        const barColor =
            rarity === 'qi'
                ? new Color(140, 80, 200, 255)
                : rarity === 'liang'
                  ? new Color(60, 120, 200, 255)
                  : new Color(120, 130, 140, 255);
        const frameColor =
            rarity === 'qi'
                ? new Color(90, 50, 130, 255)
                : rarity === 'liang'
                  ? new Color(40, 80, 140, 255)
                  : new Color(70, 75, 85, 255);
        if (this.rarityBar) this.rarityBar.color = barColor;
        if (this.frame) this.frame.color = frameColor;
        if (this.rarityLabel) this.rarityLabel.string = rarityText;
        if (this.titleLabel) this.titleLabel.string = title;
        if (this.descLabel) this.descLabel.string = desc;
    }

    public ensureBuilt(): void {
        if (this._built && this.background && this.titleLabel && this.descLabel) {
            return;
        }
        const rootUi = this.getComponent(UITransform) ?? this.addComponent(UITransform);
        rootUi.setContentSize(230, 300);

        // 外框
        let frameN = this.node.getChildByName('Frame');
        if (!frameN) {
            frameN = new Node('Frame');
            frameN.layer = this.node.layer;
            frameN.addComponent(UITransform).setContentSize(230, 300);
            const sp = frameN.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(70, 75, 85, 255);
            this.node.addChild(frameN);
            frameN.setSiblingIndex(0);
        }
        this.frame = frameN.getComponent(Sprite);

        // 卡面背景（比外框略小，形成描边）
        let bgN = this.node.getChildByName('Background');
        if (!bgN) {
            bgN = new Node('Background');
            bgN.layer = this.node.layer;
            bgN.addComponent(UITransform).setContentSize(214, 284);
            const sp = bgN.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(0, 0, 0, 255); // 黑色卡面背景
            this.node.addChild(bgN);
        } else {
            const sp = bgN.getComponent(Sprite);
            if (sp) sp.color = new Color(0, 0, 0, 255);
        }
        this.background = bgN.getComponent(Sprite);

        // 顶部稀有度色带
        let barN = this.node.getChildByName('RarityBar');
        if (!barN) {
            barN = new Node('RarityBar');
            barN.layer = this.node.layer;
            barN.addComponent(UITransform).setContentSize(214, 36);
            const sp = barN.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(120, 130, 140, 255);
            barN.setPosition(0, 124, 0);
            this.node.addChild(barN);
        }
        this.rarityBar = barN.getComponent(Sprite);

        let rarityLabN = barN.getChildByName('RarityLabel');
        if (!rarityLabN) {
            rarityLabN = new Node('RarityLabel');
            rarityLabN.layer = this.node.layer;
            rarityLabN.addComponent(UITransform).setContentSize(200, 32);
            const lab = rarityLabN.addComponent(Label);
            lab.fontSize = 20;
            lab.color = Color.WHITE;
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            lab.verticalAlign = Label.VerticalAlign.CENTER;
            barN.addChild(rarityLabN);
        }
        this.rarityLabel = rarityLabN.getComponent(Label);

        // 标题
        let titleN = this.node.getChildByName('Title');
        if (!titleN) {
            titleN = new Node('Title');
            titleN.layer = this.node.layer;
            titleN.addComponent(UITransform).setContentSize(190, 50);
            const lab = titleN.addComponent(Label);
            lab.fontSize = 26;
            lab.lineHeight = 32;
            lab.color = new Color(245, 235, 210, 255);
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            lab.verticalAlign = Label.VerticalAlign.CENTER;
            lab.overflow = Label.Overflow.SHRINK;
            titleN.setPosition(0, 60, 0);
            this.node.addChild(titleN);
        } else if (titleN.getComponent(Label)) {
            titleN.getComponent(Label)!.color = new Color(245, 235, 210, 255);
        }
        this.titleLabel = titleN.getComponent(Label);

        // 分隔线形态（细条）
        let lineN = this.node.getChildByName('Divider');
        if (!lineN) {
            lineN = new Node('Divider');
            lineN.layer = this.node.layer;
            lineN.addComponent(UITransform).setContentSize(180, 3);
            const sp = lineN.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(160, 140, 110, 200);
            lineN.setPosition(0, 28, 0);
            this.node.addChild(lineN);
        }

        // 描述
        let descN = this.node.getChildByName('Desc');
        if (!descN) {
            descN = new Node('Desc');
            descN.layer = this.node.layer;
            descN.addComponent(UITransform).setContentSize(190, 140);
            const lab = descN.addComponent(Label);
            lab.fontSize = 20;
            lab.lineHeight = 28;
            lab.color = new Color(210, 205, 195, 255);
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            lab.verticalAlign = Label.VerticalAlign.TOP;
            lab.overflow = Label.Overflow.SHRINK;
            descN.setPosition(0, -50, 0);
            this.node.addChild(descN);
        } else if (descN.getComponent(Label)) {
            descN.getComponent(Label)!.color = new Color(210, 205, 195, 255);
        }
        this.descLabel = descN.getComponent(Label);

        if (!this.getComponent(Button)) {
            this.addComponent(Button);
        }
        this._built = true;
    }

    /** 创建一张选项卡节点（供面板实例化三张） */
    public static create(parent: Node, name: string): UpgradeOptionCardView {
        let node = parent.getChildByName(name);
        if (!node) {
            node = new Node(name);
            node.layer = parent.layer;
            parent.addChild(node);
        }
        let view = node.getComponent(UpgradeOptionCardView);
        if (!view) view = node.addComponent(UpgradeOptionCardView);
        view.ensureBuilt();
        return view;
    }
}
