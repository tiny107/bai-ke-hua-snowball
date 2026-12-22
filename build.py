#!/usr/bin/env python3
"""百可花雪球大战构建脚本：把 src/ 下的模块拼回单文件 game.html。

用法：
  python3 build.py                  # 构建 game.html（引用 assets/three.min.js）
  python3 build.py --standalone [路径]  # 构建单文件版（Three.js 内嵌，默认 ./bai-ke-hua-xue-qiu-da-zhan-standalone.html）
  python3 build.py --check          # 只校验：拼出的内容与现有 game.html 是否逐字一致，不写文件

模块划分见 README。所有 JS 模块拼进同一个 <script>、共享同一个全局作用域，
和拆分前的单文件完全等价；改代码改 src/ 里的模块，不要直接改 game.html。
"""
import argparse
import hashlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

# JS 模块拼接顺序（即原单文件里的先后顺序，不要随意调换）
JS_MODULES = [
    "01-core.js",              # 工具函数、随机数、设置载入前的基础件
    "02-audio.js",             # 程序化 BGM + 合成音效、音量设置
    "03-scene.js",             # Three.js 场景、材质、星月小镇建筑
    "04-characters.js",        # 百可花/手/雪人等角色与目标模型
    "05-pickups.js",           # PICKUP_DEFS 道具注册表 + 道具模型
    "06-state-weapons.js",     # 游戏状态、WEAPON_INFO 武器配置、武器运行时状态
    "07-registry-enemy-boss.js",  # ENEMY_KINDS / BOSS_CFG / BOSS_KINDS 注册表
    "08-helpers-pools.js",     # 碰撞/视线、武器雪球装饰、追踪、对象池、粒子
    "09-elites.js",            # 精英怪选取、装饰、护盾、召唤
    "10-boss-mesh.js",         # Boss/精英 HUD、Boss 模型与对象池
    "11-boss-frostcrown.js",   # 霜冕巨雪人：暴雪被动、生成/受击/掉落
    "12-boss-aurora.js",       # 极光雪后：连射/新星/召唤/瞬移/分身、Boss 更新
    "12b-boss-new.js",         # 刻线官/霜旋/落星钟：弹幕技能与更新
    "13-hud.js",               # HUD、难度曲线、提示与飘字
    "14-entities.js",          # 敌人/目标/道具生成与拾取、暴风雪道具
    "15-combat.js",            # 投掷、统一命中入口、雪球更新
    "16-enemies-update.js",    # 敌人与目标的逐帧更新
    "17-flow.js",              # 开局/结束/暂停、设置绑定
    "18-input.js",             # 摇杆、指针、键盘输入
    "19-main.js",              # 主循环、玩家移动、初始化
]

THREE_TAG = '<script src="assets/three.min.js"></script>\n'


def read(path: Path) -> bytes:
    return path.read_bytes()


def build_game() -> bytes:
    parts = [
        read(SRC / "page-head.html"),
        b"<style>\n",
        read(SRC / "style.css"),
        b"</style>\n",
        read(SRC / "page-body.html"),
        THREE_TAG.encode(),
        b"<script>\n",
    ]
    for name in JS_MODULES:
        parts.append(read(SRC / "js" / name))
    parts.append(b"</script>\n</body>\n</html>\n")
    return b"".join(parts)


def build_standalone(game: bytes) -> bytes:
    three = read(ROOT / "assets" / "three.min.js")
    tag = THREE_TAG.encode()
    if game.count(tag) != 1:
        raise SystemExit("game.html 里找不到唯一的 three.min.js 引用，无法内嵌")
    return game.replace(tag, b"<script>\n" + three + b"\n</script>\n")


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> int:
    ap = argparse.ArgumentParser(description="拼回单文件 game.html")
    ap.add_argument("--standalone", nargs="?", const="bai-ke-hua-xue-qiu-da-zhan-standalone.html",
                    metavar="路径", help="构建 Three.js 内嵌的单文件版")
    ap.add_argument("--check", action="store_true",
                    help="只校验拼出内容与现有 game.html 是否逐字一致")
    args = ap.parse_args()

    game = build_game()

    if args.check:
        current = read(ROOT / "game.html")
        if game == current:
            print(f"一致：构建产物与 game.html 逐字相同（{len(game)} 字节，sha256 {sha(game)[:16]}…）")
            return 0
        print(f"不一致：构建产物 {len(game)} 字节 sha256 {sha(game)[:16]}…，"
              f"现有 game.html {len(current)} 字节 sha256 {sha(current)[:16]}…")
        return 1

    if args.standalone:
        out = Path(args.standalone)
        if not out.is_absolute():
            out = Path.cwd() / out
        data = build_standalone(game)
        out.write_bytes(data)
        print(f"已构建单文件版 {out}（{len(data)} 字节，sha256 {sha(data)[:16]}…）")
        return 0

    out = ROOT / "game.html"
    out.write_bytes(game)
    print(f"已构建 {out}（{len(game)} 字节，sha256 {sha(game)[:16]}…）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
