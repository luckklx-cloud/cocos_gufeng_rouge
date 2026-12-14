import { resources, JsonAsset } from 'cc';
import type {
    GameConstConfig,
    HeroConfig,
    HeroesFile,
    MonsterConfig,
    MonstersFile,
    UpgradeCardsFile,
} from './ConfigTypes';
import { WeaponCatalog, type WeaponsFile } from './WeaponCatalog';

/**
 * 配置仓库：统一从 resources 加载 JSON，供逻辑/表现读取。
 * 数值只应来自这里，禁止在业务代码写死。
 */
export class ConfigRepository {
    private static _heroes: Map<string, HeroConfig> = new Map();
    private static _monsters: Map<string, MonsterConfig> = new Map();
    private static _monsterList: MonsterConfig[] = [];
    private static _stageCoeffs: number[] = [1];
    private static _spawnRange = { min: 3, max: 5 };
    private static _gameConst: GameConstConfig | null = null;
    private static _upgradeCards: UpgradeCardsFile | null = null;
    private static _loaded = false;

    static get isLoaded(): boolean {
        return this._loaded;
    }

    /**
     * 预加载必要配置。
     * 建议在启动场景调用，完成后再进主界面。
     */
    static preload(onComplete: (ok: boolean) => void): void {
        let pending = 5;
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

        resources.load('configs/monsters', JsonAsset, (err, asset) => {
            if (err || !asset) {
                console.error('[ConfigRepository] 加载 monsters 失败', err);
                done(false);
                return;
            }
            const data = asset.json as MonstersFile;
            this._monsters.clear();
            this._monsterList = data.normals.slice();
            for (const m of data.normals) {
                this._monsters.set(m.id, m);
            }
            this._stageCoeffs = data.stageCoeffs?.length ? data.stageCoeffs : [1];
            this._spawnRange = data.spawnPerCombatRoom ?? { min: 3, max: 5 };
            done(true);
        });

        resources.load('configs/upgrade_cards', JsonAsset, (err, asset) => {
            if (err || !asset) {
                console.warn('[ConfigRepository] 加载 upgrade_cards 失败，将用逻辑层兜底', err);
                this._upgradeCards = null;
                done(true); // 升级卡允许兜底，不阻断开局
                return;
            }
            this._upgradeCards = asset.json as UpgradeCardsFile;
            done(true);
        });

        resources.load('configs/weapons', JsonAsset, (err, asset) => {
            if (err || !asset) {
                console.warn('[ConfigRepository] 加载 weapons 失败，将用 WeaponCatalog 兜底', err);
                WeaponCatalog.setFile(null);
                done(true);
                return;
            }
            WeaponCatalog.setFile(asset.json as WeaponsFile);
            done(true);
        });
    }

    static getHero(heroId: string): HeroConfig {
        const h = this._heroes.get(heroId);
        if (!h) {
            throw new Error(`[ConfigRepository] 未知英雄 id: ${heroId}`);
        }
        return h;
    }

    static getAllHeroes(): HeroConfig[] {
        return Array.from(this._heroes.values());
    }

    static getGameConst(): GameConstConfig {
        if (!this._gameConst) {
            throw new Error('[ConfigRepository] game_const 尚未加载');
        }
        return this._gameConst;
    }

    static getMonster(id: string): MonsterConfig {
        const m = this._monsters.get(id);
        if (!m) {
            throw new Error(`[ConfigRepository] 未知怪物 id: ${id}`);
        }
        return m;
    }

    static getAllNormalMonsters(): MonsterConfig[] {
        return this._monsterList.slice();
    }

    /** 关卡系数（stage 从 1 起） */
    static getStageCoeff(stage: number): number {
        const idx = Math.max(0, Math.min(this._stageCoeffs.length - 1, stage - 1));
        return this._stageCoeffs[idx] ?? 1;
    }

    static getSpawnRange(): { min: number; max: number } {
        return { ...this._spawnRange };
    }

    /** 升级三选一卡池；未加载时返回 null（逻辑层有兜底） */
    static getUpgradeCards(): UpgradeCardsFile | null {
        return this._upgradeCards;
    }
}
