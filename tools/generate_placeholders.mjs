/**
 * 生成本地占位预制体 / 2D 场景（Cocos Creator 3.8.x JSON）。
 * 使用引擎内置 UI 精灵，后续替换美术即可。
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

const SPRITE = {
  button: '20835ba4-6145-4fbc-a58a-051ce700aa3e@f9941',
  buttonPressed: '544e49d6-3f05-4fa8-9a9e-091f98fc2ce8@f9941',
  buttonDisabled: '951249e0-9f16-456d-8b85-a6ca954da16b@f9941',
  default: '57520716-48c8-4a19-8acf-41c9f8777fb0@f9941',
  barBg: '9fd900dd-221b-4f89-8f2c-fba34243c835@f9941',
  barFill: '24a704da-2867-446d-8d1a-5e920c75e09d@f9941',
};

const LAYER_UI = 33554432;
const Base64KeyChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function compressUuid(uuid) {
  const u = uuid.replace(/-/g, '');
  let result = u.slice(0, 5);
  for (let i = 5; i < 32; i += 3) {
    const v = parseInt(u.slice(i, i + 3).padEnd(3, '0'), 16);
    result += Base64KeyChars[v >> 6];
    result += Base64KeyChars[v & 63];
  }
  return result;
}

function uuid() {
  return crypto.randomUUID();
}

function fileId() {
  // Cocos fileId：约 22 字符
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let s = '';
  for (let i = 0; i < 22; i++) s += chars[(Math.random() * 64) | 0];
  return s;
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function writeMeta(filePath, importer, assetUuid) {
  writeJson(`${filePath}.meta`, {
    ver: importer === 'typescript' ? '4.0.24' : '1.1.50',
    importer,
    imported: true,
    uuid: assetUuid,
    files: importer === 'typescript' ? [] : ['.json'],
    subMetas: {},
    userData: {},
  });
}

function ensureScriptMeta(relPath, fixedUuid) {
  const abs = path.join(ASSETS, relPath);
  const metaPath = `${abs}.meta`;
  if (fs.existsSync(metaPath)) {
    const existing = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    return existing.uuid;
  }
  const id = fixedUuid || uuid();
  writeMeta(abs, 'typescript', id);
  return id;
}

class Builder {
  constructor(rootName) {
    this.rootName = rootName;
    this.objs = [];
    this.rootId = -1;
  }

  push(obj) {
    this.objs.push(obj);
    return this.objs.length - 1;
  }

  vec3(x = 0, y = 0, z = 0) {
    return { __type__: 'cc.Vec3', x, y, z };
  }

  quat(x = 0, y = 0, z = 0, w = 1) {
    return { __type__: 'cc.Quat', x, y, z, w };
  }

  color(r, g, b, a = 255) {
    return { __type__: 'cc.Color', r, g, b, a };
  }

  size(width, height) {
    return { __type__: 'cc.Size', width, height };
  }

  vec2(x, y) {
    return { __type__: 'cc.Vec2', x, y };
  }

  node(name, parentId, opts = {}) {
    const id = this.push({
      __type__: 'cc.Node',
      _name: name,
      _objFlags: opts.objFlags ?? 0,
      __editorExtras__: {},
      _parent: parentId == null ? null : { __id__: parentId },
      _children: [],
      _active: opts.active !== false,
      _components: [],
      _prefab: null,
      _lpos: this.vec3(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0),
      _lrot: this.quat(),
      _lscale: this.vec3(opts.sx ?? 1, opts.sy ?? 1, opts.sz ?? 1),
      _mobility: 0,
      _layer: opts.layer ?? LAYER_UI,
      _euler: this.vec3(),
      _id: '',
    });
    if (parentId != null) {
      this.objs[parentId]._children.push({ __id__: id });
    }
    return id;
  }

  attachPrefabInfo(nodeId, assetRef) {
    const infoId = this.push({
      __type__: 'cc.PrefabInfo',
      root: { __id__: this.rootId },
      asset: assetRef,
      fileId: fileId(),
      instance: null,
      targetOverrides: null,
      nestedPrefabInstanceRoots: null,
    });
    this.objs[nodeId]._prefab = { __id__: infoId };
    return infoId;
  }

  uiTransform(nodeId, width, height, anchorX = 0.5, anchorY = 0.5) {
    const compId = this.push({
      __type__: 'cc.UITransform',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: nodeId },
      _enabled: true,
      __prefab: null,
      _contentSize: this.size(width, height),
      _anchorPoint: this.vec2(anchorX, anchorY),
      _id: '',
    });
    this.objs[nodeId]._components.push({ __id__: compId });
    return compId;
  }

  sprite(nodeId, spriteUuid, color, type = 1) {
    const compId = this.push({
      __type__: 'cc.Sprite',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: nodeId },
      _enabled: true,
      __prefab: null,
      _customMaterial: null,
      _srcBlendFactor: 2,
      _dstBlendFactor: 4,
      _color: color,
      _spriteFrame: { __uuid__: spriteUuid, __expectedType__: 'cc.SpriteFrame' },
      _type: type,
      _fillType: 0,
      _sizeMode: 0,
      _fillCenter: this.vec2(0, 0),
      _fillStart: 0,
      _fillRange: 0,
      _isTrimmedMode: true,
      _useGrayscale: false,
      _atlas: null,
      _id: '',
    });
    this.objs[nodeId]._components.push({ __id__: compId });
    return compId;
  }

  label(nodeId, text, fontSize = 24, color = null, overflow = 0) {
    const compId = this.push({
      __type__: 'cc.Label',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: nodeId },
      _enabled: true,
      __prefab: null,
      _customMaterial: null,
      _srcBlendFactor: 2,
      _dstBlendFactor: 4,
      _color: color || this.color(240, 230, 210, 255),
      _string: text,
      _horizontalAlign: 1,
      _verticalAlign: 1,
      _actualFontSize: fontSize,
      _fontSize: fontSize,
      _fontFamily: 'Arial',
      _lineHeight: fontSize + 8,
      _overflow: overflow,
      _enableWrapText: false,
      _font: null,
      _isSystemFontUsed: true,
      _isItalic: false,
      _isBold: false,
      _isUnderline: false,
      _underlineHeight: 2,
      _cacheMode: 0,
      _enableOutline: false,
      _outlineColor: this.color(0, 0, 0, 255),
      _outlineWidth: 2,
      _enableShadow: false,
      _shadowColor: this.color(0, 0, 0, 255),
      _shadowOffset: this.vec2(2, 2),
      _shadowBlur: 2,
      _id: '',
    });
    this.objs[nodeId]._components.push({ __id__: compId });
    return compId;
  }

  button(nodeId, targetNodeId = null) {
    const tid = targetNodeId ?? nodeId;
    const compId = this.push({
      __type__: 'cc.Button',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: nodeId },
      _enabled: true,
      __prefab: null,
      clickEvents: [],
      _interactable: true,
      _transition: 3,
      _normalColor: this.color(214, 214, 214, 255),
      _hoverColor: this.color(211, 211, 211, 255),
      _pressedColor: this.color(255, 255, 255, 255),
      _disabledColor: this.color(124, 124, 124, 255),
      _normalSprite: { __uuid__: SPRITE.button, __expectedType__: 'cc.SpriteFrame' },
      _hoverSprite: { __uuid__: SPRITE.button, __expectedType__: 'cc.SpriteFrame' },
      _pressedSprite: { __uuid__: SPRITE.buttonPressed, __expectedType__: 'cc.SpriteFrame' },
      _disabledSprite: { __uuid__: SPRITE.buttonDisabled, __expectedType__: 'cc.SpriteFrame' },
      _duration: 0.1,
      _zoomScale: 1.05,
      _target: { __id__: tid },
      _id: '',
    });
    this.objs[nodeId]._components.push({ __id__: compId });
    return compId;
  }

  widget(nodeId, flags, values = {}) {
    // Cocos 3.x AlignFlags: TOP=1 MID=2 BOT=4 LEFT=8 CENTER=16 RIGHT=32（勿与旧错误映射混淆）
    const compId = this.push({
      __type__: 'cc.Widget',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: nodeId },
      _enabled: true,
      __prefab: null,
      _alignFlags: flags,
      _target: null,
      _left: values.left ?? 0,
      _right: values.right ?? 0,
      _top: values.top ?? 0,
      _bottom: values.bottom ?? 0,
      _horizontalCenter: values.horizontalCenter ?? 0,
      _verticalCenter: values.verticalCenter ?? 0,
      _isAbsLeft: true,
      _isAbsRight: true,
      _isAbsTop: true,
      _isAbsBottom: true,
      _isAbsHorizontalCenter: true,
      _isAbsVerticalCenter: true,
      _originalWidth: values.originalWidth ?? 0,
      _originalHeight: values.originalHeight ?? 0,
      _alignMode: 2,
      _lockFlags: 0,
      _id: '',
    });
    this.objs[nodeId]._components.push({ __id__: compId });
    return compId;
  }

  progressBar(parentId, name, x, y, width, height, fillColor) {
    const root = this.node(name, parentId, { x, y });
    this.uiTransform(root, width, height);
    this.sprite(root, SPRITE.barBg, this.color(40, 40, 50, 220), 1);

    const bar = this.node('Bar', root, { x: -width / 2, y: 0 });
    this.uiTransform(bar, width * 0.7, height, 0, 0.5);
    const barSprite = this.sprite(bar, SPRITE.barFill, fillColor, 1);

    const pb = this.push({
      __type__: 'cc.ProgressBar',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: root },
      _enabled: true,
      __prefab: null,
      _barSprite: { __id__: barSprite },
      _mode: 0,
      _totalLength: width,
      _progress: 0.7,
      _reverse: false,
      _id: '',
    });
    this.objs[root]._components.push({ __id__: pb });
    return { root, progressBar: pb };
  }

  textButton(parentId, name, text, x, y, w, h, bgColor) {
    const root = this.node(name, parentId, { x, y });
    this.uiTransform(root, w, h);
    this.sprite(root, SPRITE.button, bgColor || this.color(90, 70, 50, 255), 1);
    this.button(root);
    const labelNode = this.node('Label', root);
    this.uiTransform(labelNode, w, h);
    this.label(labelNode, text, Math.min(28, Math.floor(h * 0.45)), this.color(255, 245, 220, 255), 1);
    return root;
  }

  script(nodeId, typeName, props = {}) {
    const compId = this.push({
      __type__: typeName,
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: nodeId },
      _enabled: true,
      __prefab: null,
      ...props,
      _id: '',
    });
    this.objs[nodeId]._components.push({ __id__: compId });
    return compId;
  }

  finishPrefab(assetUuid) {
    // Prefab header at 0, root at 1
    const header = {
      __type__: 'cc.Prefab',
      _name: this.rootName,
      _objFlags: 0,
      __editorExtras__: {},
      _native: '',
      data: { __id__: 1 },
      optimizationPolicy: 0,
      persistent: false,
    };
    this.objs.unshift(header);
    // shift all __id__ references by +1? We built with root as first node at index 0,
    // so we need a different approach: build nodes starting at 1.
    throw new Error('use buildPrefab flow');
  }
}

/** 正确流程：先 push Prefab 头，再 root */
function createPrefabBuilder(name) {
  const b = new Builder(name);
  b.push({
    __type__: 'cc.Prefab',
    _name: name,
    _objFlags: 0,
    __editorExtras__: {},
    _native: '',
    data: { __id__: 1 },
    optimizationPolicy: 0,
    persistent: false,
  });
  return b;
}

