# Modern Era Plus V2.10 · Website editor

## 本地运行

1. 解压后进入含有 `package.json` 和 `server.js` 的文件夹，使用 Node.js 24。
2. 在 PowerShell 依次运行：

   ```powershell
   python setup_admin.py
   npm ci
   npm start
   ```

3. `setup_admin.py` 会提示你在自己电脑上输入用户名和密码。它会把用户名及密码验证值写入本机 `.env`。请把该文件留在电脑上。
4. 在电脑浏览器直接打开 `http://127.0.0.1:8890/admin.html`。本地测试用 SQLite，资料在用户主目录的 `.modern-era-plus/content.sqlite`。
5. 编辑页面、在右侧看预览、点 **Publish changes**，然后另开浏览器窗口访问网站确认。遇到文字编辑时，也可点右侧预览中的可编辑文字，把光标带到对应字段。正式的 PostgreSQL 从网站原始内容开始，本地测试数据需在正式站重新发布。

## 编辑范围

- 网站使用现有版面、字体、大小和动效。可编辑区域是白底正文。顶部主横幅、底部色带、页脚、导航、公司标志和 Company Activities 照片档案由源码固定。公开的电脑与手机导航都不显示 Admin。管理员在电脑浏览器直接打开 Render 服务网址加 `/admin.html`；手机和平板不提供登录和编辑功能。设备识别基于浏览器信息，并非防伪的硬件认证。
- 首页的公司轮播可使用 0–2 张照片。Capability 卡片、Maintenance in Action、Projects 的 Progress You Can See 封面和 ASOE Technology 的 Pipe-in-Liner 预览各自读取对应页面的资料。首页服务总览的两张图片固定。
- 每个 Capability 类别可用 0–20 张照片。Technology 的 Pipe-in-Liner 图库可用 0–20 张；ASOE 图纸从对应 Capability 类别编辑。Company 安全图库最多 10 张。
- Projects 主图、Company 与 HSE 动效照片、Contact 底图、Capabilities 的 QUICK 结尾图各最多 1 张。Company 的三个 Quick 卡片各可选一张参考照，原来卡片里的矢量动画仍会播放。
- Technology 视频可替换 MP4，HSE & Quality 的历史 AGM PDF 可替换 PDF。Contact 中间的电话、邮箱、地址等可编辑；邮箱、电话及 Assistant Robot 中的对应资料会随之更新。
- Assistant Robot 的 Engineering、General Worker、Officers、Other 各有一个职缺数。零显示 Not Available，正数显示可用数量及绿灯。
- 点击 Remove 后，发布时从网站移除。原始 Git 图片和文件可用 **Restore original** 恢复。可上传 JPG、PNG、WebP（8 MiB／张）、PDF（15 MiB）和 MP4（64 MiB）。
- 单一管理员账号，同一时间只允许一个会话。正常登出立即释放。浏览器异常关闭或断网后，约 3 分钟以内自动释放。新标签或另一台电脑要等原会话释放才可登录。

## 以后部署到 Render

这个版本把公开网站和 Admin API 放在 Modern Era Plus 自己的 Node Web Service 上，浏览器使用同一个站点地址。现有 GitHub 图片和视频可原样保存在仓库里。管理员上传的新文件和发布过的内容则由服务器写入数据库。

| Render Web Service 栏位 | 值 |
| --- | --- |
| Runtime | Node 24 |
| Root Directory | 仓库根，包含 `package.json` 和 `server.js` |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/health` |
| Region | 与共用 PostgreSQL 相同 |
| `DATABASE_URL` | 现有 PostgreSQL 的内部连接地址 |
| `MEP_USERNAME` | 你的管理员用户名 |
| `MEP_PASSWORD_VERIFIER` | 本机 `.env` 里等号右边的密码验证值 |

Modern Era Plus 首次启动会在 PostgreSQL 创建自己的 `modern_era_plus` schema。用于部署的数据库账号需要能创建该 schema 和表，或者由管理员预先创建并授予写权限。Hardware Virtual List 使用原来的 Node 服务和 `hardware_list` schema。

若正式站目前由 GitHub Pages 提供，等测试完成后，再把正式域名切到这个 Render Web Service。这样公开页面和 Admin 都用同一个域名，访客才能看到实时发布的内容。
