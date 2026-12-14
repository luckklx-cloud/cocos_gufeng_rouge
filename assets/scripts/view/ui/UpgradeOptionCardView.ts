import {
    _decorator,
    Button,
    Color,
    Component,
    Graphics,
    Label,
    Node,
    Sprite,
    UITransform,
} from 'cc';

const { ccclass, property } = _decorator;

export type UpgradeCardRarityVisual = 'fan' | 'liang' | 'qi';

/**
 * 升级选项卡：黑色卡面 + 稀有度色带 + 标题/描述。
 * 色块用 Graphics 填充（无 spriteFrame 的 Sprite 在预览里不可见）。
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
    private _frameG: Graphics | null = null;
    private _bgG: Graphics | null = null;
    private _barG: Graphics | null = null;
    private _frameColor = new Color(70, 75, 85, 255);
    private _barColor = new Color(120, 130, 140, 255);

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
        this._barColor =
            rarity === 'qi'
                ? new Color(140, 80, 200, 255)
                : rarity === 'liang'
                  ? new Color(60, 120, 200, 255)
                  : new Color(120, 130, 140, 255);
        this._frameColor =
            rarity === 'qi'
                ? new Color(90, 50, 130, 255)
                : rarity === 'liang'
                  ? new Color(40, 80, 140, 255)
                  : new Color(70, 75, 85, 255);
        this.paintFrame(this._frameColor);
        this.paintBar(this._barColor);
        if (this.rarityBar) this.rarityBar.color = this._barColor;
        if (this.frame) this.frame.color = this._frameColor;
        if (this.rarityLabel) this.rarityLabel.string = rarityText;
        if (this.titleLabel) this.titleLabel.string = title;
        if (this.descLabel) this.descLabel.string = desc;
    }

    public ensureBuilt(): void {
        if (this._built && this._bgG && this.titleLabel && this.descLabel) {
            this.paintBackground();
            return;
        }
        const rootUi = this.getComponent(UITransform) ?? this.addComponent(UITransform);
        rootUi.setContentSize(230, 300);

        // 外框（深色）
        let frameN = this.node.getChildByName('Frame');
        if (!frameN) {
            frameN = new Node('Frame');
            frameN.layer = this.node.layer;
            frameN.addComponent(UITransform).setContentSize(230, 300);
            this.node.addChild(frameN);
            frameN.setSiblingIndex(0);
        }
        this._frameG = frameN.getComponent(Graphics) ?? frameN.addComponent(Graphics);
        this.frame = frameN.getComponent(Sprite);
        this.paintFrame(this._frameColor);

        // 黑色卡面（Graphics，确保可见）
        let bgN = this.node.getChildByName('Background');
        if (!bgN) {
            bgN = new Node('Background');
            bgN.layer = this.node.layer;
            bgN.addComponent(UITransform).setContentSize(214, 284);
            this.node.addChild(bgN);
        }
        // 关掉无贴图的 Sprite，避免挡住/误导
        const legacyBg = bgN.getComponent(Sprite);
        if (legacyBg) legacyBg.enabled = false;
        this.background = legacyBg;
        this._bgG = bgN.getComponent(Graphics) ?? bgN.addComponent(Graphics);
        this.paintBackground();

        // 顶部稀有度色带
        let barN = this.node.getChildByName('RarityBar');
        if (!barN) {
            barN = new Node('RarityBar');
            barN.layer = this.node.layer;
            barN.addComponent(UITransform).setContentSize(214, 36);
            barN.setPosition(0, 124, 0);
            this.node.addChild(barN);
        }
        const legacyBar = barN.getComponent(Sprite);
        if (legacyBar) legacyBar.enabled = false;
        this.rarityBar = legacyBar;
        this._barG = barN.getComponent(Graphics) ?? barN.addComponent(Graphics);
        this.paintBar(this._barColor);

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
        } else {
            const lab = titleN.getComponent(Label);
            if (lab) lab.color = new Color(245, 235, 210, 255);
        }
        this.titleLabel = titleN.getComponent(Label);

        let lineN = this.node.getChildByName('Divider');
        if (!lineN) {
            lineN = new Node('Divider');
            lineN.layer = this.node.layer;
            lineN.addComponent(UITransform).setContentSize(180, 3);
            lineN.setPosition(0, 28, 0);
            this.node.addChild(lineN);
        }
        const lineG = lineN.getComponent(Graphics) ?? lineN.addComponent(Graphics);
        lineG.clear();
        lineG.fillColor = new Color(160, 140, 110, 200);
        lineG.rect(-90, -1.5, 180, 3);
        lineG.fill();
        const legacyLine = lineN.getComponent(Sprite);
        if (legacyLine) legacyLine.enabled = false;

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
        } else {
            const lab = descN.getComponent(Label);
            if (lab) lab.color = new Color(210, 205, 195, 255);
        }
        this.descLabel = descN.getComponent(Label);

        if (!this.getComponent(Button)) {
            this.addComponent(Button);
        }
        this._built = true;
    }

    private paintBackground(): void {
        if (!this._bgG) return;
        this._bgG.clear();
        this._bgG.fillColor = new Color(0, 0, 0, 255);
        this._bgG.rect(-107, -142, 214, 284);
        this._bgG.fill();
    }

    private paintFrame(color: Color): void {
        if (!this._frameG) return;
        this._frameG.clear();
        this._frameG.fillColor = color;
        this._frameG.rect(-115, -150, 230, 300);
        this._frameG.fill();
    }

    private paintBar(color: Color): void {
        if (!this._barG) return;
        this._barG.clear();
        this._barG.fillColor = color;
        this._barG.rect(-107, -18, 214, 36);
        this._barG.fill();
    }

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
