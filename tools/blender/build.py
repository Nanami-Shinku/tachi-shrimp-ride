"""Build an editable Blender scene from the web player's sampled transforms."""

import base64
import json
import math
from pathlib import Path

import bpy
import mathutils
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "dist" / "blender"
ASSETS = ROOT / "assets"
BLEND = OUT / "tachi-shrimp-ride.blend"
TITLE = "太刀虾海边蹬单车"
COLLECTIONS = [
    "00 镜头与远景", "01 骑行动作", "02 车架与传动", "03 头部与发饰",
    "04 和服与裙摆", "05 海滨道路", "06 全力蹬 · 龟龟",
]
PLATES = [
    ("夏日海岸", "coast.png", .564),
    ("樱花海湾", "sakura.png", .590),
    ("花火夜港", "harbor.png", .703),
]


def empty(name, collection):
    obj = bpy.data.objects.new(name, None)
    collection.objects.link(obj)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = .024
    return obj


def packed_image(path):
    image = bpy.data.images.load(str(path))
    image.pack()
    image.filepath = "//纹理/" + image.name
    return image


def material(name, color, texture=None, shaded=False, vertex_color=False, alpha=1):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, alpha)
    tree = mat.node_tree
    tree.nodes.clear()
    link = tree.links.new

    def node(kind, x, y=0):
        item = tree.nodes.new("ShaderNode" + kind)
        item.location = (x, y)
        return item

    output = node("OutputMaterial", 600)
    emission = node("Emission", 180)
    emission.inputs[0].default_value = (*color, 1)
    if alpha < 1:
        transparent = node("BsdfTransparent", 160, -170)
        mix = node("MixShader", 365)
        mix.inputs[0].default_value = alpha
        link(transparent.outputs[0], mix.inputs[1])
        link(emission.outputs[0], mix.inputs[2])
        link(mix.outputs[0], output.inputs[0])
    else:
        link(emission.outputs[0], output.inputs[0])

    if texture:
        image = node("TexImage", -360)
        image.image = texture
        link(image.outputs[0], emission.inputs[0])
        if "沥青" in name:
            coords = node("TexCoord", -780)
            scale = node("VectorMath", -590)
            scale.operation = "MULTIPLY"
            scale.inputs[1].default_value = (14, 4, 1)
            link(coords.outputs["UV"], scale.inputs[0])
            link(scale.outputs[0], image.inputs[0])
    elif vertex_color:
        attr = node("VertexColor", -490)
        attr.layer_name = "肌色"
        mul = node("MixRGB", -190)
        mul.blend_type = "MULTIPLY"
        mul.inputs[0].default_value = 1
        mul.inputs[1].default_value = (*color, 1)
        link(attr.outputs[0], mul.inputs[2])
        link(mul.outputs[0], emission.inputs[0])
    elif shaded:
        # Recreate the stepped lighting in the WebGL material.
        geo = node("NewGeometry", -790)
        dot = node("VectorMath", -610)
        dot.operation = "DOT_PRODUCT"
        dot.inputs[1].default_value = (-.57, -.35, .81)
        link(geo.outputs["Normal"], dot.inputs[0])
        normalize = node("Math", -390)
        normalize.operation = "MULTIPLY_ADD"
        normalize.inputs[1].default_value = .5
        normalize.inputs[2].default_value = .5
        link(dot.outputs["Value"], normalize.inputs[0])
        ramp = node("ValToRGB", -160)
        ramp.color_ramp.interpolation = "CONSTANT"
        levels = [
            (0, (.48, .51, .7)), (.37, (.82, .86, .98)),
            (.63, (1.08, 1.025, 1)), (.93, (1.17, 1.14, 1.09)),
        ]
        elements = ramp.color_ramp.elements
        for i, (position, factors) in enumerate(levels):
            point = elements[i] if i < 2 else elements.new(position)
            point.position = position
            point.color = (*[min(1, c * f) for c, f in zip(color, factors)], 1)
        link(normalize.outputs[0], ramp.inputs[0])
        link(ramp.outputs[0], emission.inputs[0])
    return mat


def make_materials(library):
    materials = {}
    for key, data in library.items():
        texture = None
        if data.get("texture"):
            path = OUT / f"texture-{int(key)}.png"
            path.write_bytes(base64.b64decode(data["texture"].split(",")[1]))
            texture = packed_image(path)
        materials[int(key)] = material(
            data["name"] or f"细节 {key}", data["color"], texture,
            data["shade"], data["vc"], data["alpha"],
        )
    return materials


