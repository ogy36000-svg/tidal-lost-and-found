# 潮汐失物处 · 暗潮

**[进入游戏，默认纯浏览](https://ogy36000-svg.github.io/tidal-lost-and-found/?v=3)**　·　[离线包](https://ogy36000-svg.github.io/tidal-lost-and-found/Tidal-Undertow-3.zip)　·　[Blender 六境工程](https://ogy36000-svg.github.io/tidal-lost-and-found/Tidal-Undertow-3.blend)　·　[声音与署名](CREDITS.md)

> 1998 年 7 月 32 日。末班车已经开走。水下的值班室还在等你归还最后一盘磁带。

[![退潮游泳馆](docs/cover.jpg)](https://ogy36000-svg.github.io/tidal-lost-and-found/?v=3)

## 第一次玩

选「纯浏览」走入梦境。跟着泳池对面的暖光上楼，经过旅社、草地教室、海底站台和灯塔，沿栈桥进入无底河。六处景物在同一张地图里，随时能走回去。靠近红色失物，按提示拾取。带齐六件走到引水口，日历才会翻到八月。

想先看看风景，按 **G** 或点左侧双箭头。自动行走中可以转头和拾取，推摇杆或按移动键即可接手。设备卡顿时，暂停后把画质切到「流畅」。选项中还可以调视野、鼠标转向速度、晃动、失真和音量。

| 操作 | 电脑 | 手机横屏 |
| --- | --- | --- |
| 移动 | WASD，Shift 跑，空格跳，C 蹲 | 左手推摇杆，推到底奔跑，右下角跳跃 |
| 看向四周 | 鼠标转头或方向键，也可在设置改为按住拖动 | 右半屏滑动，或点右上角「体感」后转动手机 |
| 拿东西 | E 或左键拾取，F 开关手电 | 点手形提示或手电图标 |
| 暂停 | Esc 或 P，Enter 继续，暂停时按 R 返回标题 | 右上角暂停 |
| 立刻停止惊吓 | Q 回到纯浏览，H 隐藏或恢复界面 | 点「安心」 |

**体感只改变视角。** 它读取手机方向，不使用摄像头。先横握手机，打开上面的 HTTPS 游戏链接，进场后点「体感」。如果浏览器询问，请允许动作与方向访问。用手指微调正前方。锁竖屏时游戏会自行旋转，方向反了可在暂停菜单点「翻转横屏」。浏览器不给方向数据时仍可滑动。已做浏览器双指触控与方向事件模拟，实际传感器表现还需真机验证。参见 [MDN 设备方向授权](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static) 和 [屏幕方向锁定](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock)。

## 你愿意走多远

| 档位 | 体验 |
| --- | --- |
| 纯浏览 | 默认档，无怪物、追逐、恐怖失真和突脸 |
| 微凉 | 冷光、低频和异响，无怪物 |
| 疑影 | 失物附近有黑白干扰和异象，远处的夜花会消失，无抓捕 |
| 追逐 | 夜花会扑近、咬合、切断画面，被抓回到本段入口，保留已拾物品 |
| 梦魇 | 环境更暗，追击更快，停留在入口也会遇敌。含尖锐声音、强烈失真及贴脸 |

[直接预选梦魇档](https://ogy36000-svg.github.io/tidal-lost-and-found/?v=3&fear=4) 仍会先停在标题，建议先调低音量。普通链接每次打开默认为纯浏览。浏览器在本机保存进度，切换设备或清除网站数据会影响存档。

**生存提示**　听脚步和低吼，看上方的方向提示。看见花口时开灯，持续照住它，等它冒烟退开就关灯回电。电量耗尽后需要几秒才能再开灯。追逐中手电可能掉落，循光靠近，按 E 或 F，手机点手形提示。夜花会换方向回来。

<details>
<summary>失物与异常，含剧透</summary>

| 失物 | 疑影及以上的变化 |
| --- | --- |
| 气球 | 水中冒出更多气球和红线 |
| 闹钟 | 墙上多出了逆行的钟针 |
| 纸飞机 | 空课桌旁出现人影。追逐与梦魇档可能摔落手电 |
| 听筒 | 失真的电话声响起，车厢里出现乘客 |
| 纸船 | 栈桥两侧有黑色骨架从水下浮出 |
| 磁带 | 收音机失去信号。高档位在引水口仍有一次危险 |

</details>

游戏适用支持 WebGL 2 的电脑和手机浏览器。电脑也能解压离线包，双击 `index.html` 直接游玩。

## 无底河

![水深无穷的渡桥](preview/river.jpg)

| 旋梯下的漩涡 | 手机双指操作 |
| --- | --- |
| ![逆流](preview/whirlpool.jpg) | ![横屏](preview/mobile.jpg) |

## 途中

| 昨天旅社 | 暑假延长 |
| --- | --- |
| ![旅店的钟和行李](preview/walk-inn.jpg) | ![课桌与飞椅](preview/walk-grass.jpg) |
| **海底末班车** | **归航灯塔** |
| ![水母与车厢](preview/walk-train.jpg) | ![栈桥和纸船](preview/walk-pier.jpg) |


## 设计与制作

从[高小晟的梦核场景](https://www.bilibili.com/video/BV1YhCkzPENn/)中研究了水厅明暗和反射（2–6 秒）、门后的草地和斜射光（16–22 秒）、楼梯与悬浮家具（27–39 秒）。[Blender 制作演示](https://www.bilibili.com/video/BV1Nbhk6GERE/)作为建模流程参考。地图和夜花为原创。

操作参考了 [Minecraft 的触屏说明](https://www.minecraft.net/en-us/article/minecraft-controls)，把移动与转头分给左右手。水中速度和混响变化参考 [POOLS](https://store.steampowered.com/app/2663530/POOLS/)。高档位的避让玩法参考 [Escape the Backrooms](https://store.steampowered.com/app/1943950/Escape_the_Backrooms/)。音乐及音效取自已有乐曲、录音和授权素材包。

声音设计参考了 [《异形：隔离》音频团队访谈](https://archive.thesoundarchitect.com/alienisolation/) 与 [《失忆症》声音设计师访谈](https://frictionalgames.com/2010-09-making-of-amnesia-sound-designer-tapio-liukkonen/)。追击时脚步、喘息、心跳、低吼和干扰声随速度、朝向、距离及电量分别变化。33 段游戏音频取自已有录音和乐曲，来源列在 [署名页](CREDITS.md)。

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
| `src/play.js`、`src/controls.js`、`src/ui.html` | 键鼠、触控、移动、存档和拾取 |
| `src/map.js`、`src/scene.js`、`src/river.js`、`src/geometry.js` | 路线、碰撞、场景和道具 |
| `src/body.js`、`src/visitor.js`、`src/bloom.js`、`src/fear.js` | 玩家和夜花的关节动画及追逐逻辑 |
| `src/light.js`、`src/render.js`、`src/audio.js` | 着色器、反射、相机与声音 |
| [Blender 制作说明](blender/README.md) | 可编辑地图、相机和材质的生成方式 |

[1.0 版全景游戏和早期预告](https://github.com/ogy36000-svg/tidal-lost-and-found/releases/tag/v1.0.0) 保留在历史发布页。旧全景素材和相机坐标只供早期版本使用。
