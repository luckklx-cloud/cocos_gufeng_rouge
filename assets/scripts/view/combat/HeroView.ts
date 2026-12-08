import { _decorator, Component, Label } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 英雄表现占位：挂名标签，移动/受击动画后续替换美术。
 */
@ccclass('HeroView')
export class HeroView extends Component {
    @property
    heroId = 'zheng_hang';

    @property(Label)
    nameLabel: Label | null = null;

    /** 按配置刷新显示名 */
    public applyDisplayName(name: string): void {
        if (this.nameLabel) {
            this.nameLabel.string = name;
        }
    }
}
