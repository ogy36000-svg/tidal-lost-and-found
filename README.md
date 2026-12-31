# 潮汐失物处 · Tidal Lost & Found

**[点这里开始游戏](https://ogy36000-svg.github.io/tidal-lost-and-found/)**　·　[下载离线版与制作素材](https://github.com/ogy36000-svg/tidal-lost-and-found/releases/latest)　·　[声音与署名](CREDITS.md)

> 七月三十二日。海水漫进了学校，最后一班车还没开。你有一天时间，找回落在夏天的五件东西。

[![潮汐失物处 · 点击封面进入游戏](docs/cover.jpg)](https://ogy36000-svg.github.io/tidal-lost-and-found/)

| 手机扫码进入 | 第一次玩 |
| --- | --- |
| <img src="preview/play-qr.png" width="150" alt="游戏网址二维码"> | 电脑和手机浏览器都能玩，建议使用支持 WebGL 2 的 Chrome、Edge 或 Safari。<br><br>默认 **纯浏览**，没有怪物、突脸或倒计时。只想看风景时，在「选择梦境」里点「自动游览五景」。 |

## 从一颗气球开始

1. 用手指或鼠标拖动画面环顾。点「走近水面」，找到红气球。
2. 直接点中物件，或先点「提示位置」再点白圈。继续前进，回答一道与眼前场景有关的记忆题。
3. 打开失物簿回顾线索。五件失物全部认领后，可以看到完整结局。纯浏览可以跳过谜题。

每个梦境有三个固定视点，共 15 处 360° 全景。浏览器在本地保存进度。换设备、浏览器或清空站点数据会影响续玩。

| 强度 | 你会遇到什么 |
| --- | --- |
| 纯浏览 | 安心看景、自由选关、可跳过寻物 |
| 微凉 | 冷光、门响与室内回声，没有人影 |
| 疑影 | 远处短暂出现的人影，不会贴脸 |
| 追逐 | 限时驱散，部分失物会触发突然贴脸和声响 |
| 梦魇 | 更频繁的多方向袭击，反应时间更短 |

**随时点「安心」或按 Q 回到纯浏览，保留进度。** 追逐时按空格或点「照亮它」。最后两档含无法预先驱散的惊吓，进入前会再次确认。

电脑快捷键：W / S 前进与返回，方向键转头，E 调查中心，H 显示提示，Esc 暂停。暂停时可调音量、关闭晃动、切换省电模式。

## 五景画册

| 退潮游泳馆 | 昨天旅社 |
| --- | --- |
| ![泳池拱门中的红气球](preview/v0.webp) | ![旅店的钟和行李车](preview/v1.webp) |
| **暑假延长** | **海底末班车** |
| ![草丛里的课桌](preview/v2.webp) | ![月水母与站台](preview/v3.webp) |

**归航灯塔**

![栈桥尽头的灯塔](preview/v4.webp)

## 本地运行与修改

从 [Releases](https://github.com/ogy36000-svg/tidal-lost-and-found/releases) 下载离线游戏包，解压后双击 `index.html` 即可。修改代码时，在项目根目录使用 Node.js 18 或以上版本运行以下命令。

```sh
npm ci
npm run build
npm test
npm run preview
```

打开 [本地预览](http://127.0.0.1:4173/)。网页版本按需加载资源，离线版本把所有画面和录音放进一个文件。

| 目录 | 用途 |
| --- | --- |
| `src/` | 交互、剧情、声音、Three.js 场景与相机坐标 |
| `docs/` | GitHub Pages 发布目录，包含全景和音频 |
| `offline/` | 构建后生成的单文件游戏 |
| `blender/` | [Blender 程序建模、材质和相机生成脚本](blender/README.md) |
| `preview/` | 画册预览与扫码入口 |

游戏由 Blender Cycles 渲染环境，Three.js 实时绘制全景、浮尘、水纹与追逐者。录音与乐曲的来源、授权和修改说明见 [CREDITS.md](CREDITS.md)。
