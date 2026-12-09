#!/usr/bin/env python3
"""按 docs/design/draft-controls-layout.md 重排 MainMenu / Run 场景布局。"""

from __future__ import annotations

import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

W, H = 1334, 750

SF = {
    "mainmenu_bg": "c1000001-a001-4000-8000-000000000001@f9941",
    "title": "c1000001-a001-4000-8000-000000000002@f9941",
    "hero_zh": "c1000001-a001-4000-8000-000000000003@f9941",
    "hero_su": "c1000001-a001-4000-8000-000000000004@f9941",
    "hero_gu": "c1000001-a001-4000-8000-000000000005@f9941",
    "hud_plate": "c1000001-a001-4000-8000-000000000006@f9941",
    "bar_bg": "c1000001-a001-4000-8000-000000000007@f9941",
    "bar_hp": "c1000001-a001-4000-8000-000000000008@f9941",
    "bar_qi": "c1000001-a001-4000-8000-000000000009@f9941",
    "joy_base": "c1000001-a001-4000-8000-00000000000a@f9941",
    "joy_stick": "c1000001-a001-4000-8000-00000000000b@f9941",
    "skill_atk": "c1000001-a001-4000-8000-00000000000c@f9941",
    "skill_def": "c1000001-a001-4000-8000-00000000000d@f9941",
    "floor": "c1000001-a001-4000-8000-00000000000e@f9941",
    "hero_zh_full": "c1000001-a001-4000-8000-000000000013@f9941",
    "btn": "20835ba4-6145-4fbc-a58a-051ce700aa3e@f9941",
}

LAYER_UI = 33554432
Base64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"


def compress_uuid(u: str) -> str:
    u = u.replace("-", "")
    out = u[:5]
    for i in range(5, 32, 3):
        v = int((u[i : i + 3] + "000")[:3], 16)
        out += Base64[v >> 6] + Base64[v & 63]
    return out


def script_uuid(rel: str) -> str:
    return json.loads((ASSETS / (rel + ".meta")).read_text())["uuid"]

# AlignFlags helpers
TOP, MID, BOT, LEFT, CENTER, RIGHT = 1, 2, 4, 8, 16, 32
STRETCH_ALL = TOP | BOT | LEFT | RIGHT  # 45


SCRIPTS = {
    "BootLoader": compress_uuid(script_uuid("scripts/game/BootLoader.ts")),
    "MainMenuView": compress_uuid(script_uuid("scripts/view/ui/MainMenuView.ts")),
    "HudView": compress_uuid(script_uuid("scripts/view/ui/HudView.ts")),
    "VirtualJoystickView": compress_uuid(script_uuid("scripts/view/ui/VirtualJoystickView.ts")),
    "SkillButtonsView": compress_uuid(script_uuid("scripts/view/ui/SkillButtonsView.ts")),
    "RelicSlotsView": compress_uuid(script_uuid("scripts/view/ui/RelicSlotsView.ts")),
    "HeroView": compress_uuid(script_uuid("scripts/view/combat/HeroView.ts")),
}


