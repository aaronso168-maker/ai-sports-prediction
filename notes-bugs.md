# 排查发现的问题

## 问题1：即将开赛比赛有重复的match_result类型topPick
- matchId 30026-30032（即将开赛的足球比赛）每场有2个isTopPick=1的match_result预测
- 例如：利物浦vs阿森纳有"利物浦胜"和"平局"两个topPick match_result
- 这导致前端显示两个"胜负"预测，看起来重复
- 而且其中一个有isCorrect值（来自旧数据），另一个是null

## 问题2：即将开赛比赛有旧预测数据残留
- 即将开赛比赛中有些预测带有isCorrect=0或1的值，这些是旧数据残留
- 新数据的isCorrect应该都是null

## 问题3：每场比赛有4条预测（2个topPick + 2个非topPick）
- 即将开赛的足球比赛有4条预测：2个match_result(topPick) + 2个full_over_under(非topPick)
- 应该只保留新的预测，去掉旧的重复数据

## 解决方案
1. 删除即将开赛比赛中isCorrect不为null的旧预测（这些是残留数据）
2. 确保每场比赛每个type只有1个topPick预测
3. 确保文案与类型匹配
