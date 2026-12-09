import { _decorator, Component, Label, Sprite, SpriteFrame, UITransform } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 英雄表现：名标签 + 贴图换皮。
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

    /** 按选角替换 SpriteFrame */
    public applySpriteFrame(sf: SpriteFrame): void {
        const sp = this.getComponent(Sprite);
        if (!sp) {
            return;
        }
        sp.spriteFrame = sf;
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        const ui = this.getComponent(UITransform);
        if (ui) {
            ui.setContentSize(96, 128);
        }
    }
}
