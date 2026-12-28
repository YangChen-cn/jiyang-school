const CampusInteractions = z.object({
  点赞: z.array(z.string().catch('')).catch([]).transform(names =>
    [...new Set(names.map(name => name.trim()).filter(Boolean))].slice(-6)
  ),
  互动: z.array(z.object({
    用户: z.string().optional().catch(undefined),
    内容: z.string().optional().catch(undefined),
    角色: z.string().optional().catch(undefined),
    评论: z.string().optional().catch(undefined),
  }).catch({}).transform(comment => ({
    用户: comment.用户?.trim() || comment.角色?.trim() || '',
    内容: Array.from(comment.内容?.trim() || comment.评论?.trim() || '').slice(0, 40).join(''),
  }))).catch([]).transform(comments =>
    comments.filter(comment => comment.用户 && comment.内容).slice(-3)
  ),
});

const CampusPost = z.object({
  标识: z.string().prefault(''),
  日期: z.string().prefault(''),
  渠道: z.preprocess(v => v === '余波' ? '八卦' : v === '来信' ? '班群' : v, z.enum(['公告', '班群', '趣事', '八卦', '朋友圈', '修士风闻', '学术新闻'])).prefault('公告'),
  来源: z.string().prefault(''),
  标题: z.string().prefault(''),
  摘要: z.string().prefault(''),
  状态: z.enum(['有效', '已更正', '已结束', '已撤销']).prefault('有效'),
  活动标识: z.string().optional(),
  确认开始: z.string().optional(),
  确认结束: z.string().optional(),
  ...CampusInteractions.shape,
});

const PublicationList = z.union([z.string(),z.number().int().nonnegative()])
  .transform(value => typeof value === 'string' ? value : value ? '旧档待补录 × '+value : '').prefault('');

const ResearchEvent = z.object({
  标识: z.string(),
  类型: z.string(),
  摘要: z.string().optional(),
  日期: z.string().optional(),
  建议增量: z.number().int().min(1).max(6).optional(),
});

const ResearchSettlement = z.object({
  标识: z.string(),
  日期: z.string(),
  类型: z.string(),
  增量: z.number().int().min(0).max(6),
  摘要: z.string().optional(),
});

const ResearchFields = {
  已开启:z.boolean(),
  科研能力:z.number().int().min(0).max(100).prefault(0),
  博士进度:z.number().int().min(0).max(100).prefault(0),
  SCI:PublicationList,
  顶会:PublicationList,
  其他论文:z.number().int().nonnegative().prefault(0),
  研究方向:z.string().prefault(''),
  当前课题:z.string().prefault(''),
  引用数:z.number().int().nonnegative().prefault(0),
  能力事件:z.array(ResearchEvent).optional(),
  能力记录:z.array(ResearchSettlement).optional(),
};

const migrateResearch = z.unknown().transform(value => {
  if (!value || typeof value !== 'object' || !('项目' in value) || '其他论文' in value) return value;
  const published = Object.values(value.项目 || {}).filter(item =>
    item && typeof item === 'object' && '阶段' in item && item.阶段 === '已发表');
  return {...value, 其他论文:published.length};
});

const InvestmentOrder = z.object({操作:z.string(),名称:z.string().optional(),币种:z.string().optional(),金额:z.number().optional(),代码:z.string().optional(),股数:z.number().optional(),价格:z.number().optional()});

