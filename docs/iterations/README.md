# 万物图纸 · 本地体验记录

只用 Google Chrome。宽屏用桌面窗口，手机用 Chrome 触摸与视口模拟。保留原始页面截图，按 Git 提交回看代码。以下均为本地运行，未更新线上版本。

## 起点 · 5b3e1b1

1. 在[目录](original/gallery.png)切换观察和拆解，分别打开六件物品。以[蓝牙鼠标的滚轮](original/mouse-2.png)作为唯一设计参照。暂停时能对着轮轴查编号，拖到下一段还能跟住同一部件。
2. [电饭煲](original/rice-cooker-parts.png)、[台扇](original/fan-detail.png)、[后拨](original/derailleur-parts.png)和[电视](original/television-parts.png)共用散开比例与图外的零件列表，难从总览追到接合处。窄屏尤其明显。原[魔方](original/cube-5.png)已有独立运动，但切换页面时读图方式有变化。

## 首轮 · 分段装配

1. 抽出鼠标的播放器、标注排布和可见表面检测。把四件物品各自的运动、取景和文字分开。电饭煲增加内锅、弹簧感温头和开关细节。台扇和后拨按相邻件的配合次序装入。电视分正反两面观察。
2. 从首页两种入口逐页打开，实拖进度、跳停点、暂停点选、单独查看、旋转缩放、复位及切换全景。[电饭煲锅底](focus/rice-cooker-3.png)可见两处接触面，[台扇锁母](focus/fan-4.png)可对照粗套筒和细轴。
3. [手机上的发热盘](focus/rice-cooker-m0.png)断行，[后拨标题](focus/derailleur-5.png)末字落单，[装好的电视](focus/television-7.png)还标出极窄的背板。转过视角再点零件会跳回默认角度。下一轮要保留观察位置，收紧标注，并让读者能重看一处配合。

## 第二轮 · 看清一件零件的去向

1. 第一遍单件回放直接复用整段镜头。[内锅刚落下](detail/early.png)，机身已淡入，观察不到压缩的最后一段。改为锁定配合件和观察方向，让全程播放也在侧面多停一会儿。对照[落下前](detail/rice-cooker-clip.png)和[落座后](detail/rice-cooker-seated.png)，能看到温控器的行程。
2. 模型和标签都可以点。点选保留旋转和缩放，单独看或看装配才重新取景。鼠标的编号直达原有单件回放。[台扇停帧](detail/fan-seated.png)能看清锁母套在粗轴上。[电视](detail/television-clip.png)以光斑示意直下式背光的扩散，亮度与时间不代表实际通电。
3. 缩短标题与停点名，优先选取当前视角看得见的配合件。[390 像素电饭煲](detail/rice-cooker-parts.png)五组编号齐全，[整机电视](detail/television-7.png)不再标注背板。320 像素视口优先保证文字不重叠。
4. Chrome 重走 12 条路径，实点单件回放并等待结束。鼠标和四件新分段的物品各自从散件实时播放至 100%，均能重新开始。还需解决目录与详情的视觉落差，以及魔方独立的读图方式。

## 第三轮 · 从目录到图纸

1. [目录初稿](studio/dark.png)去掉重复标题、卡片底和装饰阴影，把观察和拆解放到页眉。对照鼠标页，深色背景下电视支脚和导轮不易分辨。调整材质、角度并重绘预览后，比较[完整物品](studio/previous-gallery.png)与[拆解图](studio/parts.png)。
2. 29 组 Chrome 首页视口分别查看两种模式，另用触摸和键盘进入鼠标再返回。发现[短横屏遮挡](studio/focus-568-4.png)。短横屏取消固定页眉，其他窄屏预留滚动间距。复查 7 个尺寸的 42 次键盘聚焦，[电饭煲已完整可见](studio/actual-568.png)。
3. 魔方继续保留从整机转层到轴架的拆解次序，改用鼠标同款播放器和零件编号。点[上层卡脚](studio/inside.png)跟随转层，点[中心组件](studio/cube-m5.png)中的弹簧进入[剖面](studio/cube-6.png)。同一类型的重复件只标一件。检查了旋转、透视、编号回放、键盘、全屏和结束重播。
4. 六件物品各取一个代表性停点，在 320、568、768、844、900、1280 像素宽度检查，标注之间未发现重叠。还需检查手动改变视角之后拖动进度，以及在两个停点之间暂停时的取景。

