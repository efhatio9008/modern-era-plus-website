# Modern Era Plus V2.11.2 Admin — GitHub publishing

> **已经部署 V2.11.1？** 只把 V2.11.2 Project Records 更新包内文件覆盖至原仓库 `main`，保持文件夹结构，等待 GitHub Pages 和 Render 部署。不要覆盖 `data/published-content.js`、删除已发布媒体或重新运行旧版迁移；不需要重新生成 Token 或设置管理员账号。

## 保持现有正式网站

- 正式域名：`https://moderneraplus.com.my/`（GitHub Pages，`main` / 仓库根目录）。
- 编辑入口：`https://modern-era-plus-website.onrender.com/admin.html`（Render）。
- 不修改 Exabytes DNS、GitHub Pages、CNAME、HTTPS、Render Custom Domains。
- 公开导航继续不显示 Admin；手机和平板不能登录编辑。浏览器设备判断不是无法绕过的硬件认证。
- 发布内容与新增的媒体进入 GitHub 的同一个 commit；公开网站读取 `data/published-content.js`。
- 不再使用 PostgreSQL、SQLite 或 `DATABASE_URL`。登录的单个会话及未发布上传文件暂存在运行中的 Render 实例；重启、休眠、部署可能清除它们。已经成功提交到 GitHub 的内容不受影响。

## 升级（请按顺序操作）

1. **如果旧 V2.10 Render 上已有需要保留的已发布修改，请先迁移。** 在电脑解压更新包，关闭旧 Admin 的其他标签页，双击终端进入更新包文件夹，运行 `python migrate_v210.py`。按提示在电脑输入原 Admin 用户名密码。它只从旧 Render 服务下载旧发布内容与媒体，不写入 GitHub。成功后，上传生成后的整个更新包内容。如果只是测试修改或不需要旧内容，跳过此步（默认公开网站保留原始内容）。迁移失败时先不要更新线上服务。
2. 在 GitHub 创建 Fine-grained personal access token：
   - 页面：https://github.com/settings/personal-access-tokens/new
   - Token name：Modern Era Plus Admin
   - Expiration：选择合适期限（建议定期轮换；到期后更新 Render 变量即可，不影响静态网站）。
   - Resource owner：efhatio9008
   - Repository access：Only select repositories → modern-era-plus-website
   - Repository permissions → Contents：Read and write（Metadata 自动只读即可）。
   - 不给其他仓库或额外权限。不要分享或截图显示 token；不要写入仓库、网页或本更新包。
3. Render → modern-era-plus-website → Environment：
   - 新增 `MEP_GITHUB_TOKEN`，值为刚生成的 token（私密）。
   - 保留原有 `MEP_USERNAME` 与 `MEP_PASSWORD_VERIFIER`。
   - 旧 `DATABASE_URL` 可以暂时保留，V2.11 不再读取；别删除数据库，直到旧数据已备份或确认不需要。
   - Build Command: `npm ci`; Start Command: `npm start`; Health Check Path: `/health`，Node 24+。
4. 把解压出的更新文件及文件夹上传到现有 GitHub 仓库根目录 `main`，覆盖同名文件。必须包括新文件 `data/published-content.js`、`server/github.js`，不要上传 ZIP 本身。不要上传任何 `.env`、token、数据库文件；不需要删除原来的网站资产。仅部署一次初始空 publication 文件，后续版本升级别覆盖已经发布的这份文件。
5. 等 GitHub Pages 与 Render 部署完成。打开 `https://modern-era-plus-website.onrender.com/health`（预期 {"status":"ok"}），再打开 Admin 入口、使用原账号登录。先进行小段文字修改，点击 Publish changes，确认出现 GitHub commit 简写。
6. 在 GitHub 的 Actions/Pages 中查看部署状态，等待成功；再刷新正式域名，验证更新。提交成功不代表 Pages 已瞬间刷新。若 Render Auto-Deploy on commit 开启，内容提交也可能触发 Render 重新部署、需要重新登录；已提交内容不会丢失。
7. 如有需要，之后可以在 Render Build Filters 忽略 `data/published-content.js` 和 `assets/admin-published/**`，避免纯内容更新让后台重启；这是可选优化，默认先保持原 Render 设置。