function sealPrefab(b) {
  const nodeIds = [];
  const compIds = [];
  for (let i = 1; i < b.objs.length; i++) {
    const o = b.objs[i];
    if (o.__type__ === 'cc.Node') nodeIds.push(i);
    else if (o.node && o.__prefab === null) compIds.push(i);
  }
  for (const i of nodeIds) {
    b.attachPrefabInfo(i, { __id__: 0 });
  }
  for (const i of compIds) {
    const info = b.push({ __type__: 'cc.CompPrefabInfo', fileId: fileId() });
    b.objs[i].__prefab = { __id__: info };
  }
  return b.objs;
}

function savePrefab(relPath, assetUuid, objs) {
  const abs = path.join(ASSETS, relPath);
  writeJson(abs, objs);
  writeMeta(abs, 'prefab', assetUuid);
  console.log('prefab', relPath);
}

function sceneGlobals(b) {
  const globalsId = b.push({
    __type__: 'cc.SceneGlobals',
    ambient: { __id__: -1 },
    shadows: { __id__: -1 },
    _skybox: { __id__: -1 },
    fog: { __id__: -1 },
    octree: { __id__: -1 },
    skin: { __id__: -1 },
    lightProbeInfo: { __id__: -1 },
    postSettings: { __id__: -1 },
    bakedWithStationaryMainLight: false,
    bakedWithHighpLightmap: false,
  });
  const ambient = b.push({
    __type__: 'cc.AmbientInfo',
    _skyColorHDR: { __type__: 'cc.Vec4', x: 0.2, y: 0.25, z: 0.3, w: 0.5 },
    _skyColor: { __type__: 'cc.Vec4', x: 0.2, y: 0.25, z: 0.3, w: 0.5 },
    _skyIllumHDR: 20000,
    _skyIllum: 20000,
    _groundAlbedoHDR: { __type__: 'cc.Vec4', x: 0.2, y: 0.2, z: 0.2, w: 1 },
    _groundAlbedo: { __type__: 'cc.Vec4', x: 0.2, y: 0.2, z: 0.2, w: 1 },
    _skyColorLDR: { __type__: 'cc.Vec4', x: 0.45, y: 0.5, z: 0.55, w: 0 },
    _skyIllumLDR: 0.8,
    _groundAlbedoLDR: { __type__: 'cc.Vec4', x: 0.5, y: 0.5, z: 0.5, w: 0 },
  });
  const shadows = b.push({
    __type__: 'cc.ShadowsInfo',
    _enabled: false,
    _type: 0,
    _normal: b.vec3(0, 1, 0),
    _distance: 0,
    _planeBias: 1,
    _shadowColor: b.color(76, 76, 76, 255),
    _maxReceived: 4,
    _size: b.vec2(1024, 1024),
  });
  const skybox = b.push({
    __type__: 'cc.SkyboxInfo',
    _envLightingType: 0,
    _envmapHDR: null,
    _envmap: null,
    _envmapLDR: null,
    _diffuseMapHDR: null,
    _diffuseMapLDR: null,
    _enabled: false,
    _useHDR: true,
    _editableMaterial: null,
    _reflectionHDR: null,
    _reflectionLDR: null,
    _rotationAngle: 0,
  });
  const fog = b.push({
    __type__: 'cc.FogInfo',
    _type: 0,
    _fogColor: b.color(180, 180, 190, 255),
    _enabled: false,
    _fogDensity: 0.3,
    _fogStart: 0.5,
    _fogEnd: 300,
    _fogAtten: 5,
    _fogTop: 1.5,
    _fogRange: 1.2,
    _accurate: false,
  });
  const octree = b.push({
    __type__: 'cc.OctreeInfo',
    _enabled: false,
    _minPos: b.vec3(-1024, -1024, -1024),
    _maxPos: b.vec3(1024, 1024, 1024),
    _depth: 8,
  });
  const skin = b.push({ __type__: 'cc.SkinInfo', _enabled: false, _blurRadius: 0.01, _sssIntensity: 3 });
  const lightProbe = b.push({
    __type__: 'cc.LightProbeInfo',
    _giScale: 1,
    _giSamples: 1024,
    _bounces: 2,
    _reduceRinging: 0,
    _showProbe: false,
    _showWireframe: false,
    _showConvex: false,
    _data: null,
    _lightProbeSphereVolume: 1,
  });
  const post = b.push({ __type__: 'cc.PostSettingsInfo', _toneMappingType: 0 });
  const g = b.objs[globalsId];
  g.ambient.__id__ = ambient;
  g.shadows.__id__ = shadows;
  g._skybox.__id__ = skybox;
  g.fog.__id__ = fog;
  g.octree.__id__ = octree;
  g.skin.__id__ = skin;
  g.lightProbeInfo.__id__ = lightProbe;
  g.postSettings.__id__ = post;
  return globalsId;
}

