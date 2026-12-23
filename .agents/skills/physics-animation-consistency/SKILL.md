---
name: physics-animation-consistency
description: SpinLab V3 碰撞用实际胶皮表面
---
## 原则
碰撞用实际胶皮表面
## 实现
从末端变换差分计算速度和角速度，含叉乘项
## 禁止
用预设标签评分
## 验证
比较可见触点和碰撞点并复算冲量。运行 node --test 并在 rig/index.html 复查。
## 验收
偏差低于 0.001 mm 且分类相同
## 参考
mechanics.js • collide, PHYSICS_MODEL.md
