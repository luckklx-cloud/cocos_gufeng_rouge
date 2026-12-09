/**
 * 本局会话（内存单例）：主界面选角等跨场景数据。
 * 不写死玩法数值；仅存选择结果。
 */
export class RunSession {
    private static _selectedHeroId = 'zheng_hang';

    static get selectedHeroId(): string {
        return RunSession._selectedHeroId;
    }

    static set selectedHeroId(id: string) {
        RunSession._selectedHeroId = id;
    }

    /** 重置为默认（新开局前可调用） */
    static reset(): void {
        RunSession._selectedHeroId = 'zheng_hang';
    }
}
