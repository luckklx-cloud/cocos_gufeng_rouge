import { _decorator, Component } from 'cc';

const { ccclass } = _decorator;

/**
 * @deprecated 近身触碰秒杀已废弃。普攻改为环绕投掷：见 WeaponOrbitAttack。
 * 保留空壳以免旧场景引用报错；逻辑已禁用。
 */
@ccclass('CombatTouchAttack')
export class CombatTouchAttack extends Component {
    update(): void {
        // no-op：勿再近身秒杀
    }
}
