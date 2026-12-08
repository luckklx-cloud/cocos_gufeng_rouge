import { _decorator, Component, Node, director } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 主界面：开始本局 / 角色三选一占位。
 * 数值与存档逻辑后续接入导演类，此处只做场景跳转。
 */
@ccclass('MainMenuView')
export class MainMenuView extends Component {
    /** 开始本局后进入的场景名（编辑器配置） */
    @property
    runSceneName = 'Run';

    /** 当前选中的英雄 id（占位，后续接配置表） */
    @property
    selectedHeroId = 'zheng_hang';

    /** 开始按钮节点（可选，用于显隐） */
    @property(Node)
    startButton: Node | null = null;

    /** 点击「开始本局」 */
    public onClickStart(): void {
        director.loadScene(this.runSceneName);
    }

    /** 选择郑夯 */
    public onSelectZhengHang(): void {
        this.selectedHeroId = 'zheng_hang';
    }

    /** 选择苏墨 */
    public onSelectSuMo(): void {
        this.selectedHeroId = 'su_mo';
    }

    /** 选择顾无妄 */
    public onSelectGuWuWang(): void {
        this.selectedHeroId = 'gu_wu_wang';
    }
}
