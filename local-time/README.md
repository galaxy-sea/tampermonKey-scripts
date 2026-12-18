# GitHub 本地 24 小时时间

将 GitHub 的时间组件转换为浏览器本地时区的完整日期和时间，并以 24 小时制显示。日期的语言格式跟随浏览器设置，同时本地化提交列表的日期分组标题。

[安装脚本](https://raw.githubusercontent.com/galaxy-sea/LocalTimeForGithub/main/local-time/index.user.js)

## 使用

安装 Tampermonkey 后，打开安装链接并确认安装，再刷新 GitHub 页面。

脚本适用于 `https://github.com/*`，监听 `relative-time`、`time-ago` 和 `local-time` 标签，在动态加载或时间内容变化时重新格式化。

脚本不匹配的其他时间节点不会被转换。
