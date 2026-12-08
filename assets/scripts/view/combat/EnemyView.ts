import { _decorator, Component, Label } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 敌人表现占位：读配置 id，换皮与血条后续接。
 */
@ccclass('EnemyView')
export class EnemyView extends Component {
    @property
    monsterId = 'basic_1';

    @property(Label)
    nameLabel: Label | null = null;

    public applyDisplayName(name: string): void {
        if (this.nameLabel) {
            this.nameLabel.string = name;
        }
    }
}
