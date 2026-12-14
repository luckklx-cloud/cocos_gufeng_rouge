/**
 * 郑夯面向纯函数（便于自测，不依赖节点）。
 *
 * 约定：
 * - enemyDx / moveDx > 0 表示目标或移动在角色右侧
 * - 返回值是 Spine 节点 scale.x 的符号（再乘 displayScale）
 * - artFacesRight：骨骼默认立绘是否朝右；本预制体/资源默认朝左，故为 false
 *
 * 规则：
 * - 有怪（enemyDx != null）：只用怪的水平位移；|dx| 太小则返回 0（保持当前面向，绝不改跟行走）
 * - 无怪：跟行走方向；都没有则返回 0
 */

/** 从最近怪水平位移与移动位移，决定面向符号（+1 / -1）；无法决定时返回 0 */
export function resolveFaceSign(
    enemyDx: number | null,
    moveDx: number,
    artFacesRight: boolean,
): number {
    let dir: number | null = null;
    if (enemyDx != null) {
        // 有存活怪：始终以怪为准；几乎同 X 时保持当前面向，不回落到行走方向
        if (Math.abs(enemyDx) < 0.5) {
            return 0;
        }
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
    const artLeft = false; // 预制体默认朝左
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
    // 有怪：怪在左 → 朝左 → 立绘朝左不镜像 +1
    expect('enemy left', -100, 1, 1);
    // 有怪：怪在右 → 朝右 → 需镜像 -1
    expect('enemy right', 100, -1, -1);
    // 有怪时忽略移动方向
    expect('enemy overrides move', -50, 1, 1);
    // 有怪但几乎同 X：保持（返回 0），不跟行走
    expect('enemy same X keep', 0.1, 1, 0);
    expect('enemy same X keep neg', -0.2, -1, 0);
    // 无怪：向右走 → 朝右 → -1
    expect('no enemy move right', null, 1, -1);
    // 无怪：向左走 → 朝左 → +1
    expect('no enemy move left', null, -1, 1);
    // 无输入
    expect('idle keep', null, 0, 0);
    return fails;
}
