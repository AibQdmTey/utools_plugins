# utools_plugins

这是一个用于存放和开发 `uTools` 插件的仓库。当前仓库里的 `tempText` 目录就是一个最小可运行示例：通过 `plugin.json` 定义插件入口与指令，通过 `index.html` 提供界面。

本文档整理了 `uTools` 插件开发时最常用的基础知识，重点覆盖以下三部分：

- 插件目录结构
- `plugin.json` 核心配置
- `preload` 预加载脚本的作用与用法

参考文档：

- [插件应用目录结构](https://www.u-tools.cn/docs/developer/information/file-structure.html)
- [plugin.json 核心配置文件说明](https://www.u-tools.cn/docs/developer/information/plugin-json.html)
- [认识 preload](https://www.u-tools.cn/docs/developer/information/preload.html)

## 1. uTools 插件是什么

一个 `uTools` 插件本质上是一个包含配置文件与前端资源的目录。插件至少需要：

- 一个 `plugin.json` 作为入口配置
- 一个 `logo` 图标文件
- 一个 `main` 指向的 HTML 页面，或者一个 `preload` 脚本

官方给出的典型目录结构如下：

```text
/{plugin}
|-- plugin.json
|-- preload.js
|-- index.html
|-- index.js
|-- index.css
|-- logo.png
```

在当前仓库中，`tempText` 就是一个简化版示例：

```text
tempText/
|-- plugin.json
|-- index.html
|-- logo.png
|-- logo2.png
```

其中：

- `plugin.json` 定义插件名、入口页面、功能指令等
- `index.html` 是插件窗口的页面
- `logo.png` 是插件图标

## 2. 最小可运行插件

一个最小可运行的插件通常需要以下文件：

### `plugin.json`

```json
{
  "pluginName": "示例插件",
  "version": "0.0.1",
  "description": "一个最小 uTools 插件示例",
  "author": "your-name",
  "logo": "logo.png",
  "main": "index.html",
  "features": [
    {
      "code": "open_demo",
      "explain": "打开示例窗口",
      "cmds": ["示例插件"]
    }
  ]
}
```

### `index.html`

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>示例插件</title>
  </head>
  <body>
    <div id="app">Hello uTools</div>
    <script>
      utools.onPluginEnter(({ code, type, payload }) => {
        console.log("插件已进入", code, type, payload)
      })
    </script>
  </body>
</html>
```

这套结构已经足够让插件被 `uTools` 识别并打开。

## 3. `plugin.json` 核心配置

`plugin.json` 是 `uTools` 插件最重要的文件，用来描述插件如何被启动、展示什么图标、暴露哪些功能。

### 3.1 常用基础字段

#### `main`

- 类型：`string`
- 必填：是
- 含义：插件主页面，必须是相对于 `plugin.json` 的 `.html` 文件路径

例如：

```json
{
  "main": "index.html"
}
```

#### `logo`

- 类型：`string`
- 必填：是
- 含义：插件图标文件路径，相对于 `plugin.json`

例如：

```json
{
  "logo": "logo.png"
}
```

#### `preload`

- 类型：`string`
- 必填：否
- 含义：预加载脚本，会在窗口加载前执行，可用于暴露 Node.js 或 Electron 能力给前端页面

例如：

```json
{
  "preload": "preload.js"
}
```

#### `features`

- 类型：`Array<object>`
- 必填：是
- 含义：定义插件支持哪些功能入口、匹配规则和指令

### 3.2 `features` 怎么写

每个 `feature` 表示一个插件能力，常见字段如下：

- `code`：功能唯一标识
- `explain`：功能说明
- `cmds`：触发该功能的指令集合

示例：

```json
{
  "features": [
    {
      "code": "open_temp_text",
      "explain": "开启临时文本剪辑窗",
      "cmds": ["临时编辑", "lsbj"]
    }
  ]
}
```

当前仓库里的 `tempText/plugin.json` 就采用了这种配置方式：既支持通过固定命令打开，也支持在任意文本输入时匹配触发。

### 3.3 `cmds` 支持哪些类型

`cmds` 中既可以直接写字符串，也可以写对象。

#### 1. 功能指令

直接写字符串，表示用户在 `uTools` 搜索框输入这个词时可以打开插件：

```json
{
  "cmds": ["临时编辑", "memo"]
}
```

特点：

- 名称应尽量简短明确
- 中文指令会自动支持拼音和首字母检索

#### 2. `over`

匹配任意文本，适合“拿到选中文本后处理”的场景：

```json
{
  "type": "over",
  "label": "临时编辑",
  "minLength": 1
}
```

适用场景：

- 翻译文本
- 改写文本
- 暂存剪贴板内容

#### 3. `regex`

使用正则匹配输入内容：

```json
{
  "type": "regex",
  "label": "打开网址",
  "match": "/^https?:\\/\\/[^\\s]+$/i",
  "minLength": 1,
  "maxLength": 1000
}
```

适用场景：

- 识别 URL
- 识别手机号、邮箱、身份证号
- 识别公式、路径、编号等特殊格式

注意：正则写在 JSON 字符串里时，`\` 需要额外转义成 `\\`。

#### 4. `img`

匹配图片内容：

```json
{
  "type": "img",
  "label": "OCR 识别"
}
```

适用场景：

- OCR
- 图片压缩
- 图片格式转换

#### 5. `files`

匹配文件或文件夹：

```json
{
  "type": "files",
  "label": "批量处理图片",
  "fileType": "file",
  "extensions": ["png", "jpg", "jpeg", "webp"]
}
```

适用场景：

- 文件重命名
- 批量转换
- 文档处理

#### 6. `window`

匹配当前活动窗口：

```json
{
  "type": "window",
  "label": "终端中打开当前目录",
  "match": {
    "app": ["Finder.app", "explorer.exe"]
  }
}
```

适用场景：

- 对当前窗口做自动化操作
- 基于宿主应用上下文执行动作

### 3.4 其他常见字段

#### `pluginSetting`

用于配置插件默认行为。

常见子字段：

- `single`：是否单例运行，默认通常为 `true`
- `height`：窗口初始高度

例如：

```json
{
  "pluginSetting": {
    "single": true,
    "height": 600
  }
}
```

#### `tools`

如果你希望插件给 AI Agent 暴露工具能力，可以在 `plugin.json` 中声明 `tools`。但只有配置还不够，运行时代码中还需要调用 `utools.registerTool(...)` 才能真正注册成功。

示例：

```json
{
  "tools": {
    "say_hi": {
      "description": "向用户打招呼",
      "inputSchema": {
        "type": "object",
        "additionalProperties": false
      }
    }
  }
}
```

运行时示例：

```js
utools.registerTool("say_hi", async () => {
  return "hi"
})
```

## 4. `preload` 是什么

在普通网页里，前端 JavaScript 不能直接访问本地文件、Node.js 模块或者 Electron 能力。但在 `uTools` 插件里，可以通过 `preload` 机制在页面启动前注入一个特殊脚本，把这些能力安全地暴露到 `window` 上。

简单理解：

- `index.html` 负责界面
- `preload.js` 负责桥接本地能力

### 4.1 为什么需要 `preload`

当插件需要以下能力时，通常应该使用 `preload`：

- 读取和写入本地文件
- 调用 Node.js 原生模块
- 使用 Electron 提供的 API
- 封装一些页面直接调用的系统能力

### 4.2 一个最简单的 `preload.js`

```js
const fs = require("node:fs")

window.services = {
  readFile(pathname) {
    return fs.readFileSync(pathname, "utf8")
  }
}
```

前端页面中可以这样使用：

```html
<script>
  const content = window.services.readFile("/tmp/demo.txt")
  console.log(content)
</script>
```

### 4.3 `preload` 的编写规范

官方文档强调，`preload.js` 以及它依赖的第三方模块应当保持源码可读，不要对其进行压缩、混淆或打包。这是因为 `preload` 具备较高权限，需要清晰可审查。

开发时建议遵循这些规则：

- `preload.js` 使用 `CommonJS` 规范
- 使用 `require(...)` 引入模块
- 不要把 `preload` 打成难以阅读的构建产物
- 暴露到 `window` 的能力尽量保持小而明确

### 4.4 使用 Node.js 原生模块

```js
const fs = require("node:fs")
const path = require("node:path")

window.services = {
  readFile(filename) {
    return fs.readFileSync(filename, { encoding: "utf-8" })
  },
  dirname(filepath) {
    return path.dirname(filepath)
  }
}
```

### 4.5 使用 Electron API

```js
const { clipboard, nativeImage } = require("electron")

window.services = {
  copyImage(imageFilePath) {
    clipboard.writeImage(nativeImage.createFromPath(imageFilePath))
  }
}
```

### 4.6 引入第三方依赖

如果 `preload.js` 需要第三方模块，官方建议保证依赖与 `preload.js` 同级可读，并保留清晰源码。

常见做法：

1. 在 `preload.js` 同级目录准备独立的 `package.json`
2. 确保其为 `CommonJS`
3. 执行 `npm install`
4. 直接在 `preload.js` 中 `require(...)`

示例：

```json
{
  "type": "commonjs",
  "dependencies": {}
}
```

```js
const { colord } = require("colord")

window.services = {
  darken(color) {
    return colord(color).darken(0.1).toHex()
  }
}
```

## 5. 结合当前仓库理解示例插件

`tempText/plugin.json` 当前配置的大意如下：

- 插件名：`临时编辑`
- 入口页：`index.html`
- 图标：`logo.png`
- 功能编码：`open_temp_text`
- 支持的触发方式：
  - 输入固定指令 `临时编辑`
  - 输入固定指令 `lsbj`
  - 对任意文本使用 `over` 类型匹配

而 `tempText/index.html` 做的事情也很直接：

- 页面中央显示一个大号 `textarea`
- 当插件进入时，监听 `utools.onPluginEnter(...)`
- 如果触发时附带 `payload`，就把内容放进文本框中

这正是一个很典型的 `uTools` 文本处理类插件模式：从搜索框、选中文本或粘贴板上下文进入，再把内容交给页面处理。

## 6. 推荐开发流程

如果你要继续在这个仓库里开发新的 `uTools` 插件，可以按下面的顺序来：

1. 新建一个插件目录，例如 `myPlugin/`
2. 放入最基本的 `plugin.json`、`index.html`、`logo.png`
3. 在 `plugin.json` 中先定义最小 `features`
4. 在 `index.html` 中接入 `utools.onPluginEnter(...)`
5. 如果需要本地能力，再增加 `preload.js`
6. 本地调试通过后，再整理打包产物

一个推荐的目录示例：

```text
myPlugin/
|-- plugin.json
|-- index.html
|-- index.js
|-- index.css
|-- preload.js
|-- logo.png
```

## 7. 打包与目录注意事项

根据官方说明，`uTools` 最终识别的是普通的 `html + css + javascript` 文件。

这意味着：

- 如果你使用 `Vite`、`Webpack`、`React`、`Vue` 等框架开发，最终要把源码编译成普通静态文件
- 应该打包编译后的产物目录，而不是整个工程根目录
- `preload.js` 不应被混淆成不可读代码
- `preload` 使用到的 Node.js 依赖要和插件一起保留清晰结构

如果你的项目是前端框架工程，通常做法是：

1. 用框架源码开发
2. 构建输出到 `dist/`
3. 将 `dist/` 作为实际插件目录

## 8. 常见坑

### 路径写错

`main`、`logo`、`preload` 都必须写相对于 `plugin.json` 的路径。

### `main` 不是 HTML

`main` 必须指向 `.html` 文件，而不是 `.js` 文件。

### `features` 为空

没有 `features` 时，插件通常无法正常以命令方式被触发。

### 正则没转义

在 JSON 中写正则字符串时，`\` 要写成 `\\`。

### 把 `preload` 打包混淆了

这不符合官方建议，也会增加审查和维护难度。

## 9. 一个更完整的起步模板

```text
demo-plugin/
|-- plugin.json
|-- index.html
|-- preload.js
|-- logo.png
```

`plugin.json`：

```json
{
  "pluginName": "示例插件",
  "version": "0.0.1",
  "description": "uTools 插件开发模板",
  "author": "your-name",
  "logo": "logo.png",
  "main": "index.html",
  "preload": "preload.js",
  "features": [
    {
      "code": "open_demo",
      "explain": "打开示例插件",
      "cmds": [
        "示例插件",
        {
          "type": "over",
          "label": "使用示例插件处理文本",
          "minLength": 1
        }
      ]
    }
  ]
}
```

`preload.js`：

```js
window.services = {
  getPayloadInfo(payload) {
    return {
      text: payload || "",
      length: payload ? payload.length : 0
    }
  }
}
```

`index.html`：

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>示例插件</title>
  </head>
  <body>
    <pre id="app">等待进入插件...</pre>
    <script>
      utools.onPluginEnter(({ payload }) => {
        const info = window.services.getPayloadInfo(payload)
        document.getElementById("app").textContent = JSON.stringify(info, null, 2)
      })
    </script>
  </body>
</html>
```

## 10. 总结

开发 `uTools` 插件时，可以先记住这几个核心点：

- `plugin.json` 决定插件怎么被识别和触发
- `index.html` 决定界面怎么展示
- `features` 决定插件支持哪些入口和匹配方式
- `preload.js` 决定插件如何安全使用本地能力
- 最终交付给 `uTools` 的应该是清晰、可运行、可读的插件目录

如果你接下来准备继续扩展这个仓库，最推荐的下一步是：

- 先给 `tempText` 增加 `preload.js`
- 再为文本内容添加本地保存、自动恢复或剪贴板同步能力
