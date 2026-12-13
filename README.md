<div align="center">

# 太刀虾海边蹬单车

**一辆单车，三段海岸线，还有一只赶时间的乌龟。**

《吉星派对》非官方 3D 同人互动动画 · Three.js · WebGL · Canvas 2D

[快速开始](#快速开始) · [操作说明](#操作说明) · [全力蹬](#全力蹬) · [开发与导出](#开发与导出) · [许可与素材](#许可与素材)

![太刀虾从海边骑过，转场到樱花树下和花火夜港的六秒循环演示](docs/images/ride.webp)

</div>

## 快速开始

1. 在 GitHub 选择 **Code → Download ZIP**，把压缩包完整解压到本地。
2. 用支持 WebGL 的 Chrome 或 Edge 打开根目录的 [`index.html`](index.html)。保留旁边的 `src/`、`assets/` 和 `vendor/` 目录。
3. 点击右上角的 **开启音乐**，再点 **夏日海岸** 选风景。想试试太刀虾的极限，就点红色的 **全力蹬**。

运行互动版无需安装依赖，也无需联网。手机上建议横屏观看。若浏览器限制直接读取本地文件，可以使用下方的[本地预览命令](#开发与导出)。

## 项目内容

| [夏日海岸](docs/images/coast.jpg) | [樱花海湾](docs/images/sakura.jpg) | [花火夜港](docs/images/harbor.jpg) |
| :---: | :---: | :---: |
| ![海面上有帆船和海鸥](docs/images/coast.jpg) | ![雪山前方的樱花与小镇](docs/images/sakura.jpg) | ![夜空中的烟花和港口倒影](docs/images/harbor.jpg) |
| 海鸥掠过帆船，路牌从身边闪过 | 树枝从头顶垂下，花瓣落向海面 | 灯笼随风晃动，烟花映在水里 |

- **角色和单车**由代码生成三维网格。脸部、红瞳、发束、和服、辐条与传动部件可以分别修改。[查看头部造型和侧面结构线](docs/images/character.jpg)
- **骑行动作**用曲柄角度确定双脚位置，再求出膝盖的位置。抬腿、前倾和风力共同控制裙摆。车轮转过的角度由行进距离决定。
- **沿途风景**按远近分层。加速时，近处的护栏比远山移动得快。「全力蹬」时远景停住，海鸟和烟花仍有自己的节奏。按暂停键则整幅画面定格。

## 操作说明

| 操作 | 快捷键 | 效果 |
| --- | :---: | --- |
| 播放 / 暂停 | <kbd>空格</kbd> | 暂停画面和音乐，再按一次继续 |
| 切换背景 | <kbd>B</kbd> | 依次切换三处风景，也可直接点选缩略图 |
| 切换镜头 | <kbd>C</kbd> | 沿海追拍 → 人物近景 → 侧面全景 → 单车特写 |
| 音乐开关 | <kbd>M</kbd> | 开启或关闭配乐 |
| 全屏 | <kbd>F</kbd> | 进入或退出全屏 |
| 隐藏界面 | <kbd>H</kbd> | 隐藏标题和按钮，再按一次恢复 |
| 正常骑行 / 倍速骑行 | 点击按钮 | 选择 1×、1.5×、2× 或 3×，音乐保持原速 |
| 全力蹬 | 点击红色按钮 | 播放独立彩蛋，结束后恢复之前的速度和音乐 |
| 提前返回 | <kbd>Esc</kbd> | 关闭背景菜单或提前结束彩蛋 |

**截壁纸的小技巧**　按 <kbd>B</kbd> 选花火夜港，按 <kbd>C</kbd> 找喜欢的角度，等烟花盛开时按空格，再按 <kbd>H</kbd> 隐藏界面。

## 全力蹬

建议先试一次 3×，再按「全力蹬」。注意看地上的黄色起点线。

<details>
<summary><strong>展开剧透 · 一次非常严谨的龟速测试 🐢</strong></summary>

战歌响起，太刀虾咬紧牙关，努力值开始疯狂 **+1、+1、+1……**

一位背着房子的选手从后方缓缓赶上。

> 🐢 「借过，赶时间。」
>
> 🦐 「怎么会这样？」

8.4 秒后，计分员宣布成绩。**实际前进 6 厘米。**

![太刀虾还在起点附近，乌龟已经超过前轮](docs/images/turtle.jpg)

恶趣味就在计分规则里。每秒大约弹出 4.3 次「+1」，加的全是努力值。车子每次只挪 1 厘米，挪满六次就下班。想给她放点水，可以修改 [`src/settings.js`](src/settings.js) 里的 `effortCm`。实际位移和成绩牌会一起更新，乌龟照常赶路。

</details>

## 开发与导出

安装 Node.js 20 或更高版本后，在仓库根目录执行下列命令。预览和打包只使用 Node.js 内置模块。

```sh
# 在项目根目录启动预览，浏览器访问 http://127.0.0.1:4173/
npm run dev

# 生成一个可以单独打开和复制的离线 HTML 文件
npm run build

# 检查资源引用、离线打包和文档链接
npm test
```

默认构建产物为 `dist/tachi-shrimp-ride.html`。修改源文件后重新打包即可。生成物和本地自选配乐不会进入 Git。

| 想做什么 | 从哪里开始 |
| --- | --- |
| 改彩蛋台词、成绩或曲名 | [src/settings.js](src/settings.js) |
| 调脸、头发、衣服或自行车 | [face.js](src/face.js) · [hair.js](src/hair.js) · [rider.js](src/rider.js) · [bike.js](src/bike.js) |
| 改骑行动作与相机 | [ride.js](src/ride.js) · [geometry.js](src/geometry.js) |
| 改背景、飘花与烟花 | [landscape.js](src/landscape.js) · [spring.js](src/spring.js) · [fireworks.js](src/fireworks.js) |
| 改按钮、按键或漫画弹字 | [index.html](index.html) · [style.css](src/style.css) · [control.js](src/control.js) |
| 生成 Blender 工程并检查 442 帧 | [Blender 导出说明](tools/blender/README.md) |
| 导出正片、独立彩蛋或功能演示 | [视频导出说明](tools/video/README.md) |
| 自制示例配乐或更换本地音乐 | [音乐说明](tools/music/README.md) |

需要运行浏览器测试或参与开发，请看 [贡献指南](CONTRIBUTING.md)。仓库内的 `index.html` 也可直接作为静态站点入口，部署时保留相对目录结构。

## 许可与素材

本项目是《吉星派对》的非官方同人创作。项目原创代码使用 [MIT 许可证](LICENSE)。Three.js 随附[上游许可证](vendor/three/LICENSE)。

仓库附带两首程序合成的示例曲《海风出发》和《龟速冲刺》。投稿版使用的游戏原声、原画文件和成片未收录。角色原设、游戏名称及其他第三方素材的权利归各自权利人，详见[素材来源与使用范围](THIRD_PARTY_NOTICES.md)。