class B:
    def __init__(self):
        self.objs: list = []

    def push(self, o):
        self.objs.append(o)
        return len(self.objs) - 1

    def color(self, r, g, b, a=255):
        return {"__type__": "cc.Color", "r": r, "g": g, "b": b, "a": a}

    def v3(self, x=0, y=0, z=0):
        return {"__type__": "cc.Vec3", "x": x, "y": y, "z": z}

    def v2(self, x, y):
        return {"__type__": "cc.Vec2", "x": x, "y": y}

    def size(self, w, h):
        return {"__type__": "cc.Size", "width": w, "height": h}

    def quat(self):
        return {"__type__": "cc.Quat", "x": 0, "y": 0, "z": 0, "w": 1}

    def node(self, name, parent, x=0, y=0, active=True):
        nid = self.push(
            {
                "__type__": "cc.Node",
                "_name": name,
                "_objFlags": 0,
                "__editorExtras__": {},
                "_parent": None if parent is None else {"__id__": parent},
                "_children": [],
                "_active": active,
                "_components": [],
                "_prefab": None,
                "_lpos": self.v3(x, y, 0),
                "_lrot": self.quat(),
                "_lscale": self.v3(1, 1, 1),
                "_mobility": 0,
                "_layer": LAYER_UI,
                "_euler": self.v3(),
                "_id": "",
            }
        )
        if parent is not None:
            self.objs[parent]["_children"].append({"__id__": nid})
        return nid

    def ui(self, nid, w, h, ax=0.5, ay=0.5):
        cid = self.push(
            {
                "__type__": "cc.UITransform",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": nid},
                "_enabled": True,
                "__prefab": None,
                "_contentSize": self.size(w, h),
                "_anchorPoint": self.v2(ax, ay),
                "_id": "",
            }
        )
        self.objs[nid]["_components"].append({"__id__": cid})
        return cid

    def sprite(self, nid, sf, color=None, typ=0):
        cid = self.push(
            {
                "__type__": "cc.Sprite",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": nid},
                "_enabled": True,
                "__prefab": None,
                "_customMaterial": None,
                "_srcBlendFactor": 2,
                "_dstBlendFactor": 4,
                "_color": color or self.color(255, 255, 255),
                "_spriteFrame": {"__uuid__": sf, "__expectedType__": "cc.SpriteFrame"},
                "_type": typ,
                "_fillType": 0,
                "_sizeMode": 0,
                "_fillCenter": self.v2(0, 0),
                "_fillStart": 0,
                "_fillRange": 0,
                "_isTrimmedMode": True,
                "_useGrayscale": False,
                "_atlas": None,
                "_id": "",
            }
        )
        self.objs[nid]["_components"].append({"__id__": cid})
        return cid

    def label(self, nid, text, size=24, color=None, overflow=0):
        cid = self.push(
            {
                "__type__": "cc.Label",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": nid},
                "_enabled": True,
                "__prefab": None,
                "_customMaterial": None,
                "_srcBlendFactor": 2,
                "_dstBlendFactor": 4,
                "_color": color or self.color(240, 230, 210),
                "_string": text,
                "_horizontalAlign": 1,
                "_verticalAlign": 1,
                "_actualFontSize": size,
                "_fontSize": size,
                "_fontFamily": "Arial",
                "_lineHeight": size + 8,
                "_overflow": overflow,
                "_enableWrapText": False,
                "_font": None,
                "_isSystemFontUsed": True,
                "_isItalic": False,
                "_isBold": False,
                "_isUnderline": False,
                "_underlineHeight": 2,
                "_cacheMode": 0,
                "_id": "",
            }
        )
        self.objs[nid]["_components"].append({"__id__": cid})
        return cid

    def button(self, nid):
        cid = self.push(
            {
                "__type__": "cc.Button",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": nid},
                "_enabled": True,
                "__prefab": None,
                "clickEvents": [],
                "_interactable": True,
                "_transition": 3,
                "_normalColor": self.color(214, 214, 214),
                "_hoverColor": self.color(211, 211, 211),
                "_pressedColor": self.color(255, 255, 255),
                "_disabledColor": self.color(124, 124, 124),
                "_normalSprite": None,
                "_hoverSprite": None,
                "_pressedSprite": None,
                "_disabledSprite": None,
                "_duration": 0.1,
                "_zoomScale": 1.05,
                "_target": {"__id__": nid},
                "_id": "",
            }
        )
        self.objs[nid]["_components"].append({"__id__": cid})
        return cid

    def widget(self, nid, flags, left=0, right=0, top=0, bottom=0, ow=0, oh=0):
        # Cocos 3.x AlignFlags: TOP=1 MID=2 BOT=4 LEFT=8 CENTER=16 RIGHT=32
        cid = self.push(
            {
                "__type__": "cc.Widget",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": nid},
                "_enabled": True,
                "__prefab": None,
                "_alignFlags": flags,
                "_target": None,
                "_left": left,
                "_right": right,
                "_top": top,
                "_bottom": bottom,
                "_horizontalCenter": 0,
                "_verticalCenter": 0,
                "_isAbsLeft": True,
                "_isAbsRight": True,
                "_isAbsTop": True,
                "_isAbsBottom": True,
                "_isAbsHorizontalCenter": True,
                "_isAbsVerticalCenter": True,
                "_originalWidth": ow,
                "_originalHeight": oh,
                "_alignMode": 2,
                "_lockFlags": 0,
                "_id": "",
            }
        )
        self.objs[nid]["_components"].append({"__id__": cid})
        return cid

    def script(self, nid, typ, **props):
        data = {
            "__type__": typ,
            "_name": "",
            "_objFlags": 0,
            "__editorExtras__": {},
            "node": {"__id__": nid},
            "_enabled": True,
            "__prefab": None,
            **props,
            "_id": "",
        }
        cid = self.push(data)
        self.objs[nid]["_components"].append({"__id__": cid})
        return cid

    def click(self, button_comp_id, target_nid, component, type_id, handler):
        hid = self.push(
            {
                "__type__": "cc.ClickEvent",
                "target": {"__id__": target_nid},
                "component": component,
                "_componentId": type_id,
                "handler": handler,
                "customEventData": "",
            }
        )
        self.objs[button_comp_id]["clickEvents"] = [{"__id__": hid}]

    def progress(self, parent, name, x, y, width, height, fill_sf):
        root = self.node(name, parent, x, y)
        self.ui(root, width, height)
        self.sprite(root, SF["bar_bg"], typ=1)
        bar = self.node("Bar", root, -width / 2, 0)
        self.ui(bar, width * 0.75, height, 0, 0.5)
        bar_sp = self.sprite(bar, fill_sf, typ=1)
        pb = self.push(
            {
                "__type__": "cc.ProgressBar",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": root},
                "_enabled": True,
                "__prefab": None,
                "_barSprite": {"__id__": bar_sp},
                "_mode": 0,
                "_totalLength": width,
                "_progress": 0.85,
                "_reverse": False,
                "_id": "",
            }
        )
        self.objs[root]["_components"].append({"__id__": pb})
        return root, pb

    def text_btn(self, parent, name, text, x, y, w, h, bg=None):
        n = self.node(name, parent, x, y)
        self.ui(n, w, h)
        self.sprite(n, SF["btn"], bg or self.color(90, 70, 50))
        btn = self.button(n)
        lab = self.node("Label", n)
        self.ui(lab, w, h)
        self.label(lab, text, min(28, int(h * 0.4)), self.color(255, 245, 220), 1)
        return n, btn

    def scene_globals(self):
        gid = self.push(
            {
                "__type__": "cc.SceneGlobals",
                "ambient": {"__id__": -1},
                "shadows": {"__id__": -1},
                "_skybox": {"__id__": -1},
                "fog": {"__id__": -1},
                "octree": {"__id__": -1},
                "skin": {"__id__": -1},
                "lightProbeInfo": {"__id__": -1},
                "postSettings": {"__id__": -1},
                "bakedWithStationaryMainLight": False,
                "bakedWithHighpLightmap": False,
            }
        )
        ambient = self.push(
            {
                "__type__": "cc.AmbientInfo",
                "_skyColorHDR": {"__type__": "cc.Vec4", "x": 0.2, "y": 0.25, "z": 0.3, "w": 0.5},
                "_skyColor": {"__type__": "cc.Vec4", "x": 0.2, "y": 0.25, "z": 0.3, "w": 0.5},
                "_skyIllumHDR": 20000,
                "_skyIllum": 20000,
                "_groundAlbedoHDR": {"__type__": "cc.Vec4", "x": 0.2, "y": 0.2, "z": 0.2, "w": 1},
                "_groundAlbedo": {"__type__": "cc.Vec4", "x": 0.2, "y": 0.2, "z": 0.2, "w": 1},
                "_skyColorLDR": {"__type__": "cc.Vec4", "x": 0.45, "y": 0.5, "z": 0.55, "w": 0},
                "_skyIllumLDR": 0.8,
                "_groundAlbedoLDR": {"__type__": "cc.Vec4", "x": 0.5, "y": 0.5, "z": 0.5, "w": 0},
            }
        )
        shadows = self.push(
            {
                "__type__": "cc.ShadowsInfo",
                "_enabled": False,
                "_type": 0,
                "_normal": self.v3(0, 1, 0),
                "_distance": 0,
                "_planeBias": 1,
                "_shadowColor": self.color(76, 76, 76),
                "_maxReceived": 4,
                "_size": self.v2(1024, 1024),
            }
        )
        sky = self.push(
            {
                "__type__": "cc.SkyboxInfo",
                "_envLightingType": 0,
                "_envmapHDR": None,
                "_envmap": None,
                "_envmapLDR": None,
                "_diffuseMapHDR": None,
                "_diffuseMapLDR": None,
                "_enabled": False,
                "_useHDR": True,
                "_editableMaterial": None,
                "_reflectionHDR": None,
                "_reflectionLDR": None,
                "_rotationAngle": 0,
            }
        )
        fog = self.push(
            {
                "__type__": "cc.FogInfo",
                "_type": 0,
                "_fogColor": self.color(180, 180, 190),
                "_enabled": False,
                "_fogDensity": 0.3,
                "_fogStart": 0.5,
                "_fogEnd": 300,
                "_fogAtten": 5,
                "_fogTop": 1.5,
                "_fogRange": 1.2,
                "_accurate": False,
            }
        )
        octree = self.push(
            {
                "__type__": "cc.OctreeInfo",
                "_enabled": False,
                "_minPos": self.v3(-1024, -1024, -1024),
                "_maxPos": self.v3(1024, 1024, 1024),
                "_depth": 8,
            }
        )
        skin = self.push({"__type__": "cc.SkinInfo", "_enabled": False, "_blurRadius": 0.01, "_sssIntensity": 3})
        lp = self.push(
            {
                "__type__": "cc.LightProbeInfo",
                "_giScale": 1,
                "_giSamples": 1024,
                "_bounces": 2,
                "_reduceRinging": 0,
                "_showProbe": False,
                "_showWireframe": False,
                "_showConvex": False,
                "_data": None,
                "_lightProbeSphereVolume": 1,
            }
        )
        post = self.push({"__type__": "cc.PostSettingsInfo", "_toneMappingType": 0})
        g = self.objs[gid]
        g["ambient"]["__id__"] = ambient
        g["shadows"]["__id__"] = shadows
        g["_skybox"]["__id__"] = sky
        g["fog"]["__id__"] = fog
        g["octree"]["__id__"] = octree
        g["skin"]["__id__"] = skin
        g["lightProbeInfo"]["__id__"] = lp
        g["postSettings"]["__id__"] = post
        return gid

    def add_canvas(self, scene_id, clear_color):
        canvas = self.node("Canvas", scene_id, W / 2, H / 2)
        cam_node = self.node("Camera", canvas, 0, 0, True)
        self.objs[cam_node]["_lpos"] = self.v3(0, 0, 1000)
        self.objs[cam_node]["_layer"] = 1073741824
        cam = self.push(
            {
                "__type__": "cc.Camera",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": cam_node},
                "_enabled": True,
                "__prefab": None,
                "_projection": 0,
                "_priority": 0,
                "_fov": 45,
                "_fovAxis": 0,
                "_orthoHeight": H / 2,
                "_near": 0,
                "_far": 2000,
                "_color": clear_color,
                "_depth": 1,
                "_stencil": 0,
                "_clearFlags": 7,
                "_rect": {"__type__": "cc.Rect", "x": 0, "y": 0, "width": 1, "height": 1},
                "_aperture": 19,
                "_shutter": 7,
                "_iso": 0,
                "_screenScale": 1,
                "_visibility": 41943040,
                "_targetTexture": None,
                "_postProcess": None,
                "_usePostProcess": False,
                "_cameraType": -1,
                "_trackingType": 0,
                "_id": "",
            }
        )
        self.objs[cam_node]["_components"].append({"__id__": cam})
        self.ui(canvas, W, H)
        ccomp = self.push(
            {
                "__type__": "cc.Canvas",
                "_name": "",
                "_objFlags": 0,
                "__editorExtras__": {},
                "node": {"__id__": canvas},
                "_enabled": True,
                "__prefab": None,
                "_cameraComponent": {"__id__": cam},
                "_alignCanvasWithScreen": True,
                "_id": "",
            }
        )
        self.objs[canvas]["_components"].append({"__id__": ccomp})
        self.widget(canvas, STRETCH_ALL, ow=W, oh=H)
        return canvas


