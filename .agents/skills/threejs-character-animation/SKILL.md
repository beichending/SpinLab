---
name: threejs-character-animation
description: SpinLab V3 父子旋转只应用一次
---
## 原则
父子旋转只应用一次
## 实现
更新世界矩阵后读球拍并按最短弧插值
## 禁止
逐帧叠加欧拉角
## 验证
乱序拖动复测同一帧。运行 node --test 并在 rig/index.html 复查。
## 验收
复现位置误差低于 1 微米
## 参考
vendor/three.module.js • Quaternion.slerp
