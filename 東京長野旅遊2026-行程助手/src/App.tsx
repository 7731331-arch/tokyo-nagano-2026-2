/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import {
  Calendar,
  MapPin,
  Sparkles,
  Wallet,
  CheckSquare,
  Sliders,
  Plane,
  Hotel,
  Phone,
  CloudSun,
  Trash2,
  Plus,
  Compass,
  BookOpen,
  Utensils,
  Info,
  X,
  ExternalLink,
  ChevronRight,
  Save,
  Check
} from "lucide-react";

// Types
interface ItineraryItem {
  day: number;
  time: string;
  type: "交通" | "食物" | "景點" | "逛街";
  name: string;
  description: string;
  bookingCode?: string;
  address?: string;
}

interface Expense {
  id: string;
  title: string;
  category: "餐飲" | "交通" | "住宿" | "購物" | "其他";
  amountJpy: number;
  amountTwd: number;
  date: string;
}

interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  category: "travel" | "shopping";
  price?: string;
}

interface HotelInfo {
  hotel: string;
  address: string;
  phone: string;
  date: string;
  price: number;
  code?: string;
}

interface AttractionInfo {
  name: string;
  url: string;
  hours: string;
  history: string;
  tips: string;
  food: string;
}

interface RestaurantInfo {
  name: string;
  address: string;
  budget: string;
  menu: string;
  history: string;
  tips: string;
}

