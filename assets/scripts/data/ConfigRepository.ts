import { resources, JsonAsset } from 'cc';
import type { GameConstConfig, HeroConfig, HeroesFile } from './ConfigTypes';

/**
 * 配置仓库：统一从 resources 加载 JSON，供逻辑/表现读取。
 * 数值只应来自这里，禁止在业务代码写死。
 */
export class ConfigRepository {
    private static _heroes: Map<string, HeroConfig> = new Map();
    private static _gameConst: GameConstConfig | null = null;
    private static _loaded = false;

    /** 是否已完成预加载 */
    static get isLoaded(): boolean {
        return this._loaded;
    }

    /**
     * 预加载必要配置。
     * 建议在启动场景调用，完成后再进主界面。
     */
    static preload(onComplete: (ok: boolean) => void): void {
        let pending = 2;
        let okAll = true;

        const done = (ok: boolean) => {
            if (!ok) {
                okAll = false;
            }
            pending -= 1;
            if (pending <= 0) {
                this._loaded = okAll;
                onComplete(okAll);
            }
        };

        resources.load('configs/heroes', JsonAsset, (err, asset) => {
            if (err || !asset) {
                console.error('[ConfigRepository] 加载 heroes 失败', err);
                done(false);
                return;
            }
            const data = asset.json as HeroesFile;
            this._heroes.clear();
            for (const h of data.heroes) {
                this._heroes.set(h.id, h);
            }
            done(true);
        });

        resources.load('configs/game_const', JsonAsset, (err, asset) => {
            if (err || !asset) {
                console.error('[ConfigRepository] 加载 game_const 失败', err);
                done(false);
                return;
            }
            this._gameConst = asset.json as GameConstConfig;
            done(true);
        });
    }

    /** 按 id 取英雄配置 */
    static getHero(heroId: string): HeroConfig {
        const h = this._heroes.get(heroId);
        if (!h) {
            throw new Error(`[ConfigRepository] 未知英雄 id: ${heroId}`);
        }
        return h;
    }

    /** 全部英雄（选角界面用） */
    static getAllHeroes(): HeroConfig[] {
        return Array.from(this._heroes.values());
    }

    /** 全局常量 */
    static getGameConst(): GameConstConfig {
        if (!this._gameConst) {
            throw new Error('[ConfigRepository] game_const 尚未加载');
        }
        return this._gameConst;
    }
}