## 可以编辑

完整保留 V2.10 可编辑字段、预览、Restore original、文字/图库、照片排序、PDF、MP4、Assistant Robot 职缺及联系资料。公司品牌、导航、顶端/页脚及外观源码不变。

### V2.11.1 — Company Activities

在 Page 选择 Company Activities：白色正文的 Archive / section label、Activity title、Activity description、Back to Company link text，以及照片图库均可编辑。默认保留原 9 张照片，可增至最多 20 张，也可删除、替换、调整顺序或恢复原始内容；青色主横幅、导航、返回按钮的链接目的地和 Footer 保持固定。

**已运行 V2.11 的用户只上传 V2.11.1 的更新文件，绝不要覆盖 `data/published-content.js` 或删除 `assets/admin-published/`。** 不需要更换 GitHub Token 或管理员设置，也不用执行旧版迁移。

- 图片：JPG / PNG / WebP 单文件最多 8 MiB；PDF 15 MiB；MP4 64 MiB。
- 暂存文件总量最多 160 MiB（含最近发布的短期预览缓存）。未发布的文件在登出、会话失效或服务重启后需要重新上传。请保存原始大文件。
- 发布以当前 main commit 为基础，原子提交文字与媒体，不 force push。若代码或内容被别人更新，编辑器会提示重新登录读取新版本。部分准备失败不会改变 main。
- GitHub Pages 存在网站大小、带宽和发布频率限制；避免频繁上传大型视频。使用 Restore original 或 Remove 后会从当前发布树移除不再被引用的后台上传文件，但 Git 历史仍保留以前的版本，不是私密数据永久删除工具。后台不应上传敏感资料。
- GitHub token 失效或 Render 不可用时无法发布，但公开 GitHub Pages 仍然保留最近一次成功发布的内容。检查 GitHub commit 与 Pages 部署记录再继续。
- 管理员登录限一个运行实例内单一会话；心跳延长三分钟闲置期限。实例重启需要重新登录。单一 Render 实例设计，不支持横向多实例锁。
- Render Free 仍可能冷启动、暂停或重新部署，影响后台编辑但不会影响 GitHub Pages 的公开读取。

## 本地测试（可选）

需要 Node.js 24；原有 .env 可以保留在本机，添加私密 `MEP_GITHUB_TOKEN` 后运行 `npm ci`、`npm start`，然后打开 http://127.0.0.1:8890/admin.html。**该模式会访问真实 GitHub main，点击发布即真实发布；不要用正式 token 做破坏性测试。** 如未有管理员设置，可运行 `python setup_admin.py` 建立私密 .env。

### V2.11.2 — Project Records / Review Records

- Open the desktop Admin and select Projects → Review Records / Project table & chart in the left inspector. Alternatively, in the Admin preview select View records → Edit project records & chart to edit directly in the dialog. Both editors share the same draft.
- All 22 original completed-project rows are retained. Add, remove or edit entries individually; 0–42 rows are allowed. Company and Project are required, Location is optional, and Date Start must be a valid date.
- Leave both chart year fields blank for automatic earliest/latest year tracking. Alternatively, enter both Start year and End year (1900–2199) to include years without projects; the chosen range must contain all row dates. Choose 1–6 maximum bars. Consecutive years are grouped into balanced ranges whenever needed; every valid dated project is counted once. Zero rows never create fake projects.
- The Completed Projects card dates and project count, dialog table and chart are synchronized. The public dialog is read-only on both desktop and mobile, with a maximum of six bars. No new public Active Projects card is included.
- Click Publish changes, wait until GitHub Pages updates, then refresh the official website. This patch does not replace the current published data or media, and does not change DNS, branch, credentials or Render settings.