const InvestmentFields = {
  已开启:z.boolean(), 市值:z.number(), 已实现:z.number(), 浮盈:z.number(), 总盈亏:z.number(),
  持仓:z.record(z.string(),z.preprocess(h =>
    h && typeof h==='object' && '成本' in h && '股数' in h && typeof h.成本==='number' && typeof h.股数==='number'
      ? {...h,平均买入价:h.成本/h.股数} : h,
    z.object({股数:z.number().positive(),平均买入价:z.number(),名称:z.string().optional(),现价:z.number().optional(),报价日:z.string().optional()}))),
  股息:z.object({
    拆并:z.record(z.string(),z.tuple([z.number().positive(),z.number().positive()])).optional(),
    SCHD拆股:z.boolean().optional(),
    持股:z.record(z.string(),z.record(z.string(),z.number().nonnegative())),
    到账:z.record(z.string(),z.object({日期:z.string(),股数:z.number(),税前:z.number(),净额:z.number(),再投:z.number().optional()})),
    税率:z.record(z.string(),z.number().min(0).max(100)).optional(),再投:z.boolean().optional(),
  }).optional(),
  卖出汇总:z.record(z.string(),z.object({本金:z.number().nonnegative(),盈亏:z.number()})).optional(), 历史缺失:z.boolean().optional(),
  盈亏线:z.array(z.number()), 提示:z.string().optional(),
  最近成交:z.array(z.object({日期:z.string(),操作:z.string(),名称:z.string().optional(),代码:z.string(),股数:z.number(),价格:z.number(),盈亏:z.number().optional()})),
  指令:z.array(InvestmentOrder),
  待结算:z.array(InvestmentOrder).optional(),
};

const PlayerCultivationFields = {
  境界: z.string().prefault('未引气（凡躯）'),
  灵气感应: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
  灵根资质: z.string().prefault('未测'),
  体质: z.string().prefault('未明'),
  功法与秘术: z.array(z.string()).prefault([]),
  法器与灵物: z.array(z.string()).prefault([]),
  修行状态: z.string().prefault('平顺'),
};

