import { _decorator, Component, Node } from 'cc';
import { GameEvents } from '../../core/GameEvents';

const { ccclass, property } = _decorator;

/**
 * 右下技能按钮：攻击技（续气）/ 防御技（CD）。
 * 只派发点击事件，是否可放由逻辑层判定。
 */
@ccclass('SkillButtonsView')
export class SkillButtonsView extends Component {
    @property(Node)
    attackButton: Node | null = null;

    @property(Node)
    defendButton: Node | null = null;

    /** 点击攻击技 */
    public onClickAttack(): void {
        this.node.emit(GameEvents.SKILL_ATTACK_REQUEST);
    }

    /** 点击防御技 */
    public onClickDefend(): void {
        this.node.emit(GameEvents.SKILL_DEFEND_REQUEST);
    }
}
