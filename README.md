# SpinLab

浏览器内运行的乒乓球旋转训练原型，包含旋转判断、接球挑战和击球实验室。Three.js 场景使用米制球台、球拍和本地程序生成的对手人物及动作。WebGL 创建失败时改用 Canvas 2D 兼容画面。Three.js 0.160.0 和 MIT 许可证保存在 `vendor/`，支持离线加载。

## 运行

页面可以直接打开 `index.html`。Three.js 从项目内的 `vendor/three.min.js` 加载。Node.js 18 或更高版本可运行 `node --test` 执行物理单元测试。

## 模型范围

场景按米制设置球台（2.74 × 1.525 m）、球网（0.1525 m）、乒乓球直径（0.04 m）和球拍拍面（约0.156 m）。旋转判断只显示对手一侧人物、球拍和来球。人物由本地几何程序生成，不依赖在线素材或外部模型，持拍手、前臂和球拍在引拍、触球、随挥时保持连接。接球挑战的发球、台面反弹、球网测试和轨迹显示都使用同一套积分结果。

接触模型按 SI 单位计算。球拍接触点速度和球面接触点速度先求相对速度，法向部分通过恢复系数生成法向冲量，切向部分按库仑摩擦上限生成摩擦冲量，角速度用 `Δω = (r × Jt) / I` 更新。旋转轴分类使用沿来球方向建立的局部基底，垂直分量对应上旋/下旋，水平分量对应左右侧旋，两个分量共同产生复合旋转。每道题由 `question()` 反向设计拍面、摩擦和出球参数，再用同一个正向碰撞模型验证标签。

飞行近似使用重力和简化 Magnus 横向力，台面碰撞使用恢复系数和摩擦冲量，并测试球网碰撞。未模拟空气阻力、胶皮形变、球拍有限质量或人物骨骼动力学，球速、旋转衰减和碰撞参数均属训练近似，不能代表实战预测。旋转判断模式使用参数化接触向量生成题目，答题前隐藏切向箭头和旋转轴，答题后显示触球点、切向速度、球面法线、旋转轴和三维投影示意。

左右侧旋名称以接球者为基准，观察靠近接球者的球面向左或向右运动。球飞行偏转方向、接触球体的左右位置都不单独决定旋转名称。接球界面按拍面中心计算，不提供触球点偏移滑块。搓球预设采用拍面后仰 15°、向下挥拍 1 m/s 和向前速度 2 m/s，用于处理本模型生成的常规下旋球，并非对个别人工设定来球的保证。

## 公开参考

- [Table Tennis Spin Techniques](https://www.allabouttabletennis.com/table-tennis-techniques-spin.html) 用于校对上旋、下旋和侧旋的刷球位置与挥拍方向。
- [Physics Models for Sim-to-Real Transfer in Professional-Level Robot Table Tennis](https://arxiv.org/html/2606.28805v1) 用于校对相对接触速度、切向冲量和恢复系数的建模方向。
- [Learning Racket-Ball Bounce Dynamics Across Diverse Rubbers](https://arxiv.org/html/2604.11349v1) 用于校对库仑摩擦、滑动/滚动接触和胶皮差异的适用范围。
- [A Robust, Real-World Application for 3D Trajectory and Spin Estimation](https://arxiv.org/html/2511.20250v1) 用于校对球台坐标系和三维轨迹参考系。
- [aiden-zl/table-tennis-spin-simulator](https://github.com/aiden-zl/table-tennis-spin-simulator) 和 [danilokrasko/table-tennis-physics](https://github.com/danilokrasko/table-tennis-physics) 用于对比浏览器交互和轨迹可视化方式。未复制其代码或素材。

本原型不含用户账号、数据持久化、完整骨骼动画或比赛规则。手机支持滑块操作，Three.js 视角仍为预设镜头加鼠标拖动。Canvas 2D 兼容画面是简化示意图，不提供自由 3D 视角。
