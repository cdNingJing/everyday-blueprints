# 万物图纸 · Everyday Blueprints

[在线打开图鉴](https://blueprints.thinkshift.cn/) · [备用地址](https://everyday-blueprints.netlify.app/) · [结构依据与边界](#结构依据与边界)

万物图纸是一本可以动手探索的二维工程图鉴。点选零件，看它装在哪里。拖动时间轴，把装配和运转过程停在你想看清的那一刻。

[![万物图纸首页，鹤望兰标志与六件日常物品](docs/gallery.png)](https://blueprints.thinkshift.cn/)

## 水开了，开关怎么知道？

打开[电热水壶](https://blueprints.thinkshift.cn/)，在「完整图纸」里向下滑，找到 5 号导汽管。它从水面上方一直通到壶底。切到「工作演示」，慢慢拖过「蒸汽」和「跳断」，看双金属片翻弯时，两颗触点怎样分开。

| 壶底接合详图 | 蒸汽开关跳断 |
| --- | --- |
| [![壶底仰视与温控器放大图](docs/iterations/kettle-metal/joints.png)](docs/iterations/kettle-metal/joints.png) | [![水壶纵剖与触点分开的瞬间](docs/iterations/kettle-metal/trip.png)](docs/iterations/kettle-metal/trip.png) |

## 从任意一件物品开始

| 在线图纸 | 可以试试 |
| --- | --- |
| [三阶魔方](https://blueprints.thinkshift.cn/cube/) | 转动上层，对照俯视图和轴测图，跟着圆点找同一块蓝白棱块。 |
| [蓝牙鼠标](https://blueprints.thinkshift.cn/mouse/) | 点 22 号左键区，找出它下方的 7 号微动开关。 |
| [电饭煲](https://blueprints.thinkshift.cn/rice-cooker-drawing/) | 上下拖动内锅，看锅底怎样压住感温头。 |
| [电风扇](https://blueprints.thinkshift.cn/fan/) | 沿着偏心销看连杆，观察扇头如何左右摆动。 |
| [电热水壶](https://blueprints.thinkshift.cn/kettle/) | 对照零件图和纵剖图，找出同一根发热管的两个截面。 |
| [电冰箱](https://blueprints.thinkshift.cn/fridge/) | 在两幅图里找同一块 5 号冷板，再沿着管路看制冷剂如何变化。 |

[鹤望兰标志](https://blueprints.thinkshift.cn/logo/)也可以拖动播放，看看几条弧线怎样合成一片花瓣。

## 本地启动

开发环境使用 Node.js 22.23 和 pnpm 11.25。安装依赖后执行以下命令。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://127.0.0.1:5186/)。图形与图标随站点加载，不需要 API 密钥。

```bash
pnpm build
pnpm preview
pnpm test
```

测试会在构建后启动本地预览，使用已安装的 Google Chrome，禁用 WebGL。运行 `CAPTURE_DIR=work/qa pnpm test` 可保存截图。覆盖桌面和模拟触屏、中文控件、进度拖动、暂停续播、视图切换、零件选取和缩放。另有魔方装配次序、中心盖扣合、转层投影、鼠标按键行程及电饭煲剖面联动检查。

## 实现与扩展

- Vite 多页面构建，TypeScript、SVG、Bootstrap 5 和 Bootstrap Icons。入口见 `index.html` 和 `vite.config.mjs`。构建目录为 `dist/`。旧地址 `/rice-cooker/` 直接跳转到 `/rice-cooker-drawing/`。
- `src/reader.html` 和 `src/plate.ts` 复用电饭煲图纸的界面与缩放逻辑。每件物品的 `plate.ts` 给出零件名称、图纸说明、每段字幕和停点。SVG 设置横向或竖向排版，按进度直接计算图元位置，正拖和倒拖在相同进度下得到同一画面。
- `cube/axon.ts` 用 SVG 平行投影绘制 26 个块的可见面，按深度排序。`cube/sheet.ts` 分开绘制外观与零件两页。`src/sheet-scroll.ts` 让魔方和鼠标在同一滚动区域展示多页 SVG，按零件编号联动高亮，切换模式后恢复阅读位置。`cube/mechanism.ts` 为装配和局部放大共用一套剖面轮廓。更新轴测图后可运行 `node tools/cube-cover.mjs` 生成首页封面。电风扇的封面在 `fan/cover.svg`。
- `logo/artwork.js` 沿用所提供的 `everyday-blueprints-logo-motion-15s.html` 的轮廓、配色和绘制顺序。运行 `node tools/logo.mjs` 从香槟珠光的浅色背景完成帧生成 `public/mark.svg`，用于首页页眉和封面。标签页使用单独简化的 `public/favicon.svg`。运行站点无需原始 HTML 文件。
- `cube/turn.ts` 用同一角度驱动俯视图和轴测图。只有上层九个块随角度改变朝向，中心块原地转动。黑白圆点标在同一个蓝白棱块上。全程使用 SVG，无需 WebGL。
- `mouse/cover.svg` 保存鼠标零件的俯视图元。上盖透视、内盖、底壳、主板均以按键端朝上。编号 22 和 23 是同一片磁吸上盖的两个按压区。零件图、接合图及按压剖面见 `mouse/parts-sheet.ts`、`mouse/plate.ts`。切到工作演示，底视图里的光窗左右反转。
- `mouse/outline.ts` 和 `mouse/closure.ts` 共用平行投影，利用滚轮圆周与倾斜上盖的交点确定露出部分。改动轮廓后执行 `node tools/mouse-cover.mjs` 更新首页的 `mouse/exterior.svg`。
- 图纸选取典型结构。装配时为方便看清配合关系，放大间隙并分组移动，有些路径会穿过实际限位面。动画时间、装配次序、尺寸和运动范围用于教学示意。请在屏幕上观察，勿照图拆装电器。
- 修改图纸后请检查桌面和窄屏。详见[迭代记录](docs/iterations/README.md)。

### 电饭煲二维图

- `rice-cooker-drawing/` 保留独立的装配图和工作演示。图纸以毫米为坐标单位。修改 `tools/cooker-drawing.mjs` 或 `rice-cooker-drawing/pot-geometry.ts` 后运行 `pnpm drawing` 更新[装配图 SVG](rice-cooker-drawing/assembly.svg)。
- `assembly-ink.ts` 从同一张装配图提取轮廓，`assembly-scene.ts` 在画面中定位并放大零件，`assembly-player.ts` 按明细栏编号同步播放、拖动和文字。十组零件按观察顺序组合，示意中省略了布线、连杆与部分紧固过程。
- 感温头由外弹簧支承，碰到内锅后随锅底下移，弹簧下端固定。参考[磁钢限温器安装结构](https://patents.google.com/patent/CN204445311U/en)和[中央温控器、外弹簧与铸造发热盘零件表](https://www.partstown.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=14)。装配动画只表达机械接触。进度条按装配位置划分。自动播放给每段说明约 2.7 秒，接触行程经过放大，不能据此推算真实速度或位移。
- 工作演示参考 [松下 SR-GA321 系列维修手册第 5 节](https://www.partstown.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=7) 和 [UNE Discovery 对米水变化的说明](https://www.unediscoveryvoyager.org.au/2025/07/22/the-science-of-a-rice-cooker/)。示例采用磁性限温的机械式电饭煲。外弹簧保持感温头与锅底接触，内弹簧在吸力减弱后推开磁铁。温控局部图省略辅助开关和电路，行程放大。保温阶段以指示灯表示工作模式。
- `cooking.ts` 按播放进度计算米、水和温控器的示意状态。`operation-scene.ts` 将该状态应用到三幅联动图。B—B 是本演示增设的水平剖切，省略正面开关外壳。橙色标记表示热量传递。颜色、米粒数、液位和时间仅用于对照变化，不代表实测值。
- A3 横向图幅，主图 1∶2，局部图 2∶1。制图参考 [GB/T 4457.4 图线](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=5B789BF5B537CF6F89B5D743DA71D883)、[GB/T 4458.6 剖视图](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=98FC4489987C8309C89CC2816AFFCE9C)和 [GB/T 4458.4 尺寸注法](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=08588A5F3FE19F16B9EE8D5D87E064D5)。标题栏、限位结构及明细栏已简化，尺寸与行程是教学设计值，不能作为生产依据。

### 台扇二维透视与剖面

- [美的 MF-12FT17NB 规格及外形](https://www.midea.com/my/domestic-appliances/fan/midea-table-fan-mf-12ft17nb.mf-12ft17nb)与[中文说明书第 11–12 页](https://www.midea.com/content/dam/midea-aem/my/fan-air-cooler-purifier/table-fans/12-table-fan-mf-12ft17nb/pdf1.pdf#page=11)给出了 12 英寸、三片叶、三档的台扇，图示前后网罩、两种锁母、机头抽钮和按键。装配时将支柱、底座和机头分开以便观察。
- `fan/projection.ts` 把沿轴深度和横向距离投到二维纸面。竖线保持竖直，水平方向有两个消失点。`fan/product.ts` 组合网罩、扭曲叶片、轴、壳体、支架与底座。装配时轴端剖面特意放大零件间距。首页封面采用装配完成的正视图。
- `fan/sheet.ts` 组合正视图、纵剖视图、俯视图和轴端局部放大图。轮廓尺寸、轴承间隙和内部位置均为教学复原。⌀340、465、258 分别表示图中网罩的参考直径、整机参考高度和底座参考深度，单位为毫米。未取得原厂加工图、实测尺寸、公差或零件明细。
- 电机剖面参考[电机轴承与转轴布置](https://patents.google.com/patent/CN201947099U/zh)。摇头采用[机械摇头机构背景图](https://patents.google.com/patent/CN2340956Y/zh)所述的一类偏心销、连杆结构。`fan/operation.ts` 以支点和连杆固定端为约束求解机头角度。图中只显示减速输出端，省略前级传动和电路。内部结构、叶片旋向、齿数、摆角与减速比未经该型号实机核定。为同时看清快慢运动，叶轮和摇头分别使用示意时间尺度，气流线只表示流向和相对变化。

## 结构依据与边界

各模型采用典型结构，尺寸、颜色、局部细节为原创示意。为了让遮挡的部件可见，图中会移开、转向或隐去部分组件。展开方向、行程与顺序服务于阅读，请勿按图拆卸实物。

- 魔方的轴架、中心组件和卡脚参考[三阶魔方结构图](https://patents.google.com/patent/CN201558522U/zh)与[同心球构形案例](https://fab.cba.mit.edu/classes/863.22/Harvard/people/Cedric-Pascal/projects/week_4_rubiks_cube.html)。中心盖凸缘与凹槽参考[卡装结构图 3](https://patents.google.com/patent/CN201815098U/zh)。螺钉、垫片和弹簧采用[传统中心轴的说明](https://patents.google.com/patent/CN205948344U/zh)中描述的单调节结构。弹性变形量、卡脚轮廓和装配路径经过简化。穿过轴架的中间层剖面只切到四组侧向中心组件和四个棱块。整机共有六个中心块、十二个棱块和八个角块。
- 鼠标以初代 Logitech Pebble M350 为参考。[罗技规格](https://support.logi.com/hc/en-001/articles/17368821485335-Pebble-M350-Technical-Specifications)用于核对单节 AA 供电、滚轮、蓝牙及接收器。[iFixit 拆解步骤 1 至 4、6](https://www.ifixit.com/Guide/How+to+Repair+the+Buttons+on+a+Logitech+Pebble+Mouse/161026)展示磁吸上盖、内盖固定螺钉、电池槽、收纳位和微动开关。
- [主板和滚轮分离照片](https://junkya-tkg-a.com/logicool-pebble-m350/)用于核对板形、轮下开口、排线、轮轴两端和螺位。[鼠标底面照片](https://shixinote.com/logitech-pebble-m350/)用于核对光窗、滑动开关、圆键和弧形脚贴。
- 图纸是根据照片绘制的教学示意。24 个编号包含组件与按键区。尺寸、走线、焊盘、吸合座剖面及按压行程经过简化，不用于加工。光路参考 [ADNS-5050 的典型装配图](https://www.espruino.com/datasheets/ADNS5050.pdf#page=6)，按键参考[压柱和开关的配合图 2 至 3A](https://patents.justia.com/patent/6933925)。未据此推定 M350 的传感器型号、芯片功能或微动内部结构。
- 电热水壶选用机械式蒸汽温控结构。外观构件参考[飞利浦 HD9350 产品说明](https://www.documents.philips.com/assets/20211218/48aa2c4288414487b18aae0201424e3c.pdf)。[英国皇家工程院图解](https://www.ingenia.org.uk/media/jvvnhfop/ingenia-80-sept-19-single-page.pdf#page=46)、[导汽管方案](https://patents.google.com/patent/CN204600183U/en)和[双金属片开关结构](https://patents.google.com/patent/CN104238589A/zh)用于核对蒸汽路径和跳断动作。简化了摇架、锁止机构和独立防干烧保护，未按某个型号测绘。仅作虚拟观察。
- 水壶的[壶底拆解照片](https://shumphries.ca/blog/2023/10/18/electric-kettle)用于核对发热管两端、壶底耦合口与靠手柄的感温片。[导汽管实物，第 15 页](https://workstory.s3.amazonaws.com/assets/1092469/Kettle_Manufacturing_Case_Study_.pdf#page=15)用于核对管口位置。`kettle/cover.svg` 与 `kettle/solid.ts` 共用外壳投影，`kettle/underside.ts` 另绘仰视图。装配时临时剖开壶壁，工作演示放大了触点行程。`kettle/water.ts` 用同一进度驱动气泡、水面、凝结的雾滴和蒸汽迹线。水蒸气本身不可见，参见[英国气象局的凝结说明](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/clouds)。画面用于表示过程先后，未模拟实际流场、温度或时间。
- 电冰箱采用单门直冷、后背外置冷凝器的典型布局。箱内构件参考[东芝单门冰箱说明书](https://www.toshiba-lifestyle.com/content/dam/toshiba-aem/hk/category-page/refrigerator/1-door-refrigerator/gr-h713/download-cn/GR-H713%E8%AA%AA%E6%98%8E%E6%9B%B8%20%E8%8B%B1%E6%96%87%E7%89%88.pdf#page=3)。制冷回路参考[五邑大学制冷教学资料，第 38 页](https://www.wyu.edu.cn/__local/0/4F/38/951F52E12DD7D13CAA0458AC642_74F7E6C9_2C12EF.pdf#page=38)。前后两幅图共享同一蒸发器。制冷剂状态图仅定性表示相变，圆点速度、管径、长度和气液比例均未按实测值绘制。图中不含风冷或双循环机型的风道。
- 传统电饭煲的发热盘、中央温控器与开关依据 [Panasonic SR-GA321 维修资料第 5 节](https://www.partstown.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=7)。省略内部连杆、布线和热熔断器。
- 台扇资料及边界见上节。更多常见部件示意见 [Bharat Skills 电工教材](https://bharatskills.gov.in/pdf/E_Books/Electrician_SEM2_TT.pdf#page=267)。
## 许可

本项目原创代码、图纸和预览图按 [MIT](LICENSE) 开源。依赖许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。外链资料归各自作者所有。
