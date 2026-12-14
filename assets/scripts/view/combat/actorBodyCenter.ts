import { Node, UITransform, Vec3 } from 'cc';

/**
 * 角色/怪物「碰撞与视觉」中心。
 *
 * 郑夯等 Spine 角色：脚点落在节点原点（或 Spine 子节点原点），立绘向上长，
 * 若只用根节点 UITransform 中心/世界坐标，碰撞会落在脚底（看起来在正下方）。
 * 有激活的 Spine 子节点时，取 Spine 内容矩形中心；否则取根节点内容中心。
 */
export function resolveActorBodyCenterWorld(node: Node, out: Vec3): void {
    const spine = node.getChildByName('Spine');
    if (spine?.isValid && spine.active) {
        const ui = spine.getComponent(UITransform);
        if (ui) {
            // 相对锚点：脚锚 (0.5,0) 时内容中心在 (0, height/2)
            out.set(0, ui.contentSize.height * 0.5, 0);
            ui.convertToWorldSpaceAR(out, out);
            return;
        }
        spine.getWorldPosition(out);
        out.y += 48 * Math.abs(spine.scale.y);
        return;
    }
    const ui = node.getComponent(UITransform);
    if (ui) {
        out.set(
            (0.5 - ui.anchorPoint.x) * ui.contentSize.width,
            (0.5 - ui.anchorPoint.y) * ui.contentSize.height,
            0,
        );
        ui.convertToWorldSpaceAR(out, out);
        return;
    }
    node.getWorldPosition(out);
}

/** 身体碰撞半径（像素） */
export function resolveActorBodyRadius(node: Node): number {
    const spine = node.getChildByName('Spine');
    if (spine?.isValid && spine.active) {
        const ui = spine.getComponent(UITransform);
        if (ui) {
            const w = ui.contentSize.width * Math.abs(spine.scale.x);
            const h = ui.contentSize.height * Math.abs(spine.scale.y);
            return Math.max(16, Math.min(w, h) * 0.45);
        }
        return 40 * Math.abs(spine.scale.y);
    }
    const ui = node.getComponent(UITransform);
    if (!ui) {
        return 40;
    }
    return Math.max(16, Math.min(ui.contentSize.width, ui.contentSize.height) * 0.45);
}
