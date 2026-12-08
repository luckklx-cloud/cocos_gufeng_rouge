import { _decorator, Component, director } from 'cc';
import { ConfigRepository } from '../data/ConfigRepository';

const { ccclass, property } = _decorator;

/**
 * 启动加载器：挂到 Boot 场景根节点。
 * 负责预加载配置后跳转主界面场景（场景名在编辑器属性里配，不写死流程外的魔法串到逻辑深处）。
 */
@ccclass('BootLoader')
export class BootLoader extends Component {
    /** 配置加载完成后进入的场景名（编辑器填写，如 MainMenu） */
    @property
    nextSceneName = 'MainMenu';

    start(): void {
        ConfigRepository.preload((ok) => {
            if (!ok) {
                console.error('[BootLoader] 配置加载失败，请检查 resources/configs');
                return;
            }
            director.loadScene(this.nextSceneName);
        });
    }
}
