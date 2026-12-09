import { _decorator, Button, Component, Node } from 'cc';
import { GameEvents } from '../../core/GameEvents';

const { ccclass, property } = _decorator;

/**
 * 右下技能按钮：攻击技（续气）/ 防御技（CD）。
 * 点击由 bindButtonClicks 代码绑定。
 */
@ccclass('SkillButtonsView')
export class SkillButtonsView extends Component {
    @property(Node)
    attackButton: Node | null = null;

    @property(Node)
    defendButton: Node | null = null;

    private _bound = false;

    /** 供 RunDirector 调用，挂上 CLICK */
    public bindButtonClicks(): void {
        if (this._bound) {
            return;
        }
        this._bound = true;
        const atk = this.attackButton?.getComponent(Button);
        const def = this.defendButton?.getComponent(Button);
        atk?.node.on(Button.EventType.CLICK, this.onClickAttack, this);
        def?.node.on(Button.EventType.CLICK, this.onClickDefend, this);
    }

    onLoad(): void {
        // 场景里若未走导演，也自行绑定
        this.bindButtonClicks();
    }

    public onClickAttack(): void {
        this.node.emit(GameEvents.SKILL_ATTACK_REQUEST);
    }

    public onClickDefend(): void {
        this.node.emit(GameEvents.SKILL_DEFEND_REQUEST);
    }
}
