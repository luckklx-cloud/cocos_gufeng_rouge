import { _decorator, Button, Component, Label, Node } from 'cc';
import { SettingsStore } from '../../game/SettingsStore';

const { ccclass, property } = _decorator;

/**
 * 音量设置面板：BGM / 音效，持久化到 localStorage。
 */
@ccclass('SettingsPanelView')
export class SettingsPanelView extends Component {
    @property(Node)
    panel: Node | null = null;

    @property(Label)
    bgmValueLabel: Label | null = null;

    @property(Label)
    sfxValueLabel: Label | null = null;

    @property(Button)
    closeButton: Button | null = null;

    onLoad(): void {
        this.closeButton?.node.on(Button.EventType.CLICK, this.hide, this);
        this.bindNamed('BtnBgmDown', () => this.adjustBgm(-0.1));
        this.bindNamed('BtnBgmUp', () => this.adjustBgm(0.1));
        this.bindNamed('BtnSfxDown', () => this.adjustSfx(-0.1));
        this.bindNamed('BtnSfxUp', () => this.adjustSfx(0.1));
        this.refreshLabels();
    }

    private bindNamed(name: string, handler: () => void): void {
        const n = this.node.getChildByName(name);
        const btn = n?.getComponent(Button);
        btn?.node.on(Button.EventType.CLICK, handler, this);
    }

    public show(): void {
        if (this.panel) this.panel.active = true;
        this.refreshLabels();
    }

    public hide(): void {
        if (this.panel) this.panel.active = false;
    }

    private adjustBgm(delta: number): void {
        SettingsStore.setBgmVolume(SettingsStore.getBgmVolume() + delta);
        this.refreshLabels();
    }

    private adjustSfx(delta: number): void {
        SettingsStore.setSfxVolume(SettingsStore.getSfxVolume() + delta);
        this.refreshLabels();
    }

    private refreshLabels(): void {
        if (this.bgmValueLabel) {
            this.bgmValueLabel.string = `音乐 ${Math.round(SettingsStore.getBgmVolume() * 100)}%`;
        }
        if (this.sfxValueLabel) {
            this.sfxValueLabel.string = `音效 ${Math.round(SettingsStore.getSfxVolume() * 100)}%`;
        }
    }
}
