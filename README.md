# todo-cli

命令行待办工具 — 第一个练手项目。

## 快速开始

```bash
cd ~/Projects/todo-cli

# 添加待办
node todo.js add 学习 Git 基础
node todo.js add 交报告 --priority high --due 2026-06-01

# 查看列表
node todo.js list
node todo.js list --pending          # 仅未完成
node todo.js list --done             # 仅已完成
node todo.js list --priority high    # 按优先级筛选

# 标记完成
node todo.js done 1

# 修改优先级
node todo.js priority 1 low

# 删除
node todo.js delete 2

# 清除已完成
node todo.js clear
```

## 数据存储

待办保存在 `~/.todo-cli.json`，不污染项目目录。

## 可选：全局命令

```bash
npm link
todo add 买牛奶
todo list
```

## 技术栈

- Node.js（ES Module）
- 无第三方依赖
