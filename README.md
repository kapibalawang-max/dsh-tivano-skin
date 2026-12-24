# Tivano

一款为 DeepSeek Harness 桌面端设计的皮肤。左侧是圆角工作区，底部是半透明输入框。侧栏上方有一扇小窗，等你回复时起风，任务完成时放晴，失败时下雨。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="screenshots/dark.webp">
  <img src="screenshots/light.webp" alt="Tivano 对话界面，左侧为天气窗和工作区，右侧为全宽对话和半透明输入框" width="100%">
</picture>

[深色大图](screenshots/dark.webp)　[浅色大图](screenshots/light.webp)　[安装](#安装)　[个性化设置](#个性化设置)

截图来自 macOS 桌面端，窗口透明度为 50%。为保护隐私，已隐去账号，将工作区名称和对话内容替换为示例。

## 天气窗

看一眼侧栏，就能知道当前对话是否需要你回应。下方是从插件内置动画导出的四种状态。

| 日常景色 | 等待回复或确认 |
| :---: | :---: |
| ![清晨的日常景色](screenshots/idle.webp) | ![白天起风，等待操作](screenshots/awaiting.webp) |
| **任务完成** | **任务失败** |
| ![黄昏放晴，任务完成](screenshots/done.webp) | ![夜晚下雨，任务失败](screenshots/failed.webp) |

天空跟随本机时间，在 05:00、08:00、17:00 和 20:00 分别切换到清晨、白天、黄昏和夜晚。每个时段都有深浅两套插画。天气窗只反映任务状态和本地时间，不读取定位，也不请求天气服务。

放晴和下雨会持续约 8 秒。手动停止任务不会触发放晴。系统开启「减少动态效果」后，天气窗自动改用静态插画。

## 安装

已安装 DeepSeek Harness 桌面端的用户，可以把下面这句话发给 DSH。确认仓库地址后，按应用提示完成安装。

> 请将 https://github.com/kapibalawang-max/dsh-tivano-skin 安装到当前 DSH 配置中，并确认设置里出现 Tivano。

如果终端中可以使用 `dsh`，也可以直接运行以下命令。两种方式任选一种即可。

```sh
dsh plugin --profile desktop add github:kapibalawang-max/dsh-tivano-skin
```

安装后重新打开桌面应用，点击左下角头像，进入 **设置 → Tivano**。如果已经启用了其他整套皮肤，建议先停用，避免两套外观互相覆盖。

## 个性化设置

| 深色 | 浅色 |
| :---: | :---: |
| [![深色设置页](screenshots/settings-dark.webp)](screenshots/settings-dark.webp) | [![浅色设置页](screenshots/settings-light.webp)](screenshots/settings-light.webp) |

| 选项 | 可以调整的内容 |
| --- | --- |
| 外观与强调色 | 跟随系统，或固定为浅色、深色。提供 12 种强调色，影响链接、选中文字的底色和消息气泡等。 |
| 窗口透明度 | 从 0% 到 100% 调节。能否透出桌面取决于系统和应用窗口的支持。 |
| 壁纸 | 从本机选择、更换或移除图片。透明度为 0% 时也能看到壁纸。 |
| 对话区宽度 | 默认宽度适合阅读。全宽模式左右各留 20 像素，适合查看表格和长代码。 |
| 会话导航条 | 显示或隐藏对话旁的轮次导航。长对话建议保留，便于跳转。 |
| 侧栏天气窗 | 选择「舷窗」显示插画，或选择「关闭」收起。 |
| 界面动效 | 切换页面时内容淡入。系统开启「减少动态效果」时自动停用。 |
| 界面字号 | 12 到 18 像素之间调节侧栏、菜单与设置页的字号。默认 14，对话正文不变。 |
| 光标动效 | 输入光标滑到新位置，而不是直接跳过去。「移动时」只在方向键、点击这类明确移动时滑动，打字瞬时；「无论何时」连打字也一起滑。颜色跟随强调色。 |

### 保存与隐私

设置修改后自动保存在本机。壁纸会以 JPEG 格式保存在本地。宽度超过 1920 像素或高度超过 1200 像素时，插件会按比例缩小图片。插件不会上传原图。若出现存储空间不足的提示，请换用较小的图片。保存失败时会保留原设置。

### 停用或卸载

只想恢复原来的外观，可以在插件管理中停用 Tivano。若还想清除壁纸，请先在 Tivano 设置中选择「移除壁纸」。使用默认桌面配置的用户也可以在终端卸载插件，随后重新打开应用。

```sh
dsh plugin --profile desktop remove dsh-tivano-skin
```

### 反馈问题

如果更新 DSH 后出现布局错位、天气窗不显示或设置异常，请在 [Issues](https://github.com/kapibalawang-max/dsh-tivano-skin/issues) 中附上操作系统、DSH 版本、复现步骤和已隐去私人信息的截图。
