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

## 8. 复杂项目结构参考

上面介绍的是最小插件结构，但真实项目往往会复杂很多。以你提供的 `fork-utools-recent-projects` 为例，它已经不是“一个 HTML 页面 + 一个 `plugin.json`”的级别，而是一个带源码分层、构建脚本、测试、设置界面和多平台适配的完整工程。

这个项目虽然最终运行的是 JavaScript，但源码层实际使用了 `TypeScript + TSX`，再通过脚本编译并组装成 `uTools` 可识别的 `dist/` 目录。

一个更接近真实大型插件的目录通常会像这样：

```text
project-root/
|-- package.json
|-- tsconfig.json
|-- jest.config.js
|-- public/
|   |-- plugin.json
|   |-- preload.js
|-- src/
|   |-- Build.ts
|   |-- Applications.ts
|   |-- Entrance.ts
|   |-- Context.ts
|   |-- Types.ts
|   |-- parser/
|   |-- setting/
|   |-- utils/
|   |-- i18n/
|-- test/
|-- bin/
|   |-- build.sh
|   |-- build.ps1
|   |-- build-css.js
|   |-- build-icon.js
|   |-- build-version.js
|-- dist/
```

### 8.1 各目录分别负责什么

#### `public/`

这里放的是最终需要原样进入插件目录的静态文件，例如：

- `plugin.json`
- `preload.js`
- 图标、模板 HTML、静态资源

在 `fork-utools-recent-projects` 里，真正给 `uTools` 使用的插件清单就在 `public/plugin.json`，而不是项目根目录。这种组织方式很适合复杂项目，因为：

- 源码和最终插件入口分离
- 构建时可以直接把 `public/` 拷贝到 `dist/`
- 便于明确哪些文件属于“最终交付物”

#### `src/`

这里放业务源码。这个项目把源码拆得很清晰，典型分层如下：

- `src/parser/`：不同软件的数据解析器
- `src/setting/`：插件设置界面
- `src/utils/`：通用工具函数
- `src/i18n/`：中英文文案
- `src/Types.ts`：核心类型、执行器、抽象基类
- `src/Context.ts`：插件运行时上下文和设置读取
- `src/Applications.ts`：把各个能力模块汇总并映射到功能入口
- `src/Build.ts`：最终导出给 `uTools` 的 `window.exports`

这种结构很值得参考，因为复杂插件的真正难点通常不是“页面怎么写”，而是：

- 多种功能如何组织
- 多个平台逻辑如何隔离
- 不同数据源如何统一抽象
- 设置项如何复用

#### `bin/`

这里放构建脚本。因为 `uTools` 对插件代码可读性有要求，很多项目不会直接走传统前端的单文件打包，而是：

1. 先把 `ts/tsx` 编译为多个 `js` 文件
2. 再把 `public/` 拷贝到 `dist/`
3. 再生成样式、图标、版本号等附加内容
4. 再把运行所需依赖按目录形式复制到 `dist/`

也就是说，这类项目的“打包”更像“组装插件目录”，而不是“打成一个 bundle”。

#### `test/`

复杂插件最好保留测试目录。这个项目用的是：

- `jest`
- `ts-jest`
- `jsdom`

它的测试主要针对解析器和工具函数，这很合理，因为这类插件的高风险点通常在：

- 配置文件解析
- 路径处理
- 跨平台兼容
- 数据格式差异

### 8.2 复杂插件的运行入口怎么组织

这个项目的关键思路是：`plugin.json` 只负责声明功能，真正的逻辑映射由 `preload.js` 和源码里的构建模块完成。

大致链路是：

1. `public/plugin.json` 定义很多 `features`
2. `public/preload.js` 通过 `require('./Build')` 加载编译后的入口模块
3. 再把结果挂到 `window.exports`
4. `uTools` 根据 `feature.code` 找到对应的功能处理器

`preload.js` 非常薄，只做桥接：

```js
const { build } = require("./Build")
window.exports = build
```

这是一种很推荐的复杂项目写法，因为它把“插件声明”和“业务实现”分开了：

- `plugin.json` 负责告诉 `uTools` 有哪些功能
- `Build.ts` 负责把功能代码映射成 `window.exports`

### 8.3 `Build.ts` / `Applications.ts` / `Entrance.ts` 的职责划分

这个项目里这三个文件非常有代表性：

- `Build.ts`：总装配入口，汇总所有 feature
- `Applications.ts`：把不同软件或数据源注册到统一映射表
- `Entrance.ts`：定义进入插件、搜索、选择结果后的通用行为

