# 素材来源与使用范围

## 项目代码和示例配乐

项目原创代码、原创文档及随仓库提供的程序合成示例曲，按 [MIT 许可证](LICENSE) 提供，限项目贡献者有权许可的部分。

- [海风出发](assets/audio/ride.m4a) 和 [龟速冲刺](assets/audio/boost.m4a) 由 [compose.py](tools/music/compose.py) 使用数字振荡器、鼓点和固定种子的噪声合成。它们不使用游戏录音采样。
- 投稿版中的游戏原声不随仓库分发。若加入其他配乐，使用者需自行确认其使用范围。

## Three.js

[Three.js](https://github.com/mrdoob/three.js) 的浏览器构建文件位于 [vendor/three/three.min.js](vendor/three/three.min.js)，版本为 0.160.1。版权信息及 MIT 许可保留在 [vendor/three/LICENSE](vendor/three/LICENSE) 和导出的单文件 HTML 中。

## 角色与场景

- 太刀虾的角色设计参考《吉星派对》角色原画。三维造型、动作和预览图是本项目的同人表达，未在仓库中收录原画。项目未获官方背书，MIT 许可不授予原角色、作品名称、商标或原画的权利。
- [夏日海岸](assets/scenes/coast.png)、[樱花海湾](assets/scenes/sakura.png) 与 [花火夜港](assets/scenes/harbor.png) 为本项目借助 OpenAI 图像生成工具制作的背景。贡献者在其有权许可的范围内允许随本项目使用、修改和再分发。
- [文档预览图](docs/images/) 来自项目渲染。若要把角色或图像用于其他项目、公开发行或商业用途，请先核对相关权利人的要求。

## 可选开发工具

Playwright 和 Prettier 的版本由 [package-lock.json](package-lock.json) 锁定。Python、NumPy、Blender 的 bpy 模块和 FFmpeg 仅在相应的制作流程中使用，仓库未附带这些工具的安装包。