function addCanvas(b, parentId, width = 1334, height = 750) {
  const canvas = b.node('Canvas', parentId, { x: width / 2, y: height / 2, layer: LAYER_UI });
  const camNode = b.node('Camera', canvas, { x: 0, y: 0, z: 1000, layer: 1073741824 });
  const cam = b.push({
    __type__: 'cc.Camera',
    _name: '',
    _objFlags: 0,
    __editorExtras__: {},
    node: { __id__: camNode },
    _enabled: true,
    __prefab: null,
    _projection: 0,
    _priority: 0,
    _fov: 45,
    _fovAxis: 0,
    _orthoHeight: height / 2,
    _near: 0,
    _far: 2000,
    _color: b.color(28, 30, 40, 255),
    _depth: 1,
    _stencil: 0,
    _clearFlags: 7,
    _rect: { __type__: 'cc.Rect', x: 0, y: 0, width: 1, height: 1 },
    _aperture: 19,
    _shutter: 7,
    _iso: 0,
    _screenScale: 1,
    _visibility: 41943040,
    _targetTexture: null,
    _postProcess: null,
    _usePostProcess: false,
    _cameraType: -1,
    _trackingType: 0,
    _id: '',
  });
  b.objs[camNode]._components.push({ __id__: cam });

  b.uiTransform(canvas, width, height);
  const canvasComp = b.push({
    __type__: 'cc.Canvas',
    _name: '',
    _objFlags: 0,
    __editorExtras__: {},
    node: { __id__: canvas },
    _enabled: true,
    __prefab: null,
    _cameraComponent: { __id__: cam },
    _alignCanvasWithScreen: true,
    _id: '',
  });
  b.objs[canvas]._components.push({ __id__: canvasComp });
  b.widget(canvas, 45, { originalWidth: width, originalHeight: height });
  return canvas;
}

