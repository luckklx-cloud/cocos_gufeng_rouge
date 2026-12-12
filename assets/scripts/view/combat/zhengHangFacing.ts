/**
 * 郑夯面向纯函数（便于自测，不依赖节点）。
 *
 * 约定：
 * - enemyDx / moveDx > 0 表示目标或移动在角色右侧
 * - 返回值是 Spine 节点 scale.x 的符号（再乘 displayScale）
 * - artFacesRight：骨骼默认立绘是否朝右；本资源实测默认朝左，故为 false
 */

/** 从最近怪水平位移与移动位移，决定面向符号（+1 / -1）；无法决定时返回 0 */
export function resolveFaceSign(
    enemyDx: number | null,
    moveDx: number,
    artFacesRight: boolean,
): number {
    let dir: number | null = null;
    if (enemyDx != null && Math.abs(enemyDx) >= 0.5) {
        dir = enemyDx;
    } else if (Math.abs(moveDx) >= 0.01) {
        dir = moveDx;
    }
    if (dir == null) {
        return 0;
    }
    const wantRight = dir > 0;
    // 立绘朝右：右侧 → +1；立绘朝左：右侧 → -1（镜像后才朝右）
    if (artFacesRight) {
        return wantRight ? 1 : -1;
    }
    return wantRight ? -1 : 1;
}

/** 自测用例；返回失败说明，全部通过返回空数组 */
export function runZhengHangFacingSelfTest(): string[] {
    const fails: string[] = [];
    const artLeft = false; // 本 Spine 默认朝左
    const expect = (
        name: string,
        enemyDx: number | null,
        moveDx: number,
        want: number,
    ): void => {
        const got = resolveFaceSign(enemyDx, moveDx, artLeft);
        if (got !== want) {
            fails.push(`${name}: got ${got}, want ${want}`);
        }
    };
    // 有怪：怪在左 → 角色应朝左 → 立绘朝左时 scale 符号 +1（不镜像）
    expect('enemy left', -100, 1, 1);
    // 有怪：怪在右 → 朝右 → 需镜像 -1
    expect('enemy right', 100, -1, -1);
    // 有怪时忽略移动方向
    expect('enemy overrides move', -50, 1, 1);
    // 无怪：向右走 → 朝右 → -1
    expect('no enemy move right', null, 1, -1);
    // 无怪：向左走 → 朝左 → +1
    expect('no enemy move left', null, -1, 1);
    // 无输入
    expect('idle keep', null, 0, 0);
    return fails;
}