export default function App() {
  // Current active tab in PWA (itinerary, guide, budget, checklist, tools)
  const [activeTab, setActiveTab] = useState<"itinerary" | "guide" | "budget" | "checklist" | "tools">("itinerary");
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [checklistType, setChecklistType] = useState<"travel" | "shopping">("travel");
  const [newCheckText, setNewCheckText] = useState<string>("");
  const [newCheckPrice, setNewCheckPrice] = useState<string>("");
  
  // Custom states
  const [weatherApiKey, setWeatherApiKey] = useState<string>("");
  const [weather, setWeather] = useState<{
    nagano: { temp: number; desc: string } | null;
    tokyo: { temp: number; desc: string } | null;
  }>({
    nagano: { temp: 14, desc: "晴朗" },
    tokyo: { temp: 19, desc: "多雲時晴" }
  });

  const [exchangeRate, setExchangeRate] = useState<number>(0.21);

  // New Expense Form State
  const [newExpenseTitle, setNewExpenseTitle] = useState<string>("");
  const [newExpenseCategory, setNewExpenseCategory] = useState<"餐飲" | "交通" | "住宿" | "購物" | "其他">("餐飲");
  const [newExpenseJpy, setNewExpenseJpy] = useState<string>("");
  const [newExpenseTwd, setNewExpenseTwd] = useState<string>("");

  // AI Tour Guide Bottom sheet / Modal detail State
  const [selectedGuide, setSelectedGuide] = useState<AttractionInfo | RestaurantInfo | null>(null);

  // Firestore Raw JSON Config
  const [firebaseConfigRaw, setFirebaseConfigRaw] = useState<string>("");

  // Dates list for 9 days (10/26 - 11/03)
  const dates = [
    "10/26 (日)", "10/27 (一)", "10/28 (二)", "10/29 (三)", "10/30 (四)", "10/31 (五)", "11/01 (六)", "11/02 (日)", "11/03 (一)"
  ];

  const getDayDate = (day: number) => {
    return dates[day - 1] || "";
  };

  // Full Pre-populated databases (Muji theme / Geometric details)
  const hotelDb: HotelInfo[] = [
    { hotel: "長野東急REI飯店", address: "〒380-0823 長野市南千歳1-28-3", phone: "+81 26-223-1090", date: "10/26 - 10/28 (2晚)", price: 142542, code: "HREI-026" },
    { hotel: "上高地大正池飯店", address: "〒390-1516 長野縣松本市安曇上高地", phone: "+81 263-95-2401", date: "10/28 - 10/29 (1晚)", price: 45000, code: "HTAI-221" },
    { hotel: "小梨之湯 笹屋 (白骨溫泉)", address: "〒390-1515 長野縣松本市安曇白骨溫泉", phone: "+81 263-93-2132", date: "10/29 - 10/30 (1晚)", price: 266200, code: "HSAS-102" },
    { hotel: "長野東急REI飯店 (二次入住)", address: "〒380-0823 長野市南千歳1-28-3", phone: "+81 26-223-1090", date: "10/30 - 10/31 (1晚)", price: 75009, code: "HREI-030" },
    { hotel: "長野知豪飯店 (Chisun Grand)", address: "〒380-0824 長野市南石堂町1177-3", phone: "+81 26-264-6000", date: "10/31 - 11/01 (1晚)", price: 78972, code: "HCHI-509" },
    { hotel: "東急高輪飯店 (東京)", address: "〒108-0074 東京都港區高輪2-17-11", phone: "+81 3-5421-0109", date: "11/01 - 11/03 (2晚)", price: 130788, code: "HTOK-891" }
  ];

  const attractionDb: AttractionInfo[] = [
    {
      name: "戶隱神社 (奧社)",
      url: "https://www.togakushi-jinja.jp/",
      hours: "24小時開放 (社務所 9:00 - 17:00)",
      history: "戶隱神社坐落於神聖的戶隱山麓，擁有超過二千年的歷史。傳說當天照大神因憤怒躲入天岩戶時，大力神「天手力雄命」用力將岩戶拋飛，落下來的地方便化為神聖壯麗的戶隱山。而奧社所供奉的主祭神正是這位開天闢地的大力神，能庇佑五穀豐收、神力開運及心想事成。",
      tips: "【修驗道神聖參道攻略】\n1. 奧社入口至本殿有一條長達2公里的神聖參道，兩側聳立著超過400年歷史、挺拔直衝天際的的巨大杉木林（約300多棵古木）。建議在清晨9點前抵達，斜射陽光穿過杉林薄霧時，能拍出極致空靈、神聖靜謐的透視美照。\n2. 徒步健行來回約需80分鐘，中後段岩石路面偏崎嶇，請穿戴輕便防滑的步行鞋。\n3. 冬季參道會完全被積雪封閉，需租用雪鞋(Snowshoes)或預備防滑冰爪。",
      food: "【戶隱著名蕎麥麵】\n戶隱為日本三大蕎麥麵之鄉。由於山泉水極致清冽低溫，所製出的手打蕎麥麵口感具有絕妙的柔韌度與甘甜。獨特擺盤採「ぼっち盛り」（將蕎麥麵分裝成5到6個小巧的圓形束放於竹篩上）。"
    },
    {
      name: "白馬八方尾根",
      url: "https://www.happo-one.jp/",
      hours: "08:00 - 16:50 (視季節及天候微調)",
      history: "白馬八方尾根是1998年長野冬季奧運會的高山滑雪指定賽場。其壯麗巍峨的阿爾卑斯連峰山容每年吸引世界各地的愛山人。搭乘由3段階梯式高空空中纜車（八方纜車 Adam + 兩段開放式雙人吊椅纜車）組成的無障礙登山路線，能以極高速度帶您上升至海拔1830米高的八方池山莊。",
      tips: "【徒步登上天空之鏡八方池】\n1. 從吊椅纜車終點出發，需在碎石堆與木棧道上往返攀登約2.5小時抵達神奇的「八方池」。在無風的晴空下，白馬三山（白馬鑓ヶ岳、杓子岳、白馬岳）的巍峨雪白山頭會完美倒映在池水中，如同嵌在山脊上的藍寶石，被譽為「天空之鏡」。\n2. 紫外線極強，即便在夏季也必須備妥防曬帽、防風保暖衣物與足夠的飲用水。",
      food: "【阿爾卑斯展望咖啡廳】\n在纜車頂端展望台，設有戶外 Corona Escape Terrace 景觀平台，可一邊沐浴陽光俯瞰白馬村全景，一邊享用現烤起司熱壓吐司與當地信州農場牛奶。"
    },
    {
      name: "上高地 (大正池 & 河童橋)",
      url: "https://www.kamikochi.or.jp/",
      hours: "每年4月中旬至11月中旬開放 (冬季封山)",
      history: "上高地位於中部山岳國立公園，被譽為「神降臨之地（神合地）」。大正池是1915年燒岳火山爆發噴出的大量泥石流阻截梓川而形成的堰塞湖，湖中殘留的枯木幹與背後白雪皚皚的穗高連峰共同組成了淒美、夢幻的晨間景象。河童橋則是上高地中心地標，為一座純木造吊橋。",
      tips: "【神降之地漫步法則】\n1. 為了保護極其脆弱珍貴的自然生態，上高地全面禁止私人汽車進入，必須搭乘環保穿梭巴士。推薦直接在大正池站下車，沿著平緩幽靜的梓川自然步道漫步約1小時前往河童橋，一路上溪水清澈見底、野鳥鳴啼。\n2. 晨霧極佳時間是清晨05:30至07:00，大正池上會飄起縹緲的晨霧，美得令人窒息。",
      food: "【必嚐特色名產】\n河童橋旁的五千尺酒店（Gosenjaku Hotel）咖啡廳，其「神級招牌藍莓塔」使用整顆完熟的在地山藍莓製成，口感酸甜，下午常提早售罄。"
    },
    {
      name: "國寶松本城",
      url: "https://www.matsumoto-castle.jp/",
      hours: "08:30 - 17:00 (最終入場 16:30)",
      history: "松本城始建於永正年間，是日本現存最古老的五重六階木造大天守，與姬路城、彥根城、犬山城、松江城並稱為日本五大國寶天守。因其天守外牆上半部為白漆、下半部覆蓋黑漆板，黑白對比威風凜凜，故又被優雅地暱稱為「烏城」（Crow Castle）。",
      tips: "【陡峭木梯攀爬挑戰】\n1. 進入天守內部必須脫鞋。內部為全木製結構，保存了古代戰時的槍孔、石落與武士集結室。最核心的登頂階梯傾斜度高達61度，極為陡峭狹窄，上下時請務必抓緊扶手、放慢腳步。\n2. 護城河畔是拍攝松本城倒影的黃金機位，在無風的下午，紅色的埋門、黑白相間的天守與遠方常年白頭的北阿爾卑斯連峰能同框入鏡，非常壯麗。",
      food: "【繩手通山賊燒】\n松本名物「山賊燒」是將整塊去骨雞腿肉用濃郁蒜頭、醬油與洋蔥醃漬入味後，裹上太白粉炸至金黃酥脆的大塊炸雞。外脆內多汁，在松本城旁的「繩手通商店街」有多家熱門手拿小吃店。"
    }
  ];

  const restaurantDb: RestaurantInfo[] = [
    {
      name: "和牛焼肉 あじ源 (Ajigen)",
      address: "長野県長野市大字南長野北石堂町1366",
      budget: "¥4,000 - ¥9,000 / 人",
      menu: "信州和牛極上牛排、極品厚切牛舌、嚴選黑毛和牛拼盤",
      history: "あじ源是深受長野當地老饕與酒客熱烈推崇的頂級炭火燒肉名店。店內主打長野在地極其珍貴的「信州和牛」，此種和牛在飼育過程中飲用清澈的雪山泉水，並以長野盛產的信州蘋果作為特製飼料，因此肉質帶有獨特的清甜，油脂香氣濃郁卻絲毫不膩口，雪花密佈，入口即化。",
      tips: "【完美炭火燒烤與座位指南】\n1. 營業時間為 17:00 至 22:00（每週日店休）。由於店內桌數較少，建議在行程第一天下午請飯店櫃檯協助電話預約座席。\n2. 推薦單點「信州牛カルビ」(信州牛五花) 與「厚切り牛タン」(厚切牛舌)。燒烤時，牛五花單面烤至浮出肉汁後翻面再烤3秒即可享用，沾取少許特製信州山葵與喜馬拉雅鹽，最能品嚐和牛的純粹甜味。"
    },
    {
      name: "銀座 篝 (Ginza Kagari)",
      address: "東京都中央區銀座6-4-12",
      budget: "¥1,500 - ¥2,500 / 人",
      menu: "雞白湯拉麵、松露雞白湯拉麵、炙燒和牛拉麵",
      history: "連續多年榮獲米其林指南推薦的「銀座 篝」是東京甚至全日本雞白湯拉麵的代名詞。店內拋棄了傳統豬骨拉麵的重油重鹹，改用純日本國產整雞，經過數十小時文火慢燉、將雞肉與雞骨完全融化，提煉出呈乳白色、濃郁如法式濃湯(Velouté)的極品雞白湯，每一口都盈滿豐富的膠原蛋白。",
      tips: "【銀座小巷排隊攻略】\n1. 銀座本店位於一條極隱密的小巷中。每日自上午 11:00 營業起便會排起長龍，建議提早於上午 10:30 前往，或選擇下午 15:00 至 16:30 的離峰時段排隊，通常可在 20 分鐘內入座。\n2. 店內採用無現金電子支付(不收現金！)，請備妥 Suica 或信用卡支付。\n3. 最強推薦「特製雞白湯拉麵」，隨麵附上的季節時蔬（如小蘆筍、小南瓜）清爽解膩，加點一份「特製黑松露醬」拌入湯中，會瞬間將香氣提升至奢華層次。"
    }
  ];

  // 9-Day Detailed Itinerary Data (100% complete)
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([
    // Day 1
    { day: 1, time: "09:00", type: "交通", name: "出發 (松山 TSA -> 羽田 HND)", description: "搭乘中華航空 CI201 班機直飛東京羽田機場。\n請務必於 07:00 前抵達松山機場辦理報到與行李托運，展開九天旅程！", bookingCode: "CAL-CI201" },
    { day: 1, time: "11:50", type: "交通", name: "抵達東京羽田機場", description: "降落羽田第三航廈。迅速辦理入境與海關手續，提取行李。\n建議在機場櫃檯加值 Suica / 實體西瓜卡，或至 JR 東日本旅行服務中心開通 JR East Pass 行程憑證。" },
    { day: 1, time: "15:00", type: "交通", name: "東京車站搭乘北陸新幹線", description: "搭乘東京單軌電車至品川/濱松町，轉乘山手線抵達東京站。\n於東京站搭乘北陸新幹線「かがやき」或「あさま」號奔向長野市，車程僅需 1.5 小時。\n可提前於東京車站地下一階購置精緻「鐵路便當」(Ekiben)在車上享用。" },
    { day: 1, time: "17:30", type: "交通", name: "抵達長野車站 & 飯店 Check-In", description: "抵達長野車站。步行3分鐘經由天橋直達長野東急REI飯店放行李並Check-in。\n位置極便利，地下街直通車站與大型超市。", address: "〒380-0823 長野縣長野市南千歳1-28-3" },
    { day: 1, time: "18:30", type: "食物", name: "晚餐：和牛焼肉 あじ源 (Ajigen)", description: "第一晚慶功宴！享用頂級特選信州和牛燒肉，肉質油花密布、入口即化。\n預估每人預算為 ¥5,000 - ¥9,000，體驗絕妙的炭火燒烤魅力。", address: "長野県長野市大字南長野北石堂町1366" },
    { day: 1, time: "20:30", type: "逛街", name: "長野車站周邊夜間探索", description: "吃飽飽後漫步於長野站前。可至「西友南石堂店(SEIYU)24小時超市」或「唐吉訶德長野站前店」添購日本在地水果（大推當季信州麝香葡萄、信州蘋果）及夜間補給品。", address: "長野縣長野市末廣町1355-5" },

    // Day 2
    { day: 2, time: "08:30", type: "食物", name: "飯店晨間享用美味早餐", description: "於長野東急REI飯店享用融合信州在地食材（野澤菜、蕎麥御飯糰、熱味噌湯）的日式極簡精緻早餐，為今日健行注入滿滿活力。" },
    { day: 2, time: "09:30", type: "交通", name: "搭乘 ALPICO 交通 70 路戶隱線巴士", description: "於長野車站前巴士站7號月台，搭乘 ALPICO 70 路戶隱線定期巴士。\n直達終點「奧社入口」站下車，車程約 1 小時 10 分鐘。\n單程車資為 ¥2,500（請注意不支援IC卡，需付日圓現鈔）。" },
    { day: 2, time: "10:45", type: "景點", name: "戶隱神社 (奧社、九頭龍社)", description: "下車後徒步走入長達 2 公里的神聖杉木林參道。\n兩側樹齡高達400年的古老杉木林拔地而起，巍峨壯觀，吸收天地精氣。\n參拜祈求開運的奧社與守護雨水與結緣的九頭龍社，來回漫步約 80 分鐘。", address: "長野縣長野市戶隱3690" },
    { day: 2, time: "12:30", type: "食物", name: "午餐：戶隱蕎麥麵（うずら家）", description: "享用大名鼎鼎的日本三大蕎麥麵之一。麵體口感無比彈牙、泉水甘甜。\n推薦品嚐經典「天婦羅蕎麥冷麵」(Tenzaru Soba)，搭配剛出爐熱騰騰的當地山野菜天婦羅，絕配！", address: "長野縣長野市戶隱中社3229" },
    { day: 2, time: "13:30", type: "景點", name: "戶隱神社 (中社、寶光社)", description: "沿著步道參拜巍峨的「中社」，欣賞其殿內天花板高達數百年的巨幅龍圖繪製與參天三本杉神木。\n隨後慢步探尋幽靜隱密的火之御子社與寶光社，感受滿滿的山林靈氣。", address: "長野縣長野市戶隱3506" },
    { day: 2, time: "15:15", type: "交通", name: "搭乘巴士返回長野車站", description: "在中社巴士站牌等候 ALPICO 70 路巴士，啟程返回長野車站。在車上可以小憩歇息。" },
    { day: 2, time: "16:30", type: "逛街", name: "長野車站 MIDORI 購物百貨", description: "抵達長野站。直奔與車站共構的 MIDORI 百貨。\n推薦購入長野特產：八幡屋礒五郎七味粉、信州蘋果煎餅、在地清酒、野澤菜漬等手信。", address: "長野縣長野市南千歳1-22-6" },
    { day: 2, time: "18:00", type: "食物", name: "晚餐：長野站前 信州長屋酒場", description: "極具江戶風情、外觀掛滿大紅燈籠的鄉土居酒屋。\n品嚐經典的長野信州烤餡餅（Oyaki）、現烤爐端燒、清爽信州鮭魚生魚片，以及最道地的長野在地清酒拼盤。", address: "長野県長野市南石堂町1418-12" },

    // Day 3
    { day: 3, time: "08:15", type: "交通", name: "搭乘 JR 前往松本站", description: "搭乘 JR 篠之井線特急 Shinano 號列車前往松本站，車程約 50 分鐘。\n欣賞沿途信濃川與阿爾卑斯連峰的秀麗風光。" },
    { day: 3, time: "10:00", type: "交通", name: "松本電鐵與 ALPICO 巴士轉乘上高地", description: "抵達松本站，轉乘松本電鐵上高地線電車前往「新島島」站。\n抵達新島島後，立即轉接 ALPICO 高山穿梭巴士前往「上高地大正池」站，車程約 1 小時 15 分鐘。\n（推薦購入松本-上高地往返套票）" },
    { day: 3, time: "12:00", type: "景點", name: "大正池畔 & 大正池飯店 Check-In", description: "於「大正池」站牌下車。眼前即是宛如仙境、枯木幹點綴的大正池。\n入住建於湖畔、推開窗即是絕景的大正池飯店，辦理行李寄放並簡餐。", address: "長野縣松本市安曇上高地" },
    { day: 3, time: "13:30", type: "景點", name: "上高地清晨自然健行 (大正池 -> 河童橋)", description: "徒步健行平緩、林蔭交織的梓川自然探勝路。\n沿途探訪田代濕原、清澈冰涼的田代池，並在壯麗的穗高連峰映襯下，抵達標誌性的「河童橋」。\n在河童橋畔購買一隻香濃濃郁的信州蘋果霜淇淋！", address: "長野縣松本市安曇上高地河童橋" },
    { day: 3, time: "18:00", type: "食物", name: "晚餐：飯店內精緻信州會席料理", description: "回到大正池飯店。在餐廳一邊眺望天黑前的大正池湖景，一邊享用精美的高山岩魚塩燒、信州牛壽喜燒與季節時蔬懷石料理。", address: "長野縣松本市安曇上高地" },

    // Day 4
    { day: 4, time: "05:30", type: "景點", name: "大正池幻境晨霧與日出攝影", description: "絕不可錯過的視覺盛宴！清晨大正池湖面上會飄起薄霧，雪山在金色朝陽照射下倒映在寶藍色鏡面湖水裡，如詩如畫，宛如落入凡間的神境。" },
    { day: 4, time: "08:30", type: "食物", name: "飯店享用早餐與退房手續", description: "享用熱騰騰的西式/日式精緻早餐。辦理退房，將沉重行李暫寄大正池飯店前台，輕裝出發。" },
    { day: 4, time: "10:30", type: "交通", name: "搭乘穿梭巴士前往秘境白骨溫泉", description: "搭乘穿梭巴士回到中之湯，轉乘往白骨溫泉方向的定期巴士。\n前往群山環抱、以乳白色秘湯聞名數百年的白骨溫泉（車程約40分鐘）。" },
    { day: 4, time: "12:00", type: "景點", name: "白骨溫泉散策 & 笹屋 Ryokan 入住", description: "入住隱密於白樺與唐松林深處的溫泉旅宿「小梨の湯 笹屋」。\n感受與世隔絕的空靈靜謐氛圍。", address: "長野縣松本市安曇白骨溫泉" },
    { day: 4, time: "14:00", type: "景點", name: "體驗神奇「乳白色露天秘湯」", description: "「白骨溫泉」其泉水富含硫磺與碳酸成分，湧出時呈透明，接觸空氣後迅速變為如牛奶般溫潤的乳白色，具有極佳的消除疲勞與美肌功效。\n盡情享受大自然環繞的「野天風呂」露天浴池。" },
    { day: 4, time: "18:00", type: "食物", name: "晚餐：信州飛驒牛石燒溫泉懷石料理", description: "在客房內享用精緻懷石御膳。招牌「飛驒牛/信州牛石燒」，在高熱的鵝卵石上烤炙和牛，滋滋作響，香氣撲鼻，配上山野菜天婦羅與現磨蕎麥粥。", address: "長野縣松本市安曇白骨溫泉" },

    // Day 5
    { day: 5, time: "09:00", type: "交通", name: "退房並搭乘巴士返回松本市", description: "退房並告別白骨溫泉，搭乘直達 ALPICO 巴士返回松本車站（車程約 1 小時 20 分鐘）。\n可將隨身行李寄存於松本車站的置物櫃。" },
    { day: 5, time: "11:00", type: "景點", name: "國寶松本城 (深色烏城參觀)", description: "步行或搭乘城鎮巴士前往參觀著名的松本城天守閣。\n欣賞這座保存完好、黑白對比優雅的戰國天守，挑戰攀爬陡峭的內部純木台階並登頂俯瞰市區景觀。", address: "長野縣松本市丸之內4-1" },
    { day: 5, time: "13:00", type: "食物", name: "午餐：繩手通商店街 & 山賊燒炸雞", description: "散步至松本城旁的「繩手通（青蛙街）」與「中町通」懷舊商店街。\n享用松本最出名的「山賊燒炸雞」——外皮極其香脆、蒜香醬油味十足的巨無霸雞排，吃起來痛快淋漓！", address: "長野縣松本市大手（繩手通）" },
    { day: 5, time: "15:30", type: "交通", name: "搭乘特急返回長野市", description: "回到松本車站提行李，搭乘 JR 特急 Shinano 號列車返回長野車站，再次入住長野東急REI飯店。\n辦理 Check-In 休息。" },
    { day: 5, time: "18:30", type: "食物", name: "晚餐：長野極上拉麵 麵匠佐介", description: "享用當地大受好評的手工拉麵，湯頭清甜、配上炙燒叉燒肉與新鮮信州大蔥，暖心又暖胃。" },

    // Day 6
    { day: 6, time: "08:30", type: "交通", name: "搭乘急行巴士前往白馬村 (Hakuba)", description: "於長野車站東口26號公車月台，搭乘急行「長野白馬線」巴士（約1小時15分鐘）。\n直達「白馬八方尾根」巴士總站。" },
    { day: 6, time: "10:00", type: "景點", name: "白馬八方尾根高空空中纜車", description: "前往纜車站購買三段階梯式套票（八方纜車 Adam + 兔平/黑菱雙人吊椅纜車）。\n乘風上升至海拔1830米高的八方池山莊起點，沿途飽覽北阿爾卑斯連峰360度雄偉雪白全景！", address: "長野縣北安曇郡白馬村北城" },
    { day: 6, time: "14:30", type: "交通", name: "搭乘急行巴士返回長野市", description: "從白馬八方總站搭乘急行巴士返回長野車站。車上可以小睡休息。" },
    { day: 6, time: "16:00", type: "交通", name: "入住長野知豪飯店 (Chisun Grand)", description: "辦理長野東急REI飯店行李提領，步行前往長野知豪飯店 (Chisun Grand) Check-in。\n飯店房間較為寬敞舒適，提供優質的日式休閒桑拿淋浴浴池。", address: "〒380-0824 長野市南石堂町1177-3" },
    { day: 6, time: "18:00", type: "食物", name: "晚餐：信州蕎麥與清酒割烹 門前茶寮", description: "在氣氛清幽、日式木造古色古香的割烹餐廳中，享用手作當季懷石料理與特選信州蕎麥冷麵，搭配在地小農清酒。" },

    // Day 7
    { day: 7, time: "09:30", type: "交通", name: "北陸新幹線奔向大都市東京 (Tokyo)", description: "退房並提行李前往長野站，搭乘北陸新幹線「かがやき」班次直奔東京。\n車程約 1 小時 20 分鐘，從清淨的山林瞬間來到霓虹閃爍的繁華東京！" },
    { day: 7, time: "11:30", type: "交通", name: "東京東急高輪飯店 Check-In", description: "抵達品川車站，步行抵達位於安靜高崗上的東急高輪飯店辦理 check-in 與放行李。\n環境幽靜，綠樹成蔭，距離羽田機場電車直達僅需 15 分鐘。", address: "〒108-0074 東京都港區高輪2-17-11" },
    { day: 7, time: "14:30", type: "景點", name: "澀谷潮流散策 & 宮下公園", description: "搭乘山手線前往澀谷。漫步於潮流中心、宮下公園(Miyashita Park)露天商場、澀谷Parco（參觀任天堂東京旗艦店）。" },
    { day: 7, time: "16:30", type: "景點", name: "澀谷天際景觀 (Shibuya Sky) 黃昏觀景", description: "登上超人氣露天展望台「Shibuya Sky」。\n在無邊際的透明玻璃圍欄前，360度俯瞰整個東京的落日黃昏，遠眺富士山、東京鐵塔，並俯拍密密麻麻的澀谷十字路口人潮，極度震撼！", address: "東京都澀谷區澀谷2-24-12" },
    { day: 7, time: "18:30", type: "食物", name: "晚餐：牛かつ もと村 (澀谷炸牛排)", description: "超人氣排隊名店！外皮裹上極細麵包粉下鍋油炸60秒、內部呈粉紅色三分熟的極品牛排。\n每人配有一塊獨立小石板，可自行加熱至喜愛的熟度，口感外脆內軟、肥美多汁！" },

    // Day 8
    { day: 8, time: "09:30", type: "景點", name: "淺草寺雷門古風散策", description: "搭乘地鐵前往淺草，走過指標性的紅色巨型「雷門」大燈籠，漫步於仲見世通商店街買剛烤好的吉備糰子與人形燒小吃。\n於東京最古老寺廟「淺草寺」參拜祈福，體驗日本江戶傳統氛圍。", address: "東京都台東區淺草2-3-1" },
    { day: 8, time: "13:00", type: "景點", name: "東京晴空塔 (Tokyo Skytree)", description: "前往世界第一高塔「東京晴空塔」觀景台，飽覽遼闊無垠的關東平原全景。\n隨後在塔下的 Solamachi 晴空街道進行大採購（包含寶可夢中心、各式日系美妝店）。", address: "東京都墨田區押上1-1-2" },
    { day: 8, time: "18:00", type: "食物", name: "晚餐：銀座 篝 (米其林雞白湯拉麵)", description: "前往銀座排隊享用湯頭極其濃郁滑順、香醇如法式雞濃湯的極品拉麵。\n一口湯下肚，濃郁芬芳，膠原蛋白滿滿，為今天的疲憊畫下完美句點。\n大推「特製黑松露雞白湯拉麵」。", address: "東京都中央區銀座6-4-12" },

    // Day 9
    { day: 9, time: "08:30", type: "食物", name: "築地場外市場豪華海鮮早餐", description: "東京最後一個早晨！前往築地場外市場。\n品嚐現剖爆汁生蠔、金黃香甜的玉子燒、黑鮪魚大腹刺身，以及新鮮堆疊如小山般的爆料海鮮蓋飯，極度滿足！", address: "東京都中央區築地4-16-2" },
    { day: 9, time: "11:30", type: "逛街", name: "銀座/有樂町最後補貨與行李提領", description: "回到品川飯店提領行李。隨後可至有樂町 Bic Camera 或無印良品旗艦店進行藥妝、家電與零食的最後大採購。" },
    { day: 9, time: "13:30", type: "交通", name: "搭乘京急線直達羽田機場", description: "於品川站搭乘京急線特急電車，15分鐘直達羽田機場第3航廈。\n辦理行李托運與出境，並在免稅店大掃貨購買 Royce 巧克力與東京香蕉蘋果派蛋糕。" },
    { day: 9, time: "15:45", type: "交通", name: "搭機返家 (羽田 HND -> 松山 TSA)", description: "搭乘中華航空返台航班。帶著滿滿沉甸甸、充實且不可思議的東京長野極致回憶返回溫馨的家。", bookingCode: "CAL-CI202" }
  ]);

  // Default checklist items (Initial pre-populated state)
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: "1", text: "護照 (確認效期大於 6 個月)", checked: true, category: "travel" },
    { id: "2", text: "Visit Japan Web 完成登錄並存好 QR 碼", checked: true, category: "travel" },
    { id: "3", text: "JR East Pass 實體兌換憑證或 QR 碼", checked: false, category: "travel" },
    { id: "4", text: "日本網卡 / 上網 eSIM 先下載好設定檔", checked: false, category: "travel" },
    { id: "5", text: "準備適量日圓現金 (長野部分小巴、古老佛寺只收現)", checked: false, category: "travel" },
    { id: "6", text: "日標雙扁頭相機、手機充電器與行動電源", checked: false, category: "travel" },
    { id: "7", text: "保濕保暖衣物與防風薄外套 (長野高原山區晨間氣溫極低)", checked: false, category: "travel" },
    { id: "8", text: "個人隨身常備藥物 (暈車藥、感冒藥、維他命)", checked: false, category: "travel" },
    
    { id: "9", text: "八幡屋礒五郎 七味粉 (長野元祖伴手禮)", checked: false, category: "shopping", price: "¥650" },
    { id: "10", text: "MIDORI信州蘋果派與蘋果煎餅", checked: false, category: "shopping", price: "¥1,200" },
    { id: "11", text: "築地極上宇治抹茶粉與現烤海苔", checked: false, category: "shopping", price: "¥1,500" },
    { id: "12", text: "日本藥妝 (合利他命、眼藥水、口內膏)", checked: false, category: "shopping", price: "¥5,500" }
  ]);

  // Pre-populated Expenses
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Local storage loading on mount
  useEffect(() => {
    // 1. Checklist
    const storedCheck = localStorage.getItem("tokyo_nagano_checklist");
    if (storedCheck) {
      try { setChecklist(JSON.parse(storedCheck)); } catch (e) { console.error(e); }
    }

    // 2. Expenses
    const storedExpenses = localStorage.getItem("tokyo_nagano_expenses");
    if (storedExpenses) {
      try { setExpenses(JSON.parse(storedExpenses)); } catch (e) { console.error(e); }
    } else {
      // Default pre-population
      const initialExpenses: Expense[] = [
        { id: "exp1", title: "中華航空台北松山來回機票", category: "交通", amountJpy: 0, amountTwd: 15500, date: "10/26" },
        { id: "exp2", title: "長野東急REI飯店 兩晚(第一階段)", category: "住宿", amountJpy: 142542, amountTwd: Math.round(142542 * 0.21), date: "10/26" },
        { id: "exp3", title: "上高地大正池飯店 一晚", category: "住宿", amountJpy: 45000, amountTwd: Math.round(45000 * 0.21), date: "10/28" },
        { id: "exp4", title: "小梨之湯 笹屋溫泉 一晚", category: "住宿", amountJpy: 266200, amountTwd: Math.round(266200 * 0.21), date: "10/29" },
        { id: "exp5", title: "長野東急REI飯店 一晚(第二階段)", category: "住宿", amountJpy: 75009, amountTwd: Math.round(75009 * 0.21), date: "10/30" },
        { id: "exp6", title: "長野知豪飯店 一晚", category: "住宿", amountJpy: 78972, amountTwd: Math.round(78972 * 0.21), date: "10/31" },
        { id: "exp7", title: "東京東急高輪飯店 兩晚", category: "住宿", amountJpy: 130788, amountTwd: Math.round(130788 * 0.21), date: "11/01" },
        { id: "exp8", title: "長野戸隱神社來回ALPICO巴士票", category: "交通", amountJpy: 5000, amountTwd: Math.round(5000 * 0.21), date: "10/27" },
        { id: "exp9", title: "白馬八方尾根纜車套票", category: "交通", amountJpy: 4400, amountTwd: Math.round(4400 * 0.21), date: "10/31" },
        { id: "exp10", title: "和牛焼肉 あじ源 豪華和牛晚餐", category: "餐飲", amountJpy: 8500, amountTwd: Math.round(8500 * 0.21), date: "10/26" }
      ];
      setExpenses(initialExpenses);
      localStorage.setItem("tokyo_nagano_expenses", JSON.stringify(initialExpenses));
    }

    // 3. API Keys and Settings
    const storedApiKey = localStorage.getItem("tokyo_nagano_api_key");
    if (storedApiKey) setWeatherApiKey(storedApiKey);

    const storedRate = localStorage.getItem("tokyo_nagano_exchange_rate");
    if (storedRate) setExchangeRate(parseFloat(storedRate));

    const storedFb = localStorage.getItem("tokyo_nagano_firebase");
    if (storedFb) setFirebaseConfigRaw(storedFb);
  }, []);

  // Sync to local storage
  const saveChecklist = (newItems: ChecklistItem[]) => {
    setChecklist(newItems);
    localStorage.setItem("tokyo_nagano_checklist", JSON.stringify(newItems));
  };

  const saveExpenses = (newExpList: Expense[]) => {
    setExpenses(newExpList);
    localStorage.setItem("tokyo_nagano_expenses", JSON.stringify(newExpList));
  };

  // Weather fetch logic
  const handleFetchWeather = async (alertSuccess = false) => {
    if (!weatherApiKey.trim()) {
      setWeather({
        nagano: { temp: 14, desc: "晴朗" },
        tokyo: { temp: 19, desc: "多雲時晴" }
      });
      if (alertSuccess) {
        alert("已重設為離線預存氣溫資料（長野：14°C，東京：19°C）。若要拉取即時氣象，請先填入 OpenWeatherMap API Key！");
      }
      return;
    }

    try {
      const naganoRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=Nagano,jp&units=metric&appid=${weatherApiKey}`
      );
      const tokyoRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=Tokyo,jp&units=metric&appid=${weatherApiKey}`
      );

      if (naganoRes.ok && tokyoRes.ok) {
        const nData = await naganoRes.json();
        const tData = await tokyoRes.json();
        setWeather({
          nagano: { temp: Math.round(nData.main.temp), desc: nData.weather[0].description },
          tokyo: { temp: Math.round(tData.main.temp), desc: tData.weather[0].description }
        });
        localStorage.setItem("tokyo_nagano_api_key", weatherApiKey);
        if (alertSuccess) alert("🎉 天氣資料連線同步更新成功！");
      } else {
        alert("⚠️ 無法獲取天氣，請檢查 API Key 是否正確。");
      }
    } catch (e) {
      console.error(e);
      alert("⚠️ 連線至 OpenWeatherMap 失敗，請稍後再試。");
    }
  };

  // Expense Conversion helper
  const handleExpenseCurrencyInput = (val: string, source: "jpy" | "twd") => {
    if (source === "jpy") {
      setNewExpenseJpy(val);
      if (val === "") {
        setNewExpenseTwd("");
      } else {
        const jpyNum = parseFloat(val);
        if (!isNaN(jpyNum)) {
          setNewExpenseTwd(Math.round(jpyNum * exchangeRate).toString());
        }
      }
    } else {
      setNewExpenseTwd(val);
      if (val === "") {
        setNewExpenseJpy("");
      } else {
        const twdNum = parseFloat(val);
        if (!isNaN(twdNum)) {
          setNewExpenseJpy(Math.round(twdNum / exchangeRate).toString());
        }
      }
    }
  };

  // Add Expense
  const handleAddExpense = () => {
    if (!newExpenseTitle.trim() || !newExpenseJpy || !newExpenseTwd) {
      alert("請完整輸入消費名稱與金額！");
      return;
    }

    const newExp: Expense = {
      id: Date.now().toString(),
      title: newExpenseTitle.trim(),
      category: newExpenseCategory,
      amountJpy: parseInt(newExpenseJpy) || 0,
      amountTwd: parseInt(newExpenseTwd) || 0,
      date: getDayDate(selectedDay)
    };

    const updated = [newExp, ...expenses];
    saveExpenses(updated);

    // Reset Form
    setNewExpenseTitle("");
    setNewExpenseJpy("");
    setNewExpenseTwd("");
  };

  const handleDeleteExpense = (id: string) => {
    const filtered = expenses.filter((e) => e.id !== id);
    saveExpenses(filtered);
  };

  // Budget computations
  const totalExpensesTwd = expenses.reduce((sum, e) => sum + e.amountTwd, 0);
  const totalExpensesJpy = expenses.reduce((sum, e) => sum + e.amountJpy, 0);

  const categoryTotals = expenses.reduce(
    (totals, e) => {
      if (totals[e.category] !== undefined) {
        totals[e.category] += e.amountTwd;
      } else {
        totals["其他"] += e.amountTwd;
      }
      return totals;
    },
    { 餐飲: 0, 交通: 0, 住宿: 0, 購物: 0, 其他: 0 } as Record<string, number>
  );

  // SVG Donut Chart helpers
  const categoryColors = {
    餐飲: "#FAF8F5", // Light soft grey (represented nicely in border)
    交通: "#DAC9A6", // MUJI Primary Gold Sand
    住宿: "#8D742A", // MUJI Secondary Deep Bronze
    購物: "#C1B398", // Tan-gray
    其他: "#E6DFD5"  // Soft beige-gray
  };

  // Checklist functions
  const filteredChecklist = checklist.filter((item) => item.category === checklistType);
  const travelLeftCount = checklist.filter((i) => i.category === "travel" && !i.checked).length;
  const shoppingLeftCount = checklist.filter((i) => i.category === "shopping" && !i.checked).length;

  const handleAddCheckItem = () => {
    if (!newCheckText.trim()) return;
    const newItem: ChecklistItem = {
      id: Date.now().toString(),
      text: newCheckText.trim(),
      checked: false,
      category: checklistType,
      price: checklistType === "shopping" && newCheckPrice.trim() ? newCheckPrice.trim() : undefined
    };
    const updated = [...checklist, newItem];
    saveChecklist(updated);
    setNewCheckText("");
    setNewCheckPrice("");
  };

  const handleToggleCheckItem = (id: string) => {
    const updated = checklist.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i));
    saveChecklist(updated);
  };

  const handleDeleteCheckItem = (id: string) => {
    const updated = checklist.filter((i) => i.id !== id);
    saveChecklist(updated);
  };

  // Firebase configurations save
  const handleSaveFirebase = () => {
    if (!firebaseConfigRaw.trim()) {
      alert("請輸入 Firebase 網網配料 JSON 資訊！");
      return;
    }
    try {
      JSON.parse(firebaseConfigRaw);
      localStorage.setItem("tokyo_nagano_firebase", firebaseConfigRaw);
      alert("🎉 Firebase 串接配置格式解析正確，已順利儲存！");
    } catch (e) {
      alert("⚠️ 語法錯誤：請輸入符合標準 JSON 格式的 Firebase 宣告！");
    }
  };

  // Sync exchange rate changes
  const handleExchangeRateChange = (rate: number) => {
    setExchangeRate(rate);
    localStorage.setItem("tokyo_nagano_exchange_rate", rate.toString());
  };

  // Filter Itinerary by selected day
  const currentDayItinerary = itinerary.filter((item) => item.day === selectedDay);

  const getEventIcon = (type: string) => {
    switch (type) {
      case "交通":
        return <Plane className="w-3.5 h-3.5 text-muji-secondary" />;
      case "食物":
        return <Utensils className="w-3.5 h-3.5 text-muji-secondary" />;
      case "景點":
        return <Compass className="w-3.5 h-3.5 text-muji-secondary" />;
      default:
        return <Check className="w-3.5 h-3.5 text-muji-secondary" />;
    }
  };

  const getCategoryIconClass = (category: string) => {
    switch (category) {
      case "餐飲":
        return <Utensils className="w-4 h-4 text-[#8D742A]" />;
      case "交通":
        return <Plane className="w-4 h-4 text-[#8D742A]" />;
      case "住宿":
        return <Hotel className="w-4 h-4 text-[#8D742A]" />;
      default:
        return <Sliders className="w-4 h-4 text-[#8D742A]" />;
    }
  };

  // Triggering the detailed guides
  const handleOpenGuide = (name: string) => {
    const foundAttract = attractionDb.find((a) => a.name.includes(name) || name.includes(a.name));
    const foundRest = restaurantDb.find((r) => r.name.includes(name) || name.includes(r.name));

    if (foundAttract) {
      setSelectedGuide(foundAttract);
      setActiveTab("guide");
    } else if (foundRest) {
      setSelectedGuide(foundRest);
      setActiveTab("guide");
    } else {
      // Auto fallback mockup guide
      const fallbackGuide: AttractionInfo = {
        name,
        url: "",
        hours: "每日開放 (請參見現場公告)",
        history: `【神明守護之地：${name}】\n這是日本東京與信州長野路線上備受旅人熱愛的魅力景標。擁有深刻飽滿的歷史神學底蘊，代代相傳著靈性的守護信仰。`,
        tips: `【Tech Lead 實用造訪攻略】\n1. 建議提前使用一鍵導航確認 Alpico 巴士或 JR 班次，避開大霧及午後驟雨。\n2. 山區氣候多變，務必採取洋蔥式穿搭，攜帶一件防水防風功能型外套。`,
        food: `推薦品嚐周邊百年祖傳的手工冷蕎麥麵、甘甜脆爽的信州蘋果，或是選購天然山藥野菜御膳。`
      };
      setSelectedGuide(fallbackGuide);
      setActiveTab("guide");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#373024] font-sans flex items-center justify-center p-0 lg:p-8 overflow-x-hidden">
      {/* 12-Column Layout for Desktop / Tablet */}
      <div className="max-w-6xl w-full h-full lg:grid lg:grid-cols-12 lg:gap-8 items-start">
        
        {/* ==================== LEFT: THE PWA MOBILE CONTAINER ==================== */}
        <div className="col-span-5 flex flex-col justify-center items-center w-full">
          
          {/* Outer Phone Mockup Case (Only visible on large screens) */}
          <div className="relative w-full max-w-[390px] h-auto lg:h-[780px] bg-[#373024] rounded-none lg:rounded-[55px] p-0 lg:p-3 shadow-none lg:shadow-[0_50px_100px_-20px_rgba(55,48,36,0.3)] border-0 lg:border-4 border-[#373024] flex flex-col">
            
            {/* Dynamic Island / iPhone Notch (Only on Desktop) */}
            <div className="hidden lg:block absolute top-2.5 left-1/2 -translate-x-1/2 w-28 h-6 bg-[#373024] rounded-full z-50"></div>
            
            {/* Screen Content Wrapper */}
            <div className="w-full h-full bg-[#FAF8F5] rounded-none lg:rounded-[42px] overflow-hidden flex flex-col relative min-h-screen lg:min-h-0">
              
              {/* App PWA Header */}
              <header className="pt-8 lg:pt-10 px-6 pb-4 bg-white border-b border-[#E6DFD5] flex items-center justify-between sticky top-0 z-40 shadow-sm">
                <div>
                  <span className="text-[10px] tracking-[0.2em] font-bold text-[#8C8273] uppercase">TOKYO & NAGANO 2026</span>
                  <p className="text-base font-bold text-[#373024] mt-0.5">東京長野九天八夜助手</p>
                </div>
                {/* Weather Quick Info */}
                <div 
                  className="text-right cursor-pointer bg-[#FAF8F5] hover:bg-[#F3EFE9] border border-[#E6DFD5] px-2.5 py-1 rounded-lg transition"
                  onClick={() => setActiveTab("tools")}
                >
                  <div className="text-[9px] text-[#8C8273] leading-tight flex items-center gap-1">
                    <CloudSun className="w-3 h-3 text-[#8D742A]" />
                    <span>即時天氣</span>
                  </div>
                  <div className="text-[10px] font-bold text-[#8D742A] mt-0.5">
                    長野: {weather.nagano?.temp}°C | 東京: {weather.tokyo?.temp}°C
                  </div>
                </div>
              </header>

              {/* Scrollable Mobile App Screens */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar pb-24">
                
                {/* -------------------- TAB 1: ITINERARY (行程) -------------------- */}
                {activeTab === "itinerary" && (
                  <div className="space-y-4 animate-fade-in">
                    {/* Day Selectors Row */}
                    <div className="flex overflow-x-auto space-x-1.5 pb-2.5 mb-2 no-scrollbar sticky top-0 bg-[#FAF8F5] py-2 z-35 border-b border-[#E6DFD5]/50">
                      {Array.from({ length: 9 }).map((_, i) => {
                        const dayNum = i + 1;
                        return (
                          <button
                            key={dayNum}
                            onClick={() => setSelectedDay(dayNum)}
                            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                              selectedDay === dayNum
                                ? "bg-[#8D742A] text-white shadow-sm font-bold"
                                : "bg-[#F3EFE9] text-[#373024] hover:bg-[#E6DFD5]"
                            }`}
                          >
                            D{dayNum} ({getDayDate(dayNum).split(" ")[0]})
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex justify-between items-center bg-[#F3EFE9]/40 p-2.5 rounded-lg border border-[#E6DFD5]/40 mb-2">
                      <span className="text-xs text-[#8C8273] font-medium">當前日期：</span>
                      <span className="text-xs font-bold text-[#8D742A]">{getDayDate(selectedDay)}</span>
                    </div>

                    {/* Timeline Line */}
                    <div className="relative pl-4 border-l-2 border-[#DAC9A6]/40 space-y-5">
                      {currentDayItinerary.length === 0 ? (
                        <div className="text-center py-10 text-xs text-[#8C8273]">本日暫無安排行程。</div>
                      ) : (
                        currentDayItinerary.map((item, index) => (
                          <div key={index} className="relative group">
                            
                            {/* Dot */}
                            <div className="absolute -left-[24px] top-1.5 w-4 h-4 rounded-full bg-white border-2 border-[#8D742A] flex items-center justify-center shadow-sm">
                              <div className="w-1.5 h-1.5 rounded-full bg-[#8D742A]"></div>
                            </div>

                            {/* Card content */}
                            <div className="bg-white p-3.5 rounded-xl border border-[#E6DFD5] shadow-sm hover:shadow transition-all hover:border-[#DAC9A6]">
                              <div className="flex justify-between items-start mb-1.5">
                                <span className="text-[10px] font-mono font-bold text-[#8D742A] bg-[#FAF8F5] px-2 py-0.5 rounded border border-[#E6DFD5]">
                                  {item.time}
                                </span>
                                <span className={`text-[9px] font-bold tracking-wider px-2 py-0.5 rounded-full uppercase ${
                                  item.type === "交通" ? "bg-amber-50 text-[#8D742A]" :
                                  item.type === "食物" ? "bg-emerald-50 text-emerald-800" :
                                  item.type === "景點" ? "bg-blue-50 text-blue-800" :
                                  "bg-purple-50 text-purple-800"
                                }`}>
                                  {item.type}
                                </span>
                              </div>

                              <h3 className="text-sm font-bold text-[#373024] flex items-center gap-1">
                                {item.name}
                              </h3>
                              <p className="text-[11px] text-[#8C8273] mt-1 leading-relaxed whitespace-pre-line">
                                {item.description}
                              </p>

                              {/* Address details if any */}
                              {item.address && (
                                <p className="text-[10px] text-[#8D742A] bg-[#FAF8F5] p-1.5 rounded border border-[#E6DFD5]/60 mt-2 flex items-center gap-1">
                                  <MapPin className="w-3 h-3 flex-shrink-0" />
                                  <span className="truncate">{item.address}</span>
                                </p>
                              )}

                              {/* Actions Bar */}
                              <div className="mt-3 pt-2.5 border-t border-[#E6DFD5]/50 flex flex-wrap gap-2">
                                {item.address && (
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name + " " + item.address)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center text-[10px] bg-[#F3EFE9] hover:bg-[#DAC9A6]/20 text-[#373024] px-2.5 py-1 rounded-md border border-[#E6DFD5]/80 font-bold transition-all"
                                  >
                                    <MapPin className="w-3 h-3 mr-1 text-[#8D742A]" />
                                    一鍵導航
                                  </a>
                                )}
                                {(item.type === "景點" || item.type === "食物") && (
                                  <button
                                    onClick={() => handleOpenGuide(item.name)}
                                    className="flex items-center text-[10px] bg-[#DAC9A6]/15 hover:bg-[#DAC9A6]/35 text-[#8D742A] px-2.5 py-1 rounded-md border border-[#DAC9A6]/50 font-bold transition-all"
                                  >
                                    <Sparkles className="w-3 h-3 mr-1" />
                                    AI 導遊攻略
                                  </button>
                                )}
                                {item.bookingCode && (
                                  <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded font-mono font-bold flex items-center">
                                    預約代號: {item.bookingCode}
                                  </span>
                                )}
                              </div>
                            </div>

                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* -------------------- TAB 2: AI GUIDE (AI導遊) -------------------- */}
                {activeTab === "guide" && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="border-b border-[#E6DFD5] pb-2">
                      <h2 className="text-sm font-bold text-[#373024] flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#8D742A]" />
                        <span>AI 導遊資料庫</span>
                      </h2>
                      <p className="text-[10px] text-[#8C8273] mt-0.5">點擊各景點/餐廳，展開極簡精緻旅遊百科與背景故事</p>
                    </div>

                    {/* Quick Database selection */}
                    <div className="space-y-3">
                      <p className="text-[10px] font-bold uppercase text-[#8C8273] tracking-wider">精選神祇景點</p>
                      <div className="grid grid-cols-1 gap-2.5">
                        {attractionDb.map((spot, idx) => (
                          <div
                            key={idx}
                            onClick={() => setSelectedGuide(spot)}
                            className={`p-3 bg-white border rounded-xl shadow-sm cursor-pointer hover:border-[#8D742A] transition-all ${
                              selectedGuide?.name === spot.name ? "ring-2 ring-[#8D742A]/20 border-[#8D742A]" : "border-[#E6DFD5]"
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <h3 className="text-xs font-bold text-[#373024]">{spot.name}</h3>
                              <span className="text-[9px] bg-[#DAC9A6]/20 text-[#8D742A] px-1.5 py-0.5 rounded-full font-bold">國寶景標</span>
                            </div>
                            <p className="text-[10px] text-[#8C8273] line-clamp-2 mt-1 leading-relaxed">
                              {spot.history}
                            </p>
                            <div className="mt-2.5 flex justify-between items-center text-[9px] text-[#8C8273] pt-2 border-t border-[#FAF8F5]">
                              <span>⏰ 開放時間: {spot.hours}</span>
                              <span className="text-[#8D742A] font-bold flex items-center gap-0.5">
                                查看攻略 <ChevronRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <p className="text-[10px] font-bold uppercase text-[#8C8273] tracking-wider mt-4">必吃在地餐飲</p>
                      <div className="grid grid-cols-1 gap-2.5">
                        {restaurantDb.map((rest, idx) => (
                          <div
                            key={idx}
                            onClick={() => setSelectedGuide(rest)}
                            className={`p-3 bg-white border rounded-xl shadow-sm cursor-pointer hover:border-[#8D742A] transition-all ${
                              selectedGuide?.name === rest.name ? "ring-2 ring-[#8D742A]/20 border-[#8D742A]" : "border-[#E6DFD5]"
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <h3 className="text-xs font-bold text-[#373024]">{rest.name}</h3>
                              <span className="text-[9px] bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded-full font-bold">信州/東京美食</span>
                            </div>
                            <p className="text-[10px] text-[#8C8273] line-clamp-1 mt-1 leading-relaxed">
                              預算: {rest.budget} | 招牌餐點: {rest.menu}
                            </p>
                            <div className="mt-2.5 flex justify-between items-center text-[9px] text-[#8C8273] pt-2 border-t border-[#FAF8F5]">
                              <span className="truncate max-w-[150px]">📍 {rest.address}</span>
                              <span className="text-[#8D742A] font-bold flex items-center gap-0.5">
                                查看攻略 <ChevronRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* -------------------- TAB 3: BUDGET (記帳預算) -------------------- */}
                {activeTab === "budget" && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="border-b border-[#E6DFD5] pb-2 flex justify-between items-center">
                      <div>
                        <h2 class="text-sm font-bold text-[#373024] flex items-center gap-1.5">
                          <Wallet className="w-4 h-4 text-[#8D742A]" />
                          <span>記帳與預算系統</span>
                        </h2>
                        <p className="text-[10px] text-[#8C8273] mt-0.5">即時記錄行程開支並完成雙幣換算</p>
                      </div>
                    </div>

                    {/* JPY TWD Conversion bar */}
                    <div className="bg-[#F3EFE9] p-3 rounded-xl border border-[#E6DFD5] space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-[#373024]">匯率設定 (TWD / JPY)</span>
                        <div className="flex items-center gap-1.5 bg-white px-2 py-0.5 rounded border border-[#E6DFD5]">
                          <span className="text-[10px] font-mono font-semibold">1 JPY =</span>
                          <input
                            type="number"
                            value={exchangeRate}
                            step="0.001"
                            onChange={(e) => handleExchangeRateChange(parseFloat(e.target.value) || 0.21)}
                            className="w-14 text-xs font-mono font-bold text-center focus:outline-none focus:text-[#8D742A]"
                          />
                          <span className="text-[10px] font-mono font-semibold">TWD</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-center pt-1 border-t border-[#E6DFD5]/40">
                        <div>
                          <p className="text-[10px] text-[#8C8273] uppercase font-bold tracking-wider">目前總花費 (TWD)</p>
                          <p className="text-sm font-bold text-[#373024] mt-0.5">NT$ {totalExpensesTwd.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#8C8273] uppercase font-bold tracking-wider">目前總花費 (JPY)</p>
                          <p className="text-sm font-bold text-[#8D742A] mt-0.5">¥ {totalExpensesJpy.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>

                    {/* SVG Donut Chart for Mobile screen */}
                    <div className="bg-white p-3 rounded-xl border border-[#E6DFD5] flex flex-col items-center">
                      <span className="text-[10px] font-bold text-[#8C8273] self-start mb-2 uppercase">分類支出百分比</span>
                      <div className="w-32 h-32 relative flex items-center justify-center">
                        {/* Interactive simple ring */}
                        <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                          {/* Background Ring */}
                          <circle cx="18" cy="18" r="15.915" fill="none" stroke="#FAF8F5" strokeWidth="3" />
                          
                          {/* Segment calculations */}
                          {(() => {
                            let accumulatedPercent = 0;
                            return Object.entries(categoryTotals).map(([cat, amount]) => {
                              const amountNum = amount as number;
                              const percent = totalExpensesTwd > 0 ? (amountNum / totalExpensesTwd) * 100 : 0;
                              if (percent === 0) return null;
                              const strokeDash = `${percent} ${100 - percent}`;
                              const strokeOffset = 100 - accumulatedPercent;
                              accumulatedPercent += percent;
                              return (
                                <circle
                                  key={cat}
                                  cx="18"
                                  cy="18"
                                  r="15.915"
                                  fill="none"
                                  stroke={categoryColors[cat as keyof typeof categoryColors] || "#E6DFD5"}
                                  strokeWidth="3.2"
                                  strokeDasharray={strokeDash}
                                  strokeDashoffset={strokeOffset}
                                  className="transition-all duration-500 hover:stroke-[4]"
                                />
                              );
                            });
                          })()}
                        </svg>
                        <div className="absolute text-center">
                          <span className="text-[9px] text-[#8C8273] block">總支出</span>
                          <span className="text-xs font-bold text-[#373024]">
                            {totalExpensesTwd > 0 ? "NT$" : "無花費"}
                          </span>
                          {totalExpensesTwd > 0 && (
                            <span className="text-[10px] font-mono font-bold block text-[#8D742A]">
                              {Math.round(totalExpensesTwd / 1000)}k
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Legend */}
                      <div className="grid grid-cols-3 gap-x-3 gap-y-1.5 mt-3 pt-3.5 border-t border-[#FAF8F5] w-full text-[9px] text-[#373024]">
                        {Object.entries(categoryTotals).map(([cat, amount]) => {
                          const amountNum = amount as number;
                          return (
                            <div key={cat} className="flex items-center gap-1.5 font-medium">
                              <span
                                className="w-2.5 h-2.5 rounded-sm"
                                style={{ backgroundColor: categoryColors[cat as keyof typeof categoryColors] }}
                              />
                              <span className="truncate">{cat}</span>
                              <span className="text-[#8C8273] font-mono">
                                {totalExpensesTwd > 0 ? Math.round((amountNum / totalExpensesTwd) * 100) : 0}%
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Add Form */}
                    <div className="bg-white p-3.5 rounded-xl border border-[#E6DFD5] space-y-3 shadow-sm">
                      <p className="text-[10px] font-bold text-[#8C8273] uppercase tracking-wider">新增記帳項目</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] text-[#8C8273] font-bold mb-1 uppercase">花費名稱</label>
                          <input
                            type="text"
                            placeholder="例如：博多拉麵"
                            value={newExpenseTitle}
                            onChange={(e) => setNewExpenseTitle(e.target.value)}
                            className="w-full text-xs border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/50 font-medium"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-[#8C8273] font-bold mb-1 uppercase">分類</label>
                          <select
                            value={newExpenseCategory}
                            onChange={(e) => setNewExpenseCategory(e.target.value as any)}
                            className="w-full text-xs border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/50 font-semibold text-[#373024]"
                          >
                            <option value="餐飲">餐飲</option>
                            <option value="交通">交通</option>
                            <option value="住宿">住宿</option>
                            <option value="購物">購物</option>
                            <option value="其他">其他</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] text-[#8C8273] font-bold mb-1 uppercase">日幣金額 (JPY)</label>
                          <input
                            type="number"
                            placeholder="¥ JPY"
                            value={newExpenseJpy}
                            onChange={(e) => handleExpenseCurrencyInput(e.target.value, "jpy")}
                            className="w-full text-xs border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/50 font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-[#8C8273] font-bold mb-1 uppercase">台幣金額 (TWD)</label>
                          <input
                            type="number"
                            placeholder="NT$ TWD"
                            value={newExpenseTwd}
                            onChange={(e) => handleExpenseCurrencyInput(e.target.value, "twd")}
                            className="w-full text-xs border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/50 font-mono font-bold"
                          />
                        </div>
                      </div>

                      <button
                        onClick={handleAddExpense}
                        className="w-full text-xs bg-[#8D742A] hover:bg-[#8D742A]/90 text-white font-bold py-2.5 rounded-lg transition shadow-sm flex items-center justify-center gap-1"
                      >
                        <Plus className="w-4 h-4" /> 記錄這筆開銷
                      </button>
                    </div>

                    {/* Expenses List */}
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-[#8C8273] uppercase tracking-wider">最近消費明細</p>
                      <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1 no-scrollbar">
                        {expenses.length === 0 ? (
                          <div className="text-center py-5 text-[11px] text-[#8C8273]">暫無消費明細。</div>
                        ) : (
                          expenses.map((exp) => (
                            <div
                              key={exp.id}
                              className="bg-white border border-[#E6DFD5] rounded-xl p-2.5 flex justify-between items-center hover:border-[#DAC9A6] transition-all"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-full bg-[#FAF8F5] flex items-center justify-center border border-[#E6DFD5]">
                                  {getCategoryIconClass(exp.category)}
                                </span>
                                <div>
                                  <h4 className="text-xs font-bold text-[#373024] truncate max-w-[120px]">
                                    {exp.title}
                                  </h4>
                                  <span className="text-[8px] text-[#8C8273] font-semibold">
                                    {exp.date} · {exp.category}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 text-right">
                                <div>
                                  <p className="text-xs font-bold text-[#373024]">NT$ {exp.amountTwd.toLocaleString()}</p>
                                  <p className="text-[9px] text-[#8C8273] font-mono">¥ {exp.amountJpy.toLocaleString()}</p>
                                </div>
                                <button
                                  onClick={() => handleDeleteExpense(exp.id)}
                                  className="text-[#8C8273] hover:text-red-500 transition-all p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* -------------------- TAB 4: CHECKLIST (行前準備) -------------------- */}
                {activeTab === "checklist" && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="border-b border-[#E6DFD5] pb-2">
                      <h2 className="text-sm font-bold text-[#373024] flex items-center gap-1.5">
                        <CheckSquare className="w-4 h-4 text-[#8D742A]" />
                        <span>行李與行前準備</span>
                      </h2>
                      <p className="text-[10px] text-[#8C8273] mt-0.5">勾選行前任務，確保海外自由行順利無阻</p>
                    </div>

                    {/* Filter tabs */}
                    <div className="flex space-x-1.5 bg-[#FAF8F5] p-1 rounded-lg border border-[#E6DFD5]">
                      <button
                        onClick={() => setChecklistType("travel")}
                        className={`flex-1 py-1.5 text-xs rounded-md font-bold tracking-wide transition-all ${
                          checklistType === "travel" ? "bg-[#8D742A] text-white shadow-sm" : "text-[#8C8273] hover:text-[#373024]"
                        }`}
                      >
                        行前準備 ({travelLeftCount})
                      </button>
                      <button
                        onClick={() => setChecklistType("shopping")}
                        className={`flex-1 py-1.5 text-xs rounded-md font-bold tracking-wide transition-all ${
                          checklistType === "shopping" ? "bg-[#8D742A] text-white shadow-sm" : "text-[#8C8273] hover:text-[#373024]"
                        }`}
                      >
                        伴手禮必買 ({shoppingLeftCount})
                      </button>
                    </div>

                    {/* Quick Add Custom checklist */}
                    <div className="bg-white p-3 rounded-xl border border-[#E6DFD5] space-y-2">
                      <p className="text-[9px] font-bold text-[#8C8273] uppercase tracking-wider">新增自訂項目</p>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="例如：購買相機記憶卡..."
                          value={newCheckText}
                          onChange={(e) => setNewCheckText(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleAddCheckItem()}
                          className="flex-1 text-xs border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/40"
                        />
                        {checklistType === "shopping" && (
                          <input
                            type="text"
                            placeholder="價格(例: ¥1200)"
                            value={newCheckPrice}
                            onChange={(e) => setNewCheckPrice(e.target.value)}
                            className="w-24 text-xs border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/40"
                          />
                        )}
                        <button
                          onClick={handleAddCheckItem}
                          className="bg-[#8D742A] hover:bg-[#8D742A]/90 text-white px-3.5 rounded-md text-xs font-bold transition shadow-sm"
                        >
                          添加
                        </button>
                      </div>
                    </div>

                    {/* Checklist Rendering */}
                    <div className="bg-white border border-[#E6DFD5] rounded-xl overflow-hidden divide-y divide-[#E6DFD5]/40">
                      {filteredChecklist.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[#8C8273]">目前無任何清單。</div>
                      ) : (
                        filteredChecklist.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 flex justify-between items-center hover:bg-[#FAF8F5]/40 transition"
                          >
                            <label className="flex items-center space-x-3 cursor-pointer flex-1 select-none">
                              <input
                                type="checkbox"
                                checked={item.checked}
                                onChange={() => handleToggleCheckItem(item.id)}
                                className="w-4.5 h-4.5 accent-[#8D742A] border-[#E6DFD5] rounded"
                              />
                              <span
                                className={`text-xs font-medium ${
                                  item.checked ? "line-through text-[#8C8273] font-light" : "text-[#373024]"
                                }`}
                              >
                                {item.text}
                                {item.price && (
                                  <span className="text-[9px] text-[#8D742A] font-mono ml-2">({item.price})</span>
                                )}
                              </span>
                            </label>
                            <button
                              onClick={() => handleDeleteCheckItem(item.id)}
                              className="text-[#8C8273] hover:text-red-500 transition p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* -------------------- TAB 5: TOOLS (工具設定) -------------------- */}
                {activeTab === "tools" && (
                  <div className="space-y-4 animate-fade-in text-xs">
                    <div className="border-b border-[#E6DFD5] pb-2">
                      <h2 className="text-sm font-bold text-[#373024] flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-[#8D742A]" />
                        <span>旅行小工具與備忘錄</span>
                      </h2>
                      <p className="text-[10px] text-[#8C8273] mt-0.5">航班、緊急電話、聯絡處及雲端同步設定</p>
                    </div>

                    {/* OpenWeatherMap API Settings */}
                    <div className="bg-white p-3.5 rounded-xl border border-[#E6DFD5] space-y-2.5">
                      <h3 className="text-xs font-bold text-[#373024] flex items-center gap-1">
                        <CloudSun className="w-4 h-4 text-[#8D742A]" /> 即時氣象 API 啟用
                      </h3>
                      <div>
                        <label className="block text-[9px] text-[#8C8273] uppercase font-bold mb-1">
                          OpenWeatherMap API Key
                        </label>
                        <input
                          type="password"
                          placeholder="請輸入您申請的 OpenWeather 密鑰..."
                          value={weatherApiKey}
                          onChange={(e) => setWeatherApiKey(e.target.value)}
                          className="w-full text-xs font-mono border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/50"
                        />
                      </div>
                      <button
                        onClick={() => handleFetchWeather(true)}
                        className="w-full bg-[#8D742A] hover:bg-[#8D742A]/90 text-white font-bold py-2 rounded-md transition shadow-sm"
                      >
                        同步並更新天氣
                      </button>
                    </div>

                    {/* Flight block */}
                    <div className="bg-white p-3.5 rounded-xl border border-[#E6DFD5] space-y-2.5">
                      <h3 className="text-xs font-bold text-[#373024] flex items-center gap-1">
                        <Plane className="w-4 h-4 text-[#8D742A]" /> 2026 航班資訊與訂位
                      </h3>
                      <div className="divide-y divide-[#E6DFD5]/40 text-[11px] leading-relaxed">
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#8C8273]">航空公司:</span>
                          <span className="font-bold">中華航空 (China Airlines)</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#8C8273]">去程航班:</span>
                          <span className="font-bold font-mono">CI 201 (松山 TSA ➔ 羽田 HND)</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#8C8273]">去程時間:</span>
                          <span className="font-bold text-[#8D742A]">10/26 09:00 - 11:50</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#8C8273]">回程航班:</span>
                          <span className="font-bold font-mono">CI 202 (羽田 HND ➔ 松山 TSA)</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#8C8273]">回程時間:</span>
                          <span className="font-bold text-[#8D742A]">11/03 15:45 - 18:30</span>
                        </div>
                        <div className="flex justify-between py-1.5">
                          <span className="text-[#8C8273]">電子訂位代號:</span>
                          <span className="font-mono bg-amber-50 text-amber-800 border border-amber-200 px-1.5 rounded font-bold">
                            CAL-CI201
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Hotel List */}
                    <div className="bg-white p-3.5 rounded-xl border border-[#E6DFD5] space-y-2">
                      <h3 className="text-xs font-bold text-[#373024] flex items-center gap-1">
                        <Hotel className="w-4 h-4 text-[#8D742A]" /> 預訂飯店與住址
                      </h3>
                      <div className="space-y-3 max-h-[180px] overflow-y-auto no-scrollbar pr-1">
                        {hotelDb.map((h, i) => (
                          <div key={i} className="p-2.5 bg-[#FAF8F5] rounded-lg border border-[#E6DFD5] space-y-1">
                            <div className="flex justify-between font-bold text-[#373024]">
                              <span>{h.hotel}</span>
                              <span className="text-[#8D742A] text-[10px]">{h.date}</span>
                            </div>
                            <p className="text-[10px] text-[#8C8273]">{h.address}</p>
                            <p className="text-[10px] text-[#8C8273] font-mono">電話: {h.phone}</p>
                            <div className="flex justify-between text-[10px] pt-1 border-t border-[#E6DFD5]/40 mt-1">
                              <span className="text-[#8C8273] font-semibold">雙人房總價: ¥{h.price.toLocaleString()}</span>
                              {h.code && (
                                <span className="bg-amber-50 text-amber-800 font-mono px-1 rounded font-bold text-[9px]">
                                  預約碼: {h.code}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Emergency Contacts */}
                    <div className="bg-white p-3.5 rounded-xl border border-[#E6DFD5] space-y-2">
                      <h3 className="text-xs font-bold text-red-700 flex items-center gap-1">
                        <Phone className="w-4 h-4 text-[#8D742A]" /> 日本緊急聯絡電話
                      </h3>
                      <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
                        <div className="bg-red-50/50 p-2 rounded-lg border border-red-100">
                          <p className="text-[#8C8273]">日本警察局 (報案)</p>
                          <p className="text-sm font-bold text-red-700 font-mono">110</p>
                        </div>
                        <div className="bg-red-50/50 p-2 rounded-lg border border-red-100">
                          <p className="text-[#8C8273]">救護車 / 消防局</p>
                          <p className="text-sm font-bold text-red-700 font-mono">119</p>
                        </div>
                        <div className="col-span-2 bg-[#FAF8F5] p-2 rounded-lg border border-[#E6DFD5] text-left leading-relaxed text-[#373024]">
                          <p className="font-bold">台北駐日經濟文化代表處 (緊急聯絡處)</p>
                          <p className="font-mono mt-0.5">📞 +81-3-3280-7811 (24小時急難協助手機: +81-80-1002-3983)</p>
                        </div>
                      </div>
                    </div>

                    {/* Firebase Firestore Setup */}
                    <div className="bg-white p-3.5 rounded-xl border border-[#E6DFD5] space-y-2">
                      <h3 className="text-xs font-bold text-[#373024] flex items-center gap-1">
                        🔥 Firebase Cloud Sync 同步設定
                      </h3>
                      <p className="text-[10px] text-[#8C8273] leading-relaxed">
                        我們為您預留了 Firestore 即時同步接口。此功能可讓多位團員在不同手機上共同編輯、查閱記帳數據與清單。未填寫時，預設安全儲存於手機 LocalStorage 中。
                      </p>
                      <textarea
                        rows={3}
                        placeholder='{"apiKey": "AIzaSy...", "authDomain": "trip2026.firebaseapp.com", "projectId": "trip2026"}'
                        value={firebaseConfigRaw}
                        onChange={(e) => setFirebaseConfigRaw(e.target.value)}
                        className="w-full text-xs font-mono border border-[#E6DFD5] rounded-md p-2 focus:outline-none focus:border-[#8D742A] bg-[#FAF8F5]/50"
                      />
                      <button
                        onClick={handleSaveFirebase}
                        className="w-full bg-[#8D742A] hover:bg-[#8D742A]/90 text-white font-bold py-2 rounded-md transition shadow-sm"
                      >
                        儲存並同步至雲端
                      </button>
                    </div>
                  </div>
                )}

              </div>

              {/* Fixed Bottom Navigation inside Phone Frame */}
              <nav className="absolute bottom-0 left-0 right-0 h-18 bg-white border-t border-[#E6DFD5] flex items-center justify-around px-2 z-40 pb-safe">
                <button
                  onClick={() => setActiveTab("itinerary")}
                  className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
                    activeTab === "itinerary" ? "text-[#8D742A] opacity-100 font-bold scale-105" : "text-[#8C8273] opacity-50 hover:opacity-80"
                  }`}
                >
                  <Calendar className="w-5 h-5" />
                  <span className="text-[9px] font-bold">每日行程</span>
                </button>
                <button
                  onClick={() => setActiveTab("guide")}
                  className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
                    activeTab === "guide" ? "text-[#8D742A] opacity-100 font-bold scale-105" : "text-[#8C8273] opacity-50 hover:opacity-80"
                  }`}
                >
                  <Sparkles className="w-5 h-5" />
                  <span className="text-[9px] font-bold">AI導遊</span>
                </button>
                <button
                  onClick={() => setActiveTab("budget")}
                  className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
                    activeTab === "budget" ? "text-[#8D742A] opacity-100 font-bold scale-105" : "text-[#8C8273] opacity-50 hover:opacity-80"
                  }`}
                >
                  <Wallet className="w-5 h-5" />
                  <span className="text-[9px] font-bold">記帳預算</span>
                </button>
                <button
                  onClick={() => setActiveTab("checklist")}
                  className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
                    activeTab === "checklist" ? "text-[#8D742A] opacity-100 font-bold scale-105" : "text-[#8C8273] opacity-50 hover:opacity-80"
                  }`}
                >
                  <CheckSquare className="w-5 h-5" />
                  <span className="text-[9px] font-bold">行前準備</span>
                </button>
                <button
                  onClick={() => setActiveTab("tools")}
                  className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
                    activeTab === "tools" ? "text-[#8D742A] opacity-100 font-bold scale-105" : "text-[#8C8273] opacity-50 hover:opacity-80"
                  }`}
                >
                  <Sliders className="w-5 h-5" />
                  <span className="text-[9px] font-bold">其他工具</span>
                </button>
              </nav>

            </div>

          </div>

        </div>

        {/* ==================== RIGHT: THE COHESIVE DESKTOP BENTO-GRID DASHBOARD ==================== */}
        {/* Only visible on large/desktop screens */}
        <div className="col-span-7 hidden lg:flex flex-col gap-6 py-6 h-full max-h-[780px] overflow-y-auto no-scrollbar">
          
          {/* Main Title Banner */}
          <div className="flex justify-between items-start border-b border-[#E6DFD5] pb-4">
            <div>
              <h2 className="text-2xl font-serif font-light text-[#373024] tracking-wide">
                東京長野 9天8夜 智能行程面板
              </h2>
              <p className="text-xs text-[#8C8273] mt-1.5 tracking-wide">
                Muji-Inspired Minimalist Geometric Dashboard · PWA 桌面實時連動助手
              </p>
            </div>
            <div className="flex gap-2">
              <div className="px-3 py-1.5 rounded-full border border-[#DAC9A6] bg-[#FAF8F5] text-[10px] font-bold text-[#8D742A] flex items-center gap-1">
                🇯🇵 日本信州
              </div>
              <div className="px-3 py-1.5 rounded-full border border-[#E6DFD5] bg-[#373024] text-[10px] font-bold text-white uppercase tracking-wider">
                PWA Active
              </div>
            </div>
          </div>

          {/* Interactive Bento Rows */}
          <div className="grid grid-cols-2 gap-5 flex-1">
            
            {/* Bento Block 1: AI Detailed Tour Guide Pane */}
            <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 shadow-sm flex flex-col justify-between hover:border-[#DAC9A6] transition-all duration-300">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 bg-[#DAC9A6]/20 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#8D742A]" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[#373024]">AI Tour Guide</h3>
                  <p className="text-[9px] text-[#8C8273] font-semibold">智慧景點深度與攻略百科</p>
                </div>
              </div>

              {/* Show active guide detail or prompt */}
              <div className="flex-1 bg-[#FAF8F5] rounded-2xl p-4 border border-[#E6DFD5]/40 flex flex-col justify-between overflow-y-auto max-h-[220px] no-scrollbar">
                {selectedGuide ? (
                  <div className="space-y-3.5 text-xs text-[#373024]">
                    <div className="flex justify-between items-center border-b border-[#E6DFD5] pb-1.5">
                      <span className="font-bold text-[#8D742A] text-xs">🔍 {selectedGuide.name}</span>
                      <button 
                        onClick={() => setSelectedGuide(null)}
                        className="text-[#8C8273] hover:text-[#373024] p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    
                    {/* Render Attraction details vs Restaurant details */}
                    {"hours" in selectedGuide ? (
                      // It's attraction
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-bold text-[#8D742A] flex items-center gap-1 text-[10px] uppercase">
                            <BookOpen className="w-3.5 h-3.5" /> 歷史背景與典故
                          </h4>
                          <p className="text-[11px] text-[#373024] leading-relaxed mt-1 whitespace-pre-line text-justify">
                            {selectedGuide.history}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-bold text-[#8D742A] flex items-center gap-1 text-[10px] uppercase">
                            <Compass className="w-3.5 h-3.5" /> 專業避坑遊玩攻略
                          </h4>
                          <p className="text-[11px] text-[#8C8273] leading-relaxed mt-1 whitespace-pre-line">
                            {selectedGuide.tips}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-bold text-[#8D742A] flex items-center gap-1 text-[10px] uppercase">
                            <Utensils className="w-3.5 h-3.5" /> 必吃美食及必買伴手禮
                          </h4>
                          <p className="text-[11px] text-[#373024] leading-relaxed mt-1 whitespace-pre-line bg-white p-2 rounded border border-[#E6DFD5]/60">
                            {selectedGuide.food}
                          </p>
                        </div>
                        {selectedGuide.url && (
                          <a
                            href={selectedGuide.url}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full bg-[#8D742A] hover:bg-[#8D742A]/90 text-white font-bold text-[10px] py-1.5 rounded text-center block transition-all flex items-center justify-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" /> 造訪官方網站
                          </a>
                        )}
                      </div>
                    ) : (
                      // It's restaurant
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-bold text-[#8D742A] flex items-center gap-1 text-[10px] uppercase">
                            <BookOpen className="w-3.5 h-3.5" /> 餐廳沿革與食材
                          </h4>
                          <p className="text-[11px] text-[#373024] leading-relaxed mt-1 whitespace-pre-line text-justify">
                            {selectedGuide.history}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-bold text-[#8D742A] flex items-center gap-1 text-[10px] uppercase">
                            <Utensils className="w-3.5 h-3.5" /> 推薦招牌必點菜單
                          </h4>
                          <p className="text-[11px] text-[#373024] leading-relaxed mt-1 bg-white p-2 rounded border border-[#E6DFD5]/60">
                            {selectedGuide.menu}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-bold text-[#8D742A] flex items-center gap-1 text-[10px] uppercase">
                            <Compass className="w-3.5 h-3.5" /> 預約與候位貼心小撇步
                          </h4>
                          <p className="text-[11px] text-[#8C8273] leading-relaxed mt-1 whitespace-pre-line">
                            {selectedGuide.tips}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center py-8 h-full space-y-2">
                    <Sparkles className="w-8 h-8 text-[#DAC9A6] animate-pulse" />
                    <p className="text-xs font-bold text-[#373024]">智慧 AI 導遊攻略尚未選取</p>
                    <p className="text-[10px] text-[#8C8273] max-w-[200px]">請點擊左側手機行程中的任何「AI 導遊攻略」按鈕，此處將自動呈現精美圖文小百科！</p>
                  </div>
                )}
              </div>

              {/* Guide Quick Stats Row */}
              <div className="mt-4 pt-3.5 border-t border-[#E6DFD5]/50 grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-[#FAF8F5] p-2 rounded-lg border border-[#E6DFD5]/60">
                  <span className="text-[#8C8273] block uppercase font-bold text-[8px] tracking-wider">內建收錄景點</span>
                  <span className="font-bold text-xs text-[#373024] mt-0.5">{attractionDb.length} 處國家指定遺產</span>
                </div>
                <div className="bg-[#FAF8F5] p-2 rounded-lg border border-[#E6DFD5]/60">
                  <span className="text-[#8C8273] block uppercase font-bold text-[8px] tracking-wider">嚴選信州美食</span>
                  <span className="font-bold text-xs text-[#373024] mt-0.5">{restaurantDb.length} 家排隊名鋪</span>
                </div>
              </div>
            </div>

            {/* Bento Block 2: Budget Dashboard & Graphic Details */}
            <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 shadow-sm flex flex-col justify-between hover:border-[#DAC9A6] transition-all duration-300">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-[#8D742A]/10 rounded-xl flex items-center justify-center">
                    <Wallet className="w-4 h-4 text-[#8D742A]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#373024]">Budget Analytics</h3>
                    <p className="text-[9px] text-[#8C8273] font-semibold">雙幣自動換算及花費佔比</p>
                  </div>
                </div>
                <div className="text-right text-[10px] font-mono text-[#8C8273]">
                  匯率: {exchangeRate}
                </div>
              </div>

              {/* Double currency summary blocks */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-[#E6DFD5]">
                  <span className="text-[8px] text-[#8C8273] uppercase font-bold tracking-wider">合計台幣花費</span>
                  <p className="text-base font-bold text-[#373024] mt-0.5">NT$ {totalExpensesTwd.toLocaleString()}</p>
                </div>
                <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-[#E6DFD5]">
                  <span className="text-[8px] text-[#8C8273] uppercase font-bold tracking-wider">折合日幣總額</span>
                  <p className="text-base font-bold text-[#8D742A] mt-0.5">¥ {totalExpensesJpy.toLocaleString()}</p>
                </div>
              </div>

              {/* Graphic Ring visualizer with active stats */}
              <div className="bg-[#FAF8F5] rounded-2xl p-3 border border-[#E6DFD5]/40 flex items-center justify-between">
                <div className="w-20 h-20 relative flex items-center justify-center flex-shrink-0">
                  <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                    <circle cx="18" cy="18" r="15.915" fill="none" stroke="#FAF8F5" strokeWidth="4.5" />
                    {(() => {
                      let accumulatedPercent = 0;
                      return Object.entries(categoryTotals).map(([cat, amount]) => {
                        const amountNum = amount as number;
                        const percent = totalExpensesTwd > 0 ? (amountNum / totalExpensesTwd) * 100 : 0;
                        if (percent === 0) return null;
                        const strokeDash = `${percent} ${100 - percent}`;
                        const strokeOffset = 100 - accumulatedPercent;
                        accumulatedPercent += percent;
                        return (
                          <circle
                            key={cat}
                            cx="18"
                            cy="18"
                            r="15.915"
                            fill="none"
                            stroke={categoryColors[cat as keyof typeof categoryColors] || "#E6DFD5"}
                            strokeWidth="4.8"
                            strokeDasharray={strokeDash}
                            strokeDashoffset={strokeOffset}
                            className="transition-all duration-500"
                          />
                        );
                      });
                    })()}
                  </svg>
                </div>

                <div className="flex-1 ml-4 space-y-1 text-[10px]">
                  {Object.entries(categoryTotals).map(([cat, amount]) => {
                    const amountNum = amount as number;
                    const percent = totalExpensesTwd > 0 ? Math.round((amountNum / totalExpensesTwd) * 100) : 0;
                    return (
                      <div key={cat} className="flex items-center justify-between font-medium">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: categoryColors[cat as keyof typeof categoryColors] }}
                          />
                          <span>{cat}</span>
                        </div>
                        <span className="font-mono text-[#8D742A]">{percent}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

          </div>

          {/* Bottom Desktop Banner: Large Pre-trip Checklist Banner */}
          <div className="bg-[#373024] text-white rounded-3xl p-5 flex justify-between items-center shadow-lg hover:shadow-xl transition-all duration-300">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center">
                <CheckSquare className="w-5 h-5 text-[#DAC9A6]" />
              </div>
              <div>
                <h3 className="text-xs font-bold tracking-wide text-white">
                  出國準備清單與行李進度
                </h3>
                <p className="text-[10px] text-[#8C8273] mt-0.5">
                  已確認 {checklist.filter(i => i.checked).length} 件重要手續，尚有 {checklist.filter(i => !i.checked).length} 項未勾選
                </p>
              </div>
            </div>
            
            {/* Quick horizontal checklist preview */}
            <div className="hidden xl:flex items-center gap-4 text-[10px]">
              <div className="flex items-center gap-1.5 text-white bg-white/10 px-2.5 py-1 rounded-md">
                <Check className="w-3.5 h-3.5 text-[#DAC9A6]" />
                <span>Visit Japan Web 登錄完成</span>
              </div>
              <div className="flex items-center gap-1.5 text-white bg-white/10 px-2.5 py-1 rounded-md">
                <Check className="w-3.5 h-3.5 text-[#DAC9A6]" />
                <span>e-SIM 網卡確認</span>
              </div>
              <div className="flex items-center gap-1.5 text-white/50 bg-white/5 px-2.5 py-1 rounded-md">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                <span>JR East Pass 憑證兌換</span>
              </div>
            </div>

            <button 
              onClick={() => setActiveTab("checklist")}
              className="bg-[#DAC9A6] hover:bg-white text-[#373024] font-bold text-[10px] px-3.5 py-2 rounded-full uppercase tracking-wider transition-all shadow-md"
            >
              詳細行前準備 ({checklist.filter(i => i.checked).length}/{checklist.length})
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