// ---------- Prefabs ----------

function buildHUD(scriptTypes) {
  const uuidAsset = 'a1110001-0001-4000-8000-000000000001';
  const b = createPrefabBuilder('HUD');
  const root = b.node('HUD', null, { x: 0, y: 0 });
  b.rootId = root;
  b.uiTransform(root, 1334, 80);
  b.widget(root, 1 | 2 | 4, { left: 0, right: 0, top: 0, originalWidth: 1334, originalHeight: 80 });

  const pause = b.textButton(root, 'BtnPause', '暂停', -600, 0, 90, 48, b.color(70, 55, 45, 255));
  b.objs[pause]._lpos = b.vec3(-580, 0, 0);

  const stage = b.node('StageLabel', root, { x: -350, y: 0 });
  b.uiTransform(stage, 220, 40);
  b.label(stage, '第1关 · 1/6', 22);

  const gold = b.node('GoldLabel', root, { x: -80, y: 0 });
  b.uiTransform(gold, 140, 40);
  b.label(gold, '金 0', 22);

  const soul = b.node('SoulLabel', root, { x: 80, y: 0 });
  b.uiTransform(soul, 140, 40);
  b.label(soul, '魂 0', 22);

  const hpLabelNode = b.node('HpLabel', root, { x: 280, y: 14 });
  b.uiTransform(hpLabelNode, 120, 28);
  const hpLabel = b.label(hpLabelNode, '120/120', 18);

  const hp = b.progressBar(root, 'HpBar', 420, 14, 220, 16, b.color(180, 60, 60, 255));
  const qi = b.progressBar(root, 'QiBar', 420, -16, 220, 12, b.color(90, 150, 220, 255));

  b.script(root, scriptTypes.HudView, {
    hpLabel: { __id__: hpLabel },
    hpBar: { __id__: hp.progressBar },
    qiBar: { __id__: qi.progressBar },
  });

  sealPrefab(b, uuidAsset);
  savePrefab('prefabs/ui/HUD.prefab', uuidAsset, b.objs);
  return uuidAsset;
}

function buildJoystick(scriptTypes) {
  const uuidAsset = 'a1110001-0001-4000-8000-000000000002';
  const b = createPrefabBuilder('VirtualJoystick');
  const root = b.node('VirtualJoystick', null);
  b.rootId = root;
  b.uiTransform(root, 180, 180);
  b.widget(root, 1 | 8, { left: 40, bottom: 30 });
  b.sprite(root, SPRITE.default, b.color(255, 255, 255, 60), 0);

  const stick = b.node('Stick', root);
  b.uiTransform(stick, 70, 70);
  b.sprite(stick, SPRITE.default, b.color(220, 200, 160, 200), 0);

  b.script(root, scriptTypes.VirtualJoystickView, {
    stick: { __id__: stick },
    maxRadius: 70,
  });
  sealPrefab(b, uuidAsset);
  savePrefab('prefabs/ui/VirtualJoystick.prefab', uuidAsset, b.objs);
  return uuidAsset;
}

function buildSkillButtons(scriptTypes) {
  const uuidAsset = 'a1110001-0001-4000-8000-000000000003';
  const b = createPrefabBuilder('SkillButtons');
  const root = b.node('SkillButtons', null);
  b.rootId = root;
  b.uiTransform(root, 260, 140);
  b.widget(root, 4 | 8, { right: 30, bottom: 30 });

  const defend = b.textButton(root, 'BtnDefend', '防御', -70, 0, 110, 110, b.color(70, 90, 120, 255));
  const attack = b.textButton(root, 'BtnAttack', '续气技', 70, 0, 120, 120, b.color(120, 70, 50, 255));

  b.script(root, scriptTypes.SkillButtonsView, {
    attackButton: { __id__: attack },
    defendButton: { __id__: defend },
  });
  sealPrefab(b, uuidAsset);
  savePrefab('prefabs/ui/SkillButtons.prefab', uuidAsset, b.objs);
  return uuidAsset;
}

function buildRelicSlots(scriptTypes) {
  const uuidAsset = 'a1110001-0001-4000-8000-000000000004';
  const b = createPrefabBuilder('RelicSlots');
  const root = b.node('RelicSlots', null);
  b.rootId = root;
  b.uiTransform(root, 220, 220);
  b.widget(root, 2 | 4, { top: 90, right: 20 });

  const slots = [];
  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const slot = b.node(`Slot${i}`, root, { x: col * 90 - 40, y: 40 - row * 90 });
    b.uiTransform(slot, 72, 72);
    b.sprite(slot, SPRITE.button, b.color(50, 45, 55, 200), 1);
    const icon = b.node('Icon', slot);
    b.uiTransform(icon, 48, 48);
    b.sprite(icon, SPRITE.default, b.color(180, 150, 90, 255), 0);
    b.objs[icon]._active = false;
    slots.push({ __id__: slot });
  }
  b.script(root, scriptTypes.RelicSlotsView, { slots });
  sealPrefab(b, uuidAsset);
  savePrefab('prefabs/ui/RelicSlots.prefab', uuidAsset, b.objs);
  return uuidAsset;
}

function buildPanelWithTitle(name, title, uuidAsset, scriptType, extraPropsFactory) {
  const b = createPrefabBuilder(name);
  const root = b.node(name, null);
  b.rootId = root;
  b.uiTransform(root, 1334, 750);
  b.widget(root, 45);

  const panel = b.node('Panel', root);
  b.uiTransform(panel, 900, 560);
  b.sprite(panel, SPRITE.button, b.color(30, 28, 36, 230), 1);

  const titleNode = b.node('Title', panel, { y: 230 });
  b.uiTransform(titleNode, 600, 50);
  const titleLabel = b.label(titleNode, title, 36, b.color(240, 220, 180, 255));

  const close = b.textButton(panel, 'BtnClose', '关闭', 400, 230, 100, 48, b.color(80, 50, 50, 255));

  const props = extraPropsFactory(b, panel, titleLabel);
  b.script(root, scriptType, props);
  // 默认隐藏弹层
  b.objs[panel]._active = false;

  sealPrefab(b, uuidAsset);
  savePrefab(`prefabs/ui/${name}.prefab`, uuidAsset, b.objs);
  return uuidAsset;
}

