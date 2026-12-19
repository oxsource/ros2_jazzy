# 部署指南

本站是纯静态站点，`npm run build` 的产物位于 `docs/.vitepress/dist/`，可以部署到任意静态托管服务。下面给出三种常用方式：

1. GitHub Pages（已提供 workflows：`.github/workflows/build.yml` 构建 + `.github/workflows/deploy.yml` 部署）
2. Nginx 直接托管（配置示例：`deploy/nginx.conf`）
3. Docker + Nginx（`deploy/Dockerfile`）

所有方式都支持通过环境变量 `BASE_PATH` 调整部署子路径（默认 `/`）。

---

## 1. 构建产物

```bash
npm ci
npm run build          # 输出到 docs/.vitepress/dist
npm run preview        # 本地预览构建产物（默认 http://localhost:4173）
```

如需部署到子路径（例如 `https://example.com/ros2-jazzy/`）：

```bash
BASE_PATH=/ros2-jazzy/ npm run build
```

> 站点开启了 `cleanUrls: true`，页面链接不带 `.html` 后缀；静态服务器需要支持把 `/foo` 解析到 `foo.html`（Nginx 配置和 GitHub Pages 均已处理）。

---

## 2. GitHub Pages

仓库已包含两个 workflow：

- `.github/workflows/build.yml`（`Build Site`）：推送 `v*` 版本标签（例如 `git tag v1.0.1 && git push origin v1.0.1`）或手动 `workflow_dispatch` 时构建站点，并上传 `site-dist` 产物。
- `.github/workflows/deploy.yml`（`Deploy to GitHub Pages`）：在 `Build Site` 成功后自动触发，在默认分支上下文下载产物并部署到 GitHub Pages。

这样即使 `github-pages` 环境的保护规则只允许默认分支部署（拒绝标签 ref），推送版本标签依然可以自动完成部署。普通分支推送不会触发构建与部署。也可在 Actions 页面手动对 `Build Site` 执行 `workflow_dispatch`。

### 首次配置

1. 将本工程推送到 GitHub 仓库。
2. 打开仓库 **Settings → Pages → Build and deployment**，把 **Source** 设为 **GitHub Actions**。
3. 推送版本标签（例如 `git tag v1.0.1 && git push origin v1.0.1`），等待 `Build Site` → `Deploy to GitHub Pages` workflow 完成，访问输出的 Pages 地址。

### base 路径规则

workflow 会自动判断仓库类型：

| 仓库类型 | 部署地址示例 | 自动计算的 `BASE_PATH` |
| --- | --- | --- |
| 项目仓库 `owner/repo` | `https://owner.github.io/repo/` | `/repo/` |
| 用户/组织主页仓库 `owner/owner.github.io` | `https://owner.github.io/` | `/` |

如果使用**自定义域名**（例如 `docs.example.com`），请在 workflow 的 `Compute Pages base path` 步骤后把 base 改为 `/`，或在仓库变量中传入覆盖值后自行调整 workflow。

### 说明

- workflow 使用 Node 22 与 `npm ci`，依赖 `package-lock.json`。
- 部署 workflow 通过 `workflow_run` 在默认分支上下文运行，下载标签构建产物并交给官方 Pages actions；因此可满足 `github-pages` 环境“仅允许默认分支部署”的保护规则。
- 使用官方 `actions/configure-pages`、`actions/upload-pages-artifact`、`actions/deploy-pages` 完成部署，无需 `gh-pages` 分支。
- 站点内所有组件链接都通过 VitePress 的 `withBase` 或 Markdown 链接生成，`BASE_PATH` 会正确作用于导航、侧边栏、知识图谱与概念索引。

---

## 3. Nginx 直接托管

适合自有服务器或内网环境。

```bash
# 在服务器上构建
npm ci
npm run build

# 复制静态文件
sudo mkdir -p /usr/share/nginx/html
sudo rsync -av --delete docs/.vitepress/dist/ /usr/share/nginx/html/

# 安装站点配置
sudo cp deploy/nginx.conf /etc/nginx/conf.d/ros2-jazzy.conf
sudo nginx -t
sudo nginx -s reload
```

`deploy/nginx.conf` 的关键配置：

- `try_files $uri $uri.html $uri/ =404;`：支持干净 URL（`/concepts/runtime/qos` → `qos.html`）。
- `/assets/` 下带哈希的静态资源设置 30 天不可变缓存；图片/字体设置 7 天缓存。
- 开启 gzip 与基础安全响应头；提供自定义 404 页面。
- 如果部署到子路径，请按注释修改 `location` 与服务端 `BASE_PATH` 保持一致。

### HTTPS

可以使用 certbot 自动为 Nginx 申请并配置 Let's Encrypt 证书：

```bash
sudo certbot --nginx -d docs.example.com
```

---

## 4. Docker + Nginx

`deploy/Dockerfile` 是多阶段构建：第一阶段用 Node 22 构建，第二阶段用 Nginx 提供静态服务。

```bash
docker build -f deploy/Dockerfile -t ros2-jazzy-handbook .
docker run --rm -p 8080:80 ros2-jazzy-handbook
# 浏览器打开 http://localhost:8080/
```

---

## 5. 验证清单（部署后）

- [ ] 首页、导航（架构设计 / 核心概念 / 知识拓扑）可访问。
- [ ] 任意打开一篇概念页，例如 `/concepts/runtime/qos`，样式与代码高亮正常。
- [ ] 刷新深层链接不出现 404（检验 clean URLs 的 `try_files` 配置）。
- [ ] 知识拓扑图可筛选、搜索、点击跳转；本地搜索（Ctrl/⌘ + K）可用。
- [ ] 若部署在子路径，确认 `/assets/`、favicon 与站内链接均带正确前缀。
- [ ] **手机端（375px / 390px 宽度）**：首页、概念页与拓扑页无页面级横向溢出，文字可读，按钮/输入框可点按。
- [ ] **手机端表格与代码**：QoS、架构等含表格页面可左右滑动查看完整表格，单元格不被压成单字换行；代码块可横向滑动。
- [ ] **手机端知识图谱**：在拓扑页可左右滑动查看完整图谱、点按节点跳转到概念页、使用缩放/重置按钮，且手指在图谱上仍可上下滚动页面；下方「概念索引（按分类）」列表可正常筛选与跳转。
- [ ] 手机端聚焦搜索/筛选输入框时页面不会自动放大（iOS Safari）。

---

## 6. 回滚与更新

- 本站无后端与数据库，更新即重新构建并替换静态产物。
- GitHub Pages 可在 Actions 中重新运行历史 workflow；Nginx 部署可保留上一版 `dist` 目录快速回滚。
- 内容更新流程：修改 `docs/` → `npm run build` 本地验证 → 提交推送到 `main` → 打版本标签并推送标签触发部署（`git tag v1.0.2 && git push origin v1.0.2`）。