## 第四轮 · 微调进度

台扇[正面放大](interaction/zoom.png)后，用方向键把进度从 57% 推到 58%，原来会[跳回侧面](interaction/reset.png)。现在[保留正面视角](interaction/hold.png)，接近下一段时逐步回到该段取景。比较相邻停点中间的截图，移入和移出的组件不再同时近乎透明。

## 第五轮 · 四件物品

1. 按最新范围移除另外两件物品、模型、构建入口和预览资源。此前的截图及资料仅用于版本对照。目录只显示四件物品及名称，取消编号、框线和未实现的模式。进入物品再切换观察与拆解，复用同一个 WebGL 画布。
2. Chrome 关闭 HTTP 缓存。依次点四件物品并返回，逐次记录合成帧。原版 49 帧里 11 帧缺少物品，能看到[空背景](interaction/empty.jpg)。首页改成静态链接和产品图，详情预加载同一件物品，首帧绘制后再撤去占位。首轮复测 44 帧均能看见物品。
3. 实测桌面和 390 像素两套完整路径、四件静态回退。仍发现[鼠标初始图](interaction/large.jpg)比实物视图大，[手机目录](interaction/mobile.png)偏上，下方空间利用不足。

## 中文按钮与电饭煲装配图

- 首页和四个展品的图标控件增加可见中文。[手机上的鼠标](drawing/controls.png)可以直接辨认播放、复位、全屏。电饭煲原模型入口保留，在[目录](flat/old-home.png)中另开二维工程图。
- [初稿](drawing/draft.png)的名称压到剖面线上。[整图](drawing/sheet.png)把名称移到轮廓外，取样圆与放大图共用取样半径。修正了[选择内锅时锅盖也着色](drawing/pan-first.png)的问题，现在[俯视图只标出外露的锅沿](drawing/pan.png)。
- [手机初稿](drawing/mobile-first.png)只能对照静态位置。去掉附加工具后直接在剖面里拖动内锅。左图和放大图共用一组位移，弹簧两端分别跟随感温头和固定支承。
- [首次联动](drawing/contact-first.png)中，关闭原图会使剖面线丢失，[窄屏文字](drawing/small-first.png)也太小。动态视图改用独立的剖面线定义，标注按实际显示比例调整。对照[提起](drawing/mobile.png)、[刚接触](drawing/contact.png)、[落座](drawing/seated.png)。
- Chrome 触摸模拟中，点接触标记旁边一度无法准确停住。现在鼠标和模拟触摸均能停在接触点，键盘仍可微调。复查了正反向拖动、切换图纸与定位十项零件。未进行学生可用性测试或真机触摸测试。

## 电饭煲 · 从散件读到整机

- 初版 `619c451` 沿用原装配图的十个编号，用[散件](assembly/first.png)代替只有内锅能活动的开场。试播时[切换组件](assembly/change.png)太淡，[标题压住锅底](assembly/labels.png)。先校正图形的缩放中心和开关位置，错开两组线稿的进出时间。复查时发现收尾的[两组图形仍会重叠](assembly/overlap.png)。
- 修订 `6820760` 补上[独立弹簧](assembly/loose.png)背面的线。用[环形发热盘](assembly/ring.png)解释为何剖面看起来像两块。比较[刚碰到感温头](assembly/contact.png)和[落在发热盘上](assembly/seated.png)，主图和放大图同步。收尾沿[两个 A 之间的线](assembly/cut.png)说明剖切，已有的轮廓让出空间，再补正面图。对照[桌面](assembly/complete.png)和[竖屏](assembly/phone.png)中的侧把手，能在剖视图里找到固定螺钉。原图未改，点[1 号提手](assembly/grip.png)仍能跨图追踪。
- 再次完整播放时，内锅初次接触的说明只显示约 0.7 秒。改为每段约 2.7 秒，手动拖动仍按装配位置计算。在[第一次接触时暂停](assembly/pause.png)，可以读完再继续。Chrome 触摸模拟中连续拖动后立即点播放曾丢失一次点击，现按触点抬起位置处理，再过滤重复点击。
- 验证走首页「二维工程图」。在 Chrome 桌面和模拟触屏上检查播放、暂停、续播、重播、进度拖动、提放内锅、切换图纸、缩放及十项序号联动。按 SVG 实际显示位置核对刚接触、压缩中和落座三处的间隙及弹簧端点。未做学生试用或手机真机验证。装配次序与放大行程用于观察，不作为实物装拆规程。

