import { _decorator, Component, Node, director } from 'cc';

const { ccclass, property } = _decorator;

/**
 * 暂停菜单：继续 / 设置 / 放弃本局（魂保留，逻辑后续接）。
 */
@ccclass('PauseMenuView')
export class PauseMenuView extends Component {
    @property
    mainMenuSceneName = 'MainMenu';

    @property(Node)
    panel: Node | null = null;

    /** 打开暂停 */
    public open(): void {
        if (this.panel) {
            this.panel.active = true;
        }
        director.pause();
    }

    /** 继续游戏 */
    public onClickResume(): void {
        if (this.panel) {
            this.panel.active = false;
        }
        director.resume();
    }

    /** 放弃本局返回主界面 */
    public onClickAbandon(): void {
        director.resume();
        director.loadScene(this.mainMenuSceneName);
    }
}
