import {
    _decorator,
    Color,
    Component,
    Label,
    Node,
    Sprite,
    UITransform,
} from 'cc';
import { RunSession } from '../../game/RunSession';

const { ccclass, property } = _decorator;

/**
 * 底部经验条预制体视图：灰底蓝条 + 正中 xx/xx（字号≈条高）。
 */
@ccclass('ExpBarView')
export class ExpBarView extends Component {
    @property(Sprite)
    bg: Sprite | null = null;

    @property(Sprite)
    fill: Sprite | null = null;

    @property(Label)
    valueLabel: Label | null = null;

    @property
    barWidth = 600;

    @property
    barHeight = 10;

    private _built = false;

    public ensureBuilt(spriteSrc: Sprite | null): void {
        if (this._built && this.bg && this.fill && this.valueLabel) {
            return;
        }
        const rootUi = this.getComponent(UITransform) ?? this.addComponent(UITransform);
        rootUi.setContentSize(this.barWidth, this.barHeight + 4);

        const mk = (name: string, w: number, h: number, color: Color) => {
            let n = this.node.getChildByName(name);
            if (!n) {
                n = new Node(name);
                n.layer = this.node.layer;
                this.node.addChild(n);
            }
            const ui = n.getComponent(UITransform) ?? n.addComponent(UITransform);
            ui.setContentSize(w, h);
            let sp = n.getComponent(Sprite);
            if (!sp) sp = n.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            if (spriteSrc?.spriteFrame) sp.spriteFrame = spriteSrc.spriteFrame;
            sp.color = color;
            return sp;
        };

        this.bg = mk('Bg', this.barWidth, this.barHeight, new Color(90, 95, 105, 230));
        this.fill = mk('Fill', 2, this.barHeight, new Color(70, 150, 220, 255));
        const fillUi = this.fill.node.getComponent(UITransform)!;
        fillUi.setAnchorPoint(0, 0.5);
        this.fill.node.setPosition(-this.barWidth * 0.5, 0, 0);

        let labN = this.node.getChildByName('Value');
        if (!labN) {
            labN = new Node('Value');
            labN.layer = this.node.layer;
            this.node.addChild(labN);
        }
        const labUi = labN.getComponent(UITransform) ?? labN.addComponent(UITransform);
        labUi.setContentSize(160, this.barHeight);
        let lab = labN.getComponent(Label);
        if (!lab) lab = labN.addComponent(Label);
        lab.fontSize = this.barHeight; // 与条高一致，偏小
        lab.lineHeight = this.barHeight;
        lab.color = Color.WHITE;
        lab.horizontalAlign = Label.HorizontalAlign.CENTER;
        lab.verticalAlign = Label.VerticalAlign.CENTER;
        lab.string = '0/20';
        labN.setPosition(0, 0, 0);
        this.valueLabel = lab;
        this._built = true;
        this.refresh();
    }

    public refresh(): void {
        if (!this._built) return;
        const cur = RunSession.exp;
        const need = RunSession.expToNext;
        const progress = need > 0 ? Math.max(0, Math.min(1, cur / need)) : 0;
        if (this.fill) {
            const ui = this.fill.node.getComponent(UITransform);
            if (ui) {
                ui.setContentSize(Math.max(1, this.barWidth * progress), this.barHeight);
            }
        }
        if (this.valueLabel) {
            this.valueLabel.string = `${cur}/${need}`;
        }
    }

    public static attachToCanvas(canvas: Node, spriteSrc: Sprite | null): ExpBarView {
        let node = canvas.getChildByName('ExpBar');
        if (!node) {
            node = new Node('ExpBar');
            node.layer = canvas.layer;
            canvas.addChild(node);
        }
        let view = node.getComponent(ExpBarView);
        if (!view) view = node.addComponent(ExpBarView);
        node.setPosition(0, -365, 0);
        view.ensureBuilt(spriteSrc);
        node.setSiblingIndex(canvas.children.length - 1);
        return view;
    }
}