def geometry(data, name):
    mesh = bpy.data.meshes.new(name)
    vertices = np.array(data["v"], dtype="f").reshape(-1, 3)
    indices = data["i"] if data["i"] is not None else range(len(vertices))
    triangles = np.array(indices, dtype="i").reshape(-1, 3)
    mesh.from_pydata(vertices.tolist(), [], triangles.tolist())
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(triangles), dtype=bool))
    if "uv" in data:
        uv = mesh.uv_layers.new(name="UVMap")
        coords = np.array(data["uv"], dtype="f").reshape(-1, 2)
        uv.data.foreach_set("uv", coords[triangles].ravel())
    if "color" in data:
        layer = mesh.color_attributes.new("肌色", "FLOAT_COLOR", "POINT")
        rgb = np.array(data["color"], dtype="f").reshape(-1, 3)
        rgba = np.c_[rgb, np.ones(len(vertices), dtype="f")]
        layer.data.foreach_set("color", rgba.ravel())
    return mesh


def category(name, parent):
    if name.startswith("薄荷"):
        return 2
    if "神态" in name:
        return 3
    if "躯干" in name or "一体百褶" in name or name in ("振袖", "垂袖"):
        return 4
    if name.startswith("02 |"):
        return 5
    if name.startswith("03 |") or name == "起跑线":
        return 6
    if name == "镜头":
        return 0
    return parent


def animate(obj, keys, shapes):
    obj.rotation_mode = "QUATERNION"
    last = None
    for frame, x, y, z, qx, qy, qz, qw, sx, sy, sz, *weights in keys:
        if obj.type == "CAMERA":
            x, qy, qz = -x, -qy, -qz
        quat = mathutils.Quaternion((qw, qx, qy, qz))
        if last is not None and quat.dot(last) < 0:
            quat.negate()
        last = quat
        obj.location = (x, y, z)
        obj.rotation_quaternion = quat
        obj.scale = (sx, sy, sz)
        for shape, value in zip(shapes, weights, strict=True):
            shape.value = value
            shape.keyframe_insert("value", frame=frame)
        if len(keys) > 1:
            for prop in ("location", "rotation_quaternion", "scale"):
                obj.keyframe_insert(prop, frame=frame)


def make_rider(scene, src, collections):
    # Convert Three.js Y-up to Blender Z-up, then mirror the stage like the web player.
    root = empty("舞台坐标", collections[0])
    root.rotation_euler.x = math.pi / 2
    stage = empty("朝向", collections[0])
    stage.parent = root
    stage.scale.x = -1
    materials = make_materials(src["matlib"])
    cache, objects, groups = {}, [], []
    for data in src["objs"]:
        name, parent = data["name"], data["parent"]
        group = category(name, groups[parent] if parent >= 0 else 1)
        groups.append(group)
        collection = collections[group]
        shapes = []
        if "geo" in data:
            geom = src["geom"][str(data["geo"])]
            pair = (data["geo"], data["mat"])
            if pair not in cache:
                mesh = geometry(geom, name)
                mat = materials[data["mat"]]
                if "color" in geom and not name.startswith("连续头网格"):
                    average = np.array(geom["color"]).reshape(-1, 3).mean(axis=0)
                    mat.diffuse_color = (*average, 1)
                mesh.materials.append(mat)
                cache[pair] = mesh
            obj = bpy.data.objects.new(name, cache[pair])
            collection.objects.link(obj)
            if "morph" in geom:
                obj.shape_key_add(name="基础")
                for key, vertices in geom["morph"]:
                    shape = obj.shape_key_add(name=key)
                    shape.data.foreach_set("co", np.array(vertices, dtype="f"))
                    shapes.append(shape)
        elif name == "镜头":
            camera = bpy.data.cameras.new(name)
            camera.sensor_fit = "VERTICAL"
            camera.sensor_height = 24
            camera.lens = 12 / math.tan(math.radians(13.5))
            obj = bpy.data.objects.new(name, camera)
            collection.objects.link(obj)
            scene.camera = obj
        else:
            obj = empty(name, collection)
        obj.parent = objects[parent] if parent >= 0 else root if name == "镜头" else stage
        objects.append(obj)
        animate(obj, data["keys"], shapes)


