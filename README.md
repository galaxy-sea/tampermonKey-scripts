# 油猴脚本集合

按功能分类维护的 Tampermonkey 用户脚本。

## 脚本目录

| 分类 | 脚本 | 功能 | 安装 |
| --- | --- | --- | --- |
| 时间显示 | [本地 24 小时时间](local-time/) | 按浏览器本地时区和语言显示完整时间，使用 24 小时制 | [安装脚本](https://raw.githubusercontent.com/galaxy-sea/tampermonKey-scripts/main/local-time/index.user.js) |
| 阅读配色 | [护眼背景](eye-care/) | 按比例降低网页亮度、削减蓝色，支持独立设置和按网站开关 | [安装脚本](https://raw.githubusercontent.com/galaxy-sea/tampermonKey-scripts/main/eye-care/index.user.js) |

## 使用方式

1. 在浏览器中安装 Tampermonkey。
2. 点击上表的安装链接，在 Tampermonkey 中确认安装。
3. 打开或刷新对应网站。

原先通过根目录 `index.js` 安装的 GitHub 时间脚本，请使用上面的新链接重新安装，以便后续从新路径获取更新。

## 目录约定

```text
local-time/
  index.user.js
  README.md
```

每个功能使用一个根目录文件夹，入口统一为 `index.user.js`，同目录的 `README.md` 记录适用网站、功能和使用说明。新增功能时创建对应目录，例如 `copy-code/`、`download-images/`。

新增脚本时，请更新本页目录，并将脚本元数据中的 `@match`、`@version`、`@downloadURL` 和 `@updateURL` 配置为对应站点、版本和实际文件地址。

## 自动更新元数据

使用 Shell 运行（依赖系统自带的 Git、awk、find 等工具）：

```sh
sh tools/update-metadata.sh
```

脚本自动扫描所有功能目录中的 `*.user.js`，根据 Git `origin` 仓库地址、文件路径和分支更新 `@license`（固定为 `Apache-2.0`）、`@namespace`、`@homepageURL`、`@supportURL`、`@downloadURL`、`@updateURL`。默认使用 `main` 分支，并将所有脚本的 `@version` 更新为 UTC 时间戳 `YYYYMMDD.HHmmss`（例如 `20261219.83000`），精度为秒，时间段去掉前导零（`083000` → `83000`，午夜 `000000` → `0`）。同一次运行使用相同版本号，不修改名称、说明和匹配站点。

```sh
# 手动指定版本（可选）
sh tools/update-metadata.sh --version 20261219.83000

# 指定仓库和发布分支
sh tools/update-metadata.sh --repo owner/repo --branch main

# 只检查，不生成新版本、不写入；需要更新时退出码为 1
sh tools/update-metadata.sh --check
```

移动脚本目录或更换仓库后，运行一次并提交修改即可。

## 许可证

本仓库采用 [Apache License 2.0](LICENSE)。
