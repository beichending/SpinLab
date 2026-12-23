---
name: hand-and-grip-modeling
description: SpinLab V3 掌心固定横板握柄
---
## 原则
掌心固定横板握柄
## 实现
拇食分面、后三指分节绕柄，左右手整链反射
## 禁止
球拍脱离手掌
## 验证
逐顶点检查拍面与柄，检查多视角特写。运行 node --test 并在 rig/index.html 复查。
## 验收
五指可辨，无可见穿模
## 参考
tests/rig.test.js, scene.js • 拍柄尺寸