function buildActor(name, displayName, uuidAsset, scriptType, color, extra = {}) {
  const b = createPrefabBuilder(name);
  const root = b.node(name, null);
  b.rootId = root;
  b.uiTransform(root, 80, 80);
  b.sprite(root, SPRITE.default, color, 0);

  const labelNode = b.node('Name', root, { y: -55 });
  b.uiTransform(labelNode, 120, 28);
  const nameLabel = b.label(labelNode, displayName, 18, b.color(255, 255, 255, 255));

  b.script(root, scriptType, { nameLabel: { __id__: nameLabel }, ...extra });
  sealPrefab(b, uuidAsset);
  savePrefab(`prefabs/actors/${name}.prefab`, uuidAsset, b.objs);
  return uuidAsset;
}

function buildWeaponOrbit(scriptTypes) {
  const uuidAsset = 'a1110001-0001-4000-8000-000000000020';
  const b = createPrefabBuilder('WeaponOrbitSlot');
  const root = b.node('WeaponOrbitSlot', null);
  b.rootId = root;
  b.uiTransform(root, 40, 40);

  const visual = b.node('WeaponVisual', root, { x: 80, y: 0 });
  b.uiTransform(visual, 36, 36);
  b.sprite(visual, SPRITE.default, b.color(200, 180, 100, 255), 0);

  b.script(root, scriptTypes.WeaponOrbitView, {
    weaponVisual: { __id__: visual },
    orbitRadius: 80,
    angularSpeedDeg: 90,
  });
  sealPrefab(b, uuidAsset);
  savePrefab('prefabs/combat/WeaponOrbitSlot.prefab', uuidAsset, b.objs);
  return uuidAsset;
}

function buildRoom(name, uuidAsset, tint, label) {
  const b = createPrefabBuilder(name);
  const root = b.node(name, null);
  b.rootId = root;
  b.uiTransform(root, 1400, 800);
  b.sprite(root, SPRITE.button, tint, 1);

  const floor = b.node('Floor', root, { y: -50 });
  b.uiTransform(floor, 1200, 500);
  b.sprite(floor, SPRITE.button, b.color(45, 50, 55, 255), 1);

  const spawn = b.node('SpawnPoints', root);
  b.uiTransform(spawn, 10, 10);
  for (let i = 0; i < 4; i++) {
    const p = b.node(`Spawn${i}`, spawn, { x: -300 + i * 200, y: 40 });
    b.uiTransform(p, 20, 20);
  }

  const doorL = b.node('DoorLeft', root, { x: -650, y: 0 });
  b.uiTransform(doorL, 40, 120);
  b.sprite(doorL, SPRITE.button, b.color(100, 80, 60, 255), 1);
  const doorR = b.node('DoorRight', root, { x: 650, y: 0 });
  b.uiTransform(doorR, 40, 120);
  b.sprite(doorR, SPRITE.button, b.color(100, 80, 60, 255), 1);

  const t = b.node('RoomLabel', root, { y: 280 });
  b.uiTransform(t, 300, 40);
  b.label(t, label, 28);

  sealPrefab(b, uuidAsset);
  savePrefab(`prefabs/rooms/${name}.prefab`, uuidAsset, b.objs);
  return uuidAsset;
}

function buildBootScene(bootLoaderType, sceneUuid) {
  const b = new Builder('Boot');
  // SceneAsset
  b.push({
    __type__: 'cc.SceneAsset',
    _name: 'Boot',
    _objFlags: 0,
    __editorExtras__: {},
    _native: '',
    scene: { __id__: 1 },
  });
  const scene = b.push({
    __type__: 'cc.Scene',
    _name: 'Boot',
    _objFlags: 0,
    __editorExtras__: {},
    _parent: null,
    _children: [],
    _active: true,
    _components: [],
    _prefab: null,
    _lpos: b.vec3(),
    _lrot: b.quat(),
    _lscale: b.vec3(1, 1, 1),
    _mobility: 0,
    _layer: 1073741824,
    _euler: b.vec3(),
    autoReleaseAssets: false,
    _globals: { __id__: -1 },
    _id: sceneUuid,
  });

  const canvas = addCanvas(b, scene);
  const tip = b.node('Tip', canvas, { y: 0 });
  b.uiTransform(tip, 600, 60);
  b.label(tip, '大昭·寻主 加载中…', 36, b.color(230, 210, 170, 255));

  const loaderHost = b.node('BootLoader', scene);
  b.uiTransform(loaderHost, 10, 10);
  b.script(loaderHost, bootLoaderType, { nextSceneName: 'MainMenu' });

  const globals = sceneGlobals(b);
  b.objs[scene]._globals.__id__ = globals;

  writeJson(path.join(ASSETS, 'scenes/Boot.scene'), b.objs);
  console.log('scene Boot');
}

