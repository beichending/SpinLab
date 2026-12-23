---
name: humanoid-rigging
description: SpinLab V3 米制刚性骨段
---
## 原则
米制刚性骨段
## 实现
肩肘腕长度锁定 322/298 mm，父节点逆变换求局部姿态
## 禁止
缩放骨段纠错
## 验证
逐帧测世界距离。运行 node --test 并在 rig/index.html 复查。
## 验收
误差低于 0.001 mm
## 参考
vendor/three.module.js • Bone, Object3D
