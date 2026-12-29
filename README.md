# 万物图纸

[打开图鉴](https://everyday-blueprints.netlify.app/) · [从拆解视图开始](https://everyday-blueprints.netlify.app/?view=parts)

六件日常物品，六个可以动手探索的问题。切换「观察」和「拆解」后，选一件物品，拖动模型调整视角，拖动进度条看零件怎样合在一起。

[![万物图纸首页，六件日常物品的整机模型](docs/gallery.png)](https://everyday-blueprints.netlify.app/)

| 物品 | 可以试试 |
| --- | --- |
| [三阶魔方](https://everyday-blueprints.netlify.app/cube/) | 拆到棱块和角块分开，观察卡脚和中心轴架。 |
| [蓝牙鼠标](https://everyday-blueprints.netlify.app/mouse/?view=parts) | 从 24 件散件开始组装，暂停时查看编号与名称。 |
| [电饭煲](https://everyday-blueprints.netlify.app/rice-cooker/) | 从发热盘中心找出温控器，放大看底下的弹簧。 |
| [电风扇](https://everyday-blueprints.netlify.app/fan/) | 找出叶帽和网罩锁母，比较它们各自固定的零件。 |
| [自行车变速器](https://everyday-blueprints.netlify.app/derailleur/) | 对比机械后拨的上下导轮和两侧导板。 |
| [电视](https://everyday-blueprints.netlify.app/television/) | 分开液晶面板、扩散板、LED 灯条，找到光源。 |

前两件保留各自的分步演示。其余四件可点击模型或带编号的零件名称，点「单独看」放大，按 Esc 取消选择。手机上可左右滑动零件列表。无 WebGL 2 时提供静态图。

目前只开放「观察」「拆解」。灰色的「运行」「推理」「创造」没有入口，也没有对应的页面。不提供跨物品关联或维修指导。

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

测试会自动启动本地预览，默认调用已安装的 Chrome，可用 `BROWSER_CHANNEL=msedge pnpm test` 切换到 Edge。设置 `CAPTURE_DIR=work/qa` 会保存浏览器截图。测试覆盖 12 条入口、禁用状态、进度条、零件选择、返回和关闭 WebGL 后的静态预览。

## 实现与扩展

- Vite 多页面构建，TypeScript、Three.js、Bootstrap 5 和 Bootstrap Icons。部署时将 `dist/` 作为站点根目录。`netlify.toml` 已设置生成命令与发布目录。
- `src/catalogue.ts` 管理物品目录和懒加载入口。首页使用本项目三维模型渲染的 WebP，无需同时创建六个 WebGL 上下文。运行 `pnpm previews` 重新生成封面，也可单独执行 `pnpm previews fan`。
- `models/types.ts` 定义展品接口。新模型通过 `pose(0)` 表示整机，`pose(1)` 表示展开。`src/studio.ts` 按画面投影计算边界，`src/viewer.ts` 处理相机、零件选择与进度。添加展品还需注册目录、HTML、Vite 入口和测试。
- `cube/` 和 `mouse/` 分别保留专用时间轴。魔方的 STEP 与 STL 在 `cube/models/`，可用安装了 CadQuery 的 Python 运行 `cube/tools/cubies.py` 重新生成。其它模型由代码构建，正常运行无需 Python。
- 欢迎提交结构勘误、可核对的资料或浏览器复现步骤。请同时检查桌面和窄屏界面。详见[迭代记录](docs/review.md)。

## 结构依据与边界

各模型采用典型结构，尺寸、颜色、局部细节为原创示意。为了让遮挡的部件可见，图中会移开、转向或隐去部分组件。展开方向、行程与顺序服务于阅读，请勿按图拆卸实物。

- 魔方的轴架、中心组件和卡脚参考[三阶魔方结构图](https://patents.google.com/patent/CN201558522U/zh)与[同心球构形案例](https://fab.cba.mit.edu/classes/863.22/Harvard/people/Cedric-Pascal/projects/week_4_rubiks_cube.html)。径向分开会穿过限位面。
- 鼠标的单节 AA 电池和蓝牙方案参考 [Pebble M350 规格](https://support.logi.com/hc/en-001/articles/17368821485335-Pebble-M350-Technical-Specifications)，滚轮与中键参考[滚轮装置](https://patents.google.com/patent/US8248369B2/en)，光学组件参考 [ADNS-5050 装配说明](https://www.espruino.com/datasheets/ADNS5050.pdf#page=6)。省略接收器与部分紧固件。
- 传统电饭煲的发热盘、中央温控器与开关依据 [Panasonic SR-GA321 维修资料第 5 节](https://www.partstown.com/modelManual/PAN-SRGA321FH_sm.pdf?v=1670975718320#page=7)。省略内部连杆、布线和热熔断器。
- 台扇的网罩、锁母及轴参考[美的 MF-12FT17NB 说明书](https://www.midea.com/content/dam/midea-aem/my/fan-air-cooler-purifier/table-fans/12-table-fan-mf-12ft17nb/pdf1.pdf#page=11)与 [Bharat Skills 电工教材](https://bharatskills.gov.in/pdf/E_Books/Electrician_SEM2_TT.pdf#page=267)。扇叶展开时略转以露出锁母，省略传动箱和电路。
- 自行车采用拉线式后拨，参考 [Park Tool 结构说明](https://www.parktool.com/en-us/blog/repair-help/how-a-rear-derailleur-works)和 [Shimano 后拨分解图](https://si.shimano.com/en/pdfs/ev/RD-R7000-SS-4339/EV-RD-R7000-SS-4339B.pdf)。导轮齿数和外形为示意，未建模整车传动系统。
- 电视采用[直下式 LED 阵列背光](https://patents.google.com/patent/US7052152B2/en)，装配位置参考 [iFixit 实物拆解](https://documents.cdn.ifixit.com/pdf/ifixit/guide_145338_en.pdf)。拆开时液晶画面熄灭，电路板翻到便于观察的一侧。

## 许可

本项目原创代码、模型和预览图按 [MIT](LICENSE) 开源。依赖许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。外链资料归各自作者所有。
