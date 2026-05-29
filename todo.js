#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const DATA_FILE = join(homedir(), ".todo-cli.json");
const PRIORITIES = { high: 0, medium: 1, low: 2 };
const PRIORITY_LABELS = { high: "高", medium: "中", low: "低" };

function loadTodos() {
  if (!existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(readFileSync(DATA_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveTodos(todos) {
  writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), "utf8");
}

function nextId(todos) {
  if (todos.length === 0) return 1;
  return Math.max(...todos.map((t) => t.id)) + 1;
}

function normalizePriority(value) {
  const map = {
    high: "high", h: "high", 高: "high",
    medium: "medium", m: "medium", 中: "medium",
    low: "low", l: "low", 低: "low",
  };
  const key = map[String(value ?? "").toLowerCase()];
  if (!key) throw new Error(`无效优先级: ${value}（可用 high/medium/low）`);
  return key;
}

function validateDueDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`无效日期: ${value}（格式 YYYY-MM-DD）`);
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`无效日期: ${value}`);
  }
  return value;
}

function parseOptions(args) {
  const options = { priority: null, due: null, status: null };
  const textParts = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--priority" || arg === "-p") {
      options.priority = normalizePriority(args[++i]);
    } else if (arg === "--due" || arg === "-d") {
      options.due = validateDueDate(args[++i]);
    } else if (arg === "--pending" || arg === "--todo") {
      options.status = "pending";
    } else if (arg === "--done") {
      options.status = "done";
    } else if (arg === "--all") {
      options.status = "all";
    } else {
      textParts.push(arg);
    }
  }

  return { text: textParts.join(" ").trim(), ...options };
}

function getPriority(todo) {
  return todo.priority ?? "medium";
}

function filterTodos(todos, { status, priority }) {
  let result = todos;

  if (status === "pending") result = result.filter((t) => !t.done);
  else if (status === "done") result = result.filter((t) => t.done);

  if (priority) result = result.filter((t) => getPriority(t) === priority);

  return [...result].sort((a, b) => {
    const p = PRIORITIES[getPriority(a)] - PRIORITIES[getPriority(b)];
    if (p !== 0) return p;
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return a.id - b.id;
  });
}

function formatTodo(todo) {
  const mark = todo.done ? "✓" : " ";
  const priority = `[${PRIORITY_LABELS[getPriority(todo)]}]`;
  const due = todo.dueDate ? ` (截止 ${todo.dueDate})` : "";
  return `  [${mark}] ${todo.id}. ${priority} ${todo.text}${due}`;
}

function printHelp() {
  console.log(`
待办 CLI — 用法:

  node todo.js add <任务> [选项]     添加待办
  node todo.js list [选项]           列出待办
  node todo.js done <id>             标记完成
  node todo.js delete <id>           删除待办
  node todo.js priority <id> <级别>  修改优先级
  node todo.js clear                 清除已完成

添加选项:
  -p, --priority <级别>   high / medium / low（默认 medium）
  -d, --due <日期>        截止日期，格式 YYYY-MM-DD

列表筛选:
  --pending               仅未完成
  --done                  仅已完成
  --all                   全部（默认）
  -p, --priority <级别>   按优先级筛选

示例:
  node todo.js add 交报告 --priority high --due 2026-06-01
  node todo.js list --pending
  node todo.js list --priority high
  node todo.js priority 1 low

数据保存在: ${DATA_FILE}
`);
}

function cmdList(todos, options) {
  const filtered = filterTodos(todos, options);
  if (filtered.length === 0) {
    console.log("没有匹配的待办。");
    return;
  }
  for (const t of filtered) {
    console.log(formatTodo(t));
  }
}

function findTodo(todos, id) {
  const item = todos.find((t) => t.id === id);
  if (!item) {
    console.error(`未找到 id=${id} 的待办`);
    process.exit(1);
  }
  return item;
}

const [,, command, ...args] = process.argv;
const todos = loadTodos();

try {
  switch (command) {
    case "add": {
      const { text, priority, due } = parseOptions(args);
      if (!text) {
        console.error("请提供任务内容，例如: node todo.js add 买牛奶 --priority high");
        process.exit(1);
      }
      const todo = {
        id: nextId(todos),
        text,
        done: false,
        priority: priority ?? "medium",
        createdAt: new Date().toISOString(),
      };
      if (due) todo.dueDate = due;
      todos.push(todo);
      saveTodos(todos);
      console.log(`已添加: ${text}`);
      break;
    }
    case "list":
      cmdList(todos, parseOptions(args));
      break;
    case "done": {
      const id = Number(args[0]);
      const item = findTodo(todos, id);
      item.done = true;
      saveTodos(todos);
      console.log(`已完成: ${item.text}`);
      break;
    }
    case "delete": {
      const id = Number(args[0]);
      const index = todos.findIndex((t) => t.id === id);
      if (index === -1) {
        console.error(`未找到 id=${id} 的待办`);
        process.exit(1);
      }
      const [removed] = todos.splice(index, 1);
      saveTodos(todos);
      console.log(`已删除: ${removed.text}`);
      break;
    }
    case "priority": {
      const id = Number(args[0]);
      const level = normalizePriority(args[1]);
      const item = findTodo(todos, id);
      item.priority = level;
      saveTodos(todos);
      console.log(`已更新 #${id} 优先级为 ${PRIORITY_LABELS[level]}`);
      break;
    }
    case "clear": {
      const remaining = todos.filter((t) => !t.done);
      const count = todos.length - remaining.length;
      saveTodos(remaining);
      console.log(`已清除 ${count} 条已完成待办`);
      break;
    }
    default:
      printHelp();
      process.exit(command ? 1 : 0);
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