def make_plates(scene, collection, normal_frames):
    scene["背景"] = 0
    scene.id_properties_ui("背景").update(
        min=0, max=2, default=0, description="0 夏日海岸，1 樱花海湾，2 花火夜港",
    )
    camera = scene.camera.data
    for i, (title, file, horizon) in enumerate(PLATES):
        image = packed_image(ASSETS / "scenes" / file)
        distance = 12 + i * .05
        frame_h = distance * camera.sensor_height / camera.lens
        frame_w = frame_h * scene.render.resolution_x / scene.render.resolution_y
        aspect = image.size[0] / image.size[1]
        # Keep the waterline at 43% height, with overscan for the horizontal motion.
        height = max(1.25 * frame_h, .44 * frame_h / horizon,
                     .58 * frame_h / (1 - horizon), 1.12 * frame_w / aspect)
        dx, dy = height * aspect / 2, height / 2
        mesh = bpy.data.meshes.new(title)
        mesh.from_pydata([(-dx, -dy, 0), (dx, -dy, 0), (dx, dy, 0), (-dx, dy, 0)],
                         [], [(0, 1, 2, 3)])
        uv = mesh.uv_layers.new()
        uv.data.foreach_set("uv", np.array([0, 0, 1, 0, 1, 1, 0, 1], dtype="f"))
        mesh.materials.append(material(title, (1, 1, 1), image))
        back = bpy.data.objects.new(f"远景 {i} · {title}", mesh)
        collection.objects.link(back)
        back.parent = scene.camera
        back.location = (0, .07 * frame_h + (horizon - .5) * height, -distance)
        drift = back.driver_add("location", 0).driver
        drift.expression = (
            f"(min(max(frame-1,0),{normal_frames})-{normal_frames / 2})"
            f"*{frame_w * .01 / scene.render.fps:.12g}"
        )
        for prop in ("hide_render", "hide_viewport"):
            driver = back.driver_add(prop).driver
            var = driver.variables.new()
            var.name = "choice"
            var.type = "SINGLE_PROP"
            target = var.targets[0]
            target.id_type = "SCENE"
            target.id = scene
            target.data_path = '["背景"]'
            driver.expression = f"choice != {i}"


def make_audio(scene, normal_frames):
    seq = scene.sequence_editor_create()
    # The sequencer's right handle is exclusive.
    change = normal_frames + 1
    tracks = [
        ("海风出发", "ride.m4a", 1, change),
        ("龟速冲刺", "boost.m4a", change, scene.frame_end + 1),
    ]
    for channel, (label, file, start, stop) in enumerate(tracks, 1):
        path = ASSETS / "audio" / file
        strip = seq.strips.new_sound(label, str(path), channel, start)
        if strip.content_duration < stop - start:
            raise RuntimeError(f"{file} 需要至少 {stop-start} 帧音频。请检查文件和 AAC 解码器。")
        strip.right_handle = stop
        strip.sound.pack()
        strip.sound.filepath = "//配乐/" + file
        strip.show_waveform = True
        for frame, gain in ((start, 0), (start + 2, .64), (stop - 4, .64), (stop, 0)):
            strip.volume = gain
            strip.keyframe_insert("volume", frame=frame)
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.audio_codec = "AAC"


def main():
    source = OUT / "scene.json"
    if not source.is_file():
        raise SystemExit("缺少 scene.json，请先运行 node tools/blender/export.cjs")
    src = json.loads(source.read_text(encoding="utf-8"))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = TITLE
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.fps = src["fps"]
    scene.frame_start = 1
    scene.frame_end = src["totalFrames"]
    scene.render.filepath = "//frames/"
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "PNG"
    normal = src["normalFrames"]
    for frame, title in [(1, "正常骑行"), (normal + 1, "全力蹬"),
                         (normal + 82, "借过，赶时间。"), (normal + 150, "实际前进 6 cm")]:
        scene.timeline_markers.new(title, frame=frame)
    collections = [bpy.data.collections.new(name) for name in COLLECTIONS]
    for collection in collections:
        scene.collection.children.link(collection)
    make_rider(scene, src, collections)
    make_plates(scene, collections[0], normal)
    make_audio(scene, normal)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.overlay.show_overlays = False
            space.shading.type = "SOLID"
            space.shading.color_type = "MATERIAL"
            space.shading.light = "FLAT"
            space.clip_start = .01
    scene.frame_set(14)
    scene["说明"] = (
        "场景属性 → 自定义属性 → 背景。0 夏日海岸，1 樱花海湾，2 花火夜港。"
        "F12 查看完整材质。1–240 正常骑行，241–442 全力蹬。配乐在视频序列编辑器内切换。"
        "按钮和漫画弹字请打开网页。"
    )
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True)
    scene.cycles.samples = 3
    scene.render.resolution_percentage = 55
    scene.render.filepath = str(OUT / "preview.png")
    bpy.ops.render.render(write_still=True)
    print("已生成", BLEND)


if __name__ == "__main__":
    main()
