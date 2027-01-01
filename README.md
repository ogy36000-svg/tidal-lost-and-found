# 潮汐失物处 · Tidal Lost & Found

**[打开游戏](https://ogy36000-svg.github.io/tidal-lost-and-found/?v=2)**　·　[下载离线包](https://ogy36000-svg.github.io/tidal-lost-and-found/Tidal-Walk-2.zip)　·　[下载 Blender 地图](https://ogy36000-svg.github.io/tidal-lost-and-found/Tidal-Walk-2.blend)　·　[声音与署名](CREDITS.md)

> 1998 年 7 月 32 日。教室的椅子飘到了半空，末班车还在等一通电话。

[![在水厅里望向旅社](preview/walk-pool.jpg)](https://ogy36000-svg.github.io/tidal-lost-and-found/?v=2)

## 第一次玩

在标题页保留「纯浏览」，点「走入梦境」。沿泳池对面的暖光上楼，绕过行李箱，穿过教室和海底站台，就能走到海边。五个梦境都在同一张地图里，随时可以回头。靠近红色失物时会出现拾取提示。五件都带到栈桥尽头，会看到另一段结局。

想专心看景，在电脑按 **G**，或点手机摇杆上方的双箭头。自动行走时仍能转头和拾取，推摇杆或按移动键就能接手。设备性能有限时，暂停后把画质切到「流畅」。晃动、音量和转向速度都能调。

| 电脑 | 手机 |
| --- | --- |
| WASD 移动，Shift 跑，空格跳，C 蹲 | 左摇杆移动，推到底奔跑，右下角跳跃 |
| 鼠标转头，未锁定时按住拖动，也可用方向键 | 右半屏滑动，能和左摇杆同时操作 |
| E 或左键拾取，F 打开或关闭手电 | 点拾取或手电筒图标 |
| Esc 或 P 暂停，H 隐藏界面，Q 回到纯浏览 | 右上角暂停，有恐怖元素时可点「安心」 |

| 恐怖程度 | 体验 |
| --- | --- |
| 纯浏览 | 默认档。无追逐者、突脸和倒计时 |
| 微凉 | 灯光偏冷，有低沉环境声，无怪物 |
| 疑影 | 夜花在远处出现，接近前消失 |
| 追逐 | 夜花会追上来。拉开距离或用手电照住它，被追上会突脸 |
| 梦魇 | 再次出现更快，照射时间更长，含强烈突脸 |

单人网页游戏，适用支持 WebGL 2 的电脑和手机浏览器，推荐手机横屏。浏览器在本机记录位置和失物，重新打开时默认纯浏览。换设备或清除网站数据会影响存档。电脑也能解压离线包，双击 `index.html` 游玩。

## 途中

| 昨天旅社 | 暑假延长 |
| --- | --- |
| ![旅店的钟和行李](preview/walk-inn.jpg) | ![课桌与飞椅](preview/walk-grass.jpg) |
| **海底末班车** | **归航灯塔** |
| ![水母与车厢](preview/walk-train.jpg) | ![栈桥和纸船](preview/walk-pier.jpg) |

[![手机扫码进入游戏](preview/play-qr.png)](https://ogy36000-svg.github.io/tidal-lost-and-found/?v=2)

## 设计与制作

从[高小晟的梦核场景](https://www.bilibili.com/video/BV1YhCkzPENn/)中研究了水厅明暗和反射（2–6 秒）、门后的草地和斜射光（16–22 秒）、楼梯与悬浮家具（27–39 秒）。[Blender 制作演示](https://www.bilibili.com/video/BV1Nbhk6GERE/)作为建模流程参考。地图和夜花为原创。

操作参考了 [Minecraft 的触屏说明](https://www.minecraft.net/en-us/article/minecraft-controls)，把移动与转头分给左右手。水中速度和混响变化参考 [POOLS](https://store.steampowered.com/app/2663530/POOLS/)。高档位的避让玩法参考 [Escape the Backrooms](https://store.steampowered.com/app/1943950/Escape_the_Backrooms/)。音乐及音效取自已有乐曲、录音和授权素材包。

## 本地构建

在项目根目录使用 Node.js 18 或以上版本。

```sh
npm ci
npm run build
npm test
npm run preview
```

打开 [本地预览](http://127.0.0.1:4173/)。网页使用 Three.js 实时绘制网格、涟漪和倒影。网页版本按需加载声音，离线游戏将录音嵌入同一个 HTML 文件。两者均可独立游玩。

| 文件 | 内容 |
| --- | --- |
| `src/play.js`、`src/ui.html` | 键鼠、触控、移动、存档和拾取 |
| `src/map.js`、`src/scene.js`、`src/geometry.js` | 路线、碰撞、场景和道具 |
| `src/body.js`、`src/visitor.js` | 玩家和夜花的关节动画及追逐逻辑 |
| `src/light.js`、`src/render.js`、`src/audio.js` | 着色器、反射、相机与声音 |
| [Blender 制作说明](blender/README.md) | 可编辑地图、相机和材质的生成方式 |

[1.0 版全景游戏和早期预告](https://github.com/ogy36000-svg/tidal-lost-and-found/releases/tag/v1.0.0) 保留在历史发布页。旧全景素材和相机坐标只供早期版本使用。
