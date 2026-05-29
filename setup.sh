#!/bin/bash
# 完成项目 Git 初始化并推送到 GitHub
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -d .git ] || [ ! -f .git/HEAD ]; then
  rm -rf .git 2>/dev/null || true
  git init -b main
fi

git add .
git status

echo ""
echo "下一步（在确认文件无误后）："
echo "  git commit -m \"feat: 初始化 CLI 待办工具\""
echo "  gh repo create todo-cli --public --source=. --push"
