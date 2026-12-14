import { Color, Sprite, SpriteFrame, assetManager } from 'cc';

/** arts/ui/bg-black.png · spriteFrame */
const BG_BLACK_SF = '38d13dc9-b893-4dca-a75f-3c7c43686747@f9941';
/** arts/ui/bg-white.png · spriteFrame */
const BG_WHITE_SF = 'd52a52ca-4a80-42d6-945e-9ddff52c0d62@f9941';

export type UiSolidBgKind = 'black' | 'white';

const cache: Partial<Record<UiSolidBgKind, SpriteFrame | null>> = {};
const waiters: Partial<Record<UiSolidBgKind, Array<(sf: SpriteFrame | null) => void>>> = {};

function uuidOf(kind: UiSolidBgKind): string {
    return kind === 'black' ? BG_BLACK_SF : BG_WHITE_SF;
}

/**
 * 加载 arts/ui 下的纯色背景精灵（bg-black / bg-white）。
 * 后续 UI 黑白底统一走这里，勿再无贴图色块硬撑。
 */
export function loadUiSolidBg(
    kind: UiSolidBgKind,
    cb: (sf: SpriteFrame | null) => void,
): void {
    const hit = cache[kind];
    if (hit !== undefined) {
        cb(hit);
        return;
    }
    const q = waiters[kind] ?? (waiters[kind] = []);
    q.push(cb);
    if (q.length > 1) return;
    assetManager.loadAny({ uuid: uuidOf(kind) }, (err, data) => {
        const sf = (!err && data instanceof SpriteFrame ? data : null) as SpriteFrame | null;
        if (err) {
            console.warn(`[UiSolidBg] 加载 bg-${kind} 失败`, err);
        }
        cache[kind] = sf;
        const list = waiters[kind] ?? [];
        waiters[kind] = undefined;
        for (const w of list) w(sf);
    });
}

/**
 * 给 Sprite 套上黑/白底精灵；可叠加 tint（遮罩半透明等）。
 * sizeMode 保持调用方已设的 CUSTOM。
 */
export function applyUiSolidBg(
    sprite: Sprite | null | undefined,
    kind: UiSolidBgKind,
    tint?: Color,
): void {
    if (!sprite) return;
    if (tint) sprite.color = tint;
    loadUiSolidBg(kind, (sf) => {
        if (!sf || !sprite.isValid) return;
        sprite.spriteFrame = sf;
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.enabled = true;
    });
}