function buildMainMenuScene(mainMenuType, sceneUuid) {
  const b = new Builder('MainMenu');
  b.push({
    __type__: 'cc.SceneAsset',
    _name: 'MainMenu',
    _objFlags: 0,
    __editorExtras__: {},
    _native: '',
    scene: { __id__: 1 },
  });
  const scene = b.push({
    __type__: 'cc.Scene',
    _name: 'MainMenu',
    _objFlags: 0,
    __editorExtras__: {},
    _parent: null,
    _children: [],
    _active: true,
    _components: [],
    _prefab: null,
    _lpos: b.vec3(),
    _lrot: b.quat(),
    _lscale: b.vec3(1, 1, 1),
    _mobility: 0,
    _layer: 1073741824,
    _euler: b.vec3(),
    autoReleaseAssets: false,
    _globals: { __id__: -1 },
    _id: sceneUuid,
  });

  const canvas = addCanvas(b, scene);

  const bg = b.node('Bg', canvas);
  b.uiTransform(bg, 1334, 750);
  b.sprite(bg, SPRITE.button, b.color(22, 26, 34, 255), 1);
  b.widget(bg, 45);

  const title = b.node('Title', canvas, { y: 220 });
  b.uiTransform(title, 800, 80);
  b.label(title, '大昭·寻主', 64, b.color(235, 205, 140, 255));

  const subtitle = b.node('Subtitle', canvas, { y: 150 });
  b.uiTransform(subtitle, 600, 40);
  b.label(subtitle, '迷雾地牢 · 寻主覆渊', 26, b.color(170, 160, 140, 255));

  const startBtn = b.textButton(canvas, 'BtnStart', '开始本局', 0, 40, 280, 70, b.color(110, 75, 45, 255));
  const talentBtn = b.textButton(canvas, 'BtnTalent', '天赋', 0, -50, 200, 56, b.color(60, 70, 80, 255));
  const codexBtn = b.textButton(canvas, 'BtnCodex', '图鉴', 400, 280, 120, 48, b.color(60, 70, 80, 255));
  const settingsBtn = b.textButton(canvas, 'BtnSettings', '设置', 530, 280, 120, 48, b.color(60, 70, 80, 255));

  const heroes = b.node('HeroSelect', canvas, { y: -220 });
  b.uiTransform(heroes, 900, 120);
  const h1 = b.textButton(heroes, 'HeroZheng', '郑夯', -280, 0, 200, 90, b.color(90, 70, 55, 255));
  const h2 = b.textButton(heroes, 'HeroSu', '苏墨', 0, 0, 200, 90, b.color(70, 75, 95, 255));
  const h3 = b.textButton(heroes, 'HeroGu', '顾无妄', 280, 0, 200, 90, b.color(75, 60, 95, 255));

  // clickEvents for start
  const menuScript = b.script(canvas, mainMenuType, {
    runSceneName: 'Run',
    selectedHeroId: 'zheng_hang',
    startButton: { __id__: startBtn },
  });

  // 绑定开始按钮点击到 MainMenuView.onClickStart
  const startButtonComp = b.objs[startBtn]._components
    .map((c) => b.objs[c.__id__])
    .find((c) => c.__type__ === 'cc.Button');
  if (startButtonComp) {
    const handler = b.push({
      __type__: 'cc.ClickEvent',
      target: { __id__: canvas },
      component: 'MainMenuView',
      _componentId: mainMenuType,
      handler: 'onClickStart',
      customEventData: '',
    });
    startButtonComp.clickEvents = [{ __id__: handler }];
  }

  // 英雄选择
  const bindHero = (btnNodeId, handlerName) => {
    const btn = b.objs[btnNodeId]._components.map((c) => b.objs[c.__id__]).find((c) => c.__type__ === 'cc.Button');
    if (!btn) return;
    const handler = b.push({
      __type__: 'cc.ClickEvent',
      target: { __id__: canvas },
      component: 'MainMenuView',
      _componentId: mainMenuType,
      handler: handlerName,
      customEventData: '',
    });
    btn.clickEvents = [{ __id__: handler }];
  };
  bindHero(h1, 'onSelectZhengHang');
  bindHero(h2, 'onSelectSuMo');
  bindHero(h3, 'onSelectGuWuWang');

  void talentBtn;
  void codexBtn;
  void settingsBtn;
  void menuScript;

  const globals = sceneGlobals(b);
  b.objs[scene]._globals.__id__ = globals;
  writeJson(path.join(ASSETS, 'scenes/MainMenu.scene'), b.objs);
  console.log('scene MainMenu');
}

