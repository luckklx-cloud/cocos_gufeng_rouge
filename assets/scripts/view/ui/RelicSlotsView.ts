import { _decorator, Component, Node } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 右上圣物槽 ×4：只负责槽位节点引用，填充由局内导演驱动。
 */
@ccclass('RelicSlotsView')
export class RelicSlotsView extends Component {
    @property([Node])
    slots: Node[] = [];

    /** 显示某槽是否有圣物（占位：显隐子节点 Icon） */
    public setSlotFilled(index: number, filled: boolean): void {
        const slot = this.slots[index];
        if (!slot) {
            return;
        }
        const icon = slot.getChildByName('Icon');
        if (icon) {
            icon.active = filled;
        }
    }
}
