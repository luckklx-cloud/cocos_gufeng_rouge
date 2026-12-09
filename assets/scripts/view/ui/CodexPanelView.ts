import { _decorator, Button, Component, Label, Node } from 'cc';
import { ConfigRepository } from '../../data/ConfigRepository';

const { ccclass, property } = _decorator;

/**
 * 图鉴占位面板：展示已配置的怪物/英雄名单（完整图鉴后续扩）。
 */
@ccclass('CodexPanelView')
export class CodexPanelView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property(Label)
    contentLabel: Label | null = null;

    @property(Button)
    closeButton: Button | null = null;

    onLoad(): void {
        this.closeButton?.node.on(Button.EventType.CLICK, this.hide, this);
        this.refresh();
    }

    public show(): void {
        this.refresh();
        if (this.panel) this.panel.active = true;
    }

    public hide(): void {
        if (this.panel) this.panel.active = false;
    }

    private refresh(): void {
        if (!this.contentLabel) return;
        const heroes = ConfigRepository.isLoaded
            ? ConfigRepository.getAllHeroes()
                  .map((h) => h.displayName)
                  .join('、')
            : '（配置未加载）';
        const monsters = ConfigRepository.isLoaded
            ? ConfigRepository.getAllNormalMonsters()
                  .map((m) => m.displayName)
                  .join('、')
            : '';
        this.contentLabel.string = `【英雄】${heroes}\n【怪物】${monsters}\n\n圣物图鉴收集进度后续接入。`;
    }
}
