# Blender 场景制作

脚本适配 Blender 4.2.1 LTS。游戏已附带渲染好的全景，普通玩家可以直接打开网页。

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

若要替换游戏画面，可安装 Python 包 `imageio-ffmpeg` 后运行 `python encode.py`，将新生成的 `p??.webp`、`a?.webp` 放入 `docs/assets/`，`v?.webp` 放入 `preview/`。同时将坐标文件 `cam?.json` 复制到 `src/` 并在项目根目录重新构建。若移动了失物，记得同步修改 `src/play.js` 中的坐标。
