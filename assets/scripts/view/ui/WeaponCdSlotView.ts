import {
    _decorator,
    Color,
    Component,
    Label,
    Node,
    Sprite,
    UITransform,
    Vec2,
} from 'cc';
import { WeaponOrbitAttack } from '../../game/WeaponOrbitAttack';

const { ccclass, property } = _decorator;

/**
 * 底部居中当前武器槽：图标 + 名称 + CD 灰色径向遮罩。
 * 建议用预制体装配；也可由 RunDirector 运行时 ensure。
 */
@ccclass('WeaponCdSlotView')
export class WeaponCdSlotView extends Component {
    @property(Sprite)
    frame: Sprite | null = null;

    @property(Sprite)
    icon: Sprite | null = null;

    @property(Label)
    nameLabel: Label | null = null;

    /** 灰色径向填充遮罩：fillRange 1→0 随 CD 结束 */
    @property(Sprite)
    cdMask: Sprite | null = null;

    @property(Label)
    cdLabel: Label | null = null;

    @property(WeaponOrbitAttack)
    weaponAttack: WeaponOrbitAttack | null = null;

    private _bound = false;

    public bindWeapon(atk: WeaponOrbitAttack, spriteSrc?: Sprite | null): void {
        this.weaponAttack = atk;
        this.ensureBuilt(spriteSrc ?? null);
        this.refreshStatic();
        this._bound = true;
    }

    /** 若未在编辑器装配，则自建一套简易槽位 UI */
    public ensureBuilt(spriteSrc: Sprite | null): void {
        if (this.frame && this.icon && this.cdMask && this.nameLabel) {
            this.setupCdMaskType();
            return;
        }
        const rootUi = this.getComponent(UITransform) ?? this.addComponent(UITransform);
        rootUi.setContentSize(96, 110);

        const mkSprite = (name: string, w: number, h: number, color: Color, parent: Node) => {
            const n = new Node(name);
            n.layer = parent.layer;
            n.addComponent(UITransform).setContentSize(w, h);
            const sp = n.addComponent(Sprite);
            sp.sizeMode = Sprite.SizeMode.CUSTOM;
            if (spriteSrc?.spriteFrame) {
                sp.spriteFrame = spriteSrc.spriteFrame;
            }
            sp.color = color;
            parent.addChild(n);
            return sp;
        };

        this.frame = mkSprite('Frame', 88, 88, new Color(50, 45, 55, 230), this.node);
        this.icon = mkSprite('Icon', 56, 56, new Color(255, 200, 60, 255), this.node);
        this.cdMask = mkSprite('CdMask', 84, 84, new Color(20, 20, 20, 170), this.node);
        this.setupCdMaskType();

        const nameN = new Node('Name');
        nameN.layer = this.node.layer;
        nameN.addComponent(UITransform).setContentSize(100, 24);
        const lab = nameN.addComponent(Label);
        lab.fontSize = 18;
        lab.lineHeight = 22;
        lab.color = Color.WHITE;
        lab.string = '';
        nameN.setPosition(0, -58, 0);
        this.node.addChild(nameN);
        this.nameLabel = lab;

        const cdN = new Node('CdText');
        cdN.layer = this.node.layer;
        cdN.addComponent(UITransform).setContentSize(80, 24);
        const cdLab = cdN.addComponent(Label);
        cdLab.fontSize = 16;
        cdLab.lineHeight = 20;
        cdLab.color = Color.WHITE;
        cdLab.string = '';
        this.node.addChild(cdN);
        this.cdLabel = cdLab;
    }

    private setupCdMaskType(): void {
        if (!this.cdMask) return;
        this.cdMask.type = Sprite.Type.FILLED;
        this.cdMask.fillType = Sprite.FillType.RADIAL;
        this.cdMask.fillCenter = new Vec2(0.5, 0.5);
        this.cdMask.fillStart = 0.25; // 从正上开始转
        this.cdMask.fillRange = 0;
        this.cdMask.node.active = false;
    }

    private refreshStatic(): void {
        const atk = this.weaponAttack;
        if (!atk) return;
        if (this.nameLabel) {
            this.nameLabel.string = atk.shortName;
        }
        if (this.icon) {
            this.icon.color = atk.weaponColor;
        }
    }

    update(): void {
        if (!this._bound || !this.weaponAttack) {
            return;
        }
        const p = this.weaponAttack.getCdProgress();
        const onCd = p > 0.01;
        if (this.cdMask) {
            this.cdMask.node.active = onCd;
            // 刚进 CD 为 1，结束为 0：遮罩转完正好可用
            this.cdMask.fillRange = onCd ? p : 0;
        }
        if (this.cdLabel) {
            if (onCd) {
                this.cdLabel.string = this.weaponAttack.getCdRemaining().toFixed(1);
            } else {
                this.cdLabel.string = '';
            }
        }
    }

    /** 挂到 Canvas 正下方中间 */
    public static attachToCanvas(
        canvas: Node,
        atk: WeaponOrbitAttack,
        spriteSrc: Sprite | null,
    ): WeaponCdSlotView {
        let node = canvas.getChildByName('WeaponCdSlot');
        if (!node) {
            node = new Node('WeaponCdSlot');
            node.layer = canvas.layer;
            canvas.addChild(node);
        }
        let view = node.getComponent(WeaponCdSlotView);
        if (!view) {
            view = node.addComponent(WeaponCdSlotView);
        }
        const ui = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        ui.setContentSize(96, 110);
        // 底部居中：相对 Canvas 中心
        node.setPosition(0, -320, 0);
        view.bindWeapon(atk, spriteSrc);
        node.setSiblingIndex(canvas.children.length - 1);
        return view;
    }
}
