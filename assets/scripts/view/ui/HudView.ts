import { _decorator, Component, Label, ProgressBar } from 'cc';
import { GameEvents } from '../../core/GameEvents';

const { ccclass, property } = _decorator;

/**
 * HUD 表现组件：只负责显示，不计算伤害/续气。
 * 请挂到 HUD 预制体上，在编辑器绑定 Label / ProgressBar。
 */
@ccclass('HudView')
export class HudView extends Component {
    @property(Label)
    hpLabel: Label | null = null;

    @property(ProgressBar)
    hpBar: ProgressBar | null = null;

    @property(ProgressBar)
    qiBar: ProgressBar | null = null;

    onEnable(): void {
        // 监听逻辑层事件；具体派发器后续接入导演类
        this.node.on(GameEvents.HERO_HP_CHANGED, this.onHpChanged, this);
        this.node.on(GameEvents.HERO_QI_CHANGED, this.onQiChanged, this);
    }

    onDisable(): void {
        this.node.off(GameEvents.HERO_HP_CHANGED, this.onHpChanged, this);
        this.node.off(GameEvents.HERO_QI_CHANGED, this.onQiChanged, this);
    }

    /** 刷新生命显示 */
    private onHpChanged(payload: { current: number; max: number }): void {
        if (this.hpLabel) {
            this.hpLabel.string = `${payload.current}/${payload.max}`;
        }
        if (this.hpBar && payload.max > 0) {
            this.hpBar.progress = payload.current / payload.max;
        }
    }

    /** 刷新续气条 */
    private onQiChanged(payload: { current: number; max: number }): void {
        if (this.qiBar && payload.max > 0) {
            this.qiBar.progress = payload.current / payload.max;
        }
    }
}