## 装配动画 · 播放和拖动

- 基线 `33b806e` 的播放器每次都从滑杆读取按 0.1 取整的位置，慢动作容易停在同一格。改由经过时间直接驱动图形，滑杆保留连续进度，方向键仍按 0.1 微调。跳过静止零件的重复写入。
- 在 1440 × 940 的 Chrome 窗口，按动画回调读取同一剖视图的 SVG 变换。进度 90 至 93.9 之间，修改前 157 次采样有 39 次位置变化，修改后 157 次采样有 156 次变化。这个计数衡量位置是否连续，不能当作屏幕帧率。
- 约 64% 处，内锅在两段运动之间停下，画面同时缩放，导致锅底短暂向上退。改成[连续下落](assembly/descent.png)。保留自动播放时的接触说明，手动提放时直接过渡到[弹簧压缩](assembly/compress-mobile.png)。
- 放大图首次出现时，圆形裁切引入了额外停顿。改用画在底层的圆孔遮罩。Chrome 启动后等 1.1 秒，从 33% 开始观察约 0.9 秒，最大回调间隔从约 167 毫秒降到 18 毫秒。浏览器刚启动就播放时，仍可能受首次绘制影响。
- Chrome 桌面和模拟触屏复验了播放、暂停、重播、正反拖动和切换图纸。增加了滑杆小数位置、内锅下落方向、触摸越过接触点和方向键微调的自动检查。

## 电饭煲 · 工作演示

- `2226b95` 在「完整图纸」旁加入「工作演示」。原图 A—A 剖面展示锅底接触，新增 B—B 水平剖切展示米粒之间的水。温控器和按键使用独立的局部原理图。三幅图共用同一进度。
- Chrome 初次从头播放时，[米粒排得过于整齐](operation/initial.png)，开始几秒看不出热量从哪里来。[窄屏标题占两行](operation/initial-phone.png)，图面空间有限。修订后按键在播放伊始就开始运动，采用不规则米粒轮廓，用[橙色标记](operation/heat.png)表示由发热盘传向内锅的热量。手机标题与三个入口并排，标注移到轮廓之外。
- 对照[沸腾](operation/boil.png)、[吸水](operation/absorb.png)、[按键弹起](operation/release.png)和[保温](operation/warm.png)。保留弹簧托住感温头的位置，温控器内部的磁铁和推杆随杠杆移动。保温时用灯光表示工作模式，省略具体供电线路。
- 通过 Chrome 桌面与模拟触屏验证。检查六个阶段、双向拖动、暂停续播、重播、模式间进度恢复，以及横竖屏布局。测试读取实际图形位置，核对沸腾时磁铁仍吸合，切换保温后磁铁分开、按键复位，感温头高度保持不变。未用实物标定时间、温度或米水比例。

## 全站二维图纸 · 从魔方开始

### 实际入口与第一轮

- `f67c68d` 的[旧首页](flat/old-home.png)使用立体渲染封面。[旧魔方](flat/old-cube.png)从整机开始，观察轴架要先进入拆解。电饭煲的二维图纸还需要通过单独的文字链接打开。
- `c354e67` 将首页四件物品统一为二维图纸入口，移除三维场景、首屏海报、模型文件及对应依赖。电饭煲沿用原有的[工作演示](flat/drawing-operation-38.png)。鼠标的[多视图](flat/mouse-sheet-full-mobile.png)和[光学位移演示](flat/mouse-operation62.png)共用同一组部件。风扇把[侧剖面与正面](flat/fan-sheet-full-mobile.png)并列，观察[扇叶转动和进出风](flat/fan-operation50.png)。
- 在 Chrome 拖动时，[散件状态](flat/cube-390-motion0.png)的文字压到角块上。[转过半程](flat/cube-390-operation24.png)时，顶角遮住读数。旋转层投影最宽的位置在中途，按静止外框布置标注时没有预留这部分空间。[手机首页](flat/home-390-home.png)中，封面自带的留白也把物品缩得过小。

