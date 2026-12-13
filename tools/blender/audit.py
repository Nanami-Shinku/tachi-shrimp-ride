"""Check the generated animation for intersections between selected objects."""

import json
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

OUT = Path(__file__).resolve().parents[2] / "dist" / "blender"
BLEND = OUT / "tachi-shrimp-ride.blend"
PAIRS = [
    ("skirt", "legs"), ("sleeves", "legs"), ("skirt", "bike"),
    ("sleeves", "bike"), ("skirt", "sleeves"), ("hair", "skirt"),
    ("hair", "bike"), ("coat", "sleeves"),
]


def find_groups(scene):
    def below(names):
        return [
            child for obj in scene.objects if obj.name.split(".")[0] in names
            for child in obj.children_recursive if child.type == "MESH"
        ]

    strands = below({f"风中发束 {i}" for i in range(1, 13)})
    bike_parts = {"轮组", "车座", "车架", "弯把", "刹把"}
    return {
        "legs": below({"大腿", "小腿"}),
        "sleeves": below({"垂袖", "振袖"}),
        "skirt": [o for o in scene.objects if o.name.startswith("一体百褶")],
        "bike": [o for o in scene.objects if o.name.split(".")[0] in bike_parts],
        "hair": [o for o in strands if o.name.startswith("银丝")],
        "coat": [o for o in scene.objects if o.name.startswith(("宵蓝小袖", "绯红腰封"))],
    }


def check_frame(scene, frame, groups):
    scene.frame_set(frame)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    trees = {}

    def tree(obj):
        # Use evaluated geometry so the skirt's animated shape keys are included.
        if obj not in trees:
            evaluated = obj.evaluated_get(depsgraph)
            mesh = evaluated.data
            vertices = np.empty(len(mesh.vertices) * 3, dtype="f")
            mesh.vertices.foreach_get("co", vertices)
            matrix = np.array(evaluated.matrix_world, dtype="f")
            world = vertices.reshape(-1, 3) @ matrix[:3, :3].T + matrix[:3, 3]
            indices = np.empty(3 * len(mesh.loop_triangles), dtype="i")
            mesh.loop_triangles.foreach_get("vertices", indices)
            trees[obj] = BVHTree.FromPolygons(
                world.tolist(), indices.reshape(-1, 3).tolist(), all_triangles=True,
            )
        return trees[obj]

    for first, second in PAIRS:
        for a in groups[first]:
            for b in groups[second]:
                if tree(a).overlap(tree(b)):
                    yield {"frame": frame, "groups": [first, second], "objects": [a.name, b.name]}


def main():
    if not BLEND.is_file():
        raise SystemExit("缺少 Blender 工程，请先运行 python tools/blender/build.py")
    bpy.ops.wm.open_mainfile(filepath=str(BLEND), use_scripts=False)
    scene = bpy.context.scene
    groups = find_groups(scene)
    missing = [key for key, objects in groups.items() if not objects]
    if missing:
        raise SystemExit("缺少要检测的模型分组，请检查导出对象名：" + ", ".join(missing))

    frames = range(scene.frame_start, scene.frame_end + 1)
    hits = []
    for frame in frames:
        hits.extend(check_frame(scene, frame, groups))
        if frame % 100 == 0:
            print(f"已检查到第 {frame} 帧", flush=True)

    report = {
        "frames": len(frames),
        "objects": len(scene.objects),
        "groups": {k: len(v) for k, v in groups.items()},
        "pairs": PAIRS,
        "images": {image.name: bool(image.packed_file) for image in bpy.data.images},
        "sounds": {sound.name: bool(sound.packed_file) for sound in bpy.data.sounds},
        "hits": hits,
    }
    file = OUT / "audit.json"
    file.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(frames)} 帧，{len(hits)} 处相交。报告 {file}")
    if hits:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
