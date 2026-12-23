---
name: anatomical-kinematics
description: SpinLab V3 屈伸轴随肘弯平面，前臂负责轴转
---
## 原则
屈伸轴随肘弯平面，前臂负责轴转
## 实现
先筛选肘极向量，再按 Y/X/Z 分解，软限位后检查硬限位
## 禁止
手腕轴扭或目标决定中立位
## 验证
双手逐帧检查限位及四元数差。运行 node --test 并在 rig/index.html 复查。
## 验收
硬限位零越界且无跳变
## 参考
recognition.js • limits, solveHand
