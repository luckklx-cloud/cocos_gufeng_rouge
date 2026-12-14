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
import { applyUiSolidBg } from './UiSolidBg';

const { ccclass, property } = _decorator;

/**
 * 通用确认弹窗：标题 + 正文 + 主按钮（房间完成 / 游戏失败等）。
 */
@ccclass('ConfirmPopupView')
export class ConfirmPopupView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property(Label)
    titleLabel: Label | null = null;

    @property(Label)
    bodyLabel: Label | null = null;

    @property(Node)
    confirmButton: Node | null = null;

    private _onConfirm: (() => void) | null = null;
    private _built = false;

    public show(title: string, body: string, confirmText: string, onConfirm: () => void): void {
        this.ensureBuilt();
        this._onConfirm = onConfirm;
        if (this.titleLabel) this.titleLabel.string = title;
        if (this.bodyLabel) this.bodyLabel.string = body;
        const lab = this.confirmButton?.getChildByName('Label')?.getComponent(Label);
        if (lab) lab.string = confirmText;
        this.node.active = true;
        if (this.panel) this.panel.active = true;
    }

    public hide(): void {
        this.node.active = false;
        this._onConfirm = null;
    }

    public get isOpen(): boolean {
        return this.node.active;
    }

    private onClickConfirm(): void {
        const cb = this._onConfirm;
        this.hide();
        cb?.();
    }

    private ensureBuilt(): void {
        if (this._built && this.panel && this.titleLabel && this.bodyLabel && this.confirmButton) {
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
            panel.addComponent(UITransform).setContentSize(480, 260);
            const sp = panel.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            this.node.addChild(panel);
            applyUiSolidBg(sp, 'white', new Color(245, 245, 248, 255));
        }
        this.panel = panel;

        let titleN = panel.getChildByName('Title');
        if (!titleN) {
            titleN = new Node('Title');
            titleN.layer = this.node.layer;
            titleN.addComponent(UITransform).setContentSize(400, 40);
            const lab = titleN.addComponent(Label);
            lab.fontSize = 30;
            lab.lineHeight = 36;
            lab.color = new Color(30, 30, 35, 255);
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            titleN.setPosition(0, 80, 0);
            panel.addChild(titleN);
        }
        this.titleLabel = titleN.getComponent(Label);

        let bodyN = panel.getChildByName('Body');
        if (!bodyN) {
            bodyN = new Node('Body');
            bodyN.layer = this.node.layer;
            bodyN.addComponent(UITransform).setContentSize(400, 80);
            const lab = bodyN.addComponent(Label);
            lab.fontSize = 22;
            lab.lineHeight = 30;
            lab.color = new Color(50, 50, 55, 255);
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            lab.verticalAlign = Label.VerticalAlign.CENTER;
            bodyN.setPosition(0, 10, 0);
            panel.addChild(bodyN);
        }
        this.bodyLabel = bodyN.getComponent(Label);

        let btn = panel.getChildByName('BtnConfirm');
        if (!btn) {
            btn = new Node('BtnConfirm');
            btn.layer = this.node.layer;
            btn.addComponent(UITransform).setContentSize(160, 48);
            const sp = btn.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(60, 100, 70, 255);
            const labN = new Node('Label');
            labN.layer = this.node.layer;
            labN.addComponent(UITransform).setContentSize(150, 40);
            const lab = labN.addComponent(Label);
            lab.string = '确认';
            lab.fontSize = 22;
            lab.color = Color.WHITE;
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            btn.addChild(labN);
            btn.setPosition(0, -80, 0);
            panel.addChild(btn);
            btn.addComponent(Button);
        }
        this.confirmButton = btn;
        btn.off(Button.EventType.CLICK);
        btn.on(Button.EventType.CLICK, this.onClickConfirm, this);

        this._built = true;
    }

    /** 挂到 Canvas，默认隐藏 */
    public static attachToCanvas(canvas: Node, name = 'ConfirmPopup'): ConfirmPopupView {
        let node = canvas.getChildByName(name);
        if (!node) {
            node = new Node(name);
            node.layer = canvas.layer;
            canvas.addChild(node);
        }
        let view = node.getComponent(ConfirmPopupView);
        if (!view) view = node.addComponent(ConfirmPopupView);
        view.ensureBuilt();
        node.active = false;
        node.setSiblingIndex(canvas.children.length - 1);
        return view;
    }
}
