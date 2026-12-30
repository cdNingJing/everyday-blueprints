# 万物图纸

首页保留四件物品。点物品进入整机视图，再切换「观察」或「拆解」。[线上图鉴](https://everyday-blueprints.netlify.app/)与本地开发版的内容可能不同。

点首页电饭煲下方的「二维工程图」，打开[本地装配动画](http://127.0.0.1:5186/rice-cooker-drawing/)。从十组散件开始播放，可暂停、横拖图面或点进度条下方的中文名称。点「内锅」后上下拖动，对比碰到感温头和贴合发热盘的两个位置。切到「完整图纸」点 1 号，比较锅盖提手在主视图、俯视图和剖视图中的轮廓。切回动画时停在离开的位置。

右上角的「工作演示」用侧面剖视、B—B 横切面和温控器内部示意串起煮饭过程。点「沸腾」再点「跳起」，比较水量、感温片与磁铁的间隙、杠杆和指示灯。两段动画各自保存当前页面内的播放位置。

![万物图纸首页](docs/gallery.png)

| 物品 | 可以试试 |
| --- | --- |
| [三阶魔方](https://everyday-blueprints.netlify.app/cube/) | 拆到棱块和角块分开，观察卡脚和中心轴架。 |
| [蓝牙鼠标](https://everyday-blueprints.netlify.app/mouse/?view=parts) | 从 24 件散件开始组装，暂停时查看编号与名称。 |
| [电饭煲](https://everyday-blueprints.netlify.app/rice-cooker/) | 从发热盘中心找出温控器，放大看底下的弹簧。 |
| [电风扇](https://everyday-blueprints.netlify.app/fan/) | 找出叶帽和网罩锁母，比较它们各自固定的零件。 |

在模型页拖动可转动视角。打开拆解后拖动进度条，暂停时点零件编号和名称查看细节。浏览器关闭 WebGL 2 时，模型页提供静态图，电饭煲二维页面仍可交互。

## 本地启动

开发环境使用 Node.js 22.23 和 pnpm 11.25。安装依赖后执行以下命令。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://127.0.0.1:5186/)。所有模型和字体随站点加载，不需要 API 密钥。

```bash
pnpm build
pnpm preview
pnpm test
```

测试会自动启动本地预览，使用已安装的 Google Chrome。设置 `CAPTURE_DIR=work/qa` 可保存截图。覆盖四件物品的中文控件、观察与拆解、零件选择、无 WebGL 的静态预览，以及电饭煲二维图的零件对应、接触顺序和触摸操作。

## 实现与扩展

- Vite 多页面构建，TypeScript、Three.js、Bootstrap 5 和 Bootstrap Icons。部署时将 `dist/` 作为站点根目录。`netlify.toml` 已设置生成命令与发布目录。
- `src/catalogue.ts` 管理物品目录和懒加载入口。首页使用本项目三维模型渲染的 WebP。运行 `pnpm previews` 重新生成封面，也可单独执行 `pnpm previews fan`。
- `models/types.ts` 定义展品接口。新模型通过 `pose(0)` 表示整机，`pose(1)` 表示展开。`src/studio.ts` 按画面投影计算边界，`src/viewer.ts` 处理相机、零件选择与进度。添加展品还需注册目录、HTML、Vite 入口和测试。
- `cube/` 和 `mouse/` 分别保留专用时间轴。魔方的 STEP 与 STL 在 `cube/models/`，可用安装了 CadQuery 的 Python 运行 `cube/tools/cubies.py` 重新生成。其它模型由代码构建，正常运行无需 Python。
- 欢迎提交结构勘误、可核对的资料或浏览器复现步骤。请同时检查桌面和窄屏界面。详见[迭代记录](docs/iterations/README.md)。

### 电饭煲二维图

- `rice-cooker-drawing/` 独立运行，不加载 Three.js。图纸以毫米为坐标单位。修改 `tools/cooker-drawing.mjs` 或 `rice-cooker-drawing/pot-geometry.ts` 后运行 `pnpm drawing` 更新[装配图 SVG](rice-cooker-drawing/assembly.svg)。
- `assembly-ink.ts` 从同一张装配图提取轮廓，`assembly-scene.ts` 在画面中定位并放大零件，`assembly-player.ts` 按明细栏编号同步播放、拖动和文字。十组零件按观察顺序组合，示意中省略了布线、连杆与部分紧固过程。
- 感温头由外弹簧支承，碰到内锅后随锅底下移，弹簧下端固定。参考[磁钢限温器安装结构](https://patents.google.com/patent/CN204445311U/en)和[中央温控器、外弹簧与铸造发热盘零件表](https://www.partstown.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=14)。装配动画只表达机械接触。进度条按装配位置划分。自动播放给每段说明约 2.7 秒，接触行程经过放大，不能据此推算真实速度或位移。
- 工作演示参考 [松下 SR-GA321 系列维修手册第 5 节](https://www.partstown.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=7) 和 [UNE Discovery 对米水变化的说明](https://www.unediscoveryvoyager.org.au/2025/07/22/the-science-of-a-rice-cooker/)。示例采用磁性限温的机械式电饭煲。外弹簧保持感温头与锅底接触，内弹簧在吸力减弱后推开磁铁。温控局部图省略辅助开关和电路，行程放大。保温阶段以指示灯表示工作模式。
- `cooking.ts` 按播放进度计算米、水和温控器的示意状态。`operation-scene.ts` 将该状态应用到三幅联动图。B—B 是本演示增设的水平剖切，省略正面开关外壳。橙色标记表示热量传递。颜色、米粒数、液位和时间仅用于对照变化，不代表实测值。
- A3 横向图幅，主图 1∶2，局部图 2∶1。制图参考 [GB/T 4457.4 图线](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=5B789BF5B537CF6F89B5D743DA71D883)、[GB/T 4458.6 剖视图](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=98FC4489987C8309C89CC2816AFFCE9C)和 [GB/T 4458.4 尺寸注法](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=08588A5F3FE19F16B9EE8D5D87E064D5)。标题栏、限位结构及明细栏已简化，尺寸与行程是教学设计值，不能作为生产依据。

## 结构依据与边界

各模型采用典型结构，尺寸、颜色、局部细节为原创示意。为了让遮挡的部件可见，图中会移开、转向或隐去部分组件。展开方向、行程与顺序服务于阅读，请勿按图拆卸实物。

- 魔方的轴架、中心组件和卡脚参考[三阶魔方结构图](https://patents.google.com/patent/CN201558522U/zh)与[同心球构形案例](https://fab.cba.mit.edu/classes/863.22/Harvard/people/Cedric-Pascal/projects/week_4_rubiks_cube.html)。径向分开会穿过限位面。
- 鼠标的单节 AA 电池和蓝牙方案参考 [Pebble M350 规格](https://support.logi.com/hc/en-001/articles/17368821485335-Pebble-M350-Technical-Specifications)，滚轮与中键参考[滚轮装置](https://patents.google.com/patent/US8248369B2/en)，光学组件参考 [ADNS-5050 装配说明](https://www.espruino.com/datasheets/ADNS5050.pdf#page=6)。省略接收器与部分紧固件。
- 传统电饭煲的发热盘、中央温控器与开关依据 [Panasonic SR-GA321 维修资料第 5 节](https://www.partstown.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=7)。省略内部连杆、布线和热熔断器。
- 台扇的网罩、锁母及轴参考[美的 MF-12FT17NB 说明书](https://www.midea.com/content/dam/midea-aem/my/fan-air-cooler-purifier/table-fans/12-table-fan-mf-12ft17nb/pdf1.pdf#page=11)与 [Bharat Skills 电工教材](https://bharatskills.gov.in/pdf/E_Books/Electrician_SEM2_TT.pdf#page=267)。扇叶展开时略转以露出锁母，省略传动箱和电路。
## 许可

本项目原创代码、模型和预览图按 [MIT](LICENSE) 开源。依赖许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。外链资料归各自作者所有。