### 根据实际画面调整

- [首页](identity/before.png)与[窄屏目录](flat/gallery-mobile.png)分别控制插图的显示比例。魔方把转角移到旋转范围外，标记线跟着蓝白棱块走。对照[桌面半程](flat/cube-half-1280.png)和[窄屏半程](flat/cube-half-390.png)，两幅图都能追踪到圆点。
- [装配过程](flat/cube-motion-middle-mobile.png)突出当前零件的引线和名称，时间轴在零件开始移动时标记对应阶段。[完整图纸](flat/cube-sheet-full.png)为同一类部件标注整机数量。窄屏标注移出轮廓，隔离原有局部图的字号规则，点选[弹簧](flat/cube-spring-390.png)能看到剖面内的四处对应位置。
- Chrome 关闭 WebGL 后从首页进入四个物品。覆盖桌面、模拟触屏和横竖屏切换。播放到结尾并重播三件新图纸的六段动画，逐项选中 7、24、9 类零件。复验电饭煲装配和温控。魔方额外核对镜头内装配的先后、45° 红蓝投影等宽、90° 对齐、下两排固定以及反向复位。
- 本轮没有实机手机和实物标定。魔方分离路径仅帮助识别零件，切面沿中间层，八个角块都在切面之外。鼠标省略通信时序，台扇省略摇头减速机构，气流示意不表示测量数据。

## 三叶台扇 · 从产品外形到传动机构