function buildRunScene(scriptTypes, sceneUuid) {
  const b = new Builder('Run');
  b.push({
    __type__: 'cc.SceneAsset',
    _name: 'Run',
    _objFlags: 0,
    __editorExtras__: {},
    _native: '',
    scene: { __id__: 1 },
  });
  const scene = b.push({
    __type__: 'cc.Scene',
    _name: 'Run',
    _objFlags: 0,
    __editorExtras__: {},
    _parent: null,
    _children: [],
    _active: true,
    _components: [],
    _prefab: null,
    _lpos: b.vec3(),
    _lrot: b.quat(),
    _lscale: b.vec3(1, 1, 1),
    _mobility: 0,
    _layer: 1073741824,
    _euler: b.vec3(),
    autoReleaseAssets: false,
    _globals: { __id__: -1 },
    _id: sceneUuid,
  });

  const world = b.node('World', scene, { layer: LAYER_UI });
  b.uiTransform(world, 1400, 800);
  const room = b.node('RoomPlaceholder', world);
  b.uiTransform(room, 1400, 800);
  b.sprite(room, SPRITE.button, b.color(35, 42, 48, 255), 1);
  const floor = b.node('Floor', room, { y: -40 });
  b.uiTransform(floor, 1100, 480);
  b.sprite(floor, SPRITE.button, b.color(48, 54, 58, 255), 1);

  const hero = b.node('Hero', world, { x: 0, y: -40 });
  b.uiTransform(hero, 72, 72);
  b.sprite(hero, SPRITE.default, b.color(200, 140, 90, 255), 0);
  const heroName = b.node('Name', hero, { y: -50 });
  b.uiTransform(heroName, 100, 24);
  const heroLabel = b.label(heroName, '郑夯', 18);
  b.script(hero, scriptTypes.HeroView, {
    heroId: 'zheng_hang',
    nameLabel: { __id__: heroLabel },
  });

  const canvas = addCanvas(b, scene);
  // HUD 内联（避免场景内 PrefabInstance 复杂度；预制体仍独立存在供复用）
  const hud = b.node('HUD', canvas, { y: 335 });
  b.uiTransform(hud, 1334, 80);
  b.widget(hud, 1 | 2 | 4, { left: 0, right: 0, top: 0, originalWidth: 1334, originalHeight: 80 });
  b.textButton(hud, 'BtnPause', '暂停', -580, 0, 90, 48, b.color(70, 55, 45, 255));
  const stage = b.node('StageLabel', hud, { x: -350, y: 0 });
  b.uiTransform(stage, 220, 40);
  b.label(stage, '第1关 · 1/6', 22);
  const gold = b.node('GoldLabel', hud, { x: -80, y: 0 });
  b.uiTransform(gold, 140, 40);
  b.label(gold, '金 0', 22);
  const soul = b.node('SoulLabel', hud, { x: 80, y: 0 });
  b.uiTransform(soul, 140, 40);
  b.label(soul, '魂 0', 22);
  const hpLabelNode = b.node('HpLabel', hud, { x: 280, y: 14 });
  b.uiTransform(hpLabelNode, 120, 28);
  const hpLabel = b.label(hpLabelNode, '120/120', 18);
  const hp = b.progressBar(hud, 'HpBar', 420, 14, 220, 16, b.color(180, 60, 60, 255));
  const qi = b.progressBar(hud, 'QiBar', 420, -16, 220, 12, b.color(90, 150, 220, 255));
  b.script(hud, scriptTypes.HudView, {
    hpLabel: { __id__: hpLabel },
    hpBar: { __id__: hp.progressBar },
    qiBar: { __id__: qi.progressBar },
  });

  // Joystick
  const joy = b.node('VirtualJoystick', canvas, { x: -500, y: -280 });
  b.uiTransform(joy, 180, 180);
  b.widget(joy, 1 | 8, { left: 40, bottom: 30 });
  b.sprite(joy, SPRITE.default, b.color(255, 255, 255, 60), 0);
  const stick = b.node('Stick', joy);
  b.uiTransform(stick, 70, 70);
  b.sprite(stick, SPRITE.default, b.color(220, 200, 160, 200), 0);
  b.script(joy, scriptTypes.VirtualJoystickView, { stick: { __id__: stick }, maxRadius: 70 });

  // Skills
  const skills = b.node('SkillButtons', canvas, { x: 480, y: -270 });
  b.uiTransform(skills, 260, 140);
  b.widget(skills, 4 | 8, { right: 30, bottom: 30 });
  const defend = b.textButton(skills, 'BtnDefend', '防御', -70, 0, 110, 110, b.color(70, 90, 120, 255));
  const attack = b.textButton(skills, 'BtnAttack', '续气技', 70, 0, 120, 120, b.color(120, 70, 50, 255));
  b.script(skills, scriptTypes.SkillButtonsView, {
    attackButton: { __id__: attack },
    defendButton: { __id__: defend },
  });

  // Relic slots
  const relics = b.node('RelicSlots', canvas, { x: 520, y: 200 });
  b.uiTransform(relics, 220, 220);
  b.widget(relics, 2 | 4, { top: 90, right: 20 });
  const slotRefs = [];
  for (let i = 0; i < 4; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const slot = b.node(`Slot${i}`, relics, { x: col * 90 - 40, y: 40 - row * 90 });
    b.uiTransform(slot, 72, 72);
    b.sprite(slot, SPRITE.button, b.color(50, 45, 55, 200), 1);
    const icon = b.node('Icon', slot);
    b.uiTransform(icon, 48, 48);
    b.sprite(icon, SPRITE.default, b.color(180, 150, 90, 255), 0);
    b.objs[icon]._active = false;
    slotRefs.push({ __id__: slot });
  }
  b.script(relics, scriptTypes.RelicSlotsView, { slots: slotRefs });

  const bagBtn = b.textButton(canvas, 'BtnBag', '背包', 560, -180, 90, 48, b.color(70, 60, 50, 255));
  b.widget(bagBtn, 4 | 8, { right: 40, bottom: 180 });

  const globals = sceneGlobals(b);
  b.objs[scene]._globals.__id__ = globals;
  writeJson(path.join(ASSETS, 'scenes/Run.scene'), b.objs);
  console.log('scene Run');
}