export const Schema = z.object({
  // 初始变量一律为空/0/false：不同开场白的时间、地点、在场角色不同，
  // 由第一轮 AI 依据开场白与玩家设定补齐，之后按 变量更新规则 推进。
  世界: z.object({
    当前校区: z.string().prefault(''),      // '暨阳中学' | '香港大学' | ''（旧档空值兼容视为暨阳中学）
    起始年份: z.string().prefault(''),      // 开局设定写入，如 '2020'；学期/毕业按此推算
    日期: z.string().prefault(''),
    星期: z.string().prefault(''),
    时间段: z.string().prefault(''),
    天气: z.string().prefault(''),
    当前位置: z.string().prefault(''),
    所在区域: z.string().prefault(''),   // 校园 | 周边 | 城区 | 家 | 其他
  }).prefault({}),

  剧情: z.object({
    当前事件: z.string().prefault(''),
    当前nsfw: z.coerce.boolean().prefault(false),
    校园活动: z.string().prefault(''),
    学期: z.string().prefault(''),       // 高二上 | 高二下 | 暑假 | 高三上 | 高三下 | 已毕业
    关系确立: z.array(z.string()).optional(),
    当日好感增量: z.object({ 日期: z.string(), 已用: z.record(z.string(), z.number().int().min(0).max(100)) }).optional(),
    灵气复苏: z.object({ 已开启: z.preprocess(v => v === true || v === 'true' || v === 1, z.boolean()), 开启日期: z.string(), 阶段: z.string(), 节奏: z.string().optional() }).optional(),
  }).prefault({}),

  校园: z.object({
    有效公告: z.array(CampusPost).transform(posts => posts.slice(-3)).prefault([]),
    动态流: z.array(CampusPost).transform(posts => posts.slice(-5)).prefault([]),
    日程: z.record(z.string(), z.object({
      状态: z.enum(['已确认', '已结束', '已撤销']),
      开始: z.string().optional(),
      结束: z.string().optional(),
    })).prefault({}),
    // Keep the field readable until the first MVU update migrates the snapshot.
    消息: z.array(CampusPost).optional(),
  }).prefault({}),

  苏晚棠: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault(''),
    NSFW: z.coerce.boolean().prefault(false),
    当前境界: z.string().optional(),
    灵根: z.string().optional(),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  温书语: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault(''),
    NSFW: z.coerce.boolean().prefault(false),
    当前境界: z.string().optional(),
    灵根: z.string().optional(),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  沈若微: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    信任度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    触发家庭话题: z.coerce.boolean().prefault(false),
    关系阶段: z.string().prefault(''),
    NSFW: z.coerce.boolean().prefault(false),
    当前境界: z.string().optional(),
    灵根: z.string().optional(),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  慕佳芊: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault(''),
    NSFW: z.coerce.boolean().prefault(false),
    当前境界: z.string().optional(),
    灵根: z.string().optional(),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  陈芷汀: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault(''),
    NSFW: z.coerce.boolean().prefault(false),
    当前境界: z.string().optional(),
    灵根: z.string().optional(),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  虞淑婉: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault(''),
    NSFW: z.coerce.boolean().prefault(false),
    当前境界: z.string().optional(),
    灵根: z.string().optional(),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  许念安: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    控制欲: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('表面'),
    NSFW: z.coerce.boolean().prefault(false),
    当前境界: z.string().optional(),
    灵根: z.string().optional(),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  云清晏: z.object({
    是否在场: z.coerce.boolean().optional(),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).optional(),
    关系阶段: z.string().optional(),
    NSFW: z.coerce.boolean().optional(),
    当前境界: z.string().optional(),
    伤势余韵: z.string().optional(),
    当前上装: z.string().optional(),
    当前下装: z.string().optional(),
    所在位置: z.string().optional(),
    动作: z.string().optional(),
    心情: z.string().optional(),
    内心独白: z.string().optional(),
  }).optional(),

  谢昭宁: z.object({
    是否在场: z.coerce.boolean().optional(),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).optional(),
    关系阶段: z.string().optional(),
    NSFW: z.coerce.boolean().optional(),
    当前境界: z.string().optional(),
    当前上装: z.string().optional(),
    当前下装: z.string().optional(),
    所在位置: z.string().optional(),
    动作: z.string().optional(),
    心情: z.string().optional(),
    内心独白: z.string().optional(),
  }).optional(),

  梁芷澄: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  周嘉欣: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  林清禾: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  顾以宁: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  沈砚秋: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('师生'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  伊丽莎白: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  叶咏诗: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  陆舒然: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  黎思琪: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('戒备'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  傅清岚: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('端方'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  徐苡晴: z.object({
    是否在场: z.coerce.boolean().prefault(false),
    好感度: z.coerce.number().transform(v => _.clamp(v, 0, 100)).prefault(0),
    关系阶段: z.string().prefault('初识'),
    NSFW: z.coerce.boolean().prefault(false),
    当前上装: z.string().prefault(''),
    当前下装: z.string().prefault(''),
    所在位置: z.string().prefault(''),
    动作: z.string().prefault(''),
    心情: z.string().prefault(''),
    内心独白: z.string().prefault(''),
  }).optional(),

  主角: z.object({
    姓名: z.string().prefault(''),
    年龄: z.string().prefault(''),
    出生日期: z.string().prefault(''),     // 仅记录本人确认的日期，允许空白
    性别: z.string().prefault(''),
    班级: z.string().prefault(''),
    当前位置: z.string().prefault(''),
    外貌: z.string().prefault(''),
    性格: z.string().prefault(''),
    技能: z.record(z.string(), z.enum(['初步','熟练','大成','大师'])).optional(),
    科研: z.preprocess(value => migrateResearch.parse(value), z.object(ResearchFields)).optional(),
    投资: z.object(InvestmentFields).optional(),
    钱包: z.object({人民币: z.number().nonnegative().optional(), 港币: z.number().nonnegative().optional(), 美元: z.number().nonnegative().optional()}).optional(),
    总资产: z.string().optional(),
    擅长与学业: z.string().prefault(''),
    家庭背景: z.string().prefault(''),
    修行: z.object(PlayerCultivationFields).optional(),
  }).prefault({}),
}).prefault({});

export type Schema = z.output<typeof Schema>;