- `c71e0b5` 的[早期图纸](fan/original.png)展示四片叶和调速旋钮，机头被当作一组，后网罩与叶轮各自怎样固定不易看清。此次转用美的 MF-12FT17NB 的[公开规格](https://www.midea.com/my/domestic-appliances/fan/midea-table-fan-mf-12ft17nb.mf-12ft17nb)与[中文说明书](https://www.midea.com/content/dam/midea-aem/my/fan-air-cooler-purifier/table-fans/12-table-fan-mf-12ft17nb/pdf1.pdf#page=11)作为外形和装配依据。
- `fc15aab` 引入三叶、四个按键、双锁母与机械摇头。Chrome 初看[透视散件](fan/exploded-first.png)时，底座侧壁没有闭合，叶轮引线指向空白。改用投影轮廓的左右极点连接底座上下缘。[第一幅俯视图](fan/first-plan.png)的机壳端面压成直线，改为单独描绘顶部可见轮廓。窄屏的[摇头机构标题](fan/first-linkage.png)也曾碰到齿轮。
- 修订后对照[散件](fan/loose.png)、[叶轮入轴](fan/wheel.png)与[整机](fan/fitted.png)。装配中段在空白区域放大配合关系，[窄屏](fan/mobile.png)把它放在整机下方。完整图纸内点选[转轴与横销](fan/pin.png)，对照转轴和固定套筒之间的间隙。可独立查看[总装配图 SVG](fan/assembly.svg)与[窄屏图纸](fan/sheet-phone.png)。
- 运行时比对[整机与连杆](fan/running.png)和[窄屏摆动位置](fan/swing.png)。调整标注后，连杆支点、抽钮与转动的机头能同时看清。Chrome 桌面和模拟触屏复验了播放、暂停、拖动、重播与视图切换。桌面自动检查 17 个零件、三片叶的实际轮廓、网罩合拢、转动和停转、支座位置及连杆长度。
- 未取得原厂制造图，尺寸、内部零件轮廓和减速机构为教学复原。未做实物拆测、气动仿真或真机手机测试。详见[技术说明](../../README.md)。

## 鹤望兰标志与首页分隔线

- [原首页](identity/before.png)有四件物品。第五个案例沿用所提供的鹤望兰动画。把[完整标志和简化版放在两种底色上对照](identity/icons.png)，每行左侧是简化版。16 像素时省去细蕊和瓣内刻线，保留蓝色苞片和上方三片亮瓣。
- [桌面首页](identity/gallery.png)分两排展示五个案例。[手机竖屏](identity/gallery-mobile.png)的第五个案例独占一行。分隔线只在首页案例之间出现。[横屏初版](identity/initial-landscape.png)沿用竖屏的三排，最后一项需要滚动。改用[两排布局](identity/landscape.png)后，740 × 360 下可同时看到五个入口。
- 原动画的 SVG 类名与 Bootstrap 高亮样式冲突，改用独立类名后背景恢复。Chrome 对照[线稿](identity/logo-sketch.png)和[完成稿](identity/logo-complete.png)，在四种配色、两种背景下，分别比较原文件和接入版在 0%、8.6%、40%、56%、71%、85%、92%、100% 的可见 SVG 元素与样式，64 组一致。
- Chrome 在 12 种视口下检查首页，使用桌面和模拟触屏检查五个入口、浏览器图标及播放控件。未使用实体手机。

## 先看完整图纸

- [首页](sheet-first/gallery.png)把鹤望兰放到第一位，[竖屏](sheet-first/gallery-mobile.png)第一行只放鹤望兰。四件物品都先打开「完整图纸」，再按「装配动画」「工作演示」排列。电饭煲在第一次进入动画时才初始化播放器。
- [鼠标的原图](sheet-first/mouse-first-1320.png)能看到内部和底面，但要从下拉列表逐个定位传感器和透镜。沿用[台扇图纸](sheet-first/fan-sheet-full.png)的引线和编号，在[新图](sheet-first/mouse-sheet-full.png)上点 5 号传感器或 12 号透镜就能定位。窄屏给这两个零件保留数字，[选中后显示名称](sheet-first/optics-390.png)。
- [鹤望兰](sheet-first/logo-complete.png)切换为浅色起始。原版在[上色](sheet-first/850.png)时反复创建辅助圆、轮廓、渐变节点。Chrome 里分别隐藏三层，隐藏虚线辅助圆时帧间隔明显缩短。先复用节点，再让三个 SVG 图层各自在可见区域合成，保留辅助线淡出的过程。
- 本机 Chrome，1440 × 900，关闭 WebGL。记录 70% 至结束的 requestAnimationFrame 回调间隔。两次普通速度的均值从 48.1 和 44.3 毫秒降至 16.7 和 16.7 毫秒。首次全程播放在线稿阶段遇到一次 167 毫秒的间隔，接下来两次从头播放均未超过 19 毫秒。结果只代表当次环境。
- 对照原文件，四种配色、两种背景各取 15 个进度点，含倒拖。忽略图层容器后，绘制路径和颜色一致。Chrome 桌面与模拟触屏验证五个入口、切换和回放，未做实体手机测试。

## 魔方轴测图与按键接合处

- [原图](cube-axon/before.png)里的正视图看不到块的深度，中间层剖面也切不到角块。[第一次轴测图](cube-axon/first.png)增加了两种卡脚，但方向和颜色太接近。[调整后](cube-axon/cube-sheet-full.png)从不同方向看蓝白棱块和带红面的角块，点编号可在整机上定位同类块。点 [5 号中心盖](cube-axon/cube-sheet-clip.png)，右上角换成卡扣、凹槽及螺钉的装配剖面。
- [第一版装配](cube-axon/first-motion.png)的轴测图提前露出了螺钉，散开的方块也没有卡脚。[修正后](cube-axon/cube-motion-start.png)空心轴孔、螺钉头和中心盖按先后出现，卡脚朝向轴心。整机和[新首页](cube-axon/gallery.png)共用同一套 SVG 投影。
- [窄屏四向剖面](cube-axon/small-washer.png)里，垫片只有两个小点。先放大一根轴，依次看[垫片的孔](cube-axon/motion35.png)、[卡扣内弯](cube-axon/motion57.png)和[扣入凹槽](cube-axon/motion60.png)。试播时看到[其余三组过早出现，被画面裁切](cube-axon/cropped.png)。改为退回全图后再显示[中间层](cube-axon/motion72.png)，最后[角块入位](cube-axon/motion100.png)。
- [原鼠标](sheet-first/mouse-sheet-full.png)的键板和微动分在两幅俯视图里，看不清它们在哪儿接触。补画[左键剖面](cube-axon/mouse-sheet-button.png)。在手机布局点 22 号或 7 号，观察[压下](cube-axon/mouse-sheet-button-mobile.png)和[回弹](cube-axon/up22.png)。引线绕开电池和底部铭牌。
- Chrome 关闭 WebGL。通过首页进入，复查装配、倒拖和选件。390 × 844 模拟触屏全程播放两段魔方动画，对照[转过一半](cube-axon/operation24.png)和[转到正面](cube-axon/operation49.png)的蓝白棱块。另查 320 像素窄屏、568 × 320 横屏和桌面。没有实机拆测、实体手机或学生试用记录。

## 图纸连续阅读 · e964e5b

- [分开显示的试版](scroll-paper/switch.png)把外形与内部拆开了，但每次对照都要换页。把外观、零件和接合详图放入同一滚动区域。进入时能看到[鼠标外观和下一张图的开头](scroll-paper/mouse-exterior-1366.png)。[魔方三视图](scroll-paper/cube-exterior-1366.png)与[窄屏零件图](scroll-paper/cube-parts-390.png)也可上下连续读。
- 从[当时的首页](scroll-paper/gallery.png)进入，用 Chrome 试了滚轮、触摸滑动、点选、缩放和模式切换。首版在滚动惯性尚未结束时测位置会出现误差，改为等滚动停止再比较。返回图纸时仍能找到刚才观察的零件。
- [鼠标零件图](scroll-paper/mouse-parts-1366.png)和[合盖](scroll-paper/mouse-motion87-1366.png)仍沿用通用示意。电池横置，按键和掌托分离，且[转场](scroll-paper/mouse-motion78-1366.png)有两个重叠的轮廓。下一步需要找同一款实物的外观和拆解照片校对。

## 从实物核对蓝牙鼠标

- 对照 [Logitech 初代 Pebble M350 规格](https://support.logi.com/hc/en-001/articles/17368821485335-Pebble-M350-Technical-Specifications)、[iFixit 步骤照片](https://www.ifixit.com/Guide/How+to+Repair+the+Buttons+on+a+Logitech+Pebble+Mouse/161026)、[滚轮取出后的主板](https://junkya-tkg-a.com/logicool-pebble-m350/)和[底面实拍](https://shixinote.com/logitech-pebble-m350/)。只把照片用于核对，页面由项目内 SVG 绘制。
- [旧零件图](scroll-paper/mouse-parts-1366.png)把按键和掌托分成了三件。现在从[首页](pebble/gallery.png)到[外观三视图](pebble/mouse-exterior-1366.png)都能跟着中缝看出上盖的形状。[零件图](pebble/mouse-parts-1366.png)把上盖和内盖按相同朝向并排，便于对照三处吸合位置、压柱、开孔及斜放的电池。主板露出滚轮下的通孔，红边排线通向小板。
- [窄屏试按](pebble/mouse-detail-390.png)可见黄色按钮下移。[接合详图](pebble/mouse-joints-1366.png)放大了轮轴两端和内盖螺钉的配合。电池剖面按长轴展开，左边是正极。[工作演示](pebble/mouse-operation82-1366.png)改用底视图，光窗与内部俯视图左右相反。局部截面、光路、行程和走线为原理示意，照片没有提供制造尺寸。
- [第一次试装](pebble/crossing.png)内盖遮住了待装的电池，上盖也没有出现在开场。改为[五组散件](pebble/mouse-motion0-1366.png)，内盖与电池[错开移动](pebble/mouse-motion67-1366.png)。原来的淡出在[转场中途](pebble/fade.png)丢失上盖，改成将同一轮廓[转到斜视角](pebble/mouse-motion82-1366.png)，再对照[两个按钮的位置](pebble/mouse-motion87-390.png)合盖。原先在 97% 能看见[滚轮重影](pebble/wheel-before.png)，按滚轮圆周和盖板平面的交点绘制后，[只露出相应圆弧](pebble/mouse-motion97-1366.png)。
- 本地 Google Chrome 检查 1366、1024、568、390 和 320 像素宽度。装配与工作演示从首页进入并分别连续播放到 100%。另跑 `pnpm build` 和 `pnpm test`，覆盖 24 个编号、按压回弹、内盖先于电池就位、上盖整体落下、反向拖动以及返回图纸的位置。窄屏为 Chrome 模拟，未测实体手机。

## 电热水壶 · 757b069

- 用每天反复发生的烧水场景筛选物品。[英国 Tameside 资料](https://www.tameside.gov.uk/energyefficiency/top-tips-june-dont-fill-the-kettle-too-full)作为使用频次参考，未把当地数据外推成中国家庭排名。
- 从[目录](kettle/gallery.png)进入[三视图](kettle/exterior.png)，向下看[零件](kettle/parts.png)。装配时第一版壶身提前移到了底盖上方，和散件发生交叠。延后横移后，[拨杆与底盖可以分辨](kettle/assembly.png)。
- [初版跳断](kettle/early-contact.png)推杆够不到触片，触片还穿出了外壳。按触片支点调整推杆长度和角度，核对[蒸汽送达](kettle/steam.png)与[触点分开](kettle/cutoff.png)。蒸汽开关在壶底内部，供电座独立。放大的开关省略了中间摇架，详见根目录资料说明。
- Chrome 从首页连续播放装配与工作演示至结束。检查 320、390、568、1024、1366 像素宽度。构建和全套回归通过，包括反拖时的加热、蒸汽和触点状态。

## 单门直冷冰箱

- [Energy Saving Trust](https://energysavingtrust.org.uk/advice/home-appliances/?language=en) 将冷藏设备列为全天通电的家电。这里区分持续通电与压缩机按温控启停。从[首页](fridge/gallery.png)进[图纸](fridge/exterior.png)，三视图关门，轴测图开门。[两幅零件图](fridge/parts.png)可以同时找到 5 号蒸发器。装配的[散件图](fridge/assembly.png)按正反两面组织。
- [初版工作演示](fridge/early.png)冷凝管入口有折返，圆点位置也无法单独说明相变。调整入口并加上圆点处的状态示意，比较[冷凝后](fridge/liquid.png)和[蒸发中](fridge/evaporator.png)。箱体侧剖的箭头表示热量方向，管路图的圆点表示制冷剂。
- Chrome 从目录进入，检查 320、390、568、1024、1366 像素，实际播放两段动画到结束。构建和全套回归通过，另验六段管路首尾相接、拖动可逆。图示不表示所有机型的实际管线走向。

## 电热水壶 · 实物参照与轴测重绘

- [旧零件图](kettle/parts.png)把发热管画成两个截面，难以看出它怎样贴在底板上。对照[两款壶底实拍](https://shumphries.ca/blog/2023/10/18/electric-kettle)，重绘[外观](kettle-metal/exterior.png)与[轴测散件](kettle-metal/parts.png)。继续向下看[壶底接合详图](kettle-metal/joints.png)，能在原位置找到发热管开口、耦合器和开关。右图保持手柄朝下，方便比较。
- 点选 8 号时，[统一填色](kettle-metal/flat-highlight.png)会抹掉接触面深度。水壶改用[保留明暗的色调高亮](kettle-metal/picked.png)，感温片冲切轮廓和螺钉仍清楚可见。
- 第一版轴测装配[底座越出纸面](kettle-metal/clipped.png)，改为[两组对齐后合拢](kettle-metal/assembly.png)。[导汽管就位](kettle-metal/tube.png)时局部剖开壶壁，合盖后恢复。窄屏再缩小最终倍率，为[供电座线尾](kettle-metal/seat-mobile.png)留出空间。
- [旧演示](kettle/steam.png)里气泡均匀铺开，粗虚线遮住导汽管。现在[气泡从底板上方升起](kettle-metal/boil.png)，用细线表示不可见的水蒸气，壶嘴外表示凝结的雾滴。对照[开关跳断](kettle-metal/trip.png)看推杆与两颗触点。原理剖面简化了中间联动，间隙和瞬时动作放大。
- 本地 Chrome 检查 320、390、568、1024、1366 像素宽度，[窄屏上下排布](kettle-metal/boil-mobile.png)。分别扫描 101 个装配进度检查裁切，从首页进入并连续播放两段动画到结束。构建和全站回归通过，新增壶底标注联动、装配边界、反拖后水面气泡和雾滴复现检查。窄屏使用 Chrome 模拟，未测实体手机。
