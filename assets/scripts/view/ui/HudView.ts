import { _decorator, Component, Label, ProgressBar } from 'cc';
import { GameEvents } from '../../core/GameEvents';

const { ccclass, property } = _decorator;

/**
 * HUD 表现组件：只负责显示，不计算伤害/续气。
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
        this.node.on(GameEvents.HERO_HP_CHANGED, this.onHpChanged, this);
        this.node.on(GameEvents.HERO_QI_CHANGED, this.onQiChanged, this);
    }

    onDisable(): void {
        this.node.off(GameEvents.HERO_HP_CHANGED, this.onHpChanged, this);
        this.node.off(GameEvents.HERO_QI_CHANGED, this.onQiChanged, this);
    }

    /** 供导演直接刷新（事件未通时兜底） */
    public applyHp(current: number, max: number): void {
        this.onHpChanged({ current, max });
    }

    public applyQi(current: number, max: number): void {
        this.onQiChanged({ current, max });
    }

    private onHpChanged(payload: { current: number; max: number }): void {
        if (this.hpLabel) {
            this.hpLabel.string = `${payload.current}/${payload.max}`;
        }
        if (this.hpBar && payload.max > 0) {
            this.hpBar.progress = payload.current / payload.max;
        }
    }

    private onQiChanged(payload: { current: number; max: number }): void {
        if (this.qiBar && payload.max > 0) {
            this.qiBar.progress = payload.current / payload.max;
        }
    }
}
