import {
    _decorator,
    Button,
    Color,
    Component,
    Label,
    Node,
    Sprite,
    SpriteFrame,
    UITransform,
} from 'cc';
import type { BackpackLogic } from '../../logic/BackpackLogic';
import { applyUiSolidBg } from './UiSolidBg';

const { ccclass, property } = _decorator;

/**
 * 背包弹层预制体视图：左人物+周围 5 装备栏，右背包 20 格。
 * 依据 draft-backpack.md / 用户布局要求；格子内容由 BackpackLogic 驱动。
 */
@ccclass('BackpackPanelView')
export class BackpackPanelView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property(Node)
    heroPortrait: Node | null = null;

    @property([Node])
    equipSlots: Node[] = [];

    @property([Node])
    bagSlots: Node[] = [];

    @property(Label)
    goldLabel: Label | null = null;

    private _built = false;
    private _onClose: (() => void) | null = null;

    public open(onClose?: () => void): void {
        this.ensureBuilt();
        this._onClose = onClose ?? null;
        this.node.active = true;
        if (this.panel) this.panel.active = true;
    }

    public close(): void {
        this.node.active = false;
        if (this.panel) this.panel.active = false;
        const cb = this._onClose;
        this._onClose = null;
        cb?.();
    }

    public get isOpen(): boolean {
        return this.node.active;
    }

    /** 刷新槽位文字与人物贴图 */
    public refresh(
        bag: BackpackLogic,
        gold: number,
        heroSf: SpriteFrame | null,
    ): void {
        this.ensureBuilt();
        if (this.goldLabel) {
            this.goldLabel.string = `金币 ${gold}`;
        }
        if (this.heroPortrait) {
            const sp = this.heroPortrait.getComponent(Sprite);
            if (sp && heroSf) {
                sp.spriteFrame = heroSf;
                sp.sizeMode = Sprite.SizeMode.CUSTOM;
            }
        }
        for (let i = 0; i < this.equipSlots.length; i++) {
            const slot = this.equipSlots[i];
            const lab = slot?.getChildByName('Label')?.getComponent(Label);
            const item = bag.equip[i];
            if (lab) lab.string = item ? item.displayName : `装备${i + 1}`;
        }
        for (let i = 0; i < this.bagSlots.length; i++) {
            const slot = this.bagSlots[i];
            const lab = slot?.getChildByName('Label')?.getComponent(Label);
            const item = bag.bag[i];
            if (lab) lab.string = item ? item.displayName : '';
        }
    }

    private ensureBuilt(): void {
        if (this._built && this.panel && this.equipSlots.length >= 5 && this.bagSlots.length >= 20) {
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
            applyUiSolidBg(sp, 'black', new Color(255, 255, 255, 200));
            dim.addComponent(Button);
            dim.on(Button.EventType.CLICK, () => this.close(), this);
        }

        let panel = this.node.getChildByName('Panel');
        if (!panel) {
            panel = new Node('Panel');
            panel.layer = this.node.layer;
            panel.addComponent(UITransform).setContentSize(1000, 560);
            const sp = panel.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            this.node.addChild(panel);
            applyUiSolidBg(sp, 'white', new Color(245, 245, 248, 255));
        }
        this.panel = panel;

        let title = panel.getChildByName('Title');
        if (!title) {
            title = new Node('Title');
            title.layer = this.node.layer;
            title.addComponent(UITransform).setContentSize(200, 40);
            const lab = title.addComponent(Label);
            lab.string = '背包';
            lab.fontSize = 28;
            lab.color = new Color(30, 30, 35, 255);
            title.setPosition(0, 240, 0);
            panel.addChild(title);
        }

        let goldN = panel.getChildByName('Gold');
        if (!goldN) {
            goldN = new Node('Gold');
            goldN.layer = this.node.layer;
            goldN.addComponent(UITransform).setContentSize(200, 30);
            const lab = goldN.addComponent(Label);
            lab.fontSize = 20;
            lab.color = new Color(120, 90, 20, 255);
            goldN.setPosition(200, 240, 0);
            panel.addChild(goldN);
        }
        this.goldLabel = goldN.getComponent(Label);

        let closeBtn = panel.getChildByName('BtnClose');
        if (!closeBtn) {
            closeBtn = new Node('BtnClose');
            closeBtn.layer = this.node.layer;
            closeBtn.addComponent(UITransform).setContentSize(100, 44);
            const sp = closeBtn.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(60, 60, 70, 255);
            const labN = new Node('Label');
            labN.layer = this.node.layer;
            labN.addComponent(UITransform).setContentSize(90, 36);
            const lab = labN.addComponent(Label);
            lab.string = '关闭';
            lab.fontSize = 20;
            lab.color = Color.WHITE;
            lab.horizontalAlign = Label.HorizontalAlign.CENTER;
            closeBtn.addChild(labN);
            closeBtn.setPosition(420, 240, 0);
            panel.addChild(closeBtn);
            closeBtn.addComponent(Button);
        }
        closeBtn.off(Button.EventType.CLICK);
        closeBtn.on(Button.EventType.CLICK, () => this.close(), this);

        // —— 左侧：人物 + 周围 5 装备栏 ——
        let hero = panel.getChildByName('HeroPortrait');
        if (!hero) {
            hero = new Node('HeroPortrait');
            hero.layer = this.node.layer;
            hero.addComponent(UITransform).setContentSize(120, 160);
            const sp = hero.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            sp.color = new Color(180, 170, 160, 255);
            hero.setPosition(-280, 20, 0);
            panel.addChild(hero);
        }
        this.heroPortrait = hero;

        // 装备栏环绕人物：上、左上、右上、左下、右下
        const equipPos = [
            { x: -280, y: 160 },
            { x: -400, y: 70 },
            { x: -160, y: 70 },
            { x: -400, y: -50 },
            { x: -160, y: -50 },
        ];
        const equips: Node[] = [];
        for (let i = 0; i < 5; i++) {
            const name = `Equip${i}`;
            let slot = panel.getChildByName(name);
            if (!slot) {
                slot = this.makeSlot(panel, name, 88, new Color(90, 100, 120, 230));
                slot.setPosition(equipPos[i].x, equipPos[i].y, 0);
            }
            equips.push(slot);
        }
        this.equipSlots = equips;

        // —— 右侧：背包 4×5 ——
        const bags: Node[] = [];
        const startX = 40;
        const startY = 140;
        const gap = 92;
        for (let i = 0; i < 20; i++) {
            const name = `Bag${i}`;
            let slot = panel.getChildByName(name);
            if (!slot) {
                slot = this.makeSlot(panel, name, 80, new Color(210, 212, 218, 255));
                const col = i % 5;
                const row = Math.floor(i / 5);
                slot.setPosition(startX + col * gap, startY - row * gap, 0);
            }
            bags.push(slot);
        }
        this.bagSlots = bags;

        let tip = panel.getChildByName('Tip');
        if (!tip) {
            tip = new Node('Tip');
            tip.layer = this.node.layer;
            tip.addComponent(UITransform).setContentSize(420, 30);
            const lab = tip.addComponent(Label);
            lab.string = '左：角色与装备栏 ×5　右：背包 ×20';
            lab.fontSize = 16;
            lab.color = new Color(100, 100, 110, 255);
            tip.setPosition(120, -230, 0);
            panel.addChild(tip);
        }

        this._built = true;
    }

    private makeSlot(parent: Node, name: string, size: number, color: Color): Node {
        const slot = new Node(name);
        slot.layer = this.node.layer;
        slot.addComponent(UITransform).setContentSize(size, size);
        const sp = slot.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.color = color;
        const labN = new Node('Label');
        labN.layer = this.node.layer;
        labN.addComponent(UITransform).setContentSize(size - 8, size - 8);
        const lab = labN.addComponent(Label);
        lab.fontSize = 16;
        lab.lineHeight = 18;
        lab.color = new Color(30, 30, 35, 255);
        lab.horizontalAlign = Label.HorizontalAlign.CENTER;
        lab.verticalAlign = Label.VerticalAlign.CENTER;
        lab.overflow = Label.Overflow.SHRINK;
        slot.addChild(labN);
        parent.addChild(slot);
        return slot;
    }

    public static attachToCanvas(canvas: Node): BackpackPanelView {
        let node = canvas.getChildByName('BackpackPanel');
        if (!node) {
            node = new Node('BackpackPanel');
            node.layer = canvas.layer;
            canvas.addChild(node);
        }
        let view = node.getComponent(BackpackPanelView);
        if (!view) view = node.addComponent(BackpackPanelView);
        view.ensureBuilt();
        node.active = false;
        node.setSiblingIndex(canvas.children.length - 1);
        return view;
    }
}
