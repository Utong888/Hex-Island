# Hex Island — V5 玩法原型

单人 3D 六边形地块回合制策略解谜小游戏。该包整理自 V5 发布时保留的静态网页源码，包含 169 格地形、3 只兔子、豪猪冲撞、资源采集和地块构筑。无需 npm 安装或构建，Three.js 已随包提供。

## 本地运行
在当前目录执行 `python -m http.server 8000`，在浏览器打开 http://localhost:8000/（直接双击 index.html 可能因浏览器限制无法加载 ES modules）。

## GitHub Pages
解压 ZIP，将所有文件及 vendor 目录上传到仓库根目录（不要保留额外的外层文件夹）。
在 Settings → Pages 中选择 Deploy from a branch、main、/(root)，保存。
如使用 GitHub Free，需要公开仓库才能使用 Pages。私有仓库可用于源码版本管理。

## 文件说明
- index.html：当前玩法的主页
- habitat.js：3D 玩法界面和交互
- rules.mjs：回合制与动物行为规则
- software.js：软件渲染备用方案
- sandbox.html / game.js：早期地块实验场
- vendor/：Three.js 本地依赖及许可证