def build_main_menu():
    """文档 2.1：标题顶中；设置/图鉴右上；开始/天赋中部；三角色底栏。"""
    b = B()
    scene_uuid = "67fb7261-c1c9-4596-ae0b-902e111e0194"
    b.push(
        {
            "__type__": "cc.SceneAsset",
            "_name": "MainMenu",
            "_objFlags": 0,
            "__editorExtras__": {},
            "_native": "",
            "scene": {"__id__": 1},
        }
    )
    scene = b.push(
        {
            "__type__": "cc.Scene",
            "_name": "MainMenu",
            "_objFlags": 0,
            "__editorExtras__": {},
            "_parent": None,
            "_children": [],
            "_active": True,
            "_components": [],
            "_prefab": None,
            "_lpos": b.v3(),
            "_lrot": b.quat(),
            "_lscale": b.v3(1, 1, 1),
            "_mobility": 0,
            "_layer": 1073741824,
            "_euler": b.v3(),
            "autoReleaseAssets": False,
            "_globals": {"__id__": -1},
            "_id": scene_uuid,
        }
    )
    canvas = b.add_canvas(scene, b.color(20, 24, 30))

    bg = b.node("Bg", canvas)
    b.ui(bg, W, H)
    b.sprite(bg, SF["mainmenu_bg"])
    b.widget(bg, STRETCH_ALL, ow=W, oh=H)

    # 标题：顶中，限制尺寸，避免整图铺满
    title = b.node("Title", canvas, 0, 250)
    b.ui(title, 640, 180)
    b.sprite(title, SF["title"])
    b.widget(title, TOP | CENTER, top=36, ow=640, oh=180)

    # 右上：设置 / 图鉴
    codex, _ = b.text_btn(canvas, "BtnCodex", "图鉴", 0, 0, 120, 48, b.color(60, 70, 80))
    b.widget(codex, TOP | RIGHT, top=28, right=160, ow=120, oh=48)
    settings, _ = b.text_btn(canvas, "BtnSettings", "设置", 0, 0, 120, 48, b.color(60, 70, 80))
    b.widget(settings, TOP | RIGHT, top=28, right=28, ow=120, oh=48)

    # 中部：开始 / 天赋
    start, start_btn = b.text_btn(canvas, "BtnStart", "开始本局", 0, 20, 280, 72, b.color(110, 75, 45))
    talent, _ = b.text_btn(canvas, "BtnTalent", "天赋", 0, -70, 200, 56, b.color(60, 70, 80))

    # 底栏三角色（竖向立绘比例）
    heroes = b.node("HeroSelect", canvas, 0, 0)
    b.ui(heroes, 960, 220)
    b.widget(heroes, BOT | CENTER, bottom=24, ow=960, oh=220)

    def hero_card(name, label, sf, x):
        n = b.node(name, heroes, x, 10)
        b.ui(n, 180, 200)
        b.sprite(n, sf)
        btn = b.button(n)
        lb = b.node("Label", n, 0, -100)
        b.ui(lb, 180, 32)
        b.label(lb, label, 22, b.color(255, 245, 220))
        return n, btn

    hz, hz_btn = hero_card("HeroZheng", "郑夯", SF["hero_zh"], -300)
    hs, hs_btn = hero_card("HeroSu", "苏墨", SF["hero_su"], 0)
    hg, hg_btn = hero_card("HeroGu", "顾无妄", SF["hero_gu"], 300)

    menu = b.script(
        canvas,
        SCRIPTS["MainMenuView"],
        runSceneName="Run",
        selectedHeroId="zheng_hang",
        startButton={"__id__": start},
    )
    b.click(start_btn, canvas, "MainMenuView", SCRIPTS["MainMenuView"], "onClickStart")
    b.click(hz_btn, canvas, "MainMenuView", SCRIPTS["MainMenuView"], "onSelectZhengHang")
    b.click(hs_btn, canvas, "MainMenuView", SCRIPTS["MainMenuView"], "onSelectSuMo")
    b.click(hg_btn, canvas, "MainMenuView", SCRIPTS["MainMenuView"], "onSelectGuWuWang")
    _ = (talent, menu)

    g = b.scene_globals()
    b.objs[scene]["_globals"]["__id__"] = g
    path = ASSETS / "scenes/MainMenu.scene"
    path.write_text(json.dumps(b.objs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("rewrote", path)


def build_run():
    """文档分区：顶栏 HUD；右上圣物；左下摇杆；右下技能；战斗层与 UI 同属 Canvas。"""
    b = B()
    scene_uuid = "c2535521-12a4-4247-9619-4430195602d2"
    b.push(
        {
            "__type__": "cc.SceneAsset",
            "_name": "Run",
            "_objFlags": 0,
            "__editorExtras__": {},
            "_native": "",
            "scene": {"__id__": 1},
        }
    )
    scene = b.push(
        {
            "__type__": "cc.Scene",
            "_name": "Run",
            "_objFlags": 0,
            "__editorExtras__": {},
            "_parent": None,
            "_children": [],
            "_active": True,
            "_components": [],
            "_prefab": None,
            "_lpos": b.v3(),
            "_lrot": b.quat(),
            "_lscale": b.v3(1, 1, 1),
            "_mobility": 0,
            "_layer": 1073741824,
            "_euler": b.v3(),
            "autoReleaseAssets": False,
            "_globals": {"__id__": -1},
            "_id": scene_uuid,
        }
    )
    canvas = b.add_canvas(scene, b.color(28, 32, 38))

    # ---- 战斗层（必须在 Canvas 下，否则与 UI 相机坐标系不一致）----
    game = b.node("GameLayer", canvas)
    b.ui(game, W, H)
    b.widget(game, STRETCH_ALL, ow=W, oh=H)

    room = b.node("Room", game)
    b.ui(room, 1200, 520)
    b.sprite(room, SF["floor"], b.color(200, 200, 210))

    # 门口提示（无小地图）
    door_l = b.node("DoorLeft", room, -580, 0)
    b.ui(door_l, 36, 120)
    b.sprite(door_l, SF["btn"], b.color(120, 95, 70))
    door_r = b.node("DoorRight", room, 580, 0)
    b.ui(door_r, 36, 120)
    b.sprite(door_r, SF["btn"], b.color(120, 95, 70))

    hero = b.node("Hero", game, 0, -20)
    b.ui(hero, 96, 128)
    b.sprite(hero, SF["hero_zh_full"])
    name = b.node("Name", hero, 0, -78)
    b.ui(name, 100, 24)
    name_lb = b.label(name, "郑夯", 18)
    b.script(hero, SCRIPTS["HeroView"], heroId="zheng_hang", nameLabel={"__id__": name_lb})

    # ---- 顶栏 HUD ~10% ----
    hud = b.node("HUD", canvas)
    b.ui(hud, W, 76)
    b.sprite(hud, SF["hud_plate"], typ=1)
    b.widget(hud, LEFT | RIGHT | TOP, left=0, right=0, top=0, ow=W, oh=76)

    pause, _ = b.text_btn(hud, "BtnPause", "暂停", -580, 0, 88, 44, b.color(70, 55, 45))
    stage = b.node("StageLabel", hud, -360, 0)
    b.ui(stage, 220, 36)
    b.label(stage, "第1关 · 1/6", 22)
    gold = b.node("GoldLabel", hud, -120, 0)
    b.ui(gold, 120, 36)
    b.label(gold, "金 0", 22)
    soul = b.node("SoulLabel", hud, 20, 0)
    b.ui(soul, 120, 36)
    b.label(soul, "魂 0", 22)
    hp_lab_n = b.node("HpLabel", hud, 220, 10)
    b.ui(hp_lab_n, 110, 24)
    hp_lab = b.label(hp_lab_n, "120/120", 18)
    hp_root, hp_pb = b.progress(hud, "HpBar", 380, 10, 240, 18, SF["bar_hp"])
    qi_root, qi_pb = b.progress(hud, "QiBar", 380, -14, 240, 14, SF["bar_qi"])
    b.script(
        hud,
        SCRIPTS["HudView"],
        hpLabel={"__id__": hp_lab},
        hpBar={"__id__": hp_pb},
        qiBar={"__id__": qi_pb},
    )
    _ = (pause, hp_root, qi_root)

    # ---- 右上圣物 ×4 ----
    relics = b.node("RelicSlots", canvas)
    b.ui(relics, 200, 200)
    b.widget(relics, TOP | RIGHT, top=90, right=16, ow=200, oh=200)
    slots = []
    for i in range(4):
        col, row = i % 2, i // 2
        slot = b.node(f"Slot{i}", relics, -40 + col * 90, 40 - row * 90)
        b.ui(slot, 72, 72)
        b.sprite(slot, SF["btn"], b.color(50, 45, 55, 220), 1)
        icon = b.node("Icon", slot, active=False)
        b.ui(icon, 48, 48)
        b.sprite(icon, SF["btn"], b.color(180, 150, 90))
        slots.append({"__id__": slot})
    b.script(relics, SCRIPTS["RelicSlotsView"], slots=slots)

    # ---- 左下虚拟摇杆 ----
    joy = b.node("VirtualJoystick", canvas)
    b.ui(joy, 180, 180)
    b.sprite(joy, SF["joy_base"])
    b.widget(joy, LEFT | BOT, left=36, bottom=28, ow=180, oh=180)
    stick = b.node("Stick", joy)
    b.ui(stick, 70, 70)
    b.sprite(stick, SF["joy_stick"])
    b.script(joy, SCRIPTS["VirtualJoystickView"], stick={"__id__": stick}, maxRadius=70)

    # ---- 右下技能 ----
    skills = b.node("SkillButtons", canvas)
    b.ui(skills, 280, 140)
    b.widget(skills, RIGHT | BOT, right=28, bottom=28, ow=280, oh=140)
    defend = b.node("BtnDefend", skills, -70, 0)
    b.ui(defend, 110, 110)
    b.sprite(defend, SF["skill_def"])
    b.button(defend)
    dlab = b.node("Label", defend, 0, -48)
    b.ui(dlab, 110, 28)
    b.label(dlab, "防御", 20)
    attack = b.node("BtnAttack", skills, 70, 0)
    b.ui(attack, 120, 120)
    b.sprite(attack, SF["skill_atk"])
    b.button(attack)
    alab = b.node("Label", attack, 0, -52)
    b.ui(alab, 120, 28)
    b.label(alab, "续气技", 20)
    b.script(
        skills,
        SCRIPTS["SkillButtonsView"],
        attackButton={"__id__": attack},
        defendButton={"__id__": defend},
    )

    # ---- 右下角背包 ----
    bag, _ = b.text_btn(canvas, "BtnBag", "背包", 0, 0, 90, 48, b.color(70, 60, 50))
    b.widget(bag, RIGHT | BOT, right=36, bottom=180, ow=90, oh=48)

    g = b.scene_globals()
    b.objs[scene]["_globals"]["__id__"] = g
    path = ASSETS / "scenes/Run.scene"
    path.write_text(json.dumps(b.objs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("rewrote", path)


def fix_joystick_prefab():
    path = ASSETS / "prefabs/ui/VirtualJoystick.prefab"
    objs = json.loads(path.read_text())
    for o in objs:
        if not isinstance(o, dict):
            continue
        if o.get("__type__") == "cc.Node" and o.get("_name") == "VirtualJoystick":
            o["_lpos"] = {"__type__": "cc.Vec3", "x": 0, "y": 0, "z": 0}
        if o.get("__type__") == "cc.Widget":
            # LEFT|BOT = 8|4 = 12
            o["_alignFlags"] = LEFT | BOT
            o["_left"] = 36
            o["_bottom"] = 28
            o["_right"] = 0
            o["_top"] = 0
            o["_originalWidth"] = 180
            o["_originalHeight"] = 180
    path.write_text(json.dumps(objs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("fixed", path)


def main():
    build_main_menu()
    build_run()
    fix_joystick_prefab()


if __name__ == "__main__":
    main()
