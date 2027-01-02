# 3.0 暗潮六境

[直接下载 Blender 工程](https://ogy36000-svg.github.io/tidal-lost-and-found/Tidal-Undertow-3.blend)。文件使用 Blender 4.2.1 LTS 制作，六个梦境沿 Y 轴顺次排列。第七个集合是夜花，为避免惊吓，视口和渲染默认都关闭。第八个集合含六台相机和区域光。选择「06 无底河」相机并按 Ctrl + 小键盘 0，再用 F12 渲染河上的引水口。标牌图集已打包到文件中。

这是游戏地图与角色造型的静态可编辑快照。水面、灯光和材质用 Blender 节点重建，外观和实时游戏会有差异。移动、交互、追逐、关节动作及音乐在游戏源码中实现。场景内部分建筑合并为网格，在编辑模式下可按松散块分离。

要从源码重建，在仓库根目录先执行 `npm ci` 和 `npm run build`。导出还需要 Node.js 可访问 Playwright 及 Edge。也可把环境变量 BROWSER_CHANNEL 设为本机已有的 Chromium 浏览器通道。

```sh
node blender/capture.cjs blender/output
blender --background --factory-startup --python-exit-code 1 --python blender/walk.py -- blender/output
```

导出器以本地文件向独立浏览器提供游戏内容，将网格和贴图写入指定目录。工程生成在该目录的上一级，文件名为 `潮汐失物处_暗潮六境.blend`。重建会更新同名工程，手工修改时请另存。

## 1.0 全景摄影工程

以下流程用于旧版本的场景和画册。

在此目录中运行 Blender。示例把泳池作为第 0 景，后面依次为旅社、教室、车站、灯塔，编号 1 至 4。

```sh
blender -b --factory-startup --python-exit-code 5 -P render.py -- 0 test
blender -b --factory-startup --python-exit-code 5 -P render.py -- 0 save print pano
```

- `test` 输出低分辨率构图测试。
- `save` 在 `output/` 生成独立可编辑工程，每景各有一台普通相机和三台全景相机。
- `print` 输出 2560 × 1440 静帧，`pano` 输出三张等距柱状投影图。
- 同一编号重复执行会更新对应文件。请先保留手动修改过的工程。

完成五景的 `save` 后，可执行以下命令组装摄影工程并验证首尾帧。

```sh
blender -b --factory-startup --python-exit-code 5 -P director.py
```

每景含一段 144 帧、24 fps 的相机运动，第 72 帧为主构图。用 Blender 顶部的场景菜单切换。工程默认面向 NVIDIA OptiX，其他硬件可改用 CPU 和 OpenImageDenoise。

若要替换 1.0 版游戏画面，可安装 Python 包 `imageio-ffmpeg` 后运行 `python encode.py`，将新生成的 `p??.webp`、`a?.webp` 放入 `docs/assets/`，`v?.webp` 放入 `preview/`。同时将坐标文件 `cam?.json` 复制到 `src/` 并在项目根目录重新构建。若移动了失物，记得同步修改 `src/play.js` 中的坐标。
