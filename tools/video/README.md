# 可选视频导出

这些工具按固定时间步长渲染已经打包的网页，无需录屏。只运行互动版时无需安装视频依赖。

## 准备

- Node.js 20 或更高版本，项目依赖中的 Playwright，以及支持 WebGL 和 AAC 的 Chrome。工具会先找本机 Chrome，也可用 Playwright 自带的 Chromium（需支持 AAC）。
- Python 3.10 或更高版本。功能演示混音另需 NumPy，可运行 `python -m pip install numpy`。
- 带有 libx264 和 AAC 编码器的 FFmpeg。默认使用命令行上的 `ffmpeg`，也可将环境变量 `FFM` 设为可执行文件的绝对路径。
- 安装能显示中文的字体。片头优先使用楷体，演示字幕优先使用微软雅黑。

在项目根目录运行 `npm ci` 和 `npm run build`，确认已生成 `dist/tachi-shrimp-ride.html`。修改代码、场景或音乐后请重新打包。以下命令均从项目根目录示范，也可从其他目录传入脚本的完整路径。

## 先看预览

```sh
node tools/video/film.cjs preview
node tools/video/demo.cjs preview 6 20 48 2000 70
```

预览图保存在 `dist/video/preview/`。演示用 `preview` 输出 960 像素宽的预览，用 `proof` 输出原尺寸。参数为主曲的节拍位置，超过 100 的数表示从零开始的帧号加 100。例如 `2000` 选取整部演示第 1900 帧（彩蛋段落）。省略参数可检查一组预设画面。

## 输出影片

正片和独立彩蛋为 1080p、24 fps。先渲染画面，再分别配上《海风出发》和《龟速冲刺》。

```sh
node tools/video/film.cjs
python tools/video/soundtrack.py
```

功能演示为 1080p、60 fps，约 42.55 秒。脚本会采集真实按钮状态，生成封面和画面。混音时主曲在暂停和全力蹬期间暂停，结束后从原位置续播。

```sh
node tools/video/demo.cjs
python tools/video/demo-audio.py
```

影片和封面保存在 `dist/video/`，中间文件在 `dist/video/_work/`。再次导出会替换同名产物。脚本不会提交或上传任何内容。

## 更新仓库预览图

运行 `node tools/video/readme.cjs` 可以重绘 [README](../../README.md) 用的三张场景图、彩蛋截图和六秒循环动画，覆盖 `docs/images/` 下的对应文件。此项需要 FFmpeg 支持 `libwebp_anim`。
