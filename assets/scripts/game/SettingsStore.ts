import { sys } from 'cc';

/**
 * 音量设置：读写微信/本地 localStorage。
 */
const KEY_BGM = 'dazhao_vol_bgm';
const KEY_SFX = 'dazhao_vol_sfx';

export class SettingsStore {
    static getBgmVolume(): number {
        const v = parseFloat(sys.localStorage.getItem(KEY_BGM) ?? '0.8');
        return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8;
    }

    static getSfxVolume(): number {
        const v = parseFloat(sys.localStorage.getItem(KEY_SFX) ?? '0.8');
        return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8;
    }

    static setBgmVolume(v: number): void {
        sys.localStorage.setItem(KEY_BGM, String(Math.min(1, Math.max(0, v))));
    }

    static setSfxVolume(v: number): void {
        sys.localStorage.setItem(KEY_SFX, String(Math.min(1, Math.max(0, v))));
    }
}
