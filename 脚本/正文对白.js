// 暨阳正文：装饰已渲染的对白和对应楼层的场景，不改聊天原文、草稿或 MVU。
// API依据：SillyTavern 1.19.0 st-context.js / StreamingProcessor；Tavern Helper 4.12.2。
(() => {
  'use strict';
  let host = window;
  try { if (window.top.document) host = window.top; } catch (_) {}
  const doc = host.document;
  const KEY = '__jyDialogue';
  const AVATAR_EVENT = 'jy-avatar-changed';
  const THEME_KEY = 'jy-status-theme';
  const THEME_EVENT = 'jy-status-theme-changed';
  const ALBUM_OPEN_EVENT = 'jy-open-character-album';
  host[KEY]?.destroy();
  // JY_SCENES_BEGIN
  const scenes = {"places":[["高二重点班教室",["八班","高二（8）班","高二(8)班","高三八班","高三教室","教学楼","教室"],"corridor",false,"暨阳中学"],["高二教师办公室（英语组）",["英语办公室","英语组","教师办公室"],"office",false,"暨阳中学"],["操场",["篮球场","跑道"],"sports",false,"暨阳中学"],["操场器材室",["操场器材室"],"equipment",false,"暨阳中学"],["音乐教室",["音乐教室"],"music",false,"暨阳中学"],["礼堂后台",["礼堂后台"],"arts",false,"暨阳中学"],["图书馆",["借还台","文学社长桌","旧书库"],"library",false,"暨阳中学"],["天台",["楼顶","天台铁门"],"roof",false,"暨阳中学"],["食堂",["小炒窗口","食堂后门"],"canteen",false,"暨阳中学"],["小花园",["鹅卵石路","花园长椅"],"garden",false,"暨阳中学"],["实验楼",["竞赛自习室","竞赛教室","物理实验室"],"lab",false,"暨阳中学"],["行政楼",["年级组会议室","家长接待室","校长室","校长办公室","教务处"],"admin",false,"暨阳中学"],["暨阳路校门口",["校门口","校门公交站","公交站","暨阳路"],"bus",false,"暨阳中学"],["雄风老商场",["雄风商场","老雄风","雄风"],"mall",false,"暨阳中学"],["KFC与正新鸡排",["肯德基","KFC","正新鸡排"],"kfc",false,"暨阳中学"],["青悦城",["无招牌咖啡馆","青悦城四楼"],"qing",false,"暨阳中学"],["遇见奶茶店",["遇见奶茶","遇见店"],"tea",false,"暨阳中学"],["晨光文具复印店",["晨光文具","复印店","文印店"],"copyshop",false,"暨阳中学"],["浣江步道",["浣江边","浦阳江","浦阳江边","河边步道","浣江路"],"river",false,"暨阳中学"],["老城生活圈",["老城窄巷","老城","艮塔公园","次坞打面"],"oldtown",false,"暨阳中学"],["西施故里与御江湾",["西施故里","御江湾"],"heritage",false,"暨阳中学"],["城东万风新天地",["万风新天地","万风"],"east",false,"暨阳中学"],["万达宝龙商圈",["万达广场","宝龙广场","万达","宝龙"],"wanda",false,"暨阳中学"],["老鹰山",["老鹰山步道","老鹰山山脚","听风亭","老鹰山观景台"],"mountain",false,"暨阳中学"],["暨阳站",["高铁站","暨阳火车站"],"station",false,"暨阳中学"],["老鹰山归元眼",["归元眼","太微云岫宗遗殿","太微云岫宗山门","听风归元窍","荒径枯井"],"guiyuan",true,"暨阳中学"],["浙江大学紫金港校区",["浙大紫金港","紫金港校区","浙大管理学院"],"zju",true,"暨阳中学"],["钱塘谢氏剑庐",["钱塘剑庐","谢氏剑庐","六和塔镇江古眼","镇江古眼","钱塘潮汐秘市","钱塘秘市"],"qtxie",true,"暨阳中学"],["西溪葛氏丹霞",["西溪葛氏","抱朴丹霞小洞天","葛氏丹霞","古方药庄"],"xixige",true,"暨阳中学"],["南屏法华禅院",["南屏古刹","法华禅院","南屏古寺"],"nanping",true,"暨阳中学"],["魔都苏氏水府",["沧溟水府","苏氏水府","魔都苏氏","东海苏家"],"shsufu",true,"暨阳中学"],["申城天星钟氏",["静安古钟阁","天星钟氏","申城钟氏"],"shzhong",true,"暨阳中学"],["崇明归墟海坛",["崇明归墟","崇明东滩海坛","东海蓬莱","蓬莱仙岛","方丈仙岛","瀛洲仙岛"],"penglai",true,"暨阳中学"],["四明赤水剑宗",["四明山","赤水剑宗","四明山赤水剑宗"],"siming",true,"暨阳中学"],["天台赤城洞天",["天台山","天台赤城","赤城洞天"],"tiantai",true,"暨阳中学"],["天目灵虚宫",["天目山","西天目山","灵虚宫"],"tianmu",true,"暨阳中学"],["茅山上清宗",["茅山","上清洞天","茅山山门","上清宗"],"maoshan",true,"暨阳中学"],["龙虎山天师府",["龙虎山","龙虎山张氏","天师府"],"longhu",true,"暨阳中学"],["武当山紫霄宫",["武当山","武当","紫霄宫"],"wudang",true,"暨阳中学"],["终南山楼观台",["终南山","楼观台","终南隐修地"],"zhongnan",true,"暨阳中学"],["青城山丈人洞天",["青城山","青城丈人峰","丈人洞天"],"qingcheng",true,"暨阳中学"],["西域昆仑祖脉",["昆仑祖脉","昆仑山","西域昆仑"],"kunlun",true,"暨阳中学"],["本部大楼与陆佑堂",["本部大楼","陆佑堂","Loke Yew Hall","Main Building","太古桥"],"hku-main-building",false,"香港大学"],["百周年校园与智华馆",["百周年校园","智华馆","Chi Wah","郑裕彤楼","主图书馆","HKU站","香港大学站"],"hku-chi-wah",false,"香港大学"],["钮鲁诗楼建筑Studio",["钮鲁诗楼","Knowles","Studio","建筑学院"],"hku-architecture-studio",false,"香港大学"],["薄扶林老牌舍堂Hall",["舍堂","Hall","Common Room","Dining Hall","宵夜档"],"hku-pok-fu-lam-hall",false,"香港大学"],["西环石塘咀与茶餐厅",["石塘咀","茶餐厅","冰室","大排档","熟食中心","皇后大道西","山道"],"hku-shek-tong-tsui",false,"香港大学"],["坚尼地城海旁与唐楼",["坚尼地城","科士街","旧唐楼","唐楼","天台房","海旁","海景公寓","新海旁","爹核士街"],"hku-kennedy-town",false,"香港大学"],["中环与兰桂坊",["中环","兰桂坊","半山","自动扶梯","罗便臣道","Soho"],"hku-central-lan-kwai-fong",false,"香港大学"],["铜锣湾与维港夜景",["铜锣湾","时代广场","SOGO","诚品","维港","维多利亚港","湾仔"],"hku-victoria-harbour",false,"香港大学"]],"photos":{"office":["高二教师办公室（英语组）的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/office.webp"],"canteen":["食堂的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/canteen.webp"],"music":["音乐教室的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/music.webp"],"qing":["青悦城的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/qing.webp"],"mall":["雄风老商场的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/mall.webp"],"tea":["遇见奶茶店的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/tea.webp"],"heritage":["西施故里与御江湾的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/heritage.webp"],"admin":["行政楼的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/admin.webp"],"oldtown":["老城生活圈的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/oldtown.webp"],"river":["浣江步道的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/river.webp"],"station":["暨阳站的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/station.webp"],"equipment":["操场器材室的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/equipment.webp"],"garden":["小花园的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/garden.webp"],"lab":["实验楼的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/lab.webp"],"roof":["天台的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/roof.webp"],"east":["城东万风新天地的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/east.webp"],"wanda":["万达宝龙商圈的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/wanda.webp"],"kfc":["KFC与正新鸡排的场景照","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/kfc.webp"],"copyshop":["暑假午后的晨光文具复印店","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/copyshop.webp"],"arts":["艺术周彩排前从侧幕望向舞台","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/arts.webp"],"sports":["体育周开赛前的篮球场","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/sports.webp"],"mountain":["雨后老鹰山的听风亭与步道","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/mountain.webp"],"corridor":["雨后湿润的教学楼连廊","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/corridor.webp"],"library":["图书馆靠窗长桌，旧书上放着一张还书单","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/library.webp"],"bus":["傍晚亮起灯的校门公交站","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@e450d24017cd3fed4bb069b3699ec8f589f32382/statusbar/scenes/bus.webp"],"guiyuan":["老鹰山归元眼的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/guiyuan.webp"],"zju":["浙江大学紫金港校区的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/zju.webp"],"qtxie":["钱塘谢氏剑庐的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/qtxie.webp"],"xixige":["西溪葛氏丹霞的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/xixige.webp"],"nanping":["南屏法华禅院的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/nanping.webp"],"shsufu":["魔都苏氏水府的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/shsufu.webp"],"shzhong":["申城天星钟氏的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/shzhong.webp"],"penglai":["崇明归墟海坛的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/penglai.webp"],"siming":["四明赤水剑宗的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/siming.webp"],"tiantai":["天台赤城洞天的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/tiantai.webp"],"tianmu":["天目灵虚宫的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/tianmu.webp"],"maoshan":["茅山上清宗的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/maoshan.webp"],"longhu":["龙虎山天师府的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/longhu.webp"],"wudang":["武当山紫霄宫的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/wudang.webp"],"zhongnan":["终南山楼观台的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/zhongnan.webp"],"qingcheng":["青城山丈人洞天的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/qingcheng.webp"],"kunlun":["西域昆仑祖脉的场景插图","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/cultivation/kunlun.webp"],"hku-main-building":["香港大学本部大楼的红砖拱廊","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/main-building.webp"],"hku-chi-wah":["黄昏的百周年校园与智华馆","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/chi-wah.webp"],"hku-architecture-studio":["钮鲁诗楼的深夜建筑工作室","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/architecture-studio.webp"],"hku-pok-fu-lam-hall":["薄扶林舍堂的交谊室","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/pok-fu-lam-hall.webp"],"hku-shek-tong-tsui":["石塘咀茶餐厅与街外电车","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/shek-tong-tsui.webp"],"hku-kennedy-town":["坚尼地城海旁日落","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/kennedy-town.webp"],"hku-central-lan-kwai-fong":["入夜的中环斜街与兰桂坊","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/central-lan-kwai-fong.webp"],"hku-victoria-harbour":["从湾仔海滨望向维港夜景","https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/statusbar/scenes/hku/victoria-harbour.webp"]},"portraits":{"梁芷澄":"albums/v1/hku/liangzhicheng.webp","周嘉欣":"albums/v1/hku/zhoujiaxin.webp","林清禾":"albums/v1/hku/linqinghe-new.webp","顾以宁":"albums/v1/hku/guyining-new.webp","沈砚秋":"albums/v1/hku/shenyanqiu.webp","伊丽莎白":"albums/v1/hku/elizabeth.webp","陆舒然":"albums/v1/hku/lushuran.webp","黎思琪":"albums/v1/hku/laisiqi.webp","傅清岚":"albums/v1/hku/fuqinglan.webp","徐苡晴":"albums/v1/hku/xuyiqing.webp","叶咏诗":"albums/v1/hku/yeyongshi.webp","许浩然":"albums/v1/hku/xuhaoran.webp","陈子轩":"albums/v1/hku/chenzixuan.webp","张家俊":"albums/v1/hku/zhangjiajun.webp","冯耀祖":"albums/v1/hku/fengyaozu.webp","郑芷晴":"albums/v1/hku/zhengzhiqing.webp"}};
  // JY_SCENES_END
  const normalizePlace = value => value.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
  const placeAliases = scenes.places.flatMap(([name, aliases, key, dlc, campus]) =>
    [name, ...aliases].filter(Boolean).map(alias => [normalizePlace(alias), key, dlc, campus])
  ).sort((a, b) => b[0].length - a[0].length);
  const scenery = new Set();
  const failedScenes = new WeakMap();
  const subscriptions = [];
  const defaults = {
    '苏晚棠': 'statusbar/v2/avatars/xiaoqiang.png',
    '温书语': 'statusbar/v2/avatars/shuyu.png',
    '沈若微': 'statusbar/v2/avatars/youchu.png',
    '许念安': 'statusbar/v2/avatars/nianan.png',
    '慕佳芊': 'statusbar/v2/avatars/jiaqian.png',
    '陈芷汀': 'statusbar/v2/avatars/zhiting.png',
    '虞淑婉': 'statusbar/v1/avatars/shuwan.png',
    '云清晏': 'albums/v1/yunqingyan/campus.webp',
    '谢昭宁': 'albums/v1/xiezhaoning/campus.webp',
    '吴臻臻': 'statusbar/v2/avatars/wuzhenzhen.webp',
    '俞嘉豪': 'statusbar/v2/avatars/yujiahao.webp',
    ...scenes.portraits,
  };
  const reserved = new Set(['旁白', '系统', '状态', '状态栏', '选项', '规则', '内心独白']);
  // 模型偶尔会用称呼写标签，映射回标准角色名，才能命中同名头像缓存。
  const nameAliases = {
    '小天女': '苏晚棠', '书语': '温书语', '若微': '沈若微',
    '念安': '许念安', '安安': '许念安', '学习委员': '许念安',
    '吴班长': '吴臻臻', '嘉豪': '俞嘉豪',
    '佳芊': '慕佳芊', '慕老师': '慕佳芊', '英语老师': '慕佳芊',
    '芷汀': '陈芷汀', '虞校长': '虞淑婉', '校长': '虞淑婉', '淑婉': '虞淑婉',
    '清晏': '云清晏', '圣女': '云清晏', '云圣女': '云清晏', '云师姐': '云清晏',
    '昭宁': '谢昭宁', '谢大小姐': '谢昭宁', '剑庐小公主': '谢昭宁',
    '芷澄': '梁芷澄', 'Ashley': '梁芷澄',
    '嘉欣': '周嘉欣', 'Kayan': '周嘉欣',
    '清禾': '林清禾', 'Qinghe': '林清禾',
    '以宁': '顾以宁', 'Vesper': '顾以宁',
    '砚秋': '沈砚秋', '沈老师': '沈砚秋', '沈博士': '沈砚秋', 'Dr. Shum': '沈砚秋', 'Yanqiu': '沈砚秋',
    'Elizabeth': '伊丽莎白', 'Liz': '伊丽莎白', 'Lizzie': '伊丽莎白', 'Elizabeth Laurent': '伊丽莎白',
    '咏诗': '叶咏诗', 'Wincy': '叶咏诗',
    '舒然': '陆舒然', 'Amber': '陆舒然', 'Amber Lu': '陆舒然',
    '清岚': '傅清岚', '梁太': '傅清岚', 'Catherine': '傅清岚', 'Mrs. Leung': '傅清岚', '傅女士': '傅清岚',
    '苡晴': '徐苡晴', 'Mina': '徐苡晴', 'Mina Hsu': '徐苡晴', '小晴': '徐苡晴',
    '阿浩': '许浩然', '浩然': '许浩然',
    '子轩': '陈子轩', 'Marcus': '陈子轩',
  };
  const PLAYER_ALIASES = new Set(['主角', '玩家', 'user', '我', '你']);
  const CHARACTER_TONES = {
    '苏晚棠': { ink: '#c95b42', edge: '#e9c1b7', bg: '#fff8f6' },
    '温书语': { ink: '#3c7399', edge: '#bdd6e6', bg: '#f6fafd' },
    '沈若微': { ink: '#8a6d52', edge: '#dfcfb9', bg: '#fcf9f4' },
    '许念安': { ink: '#4f688a', edge: '#c3cfe0', bg: '#f7f9fc' },
    '慕佳芊': { ink: '#b3741e', edge: '#ead2ad', bg: '#fdf9f2' },
    '陈芷汀': { ink: '#b4456c', edge: '#e8becd', bg: '#fdf6f9' },
    '虞淑婉': { ink: '#2e5950', edge: '#bfd5cf', bg: '#f6faf8' },
    '云清晏': { ink: '#1d6b61', edge: '#b5d8cf', bg: '#f4fbf9' },
    '谢昭宁': { ink: '#2b5f75', edge: '#b8d3de', bg: '#f4f9fc' },
    '吴臻臻': { ink: '#3b4b5c', edge: '#c3cdd6', bg: '#f6f8fa' },
    '俞嘉豪': { ink: '#6f6653', edge: '#dbd3c3', bg: '#faf8f4' },
    '梁芷澄': { ink: '#3b5278', edge: '#c2cde0', bg: '#f6f8fc' },
    '周嘉欣': { ink: '#c96235', edge: '#ecc8b5', bg: '#fff8f4' },
    '林清禾': { ink: '#2e7060', edge: '#bedbd3', bg: '#f5fbf9' },
    '顾以宁': { ink: '#68488c', edge: '#d3c2e6', bg: '#faf7fd' },
    '沈砚秋': { ink: '#2b5954', edge: '#bdd6d2', bg: '#f5faf9' },
    '伊丽莎白': { ink: '#2f6f99', edge: '#b8d7eb', bg: '#f4faff' },
    '许浩然': { ink: '#46695a', edge: '#c5d8cf', bg: '#f6faf8' },
    '陈子轩': { ink: '#3c4354', edge: '#c8cdd8', bg: '#f7f8fb' },
    '叶咏诗': { ink: '#5f6478', edge: '#cfd2de', bg: '#f8f8fc' },
    '陆舒然': { ink: '#b56576', edge: '#e4c2ca', bg: '#fdf6f8' },
    '傅清岚': { ink: '#7d2948', edge: '#dcb8c5', bg: '#fdf5f8' },
    '徐苡晴': { ink: '#c25e38', edge: '#ecc4b4', bg: '#fff8f4' },
  };
  function canonicalName(name) {
    return Object.hasOwn(defaults, name) ? name : (nameAliases[name] || name);
  }
  const mounted = new Map();
  const rowPool = new Map();
  let lastKnownPlayerName = '';
  let streamFallbackActive = false;
  let syncing = false;
  let timer = null;
  let stopped = false;
  const style = doc.createElement('style');
  style.dataset.jyDialogueStyle = '';
  style.textContent = `
    [data-jy-scene] { position:relative; display:block; overflow:hidden; isolation:isolate; margin:0 0 14px; height:clamp(92px, 18vw, 158px); border:1px solid rgba(30,86,76,.18); border-radius:12px; background:#243832; box-shadow:0 6px 18px rgba(24,42,37,.1); }
    [data-jy-scene]::after { content:""; position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .25s ease; }
    [data-jy-scene][data-jy-mood="dawn"] img { filter:saturate(1.06) brightness(1.04) contrast(0.98); }
    [data-jy-scene][data-jy-mood="dawn"]::after { opacity:1; background:linear-gradient(135deg, rgba(255,204,148,.22), transparent 55%, rgba(120,175,210,.14)); }
    [data-jy-scene][data-jy-mood="dusk"] img { filter:saturate(1.16) sepia(.14) contrast(1.03); }
    [data-jy-scene][data-jy-mood="dusk"]::after { opacity:1; background:linear-gradient(145deg, rgba(236,142,74,.28), rgba(140,58,88,.14) 58%, rgba(22,18,34,.28)); }
    [data-jy-scene][data-jy-mood="night"] img { filter:brightness(.76) contrast(1.08) saturate(.94); }
    [data-jy-scene][data-jy-mood="night"]::after { opacity:1; background:linear-gradient(180deg, rgba(16,24,52,.28), rgba(10,14,28,.48)); }
    [data-jy-scene][data-jy-mood="rain"] img { filter:saturate(.82) brightness(.88) contrast(1.06); }
    [data-jy-scene][data-jy-mood="rain"]::after { opacity:1; background:linear-gradient(165deg, rgba(114,148,176,.22), rgba(18,30,44,.34)); }
    [data-jy-scene] img { display:block; width:100%; height:100%; object-fit:cover; margin:0; border:0; transition:filter .25s ease; }
    [data-jy-scene] figcaption { position:absolute; z-index:1; inset:auto 0 0; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:22px 13px 9px; color:#fff; background:linear-gradient(transparent,#152420e0); text-align:left; text-indent:0; font-size:.82em; font-weight:700; }
    [data-jy-scene] .jy-scene-meta { padding:2px 8px; border-radius:999px; background:rgba(255,255,255,.16); font-size:.88em; font-weight:600; white-space:nowrap; }
    [data-jy-dialogue-source] { display:none!important; }
    [data-jy-dialogue-render] { display:block; }
    [data-jy-dialogue-row] { --jy-ink:#1e564c; --jy-edge:#c3d6cf; --jy-bg:#faf7f0; display:flex; align-items:flex-start; gap:12px; margin:18px 0; max-width:100%; min-width:0; text-indent:0; text-align:left; line-height:1.8; }
    [data-jy-dialogue-row] * { box-sizing:border-box; }
    [data-jy-dialogue-row][data-player=true] { flex-direction:row-reverse; --jy-ink:#8a562d; --jy-edge:#e3c9b0; --jy-bg:#fff8ef; }
    [data-jy-dialogue-avatar] { flex:0 0 88px; width:88px; height:auto; position:relative; display:grid; place-items:center; overflow:hidden; border:1.5px solid var(--jy-edge); border-radius:10px; background:color-mix(in srgb, var(--jy-ink) 10%, #ffffff); color:var(--jy-ink); font-family:ui-serif,"Noto Serif SC","Songti SC",serif; font-size:24px; font-weight:800; box-shadow:0 4px 12px rgba(24,42,37,.09); cursor:pointer; transition:transform .16s ease, box-shadow .16s ease; }
    [data-jy-dialogue-avatar]:hover { transform:scale(1.03); box-shadow:0 6px 16px rgba(24,42,37,.16); }
    [data-jy-dialogue-avatar]:not(:has(img)) { aspect-ratio:1; }
    [data-jy-dialogue-avatar]:has(img) [data-jy-dialogue-fallback] { display:none; }
    #chat [data-jy-dialogue-avatar] img { display:block; width:100%; height:auto; max-height:none; margin:0; border:0; border-radius:10px; }
    [data-jy-dialogue-bubble] { display:block; min-width:0; max-width:min(680px, calc(100% - 100px)); padding:11px 16px 13px; background:var(--jy-bg); border:1px solid var(--jy-edge); border-radius:4px 14px 14px 14px; color:#1e2a27; overflow-wrap:anywhere; white-space:pre-wrap; font-size:1em; box-shadow:0 3px 10px rgba(24,42,37,.06); transition:background .18s ease, border-color .18s ease, color .18s ease; }
    [data-player=true] [data-jy-dialogue-bubble] { background:#fff8ef; border-radius:14px 4px 14px 14px; }
    [data-jy-dialogue-name] { display:block; color:var(--jy-ink); font-size:.82em; font-weight:750; margin-bottom:3px; }
    [data-jy-dialogue-body] { display:block; }
    html[data-jy-theme="dark"] [data-jy-scene] { border-color:rgba(164,192,216,.24); box-shadow:0 8px 24px rgba(0,0,0,.38); }
    html[data-jy-theme="dark"] [data-jy-dialogue-avatar] { background:color-mix(in srgb, var(--jy-ink) 18%, #1a2130); border-color:color-mix(in srgb, var(--jy-ink) 42%, rgba(255,255,255,.16)); color:color-mix(in srgb, var(--jy-ink) 74%, #ffffff); box-shadow:0 5px 16px rgba(0,0,0,.36); }
    html[data-jy-theme="dark"] [data-jy-dialogue-bubble] { background:color-mix(in srgb, var(--jy-ink) 14%, #141923); border-color:color-mix(in srgb, var(--jy-ink) 38%, rgba(255,255,255,.12)); border-left:3px solid var(--jy-ink); color:#edf2f7; box-shadow:0 4px 16px rgba(0,0,0,.34); }
    html[data-jy-theme="dark"] [data-jy-dialogue-name] { color:color-mix(in srgb, var(--jy-ink) 72%, #ffffff); }
    html[data-jy-theme="dark"] [data-jy-dialogue-row][data-player=true] [data-jy-dialogue-bubble] { background:#231e18; border-color:rgba(235,182,118,.34); border-left-width:1px; border-right:3px solid #e5a95c; color:#f6efe6; }
    html[data-jy-theme="dark"] [data-jy-dialogue-row][data-player=true] [data-jy-dialogue-name] { color:#f2c484; }
    @media(max-width:480px) {
      [data-jy-dialogue-row] { gap:8px; margin:14px 0; }
      [data-jy-dialogue-avatar] { flex-basis:68px; width:68px; font-size:20px; }
      [data-jy-dialogue-bubble] { max-width:calc(100% - 76px); padding:9px 11px; }
    }
  `;
  style.textContent += `
    #chat [data-jy-clock]{--accent:#246456;display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;margin:14px 0 18px;color:inherit;font:500 .86em/1.6 system-ui,sans-serif;text-indent:0;font-variant-numeric:tabular-nums}
    #chat [data-jy-clock][data-hk=true]{--accent:#675190}
    html[data-jy-theme=dark] #chat [data-jy-clock]{--accent:#96dcc9}
    html[data-jy-theme=dark] #chat [data-jy-clock][data-hk=true]{--accent:#d7bffa}
    #chat [data-jy-clock] time{display:inline-flex;align-items:center;gap:7px;background:color-mix(in srgb,var(--accent) 10%,transparent);color:var(--accent);padding:3px 11px;border-radius:7px;font-weight:650}
    #chat [data-jy-clock] time:before{content:"";width:12px;height:12px;border:1.5px solid;border-radius:50%;background:linear-gradient(currentColor,currentColor) center 25%/1px 5px no-repeat,linear-gradient(currentColor,currentColor) 70% 55%/4px 1px no-repeat}
    #chat [data-jy-clock]:after{content:"";flex:1;height:1px;background:currentColor;opacity:.2}
    html[data-jy-reading=raw] #chat [data-jy-clock]{display:none}

    #chat [data-jy-dialogue-bubble]{line-height:1.85}
    html[data-jy-avatar=no] #chat [data-jy-dialogue-bubble]{max-width:100%}
    html[data-jy-reading=simple] #chat [data-jy-dialogue-bubble]{background:transparent!important;color:inherit!important;box-shadow:none;border:0;padding:0}
    html[data-jy-reading=simple] #chat [data-jy-dialogue-name]{font-weight:600;font-size:.88em;margin-bottom:3px;color:inherit;opacity:.8}
    html[data-jy-reading=raw] #chat [data-jy-dialogue-source]{display:inline!important}
    html[data-jy-reading=raw] #chat [data-jy-dialogue-render],html[data-jy-photo=no] #chat [data-jy-scene],html[data-jy-avatar=no] #chat [data-jy-dialogue-avatar],#chat [data-jy-repeat=true]{display:none!important}
    html[data-jy-motion=no] #chat :is([data-jy-dialogue-row],[data-jy-scene],[data-jy-dialogue-avatar]){animation:none!important;transition:none!important;transform:none!important}
  `;
  doc.head.append(style);
  function readingPrefs() {
    const d = doc.documentElement.dataset;
    try {
      const pref = key => host.localStorage.getItem('jy-cinema:'+key);
      d.jyReading = pref('reading') || 'cinema';
      d.jyPhoto = d.jyReading === 'cinema' ? pref('photo') || 'yes' : 'no';
      d.jyAvatar = d.jyReading === 'cinema' ? pref('avatar') || 'yes' : 'no';
      d.jyMotion = host.matchMedia?.('(prefers-reduced-motion:reduce)')?.matches ? 'no' : pref('motion') || 'yes';
    } catch (_) {}
  }
  readingPrefs();
  host.addEventListener('jy-reading-changed',readingPrefs);

  function syncTheme() {
    let theme = '';
    try { theme = host.localStorage.getItem(THEME_KEY) || ''; } catch (_) {}
    if (theme !== 'dark' && theme !== 'light') {
      theme = host.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
    }
    doc.documentElement.dataset.jyTheme = theme;
  }
  syncTheme();

  const INLINE_CLOSED_RE = /\{([^{}\n<>]{1,40})\}\s*[:：]?\s*(?:「([^「」\n]+)」|“([^“”\n]+)”|"([^"\n]+)")/gu;
  const TAIL_OPEN_RE = /\{([^{}\n<>]{1,40})\}\s*[:：]?\s*(?:「([^「」\n]*)|“([^“”\n]*)|"([^"\n]*))$/u;

  function parseLineSegments(raw, allowUnclosed) {
    const segments = [];
    let hasDialogue = false;
    let cursor = 0;
    let match;
    INLINE_CLOSED_RE.lastIndex = 0;
    while ((match = INLINE_CLOSED_RE.exec(raw))) {
      const name = match[1].trim();
      if (!name || reserved.has(name)) continue;
      if (match.index > cursor) {
        segments.push({ type: 'text', start: cursor, end: match.index, text: raw.slice(cursor, match.index) });
      }
      segments.push({
        type: 'dialogue',
        name,
        body: match[2] ?? match[3] ?? match[4],
        open: false,
      });
      hasDialogue = true;
      cursor = match.index + match[0].length;
    }
    if (allowUnclosed && cursor < raw.length) {
      const tail = raw.slice(cursor);
      const openMatch = tail.match(TAIL_OPEN_RE);
      const openName = openMatch?.[1].trim();
      if (openMatch && openName && !reserved.has(openName)) {
        const openAt = cursor + openMatch.index;
        if (openAt > cursor) {
          segments.push({ type: 'text', start: cursor, end: openAt, text: raw.slice(cursor, openAt) });
        }
        segments.push({
          type: 'dialogue',
          name: openName,
          body: openMatch[2] ?? openMatch[3] ?? openMatch[4] ?? '',
          open: true,
        });
        hasDialogue = true;
        cursor = raw.length;
      }
    }
    if (!hasDialogue) return null;
    if (cursor < raw.length) {
      segments.push({ type: 'text', start: cursor, end: raw.length, text: raw.slice(cursor) });
    }
    return segments;
  }

  function sliceNodes(nodes, start, end) {
    const out = [];
    let pos = 0;
    function walk(node) {
      if (pos >= end) return null;
      if (node.nodeType === 3) {
        const text = node.textContent || '';
        const len = text.length;
        const from = Math.max(0, start - pos);
        const to = Math.min(len, end - pos);
        pos += len;
        if (to > from) return doc.createTextNode(text.slice(from, to));
        return null;
      }
      if (node.nodeType === 1) {
        const clone = node.cloneNode(false);
        for (const child of node.childNodes) {
          const piece = walk(child);
          if (piece) clone.append(piece);
        }
        return clone.childNodes.length ? clone : null;
      }
      return null;
    }
    for (const node of nodes) {
      const piece = walk(node);
      if (piece) out.push(piece);
    }
    return out;
  }

  function safeSource(src) {
    return typeof src === 'string' && (/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(src) || /^https?:\/\//i.test(src));
  }

  function avatarSources(name) {
    const sources = [];
    try {
      const cached = host.localStorage.getItem('jy-avatar:' + name);
      if (safeSource(cached)) sources.push(cached);
    } catch (_) {}
    if (!sources.length) {
      try {
        const mem = host.__jyAvatarCache && host.__jyAvatarCache[name];
        if (safeSource(mem)) sources.push(mem);
      } catch (_) {}
    }
    if (Object.hasOwn(defaults, name)) {
      sources.push('https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/' + defaults[name]);
      sources.push('https://cdn.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@main/' + defaults[name]);
      sources.push('https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/main/' + defaults[name]);
    }
    return sources;
  }

  function messageState(message) {
    try {
      const id = message?.getAttribute('mesid');
      const read = window.getVariables || host.TavernHelper?.getVariables;
      if (!id || !/^\d+$/.test(id) || typeof read !== 'function') return undefined;
      return read({ type: 'message', message_id: Number(id) })?.stat_data;
    } catch (_) { return undefined; }
  }

  function sceneFallbacks(url) {
    const base = 'https://testingcf.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@';
    const cdn = 'https://cdn.jsdelivr.net/gh/YangChen-cn/jiyang-school-assets@';
    const raw = 'https://raw.githubusercontent.com/YangChen-cn/jiyang-school-assets/';
    const normalized = String(url || '');
    const list = [
      normalized.startsWith(cdn) ? normalized.replace(cdn, base) : normalized,
      normalized.startsWith(base) ? normalized.replace(base, cdn) : (normalized.startsWith(cdn) ? normalized : normalized),
      normalized.replace(/^https:\/\/(?:testingcf|cdn)\.jsdelivr\.net\/gh\/YangChen-cn\/jiyang-school-assets@/, raw)
    ];
    return [...new Set(list.filter(Boolean))];
  }

  // 柏宝书的显示正则会先移除时间标签，从当前楼层正在展示的分支读取。
  function decorateClock(body, raw, state) {
    const current = body.querySelector(':scope > [data-jy-clock]');
    const text = typeof raw === 'string' ? raw : '';
    function parse(match) {
      if (!match) return;
      const [,y,m,d,h,min] = match.map(Number);
      const date = new Date(Date.UTC(y,m-1,d,h,min));
      if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m-1 || date.getUTCDate() !== d || h>23 || min>59) return;
      const day = y+'年'+m+'月'+d+'日';
      return { day, label:day+'  周'+'日一二三四五六'[date.getUTCDay()], hm:String(h).padStart(2,'0')+':'+match[5], stamp:+date };
    }
    const start = parse(text.match(/<bbs_start\b[^>]*>\s*(\d{4})[/-](\d\d?)[/-](\d\d?)\s+(\d\d?):(\d\d)\s*<\/bbs_start>/i));
    if (!start) return current?.remove();
    const end = parse(text.match(/<bbs_end\b[^>]*>\s*(\d{4})[/-](\d\d?)[/-](\d\d?)\s+(\d\d?):(\d\d)\s*<\/bbs_end>/i));
    let range = start.hm;
    if (end && end.stamp > start.stamp) range += start.day === end.day ? ' – '+end.hm : ' → '+end.day+' '+end.hm;
    const hk = String(state?.世界?.当前校区 === '香港大学');
    const key = start.label+range+hk;
    if (current?.dataset.jyClock === key) return;
    const line = doc.createElement('div');
    line.dataset.jyClock = key;
    line.dataset.hk = hk;
    const time = doc.createElement('time');
    time.textContent = range;
    line.append(start.label,time);
    current?.remove();
    const scene = body.querySelector(':scope > [data-jy-scene]');
    if (scene) scene.after(line);
    else body.prepend(line);
  }

  function decorateScene(body, state) {
    const location = state?.世界?.当前位置;
    const label = typeof location === 'string' ? location.trim() : '';
    const value = normalizePlace(label);
    const active = state?.剧情?.灵气复苏?.已开启 === true;
    const campus = state?.世界?.当前校区 === '香港大学' ? '香港大学' : '暨阳中学';
    const isCurrentStage = ([, , dlc, owner]) => owner === campus && (!dlc || active);
    const match = placeAliases.find(entry => isCurrentStage(entry) && value === entry[0])
      || placeAliases.find(entry => isCurrentStage(entry) && entry[0].length >= 3 && value.includes(entry[0]));
    const photo = match && scenes.photos[match[1]];
    const periodStr = String(state?.世界?.时间段 || state?.世界?.时段 || '').trim();
    const weatherStr = String(state?.世界?.天气 || '').trim();
    const mood = /雨|台风|风球|雾|雷/.test(weatherStr) ? 'rain'
      : /夜晚|深夜|凌晨|晚自习|午夜/.test(periodStr) ? 'night'
      : /黄昏|傍晚|日落|暮/.test(periodStr) ? 'dusk'
      : /清晨|早自习|拂晓/.test(periodStr) ? 'dawn'
      : 'day';
    const metaText = [periodStr, weatherStr]
      .filter(Boolean)
      .join(' · ');
    const current = body.querySelector(':scope > [data-jy-scene]');
    if (current && photo && current.dataset.jyScene === match[1] && current.dataset.jySceneLabel === label && current.dataset.jySceneMeta === metaText && current.dataset.jyMood === mood) return;
    if (current) {
      current.remove();
      scenery.delete(current);
    }
    if (!photo || failedScenes.get(body) === match[1]) return;
    const figure = doc.createElement('figure');
    figure.dataset.jyScene = match[1];
    figure.dataset.jySceneLabel = label;
    figure.dataset.jySceneMeta = metaText;
    figure.dataset.jyMood = mood;
    figure.contentEditable = 'false';
    const image = doc.createElement('img');
    image.alt = photo[0];
    image.loading = 'lazy';
    image.decoding = 'async';
    const sources = sceneFallbacks(photo[1]);
    let srcIndex = 0;
    image.addEventListener('error', () => {
      if (++srcIndex < sources.length && figure.isConnected) {
        image.src = sources[srcIndex];
        return;
      }
      failedScenes.set(body, match[1]);
      scenery.delete(figure);
      figure.remove();
    });
    image.src = sources[0];
    const caption = doc.createElement('figcaption');
    const locSpan = doc.createElement('span');
    locSpan.textContent = label;
    caption.append(locSpan);
    if (metaText) {
      const metaSpan = doc.createElement('span');
      metaSpan.className = 'jy-scene-meta';
      metaSpan.textContent = metaText;
      caption.append(metaSpan);
    }
    figure.append(image, caption);
    body.prepend(figure);
    scenery.add(figure);
  }

  function playerNames(state) {
    const names = new Set(PLAYER_ALIASES);
    const stateName = state?.主角?.姓名;
    if (typeof stateName === 'string' && stateName.trim()) {
      lastKnownPlayerName = stateName.trim();
      names.add(lastKnownPlayerName);
    } else if (lastKnownPlayerName) {
      names.add(lastKnownPlayerName);
    }
    try {
      const name = host.SillyTavern?.getContext()?.name1;
      if (typeof name === 'string' && name.trim()) names.add(name.trim());
    } catch (_) {}
    return names;
  }

  function paintAvatar(avatar, key) {
    const sources = avatarSources(key);
    // Keep failed-image fallbacks stable instead of retrying on every DOM change.
    const signature = JSON.stringify(sources);
    if (avatar.dataset.signature === signature) return;
    avatar.dataset.signature = signature;
    avatar.querySelector('img')?.remove();
    if (!sources.length) return;
    const img = doc.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    // Let the browser paint decoded images even if the host copied the node
    // during rendering and its load handler did not carry over.
    let index = 0;
    img.onerror = () => {
      if (++index < sources.length) img.src = sources[index];
      else img.remove();
    };
    avatar.append(img);
    img.src = sources[0];
  }

  function makeRow(dialogue, names) {
    const row = doc.createElement('span');
    row.dataset.jyDialogueRow = '';
    row.dataset.speaker = dialogue.name;
    row.dataset.jyStreaming = dialogue.open ? 'true' : 'false';
    const avatar = doc.createElement('span');
    avatar.dataset.jyDialogueAvatar = '';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.title = '点击查看角色相册 / 更换头像';
    const fallback = doc.createElement('span');
    fallback.dataset.jyDialogueFallback = '';
    fallback.textContent = Array.from(dialogue.name)[0];
    avatar.append(fallback);
    const bubble = doc.createElement('span');
    bubble.dataset.jyDialogueBubble = '';
    const label = doc.createElement('span');
    label.dataset.jyDialogueName = '';
    label.textContent = dialogue.name;
    const body = doc.createElement('span');
    body.dataset.jyDialogueBody = '';
    body.textContent = '「' + dialogue.body + (dialogue.open ? '' : '」');
    bubble.append(label, body);
    row.append(avatar, bubble);
    refreshRow(row, names);
    return row;
  }

  function getOrMakeRow(dialogue, names, msgCache, speakerCounts, usedKeys) {
    const occ = speakerCounts.get(dialogue.name) || 0;
    speakerCounts.set(dialogue.name, occ + 1);
    const key = dialogue.name + '#' + occ;
    if (usedKeys) usedKeys.add(key);
    const existing = msgCache?.get(key);
    if (existing) {
      const nextBody = '「' + dialogue.body + (dialogue.open ? '' : '」');
      const bodyEl = existing.querySelector('[data-jy-dialogue-body]');
      if (bodyEl && bodyEl.textContent !== nextBody) bodyEl.textContent = nextBody;
      const labelEl = existing.querySelector('[data-jy-dialogue-name]');
      if (labelEl && labelEl.textContent !== dialogue.name) labelEl.textContent = dialogue.name;
      existing.dataset.jyStreaming = dialogue.open ? 'true' : 'false';
      refreshRow(existing, names);
      return existing;
    }
    const row = makeRow(dialogue, names);
    msgCache?.set(key, row);
    return row;
  }

  function refreshRow(row, names) {
    const name = row.dataset.speaker;
    // A named NPC wins over a coincidentally identical persona name.
    const isPlayer = (!Object.hasOwn(defaults, name) || PLAYER_ALIASES.has(name)) && names.has(name);
    const canon = isPlayer ? '主角' : canonicalName(name);
    row.dataset.player = String(isPlayer);
    row.dataset.speakerCanon = canon;
    const tone = !isPlayer && CHARACTER_TONES[canon];
    if (tone) {
      row.style.setProperty('--jy-ink', tone.ink);
      row.style.setProperty('--jy-edge', tone.edge);
      row.style.setProperty('--jy-bg', tone.bg);
    } else {
      row.style.removeProperty('--jy-ink');
      row.style.removeProperty('--jy-edge');
      row.style.removeProperty('--jy-bg');
    }
    paintAvatar(row.querySelector('[data-jy-dialogue-avatar]'), canon);
  }

  function decorate(p, names, opts) {
    if (p.hasAttribute('data-jy-dialogue-mounted')) {
      p.querySelectorAll('[data-jy-dialogue-row]').forEach(row => {
        const speaker = row.dataset.speaker || '';
        if (opts?.speakerCounts && speaker) {
          const occ = opts.speakerCounts.get(speaker) || 0;
          opts.speakerCounts.set(speaker, occ + 1);
          opts.usedKeys?.add(speaker + '#' + occ);
        }
        refreshRow(row, names);
      });
      return;
    }
    // Do not parse code, links, options, thought panels, status UI or arbitrary HTML.
    if (p.closest('details,pre,code,blockquote,table,li,.jy-media-box,.custom-jy-media-box,[data-jy-dialogue-source]')) return;
    if ([...p.querySelectorAll('*')].some(n => !['BR', 'Q', 'EM', 'STRONG'].includes(n.tagName))) return;
    const lines = [];
    let line = [];
    function flush() { lines.push(line); line = []; }
    for (const node of p.childNodes) {
      if (node.nodeName === 'BR') flush();
      else if (node.nodeType === 3 && node.textContent.includes('\n')) {
        node.textContent.split('\n').forEach((part, i) => { if (i) flush(); line.push(doc.createTextNode(part)); });
      } else line.push(node.cloneNode(true));
    }
    flush();
    const allowTrailingOpen = Boolean(opts?.allowTrailingOpen);
    const lastIdx = lines.length - 1;
    const parsedLines = lines.map((nodes, i) =>
      parseLineSegments(nodes.map(n => n.textContent).join(''), allowTrailingOpen && i === lastIdx)
    );
    if (!parsedLines.some(Boolean)) return;
    const source = doc.createElement('span');
    source.dataset.jyDialogueSource = '';
    source.hidden = true;
    const render = doc.createElement('span');
    render.dataset.jyDialogueRender = '';
    lines.forEach((nodes, i) => {
      const segments = parsedLines[i];
      if (!segments) {
        const plain = doc.createElement('span');
        plain.append(...nodes);
        render.append(plain);
        if (i < lastIdx && !parsedLines[i + 1]) render.append(doc.createElement('br'));
        return;
      }
      let lastWasText = false;
      for (const seg of segments) {
        if (seg.type === 'dialogue') {
          render.append(getOrMakeRow(seg, names, opts?.msgCache, opts?.speakerCounts, opts?.usedKeys));
          lastWasText = false;
        } else if (seg.text.trim()) {
          const plain = doc.createElement('span');
          plain.dataset.jyDialoguePlain = '';
          plain.append(...sliceNodes(nodes, seg.start, seg.end));
          render.append(plain);
          lastWasText = true;
        }
      }
      if (lastWasText && i < lastIdx) render.append(doc.createElement('br'));
    });
    source.append(...p.childNodes);
    p.append(source, render);
    p.dataset.jyDialogueMounted = '';
    mounted.set(p, source);
  }

  function getStreamingId(context) {
    const stream = context?.streamingProcessor;
    if (stream && !stream.isFinished && !stream.isStopped) return String(stream.messageId);
    if (streamFallbackActive) {
      const list = doc.querySelectorAll('#chat .mes[is_user="false"][mesid]');
      const last = list[list.length - 1];
      if (last) return last.getAttribute('mesid');
    }
    return null;
  }

  function decorateMessageBody(body, context, streamingId) {
    const message = body.closest('.mes');
    if (!message || message.getAttribute('is_user') !== 'false') return null;
    const mesid = message.getAttribute('mesid') || '';
    const isStreamingMsg = streamingId !== null && mesid === streamingId;
    const state = isStreamingMsg ? undefined : messageState(message);
    if (!isStreamingMsg) {
      decorateScene(body, state);
      decorateClock(body, context?.chat?.[mesid]?.mes, state);
    }
    const names = playerNames(state);
    let msgCache = mesid ? rowPool.get(mesid) : null;
    if (mesid && !msgCache) {
      msgCache = new Map();
      rowPool.set(mesid, msgCache);
    }
    const speakerCounts = new Map();
    const usedKeys = new Set();
    // Only ordinary prose paragraphs; no descent into another extension's panel.
    const paragraphs = [...body.querySelectorAll(':scope > p, :scope > content > p, :scope > main > p')];
    const lastPIdx = paragraphs.length - 1;
    paragraphs.forEach((p, idx) => {
      decorate(p, names, {
        allowTrailingOpen: isStreamingMsg && idx === lastPIdx,
        msgCache,
        speakerCounts,
        usedKeys,
      });
    });
    if (!isStreamingMsg && msgCache) {
      for (const key of [...msgCache.keys()]) {
        if (!usedKeys.has(key)) msgCache.delete(key);
      }
    }
    return { state, isStreamingMsg };
  }

  function pruneDisconnected() {
    for (const [p, source] of mounted) {
      if (!p.isConnected || source.parentNode !== p) {
        mounted.delete(p);
        p.removeAttribute('data-jy-dialogue-mounted');
      }
    }
    for (const figure of scenery) if (!figure.isConnected) scenery.delete(figure);
  }

  function runGuarded(fn) {
    if (stopped || syncing) return;
    syncing = true;
    try {
      fn();
    } finally {
      observer?.takeRecords?.();
      syncing = false;
    }
  }

  function scan() {
    runGuarded(() => {
      pruneDisconnected();
      const context = host.SillyTavern?.getContext();
      const streamingId = getStreamingId(context);
      const liveMesIds = new Set();
      let previousScene = '';
      doc.querySelectorAll('#chat .mes[is_user="false"] .mes_text').forEach(body => {
        const message = body.closest('.mes');
        const mesid = message?.getAttribute('mesid');
        if (mesid) liveMesIds.add(mesid);
        const info = decorateMessageBody(body, context, streamingId);
        if (!info || info.isStreamingMsg) return;
        const still = body.querySelector(':scope > [data-jy-scene]');
        const scene = still ? [info.state?.世界?.日期, still.dataset.jyScene, still.dataset.jyMood].join('|') : '';
        if (still) still.dataset.jyRepeat = String(scene === previousScene);
        previousScene = scene;
      });
      for (const id of [...rowPool.keys()]) {
        if (!liveMesIds.has(id)) rowPool.delete(id);
      }
    });
  }

  function onMutations(records) {
    if (stopped || syncing) return;
    const bodies = new Set();
    let needsFullScan = false;
    for (const rec of records) {
      const target = rec.target;
      const elNode = target?.nodeType === 1 ? target : target?.parentElement;
      if (!elNode) continue;
      // 忽略媒介渲染卡片与已挂载对白内部变动，避免脚本间互相唤醒。
      if (elNode.closest?.('.jy-media-box,.custom-jy-media-box,.jy-media-fold,.custom-jy-media-fold,[data-jy-dialogue-render],[data-jy-dialogue-source],[data-jy-scene],[data-jy-clock]')) {
        continue;
      }
      const mesText = elNode.closest?.('.mes[is_user="false"] .mes_text');
      if (mesText) {
        bodies.add(mesText);
        continue;
      }
      if (rec.addedNodes?.length) {
        for (const node of rec.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches?.('.mes[is_user="false"]')) {
            const mt = node.querySelector('.mes_text');
            if (mt) bodies.add(mt);
            needsFullScan = true;
          } else if (node.querySelector?.('.mes[is_user="false"] .mes_text')) {
            needsFullScan = true;
          }
        }
      }
    }
    if (!bodies.size && !needsFullScan) return;
    if (needsFullScan) {
      scan();
      return;
    }
    runGuarded(() => {
      pruneDisconnected();
      const context = host.SillyTavern?.getContext();
      const streamingId = getStreamingId(context);
      for (const body of bodies) {
        if (body.isConnected) decorateMessageBody(body, context, streamingId);
      }
    });
  }

  const observer = new host.MutationObserver(onMutations);
  function schedule() {
    if (!stopped && timer === null) timer = host.setTimeout(() => { timer = null; scan(); }, 40);
  }
  function storageChanged(event) {
    if (event.key === null || event.key?.startsWith('jy-avatar:')) schedule();
    if (event.key === null || event.key === THEME_KEY) syncTheme();
    if (event.key === null || event.key?.startsWith('jy-cinema:')) readingPrefs();
  }
  function onAvatarClick(event) {
    const av = event.target?.closest?.('[data-jy-dialogue-avatar]');
    if (!av) return;
    const row = av.closest('[data-jy-dialogue-row]');
    const canon = row?.dataset?.speakerCanon || row?.dataset?.speaker || '';
    if (!canon) return;
    try { host.__jyStatusEngineV1?.openCharacter?.(canon); } catch (_) {}
    try { host.dispatchEvent(new host.CustomEvent(ALBUM_OPEN_EVENT, { detail: { name: canon } })); } catch (_) {}
  }
  function destroy() {
    if (stopped) return;
    stopped = true;
    observer.disconnect();
    host.clearTimeout(timer);
    host.removeEventListener(AVATAR_EVENT, schedule);
    host.removeEventListener(THEME_EVENT, syncTheme);
    host.removeEventListener('storage', storageChanged);
    host.removeEventListener('jy-reading-changed',readingPrefs);
    for (const key of ['jyReading','jyAvatar','jyPhoto','jyMotion']) delete doc.documentElement.dataset[key];
    doc.removeEventListener('click', onAvatarClick);
    window.removeEventListener('pagehide', destroy);
    for (const [p, source] of mounted) {
      if (source.parentNode === p) p.replaceChildren(...source.childNodes);
      p.removeAttribute('data-jy-dialogue-mounted');
    }
    mounted.clear();
    rowPool.clear();
    for (const sub of subscriptions) sub?.stop?.();
    for (const figure of scenery) figure.remove();
    scenery.clear();
    doc.querySelectorAll('#chat [data-jy-clock]').forEach(el => el.remove());
    style.remove();
    if (host[KEY]?.destroy === destroy) delete host[KEY];
  }
  if (typeof eventOn === 'function') {
    subscriptions.push(eventOn('stream_token_received', () => { streamFallbackActive = true; }));
    for (const event of ['generation_ended', 'generation_stopped', 'message_received']) {
      subscriptions.push(eventOn(event, () => { streamFallbackActive = false; schedule(); }));
    }
    for (const event of ['message_updated', 'message_swiped', 'chat_id_changed', 'mag_variable_update_ended']) {
      subscriptions.push(eventOn(event, () => {
        if (event === 'chat_id_changed') {
          streamFallbackActive = false;
          rowPool.clear();
        }
        schedule();
      }));
    }
  }
  host.addEventListener(AVATAR_EVENT, schedule);
  host.addEventListener(THEME_EVENT, syncTheme);
  host.addEventListener('storage', storageChanged);
  doc.addEventListener('click', onAvatarClick);
  window.addEventListener('pagehide', destroy, { once: true });
  observer.observe(doc.querySelector('#chat') || doc.body, { childList: true, subtree: true, characterData: true });
  function debug() {
    let keys = [];
    try {
      keys = Object.keys(host.localStorage).filter((key) => key.startsWith('jy-avatar:')).map((key) => ({ key, length: String(host.localStorage.getItem(key) || '').length }));
    } catch (_) {}
    const rows = [...doc.querySelectorAll('[data-jy-dialogue-row]')].map((row) => {
      const avatar = row.querySelector('[data-jy-dialogue-avatar]');
      const image = avatar?.querySelector('img');
      return { speaker: row.dataset.speaker, player: row.dataset.player, signature: (avatar?.dataset.signature || '').slice(0, 48), src: (image?.src || '').slice(0, 40), loaded: image ? image.complete && image.naturalWidth > 0 : false };
    });
    return { top: host === host.top, keys, rows };
  }
  host[KEY] = { destroy, debug };
  scan();
})();
