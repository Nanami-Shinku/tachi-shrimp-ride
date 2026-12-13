# 参与开发

欢迎改进骑行手感、场景、造型和那只不太礼貌的乌龟。

## 本地开发

使用 Node.js 20 或更高版本。浏览器运行时依赖已放入仓库，开发测试依赖通过 npm 安装。

```sh
npm ci
npm run dev
```

访问 [本地预览](http://127.0.0.1:4173/)。修改 `src/` 后刷新页面。预览服务只监听本机，默认端口 4173，可设置环境变量 `PORT`。

## 验证修改

```sh
npm run build
npm test
npm run test:browser
```

也可用 `npm run check` 连续运行这三步。浏览器测试先查找已安装的 Chrome。如需安装 Playwright 的 Chromium，可执行 `npx playwright install chromium`。浏览器必须能渲染 WebGL，缺少 AAC 解码能力时测试会明确标记跳过声音验证。

- 网页有三层画布。背景和弹字使用正常的屏幕坐标，三维层做了水平镜像。添加景物时请确认其移动方向和车轮一致。
- 修改动作时请检查正常速度、3×、暂停和「全力蹬」。彩蛋结束和提前退出都应恢复原速度。修改彩蛋时长还要同步检查影片时间轴和 Blender 的帧区间。
- 更新 README 的场景预览时，先打包网页，然后运行 `node tools/video/readme.cjs`。需要 FFmpeg 的 WebP 动画编码器，详见[视频工具说明](tools/video/README.md)。

## 提交前

运行 `npm run format` 格式化前端和 Node.js 脚本。提交说明中写明改动目的与复现步骤，视觉变更请附桌面或手机截图。不要提交私人录音、未授权音乐、个人目录、密钥或 `dist/` 产物。

项目代码采用 [MIT 许可证](LICENSE)，提交新素材前请注明来源和许可范围。