function main() {
  const scriptUuids = {
    BootLoader: ensureScriptMeta('scripts/game/BootLoader.ts', '11a24e18-c9e8-4536-94e6-decf384e4e27'),
    HudView: ensureScriptMeta('scripts/view/ui/HudView.ts', 'd771e326-1426-4b6d-8c9a-a90f84c374fa'),
    MainMenuView: ensureScriptMeta('scripts/view/ui/MainMenuView.ts', 'b2010001-1001-4000-8000-000000000001'),
    VirtualJoystickView: ensureScriptMeta('scripts/view/ui/VirtualJoystickView.ts', 'b2010001-1001-4000-8000-000000000002'),
    SkillButtonsView: ensureScriptMeta('scripts/view/ui/SkillButtonsView.ts', 'b2010001-1001-4000-8000-000000000003'),
    RelicSlotsView: ensureScriptMeta('scripts/view/ui/RelicSlotsView.ts', 'b2010001-1001-4000-8000-000000000004'),
    PauseMenuView: ensureScriptMeta('scripts/view/ui/PauseMenuView.ts', 'b2010001-1001-4000-8000-000000000005'),
    BackpackPanelView: ensureScriptMeta('scripts/view/ui/BackpackPanelView.ts', 'b2010001-1001-4000-8000-000000000006'),
    UpgradePickPanelView: ensureScriptMeta('scripts/view/ui/UpgradePickPanelView.ts', 'b2010001-1001-4000-8000-000000000007'),
    MerchantPanelView: ensureScriptMeta('scripts/view/ui/MerchantPanelView.ts', 'b2010001-1001-4000-8000-000000000008'),
    HeroView: ensureScriptMeta('scripts/view/combat/HeroView.ts', 'b2010001-1001-4000-8000-000000000010'),
    EnemyView: ensureScriptMeta('scripts/view/combat/EnemyView.ts', 'b2010001-1001-4000-8000-000000000011'),
    WeaponOrbitView: ensureScriptMeta('scripts/view/combat/WeaponOrbitView.ts', 'b2010001-1001-4000-8000-000000000012'),
  };

  const types = Object.fromEntries(
    Object.entries(scriptUuids).map(([k, v]) => [k, compressUuid(v)]),
  );

  buildHUD(types);
  buildJoystick(types);
  buildSkillButtons(types);
  buildRelicSlots(types);

  buildPanelWithTitle('PauseMenu', '暂停', 'a1110001-0001-4000-8000-000000000005', types.PauseMenuView, (b, panel) => {
    b.textButton(panel, 'BtnResume', '继续', 0, 60, 240, 64, b.color(90, 110, 70, 255));
    b.textButton(panel, 'BtnAbandon', '放弃本局', 0, -40, 240, 64, b.color(120, 60, 50, 255));
    return { mainMenuSceneName: 'MainMenu', panel: { __id__: panel } };
  });

  buildPanelWithTitle('BackpackPanel', '背包', 'a1110001-0001-4000-8000-000000000006', types.BackpackPanelView, (b, panel) => {
    const equip = [];
    for (let i = 0; i < 5; i++) {
      const s = b.node(`Equip${i}`, panel, { x: -240 + i * 120, y: 140 });
      b.uiTransform(s, 90, 90);
      b.sprite(s, SPRITE.button, b.color(55, 50, 45, 255), 1);
      equip.push({ __id__: s });
    }
    const bag = [];
    for (let i = 0; i < 20; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const s = b.node(`Bag${i}`, panel, { x: -240 + col * 120, y: 20 - row * 100 });
      b.uiTransform(s, 90, 90);
      b.sprite(s, SPRITE.button, b.color(45, 48, 55, 255), 1);
      bag.push({ __id__: s });
    }
    return { panel: { __id__: panel }, equipSlots: equip, bagSlots: bag };
  });

  buildPanelWithTitle('UpgradePickPanel', '升级三选一', 'a1110001-0001-4000-8000-000000000007', types.UpgradePickPanelView, (b, panel) => {
    const labels = [];
    const buttons = [];
    for (let i = 0; i < 3; i++) {
      const card = b.textButton(panel, `Card${i}`, `卡牌${i + 1}`, -260 + i * 260, 0, 220, 280, b.color(60, 55, 70, 255));
      buttons.push({ __id__: card });
      const labelComp = b.objs[card]._children.length
        ? b.objs[b.objs[b.objs[card]._children[0].__id__]._components.find((c) => b.objs[c.__id__].__type__ === 'cc.Label').__id__]
        : null;
      // 直接再做一个标题 label 引用按钮上的 Label 组件 id
      const labelNodeId = b.objs[card]._children[0].__id__;
      const labelId = b.objs[labelNodeId]._components.map((c) => c.__id__).find((id) => b.objs[id].__type__ === 'cc.Label');
      labels.push({ __id__: labelId });
      void labelComp;
    }
    return { panel: { __id__: panel }, cardLabels: labels, cardButtons: buttons };
  });

  buildPanelWithTitle('MerchantPanel', '雾中货郎', 'a1110001-0001-4000-8000-000000000008', types.MerchantPanelView, (b, panel, titleLabel) => {
    const goods = [];
    for (let i = 0; i < 6; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const s = b.node(`Goods${i}`, panel, { x: -220 + col * 220, y: 80 - row * 180 });
      b.uiTransform(s, 180, 140);
      b.sprite(s, SPRITE.button, b.color(55, 50, 60, 255), 1);
      goods.push({ __id__: s });
    }
    return { panel: { __id__: panel }, titleLabel: { __id__: titleLabel }, goodsSlots: goods };
  });

  buildActor('Hero_ZhengHang', '郑夯', 'a1110001-0001-4000-8000-000000000030', types.HeroView, { __type__: 'cc.Color', r: 200, g: 140, b: 90, a: 255 }, { heroId: 'zheng_hang' });
  buildActor('Hero_SuMo', '苏墨', 'a1110001-0001-4000-8000-000000000031', types.HeroView, { __type__: 'cc.Color', r: 120, g: 150, b: 200, a: 255 }, { heroId: 'su_mo' });
  buildActor('Hero_GuWuWang', '顾无妄', 'a1110001-0001-4000-8000-000000000032', types.HeroView, { __type__: 'cc.Color', r: 160, g: 120, b: 200, a: 255 }, { heroId: 'gu_wu_wang' });
  buildActor('Enemy_Basic', '小怪', 'a1110001-0001-4000-8000-000000000033', types.EnemyView, { __type__: 'cc.Color', r: 160, g: 70, b: 70, a: 255 }, { monsterId: 'basic_1' });
  buildActor('BossBase', 'Boss', 'a1110001-0001-4000-8000-000000000034', types.EnemyView, { __type__: 'cc.Color', r: 120, g: 40, b: 40, a: 255 }, { monsterId: 'boss_1' });

  buildWeaponOrbit(types);
  buildRoom('Room_Combat', 'a1110001-0001-4000-8000-000000000040', { __type__: 'cc.Color', r: 40, g: 48, b: 52, a: 255 }, '战斗房');
  buildRoom('Room_Merchant', 'a1110001-0001-4000-8000-000000000041', { __type__: 'cc.Color', r: 48, g: 44, b: 40, a: 255 }, '商人房');
  buildRoom('Room_Boss', 'a1110001-0001-4000-8000-000000000042', { __type__: 'cc.Color', r: 52, g: 36, b: 40, a: 255 }, 'Boss房');

  buildBootScene(types.BootLoader, '9739b3d6-3670-484c-9e3f-667aed0da24c');
  buildMainMenuScene(types.MainMenuView, '67fb7261-c1c9-4596-ae0b-902e111e0194');
  buildRunScene(types, 'c2535521-12a4-4247-9619-4430195602d2');

  // 启动场景指向 Boot
  const projectJsonPath = path.join(ROOT, 'settings/v2/packages/project.json');
  const project = JSON.parse(fs.readFileSync(projectJsonPath, 'utf8'));
  project.general = project.general || {};
  // startScene 存在于 project 或 builder；Creator 用 profiles，这里写进 project 供文档；实际在编辑器 Project Settings 设
  writeJson(projectJsonPath, project);

  console.log('done');
}

main();
