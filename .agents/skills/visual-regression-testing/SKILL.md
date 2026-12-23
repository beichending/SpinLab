---
name: visual-regression-testing
description: SpinLab V3 锁定输入与视角
---
## 原则
锁定输入与视角
## 实现
每类双手五阶段四机位，固定随机源
## 禁止
改变镜头掩盖变形
## 验证
检查全套截图和连续回放。运行 node --test 并在 rig/index.html 复查。
## 验收
240 张齐备且人工复核无异常
## 参考
tests/rig.test.js, CONTACT_FRAMES.md
