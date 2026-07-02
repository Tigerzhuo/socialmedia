# 社媒组项目记忆

## UV/打标/印刷 PSD 生产规则

- 每次根据用户提供的模板文件重新读取源文件尺寸、颜色模式、分辨率和 ICC；不要复用上一次模板的画布大小、拼版脚本常量或成品尺寸，因为每次模板大小可能不同。
- UV/打标/印刷多联拼版 PSD 必须一次性按最终生产要求生成：CMYK、透明背景、重复图案各自独立图层、所有内部拼接处用红线标注，且每条红线单独成层，方便在 Photoshop 里调整其他图案位置。
- 最终 PSD 应在 Photoshop `图像大小` 中直接显示 `300 像素/厘米` 和正确厘米尺寸；不要交付会显示成 `118.11 像素/厘米` 或把物理尺寸误读放大的 PSD。
- 本机 UV/打标/印刷设备最大打印面积为 `50cm x 60cm`。生成 PSD/TIF/PDF 生产画布前必须按最终软件识别的物理尺寸校验宽高；若任一方向超过 `50cm x 60cm`，立即调整拼版数量、排列方向、间距、裁切或分拆文件，不能把超幅文件作为完成稿交付。
- 交付记录要写清：源文件路径、单个版位尺寸、最终画布像素尺寸、最终物理尺寸、分辨率显示方式、图案层数、红线层数、红线坐标、透明背景检查和是否超过最大打印面积。

## 社媒图片审核 / 自动发布规则

- 用户说“关键词词库”时，固定指文件 `关键词词库.md`，不是泛指关键词来源。社媒文案、Pinterest 标题/描述、ALT、博客/SEO 辅助文案中的关键词必须从该文件读取；找不到文件或没有匹配产品线关键词时，暂停并说明，不能凭经验自造关键词。
- 文案要 SEO 友好，但不能堆关键词。每条内容只自然引用 1 个主关键词，必要时加入 1-3 个相关副关键词，并且要符合产品事实、平台语气和目标受众。
- 每个平台、每天、每条贴文都必须不一样。写作时用内部唯一性概念检查 `site|platform|YYYY-MM-DD|product_line|angle`，例如 `vibinggifts|pinterest|2026-06-25|bamboo_cutting_board|housewarming_gift`，但不要在主表新增 `daily_unique_key` 或 `content_similarity_check` 列。
- GOGOJSM 和 VibingGifts 都只以主表 F/G/H 列作为发布审核门槛：F=`FB状态`、G=`IG状态`、H=`PIN状态`。只有精确填写 `通过` 才允许对应平台发布；空白、`待审核`、`不通过`、旧状态或其他值都必须跳过。
- 发布顺序固定为：先锁定参考图并生图，再人工审图；审图通过后用户或审核流程把对应平台状态填为 `通过`；自动发布脚本才能继续发布。不要先发布再补审。
- 主表 J 列 `原图URL` 是生图参考图/主图来源。生图前必须锁定对应 J 列参考图，并把它当作产品外观事实来源；不能在真实产品视觉中只靠文字 prompt 或关键词想象产品。
- VibingGifts Pinterest 发布必须使用 VibingGifts 账号、对应 Pinterest board、标准 Pin、正确目标 URL；避免误发到 GOGOJSM 账号、默认画板、Idea Pin 或错误品牌域名。
- Pinterest 社媒生图优先按平台 2:3 竖版目标选择最接近的 API 原生尺寸。对当前 `gpt-image-2` / OpenAI-HK 风格接口，先查本地工具、官方文档或近期成功 manifest；已确认本地生图工具和 OpenAI 文档都支持 `1024x1536` portrait，所以 1K 级 Pinterest 测试图应直接请求 `1024x1536`，不要先用 `2048x2048` 方图测试。manifest/QA 里仍要逐图记录 `platform_target_size`、`api_supported_size`、`requested_size`、`actual_size`。
- 用户说“社媒生图”时，触发本项目社媒图片生成流程：读取 `社媒图片审核` 主表目标行，先锁定 J 列参考图，生成平台候选图并保存 manifest/QA；在用户审图并把 F/G/H 对应状态改为 `通过` 前，不生成最终贴文、不排期、不发布。
- 固定社媒审核表为 Google Sheet `1Pac4WID59t43f2-FBEt4KqL1RifXJW68Bk7FGrsfifM`，主 tab 为 `图片审核`。生图完成后必须把平台图片回传到这张表供用户审核：Pinterest 写 `pin_image_path` 与 `PIN缩略图`，并把 `PIN状态` 设为 `待审核`；不要只在聊天窗口给本地图片。
- 社媒生图默认复用历史脚本链路，避免重复造轮子：`D:\Backup\Documents\社交媒体\项目记忆\社交媒体\Tiger-社交媒体\generate_pinterest_image.mjs --from-google-sheet` 负责读取表格、生图、上传 Drive 预览并回填路径/缩略图/待审核；`google_sheets_review.mjs` 负责服务账号读写表和 Drive 预览上传；`publish_approved_social.mjs --from-google-sheet-approved` 只在 F/G/H 对应平台状态为 `通过` 后发布。
- 回填线上审核表默认走服务账号脚本和 `.env` 中的 `GOOGLE_SHEETS_SPREADSHEET_ID`、`GOOGLE_SHEETS_SHEET_NAME=图片审核`、`GOOGLE_SERVICE_ACCOUNT_FILE`、`GOOGLE_DRIVE_FOLDER_ID`。Google Drive/Sheets 连接器只用于临时核验或用户明确要求的小范围直填，不作为默认自动化回填链路。
- 当前仓库内的 VibingGifts Pinterest 候选图脚本路径为 `D:\Backup\Documents\社媒组\scripts\social_image\generate_vibinggifts_pin_candidate.mjs`。这是 2026-06-25 id83 测试流程沉淀下来的参考图锁定/1K Pinterest 2:3 生图脚本；后续可在此基础上参数化，但不要再散落临时脚本。
- VibingGifts Pinterest 发布实测教训（2026-06-28 id83）：Postiz/Pinterest 的 `board` 必须使用 `--list-boards` 返回的数字 board id，例如 `Personalized Billiards Gifts` = `1148418042420837451`，不要用 URL slug `personalized-billiards-gifts` 当 board id。VibingGifts 域名未上线或 `curl -I https://vibinggifts.com/` 不能解析时，Pinterest 测试发布不要带 `link/target_url`；带不可访问 URL 的 Postiz now 会变成 `ERROR` 且无 `releaseId`。同图、同账号、同数字 board id 去掉 link 后已成功发布，Pin URL: `https://www.pinterest.com/pin/1148417973753872401`。
- VibingGifts 目标链接自动映射：发布/生图回填前如果主表 `target_url` 为空，应按 `Website + 产品类别` 查 `产品类别字典!F 默认target_url` 或本仓库 `config/product_target_urls.json` 自动补齐。当前映射：`vibinggifts|18|白色金漆雕刻桌球` → `https://vibinggifts.com/products/personalized-white-gold-billiard-ball`；`vibinggifts|20|黑色金漆雕刻桌球` → `https://vibinggifts.com/products/personalized-black-gold-billiard-ball`；`vibinggifts|21|红色金漆雕刻桌球` → `https://vibinggifts.com/products/personalized-red-gold-billiard-ball`。如果行内 `target_url` 已人工填写，则以行内值优先。
