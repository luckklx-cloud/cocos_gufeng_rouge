import { _decorator, Component, Label, Node } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 商人面板占位：左右分栏节点容器，商品填充后续接经济逻辑。
 */
@ccclass('MerchantPanelView')
export class MerchantPanelView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property(Label)
    titleLabel: Label | null = null;

    @property([Node])
    goodsSlots: Node[] = [];

    public open(title = '雾中货郎'): void {
        if (this.titleLabel) {
            this.titleLabel.string = title;
        }
        if (this.panel) {
            this.panel.active = true;
        }
    }

    public close(): void {
        if (this.panel) {
            this.panel.active = false;
        }
    }
}
