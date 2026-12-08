import { _decorator, Component, Node } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 背包弹层：装备槽 ×5 + 背包格 ×20 的节点容器。
 * 格子填充由背包逻辑驱动，本组件只管显隐。
 */
@ccclass('BackpackPanelView')
export class BackpackPanelView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property([Node])
    equipSlots: Node[] = [];

    @property([Node])
    bagSlots: Node[] = [];

    public open(): void {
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
