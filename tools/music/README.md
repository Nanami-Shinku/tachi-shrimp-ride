# 示例曲和本地换曲

| 用途 | 曲名 | 文件 | 速度 |
| --- | --- | --- | --- |
| 正常骑行及倍速 | 海风出发 | [ride.m4a](../../assets/audio/ride.m4a) | 130 BPM |
| 独立彩蛋 | 龟速冲刺 | [boost.m4a](../../assets/audio/boost.m4a) | 165 BPM |

两首示例曲已随仓库提供。点击页面或按 M 开启声音后，主曲循环播放。按下「全力蹬」后主曲暂停，彩蛋音乐从头播放，结束后主曲从刚才的位置续播。

## 使用自己的音乐

在仓库根目录创建 `local/audio/`，放入两份你有权使用的 AAC 音频，文件名分别为 `ride.m4a` 和 `boost.m4a`。建议彩蛋曲至少长 8.4 秒。运行下列命令。

```sh
node scripts/pack.cjs --local-music
```

打开 `dist/personal.html`。这个命令只替换个人版内嵌音频，曲名仍由 [settings.js](../../src/settings.js) 中的 `rideSong` 和 `boostSong` 决定。默认网页、Blender 和视频导出仍读取 `assets/audio/` 下的示例曲。

`local/` 和 `dist/` 已被 Git 忽略。个人版 HTML 内含完整音频，分享前请核对音乐使用权限。

## 重新合成示例曲

如需修改旋律，在本目录的 [compose.py](compose.py) 中调整 `coast()` 或 `sprint()`。安装 Python 3.10+、NumPy 及支持 AAC 的 FFmpeg，在仓库根目录执行以下命令。

```sh
python -m pip install numpy
python tools/music/compose.py
node scripts/pack.cjs
```

脚本会覆盖 `assets/audio/` 里的两首示例曲。若 FFmpeg 不在 PATH 中，可将环境变量 `FFM` 设为其可执行文件的绝对路径。
