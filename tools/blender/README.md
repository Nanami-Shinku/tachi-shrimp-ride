# 可选的 Blender 导出

这三个脚本把网页里的三维骑行场景导出为可编辑的 Blender 工程。只想看动画时，打开仓库根目录的 `index.html` 即可。也可以用 `npm run build` 生成离线版 `dist/tachi-shrimp-ride.html`。

## 安装依赖

在仓库根目录安装 Node.js 20 或更新版本的项目依赖和 Playwright 浏览器。已安装 Google Chrome 时，可以跳过第二行。

```sh
npm ci
npx playwright install chromium
```

导出工程与检查网格使用独立的 Python 3.13 环境。建议先激活虚拟环境，再安装以下经过验证的版本。系统需支持对应平台的 `bpy` 二进制包。

```sh
python -m pip install bpy==5.3.1 numpy==2.3.5
```

## 生成与检查

依次运行下面三条命令。脚本按自身位置查找项目文件，在其他目录运行时把命令中的脚本路径换成绝对路径即可。

```sh
node tools/blender/export.cjs
python tools/blender/build.py
python tools/blender/audit.py
```

所有产物都在 `dist/blender/`。重新运行会覆盖同名文件，手工修改工程前请另存副本。

| 步骤 | 生成文件 | 用途 |
| --- | --- | --- |
| 导出 | `scene.json` | 从根目录网页采样模型、相机、材质、形态键及动作 |
| 构建 | `tachi-shrimp-ride.blend`、`preview.png`、`texture-*.png` | 生成工程和第 14 帧预览，纹理、三张远景及两段配乐已打包 |
| 检查 | `audit.json` | 逐帧检测八组网格的相交情况，发现相交时返回非零退出码 |

检查报告中的 `hits` 记录帧号、分组和对象名。检查范围包括裙摆、衣袖、双腿、发束和部分单车部件，具体组合见 `pairs`。空结果只表示指定部件在采样帧中没有检测到三角面相交。

## 在 Blender 中查看

用 Blender 5.3.1 打开工程，按空格播放。全片 442 帧，每秒 24 帧。第 1–240 帧是正常骑行，配乐为《海风出发》。第 241–442 帧是「全力蹬」，配乐为《龟速冲刺》。两段音轨可在视频序列编辑器内调整。

在「场景属性 → 自定义属性 → 背景」输入 `0`、`1` 或 `2`，分别选择夏日海岸、樱花海湾、花火夜港。按 F12 查看带完整材质和远景的渲染效果。

工程用对象层级、关键帧和裙摆形态键驱动动作。网页的控制按钮、漫画弹字、海鸥、花瓣和烟花由浏览器绘制，不包含在 Blender 场景内。
