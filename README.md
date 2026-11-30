# WeChat Ordering Menu · 微信点餐

给 TA 点餐 + 情侣日常工具：她点菜你接单，还有心愿单、心情打卡、陪伴互动。

**技术栈**：微信小程序 + 微信云开发（免费额度，单用户/情侣够用）。

## 功能

- 点餐下单：分类菜单（主食 / 甜品 / 饮品 / 夜宵 / 服务，含按摩、整理房间、代打、代购、看电影、出去玩）、结算附言、确认下单
- 订单：当前单 + 历史，可取消 / 催单
- 心愿单：记心愿，管家可帮「实现」
- 心情打卡：6 种心情 + 本周小结
- 陪伴互动：想念 / 早安 / 晚安
- 管家：接单、完成
- 纸白 + 墨色 + 一个灶红；无渐变、无光晕、无毛玻璃

## 目录结构

```
wechat-ordering-menu/
├── miniprogram/
│   ├── app.js / app.json / app.wxss
│   ├── config.js             # 订阅消息模板 ID
│   ├── custom-tab-bar/       # 自定义底部导航（菜单/心情/陪伴）
│   └── pages/
│       ├── index/            # 菜单 + 点菜 + 结算 + 下单抽屉
│       ├── orders/           # 订单（当前单 + 历史）
│       ├── wishlist/         # 心愿单
│       ├── mood/             # 心情
│       ├── companion/        # 陪伴
│       └── admin/            # 管家面板
├── cloudfunctions/           # 8 个云函数
│   ├── login/ getMenu/ initData/ createOrder/
│   └── getOrders/ updateOrderStatus/ wishlist/ sendNotify/
├── project.config.json
└── preview.html              # 设计稿（浏览器直接打开，六屏静态对照）
```

## UI 配色

| 用途 | 色值 |
|---|---|
| 页面底色（纸白） | `#FAF8F4` |
| 卡片 / 内填 | `#FFFFFF` / `#F4F0E9` |
| 文字三级 | `#1C1917` / `#57534E` / `#8A837A` |
| 强调色（灶红） | `#9A3B26` / 按压 `#7E2F1E` |
| 发丝线 | `rgba(28,25,23,0.10)` |
| 状态色（压暗） | 待接单 `#8A6220` · 制作中 `#2F5D8C` · 已完成 `#3F6B4A` |

## 部署（一次性）

1. **导入**：微信开发者工具导入 `wechat-ordering-menu` 目录
2. **AppID**：`project.config.json` → `appid` 改成你的（无则先注册 [mp.weixin.qq.com](https://mp.weixin.qq.com)）
3. **云开发**：开通后把环境 ID 填进 `miniprogram/app.js` 的 `env`
4. **部署云函数**：`cloudfunctions/` 下每个云函数右键上传部署（共 8 个）
5. **建集合**：数据库建 `dishes` / `orders` / `wishes` / `users`（权限：仅创建者可读写）
6. **初始化菜单（可选）**：菜单页内置 13 项本地菜单，没跑 `initData` 也能正常下单；跑了则云端独有的菜会追加在后面
7. **配管家**：预览运行一次拿 openid，填入云函数环境变量 `ADMIN_OPENIDS`（login、getOrders、updateOrderStatus、wishlist、sendNotify），重新部署

配置完，菜单页右上角会出现「管家」入口。

## 可选：订阅消息

1. 公众平台 → 订阅消息 → 选订单类模板，复制模板 ID
2. 填入 `miniprogram/config.js` 的 `TEMPLATE_ID` 和 `sendNotify` 云函数环境变量
3. 发布前把 `sendNotify` 里的 `miniprogramState` 改成 `'formal'`

## 修改菜单

- 改本地菜单：`miniprogram/pages/index/index.js` 顶部的 `MENU` 数组（改完重新编译即可，即时生效）
- 下架菜：从 `MENU` 里删掉后，把菜名加进同文件的 `RETIRED`，否则云端 `dishes` 里还留着的旧菜会通过追加逻辑回到列表
- 改云端菜单：云开发控制台 → `dishes` 集合直接增删改（本地没有的菜会追加到列表后面）
- 或改 `cloudfunctions/initData` 的 `DEFAULT_DISHES`，清空集合后重跑
- 加图片（两种都支持，不填就显示纸色空位，不会破图）：
  - 本地：照片放 `miniprogram/images/dish/`，MENU 里写 `image: '/images/dish/huojimian.jpg'`（建议 200×200 正方形 JPG，单张 20KB 内）
  - 云存储：`image: 'cloud://你的环境id.xxxx/dish/huojimian.jpg'`