可以把它理解成三层：

1. 声明层：有哪些插件能力
2. 聚合层：每个能力底下包含哪些应用适配器
3. 交互层：进入、搜索、选择时具体做什么

这样做的好处是，当插件功能越来越多时，不需要把所有逻辑都塞进一个 `preload.js` 或一个超大文件里。

### 8.4 `parser/` 目录为什么重要

这个项目最核心的业务都在 `src/parser/` 下，按软件类型继续拆分：

- `browser/`
- `editor/`
- `ide/`
- `notes/`
- `office/`
- `system/`

每个解析器负责一类软件的数据源，例如：

- 读取 JSON
- 读取 SQLite
- 读取 plist
- 扫描目录
- 生成最终结果项

以 `Vscode.ts` 为例，它不仅负责读取配置文件，还负责：

- 判断不同版本的数据文件位置
- 根据操作系统给出默认路径
- 解析最近项目记录
- 生成搜索索引
- 生成执行命令
- 生成对应的设置项

这说明复杂插件里一个“应用适配器”通常至少要同时处理：

- 数据读取
- 数据解析
- 搜索索引
- 打开动作
- 用户配置

### 8.5 设置界面如何模块化

这个项目没有把设置写成一个简单 HTML，而是单独做了 `src/setting/` 模块，并使用 `nano-jsx` 组织 TSX 组件。

这一层又分成：

- `Root.tsx`：设置页总入口
- `components/`：设置卡片、目录、公告、开关等组件
- `css/`：样式源码
- `Store.ts` / `Setting.ts`：设置页状态与 feature 封装

如果你的插件未来也会有较多配置项，比如：

- 每个功能单独配置
- 多软件路径输入
- 多平台说明
- 语言切换
- 高级选项开关

那么把设置界面单独模块化是很有必要的。

### 8.6 `Context.ts` 的价值

复杂插件不要到处直接读 `utools.dbStorage`。这个项目专门有一个 `Context` 类统一管理：

- 全局设置
- 当前 `nativeId`
- 各功能开关
- 默认值

这样做的好处是：

- 读取配置更集中
- 默认值更统一
- 便于后续扩展新设置项
- 测试和排查问题更容易

如果你的插件开始出现 5 个以上设置项，就很建议加一层类似 `Context` 或 `ConfigService` 的封装。

### 8.7 复杂插件的推荐构建方式

参考这个项目，可以总结出一套适合 `uTools` 的工程化思路：

1. 源码写在 `src/`
2. 静态入口写在 `public/`
3. 用 `tsc` 编译源码到 `dist/`
4. 用脚本把 `public/` 拷贝到 `dist/`
5. 额外生成 CSS、图标、版本信息
6. 把 `preload` 依赖按可读目录结构复制到 `dist/node_modules`

这种方式的优点是：

- 保留源码可读性
- 兼容 `uTools` 的审核要求
- 比单文件脚本更适合中大型项目
- 便于分模块开发和测试

### 8.8 对当前仓库的启发

如果你后续要把当前仓库从简单示例发展成复杂插件，建议从现在的“每个插件一个小目录”逐步升级为下面这种结构：

```text
my-plugin/
|-- package.json
|-- public/
|   |-- plugin.json
|   |-- preload.js
|-- src/
|   |-- Build.ts
|   |-- Context.ts
|   |-- Types.ts
|   |-- features/
|   |-- setting/
|   |-- utils/
|-- test/
|-- bin/
|-- dist/
```

其中最重要的思路不是照搬文件名，而是照搬“分层”：

- `public/` 放最终插件入口文件
- `src/` 放源码
- `bin/` 放组装脚本
- `dist/` 放实际提交给 `uTools` 的产物
- `test/` 放可回归验证的解析逻辑

## 9. 常见坑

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

## 10. 一个更完整的起步模板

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

## 11. 总结

开发 `uTools` 插件时，可以先记住这几个核心点：

- `plugin.json` 决定插件怎么被识别和触发
- `index.html` 决定界面怎么展示
- `features` 决定插件支持哪些入口和匹配方式
- `preload.js` 决定插件如何安全使用本地能力
- 最终交付给 `uTools` 的应该是清晰、可运行、可读的插件目录

如果你接下来准备继续扩展这个仓库，最推荐的下一步是：

- 先给 `tempText` 增加 `preload.js`
- 再为文本内容添加本地保存、自动恢复或剪贴板同步能力
