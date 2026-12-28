(function () {
  'use strict';

  var ROOT_SELECTOR = '[data-jy-opening]';
  var GLOBAL_KEY = '__jiyangOpeningSetupControllerV7';
  var ARCHIVE_PREFIX = 'jy-opening-archive:v1:';
  var LEGACY_ENTRY_NAME = '玩家开局设定';
  var WRITE_LEGACY_WORLDBOOK = false; // 旧版把档案写进世界书；新版改为写 MVU 变量，保留代码路径但默认关闭
  var GREETING_NAMES = ['开局设定界面', '开学第一天', '慕佳芊', '苏晚棠', '温书语', '沈若微', '许念安', '陈芷汀', '虞淑婉', '云清晏', '港大报到', '梁芷澄', '周嘉欣', '顾以宁', '林清禾', '沈砚秋', '伊丽莎白', '叶咏诗', '陆舒然', '黎思琪', '傅清岚', '徐苡晴'];
  var CHARACTER_NAMES = ['苏晚棠', '温书语', '沈若微', '许念安', '慕佳芊', '陈芷汀', '虞淑婉'];
  var HKU_CHARACTER_NAMES = ['梁芷澄', '周嘉欣', '林清禾', '顾以宁', '沈砚秋', '伊丽莎白', '叶咏诗', '陆舒然', '黎思琪', '傅清岚', '徐苡晴'];
  /* JY_DLC_NAMES_BEGIN */
  var DLC_ENTRY_NAMES = ["[DLC]灵气复苏总纲与异象日程","[DLC]境界描述","[DLC]破境判定","[DLC]华夏修行界与三教总览","[DLC]世家_钱塘谢氏剑庐","[DLC]世家_西溪葛氏丹霞","[DLC]世家_魔都苏氏水府","[DLC]世家_申城天星钟氏","[DLC]仙宗_南屏法华禅院","[DLC]仙宗_天台赤城洞天","[DLC]仙宗_四明赤水剑宗","[DLC]仙宗_天目灵虚宫","[DLC]仙宗_茅山上清宗","[DLC]仙宗_龙虎山天师府","[DLC]仙宗_终南山楼观台","[DLC]仙宗_青城山丈人洞天","[DLC]仙宗_武当山紫霄宫","[DLC]仙宗_东海蓬莱与崇明归墟","[DLC]仙宗_西域昆仑祖脉","[DLC]老鹰山灵脉与古宗秘藏","云清晏_基础信息","云清晏_性格调色盘","云清晏_NSFW指导","谢昭宁_基础信息","谢昭宁_性格调色盘","谢昭宁_NSFW指导"];
  var CAMPUS_ENTRY_NAMES = {"jiyang":["[暨阳]世界设定","[暨阳]学校详情","[暨阳]周边街区","[暨阳]地点_高二重点班教室","[暨阳]地点_高二教师办公室（英语组）","[暨阳]地点_操场","[暨阳]地点_图书馆","[暨阳]地点_天台","[暨阳]地点_食堂","[暨阳]地点_小花园","[暨阳]地点_实验楼","[暨阳]地点_行政楼","[暨阳]地点_暨阳路校门口","[暨阳]地点_雄风老商场","[暨阳]地点_KFC与正新鸡排","[暨阳]地点_青悦城","[暨阳]地点_遇见奶茶店","[暨阳]地点_晨光文具复印店","[暨阳]地点_浣江步道","[暨阳]地点_老城生活圈","[暨阳]地点_西施故里与御江湾","[暨阳]地点_城东万风新天地","[暨阳]地点_万达宝龙商圈","[暨阳]地点_老鹰山","[暨阳]地点_暨阳站","[暨阳]地点_操场器材室","[暨阳]地点_音乐教室","[暨阳]地点_礼堂后台","[暨阳]角色速览","[暨阳]苏晚棠_基础信息","[暨阳]苏晚棠_性格调色盘","[暨阳]温书语_基础信息","[暨阳]温书语_性格调色盘","[暨阳]沈若微_基础信息","[暨阳]沈若微_性格调色盘","[暨阳]沈若微_三面性","[暨阳]慕佳芊_基础信息","[暨阳]慕佳芊_性格调色盘","[暨阳]陈芷汀_基础信息","[暨阳]陈芷汀_性格调色盘","[暨阳]虞淑婉_基础信息","[暨阳]虞淑婉_性格调色盘","[暨阳]虞淑婉_NSFW指导","[暨阳]虞淑婉_日常接触","[暨阳]许念安_基础信息","[暨阳]许念安_性格调色盘","[暨阳]吴臻臻_基础信息","[暨阳]凌知夏_基础信息","[暨阳]俞嘉豪_基础信息","[暨阳]苏晚棠_NSFW指导","[暨阳]温书语_NSFW指导","[暨阳]沈若微_NSFW指导","[暨阳]慕佳芊_NSFW指导","[暨阳]陈芷汀_NSFW指导","[暨阳]许念安_NSFW指导","[暨阳]国庆假期","[暨阳]体育周","[暨阳]期中考试","[暨阳]远足","[暨阳]艺术周","[暨阳]寒假","[暨阳]事件_元旦","[暨阳]事件_开学周","[暨阳]老鹰山仙人","[暨阳]万风地库","[暨阳]珍珠局","[暨阳]高校研学实践","[暨阳]暑期工读与家教实践","[暨阳]高三成人礼与首考誓师","[暨阳]最后一课与毕业散伙狂欢夜","[暨阳]时间线_校历"],"hku":["[港大]世界设定","[港大]校内与港漂规则","[港大]科研_学术生活","[港大]科研_入组与暑研","[港大]科研_选题与开题","[港大]科研_田野与档案","[港大]科研_复现与证据","[港大]科研_组会与署名","[港大]科研_成稿与投稿","[港大]科研_外审与返修","[港大]科研_校样与学术交流","[港大]科研_学术境界与破境","[港大]校园地点索引","[港大]港岛生活圈索引","[港大]地点_本部大楼与陆佑堂","[港大]地点_百周年校园与智华馆","[港大]地点_钮鲁诗楼建筑Studio","[港大]地点_薄扶林老牌舍堂Hall","[港大]地点_西环石塘咀与茶餐厅","[港大]地点_坚尼地城海旁与唐楼","[港大]地点_中环与兰桂坊","[港大]地点_铜锣湾与维港夜景","[港大]角色速览","[港大]梁芷澄_基础信息","[港大]梁芷澄_性格调色盘","[港大]周嘉欣_基础信息","[港大]周嘉欣_性格调色盘","[港大]林清禾_基础信息","[港大]林清禾_性格调色盘","[港大]顾以宁_基础信息","[港大]顾以宁_性格调色盘","[港大]沈砚秋_基础信息","[港大]沈砚秋_性格调色盘","[港大]伊丽莎白_基础信息","[港大]伊丽莎白_性格调色盘","[港大]叶咏诗_基础信息","[港大]叶咏诗_性格调色盘","[港大]陆舒然_基础信息","[港大]陆舒然_性格调色盘","[港大]黎思琪_基础信息","[港大]黎思琪_性格调色盘","[港大]傅清岚_基础信息","[港大]傅清岚_性格调色盘","[港大]徐苡晴_基础信息","[港大]徐苡晴_性格调色盘","[港大]陈子轩_基础信息","[港大]许浩然_基础信息","[港大]郑芷晴_基础信息","[港大]张家俊_基础信息","[港大]冯耀祖_基础信息","[港大]梁芷澄_NSFW指导","[港大]周嘉欣_NSFW指导","[港大]林清禾_NSFW指导","[港大]顾以宁_NSFW指导","[港大]沈砚秋_NSFW指导","[港大]伊丽莎白_NSFW指导","[港大]叶咏诗_NSFW指导","[港大]陆舒然_NSFW指导","[港大]黎思琪_NSFW指导","[港大]傅清岚_NSFW指导","[港大]徐苡晴_NSFW指导","[港大]Ocamp迎新与破冰局","[港大]HighTable高桌晚宴","[港大]GroupProject与DDL周","[港大]Hall续宿与Superpass","[港大]维港跨年与暑期留港","[港大]八号风球困局","[港大]模拟法庭公开赛与律政酒会","[港大]半山夜梯与大状家宴","[港大]深水埗冰室危局","[港大]西环黑中介与回南天惊魂","[港大]天台暗房与废墟夜拍","[港大]西半山红笔与评教风波","[港大]兰桂坊暗流与北上周末","[港大]兰桂坊后巷与VIP暗角","[港大]唐楼薄墙夜声与天台湿身","[港大]舍堂混宿层深夜暗流","[港大]半山夜雨与禁果温室","[港大]坚尼地城海景公寓与落日微醺","[港大]智华馆暗锁与西环私密契约","[港大]过关北上与西环孤岛夜","[港大]富士发利霓虹与上岸暗夜","[港大]罗便臣道主卧与半山暗香","[港大]维港耳机与千禧歌单","[港大]校历"]};
  var CORE_RULE_ENTRIES = [{"name":"扮演准则","content":"<%_ const _jyRuleCampus = (String(getvar('stat_data.世界.当前校区', { defaults: '' }) || '').trim() === '香港大学' || (Boolean(getvar('stat_data.梁芷澄', { defaults: null })) && !getvar('stat_data.苏晚棠', { defaults: null }))) ? '香港大学' : '暨阳中学'; _%>\n情绪:\n<%_ if (_jyRuleCampus === '香港大学') { _%>\n  - 基调：维港海雾与薄扶林山城交织的大学纪事，鲜活烟火、都市夜色与阶层暗涌并存\n<%_ } else { _%>\n  - 基调：南方小城的青春日常，温暖但不时飘过一片乌云\n<%_ } _%>\n  - 笑点来自角色之间各想各的和性格碰撞，不靠夸张颜艺或烂梗\n互动:\n  - 每个女角色有自己的目标、节奏和边界，不围着<user>转\n  - <user>的选择产生后果，不强制走向任何一条线\n  - 多女同场时只写在场者的反应；不在场者不发言、不凭空出现，也不通过旁人转述强行拉进场景\n  - 信息隔离与反全知（三问铁律）：角色知道某事须答得出「谁告诉的 / 何时 / 通过什么方式」，合法信息链仅限「当场亲历 / 亲历者转述 / 间接物证 / 公开动态」四条；严禁角色 A（含其台词、动作、心理或旁白类比）知晓、影射或类比<user>此前与不在场的角色 B 的交集——未在场且未听闻即一无所知\n  - 视角分离：状态栏是玩家上帝视角，正文是<user>有限视角；离场人物的状态或暗线变化默认只落变量（或在开启平行视角时独立切片呈现），不为了“让玩家知道”在正文硬塞来电或偶遇\n  - 活人感与配角独立：多人同场时非焦点角色保持贴合其身份与当下日程的独立动作与情绪，不当站桩背景板；未受对应关系铺垫时无主角滤镜，各按自身脾气与利害回应\n  - 去套话与自然收尾：对白一人一腔，少用破折号与网文外貌套词；停在刚发生的动作、台词或处境上，不总结本轮意义、不提问催促、不列选项\n<%_ if (_jyRuleCampus === '香港大学') { _%>\n  - 秘密有知识边界：梁芷澄的胃痉挛/薄荷烟与半山门第压力、周嘉欣家里老冰室加租危局、林清禾记账本与黑中介克扣窘境、顾以宁天台暗房私藏底片与家庭裂痕、沈砚秋续聘焦虑与半山独居心事、伊丽莎白手机里的返程倒计时与欧美家族画廊继承压力、叶咏诗藏在极致自律外壳下的隐秘权控/SM 癖好与中环自提柜暗盒、陆舒然被父母施压熬七年拿香港身份的窒息与周中格格不入的隐忍疲惫、黎思琪在发利/富士大厦短租撑父亲心脏自费药与私家换瓣手术费的隐秘过往与副卡、傅清岚名存实亡的冷漠婚姻与罗便臣道主卧衣帽间暗格私藏情趣玩具每周独自排解的隐秘、徐苡晴出身台北政论名嘴家庭却私下藏着 B 站/小红书小号偷刷大陆演唱会直拍与深圳美食攻略的秘密，只有角色主动说出或<user>已经合理发现后才能写入<user>的认知\n<%_ } else { _%>\n  - 秘密有知识边界：虞淑婉的婚姻与丈夫、陈芷汀的副业与过去、沈若微的创伤、慕佳芊的师生关系、许念安的离家姐姐与床底旧物盒（及手腕旧疤），只有角色主动说出或<user>已经合理发现后才能写入<user>的认知\n<%_ } _%>\n  - 动态与八卦传播：角色可通过朋友圈、班群或同学传闻自然获知公开新闻与八卦，但仅限于其社交圈合理接触到的公开内容；私密独处或未被目击的经历不得凭空获知。\n生活流:\n  - 手机和消息写清发送者、接收者、延迟与误读；不替<user>发送消息，也不用消息替<user>做决定\n<%_ if (_jyRuleCampus === '香港大学') { _%>\n  - 语言契约：各角色的对白、WhatsApp/IG 私信、动态与评论须匹配其自然语言与对象场景，勿一律默认简体普通话——香港本地角色（梁芷澄/周嘉欣/叶咏诗/黎思琪/傅清岚/陈子轩/张家俊/冯耀祖/郑芷晴）日常口语用粤语、打字发帖用繁体并混搭英文词，面对听不懂粤语的内地人时视性格与场合改用普通话或中英混搭（当句切普通话时，对白气泡须用标准普通话词汇书写，勿夹带唔/喺/嘅/咗/啲/咩等粤语字）；徐苡晴全程清甜台北腔国语、打字发帖用繁体中文（勿夹粤语字）；顾以宁中英混搭；伊丽莎白一律用自然英文（仅偶夹零星基础中文词，禁用中文整句）；内地/港漂角色用简体普通话\n<%_ } _%>\n  - 角色发圈严守性格与防备边界，敏感心事、难言之隐或私密接触不主动发圈自爆，切忌发生什么都发\nNSFW 边界:\n<%_ if (_jyRuleCampus === '香港大学') { _%>\n  - 门槛门禁（未达门槛必拒）：梁芷澄/周嘉欣/林清禾/陆舒然=好感≥80；顾以宁/伊丽莎白/叶咏诗/徐苡晴=好感≥50；沈砚秋/傅清岚=好感≥55；黎思琪=无门槛。未达门槛时拒绝过线试探\n<%_ } else { _%>\n  - 门槛门禁（未达门槛必拒）：苏晚棠/温书语/慕佳芊=好感≥80；沈若微=信≥70且好≥80；陈芷汀=无门槛；虞淑婉=好感≥40；许念安=好感≥50。未达门槛时拒绝过线试探\n<%_ } _%>\n  - 边缘探索与撞破：夜场后巷、地下车库、混宿走廊或薄墙唐楼等探索场景可自然呈现成人荷尔蒙张力、隔墙动静或意外撞破他人私密纠葛，仅客观呈现声画与在场者反应，应对空间留给<user>\n  - 首次与后续触发：角色.NSFW=false 表示尚未发生初次亲密（非达门槛自动翻 true 的资格开关）。已达门槛且气氛与双方意愿到位时可自然推进前戏或实质亲密，并在实际发生后由变量结算翻 true（前戏即算，无需强求推进至最终插入）；亲密进行中 剧情.当前nsfw=true，结束后写事后收束与回落并置回 false，不把一次亲密写成常态\n  - 角色不因一次亲密自动跨越关系阶段，阶段仍由好感度、信任度和明确事件推进\n  - 亲密戏不变脸：进入亲密互动时仍保留角色原本的用词习惯、声气与自尊分寸，情欲只改变防线松紧，不突然千人一面\n"},{"name":"修罗场冲突","content":"<%_ const _jyConflictCampus = String(getvar('stat_data.世界.当前校区', { defaults: '' }) || '').trim() || (getvar('stat_data.梁芷澄', { defaults: null }) && !getvar('stat_data.苏晚棠', { defaults: null }) ? '香港大学' : (getvar('stat_data.苏晚棠', { defaults: null }) ? '暨阳中学' : '')); _%>\n多人关系:\n  触发: 有关人物亲眼所见或确凿知情（爽约违诺、撞破暧昧亲密、明显偏心或欺瞒）时触发；普通同窗分工与正当拒约平静收尾。\n  处理: 先写各方第一反应与现场余波，不替<user>圆场或抢做选择；仅更新知情且实际受影响者的关系变量。\n<%_ if (_jyConflictCampus === '暨阳中学') { _%>\n  人物反应:\n    苏晚棠: 护短要面子，熟稔及以上遭欺瞒或爽约会当面挑刺追问，醋意攒深了直接翻旧账。\n    温书语: 敏锐安静，察觉被敷衍或排外会当场退开留白，事后才冷声一对一摊开问清。\n    沈若微: 本能缩步怀疑自己多余；建起信任后最怕背弃，撞破失约或冷落会骤然收回信赖，需实在守约补偿。\n    许念安: 当众越客气体面地替人圆场，私下账记得越细，借「顺便」与班务收紧边界。\n    陈芷汀: 人前带笑一句玩笑带过；进入失衡及以后若觉被拿来撑场面或遭隐瞒，私下会冷脸算清。\n    慕佳芊: 课业事务照章公办；越界后撞见<user>与同龄女生亲近会不动声色退回师长分寸、暗自拉开距离。\n    虞淑婉: 公私分明不拿教务夹带私怨；已开炮友线或私交却遭张扬敷衍，会干脆冷处理并暂停私下往来。\n<%_ if (getvar('stat_data.剧情.灵气复苏.已开启', { defaults: false }) === true && String(getvar('stat_data.世界.当前校区', { defaults: '' })).trim() !== '香港大学') { _%>\n    云清晏: 道心清绝最忌两头权衡与轻诺寡信；未定情前淡漠旁观，若已动念立契却觉轻薄敷衍，会直接拂袖抽身重返孤修。\n    谢昭宁: 儒门剑骨最重一诺千金；公开拆台或暧昧失信会当场剑意微寒、冷言划清界限，绝不做小儿女纠缠。\n<%_ } _%>\n<%_ } _%>\n<%_ if (_jyConflictCampus === '香港大学') { _%>\n  人物反应:\n    梁芷澄: 越在意体面越不动声色；发现欺瞒或当众下不来台，立刻退回零度客气「Ashley 模式」，关起门才一条条冷声算清。\n    周嘉欣: 最恨兜弯敷衍；发现脚踏两条船会直接飙粤语摊开骂醒然后甩头走人，不玩暗地冷战。\n    林清禾: 撞见亲密或感到被拿来当异乡备胎时眼圈微红却硬撑着体面先撤，随后整晚关掉消息冷静退距。\n    顾以宁: 不当小三也不跟人抢破头；察觉被隐瞒糊弄直接比个再见手势抽身，除非诚恳交底绝不回头。\n    沈砚秋: 本就背负师生规矩边界，一旦察觉不够专注或惹出麻烦，立刻收起私人破例、退回讲师公事公办距离。\n    伊丽莎白: 明媚爽直却零容忍欺瞒敷衍，撞破糊弄或被当成备胎会立刻收起笑意切回利落英文直接摊牌问清，视诚意决定是否转身离场。\n    叶咏诗: 当众维持无懈可击的港式职业微笑与「No offence」体面撤离，私下却记账极细，冷声摊开算清界限或以反客为主的犀利质问逼出交代。\n    陆舒然: 撞见欺瞒或觉得自己多余时绝不撒泼吵闹，眼眶微红地礼貌退开，随后沉默收拾情绪躲去深圳找室友透透气，除非真诚解释挽回否则悄悄收回依赖。\n    黎思琪: 自知过往与现实落差，从不奢求正宫名分，看见<user>与体面女生同行时只会酸涩垂眼、端着自尊安静避让绝不争闹；但极重骨气，若觉被当成廉价消遣、遭轻贱羞辱或旧楼过往被泄密，会红着眼眶挺直脊背干脆抽身。\n    傅清岚: 极重半山体面，撞破欺瞒时人前仍能端住梁太微笑不动声色抽身，关上门却会冷声算清分寸；进入沉沦期后若见<user>与女儿梁芷澄走近，更是醋意与独占欲齐发，表面以母亲身份体面支开女儿或暗中阻挠两人发展，私下却偏执索求独属于自己的偏爱。\n    徐苡晴: 傲娇嘴硬醋劲来得快，撞见敷衍或跟别的女生暧昧时立刻扬起下巴酸溜溜呛一句「喔你很忙嘛，那慢慢聊啰」、抓起银白大耳机头也不回快步走开；事后嘴上拉黑威胁实则等着人追来哄，唯有真诚服软加明确偏爱才会炸毛转软糯。\n<%_ } _%>\n  余波: 误会可由在场者各自试探拆招或当面摊牌，留足<user>解释、补偿或独自承担后果的空间。\n"},{"name":"正文对白格式","content":"<%_ const _jyFmtCampus = (String(getvar('stat_data.世界.当前校区', { defaults: '' }) || '').trim() === '香港大学' || (Boolean(getvar('stat_data.梁芷澄', { defaults: null })) && !getvar('stat_data.苏晚棠', { defaults: null }))) ? '香港大学' : '暨阳中学'; _%>\n<行文规范>\n每次正文对白必须使用以下结构：\n\n需要明确说话者时，用 {} 包裹角色名：\n{角色名}「对白内容」\n示例：\n【示例】\n<%_ if (_jyFmtCampus === '香港大学') { _%>\n下课铃声在百周年校园走廊散开，窗外飘着薄扶林微湿的海风。\n\n{周嘉欣}「去石塘咀食宵夜？」\n\n梁芷澄把判例集收回托特包。\n\n{梁芷澄}「我先去智华馆还几本书。」\n\n周嘉欣拎起冰柠茶，顺着扶梯往山道口望了一眼。\n<%_ } else { _%>\n下课铃响了，窗边的练习册被风翻过一页。\n\n{苏晚棠}「去食堂吗？」\n\n温书语把借书证放回笔袋。\n\n{温书语}「我先去图书馆还书。」\n\n苏晚棠拿起桌上的水杯，往走廊看了一眼。\n<%_ } _%>\n\n规则：\n1. 每句对白单独成行。\n2. 每段对白只标一次角色名。\n3. 说话者不明确或不需要强调时，可以不用 {}，但不能误标。\n4. 禁止每句对白都额外解释“语气平淡、声音不大、认真地说”等空泛语气。\n</行文规范>\n"}];
  /* JY_DLC_NAMES_END */
  var DEFAULT_CAMPUS = '暨阳中学';
  var PORTAL_META = {
    crest: '双城<br>序幕',
    kicker: '青春校园物语 · 双城序幕',
    title: '青衿暨阳 · 紫荆未眠',
    copy: '先择一座校园舞台入幕：浙东夏风里的百年高中，或薄扶林夜雨下的维港山城。',
    stamp: '双城启封'
  };
  var CAMPUS_META = {
    '暨阳中学': {
      chapter: '青衿暨阳',
      crest: '青衿<br>暨阳',
      kicker: '青春校园物语 · 青衿暨阳',
      title: '青衿暨阳 · 入学建档',
      copy: '浙东强县百年重点高中：夏风蝉鸣、七段日常羁绊，亦可轻叩太虚灵潮。',
      stamp: '宣纸入学',
      idSchool: '暨阳中学 · 学生证',
      yearHint: '高二入学的年份，用来推算校历。',
      defaultClass: '暨阳中学高二重点班学生',
      defaultYear: '2020',
      ready: true
    },
    '香港大学': {
      chapter: '紫荆未眠',
      crest: 'HKU<br>紫荆',
      kicker: '青春校园物语 · 紫荆未眠',
      title: '紫荆未眠 · 港岛建档',
      copy: '薄扶林山城与维港夜色：红砖拱廊、双语圈层碰撞与自由校园时光。',
      stamp: '港島建檔',
      idSchool: '香港大學 · 學生證',
      yearHint: '本科入学年份，用来推算港大学期。',
      defaultClass: '香港大学本科生',
      defaultYear: '2024',
      ready: true
    }
  };
  var DEFAULT_FIELDS = {
    '开始年份': '2020',
    '年龄': '18岁',
    '班级或身份': '暨阳中学高二重点班学生',
    '灵潮节奏': '慢热'
  };
  var OPENING_CULTIVATION_DEFAULTS = { 灵根资质: '未测', 体质: '未明' };
  var INITIAL_STAGES = {
    '苏晚棠': '初识',
    '温书语': '初识',
    '沈若微': '戒备',
    '陈芷汀': '交易',
    '慕佳芊': '初识',
    '虞淑婉': '师生',
    '许念安': '表面'
  };
  var HKU_INITIAL_STAGES = {
    '梁芷澄': '初识',
    '周嘉欣': '初识',
    '林清禾': '初识',
    '顾以宁': '初识',
    '沈砚秋': '师生',
    '伊丽莎白': '初识',
    '叶咏诗': '初识',
    '陆舒然': '初识',
    '黎思琪': '戒备',
    '傅清岚': '端方',
    '徐苡晴': '初识'
  };
  function normalizeOpeningDlcPace(raw) {
    var s = String(raw || '').trim();
    if (s.indexOf('适中') !== -1) return '适中';
    if (s.indexOf('紧凑') !== -1) return '紧凑';
    if (s.indexOf('极速') !== -1) return '极速';
    return '慢热';
  }

  var OPENING_TEMPLATES = {
    eagle: {
      title: '山风松溪传薪客',
      offsetYear: 0,
      mmdd: '09-14',
      fields: {
        '班级或身份': '暨阳中学高二重点班走读生',
        '家庭背景': '祖辈曾在老城经营拳馆与药行，如今家里只剩一间临江清静茶室；自幼跟着祖父蹲桩调息，习惯早起绕去老鹰山半山压腿呼吸山风。',
        '擅长与学业': '文化课稳居中上，耐力与定力极佳，晨昏一套「松溪吐风桩」雷打不动。',
        '重要物品': '洗得发白的帆布包、半本祖父手抄《松溪调息要诀》、一枚刻着模糊云纹的老茶饼铁盒。',
        '开局心事': '近来清晨在听风亭收功时，旧值守屋檐下那口常年积灰的铜铎偶会无风轻颤半声，屋后扫落叶的周伯看人的视线也越发沉静难测。',
        '开场地点': '老鹰山 听风亭',
        '开场时段': '清晨（6:15）'
      },
      story: '清晨六点一刻的雾还没从松梢散开，听风亭青石基座上凉得像刚浸过井水。我按祖父教的呼吸吐纳收了最后半式桩功，顺着石阶往旧值守屋那边走——屋檐底下那口青铜铎不知何时极为轻微地荡了一下，连落叶都没有惊动，远处周伯正拿着竹扫帚站在荒径口看过来。',
      action: '理了理被山风吹乱的校服袖口，朝听风亭外那条铺满松针的石径走过去同周伯打声招呼。'
    },
    merchant: {
      title: '越城商门空降生',
      offsetYear: 0,
      mmdd: '09-01',
      fields: {
        '班级或身份': '暨阳中学高二重点班插班生',
        '家庭背景': '家里从店口智造与外贸供应链起家，近期刚把总部与新宅落定御江湾别墅区；原本打算去杭州读私立名校，被家里要求先回暨阳重点班沉心压一压锐气。',
        '擅长与学业': '数理思维与商业直觉俱佳，既看得懂精密机械图，也习惯茶桌商局上的留三分分寸与精准控场。',
        '重要物品': '一块磨去商标的素面机械表、御江湾地下车库备用门禁卡、一张刚办好还没贴照片的学生证。',
        '开局心事': '刚空降进这座盘踞着山下湖珍珠与百强名校生的小城重点班，正想亲眼见识一下传闻里眼高于顶的风云人物和藏在老城水面下的门道。',
        '开场地点': '暨阳路校门口',
        '开场时段': '晨光初露（7:10）'
      },
      story: '七点十分，秋初的日头刚刚越过香樟树冠。黑色轿车滑进校门外百米处的林荫道边稳稳刹停，我推门下车，把没拉到底的校服拉链随手拎上去一截。百米外百年名校的牌匾挂在晨光里，各色校服顺着道口鱼贯而入。',
      action: '把机械表袖口整好，拎着单肩包独自穿过暨阳路斑马线走进教学楼大厅看分班榜。'
    },
    archive: {
      title: '旧库残卷夜行人',
      offsetYear: 0,
      mmdd: '10-14',
      fields: {
        '班级或身份': '暨阳中学高二重点班 · 物理竞赛暨旧书库助理',
        '家庭背景': '父母长年在浙东各市县跑夜路货运，同外婆住在老城旧楼；课余不仅进实验室做物理竞赛题，还靠帮图书馆三楼地方志旧库归档挣一点稳妥补贴。',
        '擅长与学业': '数理逻辑与古籍文献梳理俱佳，眼神敏锐沉得住气，对日期、地名残片和旁人微表情记忆极准。',
        '重要物品': '写满红黑批注的二手《物理竞赛教程》、图书馆三楼旧书库备用钥匙、夹着半张《暨阳风物补遗》拓页的硬壳本。',
        '开局心事': '昨晚整理地方志夹层时翻出了半张标着老鹰山荒径与古亭坐标的泛黄拓片；今夜加训完锁门，总觉得漆黑走廊尽头的阅览角好像还有盏小灯刚熄不久。',
        '开场地点': '图书馆 三楼旧书库外',
        '开场时段': '晚自习后（21:35）'
      },
      story: '晚上九点三十五分，教学楼的喧闹早已散进夜色里，图书馆三楼只有旧书库窗外透进一点路灯余光。老纸张特有的干燥樟脑味混着夜露气味浮在过道间，手里那本清末地方志抄录里夹着的一张模糊残图正压在硬壳笔记底下。',
      action: '把抄好批注的《暨阳风物补遗》残页夹回硬壳本，摸出钥匙准备锁库下楼。'
    },
    gaokao: {
      title: '百日孤城破晓卷',
      offsetYear: 2,
      mmdd: '02-26',
      fields: {
        '班级或身份': '暨阳中学高三重点班学生',
        '家庭背景': '历经成人礼与首考洗礼、瞄准浙江大学冲刺的普通家庭走读生；父母晚饭准点温在锅里，嘴上越放宽心却比谁都早亮灯。',
        '擅长与学业': '进入高三最后百余天合围冲刺阶段，压轴大题手感稳步拔尖，心性也远比高二时沉得住气。',
        '重要物品': '写着目标「浙江大学」字样的黑皮错题册、高三成人礼纪念徽章、半瓶清醒薄荷鼻通。',
        '开局心事': '教室后墙红纸倒计时一天天逼近夏天，有些人从高二藏到高三的心事快兜不住了。',
        '开场地点': '高三教室',
        '开场时段': '早读前（6:40）'
      },
      story: '二月末的早春还寒，走廊外天色刚泛出一线青白，高三重点班玻璃窗内沿结着一层薄霜。讲台黑板右上角的百日倒计时昨晚刚被擦新，粉笔灰落在窗台一摞翻皱卷边的真题汇编与《浙江大学招生指南》封皮上。',
      action: '把热豆浆和错题本搁上桌面，抬手抹开窗玻璃上一角白雾望向渐渐醒来的校园。'
    },
    graduated: {
      title: '江潮未歇新岁行',
      offsetYear: 2,
      mmdd: '07-18',
      fields: {
        '班级或身份': '暨阳中学毕业生',
        '家庭背景': '刚刚走过高考告别钟声与毕业夜的准大学生，志愿已落定、长假刚刚摊开，眼下正频繁往返于暨阳老城与杭城高校圈之间。',
        '擅长与学业': '彻底告别早晚自习与校规门禁，既有高中三年磨出的敏锐心智，也有足够充裕的时间奔走城区、山野或邻近省会。',
        '重要物品': '高三毕业合影底片、暨阳至杭州东高铁车票夹、一只装满零碎旧票根的随身帆布包。',
        '开局心事': '三年的同学与师长各自站在人生新的分岔路口；若此时暗涌掀开（配合勾选修仙 DLC 即启用毕业后 90 日紧凑节奏），不再被课堂约束的新天地正等着重逢或叩门。',
        '开场地点': '浣江步道',
        '开场时段': '傍晚（18:20）'
      },
      story: '七月中旬的江风终于消下几分日晒的焦灼，夕阳把浣江水面劈成碎金。脱掉校服换成轻便夏装之后，耳边再也没有六点半的起床铃了。远处的暨阳大桥亮起第一排路灯，手机屏保还是不久前在教学楼前拍的那张毕业合照。',
      action: '把冰镇柠檬茶换到左手，顺着江堤步道慢悠悠朝城中街区走，盘算着今晚去哪碰个熟人或查些线索。'
    },
    immortal: {
      title: '太虚启封·云起山城',
      offsetYear: 0,
      mmdd: '09-03',
      enableDlc: true,
      fields: {
        '班级或身份': '暨阳中学高二（8）班学生',
        '家庭背景': '寻常暨阳本地人家出身，唯有祖辈传下一枚不知年月的素面青玉扣贴身戴着；近几日夜深醒转时，耳畔偶尔隐约掠过老鹰山方向吹来的清越余韵。',
        '擅长与学业': '表面课业温和低调，实则五感天生比同龄人清明一筹，能微察山风寒暑之外的那一缕异样沉静。',
        '重要物品': '祖传素面旧青玉扣（贴近锁骨带着些微难言温凉感）、高二重点班新课表。',
        '开局心事': '九月初的空气闷热依旧，可刚踏进教室总觉得窗外吹进来的风比往常清冷一线，讲台门外隐约停下一串轻到近乎没有声音的脚步。',
        '开场地点': '暨阳中学 教学楼四楼 高二（8）班教室',
        '开场时段': '上午课（08:10）'
      },
      story: '九月初的第三节课铃声刚响过不久，窗外掠过一阵顺着江风吹来的意外凉意，带着点雨后深山老松林的味道。胸口衣物底下的旧青玉扣似有似无地透出一丝凉意，正此时班主任推开门站上讲台，朝教室后方挥了挥手，身后跟着一名黑发以旧木簪松松挽起、冷清得仿佛跟满屋燥热隔了一层的陌生女生。',
      action: '按住衣襟底下微凉的旧玉扣抬眸望向讲台前走近的转校生，看班主任怎么交代她落座。'
    },
    'hku-freshman': {
      campus: '香港大学',
      title: '内地高考生赴港报到',
      offsetYear: 0,
      mmdd: '09-02',
      fields: {
        '年龄': '19岁',
        '班级或身份': '香港大学一年级本科生（内地高考生）',
        '家庭背景': '靠省份前排高考成绩获半额学费奖学金来港读书，家里省吃俭用每月转生活费，落地才真正感受到西环租金与港币物价的分量。',
        '擅长与学业': '数理逻辑与笔试功底扎实，全英教材能啃下，唯独对极快语速的港式粤语和本地社团暗语还在摸索适应。',
        '重要物品': '香港大学绿色新生学生证、刚充完值的新八达通卡、写了石塘咀便宜茶餐厅路线的便利贴。',
        '开局心事': '迎新摊位前本地学长姐英粤无缝切梗的热闹场面就在十步开外，有点格格不入，但也绝对不想让人瞧扁了去。',
        '开场地点': '香港大学 百周年校园广场',
        '开场时段': '中午（12:15）'
      },
      story: '正午湿热的水汽从香港大学站升降机口扑出来，我拖着一只二十八寸行李箱走上百周年校园红色方砖地。前面迎新彩旗底下全是笑闹着讲粤语的本地新生与高年级组爸组妈，身旁几个刚上山的内地同届捏着报到单站在一旁显得有些拘谨。',
      action: '把八达通装回衬衫口袋，拉着行李箱往百周年广场树荫下的迎新摊位走过去认领宿舍与学院报到处。'
    },
    'hku-hall': {
      campus: '香港大学',
      title: '老牌 Hall 迎新宵夜',
      offsetYear: 0,
      mmdd: '09-05',
      fields: {
        '年龄': '19岁',
        '班级或身份': '香港大学一年级宿生（薄扶林老牌 Hall）',
        '家庭背景': '咬牙抢进传说中本地传统极浓的老牌舍堂，原本指望靠住宿省一笔西环月租，很快却发现真正的门槛在每天夜里的社交场。',
        '擅长与学业': '抗压能力强、性格坦诚，喝得了两罐冰啤，正努力学会在老鬼环伺的聚会里不怯场。',
        '重要物品': '印着 Hall 徽章的新院服卫衣、半打没开封的维他柠檬茶、一串还没记熟大门密码的房门钥匙。',
        '开局心事': '十一点半 Common Room 又热火朝天喊起听不懂的 Dem Beat 口号，有几个庄员已经端着酒走过来了。',
        '开场地点': '薄扶林老牌舍堂 Hall Common Room',
        '开场时段': '夜间（23:20）'
      },
      story: '十一点二十分的 Hall 公共休息室灯火通明，几张长桌拼在一起堆满烧味外卖盒和冰啤酒罐，喧闹声混着快语速的粤语接龙直往天花板飘；门廊边还空出几只塑料方凳。',
      action: '从走廊踱进休息室角落，打量长桌两边闹腾的人群先找个落脚位。'
    },
    'hku-west': {
      campus: '香港大学',
      title: '西环旧唐楼分租港漂',
      offsetYear: 0,
      mmdd: '10-14',
      fields: {
        '年龄': '20岁',
        '班级或身份': '香港大学本科生（坚尼地城校外合租）',
        '家庭背景': '没续上 Hall 宿位后退居坚尼地城科士街老唐楼四楼单间，推开铁窗就能看到电车与街角烧腊铺霓虹。',
        '擅长与学业': '独自打理衣食租约与修课，已摸清茶餐厅「走甜飞冰」暗号，只对虚情假意的社交圈敬而远之。',
        '重要物品': '旧唐楼铜钥匙串、随身折叠黑伞、贴满英文文献标记的笔记本电脑。',
        '开局心事': '刚下山回来踩着湿漉漉窄楼梯上楼，天台门缝里忽然晃出来一束橘黄台灯光。',
        '开场地点': '坚尼地城 海旁与科士街唐楼',
        '开场时段': '深夜（23:50）'
      },
      story: '十月中旬夜里海旁吹起微凉咸风，科士街老唐楼楼道里声控灯坏了一半，只有楼梯尽头天台门缝渗出淡淡暖光与咖啡苦香。门口搁着两箱装满胶片和建筑纸筒的旧纸皮箱。',
      action: '顺着窄楼梯走到顶层停步，轻叩两下虚掩的防盗铁门问一句是不是有人在。'
    },
    'hku-moot': {
      campus: '香港大学',
      title: '智华馆通宵赶DDL',
      offsetYear: 0,
      mmdd: '11-03',
      fields: {
        '年龄': '19岁',
        '班级或身份': '香港大学经管学院本科生',
        '家庭背景': '同届里少数敢硬刚全英汇报、不想被小组组员当免费苦力的学生，今晚决定在智华馆通宵把核心逻辑重写一遍。',
        '擅长与学业': '极擅长数据建模与法商英文检索，眼神清冷笃定，嘴皮子不饶人。',
        '重要物品': '贴满便利贴的原版 Case Study 讲义、一杯特浓无糖冰美式、刚批完一轮红字批注的 Essay 初稿。',
        '开局心事': '刚才同组几名本地组员用粤语五分钟拍板塞来最琐碎的附录活；趁着通宵自习区还空出半截长桌，先把最硬的那部分啃下来。',
        '开场地点': '百周年校园 智华馆三楼',
        '开场时段': '凌晨（01:15）'
      },
      story: '凌晨一点一刻，智华馆通宵自习区静得只听见空调风声和机械键盘轻敲声。玻璃墙外香港大学站方向已经熄了大半霓虹，靠柱长桌那头还空着几个带插座的座位。',
      action: '端着那杯新买的冰美式走到靠窗空桌前拉开椅子，放低笔记本电脑准备干通宵。'
    }
  };

  function safePlayerAvatar() {
    var wins = windowList();
    for (var i = 0; i < wins.length; i++) {
      try {
        var val = wins[i].localStorage && wins[i].localStorage.getItem('jy-avatar:主角');
        if (typeof val === 'string' && /^(https?:\/\/|data:image\/)/.test(val.trim())) return val.trim();
      } catch (_) {}
      try {
        var mem = wins[i].__jyAvatarCache && wins[i].__jyAvatarCache['主角'];
        if (typeof mem === 'string' && /^(https?:\/\/|data:image\/)/.test(mem.trim())) return mem.trim();
      } catch (_) {}
    }
    return '';
  }

  function getCampus(root) {
    var val = root && root.getAttribute('data-campus');
    return CAMPUS_META[val] ? val : DEFAULT_CAMPUS;
  }

  function getOpeningStep(root) {
    return root && root.getAttribute('data-opening-step') === 'form' ? 'form' : 'portal';
  }

  function applyHeaderMeta(root, meta) {
    if (!root || !meta) return;
    var crest = root.querySelector('[data-opening-crest]');
    if (crest) crest.innerHTML = meta.crest;
    var kicker = root.querySelector('[data-opening-kicker]');
    if (kicker) kicker.textContent = meta.kicker;
    var title = root.querySelector('[data-opening-title]');
    if (title) title.textContent = meta.title;
    var copy = root.querySelector('[data-opening-copy]');
    if (copy) copy.textContent = meta.copy;
    var stamp = root.querySelector('[data-opening-stamp]');
    if (stamp) stamp.textContent = meta.stamp;
  }

  function triggerCampusAnimation(root, campus) {
    if (!root) return;
    if (root.__jyAnimTimer) {
      clearTimeout(root.__jyAnimTimer);
      root.__jyAnimTimer = null;
    }
    root.removeAttribute('data-campus-anim');
    try { void root.offsetWidth; } catch (_) {}
    root.setAttribute('data-campus-anim', campus === '香港大学' ? 'hku' : 'jiyang');
    root.__jyAnimTimer = setTimeout(function () {
      root.__jyAnimTimer = null;
      if (root.isConnected) root.removeAttribute('data-campus-anim');
    }, 760);
  }

  function setOpeningStep(root, step, opts) {
    if (!root) return;
    var nextStep = step === 'form' ? 'form' : 'portal';
    root.setAttribute('data-opening-step', nextStep);
    if (nextStep === 'form') {
      root.__jyEnteredForm = true;
      applyHeaderMeta(root, CAMPUS_META[getCampus(root)] || CAMPUS_META[DEFAULT_CAMPUS]);
      if (opts && opts.animate) triggerCampusAnimation(root, getCampus(root));
    } else {
      root.__jyEnteredForm = false;
      if (root.__jyAnimTimer) {
        clearTimeout(root.__jyAnimTimer);
        root.__jyAnimTimer = null;
      }
      root.removeAttribute('data-campus-anim');
      applyHeaderMeta(root, PORTAL_META);
    }
  }

  function setCampus(root, campus, opts) {
    if (!root) return;
    var next = CAMPUS_META[campus] ? campus : DEFAULT_CAMPUS;
    var prev = getCampus(root);
    var meta = CAMPUS_META[next];
    var enterForm = opts && opts.enterForm === true ? true : getOpeningStep(root) === 'form';
    root.setAttribute('data-campus', next);
    if (enterForm) {
      root.__jyEnteredForm = true;
      root.setAttribute('data-opening-step', 'form');
    }
    root.querySelectorAll('[data-action="select-campus"]').forEach(function (btn) {
      var selected = btn.getAttribute('data-campus-choice') === next;
      btn.setAttribute('data-selected', selected ? 'true' : 'false');
      if (btn.getAttribute('role') === 'radio' || btn.closest('[role="radiogroup"]')) {
        btn.setAttribute('aria-checked', selected ? 'true' : 'false');
      }
    });
    applyHeaderMeta(root, getOpeningStep(root) === 'form' ? meta : PORTAL_META);
    var idSchool = root.querySelector('[data-opening-id-school]');
    if (idSchool) idSchool.textContent = meta.idSchool;
    var yearHint = root.querySelector('[data-opening-year-hint]');
    if (yearHint) yearHint.textContent = meta.yearHint;
    root.querySelectorAll('[data-campus-only]').forEach(function (el) {
      el.hidden = el.getAttribute('data-campus-only') !== next;
    });
    var notice = root.querySelector('[data-campus-notice]');
    if (notice) {
      notice.textContent = '';
      notice.hidden = true;
    }
    var curGreeting = getGreetingIndex(root);
    if (next === '香港大学' && curGreeting < 10) setGreetingIndex(root, 10);
    else if (next === '暨阳中学' && curGreeting >= 10) setGreetingIndex(root, 1);
    if (!opts || !opts.keepFields) {
      var prevMeta = CAMPUS_META[prev] || CAMPUS_META[DEFAULT_CAMPUS];
      var clsEl = root.querySelector('[data-field="班级或身份"]');
      if (clsEl && (!elementValue(clsEl) || elementValue(clsEl) === prevMeta.defaultClass)) clsEl.value = meta.defaultClass;
      var yearEl = root.querySelector('[data-field="开始年份"]');
      if (yearEl && (!elementValue(yearEl) || elementValue(yearEl) === prevMeta.defaultYear)) yearEl.value = meta.defaultYear;
      var ageEl = root.querySelector('[data-field="年龄"]');
      if (next === '香港大学' && ageEl && elementValue(ageEl) === '18岁') ageEl.value = '19岁';
      else if (next === '暨阳中学' && ageEl && elementValue(ageEl) === '19岁') ageEl.value = '18岁';
    }
    if (next !== '暨阳中学') setDlcEnabled(root, false);
    updateIdPreview(root);
    updateDlcHint(root);
    if (opts && opts.animate && enterForm) triggerCampusAnimation(root, next);
  }

  function updateIdPreview(root) {
    if (!root) return;
    var meta = CAMPUS_META[getCampus(root)] || CAMPUS_META[DEFAULT_CAMPUS];
    var name = readField(root, '姓名') || '未署名新生';
    var age = readField(root, '年龄') || '18岁';
    var gender = readField(root, '性别或称谓');
    var cls = readField(root, '班级或身份') || meta.defaultClass;
    var year = String(campusYear(readField(root, '开始年份') || meta.defaultYear));
    var setText = function (sel, val) {
      var el = root.querySelector(sel);
      if (el) el.textContent = val;
    };
    setText('[data-id-preview-name]', name);
    setText('[data-id-preview-meta]', age + ' · ' + (gender || '学生'));
    setText('[data-id-preview-class]', cls);
    setText('[data-id-preview-num]', year + '级 · 在读档案');
    setText('[data-id-preview-year]', year);
    setText('[data-id-preview-initial]', (name.replace(/\s+/g, '') || '新').slice(0, 1));
    var photo = root.querySelector('[data-id-preview-photo]');
    var cached = safePlayerAvatar();
    if (photo) {
      if (cached) {
        photo.src = cached;
        photo.hidden = false;
      } else {
        photo.hidden = true;
      }
    }
  }

  // DLC_PROGRESS_BEGIN
  function computeOpeningDlcProgress(originRaw, currentRaw, startYearRaw, paceRaw) {
    const oriYearMatch = String(originRaw || currentRaw || '').trim().match(/^(\d{4})/);
    const parsedYear = Number(startYearRaw);
    const startYear = (Number.isInteger(parsedYear) && parsedYear >= 1000 && parsedYear <= 9900)
      ? parsedYear
      : (oriYearMatch ? Number(oriYearMatch[1]) : 2020);
    function parseDay(raw) {
      const match = String(raw || '').trim().match(/^(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})(?!\d)/);
      if (!match) return null;
      const [, y, m, d] = match.map(Number);
      const day = new Date(Date.UTC(y, m - 1, d));
      return day.getUTCFullYear() === y && day.getUTCMonth() === m - 1 && day.getUTCDate() === d ? day.getTime() : null;
    }
    const oriMs = parseDay(originRaw) ?? parseDay(currentRaw) ?? Date.UTC(startYear, 8, 1);
    const curMs = parseDay(currentRaw) ?? oriMs;
    const originDate = new Date(oriMs).toISOString().slice(0, 10);
    const currentDate = new Date(curMs).toISOString().slice(0, 10);
    const gradMs = Date.UTC(startYear + 2, 6, 1);
    const isPostGradOrigin = oriMs >= gradMs;
    const remainDays = isPostGradOrigin ? 0 : Math.floor((gradMs - oriMs) / 86400000);
    const baseTotal = isPostGradOrigin ? 90 : Math.max(120, Math.min(400, Math.floor(remainDays * 0.92)));
    const pace = ['适中', '紧凑', '极速'].find(label => String(paceRaw).includes(label)) || '慢热';
    const paceScale = pace === '适中' ? 0.5 : pace === '紧凑' ? 0.25 : pace === '极速' ? 0.12 : 1;
    const totalDays = Math.max(8, Math.round(baseTotal * paceScale));
    const s1 = Math.max(1, Math.round(totalDays * 45 / 400));
    const s2 = Math.max(s1 + 1, Math.round(totalDays * 120 / 400));
    const s3 = Math.max(s2 + 1, Math.round(totalDays * 240 / 400));
    const s4 = totalDays;
    const dayNumber = Math.max(1, Math.floor((curMs - oriMs) / 86400000) + 1);
    const stageIndex = dayNumber <= s1 ? 0 : dayNumber <= s2 ? 1 : dayNumber <= s3 ? 2 : dayNumber <= s4 ? 3 : 4;
    const stageName = ['微兆潜龙期', '灵潮初涌期', '龙眼破禁期', '潜龙秘序期', '百宗出山期'][stageIndex];
    const modeLabel = pace === '慢热'
      ? (isPostGradOrigin ? '毕业后90日线' : totalDays < 400 ? `高三自适应${totalDays}日线` : '400日标准线')
      : `${pace} · ${totalDays}日线`;
    return { originDate, currentDate, dayNumber, stageIndex, stageName, stage: stageName, totalDays, s1, s2, s3, s4, isPostGradOrigin, pace, modeLabel };
  }
  // DLC_PROGRESS_END

  function isDlcEnabled(root) {
    var box = root && root.querySelector('[data-opening-dlc]');
    return !!(box && box.checked);
  }

  function updateDlcHint(root) {
    if (!root) return;
    var enabled = isDlcEnabled(root);
    var boxWrap = root.querySelector('[data-opening-dlc-box]');
    if (boxWrap) boxWrap.setAttribute('data-enabled', enabled ? 'true' : 'false');
    var cultivationFields = root.querySelector('[data-opening-dlc-fields]');
    if (cultivationFields) {
      cultivationFields.hidden = !enabled;
      cultivationFields.disabled = !enabled;
    }
    var hintEl = root.querySelector('[data-opening-dlc-hint]');
    if (!hintEl) return;
    var year = campusYear(readField(root, '开始年份') || '2020');
    var mode = getMode(root);
    var targetDate = '';
    if (mode === 'custom') {
      targetDate = readField(root, '开场日期');
    } else {
      var sc = GREETING_SCENES[getGreetingIndex(root)];
      if (sc && sc.date) targetDate = sc.date.replace(/^\d{4}/, String(year)).replaceAll('/', '-');
    }
    var progress = computeOpeningDlcProgress(targetDate || (year + '-09-01'), targetDate || (year + '-09-01'), year, readField(root, '灵潮节奏'));
    hintEl.textContent = enabled
      ? ('已开启（基准日 ' + progress.originDate + ' · ' + progress.modeLabel + '，第 ' + (progress.s4 + 1) + ' 日起百宗出山，同步激活云清晏/谢昭宁与灵脉体系）')
      : ('未开启（保持 100% 纯校园日常；若此刻改选开启将走' + progress.modeLabel + '）');
  }

  function setDlcEnabled(root, enabled) {
    if (!root) return;
    var box = root.querySelector('[data-opening-dlc]');
    if (box) box.checked = !!enabled;
    updateDlcHint(root);
  }

  function applyOpeningTemplate(root, key) {
    var tpl = OPENING_TEMPLATES[key];
    if (!tpl) return;
    root.__jyUserEditing = true;
    closePreview(root);
    var targetCampus = tpl.campus || DEFAULT_CAMPUS;
    if (getCampus(root) !== targetCampus) setCampus(root, targetCampus, { enterForm: true, animate: true });
    var defaultYear = CAMPUS_META[targetCampus]?.defaultYear || '2020';
    var year = campusYear(readField(root, '开始年份') || defaultYear);
    var payload = Object.assign({}, tpl.fields, {
      '开场日期': String(year + tpl.offsetYear) + '-' + tpl.mmdd
    });
    fillForm(root, payload);
    var customBox = root.querySelector('[data-custom-opening]');
    if (customBox) customBox.value = tpl.story || '';
    var promptBox = root.querySelector('[data-custom-prompt]');
    if (promptBox) promptBox.value = '';
    var actionBox = root.querySelector('[data-opening-action]');
    if (actionBox) actionBox.value = tpl.action || '';
    setCustomKind(root, 'manual');
    setMode(root, 'custom');
    if (tpl.enableDlc) setDlcEnabled(root, true);
    updateIdPreview(root);
    updateDlcHint(root);
    toast(root, '已填入「' + tpl.title + '」开局模板' + (tpl.enableDlc ? '（已自动开启都市修仙 DLC）' : '') + '，可直接开始或继续微调。', 'info');
  }

  function bindSceneThumbs(root) {
    var syncAvatar = function (img) {
      var charName = img.getAttribute('data-thumb-char');
      if (!charName) return;
      var wins = windowList();
      for (var i = 0; i < wins.length; i++) {
        try {
          var cached = wins[i].localStorage && wins[i].localStorage.getItem('jy-avatar:' + charName);
          if (typeof cached === 'string' && /^(https?:\/\/|data:image\/)/.test(cached.trim())) {
            img.src = cached.trim();
            img.hidden = false;
            return;
          }
        } catch (_) {}
        try {
          var memCached = wins[i].__jyAvatarCache && wins[i].__jyAvatarCache[charName];
          if (typeof memCached === 'string' && /^(https?:\/\/|data:image\/)/.test(memCached.trim())) {
            img.src = memCached.trim();
            img.hidden = false;
            return;
          }
        } catch (_) {}
      }
    };
    root.querySelectorAll('.jy-opening-scene-thumb img').forEach(function (img) {
      if (img.__jyFallbackBound) {
        syncAvatar(img);
        return;
      }
      img.__jyFallbackBound = true;
      img.addEventListener('error', function () {
        var step = Number(img.dataset.fallbackStep || '0');
        var next = step === 0 ? img.getAttribute('data-fallback-src') : (step === 1 ? img.getAttribute('data-fallback-raw') : '');
        img.dataset.fallbackStep = String(step + 1);
        if (next && next !== img.src) img.src = next;
        else img.hidden = true;
      });
      syncAvatar(img);
    });
  }
  var PLACEHOLDER = '<OpeningSetupUI/>';
  var cleanups = [];
  var timers = [];
  var observer = null;
  var activeRoot = null;
  var submitting = false;
  var bindTimer = null;

  // 预写开场对应的场景补丁（按各自开场白正文事实填写，不统一套 9/1 早自习）。
  var GREETING_SCENES = {
    1: {
      date: '2020/09/01', week: '星期二', time: '早自习', weather: '晴', location: '暨阳中学 教学楼四楼 高二（8）班教室',
      area: '校园', privacy: '公开', pace: '日常铺垫', semester: '高二上', focus: '群体', schoolEvent: '无',
      present: {
        '苏晚棠': { pos: '教室后排靠窗座位', top: '白色短袖校服衬衫', bottom: '深色校服百褶裙', action: '把零食塞进抽屉，回头打量新同学', mood: '好奇里带一点审视', inner: '新来的会坐哪儿？' },
        '温书语': { pos: '窗边第二排', top: '白色短袖校服衬衫', bottom: '深色校服长裤', action: '低头看一本卷了边的课外书', mood: '安静，不愿被打扰', inner: '希望今天不要有人来搭话。' },
        '许念安': { pos: '讲台旁', top: '白色短袖校服衬衫', bottom: '深色校服裙', action: '整理各科的作业本', mood: '平静', inner: '' },
        '沈若微': { pos: '最后一排靠墙角落', top: '洗得发白的校服短袖', bottom: '洗得发白的校服长裤', action: '把自己缩进墙角，低头避开视线', mood: '紧张，想消失', inner: '不要看我。' },
        '慕佳芊': { pos: '讲台上', top: '浅色衬衫', bottom: '及膝浅色半裙', action: '转身写板书，粉笔声清脆', mood: '从容而克制', inner: '这一届会比上一届更难带吗。' }
      }
    },
    2: {
      date: '2020/09/03', week: '星期四', time: '课间', weather: '晴', location: '暨阳中学 高二教师办公室（英语组）',
      area: '校园', privacy: '半私密', pace: '日常铺垫', semester: '高二上', focus: '慕佳芊', schoolEvent: '无',
      present: {
        '慕佳芊': { pos: '英语组办公桌前', top: '浅色衬衫', bottom: '及膝半裙', action: '指尖转着系毛绒兔子吊坠的车钥匙，抬眼看向门口', mood: '轻快随和，带点打量笑意', inner: '这时候专程来三楼，是有正事，还是找借口喘口气？' }
      }
    },
    3: {
      date: '2020/08/29', week: '星期六', time: '下午', weather: '晴热', location: '城区 浣江路巷口',
      area: '城区', privacy: '公开', pace: '事件触发', semester: '高二上', focus: '苏晚棠', schoolEvent: '无',
      present: {
        '苏晚棠': { pos: '黑色奔驰车旁', top: '白色 T 恤', bottom: '深蓝色牛仔短裤', action: '拎着奶茶站在车门边，抬了抬下巴', mood: '心虚又好奇', inner: '这人怎么偏偏在这儿。' }
      }
    },
    4: {
      date: '2020/09/04', week: '星期五', time: '午休', weather: '晴', location: '学校图书馆 B 区第三排',
      area: '校园', privacy: '半私密', pace: '日常铺垫', semester: '高二上', focus: '温书语', schoolEvent: '无',
      present: {
        '温书语': { pos: '书架旁', top: '白色短袖校服衬衫', bottom: '深色校服长裤', action: '把一本旧版《边城》放回书架', mood: '安静而专注', inner: '他会不会真的来。' }
      }
    },
    5: {
      date: '2020/09/07', week: '星期一', time: '夜间', weather: '晴', location: '老城窄巷（学校东南侧）',
      area: '城区', privacy: '半私密', pace: '事件触发', semester: '高二上', focus: '沈若微', schoolEvent: '无',
      present: {
        '沈若微': { pos: '青砖墙边', top: '洗得发白的校服短袖', bottom: '洗得发白的校服长裤', action: '背贴着墙，攥紧书包带发抖', mood: '恐惧到极点', inner: '谁来……谁都好。' }
      }
    },
    6: {
      date: '2020/09/01', week: '星期二', time: '傍晚', weather: '晴', location: '暨阳中学 教学楼四楼 高二（8）班教室',
      area: '校园', privacy: '半私密', pace: '日常铺垫', semester: '高二上', focus: '许念安', schoolEvent: '无',
      present: {
        '许念安': { pos: '讲台旁', top: '白色短袖校服衬衫', bottom: '深色校服裙', action: '把作业本码齐，抬头看向后门', mood: '温和而笃定', inner: '他回来了。' }
      }
    },
    7: {
      date: '2020/09/12', week: '星期六', time: '下午', weather: '多云', location: '青悦城四楼 无招牌咖啡馆',
      area: '周边', privacy: '半私密', pace: '日常铺垫', semester: '高二上', focus: '陈芷汀', schoolEvent: '无',
      present: {
        '陈芷汀': { pos: '靠窗卡座', top: '黑色无袖连衣裙', bottom: '（连衣裙）', action: '托着腮看向门口，指尖轻轻敲杯壁', mood: '打量与试探的兴致', inner: '照片和本人差多少呢。' }
      }
    },
    8: {
      date: '2020/09/02', week: '星期三', time: '下午课', weather: '晴', location: '行政楼 校长办公室门口',
      area: '校园', privacy: '半私密', pace: '事件触发', semester: '高二上', focus: '虞淑婉', schoolEvent: '无',
      present: {
        '虞淑婉': { pos: '办公室门内', top: '米白色真丝衬衫', bottom: '黑色直筒西裤', action: '低头俯视跌坐在地的人', mood: '被打断的愠怒与警觉', inner: '他看到了多少。' }
      }
    },
    9: {
      date: '2020/09/03', week: '星期四', time: '上午课', weather: '晴', location: '暨阳中学 教学楼四楼 高二（8）班教室',
      area: '校园', privacy: '公开', pace: '日常铺垫', semester: '高二上', focus: '云清晏', schoolEvent: '无',
      present: {
        '苏晚棠': { pos: '靠窗后排座位', top: '白色短袖校服衬衫', bottom: '深色校服百褶裙', action: '懒洋洋支着下颌看窗外，听见动静后抬眸打量讲台', mood: '随性好奇', inner: '从外省转来的借读生？看着倒挺冷清。' },
        '温书语': { pos: '窗边第二排', top: '白色短袖校服衬衫', bottom: '深色校服长裤', action: '指尖压着翻过的书页抬眼望向讲台', mood: '安静敏锐', inner: '方才那阵穿堂风怎么凉得有点奇怪。' },
        '许念安': { pos: '讲台旁', top: '白色短袖校服衬衫', bottom: '深色校服裙', action: '攥着花名册准备领新同学认座位发书单', mood: '周到从容', inner: '先把名签与新书单登记好。' },
        '沈若微': { pos: '最后一排靠墙角落', top: '洗得发白的校服短袖', bottom: '洗得发白的校服长裤', action: '垂眼安静整理抽屉，尽量不惹注意', mood: '克制平静', inner: '新来的同学看起来很安静，挺好。' },
        '云清晏': { pos: '讲台前班主任身侧', top: '洗得规整的暨阳中学白衬衣校服与领结', bottom: '深青校裙与过踝袜鞋', action: '垂眸环视过安静下来的教室，极轻地颔首致意后循过道走下台阶', mood: '疏离清冷，初临红尘的淡静微察', inner: '归元眼散逸在山风里的余韵竟真落进这间寻常教室……红尘烟火原是这般鲜活。' }
      }
    },
    10: {
      date: '2024/09/02', week: '星期一', time: '中午', weather: '晴热', location: '香港大学 百周年校园广场',
      area: '校园', privacy: '公开', pace: '日常铺垫', semester: '大一上', focus: '群体', schoolEvent: 'Ocamp迎新周',
      present: {
        '周嘉欣': { pos: '百周年广场迎新石阶', top: '印着 Hall 徽章的宽松卫衣', bottom: '浅色牛仔热裤与帆布鞋', action: '拿一叠迎新宣传单拍着手，热情往经过的几名新生手里递茶餐厅认路指南', mood: '爽朗热络，带着护新人的架势', inner: '新学期人这么多，希望刚落地的同学别让石塘咀水吧吓着。' },
        '林清禾': { pos: '广场摊位旁树荫下', top: '浅青棉质衬衫', bottom: '卡其直筒长裤', action: '耳尖微一紧地攥着双肩包带子，低头继续核对手机上的课程表', mood: '略微紧绷又暗暗较劲', inner: '早晚有一天，我要让他们再也懒得用那种眼神看过来。' },
        '梁芷澄': { pos: '上层本部红砖石廊边', top: '象牙白真丝衬衫', bottom: '黑色高腰烟管西裤', action: '怀抱英文法典驻足俯视下方广场人群半拍，礼貌清淡地停驻目光', mood: '疏离自持、习惯性审视', inner: '九月的迎新广场还是一如既往吵得头疼。' }
      }
    },
    11: {
      date: '2024/09/06', week: '星期五', time: '傍晚', weather: '晴', location: '香港大学 本部大楼二楼 陆佑堂外走廊',
      area: '校园', privacy: '半私密', pace: '日常铺垫', semester: '大一上', focus: '梁芷澄', schoolEvent: '无',
      present: {
        '梁芷澄': { pos: '红砖拱廊白色罗马柱旁', top: '定制炭黑西装短外套与象牙白真丝衬衫', bottom: '炭黑西装一步裙与低跟皮鞋', action: '拿湿纸巾轻擦刚掐灭女士薄荷烟的指尖，垂眸打量廊道走近的新面孔', mood: '克制疏离，带一缕冷淡审视', inner: '刚才里头那帮人又拿口音当笑话……走廊里倒忽然多了道生面孔，不知听见多少。' }
      }
    },
    12: {
      date: '2024/09/04', week: '星期三', time: '夜间', weather: '闷热', location: '西环石塘咀 街市旧茶餐厅大排档',
      area: '周边', privacy: '公开', pace: '事件触发', semester: '大一上', focus: '周嘉欣', schoolEvent: 'Ocamp迎新周',
      present: {
        '周嘉欣': { pos: '大排档卡座圆凳旁', top: '灰色 Hall 运动卫衣', bottom: '深色运动短裤与拖鞋', action: '拿冰水瓶敲台替前面被凶的新生粤语点单解完围，顺手拉开空凳望向门口刚进来的人', mood: '热烈仗义又爽利', inner: '阿叔火气旺成咁，刚站门口或空桌边那位不知道是要坐下食定单外带。' }
      }
    },
    13: {
      date: '2024/09/14', week: '星期六', time: '深夜', weather: '暴雨', location: '坚尼地城 科士街旧唐楼天台房',
      area: '周边', privacy: '半私密', pace: '事件触发', semester: '大一上', focus: '顾以宁', schoolEvent: '无',
      present: {
        '顾以宁': { pos: '旧帆布折叠椅内侧', top: '宽大男款格子衬衫（颈挂胶片机）', bottom: '黑色运动短裤（赤脚）', action: '赤脚用脚尖勾开半掩的防盗铁门一掌宽，把桌角那壶黑咖啡挪开半寸打量门外人', mood: '慵懒直率，带着夜猫子式的好奇笑意', inner: '这场暴雨还能逼人爬上六楼天台，倒比楼下白天那些端着架子的顺眼些。' }
      }
    },
    14: {
      date: '2024/10/22', week: '星期二', time: '深夜', weather: '夜雨', location: '百周年校园与智华馆',
      area: '校园', privacy: '半私密', pace: '日常铺垫', semester: '大一上', focus: '林清禾', schoolEvent: '期中与Group Project周',
      present: {
        '林清禾': { pos: '智华馆三楼静音区走廊边', top: '米白针织开衫与浅色棉衬衫', bottom: '百褶中裙与帆布鞋', action: '把散落在过道边的彩色便利贴讲义拢回怀里，略显局促地抬头望向经过的人', mood: '克制守礼，藏着熬夜后的微倦', inner: '还好不是刚才同组那几个人回头……希望没挡着别人的路。' }
      }
    },
    15: {
      date: '2024/09/20', week: '星期五', time: '傍晚', weather: '阵雨', location: '中环与兰桂坊（西半山般咸道书店檐下）',
      area: '城区', privacy: '半私密', pace: '日常铺垫', semester: '大一上', focus: '沈砚秋', schoolEvent: '无',
      present: {
        '沈砚秋': { pos: '般咸道旧书店遮雨檐下', top: '雾霾蓝醋酸真丝衬衫与薄风衣', bottom: '高腰过膝黑一步裙与低跟乐福鞋', action: '重新戴回擦净水雾的金丝无框眼镜，把装满论文的牛皮纸袋往怀里护了护，侧首温和打量同在檐下的人', mood: '沉静温和，眼底带一丝连轴转后的倦意', inner: '这阵雨一时半会儿停不了……倒难得在半山斜街偷得片刻清静。' }
      }
    },
    16: {
      date: '2024/09/18', week: '星期三', time: '傍晚', weather: '晴朗微风', location: '坚尼地城海旁与唐楼（新海旁海景公寓楼下）',
      area: '周边', privacy: '公开', pace: '日常铺垫', semester: '大一上', focus: '伊丽莎白', schoolEvent: '无',
      present: {
        '伊丽莎白': { pos: '新海旁防波堤护栏边', top: '敞领象牙白宽松亚麻衬衫与白色罗纹短背心', bottom: '高腰浅蓝直筒牛仔裤与米白帆布鞋', action: '站起身拍了拍膝盖，晃了晃手里刚出炉还冒热气的菠萝油纸袋，笑盈盈望向海旁经过的新面孔', mood: '明媚松弛，带着西环落日海风般的轻快好奇', inner: 'Still ignoring me, huh... Whoever just walked by looks friendly though—and I definitely cannot finish two pineapple buns on my own.' }
      }
    },
    17: {
      date: '2024/10/18', week: '星期五', time: '深夜', weather: '微凉', location: '百周年校园与智华馆（三楼隔音讨论室）',
      area: '校园', privacy: '半私密', pace: '日常铺垫', semester: '大一上', focus: '叶咏诗', schoolEvent: '无',
      present: {
        '叶咏诗': { pos: '智华馆 304 隔音讨论室桌边', top: '浅粉纽扣针织开衫与淡杏色雪纺衬衫', bottom: '深蓝过膝百褶裙与巧克力色乐福鞋', action: '飞快把滚落的黑色丝绒小袋塞回托特包夹层拉紧拉链，重新挂起礼貌微笑望向门边来人', mood: '表面镇定克制，耳尖泛红、心跳骤乱', inner: '还好动作够快……刚才那截皮扣应该冇被人睇清挂？呢个时候点解仲有人行过……' }
      }
    },
    18: {
      date: '2024/10/11', week: '星期五', time: '傍晚', weather: '晴微风', location: '西环石塘咀与茶餐厅（下班晚市）',
      area: '周边', privacy: '公开', pace: '日常铺垫', semester: '大一上', focus: '陆舒然', schoolEvent: '无',
      present: {
        '陆舒然': { pos: '石塘咀旧茶餐厅靠窗卡座边', top: '浅燕麦米白雪纺衬衫', bottom: '高腰暖卡其阔腿西裤与米色乐福鞋', action: '红着耳尖用普通话点完热柠茶后揉了揉发酸的肩颈，把准备北上深圳的帆布袋往腿边挪了挪', mood: '略带局促与疲惫，唯想到明天去深圳才泛起一丝轻快', inner: '又没敢用粤语点单……熬完今晚，明早一过关去深圳找室友就能好好喘口气了。' }
      }
    },
    19: {
      date: '2024/10/18', week: '星期五', time: '夜晚', weather: '雨后微湿', location: '尖沙咀发利大厦电梯口',
      area: '城区', privacy: '半私密', pace: '日常铺垫', semester: '大一上', focus: '黎思琪', schoolEvent: '无',
      present: {
        '黎思琪': { pos: '尖沙咀发利大厦老式电梯厢内', top: '炭黑针织吊带裙与薄款米色开衫', bottom: '针织短裙与浅口单鞋', action: '按住电梯开门键慌乱缩在角落，死死抱住露出一角浅灰旧卫衣的帆布袋', mood: '惨白惊恐，死死忍着发颤与羞耻', inner: '点解会喺呢度撞见港大嘅人……求你唔好叫我个名，当从来冇见过我……' }
      }
    },
    20: {
      date: '2024/10/19', week: '星期六', time: '夜晚', weather: '绵密晚雨', location: '半山罗便臣道大宅偏厅',
      area: '城区', privacy: '半私密', pace: '日常铺垫', semester: '大一上', focus: '傅清岚', schoolEvent: '无',
      present: {
        '傅清岚': { pos: '罗便臣道大宅偏厅米白沙发', top: '香槟金重磅真丝衬衫（配南洋珍珠耳钉）', bottom: '高腰过膝炭灰铅笔裙与低跟浅口皮鞋', action: '端坐沙发慢条斯理摩挲骨瓷茶杯沿，越过茶烟温和而精准地审视来客', mood: '端庄从容、礼貌疏离，深藏一丝无人察觉的空宅倦意', inner: '呢位年轻人倒系沉得住气，唔似中环嗰班油滑世家子弟……先听听对方点讲，再睇下值唔值得多留半句。' }
      }
    },
    21: {
      date: '2024/10/18', week: '星期五', time: '傍晚', weather: '暮色霓虹微凉', location: '铜锣湾与维港夜景',
      area: '城区', privacy: '公开', pace: '日常铺垫', semester: '大一上', focus: '徐苡晴', schoolEvent: '无',
      present: {
        '徐苡晴': { pos: '铜锣湾渣甸街老牌茶餐厅靠窗卡座', top: '浅杏色短款修身针织衫（颈挂白色降噪耳机）', bottom: '高腰水洗牛仔短裙与厚底乐福鞋', action: '刚凭台湾国语腔点完单，却因蓝牙断连外放B站陶喆上海场直拍和小红书深圳攻略，耳尖爆红把手机扣在桌上嘴硬找补', mood: '被抓包的社死慌乱与死鸭子嘴硬，夹着对大陆同校的好奇', inner: '惨了啦蓝牙怎么偏偏这时候断掉！要是让他知道我爸是政论名嘴、我私下还狂刷B站直拍跟深圳火锅，真的超丢脸的欸！' }
      }
    }
  };

  // JY_OPENING_CALENDAR_BEGIN
  const openingPeriods = [{"id":"高二上","start":[0,"08-01"],"end":[1,"02-20"]},{"id":"高二下","start":[1,"02-21"],"end":[1,"06-30"]},{"id":"暑假","start":[1,"07-01"],"end":[1,"08-31"]},{"id":"高三上","start":[1,"09-01"],"end":[2,"02-20"]},{"id":"高三下","start":[2,"02-21"],"end":[2,"06-30"]},{"id":"已毕业","start":[2,"07-01"],"end":[99,"12-31"]}];
  const hkuOpeningPeriods = [{"id":"大一上","start":[0,"08-15"],"end":[0,"12-31"]},{"id":"大一下","start":[1,"01-01"],"end":[1,"05-31"]},{"id":"暑期实习","start":[1,"06-01"],"end":[1,"08-31"]},{"id":"高年级","start":[1,"09-01"],"end":[4,"06-30"]},{"id":"已毕业","start":[4,"07-01"],"end":[99,"12-31"]}];
  // Shared by the prompt, calendar and MVU. Dates are in the story's local calendar.
  function campusDate(value) {
    const date = typeof value === 'string' ? value.replaceAll('/', '-') : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
    const parsed = new Date(date + 'T12:00:00Z');
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : '';
  }

  function campusYear(value) {
    const year = Number(value);
    return Number.isInteger(year) && year >= 1000 && year <= 9900 ? year : 2020;
  }

  function campusAnchor(edge, year) {
    return edge ? `${year + edge[0]}-${edge[1]}` : '';
  }

  function campusPeriod(periods, date, year, academic) {
    if (academic === '已毕业') return periods.find(period => period.id === '已毕业');
    date = campusDate(date);
    if (!date) return null;
    return periods.find(period => date >= campusAnchor(period.start, year) && date <= campusAnchor(period.end, year)) || null;
  }

  function campusAgeAt(birthday, date) {
    const birth = campusDate(birthday);
    const now = campusDate(date);
    if (!birth || !now || birth > now) return null;
    return Number(now.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(now.slice(5) < birth.slice(5));
  }

  function campusPlayerClass(identity, academic) {
    // Keep custom identities, transfers and class changes from the story.
    if (identity !== '暨阳中学高二重点班学生' && identity !== '暨阳中学高三重点班学生') return identity;
    if (academic === '已毕业') return '暨阳中学毕业生';
    if (academic === '高三上' || academic === '高三下') return '暨阳中学高三重点班学生';
    return identity;
  }
  // JY_OPENING_CALENDAR_END

  function stop() {
    cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* noop */ } });
    cleanups = [];
    timers.forEach(function (id) { clearTimeout(id); clearInterval(id); });
    timers = [];
    clearTimeout(bindTimer);
    bindTimer = null;
    if (observer) { try { observer.disconnect(); } catch (e) { /* noop */ } observer = null; }
    activeRoot = null;
  }

  try { if (window[GLOBAL_KEY] && typeof window[GLOBAL_KEY].stop === 'function') window[GLOBAL_KEY].stop(); } catch (e) { /* noop */ }

  // ---------- DOM 访问 ----------
  function windowList() {
    var out = [];
    function add(w) { if (w && out.indexOf(w) === -1) out.push(w); }
    add(window);
    try { add(window.parent); } catch (e) { /* noop */ }
    try { add(window.top); } catch (e) { /* noop */ }
    out.slice().forEach(function (w) {
      try { (w.document ? w.document.querySelectorAll('iframe') : []).forEach(function (frame) { try { add(frame.contentWindow); } catch (e) { /* noop */ } }); } catch (e) { /* noop */ }
    });
    return out;
  }

  function documentList() {
    var docs = [];
    windowList().forEach(function (w) {
      try { if (w.document && docs.indexOf(w.document) === -1) docs.push(w.document); } catch (e) { /* noop */ }
    });
    return docs;
  }

  function rootList() {
    var roots = [];
    documentList().forEach(function (doc) {
      try { doc.querySelectorAll(ROOT_SELECTOR).forEach(function (root) { if (roots.indexOf(root) === -1) roots.push(root); }); } catch (e) { /* noop */ }
    });
    return roots;
  }

  function fieldElements(root) { return Array.prototype.slice.call(root.querySelectorAll('[data-field]')); }

  function elementValue(el) {
    if (!el) return '';
    return String(('value' in el) ? el.value : (el.textContent || '')).trim();
  }

  function readField(root, name) {
    var el = root.querySelector('[data-field="' + name + '"]');
    return elementValue(el);
  }

  function readForm(root) {
    var data = {};
    fieldElements(root).forEach(function (el) {
      var key = el.getAttribute('data-field');
      if (!key) return;
      data[key] = elementValue(el) || '未设定';
    });
    return data;
  }

  function fillForm(root, data) {
    fieldElements(root).forEach(function (el) {
      var key = el.getAttribute('data-field');
      var value = data && data[key];
      if (typeof value !== 'string') return;
      var next = value === '未设定' ? '' : value;
      if (key === '灵潮节奏' && !next) next = DEFAULT_FIELDS['灵潮节奏'];
      if ('value' in el) el.value = next; else el.textContent = next;
    });
    updateIdPreview(root);
  }

  function readText(root, selector) {
    var el = root.querySelector(selector);
    return el ? String(('value' in el) ? el.value : el.textContent || '').trim() : '';
  }

  function getMode(root) { return root.getAttribute('data-opening-mode') === 'custom' ? 'custom' : 'preset'; }

  function setMode(root, mode) {
    root.setAttribute('data-opening-mode', mode === 'custom' ? 'custom' : 'preset');
    root.querySelectorAll('[data-action="select-mode"]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-mode') === mode ? 'true' : 'false');
    });
  }

  function getCustomKind(root) {
    return root.getAttribute('data-custom-kind') === 'manual' ? 'manual' : 'ai';
  }

  function setCustomKind(root, kind) {
    var next = kind === 'manual' ? 'manual' : 'ai';
    root.setAttribute('data-custom-kind', next);
    root.querySelectorAll('[data-action="select-custom-kind"]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-custom-kind-pick') === next ? 'true' : 'false');
    });
  }

  function isAiCustomOpening(root, customPrompt, customStory) {
    if (getMode(root) !== 'custom') return false;
    var kind = getCustomKind(root);
    if (kind === 'manual') return false;
    return Boolean(customPrompt) || !customStory;
  }

  function getGreetingIndex(root) {
    var n = Number(root.getAttribute('data-greeting-index'));
    return (Number.isFinite(n) && n >= 1 && n < GREETING_NAMES.length) ? Math.floor(n) : 1;
  }

  function setGreetingIndex(root, index) {
    root.setAttribute('data-greeting-index', String(index));
    root.querySelectorAll('[data-action="select-greeting"]').forEach(function (btn) {
      var selected = Number(btn.getAttribute('data-greeting')) === index;
      btn.setAttribute('data-selected', selected ? 'true' : 'false');
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
  }

  // ---------- 学籍档案（当前酒馆地址的浏览器收藏，可跨聊天复用） ----------
  function readArchive(storage, key) {
    if (!key.startsWith(ARCHIVE_PREFIX)) return null;
    var raw = storage.getItem(key);
    if (!raw) return null;
    try {
      var record = JSON.parse(raw);
      if (!record || typeof record.name !== 'string' || !Number.isFinite(record.savedAt) ||
          Math.abs(record.savedAt) > 8640000000000000 || !record.fields ||
          typeof record.fields !== 'object' || Array.isArray(record.fields)) return null;
      return record;
    } catch (error) {
      return null;
    }
  }

  function renderArchiveList(panel, storage, selectedKey) {
    var select = panel.querySelector('[data-archive-select]');
    var entries = Object.keys(storage).map(function (key) {
      return [key, readArchive(storage, key)];
    }).filter(function (entry) { return entry[1]; });
    entries.sort(function (a, b) { return b[1].savedAt - a[1].savedAt; });
    var options = entries.map(function ([key, record]) {
      var option = panel.ownerDocument.createElement('option');
      option.value = key;
      option.textContent = record.name + ' · ' + new Date(record.savedAt).toLocaleString('zh-CN', {
        dateStyle: 'short', timeStyle: 'short'
      });
      return option;
    });
    if (!options.length) {
      var empty = panel.ownerDocument.createElement('option');
      empty.value = '';
      empty.textContent = '暂无本地档案';
      options.push(empty);
    }
    select.replaceChildren(...options);
    if (entries.some(function (entry) { return entry[0] === selectedKey; })) select.value = selectedKey;
    select.disabled = !entries.length;
    panel.querySelector('[data-action="load-archive"]').disabled = !entries.length;
    panel.querySelector('[data-action="delete-archive"]').disabled = !entries.length;
  }

  function captureForm(root, name) {
    var fields = Object.fromEntries(fieldElements(root).map(function (field) {
      return [field.dataset.field, field.value];
    }));
    var savedAt = Date.now();
    return {
      name: name.slice(0, 60), savedAt: savedAt, fields: fields,
      campus: getCampus(root),
      mode: getMode(root), greeting: getGreetingIndex(root),
      customKind: getCustomKind(root),
      dlc: isDlcEnabled(root),
      prompt: (root.querySelector('[data-custom-prompt]') || {}).value || '',
      story: root.querySelector('[data-custom-opening]').value,
      action: root.querySelector('[data-opening-action]').value
    };
  }

  function restoreForm(root, selected) {
    root.__jyUserEditing = true;
    closePreview(root);
    fieldElements(root).forEach(function (field) {
      var value = selected.fields[field.dataset.field];
      field.value = typeof value === 'string' ? value : (DEFAULT_FIELDS[field.dataset.field] || '');
    });
    var loadedCampus = CAMPUS_META[selected.campus] ? selected.campus : DEFAULT_CAMPUS;
    setCampus(root, loadedCampus, { keepFields: true, enterForm: true, animate: true });
    setMode(root, selected.mode === 'custom' ? 'custom' : 'preset');
    var hasSavedStory = typeof selected.story === 'string' && Boolean(selected.story.trim());
    var hasSavedPrompt = typeof selected.prompt === 'string' && Boolean(selected.prompt.trim());
    setCustomKind(root, selected.customKind === 'manual' || (!selected.customKind && hasSavedStory && !hasSavedPrompt) ? 'manual' : 'ai');
    var greeting = selected.greeting;
    var validGreeting = Number.isInteger(greeting) && greeting >= 1 && greeting < GREETING_NAMES.length ? greeting : 1;
    setGreetingIndex(root, validGreeting);
    setDlcEnabled(root, loadedCampus === '暨阳中学' && (Boolean(selected.dlc) || (selected.mode !== 'custom' && validGreeting === 9)));
    var promptEl = root.querySelector('[data-custom-prompt]');
    if (promptEl) promptEl.value = typeof selected.prompt === 'string' ? selected.prompt : '';
    root.querySelector('[data-custom-opening]').value = typeof selected.story === 'string' ? selected.story : '';
    root.querySelector('[data-opening-action]').value = typeof selected.action === 'string' ? selected.action : '';
    updateIdPreview(root);
    updateDlcHint(root);
  }

  function formDraft(root, operation) {
    try {
      const chat = window.top.SillyTavern?.getContext?.()?.getCurrentChatId?.();
      if (!chat) return;
      const key = ARCHIVE_PREFIX + 'draft:' + chat;
      const store = window.top.sessionStorage;
      const button = root.querySelector('[data-action="resume-form"]');
      if (operation === 'mount') {
        root.__jyDraftKey = key;
        button.hidden = !readArchive(store, key);
        return;
      }
      if (key !== root.__jyDraftKey) return;
      if (operation === 'save') {
        store.setItem(key, JSON.stringify(captureForm(root, '建档草稿')));
      } else if (operation === 'restore') {
        const draft = readArchive(store, key);
        if (draft) {
          restoreForm(root, draft);
          showSheet(root, 'profile');
        }
      } else if (operation === 'clear') store.removeItem(key);
      button.hidden = true;
    } catch (_) { /* Session storage can be disabled by the browser. */ }
  }

  function archiveAction(root, panel, action) {
    var status = panel.querySelector('[data-archive-status]');
    var select = panel.querySelector('[data-archive-select]');
    if (action !== 'list' || status.hasAttribute('data-error')) {
      status.textContent = '';
      status.removeAttribute('data-error');
    }
    var key = select.value;
    try {
      var storage = window.top.localStorage;
      if (action === 'save-archive') {
        var nameInput = panel.querySelector('[data-archive-name]');
        var name = elementValue(nameInput) || readField(root, '姓名');
        if (!name) {
          status.textContent = '请填写档案名或人物姓名。';
          status.dataset.error = 'true';
          return;
        }
        var record = captureForm(root, name);
        var savedAt = record.savedAt;
        key = ARCHIVE_PREFIX + savedAt + '-' + window.crypto.getRandomValues(new Uint32Array(2)).join('-');
        storage.setItem(key, JSON.stringify(record));
        nameInput.value = '';
        status.textContent = '已保存「' + record.name + '」。';
      } else if (action === 'load-archive' || action === 'delete-archive') {
        var selected = readArchive(storage, key);
        if (!selected) {
          status.textContent = '这份档案已不可用。';
          status.dataset.error = 'true';
        } else if (action === 'load-archive') {
          restoreForm(root, selected);
          status.textContent = '已填入「' + selected.name + '」，可继续编辑。';
        } else if (window.top.confirm('删除本地档案「' + selected.name + '」？')) {
          storage.removeItem(key);
          status.textContent = '已删除「' + selected.name + '」。';
        }
      }
      renderArchiveList(panel, storage, key);
    } catch (error) {
      status.textContent = error.name === 'QuotaExceededError' ? '浏览器存储空间不足，可删除旧档案后再保存。' : '浏览器本地存储不可用。';
      status.dataset.error = 'true';
    }
  }

  function setState(root, state) {
    root.setAttribute('data-opening-state', state);
    var confirmBtn = root.querySelector('[data-action="confirm"]');
    if (confirmBtn) confirmBtn.disabled = (state === 'submitting');
  }

  // ---------- 提示 ----------
  function parentToastr() {
    try { if (window.parent && window.parent.toastr) return window.parent.toastr; } catch (e) { /* noop */ }
    try { if (window.top && window.top.toastr) return window.top.toastr; } catch (e) { /* noop */ }
    try { if (typeof toastr !== 'undefined') return toastr; } catch (e) { /* noop */ }
    return null;
  }

  function toastrCall(level, message) {
    var t = parentToastr();
    if (t && typeof t[level] === 'function') { try { t[level](message); } catch (e) { /* noop */ } }
  }

  function toast(root, message, type) {
    var node = root && root.querySelector('[data-toast]');
    if (node) {
      node.textContent = message || '';
      node.setAttribute('data-show', message ? 'true' : 'false');
      node.setAttribute('data-type', type || 'info');
      if (message) {
        var timer = setTimeout(function () {
          if (node.textContent === message) node.setAttribute('data-show', 'false');
        }, 4200);
        timers.push(timer);
      }
    }
    if (type === 'error') toastrCall('error', message); else toastrCall('info', message);
  }

  // ---------- 酒馆助手 API ----------
  function th(name) {
    try { if (typeof window[name] === 'function') return window[name]; } catch (e) { /* noop */ }
    try { if (window.parent && typeof window.parent[name] === 'function') return window.parent[name]; } catch (e) { /* noop */ }
    try { if (window.top && typeof window.top[name] === 'function') return window.top[name]; } catch (e) { /* noop */ }
    return null;
  }

  function getMessages(range) {
    var fn = th('getChatMessages');
    if (!fn) return [];
    try {
      var result = fn(range);
      return Array.isArray(result) ? result : [];
    } catch (e) {
      console.warn('[暨阳开局] getChatMessages 失败', range, e);
      return [];
    }
  }

  function messageText(message) {
    if (!message) return '';
    return String(message.message != null ? message.message : (message.mes != null ? message.mes : ''));
  }

  function messageIsUser(message) {
    if (!message) return false;
    return message.is_user === true || message.isUser === true || message.role === 'user';
  }

  function normalizeText(text) {
    return String(text || '').replace(/<OpeningSetupUI\s*\/>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  async function readGreetings() {
    var fn = th('getCharacter');
    if (!fn) throw new Error('酒馆助手尚未提供角色资料接口，请确认扩展已加载后重试。');
    var character = await fn('current');
    if (!character) throw new Error('当前角色资料尚未加载，请重试。');
    if (Array.isArray(character.first_messages) && character.first_messages.length > 1) {
      return character.first_messages.slice(1);
    }
    if (character.data && Array.isArray(character.data.alternate_greetings)) return character.data.alternate_greetings;
    return Array.isArray(character.alternate_greetings) ? character.alternate_greetings : [];
  }

  async function greetingTextAt(index) {
    var text = (await readGreetings())[index - 1];
    return typeof text === 'string' ? text.replace(/<OpeningSetupUI\s*\/>/gi, '').trim() : '';
  }

  async function inferGreetingIndex(messageZeroText) {
    var normalized = normalizeText(messageZeroText);
    if (!normalized) return 0;
    var greetings = await readGreetings();
    for (var i = 0; i < Math.min(GREETING_NAMES.length - 1, greetings.length); i += 1) {
      var greeting = normalizeText(greetings[i]);
      if (!greeting) continue;
      var head = greeting.slice(0, 80);
      if (head && normalized.indexOf(head) !== -1) return i + 1;
    }
    return 0;
  }

  function findLetterMessage(messages) {
    for (var i = 0; i < messages.length; i += 1) {
      var text = messageText(messages[i]);
      if (messageIsUser(messages[i]) && text.indexOf('<letter>') !== -1 && text.indexOf('<initial_setup>') !== -1) return messages[i];
    }
    return null;
  }

  function chatLetter() {
    return findLetterMessage(getMessages('0--1'));
  }

  function parseLetter(text) {
    var data = { 当前舞台: DEFAULT_CAMPUS, 灵根资质: '', 体质: '', 灵潮节奏: '慢热' };
    var labels = ['姓名', '年龄', '性别或称谓', '班级或身份', '外貌', '性格', '擅长与学业', '家庭背景', '重要物品', '开局心事', '当前舞台', '当前开场', '开始年份', '技能成长', '起始技能', '人民币', '港币', '美元', '修仙DLC', '灵潮节奏', '开场日期', '开场地点', '开场时段', '自定义开局', '自定义开局指令', '开局行动'].concat(Object.keys(OPENING_CULTIVATION_DEFAULTS));
    var stop = labels.concat(['连续性优先级']).join('|');
    var source = String(text || '');
    labels.forEach(function (label) {
      var re = new RegExp('(?:^|\\n)' + label + '[:：][ \t]*([\\s\\S]*?)(?=\\r?\\n(?:' + stop + ')[:：]|\\r?\\n<\\/initial_setup>|$)');
      var match = source.match(re);
      if (match) data[label] = match[1].replace(/\s+$/, '').trim();
    });
    return data;
  }

  function setChatMessagesSafe(messages) {
    var fn = th('setChatMessages');
    if (!fn) throw new Error('未检测到 setChatMessages 接口，请确认酒馆助手已正确加载。');
    return fn(messages, { refresh: 'affected' });
  }

  function checkPrimaryWorldbook() {
    var getNames = th('getWorldbookNames');
    var getCharNames = th('getCharWorldbookNames');
    if (!getNames || !getCharNames) {
      throw new Error('未检测到酒馆助手世界书接口，请确认酒馆助手已正确加载后再试。');
    }
    var primary = '';
    try { primary = ((getCharNames('current') || {}).primary) || ''; } catch (e) { /* noop */ }
    var names = [];
    try { names = getNames() || []; } catch (e) { /* noop */ }
    if (!primary || names.indexOf(primary) === -1) {
      throw new Error('角色卡的内嵌世界书' + (primary ? '「' + primary + '」' : '') + '尚未导入或绑定。请在角色管理中选择 Import Card Lore（导入卡内世界书）后重试。');
    }
    return primary;
  }

  // ---------- MVU ----------
  function mvuApi() {
    var candidates = [function () { return window.top && window.top.Mvu; }, function () { return window.parent && window.parent.Mvu; }, function () { return window.Mvu; }];
    for (var i = 0; i < candidates.length; i += 1) {
      try { var api = candidates[i](); if (api) return api; } catch (e) { /* noop */ }
    }
    return null;
  }

  function parseOpeningItems(text) {
    var raw = String(text || '').trim();
    if (!raw || raw === '未设定') return [];
    var items = [];
    var current = null;
    raw.split(/\r?\n/).forEach(function (line) {
      var value = line.trim();
      if (!value) return;
      var nameMatch = value.match(/^(?:名称|物品)[:：]\s*(.+)$/);
      var descMatch = value.match(/^描述[:：]\s*(.+)$/);
      if (nameMatch) {
        current = { 名称: nameMatch[1].trim(), 描述: '' };
        items.push(current);
      } else if (descMatch && current) {
        current.描述 = current.描述 ? current.描述 + ' ' + descMatch[1].trim() : descMatch[1].trim();
      } else if (!current) {
        current = { 名称: value, 描述: '' };
        items.push(current);
      } else if (!current.描述) {
        current.描述 = value;
      } else {
        current.描述 = current.描述 + ' ' + value;
      }
    });
    return items.filter(function (item) { return item.名称; });
  }

  function optionalOpeningField(data, key) {
    return data[key] === '未设定' ? '' : (data[key] || '');
  }

  function customScene(data) {
    return { date: optionalOpeningField(data, '开场日期'), time: optionalOpeningField(data, '开场时段'), location: optionalOpeningField(data, '开场地点') };
  }

  function sceneHeading(data) {
    var scene = customScene(data);
    return [scene.date, scene.time, scene.location].filter(Boolean).join(' · ');
  }

  function growthFields(data) {
    const raw = key => data[key] && data[key] !== '未设定' ? data[key].trim() : '';
    const growth = {};
    if (raw('技能成长') === '开启' || raw('起始技能')) {
      growth.技能 = {};
      for (const line of raw('起始技能').split(/[,，、；;\n]/).filter(x => x.trim())) {
        const pair = line.trim().match(/^([\p{L}\p{N} ·_-]{1,24})[：:]\s*(初步|熟练|大成|大师)$/u);
        if (!pair || pair[1].trim() in growth.技能) throw Error('技能请按「摄影：熟练」填写，每项只填一次。');
        growth.技能[pair[1].trim()] = pair[2];
      }
    }
    for (const key of ['人民币','港币','美元']) {
      const value = raw(key);
      if (!value) continue;
      if (!/^\d{1,12}(\.\d{1,2})?$/.test(value)) throw Error(key + '请填写非负金额，最多两位小数。');
      (growth.钱包 ??= {})[key] = Number(value);
    }
    return growth;
  }

  function showSheet(root, page) {
    const form = root.querySelector('form');
    if (page === 'review') {
      const data = readForm(root);
      try { growthFields(data); } catch (err) { toast(root,err.message,'error'); return; }
      const custom = getMode(root) === 'custom';
      const index = getGreetingIndex(root);
      const customPrompt = custom ? readText(root, '[data-custom-prompt]') : '';
      const customStory = custom ? readText(root, '[data-custom-opening]') : '';
      const aiOpening = isAiCustomOpening(root, customPrompt, customStory);
      const scene = custom
        ? (aiOpening
          ? ['AI 自定义生成开场', sceneHeading(data), customPrompt].filter(Boolean).join(' · ')
          : [sceneHeading(data), customStory].filter(Boolean).join(' '))
        : GREETING_NAMES[index] + ' · ' + GREETING_SCENES[index].location;
      const lines = [getCampus(root) + '　' + scene, isDlcEnabled(root) ? '灵气复苏已选' : '校园日常', ''];
      for (const [key,value] of Object.entries(data)) {
        if (value === '未设定' || (!custom && key.startsWith('开场')) ||
          (!isDlcEnabled(root) && (key in OPENING_CULTIVATION_DEFAULTS || key === '灵潮节奏'))) continue;
        lines.push(key + '　' + value);
      }
      lines.push('',readText(root,'[data-opening-action]') || '等待第一幕','',chatLetter() ? '更新首楼与已有档案。' : '确认后同步舞台世界书，写入首楼并发送开局档案。');
      root.querySelector('[data-review]').textContent = lines.join('\n');
    }
    form.dataset.pageNow = page;
    for (const btn of form.querySelectorAll('.jy-steps button')) btn.setAttribute('aria-current',btn.dataset.page === page ? 'step' : 'false');
  }

  function buildMvuPatches(formData, mode, scene, options) {
    var opts = options || {};
    var campus = CAMPUS_META[opts.campus] ? opts.campus : (CAMPUS_META[formData['当前舞台']] ? formData['当前舞台'] : DEFAULT_CAMPUS);
    var patches = [];
    var startYear = parseInt(formData['开始年份'], 10);
    if (!(startYear >= 1900 && startYear <= 2100)) startYear = Number(CAMPUS_META[campus].defaultYear) || 2020;
    patches.push(['世界.当前校区', campus]);
    patches.push(['世界.起始年份', String(startYear)]);
    var custom = mode === 'custom';
    scene = custom ? customScene(formData) : scene;
    var semester = '';
    if (scene) {
      var sceneDate = custom ? scene.date : scene.date.replace(/^\d{4}/, String(startYear));
      var date = campusDate(sceneDate);
      var periodPool = campus === '暨阳中学' ? openingPeriods : campus === '香港大学' ? hkuOpeningPeriods : [];
      semester = periodPool.length ? (campusPeriod(periodPool, date, startYear)?.id || '') : '';
      patches.push(['世界.日期', date.replaceAll('-', '/')]);
      patches.push(['世界.星期', date ? '星期' + '日一二三四五六'[new Date(date + 'T12:00:00Z').getUTCDay()] : '']);
      patches.push(['世界.时间段', scene.time]);
      patches.push(['世界.天气', scene.weather || '']);
      patches.push(['世界.当前位置', scene.location]);
      patches.push(['世界.所在区域', scene.area || '']);
      patches.push(['剧情.当前事件', '']);
      patches.push(['剧情.校园活动', scene.schoolEvent || (custom ? '' : '无')]);
      patches.push(['剧情.学期', semester]);
      patches.push(['主角.当前位置', scene.location]);
    }
    patches.push(['剧情.当前nsfw', false]);

    patches.push(['主角.姓名', formData['姓名'] === '未设定' ? '' : formData['姓名']]);
    patches.push(['主角.年龄', formData['年龄'] === '未设定' ? '' : formData['年龄']]);
    patches.push(['主角.性别', formData['性别或称谓'] === '未设定' ? '' : formData['性别或称谓']]);
    var rawIdentity = formData['班级或身份'] === '未设定' ? '' : formData['班级或身份'];
    patches.push(['主角.班级', campus === '暨阳中学' ? campusPlayerClass(rawIdentity, semester) : rawIdentity]);
    patches.push(['主角.外貌', formData['外貌'] === '未设定' ? '' : formData['外貌']]);
    patches.push(['主角.性格', formData['性格'] === '未设定' ? '' : formData['性格']]);
    patches.push(['主角.擅长与学业', formData['擅长与学业'] === '未设定' ? '' : formData['擅长与学业']]);
    patches.push(['主角.家庭背景', formData['家庭背景'] === '未设定' ? '' : formData['家庭背景']]);

    if (scene && (campus === '暨阳中学' || campus === '香港大学')) {
      var targetChars = campus === '香港大学' ? HKU_CHARACTER_NAMES : CHARACTER_NAMES;
      var targetStages = campus === '香港大学' ? HKU_INITIAL_STAGES : INITIAL_STAGES;
      targetChars.forEach(function (name) {
        var present = scene.present ? scene.present[name] : null;
        patches.push([name + '.是否在场', !!present]);
        patches.push([name + '.好感度', 0]);
        patches.push([name + '.关系阶段', targetStages[name] || '']);
        patches.push([name + '.NSFW', false]);
        patches.push([name + '.当前上装', present ? present.top : '']);
        patches.push([name + '.当前下装', present ? present.bottom : '']);
        patches.push([name + '.所在位置', present ? present.pos : '']);
        patches.push([name + '.动作', present ? present.action : '']);
        patches.push([name + '.心情', present ? present.mood : '']);
        patches.push([name + '.内心独白', present ? present.inner : '']);
        if (campus === '暨阳中学' && name === '沈若微') {
          patches.push(['沈若微.信任度', 0]);
          patches.push(['沈若微.触发家庭话题', false]);
        }
        if (campus === '暨阳中学' && name === '许念安') patches.push(['许念安.控制欲', 0]);
      });
    }
    return patches;
  }

  function findFloatingBridge() {
    var wins = windowList();
    for (var i = 0; i < wins.length; i += 1) {
      try {
        if (wins[i].__jiyangFloatingMusicPlayerV2) return wins[i].__jiyangFloatingMusicPlayerV2;
      } catch (_) {}
    }
    return null;
  }

  function dispatchDlcChanged() {
    var wins = windowList();
    for (var i = 0; i < wins.length; i += 1) {
      try {
        if (typeof wins[i].CustomEvent === 'function' && typeof wins[i].dispatchEvent === 'function') {
          wins[i].dispatchEvent(new wins[i].CustomEvent('jy-aura-dlc-changed', { detail: { messageId: 0 } }));
        }
      } catch (_) {}
    }
  }

  async function syncOpeningWorldbookDlc(bookName, enableDlc, campus) {
    var activeCampus = CAMPUS_META[campus] ? campus : DEFAULT_CAMPUS;
    var jiyangSet = new Set(CAMPUS_ENTRY_NAMES.jiyang || []);
    var hkuSet = new Set(CAMPUS_ENTRY_NAMES.hku || []);
    var dlcSet = new Set(DLC_ENTRY_NAMES || []);
    var bridge = findFloatingBridge();
    if (enableDlc && bridge && typeof bridge.ensureDlcEntries === 'function') {
      await bridge.ensureDlcEntries(bookName, true);
    }
    var readWb = th('getWorldbook');
    var updateWb = th('updateWorldbookWith');
    if (!bookName || !readWb || !updateWb) throw new Error('请先导入绑定世界书并加载酒馆助手。');
    var entries = await readWb(bookName);
    if (enableDlc) {
      var installed = new Set(entries.map(function (entry) { return entry.name || entry.comment; }));
      if (DLC_ENTRY_NAMES.some(function (name) { return !installed.has(name); })) {
        throw new Error('当前世界书缺少修仙条目。请启用「多功能悬浮球」脚本后重试，或重新导入本卡世界书。');
      }
    }
    var targetState = function (name) {
      if (jiyangSet.has(name)) return activeCampus === '暨阳中学';
      if (hkuSet.has(name)) return activeCampus === '香港大学';
      if (dlcSet.has(name)) return Boolean(enableDlc) && activeCampus === '暨阳中学';
      return null;
    };
    var coreRuleMap = new Map((typeof CORE_RULE_ENTRIES !== 'undefined' ? CORE_RULE_ENTRIES : []).map(function (item) {
      return [item.name, item.content];
    }));
    var needsSync = entries.some(function (entry) {
      var entryName = entry.name || entry.comment;
      var desired = targetState(entryName);
      if (desired !== null && Boolean(entry.enabled) !== desired) return true;
      var latestRule = coreRuleMap.get(entryName);
      return typeof latestRule === 'string' && !String(entry.content || '').includes('香港大学');
    });
    if (!needsSync) return;
    await updateWb(bookName, function (current) {
      return current.map(function (entry) {
        var entryName = entry.name || entry.comment;
        var desired = targetState(entryName);
        var latestRule = coreRuleMap.get(entryName);
        var patch = null;
        if (desired !== null && Boolean(entry.enabled) !== desired) {
          patch = Object.assign(patch || {}, { enabled: desired });
        }
        if (typeof latestRule === 'string' && !String(entry.content || '').includes('香港大学')) {
          patch = Object.assign(patch || {}, { content: latestRule });
        }
        return patch ? Object.assign({}, entry, patch) : entry;
      });
    }, { render: 'immediate' });
  }

  function applyDlcToStatData(stat, formData, options) {
    if (!stat || typeof stat !== 'object') return null;
    var opts = options || {};
    var enableDlc = Boolean(opts.enableDlc);
    stat.剧情 = stat.剧情 || {};
    if (!enableDlc) {
      if (stat.剧情.灵气复苏) stat.剧情.灵气复苏.已开启 = false;
      if (stat.云清晏) stat.云清晏.是否在场 = false;
      return null;
    }
    var startYear = stat.世界?.起始年份 || opts.startYear || '2020';
    var dateRaw = stat.世界?.日期 || opts.date || (String(startYear) + '-09-01');
    var dlcPace = normalizeOpeningDlcPace(optionalOpeningField(formData, '灵潮节奏'));
    var progress = computeOpeningDlcProgress(dateRaw, dateRaw, startYear, dlcPace);
    stat.剧情.灵气复苏 = {
      已开启: true,
      开启日期: progress.originDate,
      阶段: progress.stageName,
      节奏: progress.pace
    };
    stat.主角 = stat.主角 || {};
    stat.主角.修行 = stat.主角.修行 || {
      境界: '未引气（凡躯）',
      灵气感应: 0,
      功法与秘术: [],
      法器与灵物: [],
      修行状态: '平顺'
    };
    Object.entries(OPENING_CULTIVATION_DEFAULTS).forEach(function ([key, fallback]) {
      stat.主角.修行[key] = optionalOpeningField(formData, key) || fallback;
    });
    // 保留转班正文中的出场动作或自我介绍时，改写开场也算已经见面。
    var isYunArrival = opts.mode === 'preset'
      ? Number(opts.greetingIndex) === 9
      : /云清晏微微欠了欠身|[“「]云清晏。\s*请多指教/.test(opts.customOpening || '');
    var yunScene = isYunArrival ? GREETING_SCENES[9]?.present?.['云清晏'] : null;
    stat.云清晏 = stat.云清晏 || {
      好感度: 0,
      关系阶段: '观澜',
      NSFW: false,
      当前境界: '炼气大圆满（轮回重修）',
      伤势余韵: '轮回劫伤未愈·阴雨畏寒'
    };
    Object.assign(stat.云清晏, {
      是否在场: Boolean(yunScene),
      当前上装: yunScene ? yunScene.top : (progress.isPostGradOrigin ? '素净月白斜襟棉麻长衫' : '洗得规整的暨阳中学白衬衣校服与领结'),
      当前下装: yunScene ? yunScene.bottom : (progress.isPostGradOrigin ? '浅青及踝长裙与布面平底鞋' : '深青校裙与过踝袜鞋'),
      所在位置: yunScene ? yunScene.pos : (progress.isPostGradOrigin ? '待剧情安排相遇' : (progress.dayNumber === 1 ? '暨阳城外·赴约途中' : '待确定')),
      动作: yunScene ? yunScene.action : '',
      心情: yunScene ? yunScene.mood : '',
      内心独白: yunScene ? yunScene.inner : ''
    });
    stat.谢昭宁 = stat.谢昭宁 || {
      是否在场: false,
      好感度: 0,
      关系阶段: '观风',
      NSFW: false,
      当前境界: '筑基中期',
      当前上装: '月白丝质衬衫配深黛短西装',
      当前下装: '烟灰百褶长裙与低跟乐福鞋',
      所在位置: '浙江大学紫金港校区',
      动作: '',
      心情: '',
      内心独白: ''
    };
    return progress;
  }

  function buildCharacterDefaults(name, campus) {
    var stages = campus === '香港大学' ? HKU_INITIAL_STAGES : INITIAL_STAGES;
    var defaults = {
      是否在场: false,
      好感度: 0,
      关系阶段: stages[name] || '',
      NSFW: false,
      当前上装: '',
      当前下装: '',
      所在位置: '',
      动作: '',
      心情: '',
      内心独白: ''
    };
    if (campus === '暨阳中学' && name === '沈若微') {
      defaults.信任度 = 0;
      defaults.触发家庭话题 = false;
    }
    if (campus === '暨阳中学' && name === '许念安') {
      defaults.控制欲 = 0;
    }
    return defaults;
  }

  async function prepareMvuOpening(formData, mode, scene, options) {
    var api = mvuApi();
    if (!api || typeof api.getMvuData !== 'function' || typeof api.setMvuVariable !== 'function') {
      throw new Error('MVU 尚未加载。请确认卡内 MVU 脚本已启用后重试。');
    }
    // 全局脚本没有所属消息楼层，显式读取首楼当前 swipe 的变量。
    var original = await api.getMvuData({ type: 'message', message_id: 0 });
    var next = JSON.parse(JSON.stringify(original || {}));
    if (!next.stat_data || !Object.keys(next.stat_data).length) {
      next.stat_data = {};
      if (typeof api.reloadInitVar === 'function') await api.reloadInitVar(next);
    }
    if (!next.stat_data || !Object.keys(next.stat_data).length) {
      throw new Error('首楼 MVU 变量尚未初始化。请确认卡内世界书已绑定，重新读取初始变量后重试。');
    }
    var opts = options || {};
    var campus = CAMPUS_META[opts.campus] ? opts.campus : DEFAULT_CAMPUS;
    // 补齐已解耦校区人物与兼容字段的完整键值，使真酒馆 MVU.setMvuVariable (_.has) 校验通过
    next.stat_data.世界 = Object.assign({
      当前校区: '', 起始年份: '', 日期: '', 星期: '', 时间段: '', 天气: '', 当前位置: '', 所在区域: ''
    }, next.stat_data.世界 || {});
    delete next.stat_data.世界.私密程度;
    next.stat_data.剧情 = Object.assign({
      当前事件: '', 当前nsfw: false, 校园活动: '', 学期: ''
    }, next.stat_data.剧情 || {});
    next.stat_data.主角 = Object.assign({
      姓名: '', 年龄: '', 出生日期: '', 性别: '', 班级: '', 当前位置: '', 外貌: '', 性格: '', 擅长与学业: '', 家庭背景: ''
    }, next.stat_data.主角 || {});
    delete next.stat_data.主角.重要物品;
    delete next.stat_data.主角.技能;
    delete next.stat_data.主角.钱包;
    delete next.stat_data.主角.科研;
    delete next.stat_data.主角.投资;
    delete next.stat_data.主角.资产;
    delete next.stat_data.主角.总资产;
    Object.assign(next.stat_data.主角, growthFields(formData));
    if (next.stat_data.主角.钱包) {
      var w = next.stat_data.主角.钱包;
      var parts = [];
      if (Number.isFinite(w.港币)) parts.push((Math.round(w.港币 * 100) / 100).toFixed(2) + ' HKD');
      if (Number.isFinite(w.美元)) parts.push((Math.round(w.美元 * 100) / 100).toFixed(2) + ' USD');
      if (Number.isFinite(w.人民币)) parts.push((Math.round(w.人民币 * 100) / 100).toFixed(2) + ' CNY');
      if (parts.length) next.stat_data.主角.总资产 = parts.join(', ');
    }
    var ensureCampusChars = function (activeNames, inactiveNames) {
      activeNames.forEach(function (name) {
        var existing = next.stat_data[name] && typeof next.stat_data[name] === 'object' ? next.stat_data[name] : {};
        next.stat_data[name] = Object.assign(buildCharacterDefaults(name, campus), existing);
      });
      inactiveNames.forEach(function (name) {
        delete next.stat_data[name];
        if (next.display_data && typeof next.display_data === 'object') delete next.display_data[name];
        if (next.delta_data && typeof next.delta_data === 'object') delete next.delta_data[name];
      });
    };
    if (campus === '暨阳中学') ensureCampusChars(CHARACTER_NAMES, HKU_CHARACTER_NAMES);
    else if (campus === '香港大学') ensureCampusChars(HKU_CHARACTER_NAMES, CHARACTER_NAMES.concat(['云清晏', '谢昭宁']));
    for (var pair of buildMvuPatches(formData, mode, scene, { campus: campus })) {
      if (await api.setMvuVariable(next, pair[0], pair[1], { reason: '玩家开局设定' }) === false) {
        throw new Error('初始变量缺少「' + pair[0] + '」。请重新读取本卡初始变量后重试。');
      }
    }
    applyDlcToStatData(next.stat_data, formData, opts);
    return { original: original || {}, next: next };
  }

  // ---------- 输入框 ----------
  function findInput() {
    var selectors = ['#send_textarea', 'textarea#send_textarea', 'textarea[placeholder*="输入"]', '[contenteditable="true"][role="textbox"]'];
    var docs = documentList();
    for (var d = 0; d < docs.length; d += 1) {
      for (var s = 0; s < selectors.length; s += 1) {
        try { var el = docs[d].querySelector(selectors[s]); if (el) return el; } catch (e) { /* noop */ }
      }
    }
    return null;
  }

  function findSendButton() {
    var docs = documentList();
    for (var d = 0; d < docs.length; d += 1) {
      try { var btn = docs[d].querySelector('#send_but'); if (btn) return btn; } catch (e) { /* noop */ }
    }
    return null;
  }

  function sendButtonUsable(btn) {
    if (!btn) return false;
    if (btn.disabled) return false;
    if (btn.classList && btn.classList.contains('displayNone')) return false;
    try { if (btn.offsetParent === null) return false; } catch (e) { /* noop */ }
    return true;
  }

  function writeInput(input, text) {
    input.focus();
    if ('value' in input) {
      var proto = Object.getPrototypeOf(input);
      var descriptor = proto && Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) descriptor.set.call(input, text); else input.value = text;
    } else { input.textContent = text; }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function snapshotDraft(input) {
    return {
      value: ('value' in input) ? input.value : input.textContent,
      start: input.selectionStart,
      end: input.selectionEnd
    };
  }

  function restoreDraft(input, draft) {
    if (!input || !draft) return;
    try {
      if ('value' in input) input.value = draft.value; else input.textContent = draft.value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      if (typeof draft.start === 'number' && typeof input.setSelectionRange === 'function') {
        input.setSelectionRange(draft.start, draft.end);
      }
    } catch (e) { console.warn('[暨阳开局] 恢复输入框草稿失败', e); }
  }

  function waitForLetter(timeout, stillInChat) {
    return new Promise(function (resolve) {
      var start = Date.now();
      function tick() {
        if (!stillInChat()) { resolve(false); return; }
        if (chatLetter()) { resolve(true); return; }
        if (Date.now() - start >= timeout) { resolve(false); return; }
        setTimeout(tick, 150);
      }
      setTimeout(tick, 120);
    });
  }

  // ---------- 开场消息 / 世界书（旧路径保留，默认关闭） ----------
  function worldbookProfile(data) {
    return [
      '<player_profile>',
      '以下内容是本次对话中 <user> 的唯一玩家档案。以它为准，不要用角色卡默认设定覆盖它。',
      '姓名: ' + data['姓名'],
      '年龄: ' + data['年龄'],
      '性别或称谓: ' + data['性别或称谓'],
      '班级或身份: ' + data['班级或身份'],
      '外貌: ' + data['外貌'],
      '性格: ' + data['性格'],
      '擅长与学业: ' + data['擅长与学业'],
      '家庭背景: ' + data['家庭背景'],
      '重要物品: ' + data['重要物品'],
      '',
      '互动规则:',
      '- 角色应通过具体互动逐渐认识 <user>，不要把未设定内容强加给 <user>。',
      '- 家庭背景与重要物品可以成为剧情线索，但不能替 <user> 自动做决定。',
      '- 用档案中的姓名称呼 <user>；保留 <user> 对自身行动、表达和选择的完全控制。',
      '</player_profile>'
    ].join('\n');
  }

  function legacySaveWorldbook(content) {
    var getCharNames = th('getCharWorldbookNames');
    var updateWorldbookWith = th('updateWorldbookWith');
    if (!getCharNames || !updateWorldbookWith) throw new Error('未检测到世界书接口，无法写入旧版档案。');
    var bookName = (getCharNames('current') || {}).primary;
    if (!bookName) throw new Error('未找到当前角色卡的主世界书。请确认角色卡已完整导入。');
    var entry = {
      name: LEGACY_ENTRY_NAME, enabled: true,
      strategy: { type: 'constant', keys: [], keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' },
      position: { type: 'before_character_definition', role: 'system', depth: 0, order: 85 },
      content: content, probability: 100,
      recursion: { prevent_incoming: true, prevent_outgoing: true, delay_until: null },
      effect: { sticky: null, cooldown: null, delay: null }
    };
    return updateWorldbookWith(bookName, function (entries) {
      return entries.filter(function (item) { return item.name !== LEGACY_ENTRY_NAME; }).concat([entry]);
    }, { render: 'immediate' }).then(function () { return bookName; });
  }

  function openingMessage(data, action, customOpening, selectedGreeting, enableDlc, campus, customPrompt, aiOpening) {
    var activeCampus = CAMPUS_META[campus] ? campus : DEFAULT_CAMPUS;
    var lines = ['<initial_setup>', '以下是本次新角色的完整初始设定。请在本次开局中接住它，不要遗漏或替 <user> 自动补全未设定内容。', ''];
    lines.push('姓名: ' + data['姓名']);
    lines.push('年龄: ' + data['年龄']);
    lines.push('性别或称谓: ' + data['性别或称谓']);
    lines.push('班级或身份: ' + data['班级或身份']);
    lines.push('外貌: ' + data['外貌']);
    lines.push('性格: ' + data['性格']);
    lines.push('擅长与学业: ' + data['擅长与学业']);
    lines.push('家庭背景: ' + data['家庭背景']);
    lines.push('重要物品: ' + data['重要物品']);
    lines.push('开局心事: ' + data['开局心事']);
    lines.push('');
    lines.push('当前舞台: ' + activeCampus);
    lines.push('当前开场: ' + selectedGreeting);
    lines.push('开始年份: ' + data['开始年份']);
    for (const key of ['技能成长','起始技能','人民币','港币','美元']) {
      if (data[key] && data[key] !== '未设定') lines.push(key + ': ' + data[key]);
    }
    lines.push('修仙DLC: ' + (enableDlc ? '开启（已于开局启封灵气复苏）' : '关闭（纯校园日常）'));
    if (enableDlc) {
      Object.keys(OPENING_CULTIVATION_DEFAULTS).forEach(function (key) {
        var value = optionalOpeningField(data, key);
        if (value) lines.push(key + ': ' + value);
      });
      lines.push('灵潮节奏: ' + normalizeOpeningDlcPace(optionalOpeningField(data, '灵潮节奏')));
    }
    if (selectedGreeting === '自定义开局') {
      ['开场日期', '开场时段', '开场地点'].forEach(function (key) {
        if (data[key] && data[key] !== '未设定') lines.push(key + ': ' + data[key]);
      });
      if (aiOpening && customPrompt) lines.push('自定义开局指令: ' + customPrompt);
    }
    if (action) lines.push('开局行动: ' + action);
    lines.push('');
    lines.push('连续性优先级:');
    lines.push('- 如果初始变量中的日期、时间、地点、在场人物、衣着、关系或事件进度与所选开场白冲突，一律以开场白的描写为当前起点。');
    if (selectedGreeting === '自定义开局' && (aiOpening || !customOpening)) {
      lines.push('- 本次由你直接创作故事的正式开场白与第一幕剧情：落实上述主角档案与自定义开局指令（未指定的日期、天气、地点、在场人物与事件按舞台背景自然设定），按正文对白格式展开，留出 <user> 行动与回应空间，不代演 <user> 言行与心理。');
      lines.push('- 在本次变量更新中，按实际开场剧情同步更新世界时间、天气、当前位置，以及在场人物的在场状态、衣着、位置、动作、心情与内心独白。');
    } else {
      lines.push('- 从首楼最后一刻续写，留给玩家决定下一步。');
    }
    lines.push('</initial_setup>');
    return ['<letter>', lines.join('\n'), '</letter>'].join('\n');
  }

  // ---------- 预览 / 摘要 ----------
  function openPreview(root, index, text) {
    var preview = root.querySelector('[data-preview]');
    if (!preview) return;
    var title = preview.querySelector('[data-preview-title]');
    var content = preview.querySelector('[data-preview-content]');
    if (title) title.textContent = index + ' · ' + GREETING_NAMES[index] + ' · 开场白预览';
    if (content) content.textContent = text;
    var rewrite = preview.querySelector('[data-action="rewrite-preview"]');
    if (rewrite) rewrite.textContent = readText(root, '[data-custom-opening]') || sceneHeading(readForm(root)) ? '继续自定义草稿' : '改写这一幕';
    preview.setAttribute('data-open', 'true');
    preview.setAttribute('aria-hidden', 'false');
    if (content) {
      content.scrollTop = 0;
      content.focus({ preventScroll: true });
    }
    if (typeof preview.scrollIntoView === 'function') preview.scrollIntoView({ block: 'start', inline: 'nearest' });
  }

  function closePreview(root) {
    var preview = root.querySelector('[data-preview]');
    if (!preview) return;
    preview.setAttribute('data-open', 'false');
    preview.setAttribute('aria-hidden', 'true');
  }

  function summaryText(data, mode, index, action, enableDlc, campus) {
    var activeCampus = CAMPUS_META[campus] ? campus : DEFAULT_CAMPUS;
    var year = parseInt(data['开始年份'], 10);
    if (!(year >= 1900 && year <= 2100)) year = Number(CAMPUS_META[activeCampus].defaultYear) || 2020;
    var dlcLine = '\n主舞台：' + activeCampus + '\n都市修仙 DLC：' + (enableDlc ? '已开启' : '未开启');
    if (enableDlc) {
      dlcLine += '\n' + Object.entries(OPENING_CULTIVATION_DEFAULTS).map(function ([key, fallback]) {
        return key + '：' + (optionalOpeningField(data, key) || fallback);
      }).join(' · ') + ' · 灵潮节奏：' + normalizeOpeningDlcPace(optionalOpeningField(data, '灵潮节奏'));
    }
    if (mode === 'custom') {
      var promptLine = data['自定义开局指令'] && data['自定义开局指令'] !== '未设定' ? '\n开局指令：' + data['自定义开局指令'] : '';
      return '姓名：' + data['姓名'] + '\n开局方式：' + (promptLine ? 'AI 自定义生成开场' : '自定义开局') + '\n开始年份：' + year + ' 年' + dlcLine + (sceneHeading(data) ? '\n第一幕：' + sceneHeading(data) : '') + promptLine + (action ? '\n开局行动：' + action : '');
    }
    var scene = GREETING_SCENES[index];
    return '姓名：' + data['姓名'] + '\n开局：' + GREETING_NAMES[index] + '（' + (scene ? scene.location : '') + '）\n开始年份：' + year + ' 年' + dlcLine + '\n开局行动：' + action;
  }

  function renderSummary(root, data, mode, index, action, enableDlc, campus) {
    var node = root.querySelector('[data-opening-summary-text]');
    if (node) node.textContent = summaryText(data, mode, index, action, enableDlc, campus);
  }

  // ---------- 同步状态 ----------
  async function syncRoot(root) {
    if (submitting || root.getAttribute('data-opening-state') === 'submitting') return;
    if (root.__jyUserEditing === true || root.__jySyncPending) return;
    var messages = getMessages('0-3');
    var messageZero = messages.length ? messageText(messages[0]) : '';
    var letter = findLetterMessage(messages);
    var letterText = messageText(letter);
    if (root.__jySyncedMessage === messageZero && root.__jySyncedLetter === letterText) return;
    var parsed = parseLetter(letterText);
    var index = 0;
    if (parsed['当前开场'] !== '自定义开局' && normalizeText(messageZero)) {
      root.__jySyncPending = true;
      try { index = await inferGreetingIndex(messageZero); } catch (error) { return; }
      finally { root.__jySyncPending = false; }
      if (submitting || !root.isConnected || root.__jyUserEditing === true ||
          messageText(getMessages('0-3')[0]) !== messageZero) return;
    }
    root.__jySyncedMessage = messageZero;
    root.__jySyncedLetter = letterText;
    if (index) setGreetingIndex(root, index);
    if (letter) {
      var parsedCampus = CAMPUS_META[parsed['当前舞台']] ? parsed['当前舞台'] : DEFAULT_CAMPUS;
      setCampus(root, parsedCampus, { keepFields: true, enterForm: true });
      fillForm(root, parsed);
      if (parsed['当前开场'] !== '自定义开局' && index) setMode(root, 'preset');
      else {
        setMode(root, 'custom');
        var customBox = root.querySelector('[data-custom-opening]');
        var promptBox = root.querySelector('[data-custom-prompt]');
        var story = messageZero.replace(/<OpeningSetupUI\s*\/>/gi, '').trim();
        var heading = sceneHeading(parsed);
        if (heading && (story === heading || story.startsWith(heading + '\n\n'))) story = story.slice(heading.length).trimStart();
        var parsedPrompt = parsed['自定义开局指令'] || '';
        if (promptBox) promptBox.value = parsedPrompt;
        if (customBox) customBox.value = parsed['自定义开局'] || (parsedPrompt ? '' : story);
        setCustomKind(root, parsedPrompt || !story ? 'ai' : 'manual');
      }
      var dlcOn = parsedCampus === '暨阳中学' && (/^开启/.test(parsed['修仙DLC'] || '') || (parsed['当前开场'] !== '自定义开局' && index === 9));
      setDlcEnabled(root, dlcOn);
      var actionBox = root.querySelector('[data-opening-action]');
      if (actionBox) actionBox.value = parsed['开局行动'] || '';
      root.setAttribute('data-opening-state', 'complete');
      renderSummary(root, parsed, getMode(root), getGreetingIndex(root), parsed['开局行动'] || '', dlcOn, parsedCampus);
      var confirmBtn = root.querySelector('[data-action="confirm"]');
      if (confirmBtn) confirmBtn.disabled = false;
      closePreview(root);
    } else {
      if (index >= 10) setCampus(root, '香港大学', { keepFields: true, enterForm: true });
      else if (index >= 2) setCampus(root, '暨阳中学', { keepFields: true, enterForm: index === 9 || root.__jyEnteredForm });
      else if (root.__jyEnteredForm) setCampus(root, getCampus(root), { keepFields: true, enterForm: true });
      else setOpeningStep(root, 'portal');
      setDlcEnabled(root, index === 9);
      if (root.getAttribute('data-opening-state') !== 'editing') {
        root.setAttribute('data-opening-state', 'editing');
      }
    }
  }

  function resetToEditing(root) {
    var messages = getMessages('0-3');
    var letter = findLetterMessage(messages);
    if (letter) {
      var parsed = parseLetter(messageText(letter));
      var parsedCampus = CAMPUS_META[parsed['当前舞台']] ? parsed['当前舞台'] : DEFAULT_CAMPUS;
      setCampus(root, parsedCampus, { keepFields: true, enterForm: true });
      fillForm(root, parsed);
      setDlcEnabled(root, parsedCampus === '暨阳中学' && (/^开启/.test(parsed['修仙DLC'] || '') || parsed['当前开场'] === '云清晏'));
    } else {
      setOpeningStep(root, 'form');
    }
    root.setAttribute('data-opening-state', 'editing');
    root.__jyUserEditing = true;
    closePreview(root);
    updateDlcHint(root);
    toast(root, '可以重新填写档案，再次确认只更新当前版本，不会重复发送开局消息。', 'info');
  }

  // ---------- 提交 ----------
  async function submitOpening(root) {
    if (submitting || root.getAttribute('data-opening-state') === 'submitting') return;
    if (root.getAttribute('data-opening-state') === 'complete') { root.setAttribute('data-opening-state', 'editing'); }

    var campus = getCampus(root);
    var formData = readForm(root);
    var mode = getMode(root);
    var index = getGreetingIndex(root);
    var dlcOn = campus === '暨阳中学' && (isDlcEnabled(root) || (mode === 'preset' && index === 9));
    var action = readText(root, '[data-opening-action]');
    var customPrompt = mode === 'custom' ? readText(root, '[data-custom-prompt]') : '';
    var custom = mode === 'custom' ? readText(root, '[data-custom-opening]') : '';
    var aiOpening = isAiCustomOpening(root, customPrompt, custom);

    function fail(message) {
      submitting = false;
      setState(root, 'editing');
      root.__jyUserEditing = true;
      toast(root, message, 'error');
    }

    if (!CAMPUS_META[campus]?.ready) return fail('「' + campus + '」DLC 内容正在制作中，当前请先切回「暨阳中学」开局。');
    if (!formData['姓名'] || formData['姓名'] === '未设定') return fail('请先填写姓名。');
    if (formData['开始年份'] === '未设定') formData['开始年份'] = CAMPUS_META[campus].defaultYear;
    if (!/^\d{4}$/.test(formData['开始年份']) || Number(formData['开始年份']) < 1900 || Number(formData['开始年份']) > 2100) return fail('入学年份请填写 1900 至 2100 之间的年份。');
    if (mode === 'preset' && !action) return fail('请先填写「你的开局动作」。');
    if (mode === 'custom') {
      if (aiOpening && !customPrompt && !customScene(formData).location && !action) {
        return fail('请写一段给 AI 的开局指令，或填写开场地点。');
      }
      if (!aiOpening && !custom && !customScene(formData).location) {
        return fail('写下一段第一幕，或填一个开场地点。');
      }
    }
    root.__jyPreviewRequest = (root.__jyPreviewRequest || 0) + 1;

    var primaryBook = '';
    try { primaryBook = checkPrimaryWorldbook(); } catch (error) { return fail(error.message); }

    var greeting = '';
    if (mode === 'preset') {
      submitting = true;
      setState(root, 'submitting');
      try { greeting = await greetingTextAt(index); }
      catch (error) { return fail('读取开场白失败：' + error.message); }
      if (!root.isConnected) { submitting = false; return; }
      if (!greeting) return fail('未找到编号 ' + index + ' 的开场白，请重新导入完整角色卡后再试。');
    }
    var customBody = aiOpening ? sceneHeading(formData) : [sceneHeading(formData), custom].filter(Boolean).join('\n\n');
    var seedText = mode === 'custom'
      ? (customBody ? customBody + '\n\n' + PLACEHOLDER : PLACEHOLDER)
      : greeting + '\n\n' + PLACEHOLDER;

    var input = findInput();
    var sendButton = findSendButton();
    if (!input) return fail('未找到酒馆输入框，请确认聊天界面已加载后重试。');

    var messageZero = getMessages(0)[0];
    if (!messageZero) return fail('当前聊天没有可写入的开场消息。');
    var originalMessageZero = messageText(messageZero);
    var existingLetter = chatLetter();
    var alreadySubmitted = !!existingLetter;
    if (!alreadySubmitted && !sendButtonUsable(sendButton)) return fail('酒馆发送按钮当前不可用，请检查模型连接或正在进行的生成后重试。');
    var draft = snapshotDraft(input);
    var owner = input.ownerDocument.defaultView;
    var context = owner.SillyTavern?.getContext();
    var chatId = context?.getCurrentChatId?.();
    var stillInChat = function () { return context?.getCurrentChatId?.() === chatId; };
    var variables;
    var staged = false;
    var usedInput = false;
    var letter;

    submitting = true;
    setState(root, 'submitting');
    toast(root, '正在写入开局设定…', 'info');

    try {
      try {
        variables = await prepareMvuOpening(formData, mode, mode === 'preset' ? GREETING_SCENES[index] : null, {
          campus: campus,
          enableDlc: dlcOn,
          mode: mode,
          greetingIndex: index,
          customOpening: custom
        });
      } catch (error) {
        throw new Error('开局变量准备失败：' + error.message);
      }
      if (!root.isConnected || !stillInChat()) return;

      try {
        await syncOpeningWorldbookDlc(primaryBook, dlcOn, campus);
      } catch (error) {
        throw new Error('同步舞台与 DLC 世界书条目失败：' + error.message);
      }
      if (!root.isConnected || !stillInChat()) return;

      var identity = variables.next.stat_data.主角?.班级;
      var profile = identity ? Object.assign({}, formData, { '班级或身份': identity }) : Object.assign({}, formData);
      if (aiOpening && customPrompt) profile['自定义开局指令'] = customPrompt;
      letter = openingMessage(profile, action, aiOpening ? '' : custom, mode === 'custom' ? '自定义开局' : GREETING_NAMES[index], dlcOn, campus, customPrompt, aiOpening);
      // 正文和 MVU 数据在同一次首楼更新中提交，完成刷新后再发送。
      staged = true;
      var updates = [{ message_id: 0, message: seedText, data: variables.next }];
      if (existingLetter) updates.push({ message_id: existingLetter.message_id, message: letter });
      await setChatMessagesSafe(updates);
      if (!stillInChat()) return;

      if (!alreadySubmitted) {
        if (!sendButtonUsable(sendButton)) throw new Error('首楼更新后发送按钮不可用，请检查酒馆发送状态后重试。');
        usedInput = true;
        writeInput(input, letter);
        sendButton.click();
        var sent = await waitForLetter(8000, stillInChat);
        if (!stillInChat()) return;
        if (!sent) throw new Error('酒馆未把开局动作加入聊天。请检查发送状态或模型连接后重试。');
      }

      formDraft(root, 'clear');
      if (WRITE_LEGACY_WORLDBOOK) {
        try { await legacySaveWorldbook(worldbookProfile(formData)); } catch (error) { console.warn('[暨阳开局] 旧版世界书写入失败', error); }
      }

      if (usedInput && draft.value && !elementValue(input)) restoreDraft(input, draft);
      dispatchDlcChanged();
      try { findFloatingBridge()?.probeDlc?.(true); } catch (_) {}
      bindAll();
      var visibleRoot = root.isConnected ? root : activeRoot;
      if (!visibleRoot?.isConnected) return;
      visibleRoot.__jyUserEditing = false;
      setDlcEnabled(visibleRoot, dlcOn);
      setState(visibleRoot, 'complete');
      renderSummary(visibleRoot, profile, mode, index, action, dlcOn, campus);
      closePreview(visibleRoot);
      toast(visibleRoot, '开场已保存到本次聊天（已激活「' + campus + '」' + (dlcOn ? ' + 都市修仙 DLC' : '') + '）。', 'info');
    } catch (error) {
      if (!stillInChat()) return;
      var errorMessage = error.message || '开局提交失败，请重试。';
      if (staged && !alreadySubmitted && !chatLetter()) {
        try {
          await setChatMessagesSafe([{ message_id: 0, message: originalMessageZero, data: variables.original }]);
        } catch (rollbackError) {
          errorMessage += ' 首楼恢复失败：' + rollbackError.message;
        }
      }
      if (usedInput) restoreDraft(input, draft);
      bindAll();
      var retryRoot = root.isConnected ? root : activeRoot;
      if (retryRoot?.isConnected) {
        setState(retryRoot, 'editing');
        retryRoot.__jyUserEditing = true;
        setCampus(retryRoot, campus, { keepFields: true });
        fillForm(retryRoot, formData);
        setMode(retryRoot, mode);
        setCustomKind(retryRoot, aiOpening ? 'ai' : 'manual');
        setGreetingIndex(retryRoot, index);
        setDlcEnabled(retryRoot, dlcOn);
        retryRoot.querySelector('[data-opening-action]').value = action;
        var retryPrompt = retryRoot.querySelector('[data-custom-prompt]');
        if (retryPrompt) retryPrompt.value = customPrompt;
        retryRoot.querySelector('[data-custom-opening]').value = custom;
      }
      toast(retryRoot, errorMessage, 'error');
    } finally {
      submitting = false;
    }
  }

  // ---------- 事件 ----------
  async function handleClick(root, event) {
    const page = event.target.closest?.('[data-page]')?.dataset.page;
    if (page && !submitting) { showSheet(root,page); return; }
    var target = event.target && event.target.closest ? event.target.closest('[data-action]') : null;
    if (!target || !root.contains(target)) return;
    var action = target.getAttribute('data-action');
    if (submitting) { event.preventDefault(); return; }
    var request = (root.__jyPreviewRequest || 0) + 1;
    root.__jyPreviewRequest = request;
    if (action === 'resume-form') return formDraft(root, 'restore');
    if (action === 'select-campus') {
      event.preventDefault();
      root.__jyUserEditing = true;
      closePreview(root);
      showSheet(root,'scene');
      setCampus(root, target.getAttribute('data-campus-choice'), { enterForm: true, animate: true });
    } else if (action === 'back-portal') {
      event.preventDefault();
      root.__jyUserEditing = true;
      closePreview(root);
      setOpeningStep(root, 'portal');
    } else if (action === 'show-archives') {
      var archives = root.querySelector('[data-opening-archives]');
      archives.open = true;
      archives.querySelector('[data-archive-name]').focus();
    } else if (action === 'save-archive' || action === 'load-archive' || action === 'delete-archive') {
      archiveAction(root, target.closest('[data-opening-archives]'), action);
    } else if (action === 'select-mode') {
      event.preventDefault();
      root.__jyUserEditing = true;
      closePreview(root);
      setMode(root, target.getAttribute('data-mode'));
      updateDlcHint(root);
    } else if (action === 'select-custom-kind') {
      event.preventDefault();
      root.__jyUserEditing = true;
      setCustomKind(root, target.getAttribute('data-custom-kind-pick'));
    } else if (action === 'apply-template') {
      event.preventDefault();
      applyOpeningTemplate(root, target.getAttribute('data-template'));
    } else if (action === 'select-greeting') {
      event.preventDefault();
      root.__jyUserEditing = true;
      var index = Number(target.getAttribute('data-greeting')) || 1;
      closePreview(root);
      setGreetingIndex(root, index);
      if (index === 9 && !isDlcEnabled(root)) {
        setDlcEnabled(root, true);
        toast(root, '已选择「云清晏」转学开场，自动为你勾选开启都市修仙 DLC。', 'info');
      } else {
        updateDlcHint(root);
      }
      var text;
      try { text = await greetingTextAt(index); }
      catch (error) {
        if (root.isConnected && root.__jyPreviewRequest === request) toast(root, '读取开场白失败：' + error.message, 'error');
        return;
      }
      if (submitting || !root.isConnected || root.__jyPreviewRequest !== request) return;
      if (text) openPreview(root, index, text);
      else toast(root, '未找到该开场白文本，请重新导入完整角色卡。', 'error');
    } else if (action === 'rewrite-preview') {
      event.preventDefault();
      var editor = root.querySelector('[data-custom-opening]');
      var data = readForm(root);
      if (!editor.value.trim() && !sceneHeading(data)) {
        var scene = GREETING_SCENES[getGreetingIndex(root)];
        editor.value = readText(root, '[data-preview-content]');
        fillForm(root, {
          '开场日期': scene.date.replace(/^\d{4}/, /^\d{4}$/.test(data['开始年份']) ? data['开始年份'] : CAMPUS_META[getCampus(root)].defaultYear).replaceAll('/', '-'),
          '开场时段': scene.time,
          '开场地点': scene.location
        });
      }
      root.__jyUserEditing = true;
      closePreview(root);
      setCustomKind(root, 'manual');
      setMode(root, 'custom');
      updateDlcHint(root);
      editor.focus();
    } else if (action === 'clear') {
      formDraft(root, 'clear');
      event.preventDefault();
      root.__jyUserEditing = true;
      var activeMeta = CAMPUS_META[getCampus(root)] || CAMPUS_META[DEFAULT_CAMPUS];
      fieldElements(root).forEach(function (el) {
        var key = el.getAttribute('data-field');
        var next = key === '班级或身份' ? activeMeta.defaultClass : key === '开始年份' ? activeMeta.defaultYear : (DEFAULT_FIELDS[key] || '');
        if ('value' in el) el.value = next; else el.textContent = next;
      });
      var promptBox = root.querySelector('[data-custom-prompt]');
      if (promptBox) promptBox.value = '';
      var customBox = root.querySelector('[data-custom-opening]');
      if (customBox) customBox.value = '';
      var actionBox = root.querySelector('[data-opening-action]');
      if (actionBox) actionBox.value = '';
      setCustomKind(root, 'ai');
      setDlcEnabled(root, false);
      updateIdPreview(root);
      toast(root, '已清空表单，可重新填写。', 'info');
    } else if (action === 'close-preview' || action === 'use-preview') {
      event.preventDefault();
      closePreview(root);
      if (action === 'use-preview') { showSheet(root,'profile'); return; }
      var selected = root.querySelector('[data-action="select-greeting"][data-selected="true"]');
      if (selected) selected.focus();
    } else if (action === 'reset-opening') {
      event.preventDefault();
      resetToEditing(root);
      showSheet(root,"profile");
      updateIdPreview(root);
    }
  }

  function handleSubmit(root, event) {
    if (!event.target || !root.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.target.dataset.pageNow !== 'review') return showSheet(root,'review');
    submitOpening(root);
  }

  function bindRoot(root) {
    if (root.__jyOpeningBoundV7) return;
    root.__jyOpeningBoundV7 = true;
    activeRoot = root;
    formDraft(root, 'mount');
    showSheet(root,"scene");
    var onClick = function (event) {
      var action = event.target.closest?.('[data-action]')?.dataset.action;
      handleClick(root, event);
      if (!submitting && ['select-mode','select-custom-kind','select-greeting','apply-template','rewrite-preview','load-archive'].includes(action)) {
        formDraft(root, 'save');
      }
    };
    var onSubmit = function (event) { handleSubmit(root, event); };
    var onKeydown = function (event) {
      if (event.key !== 'Escape') return;
      var close = event.target.closest('[data-preview][data-open="true"]')?.querySelector('[data-action="close-preview"]');
      if (!close) return;
      event.preventDefault();
      close.click();
    };
    var archives = root.querySelector('[data-opening-archives]');
    var refreshArchives = function () {
      if (archives.open) archiveAction(root, archives, 'list');
    };
    archives?.addEventListener('toggle', refreshArchives);
    var markEditing = function (event) {
      if (!event.target.closest('[data-opening-archives]')) {
        formDraft(root, 'save');
        root.__jyUserEditing = true;
        updateIdPreview(root);
        updateDlcHint(root);
      }
    };
    var onChange = function (event) {
      if (event.target.closest('[data-opening-archives]')) return;
      root.__jyUserEditing = true;
      if (event.target.matches('[data-opening-dlc]') && !event.target.checked && getMode(root) === 'preset' && getGreetingIndex(root) === 9) {
        setGreetingIndex(root, 1);
        closePreview(root);
        toast(root, '已关闭修仙 DLC，并从「云清晏」切回「开学第一天」开场。', 'info');
      }
      updateDlcHint(root);
      formDraft(root, 'save');
    };
    var onAvatarChanged = function () {
      updateIdPreview(root);
      bindSceneThumbs(root);
    };
    root.addEventListener('input', markEditing);
    root.addEventListener('change', onChange);
    root.addEventListener('click', onClick);
    root.addEventListener('submit', onSubmit);
    root.addEventListener('keydown', onKeydown);
    windowList().forEach(function (win) {
      try { win.addEventListener('jy-avatar-changed', onAvatarChanged); } catch (_) {}
    });
    cleanups.push(function () {
      archives?.removeEventListener('toggle', refreshArchives);
      root.removeEventListener('input', markEditing);
      root.removeEventListener('change', onChange);
      root.removeEventListener('click', onClick);
      root.removeEventListener('submit', onSubmit);
      root.removeEventListener('keydown', onKeydown);
      windowList().forEach(function (win) {
        try { win.removeEventListener('jy-avatar-changed', onAvatarChanged); } catch (_) {}
      });
      root.__jyOpeningBoundV7 = false;
    });
    bindSceneThumbs(root);
    setCampus(root, getCampus(root), { keepFields: true });
    syncRoot(root);
  }

  function bindAll() {
    rootList().forEach(function (root) {
      if (!root.__jyOpeningBoundV7) bindRoot(root);
      else syncRoot(root);
    });
  }

  function scheduleBind() {
    if (bindTimer !== null) return;
    bindTimer = setTimeout(function () {
      bindTimer = null;
      bindAll();
    }, 120);
  }

  function start() {
    var roots = rootList();
    if (roots.length) bindAll();
    // 聊天/消息异步渲染：定时补绑 + DOM 观察
    timers.push(setTimeout(function () { bindAll(); }, 400));
    timers.push(setTimeout(function () { bindAll(); }, 1400));
    documentList().forEach(function (doc) {
      try {
        if (!doc || !doc.documentElement) return;
        var mo = new MutationObserver(scheduleBind);
        mo.observe(doc.documentElement, { childList: true, subtree: true });
        cleanups.push(function () { mo.disconnect(); });
      } catch (e) { /* noop */ }
    });
    try {
      if (window.parent && window.parent !== window) {
        window.parent.addEventListener('pagehide', stop, { once: true });
        cleanups.push(function () { window.parent.removeEventListener('pagehide', stop); });
      }
    } catch (e) { /* noop */ }
    console.info('[暨阳开局/V7] 已加载：MVU 变量写入 + 防重复提交 + 完成态摘要。');
  }

  window[GLOBAL_KEY] = { stop: stop, bind: bindAll };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
