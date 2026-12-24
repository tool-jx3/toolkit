/**
 * 出處。畫面上只寫名稱、不放連結（使用者 2026-12-24：除非特地要求，不加外連）；網址留在註解裡，方便以後回去查。
 * 查證的規則：docs/refactor/specs/era-check.md 第 5 節。
 */
export const SOURCES: Readonly<Record<string, string>> = {
  /* ---- arms.ts ---- */
  // https://www.ritsumei.ac.jp/~hyodot/semihomepage/koduchi.nagahama1.html
  jpgun: '立命館大學：長濱國友的火繩槍',
  // https://www.mlit.go.jp/tagengo-db/en/R4-00129.html
  jpgun2: '日本觀光廳解說：火繩槍',
  // https://www.mlit.go.jp/tagengo-db/common/001654015.pdf
  matchlock: '日本觀光廳解說：火繩槍的構造',
  // https://www.americanrifleman.org/content/collier-colt-the-origins-of-the-revolver/
  colt: '《American Rifleman》：左輪手槍的起源',
  // https://www.colt.com/timeline
  colttimeline: '柯爾公司：年表',
  // https://gunsamerica.com/digest/semi-autos-a-history
  semiauto: 'GunsAmerica：半自動手槍史',
  // https://www.pbs.org/opb/historydetectives/technique/gun-timeline
  pbsgun: 'PBS：槍械年表',
  // https://www.americanrifleman.org/content/a-look-back-at-the-thompson-submachine-gun/
  thompson: '《American Rifleman》：湯普森衝鋒槍',
  // https://militaryhistorynow.com/2015/01/16/from-gangland-to-the-battlefield-15-amazing-facts-about-the-thompson-submachine-gun/
  thompson2: 'Military History Now：湯普森衝鋒槍',
  // https://www.everand.com/article/638197782/How-20th-Century-Fear-Stamped-Out-Silencers
  silencergd: '《Gun Digest》：滅音器的消失',
  // https://www.gunsandammo.com/editorial/history-of-silencers-gun-stories/247750
  silencerga: '《Guns & Ammo》：滅音器的歷史',
  // https://spartacus-educational.com/FWWmills.htm
  spartmills: 'Spartacus Educational：米爾斯手榴彈',
  // https://royalmontrealregiment.com/?p=10919
  rmrmills: '皇家蒙特婁團：米爾斯手榴彈',
  // https://www.ebsco.com/research-starters/history/nobel-patents-dynamite/
  dynamite: 'EBSCO：諾貝爾取得炸藥專利',
  // https://mininghalloffame.org/hall-of-fame/alfred-bernard-nobel
  dynamitehall: '美國採礦名人堂：諾貝爾',
  // https://sciencehistory.org/stories/magazine/a-tear-gas-tale/
  teargas: '科學史研究所：催淚瓦斯',
  // https://daily.jstor.org/why-do-police-use-tear-gas-when-it-was-banned-in-war
  teargas2: 'JSTOR Daily：警察與催淚瓦斯',
  // https://www.encyclopedia.com/books/politics-and-business-magazines/taser-international-inc
  taser: 'Encyclopedia.com：泰瑟公司',
  // https://www.policechiefmagazine.org/ballistic-body-armor-a-chiefs-refresher-course/
  policechiefvest: '《Police Chief》：防彈背心',
  // https://ojp.gov/safe-communities/from-the-vault/ojp-body-armor-programs-keep-officers-safe-front-lines
  ojpvest: '美國司法部：防彈背心計畫',
  /* ---- case.ts ---- */
  // https://www.storm.mg/article/11156671
  twfinger: '風傳媒：台灣指紋制度',
  // https://www.ritsumei.ac.jp/ir/isaru/assets/file/journal/12-3_watanabe.pdf
  jpfinger: '立命館大學期刊：指紋法的引進',
  // https://www.yoshabunko.com/yoshabunko/fingerprinting/Fingerprinting_Japan.html
  jpfinger2: 'Yosha Bunko：日本的指紋史',
  // https://capitalpunishmentuk.org/?p=2761
  stratton: '英國死刑史網站：斯特拉頓兄弟案',
  // https://ir.lib.nycu.edu.tw/handle/11536/64179
  twdna1: '陽明交通大學論文：DNA 鑑定',
  // https://www.cna.com.tw/news/asoc/202407070030.aspx
  twdna2: '中央社：DNA 鑑定在台灣',
  // https://nlm.nih.gov/visibleproofs/galleries/cases/jeffreys.html
  nlmjeffreys: '美國國家醫學圖書館《Visible Proofs》：傑弗里斯',
  // https://www.thetech.org/ask-a-geneticist/first-criminal-caught-using-DNA-evidence
  thetechdna: 'The Tech 博物館：第一個 DNA 破案',
  // https://www.cs.virginia.edu/~gjs4wu/dna-profiling/casestudies.html
  usdna: '維吉尼亞大學：DNA 案例',
  // https://www.encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/specht-walter
  spechtluminol: 'Encyclopedia.com：施佩希特',
  // https://ojp.gov/pdffiles1/Digitization/131354NCJRS.pdf
  ojpspecht: '美國司法部：血跡檢驗史',
  // https://www.nlm.nih.gov/exhibition/visibleproofs/galleries/technologies/marsh.html
  nlmmarsh: '美國國家醫學圖書館《Visible Proofs》：馬什檢驗法',
  // https://www.nationalacademies.org/read/10420/chapter/16
  naspolygraph: '美國國家科學院：測謊機與測謊',
  // https://www.mentalfloss.com/history/law/how-polygraphs-work-and-why-they-arent-admissible-court
  mfpolygraph: 'Mental Floss：測謊機',
  // https://www.pref.shizuoka.jp/police/about/110kinkyu/mamechishiki.html
  npa110: '靜岡縣警察：110 的小知識',
  // https://www.shobo.koriyama.fukushima.jp/files/f6130d572569940171f4016d698c12df9543fd53.pdf
  koriyama119: '郡山地方消防：119 的由來',
  // https://www.atlasobscura.com/articles/happy-birthday-to-the-worlds-first-emergency-number
  atlas999: 'Atlas Obscura：第一個報案專線',
  // https://www.westmorelandcountypa.gov/1268/International-9-1-1-History
  westmoreland911: '賓州韋斯特摩蘭郡：911 的歷史',
  // https://www.pbs.org/wgbh/masterpiece/specialfeatures/surprising-history-of-victorian-era-scotland-yard
  pbsyard: 'PBS：維多利亞時代的蘇格蘭警場',
  // https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/pinkerton-national-detective-agency
  encpinkerton: 'Encyclopedia.com：平克頓偵探社',
  // https://www.tfd.metro.tokyo.lg.jp/learning/elib/qa/qa_11.html
  tfdambulance: '東京消防廳：救護的開始',
  // https://www.soumu.go.jp/main_content/000056817.pdf
  soumuambulance: '日本總務省：救急行政的沿革',
  // https://wellcomelibrary.org/moh/report/b18253027/77
  wellcomeamb: '惠康圖書館：倫敦衛生官報告',
  // https://www.jems.com/operations/a-short-history-of-new-york-citys-emergency-ambulance-services/
  jemsamb: '《JEMS》：紐約救護車簡史',
  // https://www.ntuh.gov.tw/ckfinder_file/ntuh/files/%E8%87%BA%E5%A4%A7%E9%86%AB%E9%99%A22015%E6%9C%88%E6%9B%86.pdf
  ntuhxray: '台大醫院月曆 2015：第一部 X 光機',
  // https://www.smithsonianmag.com/smart-news/doctors-immediately-started-using-x-ray-after-its-discovery-180961566/
  smithxray: '《史密森尼雜誌》：X 光很快就用上了',
  // https://sma.org/southern-medical-journal/article/the-early-history-of-new-orleans-radiology-and-its-practitioners
  neworleansxray: '《南方醫學期刊》：紐奧良早期的放射科',
  // https://rosa.uniroma1.it/rosa01/medicina_nei_secoli/article/view/1115
  xray30: '《Medicina nei Secoli》：X 光的頭三十年',
  // https://kotobank.jp/word/%E8%81%B4%E8%A8%BA%E5%99%A8-97939
  kotostetho: 'Kotobank 百科：聽診器',
  // https://www.phchd.com/jp/medicom/park/tech/tech-stethoscope
  phcstetho: 'PHC：聽診器的歷史',
  // https://medicine.uq.edu.au/node/12023
  uqsyringe: '昆士蘭大學：針筒的歷史',
  // https://library.tmc.edu/mcgovern/wp-json/wp/v2/posts/277
  tmcsyringe: '德州醫學中心圖書館：拋棄式針筒',
  // https://assets.cambridge.org/97805217/20205/excerpt/9780521720205_excerpt.pdf
  hanaoka: '劍橋大學出版社：華岡青洲',
  // https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8660316/
  ether: '美國國家醫學圖書館 PMC：乙醚麻醉',
  // https://ourhistory.is.ed.ac.uk/index.php/James_Young_Simpson's_Discovery_of_Anaesthetic_Uses_of_Chloroform,_1847
  edinchloro: '愛丁堡大學：辛普森與氯仿',
  // https://stanfordbloodcenter.org/a-brief-history-of-blood-transfusion-through-the-years/
  stanfordblood: '史丹佛血液中心：輸血簡史',
  // https://blood.gov.mt/en/blood/history-of-blood/
  maltablood: '馬爾他國家輸血中心：輸血的歷史',
  // https://www.aabb.org/tm/Pages/highlights.aspx
  aabb: '美國血庫協會：輸血醫學年表',
  // https://api.parliament.uk/historic-hansard/written-answers/1944/aug/03/penicillin
  hansardpen44: '英國國會紀錄 1944 年：盤尼西林',
  // https://api.parliament.uk/historic-hansard/written-answers/1945/mar/08/penicillin
  hansardpen45: '英國國會紀錄 1945 年：盤尼西林',
  // https://www.rarenewspapers.com/newspaper/716947
  rarepen: '1944 年美國報紙：盤尼西林供應一般醫院',
  // https://www.history.com/this-day-in-history/March-6/bayer-patents-aspirin
  aspirinhist: 'History.com：拜耳與阿斯匹靈',
  // https://www.sciencehistory.org/distillations/magazine/aspirin-turn-of-the-century-miracle-drug
  aspirinshi: '科學史研究所：阿斯匹靈',
  // https://unodc.org/unodc/en/data-and-analysis/bulletin/bulletin_1962-01-01_2_page004.html
  unodcbarbit: '聯合國毒品和犯罪問題辦公室：巴比妥史',
  // https://pubmed.ncbi.nlm.nih.gov/27086450/
  pubmedbarbit: 'PubMed：巴比妥百年',
  // https://www.jnj.com/our-heritage/7-things-you-may-not-know-about-band-aid-brand-adhesive-bandages
  jnjbandaid: '嬌生公司：OK 繃的七件事',
  // https://lemelson.mit.edu/resources/earle-dickson
  lemelsondickson: 'MIT 萊梅爾森計畫：狄克森',
  /* ---- comm.ts ---- */
  // https://www.ithome.com/0/545/436.htm
  ithometel: 'IT之家：中國電報史',
  // https://spectralcodex.com/tamsui-submarine-cable-landing-station/
  twcable: 'Spectral Codex：淡水海底電纜登陸站',
  // https://group.ntt/jp/group/at_a_glance.html
  nttglance: 'NTT 集團：沿革',
  // https://historyofinformation.com/detail.php?id=3059
  ukteleg: 'History of Information：庫克與惠斯通電報',
  // https://collection.sciencemuseumgroup.org.uk/objects/co32899/cooke-and-wheatstone-five-needle-telegraph
  smtele: '英國科學博物館群：五針電報機',
  // https://si.edu/object/archives/sova-nmah-ac-0205
  sitelegraph: '史密森尼檔案：電報',
  // https://www.abc27.com/history/on-this-date-western-unions-last-telegram/amp
  wulast: 'ABC27：西聯最後一封電報',
  // https://www.pts.org.tw/followme_wonders_at_museums/ml/EP19.pdf
  twphone2: '公視《博物館瘋傳》：電信史',
  // https://www.thenewslens.com/article/24643
  twphone1: '關鍵評論網：台灣的公用電話',
  // https://service.taipower.com.tw/Collection/media/xwkpnedn/百年前電器圖文包-純文字.pdf
  taipower100: '台灣電力公司文化資產：百年前的電器',
  // https://www.stats.gov.cn/sj/ndsj/2010/html/Z2528C.HTM
  twstatcn: '《中國統計年鑑 2010》附錄：台灣家庭設備普及率',
  // https://business.ntt-east.co.jp/content/denwa/tel_column/01.html
  ntteasttel: 'NTT 東日本：電話服務的歷史',
  // https://www.soumu.go.jp/johotsusintokei/whitepaper/ja/s50/html/s50a01020101.html
  soumu50: '日本《通信白書》昭和 50 年版',
  // https://www.stats.gov.cn/sj/ndsj/yb2004-c/html/J1012ac.htm
  cnstat2004: '《中國統計年鑑 2004》城鎮家庭耐用品',
  // https://gracesguide.co.uk/United_Telephone_Co
  gracetel: "Grace's Guide：聯合電話公司",
  // https://api.parliament.uk/historic-hansard/written-answers/1970/feb/12/households-telephones-and-televisions
  hansard70b: '英國國會紀錄 1970 年：電話與電視',
  // https://api.parliament.uk/historic-hansard/written-answers/1995/feb/01/household-commodities
  hansard95: '英國國會紀錄 1995 年：家庭用品普及率',
  // https://connecticuthistory.org/the-first-commercial-telephone-exchange-today-in-history
  connphone: '康乃狄克歷史：第一座商用電話交換所',
  // https://ourworldindata.org/grapher/technology-adoption-by-households-in-the-united-states
  owidus: 'Our World in Data：美國家庭的科技普及率',
  // https://precious.jp/articles/-/58182
  precisephone: '《Precious》：公共電話的開始',
  // https://historicengland.org.uk/listing/missing-pieces/telephone-boxes/
  hebox: '英格蘭遺產委員會：電話亭',
  // https://www.countrylife.co.uk/architecture/the-story-of-the-red-telephone-box-one-of-the-iconic-emblems-of-20th-century-britain-238625
  clbox: '《Country Life》：紅色電話亭',
  // https://www.koc.com.tw/?p=430799
  twmobile: 'KOC：台灣行動電話史',
  // https://www.soumu.go.jp/hakusho-kids/life/what/what_13.html
  soumumobile: '日本總務省兒童白書：行動電話的歷史',
  // https://www.esri.cao.go.jp/jp/stat/shouhi/0403fukyuritsu.xls
  jpdurable: '日本內閣府消費動向調查：耐久財普及率',
  // https://www.ourchinastory.com/zh/7625
  cnmobile: '當代中國：第一支手機',
  // https://www.vodafone.co.uk/newscentre/press-release/thirtieth-anniversary-of-first-uk-mobile-phone-call/
  vodafone85: '沃達豐：英國第一通手機',
  // https://www.computing.co.uk/ctg/news/1841409/mobile-revolution-continues-unabated
  computingmob: '《Computing》：手機普及',
  // https://www.guinnessworldrecords.com/world-records/118343-first-commercially-available-mobile-phone
  guinnessmobile: '金氏世界紀錄：第一支上市的手機',
  // https://www.apple.com/newsroom/2007/06/28iPhone-Premieres-This-Friday-Night-at-Apple-Retail-Stores/
  iphonehist: '蘋果公司新聞稿：iPhone',
  // https://www.apple.com/newsroom/2008/06/09Softbank-and-Apple-to-Bring-iPhone-3G-to-Japan-on-July-11/
  iphonejp: '蘋果公司新聞稿 2008 年：iPhone 3G 在日本',
  // https://www.digitimes.com/news/a20081117PD203.html
  iphonetw: '《DIGITIMES》2008 年：iPhone 3G 在台灣',
  // https://technews.tw/?p=226529
  technewspager2: '科技新報：呼叫器',
  // https://news.pts.org.tw/article/715418
  ptsbbcall: '公視新聞：呼叫器走入歷史',
  // https://www.soumu.go.jp/hakusho-kids/life/what/what_11.html
  soumupager: '日本總務省兒童白書：呼叫器',
  // https://japantimes.co.jp/news/2004/05/18/business/pager-service-to-end-35-year-run
  jtpager: '《日本時報》2004 年：呼叫器停辦',
  // https://www.cna.com.tw/news/ahel/201608280015.aspx
  cnamail: '中央社：郵政史',
  // https://www.airitilibrary.com/Publication/Index/U0031-0207200917355938
  twmail: '國立大學論文：清末日治的台灣郵政',
  // https://www.japanpost.jp/150th/digest/pdf/01.pdf
  jpmail: '日本郵政：創業 150 年史',
  // https://precious.jp/articles/-/58930
  precious1871: '《Precious》：郵便制度的開始',
  // https://newtalk.tw/news/view/2022-02-04/705613
  cnmail: '新頭殼：大龍郵票',
  // https://www.smithsonianmag.com/legacy_blog/the-story-of-the-first-postage-stamp/
  smithstamp: '《史密森尼雜誌》：第一枚郵票',
  // https://facts.usps.com/1847-2
  usstamp: '美國郵政：第一批郵票',
  // https://www.cbsnews.com/ (Almanac: the typewriter)
  cbstype: 'CBS：打字機',
  // https://www.princeton.edu/~graphicarts/2012/07/post_31.html
  princetontype: '普林斯頓大學：早期打字機',
  // https://www.historyofinformation.com/detail.php?id=4831
  sugimototype: 'History of Information：杉本京太的日文打字機',
  // https://collection.sciencemuseumgroup.org.uk/objects/co38257/nippon-typewriter-company-japanese-typewriter-1920
  smtype: '英國科學博物館群：日文打字機',
  // https://blog.apnic.net/2017/09/05/ (Internet history in Taiwan)
  twhinet: 'APNIC：台灣網路史',
  // https://www.cw.com.tw/article/5107640
  cwnet: '《天下雜誌》：台灣網路發展',
  // https://www.soumu.go.jp/johotsusintokei/whitepaper/ja/h18/pdf/i1020000.pdf
  soumunet: '日本《情報通信白書》：網際網路普及率',
  // https://api.parliament.uk/historic-hansard/written-answers/2003/may/14/internet
  hansardnet: '英國國會紀錄 2003 年：家庭上網率',
  /* ---- desk.ts ---- */
  // https://www.mentalfloss.com/history/who-invented-the-pencil
  mfpencil: 'Mental Floss：誰發明了鉛筆',
  // https://blog.lib.uiowa.edu/eng/?p=1057
  iowapencil: '愛荷華大學圖書館：鉛筆專利',
  // https://the-shashi.com/tse/7976/decisions/founding-pencil-1887/
  shashipencil: 'The社史：三菱鉛筆',
  // https://kotobank.jp/word/万年筆
  kotopen: 'Kotobank 百科：鋼筆',
  // https://rekihaku.repo.nii.ac.jp/records/2258
  rekihakupen: '日本國立歷史民俗博物館：鋼筆的生活誌',
  // https://encyclopedia.com/history/culture-magazines/ballpoint-pens
  encballpoint: 'Encyclopedia.com：原子筆',
  // https://time.com/4083274/ballpoint-pen
  timeballpoint: '《TIME》：原子筆',
  // https://www.computinghistory.org.uk/det/5494/The-Xerox-914-is-the-first-office-copier-for-sale/
  computinghistxerox: '英國電腦歷史中心：全錄 914',
  // https://www.smithsonianmag.com/smart-news/watch-original-1959-ad-first-office-ready-xerox-machine-180962012/
  smithxerox: '《史密森尼雜誌》：全錄 1959 年廣告',
  // https://lemelson.mit.edu/resources/richard-g-drew
  lemelsondrew: 'MIT 萊梅爾森計畫：德魯',
  // https://mnopedia.org/node/3194
  mnopediatape: '明尼蘇達歷史學會：透明膠帶',
  // https://jp.sharp/products/lcd/tech/dentaku/history.html
  sharpcalc: '夏普：電卓年表',
  // https://museum.ipsj.or.jp/en/heritage/CS-10A.html
  ipsjcalc: '日本情報處理學會電腦博物館：CS-10A',
  // https://sts.kahaku.go.jp/material/imgs/no19.pdf
  kahakucasio: '日本國立科學博物館：Casio mini',
  // https://collection.sciencemuseumgroup.org.uk/objects/co63203/sectioned-sinclair-executive-pocket-calculator
  smsinclair: '英國科學博物館群：辛克萊計算機',
  // https://www.computinghistory.org.uk/det/5538/
  chsinclair: '英國電腦歷史中心：第一臺口袋計算機',
  // https://api.parliament.uk/historic-hansard/written_answers/2002/mar/11/computer-ownership
  hansardpc: '英國國會紀錄 2002 年：家庭電腦',
  /* ---- food.ts ---- */
  // https://www.fao.org/4/i0500e/i0500e02b.pdf
  potatofao: '聯合國糧農組織：馬鈴薯的歷史',
  // https://www.environmentandsociety.org/tools/keywords/first-european-contact-potatoes
  potatoenv: '環境與社會入口網：歐洲初見馬鈴薯',
  // https://lithub.com/unhealthy-smelly-and-strange-why-italians-avoided-tomatoes-for-centuries
  ittomato: 'Literary Hub：義大利人為何避開番茄',
  // https://www.uvm.edu/extension/news/history-tomatoes
  uvmtomato: '佛蒙特大學推廣部：番茄史',
  // https://www.babbel.com/en/magazine/tomato-history
  babbeltomato: 'Babbel：番茄史',
  // https://www.maff.go.jp/j/kids/agri/roots/region07.html
  jptomato: '日本農林水產省：番茄',
  // https://www.alic.go.jp/content/001179399.pdf
  jptomato2: '日本農畜產業振興機構：番茄',
  // https://www.foodnext.net/life/culture/paper/5098659823
  twtomato: '食力：番茄在台灣',
  // https://udn.com/news/story/7266/9336712
  twcabbage: '聯合新聞網：高麗菜的由來',
  // https://www.maff.go.jp/tohoku/monosiritai/syokutaku/kyabetu.html
  jpcabbage: '日本東北農政局：高麗菜',
  // https://www.chinanews.com/cj/2023/05-13/10006435.shtml
  cncrop: '中新網：玉米與番薯的傳入',
  // https://www.thepaper.cn/newsDetail_forward_1526007
  cncrop2: '澎湃新聞：美洲作物在中國',
  // https://www.nippon.com/hk/japan-data/h02057/
  jpchili: 'nippon.com：唐辛子',
  // https://fitzmuseum.cam.ac.uk/objects-and-artworks/highlights/context/stories-and-histories/tea
  fitztea: '劍橋菲茨威廉博物館：茶的歷史',
  // https://thehistoryoflondon.co.uk/coffee-houses/2
  londontea: 'The History of London：咖啡館與茶',
  // https://www.bostonteapartyship.com/tea-blog/national-drink-of-england
  bostontea: '波士頓茶葉事件博物館：英國的國民飲料',
  // https://www.setn.com/news/835067
  twcoffee: '三立新聞：台灣最早的咖啡店',
  // https://www.eslite.com/product/1001116222335975
  twcoffee2: '《台灣咖啡誌》等書介',
  // https://gendai.media/articles/-/63896
  jpcoffee: '現代新書：可否茶館',
  // https://diamond.jp/articles/-/321134
  jpcoffee2: '《DIAMOND》：日本的咖啡館',
  // https://espressocoffeeguide.com/all-about-coffee-2/worlds-best-history-of-coffee/coffee-history-1650-1700
  coffeelon: '《All About Coffee》：倫敦的咖啡館',
  // https://coffeelounge.delonghi.com/en/?p=16312
  coffeedel: 'DeLonghi：咖啡館的歷史',
  // https://www.taipeitimes.com/News/feat/archives/2025/07/27/2003840979
  coketw: '《台北時報》2025 年：可口可樂來臺',
  // https://www.coca-cola.com/jp/ja/media-center/company-profile
  cokejp: '日本可口可樂：公司介紹',
  // https://www.ne.jp/asahi/com/koyama/coke/jp/c09.html
  cokejp2: '可口可樂收藏網站（日本）：歷史年表',
  // https://www.scribd.com/document/709565465/Coke-Internationalisation
  cokeintl: '可口可樂國際化研究',
  // https://www.thenewslens.com/article/54598
  noodletw: '關鍵評論網：泡麵史',
  // https://www.tatlerasia.com/dining/drinks/national-bubble-tea-day-zh-hant
  bubbletea: '《Tatler》：珍珠奶茶的由來',
  // https://taipeitimes.com/News/feat/archives/2018/11/13/2003704115
  bubbletea2: '《台北時報》2018 年：珍珠奶茶',
  // https://engines.egr.uh.edu/episode/2718
  cancan: '休士頓大學《Engines of Our Ingenuity》：罐頭',
  // https://encyclopedia.com/food/encyclopedias-almanacs-transcripts-and-maps/packaging-and-canning-history
  canenc: 'Encyclopedia.com：包裝與罐頭史',
  // https://familytreemagazine.com/history/history-of-the-can-opener
  canopener: '《Family Tree Magazine》：開罐器',
  // https://www.jca-can.or.jp/80th/jca_80th_ayumi.pdf
  jpcan: '日本罐頭協會：八十年史',
  // https://kotobank.jp/word/%E7%BC%B6%E8%A9%B0-49272
  jpcan2: 'Kotobank 百科：罐頭',
  // https://museums.bristol.gov.uk/narratives.php?irn=13619
  bristolchoc: '布里斯托博物館：弗萊巧克力',
  // https://www.chocolatier.co.uk/the-history-of-chocolate
  chochist: 'Chocolatier：巧克力史',
  // https://www.alic.go.jp/joho-s/joho07_000140.html
  jpchoc: '日本農畜產業振興機構：巧克力',
  // https://www.meiji.co.jp/hello-chocolate/basic/03.html
  jpchoc2: '明治：巧克力的歷史',
  // https://www.londonmuseum.org.uk/collections/london-stories/history-ice-cream/
  icelondon: '倫敦博物館：冰淇淋的歷史',
  // https://www.thegenealogist.co.uk/featuredarticles/discover-your-ancestors/periodical/112/stop-me-and-buy-one-2680/
  icegene: 'TheGenealogist：冰淇淋小販',
  // https://www.kanaloco.jp/news/life/article-909113.html
  jpice: '神奈川新聞：冰淇淋發祥地',
  // https://www.kikkoman.com/jp/kiifc/publication/foodculture/pdf/no14_j_008.pdf
  jpcurry: '龜甲萬國際食文化研究中心：洋食',
  // https://www.gov-online.go.jp/hlj/ja/august_2025/august_2025-01.html
  jpanpan: '日本政府廣報：紅豆麵包',
  // https://bunshun.jp/articles/-/80521
  jptonkatsu: '文春：炸豬排的由來',
  // https://news.pts.org.tw/article/705479
  ptsbeer: '公視新聞：建國啤酒廠',
  // https://spectralcodex.com/zhongshan-jianguo-brewery/
  spectralbeer: 'Spectral Codex：建國啤酒廠',
  // https://sts.kahaku.go.jp/diversity/document/system/pdf/058.pdf
  kahakubeer: '日本國立科學博物館：啤酒技術史',
  // https://gendai.media/articles/-/56434
  gendaibeer: '現代新書：第一家啤酒屋',
  // https://www.ajinomoto.co.jp/company/jp/aboutus/history/story/01/
  ajinomoto: '味之素公司：社史',
  // https://www.ndl.go.jp/kaleido/entry/17/3.html
  ndlumami: '日本國會圖書館：鮮味的發現',
  // https://www.mcdonalds.com/tw/zh-tw/about-us/milestone.html
  mcdtw: '台灣麥當勞：里程碑',
  // https://www.mcd-holdings.co.jp/en/history/
  mcdjp: '日本麥當勞控股：歷史',
  // https://www.mcdonalds.com/gb/en-gb/help/faq/when-did-mcdonald-s-first-restaurant-open-in-the-u-k.html
  mcduk: '英國麥當勞：常見問題',
  // https://historycooperative.org/who-invented-the-cigarette/
  histcoopcig: 'History Cooperative：紙菸的歷史',
  // https://www.encyclopedia.com/history/culture-magazines/cigarettes
  enccig: 'Encyclopedia.com：紙菸',
  // https://tabashio.jp/en/collection/tobacco/japan/index.html
  tabashio: '菸草與鹽博物館：日本的菸草文化',
  /* ---- home.ts ---- */
  // https://www.ey.gov.tw/state/E01934D402D13ED7/d8582b41-8aa9-454d-9a9a-9f9dde6d4c6d
  eyhouse: '行政院國情簡介：住宅與家庭設備',
  // https://www.toshiba-lifestyle.com/jp/corporate/brand/first/
  toshibafirst: '東芝：第一號機',
  // https://www.stats.gov.cn/sj/ndsj/2001c/j1009c.htm
  cnstat2001: '《中國統計年鑑 2001》城鎮家庭耐用品',
  // https://histru.bournemouth.ac.uk/Oral_History/Talking_About_Technology/domestic_technology/domestic_technology_timeline.htm
  bmthtimeline: '伯恩茅斯大學：家用科技年表',
  // https://api.parliament.uk/historic-hansard/written-answers/1970/feb/26/households-cars-refrigerators-and
  hansard70a: '英國國會紀錄 1970 年：汽車、冰箱、洗衣機',
  // https://www.toshiba-lifestyle.com/jp/corporate/rd/research/history/laundries/
  toshibawash: '東芝：洗衣機的歷史',
  // https://tetsudo-ch.com/8175780.html
  tetsudofan: '鐵道頻道：芝浦的電風扇',
  // https://enechange.jp/articles/fan
  enechangefan: 'ENECHANGE：電風扇的歷史',
  // https://mplus.org.hk/tc/collection/objects/tatung-rice-cooker-model-tac-6-2016541
  mplustatung: 'M+ 博物館：大同電鍋',
  // https://www.mirrormedia.mg/story/20180105bus010
  mirrortatung: '鏡週刊：大同電鍋',
  // https://online.bunka.go.jp/heritages/detail/429852
  bunkakama: '文化遺產線上：東芝自動式電鍋',
  // https://www.thenewslens.com/article/15677
  tnlwater: '關鍵評論網：台灣自來水史',
  // https://www.thepaper.cn/ (楊樹浦水廠)
  paperwater: '澎湃新聞：楊樹浦水廠',
  // https://city.gvm.com.tw/article/81755
  gvmflush: '《遠見》：日治時期的抽水馬桶',
  // https://toyokeizai.net/articles/-/54722?display=b
  toyoflush: '東洋經濟：馬桶的變遷',
  // https://www.library.city.nagoya.jp/img/reference/chosahoukoku_133.pdf
  nagoyaflush: '名古屋市圖書館：沖水廁所的普及',
  // https://blog.sciencemuseum.org.uk/a-flushing-story/
  smflush: '英國科學博物館：沖水馬桶的故事',
  // https://www.nationalarchives.gov.uk/explore-the-collection/explore-by-topic/business-finance-and-innovation/toilet-design/
  naflush: '英國國家檔案館：馬桶設計',
  // https://itotd.com/articles/4437/the-story-of-toilet-paper/
  itotdtp: 'Interesting Thing of the Day：衛生紙的故事',
  // https://www.colgate.com/en-us/oral-health/brushing-and-flossing/history-of-toothbrushes-and-toothpastes
  colgatebrush: '高露潔：牙刷與牙膏的歷史',
  // https://www.lion.co.jp/ja/company/history/timeline/
  lionhist: '獅王公司：年表',
  // https://sts.kahaku.go.jp/diversity/document/system/pdf/033.pdf
  kahakusoap: '日本國立科學博物館：肥皂技術史',
  // https://www.wul.waseda.ac.jp/kosho/bunko10/b10_8032_26
  wasedasoap: '早稻田大學圖書館：肥皂廣告',
  // https://the-shashi.com/tse/4452/decisions/founding-1887/
  shashikao: 'The社史：花王',
  // https://unric.org/es/la-historia-de-la-bolsa-de-plastico-desde-su-nacimiento-hasta-su-prohibicion/
  unricbag: '聯合國區域資訊中心：塑膠袋的歷史',
  // https://www.ons.gov.uk/ (General Lifestyle Survey)
  onsglf: '英國國家統計局：家庭生活調查',
  /* ---- light.ts ---- */
  // https://www.culture.taichung.gov.tw/media/819808/社區再造-番仔火點亮了永興社區.pdf
  tcmatch: '台中市文化局：番仔火',
  // https://openaccess.library.uitm.edu.my/Record/ndltd-TW-101NCNU0493001
  twmatchthesis: '暨南大學碩士論文：日治時期的火柴',
  // https://www.matchpro.org/Archives/2018/Match%20in%20Japan%207818.pdf
  matchjp: '美國火柴專業協會《Match in Japan》',
  // https://kanazawa-u.repo.nii.ac.jp/record/28159/files/060617sekizaki.pdf
  kanazawa: '金澤大學：清水誠與火柴',
  // https://schina-publication.hkust.edu.hk/sites/default/files/pubs/news-008.01.pdf
  hkustmatch: '香港科技大學華南研究中心：洋火',
  // https://www.nature.com/articles/119495a0
  naturewalker: '《Nature》1927 年：沃克與火柴',
  // https://www.tfd.metro.tokyo.lg.jp/learning/elib/qa/qa_36.html
  tfdmatch: '東京消防廳：火柴的歷史',
  // https://www.technologyreview.com/1999/09/01/236576/got-a-light/
  techreviewmatch: '《MIT Technology Review》：Got a Light?',
  // https://www.holts.com/clubhouse/node/742
  holtslighter: 'Holts：打火機的歷史',
  // https://www.lovetoknow.com/home/antiques-collectibles/antique-cigarette-lighters
  lovelighter: 'LoveToKnow：古董打火機',
  // https://www.iconeye.com/design/zippo-lighter
  iconzippo: '《Icon》雜誌：Zippo 打火機',
  // https://irtest.lib.nccu.edu.tw/retrieve/81663/011101.pdf
  nccuoil: '政治大學論文：煤油與花生油市場',
  // https://catalog.digitalarchives.tw/item/00/32/a3/02.html
  dalamp: '數位典藏：番仔油燈',
  // https://www.city.shinagawa.tokyo.jp/jigyo/06/historyhp/pdf/pub/kaisetsu/cs19l.pdf
  shinagawalight: '品川歷史館解說：照明',
  // https://keiho.repo.nii.ac.jp/record/1074/files/eco_45-01_03.pdf
  keiholamp: '敬和學園大學等紀要：石油燈的普及',
  // https://www.pref.tottori.lg.jp/265690.htm
  tottorilamp: '鳥取縣：煤油燈的時代',
  // https://epe.lac-bac.gc.ca/100/205/301/ic/cdc/london/lamps.html
  londonlamps: '加拿大圖書檔案館典藏：倫敦（安大略）的燈具',
  // https://www.thecanadianencyclopedia.ca/en/article/lighting
  canencylight: '《加拿大百科全書》：照明',
  // https://www.enecho.meti.go.jp/about/special/johoteikyo/history1meiji.html
  enechomeiji: '日本資源能源廳：明治時代的能源',
  // https://www.city.yokohama.lg.jp/nishi/shokai/kanko/spot/sozoroaruki/sozoro35.html
  yokohamagas: '橫濱市西區：煤氣事業發祥地',
  // https://finance.ifeng.com/a/20151121/14082632_0.shtml
  ifenggas: '鳳凰財經：上海煤氣史',
  // https://www.mh.sinica.edu.tw/MHDocument/PublicationDetail/PublicationDetail_1543.pdf
  sinicalight: '中央研究院近代史研究所：上海的照明',
  // https://www.pressreader.com/uk/the-critic-9yj3/20210801/281724092579934
  criticgas: '《The Critic》2021 年：煤氣燈',
  // https://www.goodreads.com/notes/30239834-the-pursuit-of-power/17279254-alex-teush/a163b9fb-0a95-4da8-b337-d83a3f4077a2
  pursuitpower: '埃文斯《追逐權力：歐洲 1815–1914》',
  // https://themefile.culture.tw/file/2019-03-06/89c7ff4f-5cb7-4a6e-8fae-64700fe34e63/4.%E6%96%B0%E5%BA%97%E6%BA%AA%E6%B0%B4%E5%8A%9B%E7%99%BC%E9%9B%BB%E8%A8%AD%E6%96%BD%E7%BE%A4.pdf
  xindianhydro: '文化部主題檔案：新店溪水力發電設施群',
  // https://www.tcmit.org/360virtual/archive-16/app/document/46.pdf
  tcmitlight: '東京都市大學典藏：照明的歷史',
  // https://resolve.cambridge.org/core/journals/journal-of-asian-studies/issue/065808E098E9B5A2A7EAA449E6422BCB
  jaslight: '《亞洲研究期刊》：日本的電氣化',
  // https://collection.sciencemuseumgroup.org.uk/objects/co8419519/ceiling-rose
  smgelec: '英國科學博物館群：天花板燈座',
  // https://moda.mdx.ac.uk/?p=8251
  modaelec: '密德薩斯大學家居博物館：家庭用電',
  // https://www.census.gov/about/history/stories/monthly/2026/september-2026.html
  edison1882: '美國人口普查局：珍珠街發電廠',
  // https://www.panasonic.com/jp/energy/company/history/energy01/cb_0001.html
  panabullet: 'Panasonic 能源：砲彈型電池燈',
  // https://www.cooperhewitt.org/2013/10/30/a-handheld-light
  cooperflash: '古柏惠特博物館：手持電燈',
  // https://energizer.com/?p=4116
  energizerflash: '勁量公司：手電筒的歷史',
  /* ---- media.ts ---- */
  // https://n.yam.com/Article/20190508761908
  yamphoto: '蕃薯藤：早期台灣攝影',
  // https://www.nownews.com/news/3367113
  nownewsphoto: 'NOWnews：林寫真館',
  // https://www.thenewslens.com/article/30283
  twthomson: '關鍵評論網：湯姆生的台灣照片',
  // https://www.city.nagasaki.lg.jp/site/kodomo/90275.html
  nagasakiphoto: '長崎市：上野彥馬與照片',
  // https://online.bunka.go.jp/db/heritages/detail/260429
  bunkaphoto: '文化遺產線上：銀版照相器材',
  // https://kotobank.jp/word/%E4%B8%8A%E9%87%8E%E5%BD%A6%E9%A6%AC-33935
  uenohikoma: 'Kotobank 百科：上野彥馬',
  // https://collections.vam.ac.uk/item/O1248826/daguerreotype-richard-beard/
  ukstudio: 'V&A 博物館：比爾德的銀版照片',
  // https://www.npg.org.uk/collections/search/person/mp06664
  npgbeard: '英國國家肖像館：比爾德',
  // https://landscape.uvm.edu/landscape_new/dating/black_and_white_photography/index.php
  uvmphoto: '佛蒙特大學：黑白照片的年代',
  // https://www.pbs.org/wgbh/amex/eastman/timeline
  pbseastman: 'PBS：伊士曼年表',
  // https://www.thenewslens.com/article/160597
  twfilm: '關鍵評論網：台灣電影放映的開始',
  // https://ir.lib.nycu.edu.tw/bitstream/11536/77398/1/550201.pdf
  twfilm2: '陽明交通大學論文：日治時期的電影院',
  // https://www.pref.tottori.lg.jp/secure/1251968/k1241_1.pdf
  jpfilm: '鳥取縣史料：活動寫真',
  // https://m.thepaper.cn/newsDetail_forward_13087945
  cnfilm: '澎湃新聞：中國電影放映的起點',
  // https://www.westminster.ac.uk/research/groups-and-centres/centre-for-law-society-and-popular-culture/projects/classified/the-old-cinema
  regentcinema: '西敏大學：攝政街老電影院',
  // https://entertainment.inquirer.net/?p=400315
  lumiere: '《Inquirer》：盧米埃兄弟',
  // https://sk.sagepub.com/ency/edvol/embed/consumerculture/chpt/cinema
  sagecinema: 'SAGE《消費文化百科全書》：電影',
  // https://www.mhlw.go.jp/content/12101000/001669964.pdf
  jptalkie2: '昭和館：昭和的電影',
  // https://www.moma.org/calendar/film/1524
  jptalkie: '紐約現代藝術博物館：日本的有聲電影',
  // https://ebsco.com/research-starters/history/jazz-singer-premieres-first-talkie
  talkie27: 'EBSCO：《爵士歌手》',
  // https://indyencyclopedia.org/?p=72875
  indytalkie: '《印第安納波利斯百科全書》：電影院',
  // https://webarchive.library.unt.edu/ (Library of Congress, History of the Cylinder Phonograph)
  locphono: '美國國會圖書館：圓筒留聲機史',
  // https://tdr.lib.ntu.edu.tw/handle/123456789/43732
  ntuphono: '台灣大學典藏：日治時期的留聲機',
  // https://www.eslite.com/ (留聲機時代：日治時期唱片工業發展史)
  eslitephono: '《留聲機時代》書介',
  // https://www.culture.ntpc.gov.tw/ (台北放送局板橋放送所修復及再利用案 計畫書)
  ntpcradio: '新北市文化局：台北放送局板橋放送所',
  // https://www.library.pref.chiba.lg.jp/reference/toshoseka/063radio100.pdf
  jpradio: '千葉縣立圖書館：廣播百年',
  // https://www.kosho.or.jp/special_topic/detail.php?topic_id=284
  kosho1925: '日本古書網：收音機的歷史',
  // https://www.sinoss.net/uploadfile/2010/1130/9579.pdf
  cnradio: '中國人文社會科學網：上海早期廣播',
  // https://londonmuseum.org.uk/collections/london-stories/history-of-the-bbc
  bbclondon: '倫敦博物館：BBC 的歷史',
  // https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/bbc
  bbcenc: 'Encyclopedia.com：BBC',
  // https://www.pbs.org/wgbh/aso/databank/entries/dt20ra.html
  kdka: 'PBS：廣播時代的開始',
  // https://ah.lib.nccu.edu.tw/handle/140.119/56792
  nccutv: '政治大學論文：台灣電視的開播',
  // https://gendai.media/articles/-/59568
  jptv: '現代新書：NHK 電視開播',
  // https://www.ourchinastory.com/zh/2357
  cntv58: '當代中國：第一家電視臺',
  // https://dp.la/exhibitions/radio-golden-age/radio-tv?item=712
  dplatv: '美國數位公共圖書館：電視的興起',
  // https://www.cambridge.org/core/product/identifier/CBO9780511619717A022/type/BOOK_PART
  ustvstat: '劍橋大學出版社：美國電視普及率',
  // https://blog.son-video.com/en/2024/03/a-history-of-sony-portable-hi-fi
  walkman: 'Son-Vidéo：Sony 隨身聽史',
  // https://scholars.lib.ntu.edu.tw/handle/123456789/79283
  ntucctv: '台灣大學典藏：錄影監視系統',
  // https://www.keishicho.metro.tokyo.lg.jp/kurashi/anzen/anshin/gaitocamera.html
  keishicho: '警視廳：街頭防犯攝影機',
  // https://eclass.uniwa.gr/ (Norris, McCahill & Wood, The Growth of CCTV)
  norriscctv: '諾里斯等《The Growth of CCTV》',
  /* ---- move.ts ---- */
  // https://tdr.lib.ntu.edu.tw/handle/123456789/91785
  twbike: '台灣大學典藏：日治時期的自轉車',
  // https://cycle-info.bpaj.or.jp/file_upload/100145/_main/100145_01.pdf
  jpbike: '自行車產業振興協會：日本自行車史',
  // https://www.library.city.aomori.aomori.jp/aomoricity_history/trivia/001-/049.pdf
  aomoribike: '青森市立圖書館：自行車的普及',
  // https://www.virtualshanghai.net/
  virtualshanghai: 'Virtual Shanghai：上海的腳踏車',
  // https://road.cc/feature/where-it-all-began-a-deep-dive-into-the-rover-safety-bicycle-the-first-commercially-successful-modern-bike-from-1885
  roadccrover: 'road.cc：羅孚安全腳踏車',
  // https://www.encyclopedia.com/sports-and-everyday-life/sports/sports/cycling
  encycling: 'Encyclopedia.com：自行車',
  // https://www.thehenryford.org/collections/explore/sets/detail/bicycles
  henryfordbike: '亨利福特博物館：自行車',
  // https://www.ktr.mlit.go.jp/yokohama/tokaido/02_tokaido/04_qa/index7/answer4.htm
  mlitrick: '國土交通省：人力車',
  // https://kotobank.jp/word/%E4%BA%BA%E5%8A%9B%E8%BB%8A-82711
  kotorick: 'Kotobank 百科：人力車',
  // https://tenki.jp/suppl/okuyuki/2017/04/22/21921.html
  tenkirick: 'tenki.jp：人力車的由來',
  // https://dcollection.lib.thu.edu.tw/wp-content/uploads/2024/12/02-%E9%A4%A8%E5%88%8A55%E6%9C%9F46-62%E5%91%A8%E5%BF%97%E4%BB%81.pdf
  twrail: '東海大學圖書館館刊：台灣鐵路',
  // https://www.taipeitimes.com/News/feat/archives/2016/08/14/2003653075
  ttrail: '《台北時報》2016 年：早期鐵路',
  // https://www.archives.go.jp/naj_news/15/pickup.html
  naojrail: '日本國立公文書館：鐵道開業',
  // https://www.open.edu/openlearn/science-maths-technology/engineering-technology/tay-bridge-disaster/content-section-2.3
  openrail: '英國空中大學：早期鐵路',
  // https://spartacus-educational.com/RAliverpool.htm
  spartrail: 'Spartacus Educational：利物浦與曼徹斯特鐵路',
  // https://www.encyclopedia.com/reference/encyclopedias-almanacs-transcripts-and-maps/baltimore-ohio-railroad
  borail: 'Encyclopedia.com：巴爾的摩與俄亥俄鐵路',
  // https://www.thenewslens.com/article/112850
  tnlfreeway: '關鍵評論網：中山高速公路',
  // https://www.c-nexco.co.jp/corporate/pressroom/news_release/3641.html
  nexcomeishin: 'NEXCO 中日本：名神高速公路',
  // https://tme.ncl.edu.tw/en/old-photographs/visual-feast/transportation/3406-the-car-rental-company’s-english-sign
  twcar: '國家圖書館台灣記憶：租車行的英文招牌',
  // https://gendai.media/articles/-/56493
  jptaxi: '現代新書：計程車之日',
  // https://www.thepaper.cn/newsDetail_forward_1690248
  thepapercar: '澎湃新聞：上海的汽車',
  // https://cms.historicengland.org.uk/images-books/publications/iha-buildings-infrastructure-motor-car/heag138-buildings-and-infrastructure-for-motor-car-iha
  heritagecar: '英格蘭遺產委員會：汽車的建築',
  // https://kuruma-news.jp/post/905614
  jptaxi2: '車新聞：日本最早的計程車',
  // https://blog.sciencemuseum.org.uk/the-surprisingly-old-story-of-londons-first-ever-electric-taxi/
  smtaxi: '英國科學博物館：倫敦第一批電動計程車',
  // https://london-taxi.co.uk/taxicab-history
  londontaxi: 'London Taxi：計程車歷史',
  // https://online.bunka.go.jp/heritages/detail/542658
  entaro: '文化遺產線上：圓太郎巴士',
  // https://www.londonmuseum.org.uk/collections/london-stories/london-buses-red-iconic-double-decked/
  londonbus: '倫敦博物館：倫敦巴士',
  // https://www.cna.com.tw/culture/article/20200424w002
  cnamrt: '中央社：台北捷運通車',
  // https://www.toshiseibi.metro.tokyo.lg.jp/keikaku_chousa_singikai/pdf/tokyotoshizukuri/2_05.pdf
  tokyometro27: '東京都都市整備局：東京的都市建設',
  // https://smtrc.jp/town-archives/city/ueno/p05.html
  smtrcmetro: '三井住友信託：上野的歷史',
  // https://eb.com/summary/subway
  ebsubway: '《大英百科全書》：地下鐵',
  // https://www.ndl.go.jp/kaleido/entry/5/2.html
  ndlair: '日本國會圖書館：航空產業的發展',
  // https://www.rafmuseum.org.uk/research/research-enquiries/history-of-aviation-timeline/british-civil-aviation/1919-2/
  rafair: '英國皇家空軍博物館：1919 年的民航',
  // https://blog.sciencemuseum.org.uk/ninety-years-of-commercial-flight/
  smair: '英國科學博物館：民航九十年',
  // https://www.iata.org/en/about/history/flying-100-years/firstairline-story
  iataair: '國際航空運輸協會：第一家航空公司',
  // https://www.pref.nagano.lg.jp/police/rekishi/shingomenkyo.html
  npahibiya: '長野縣警察：號誌燈的歷史',
  // https://gendai.media/articles/-/66395
  gendaisignal: '現代新書：交通號誌設置紀念日',
  // https://www.smithsonianmag.com/history/when-street-light-first-came-london-disaster-ensued-180970965/
  smithsignal: '《史密森尼雜誌》：倫敦第一座號誌',
  // https://itv.com/news/london/2018-12-10/150-years-since-the-worlds-first-traffic-light-in-london
  itvsignal: 'ITV：號誌燈 150 年',
  // https://stoneacre.co.uk/blog/the-history-of-traffic-lights
  stoneacre: 'Stoneacre：號誌燈的歷史',
  // https://cdn-www.expressandstar.mna.arcpublishing.com/news/nostalgia/2018/12/10/light-not-so-fantastic-150-years-of-traffic-signals
  expressstar: '《Express & Star》：伍爾弗漢普頓的號誌燈',
  // https://history.com/this-day-in-history/first-electric-traffic-signal-installed
  historysignal: 'History.com：第一座電動號誌',
  // https://news.u-car.com.tw/news/article/30791
  ucarmoto: 'U-CAR：台灣機車史',
  // https://www.ide.go.jp/library/Japanese/Publish/Reports/InterimReport/pdf/2004_01_05_03.pdf
  idemoto: '日本亞洲經濟研究所：台灣機車產業',
  // https://city.gvm.com.tw/article/129711
  gvmkikumoto: '《遠見》：菊元百貨',
  // https://www.city.chuo.lg.jp/a0052/bunkakankou/rekishi/kunibunkazai/030221.html
  chuomitsukoshi: '東京都中央區：三越日本橋本店',
  // https://www.otis.com/bs/ba/our-company/history
  otishist: '奧的斯公司：電梯史',
  // https://ebsco.com/research-starters/history/first-passenger-elevator
  ebscolift: 'EBSCO：第一座載客電梯',
  /* ---- town.ts ---- */
  // https://www.mistore.jp/shopping/event/nihombashi_e/dep120th_50
  mistore120: '三越：百貨公司宣言 120 周年',
  // https://loveexploring.com/gallerylist/338545/the-history-of-the-worlds-most-iconic-department-stores
  loveexplorestore: 'loveEXPLORING：百貨公司史',
  // https://fashion-history.maint.lovetoknow.com/fashion-clothing-industry/department-store
  lovetoknowstore: 'LoveToKnow：百貨公司',
  // https://www.foodnext.net/news/industry/paper/5470724785
  foodnext711: '食力：7-ELEVEN 在台灣',
  // https://www.taipeitimes.com/News/feat/archives/2018/02/04/2003687006/2
  taipeitimes711: '《台北時報》2018 年：統一超商',
  // https://www.nippon.com/ja/japan-data/h01982/
  jpconbini: 'nippon.com：便利商店五十年',
  // https://www.moneypost.jp/1124357/4/
  jpconbini2: 'Money Post：便利商店 24 小時營業',
  // https://www.ctbcholding.com/content/dam/twhoo/file/news/2025/20250323.pdf
  ctbccard: '中國信託金控：新聞稿',
  // https://www.saisoncard.co.jp/credictionary/card/article311.html
  saisoncard: 'Credictionary：日本的信用卡史',
  // https://home.barclays/archive-barclays/stories/Barclaycard
  barclaycard: '巴克萊檔案：Barclaycard',
  // https://finextra.com/newsarticle/29107/barclaycard-celebrates-50th-anniversary-of-the-uks-first-credit-card
  finextracard: 'Finextra：英國第一張信用卡',
  // https://www.creditkarma.com/credit-cards/i/credit-card-history
  karmacard: 'Credit Karma：信用卡的發明',
  // https://museum.ipsj.or.jp/en/heritage/AT-20P.html
  ipsjatm: '日本情報處理學會電腦博物館：AT-20P',
  // https://historicengland.org.uk/whats-new/news/enfield-bank-listed
  hebarclays: '英格蘭遺產委員會：恩菲爾德的銀行',
  // https://spectrum.ieee.org/atm-turns-40-in-us
  ieeeatm: 'IEEE Spectrum：美國 ATM 四十年',
  // https://supertaste.tvbs.com.tw/travel/350455
  tvbszoo: 'TVBS：圓山動物園',
  // https://cuhk.edu.hk/ics/21c/media/articles/c209-202401012.pdf
  cuhkzoo: '《二十一世紀》書評：《文明的野獸》',
  // https://gendai.media/articles/-/80236
  gendaizoo: '現代新書：上野動物園開園',
  // https://kotobank.jp/word/%E4%B8%8A%E9%87%8E%E5%8B%95%E7%89%A9%E5%9C%92
  kotozoo: 'Kotobank 百科：上野動物園',
  // https://www.londonmuseum.org.uk/collections/london-stories/little-history-london-zoo/
  londonmuseumzoo: '倫敦博物館：倫敦動物園小史',
  // https://www.smithsonianmag.com/history/the-strange-and-mysterious-history-of-the-ouija-board-5860627
  smithouija: '《史密森尼雜誌》：通靈板的歷史',
  // https://www.mentalfloss.com/history/tarot-mythology-surprising-origins-worlds-most-misunderstood-cards
  mftarot: 'Mental Floss：塔羅的由來',
  // https://www.vam.ac.uk/articles/tarot-cards
  vamtarot: 'V&A 博物館：塔羅牌',
  // https://psychicscience.org/cardhist
  psytarot: 'Psychic Science：紙牌占卜史',
  // https://www.countrylife.co.uk/lifestyle/sin-deceit-art-education-the-secret-history-of-playing-cards-explained
  countrylifecards: '《Country Life》：紙牌的歷史',
  // https://coolmathgames.com/blog/the-history-of-playing-cards
  coolmathcards: 'Coolmath Games：紙牌的歷史',
  // https://wopc.co.uk/japan
  wopcjapan: 'World of Playing Cards：日本的紙牌',
  // https://lammuseum.wfu.edu/?p=7822
  wfuhanafuda: '維克森林大學人類學博物館：花札',
  // https://wopc.co.uk/explore/manufacturer/nintendo-playing-cards-co
  wopcnintendo: 'World of Playing Cards：任天堂',
  // https://www.guinnessworldrecords.com/world-records/first-crossword-puzzle
  guinnesscross: '金氏世界紀錄：第一則填字遊戲',
  // https://www.mentalfloss.com/posts/solve-worlds-first-crossword-puzzle
  mfcross: 'Mental Floss：第一則填字遊戲',
  /* ---- wear.ts ---- */
  // https://encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/invention-spectacles
  encglasses: 'Encyclopedia.com：眼鏡的發明',
  // https://news.allabout.co.jp/articles/o/84232/
  jpglasses: 'All About：眼鏡傳入日本',
  // https://www.wul.waseda.ac.jp/kosho/bunko10/b10_8019_01
  wasedaglasses: '早稻田大學圖書館：江戶時代的眼鏡',
  // https://www.jpo.go.jp/system/trademark/gaiyo/chidan/shoukai/ichiran/7027928.html
  jpokasa: '日本特許廳：東京洋傘',
  // https://zatsuneta.com/archives/106111.html
  zatsukasa: '雜學網站：傘之日',
  // https://mejiro.repo.nii.ac.jp/record/667/files/KJ00009370259.pdf
  mejirodress: '目白大學紀要：女性洋裝的開始',
  // https://telemail.jp/shingaku/academics-research/lecture/g014862
  telemaildress: 'Telemail：摩登女郎與洋裝',
  // https://www.polyu.edu.hk/sft/-/media/department/sft/publication/shows-and-exhibitions/youth--beauty-brochure.pdf
  polyuqipao: '香港理工大學：旗袍展手冊',
  // https://journals.rudn.ru/world-history/article/view/1115
  rudnqipao: '《RUDN 世界史期刊》：上海女性的服裝',
  // https://lemelson.mit.edu/resources/whitcomb-judson
  lemelsonjudson: 'MIT 萊梅爾森計畫：賈德森',
  // https://www.hagley.org/node/2750
  hagleyzip: '哈格利博物館：拉鍊',
  // https://www.history.com/this-day-in-history/may-20/levi-strauss-and-jacob-davis-receive-patent-for-blue-jeans
  historyjeans: 'History.com：牛仔褲專利',
  // https://www.nippon.com/en/japan-topics/g02518/
  nipponjeans: 'nippon.com：國產牛仔褲六十年',
  // https://www.smithsonianmag.com/arts-culture/stocking-series-part-1-wartime-rationing-and-nylon-riots-25391066/
  smithnylon: '《史密森尼雜誌》：尼龍絲襪',
  // https://time.com/3553997/modern-bra-history-1914/
  timebra: '《TIME》：胸罩的專利',
  // https://lemelson.mit.edu/resources/mary-jacob
  lemelsonjacob: 'MIT 萊梅爾森計畫：瑪麗·雅各',
  // https://doughboy.org/national-lingerie-day-how-world-war-i-revolutionized-womens-underwear-and-popularized-the-modern-bra/
  doughboybra: 'Doughboy 基金會：戰爭與束腹',
  // https://www.strandmagazine.co.uk/single-post/2019/06/14/mary-quant-review-va
  strandquant: '《Strand》：V&A 瑪莉官展評',
  // https://seikowatches.com/no-en/special/110th/index
  seikolaurel: '精工：1913 年的 Laurel',
  // https://warhistoryonline.com/war-articles/world-war-one-made-wrist-watches-mainstream.html
  warhistorywatch: 'War History Online：手錶與第一次世界大戰',
  /* ---- 2026-12-24 補查：英國、歐洲大陸、中國 ---- */
  // https://www.phc.ox.ac.uk/blog/on-this-site-penicillin-a-historic-first
  oxfordpen: '牛津大學初級照護：盤尼西林的第一次',
  // https://www.roads.org.uk/articles/preston-bypass
  roadspreston: 'Roads.org.uk：普雷斯頓外環道',
  // https://www.irishtimes.com/news/autobahn-has-made-inroads-to-german-imagination-since-1932-1.533177
  irishautobahn: '《愛爾蘭時報》：1932 年的高速公路',
  // https://www.ourchinastory.com/zh/5276
  cnhujia: '當代中國：滬嘉高速',
  // https://www.prospectmagazine.co.uk/essays/51756/one-hundred-down
  prospectcross: '《Prospect》：填字遊戲一百年',
  // https://www.inpublishing.co.uk/articles/serious-business-puzzles-26022
  telegraphcross: 'InPublishing：報紙的謎題',
  // https://retrowow.co.uk/retro_collectibles/pens/ballpoint_pens.php
  retrowowpen: 'RetroWow：原子筆的故事',
  // https://www.officiallondontheatre.com/venue/piccadilly-theatre
  piccadillytalkie: '倫敦劇場官網：皮卡迪利戲院',
  // https://archive.spectator.co.uk/article/6th-october-1928/13/the-cinema
  spectatortalkie: '《旁觀者》1928 年 10 月 6 日影評',
  // https://assets.atlasobscura.com/articles/the-public-shaming-of-englands-first-umbrella-user
  atlasumbrella: 'Atlas Obscura：英國第一個撐傘的男人',
  // https://api.parliament.uk/historic-hansard/commons/1946/oct/21/nylon-stockings
  hansardnylon: '英國國會議事錄 1946 年 10 月：尼龍襪',
  // https://www.apple.com/newsroom/2007/09/18Apple-Chooses-O2-as-Exclusive-Carrier-for-iPhone-in-UK/
  iphoneuk: '蘋果公司：iPhone 英國上市公告',
  // https://collection.sciencemuseumgroup.org.uk/objects/co8406729/no-1-brownie-box-camera
  brownieuk: '英國科學博物館：布朗尼相機',
  // https://blog.scienceandmediamuseum.org.uk/a-z-photography-collection-b-is-for-brownie/
  brownieblog: '英國國立科學與媒體博物館：布朗尼',
  // https://elevatorworld.com/?p=54838
  elevatorworlduk: '《Elevator World》：載客電梯的頭十年',
  // https://londonremembers.com/subjects/europe-s-first-recording-studio-gramophone-company
  londonrecords: 'London Remembers：留聲機公司',
  // https://www.cbsnews.com/news/almanac-the-vacuum-cleaner
  cbsvacuum: 'CBS 新聞：吸塵器',
  // https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/hubert-cecil-booth
  cencvacuum: 'Encyclopedia.com：布斯',
  // https://www.revzilla.com/common-tread/1901-prototype-of-the-first-triumph-motorcycle-unearthed
  triumph1901: 'RevZilla：凱旋 1901 年的原型車',
  // https://api.parliament.uk/historic-hansard/written-answers/1995/feb/01/household-commodities
  hansardvcr: '英國國會議事錄 1995 年 2 月：家庭用品',
  // https://www.statista.com/statistics/289155/household-microwave-penetration-in-the-uk
  statistamicro: 'Statista（英國國家統計局資料）：微波爐',
  // https://group.mercedes-benz.com/company/tradition/company-history/1885-1886.html
  benz1886: '賓士公司：1885～1886 年',
  // https://orbilu.uni.lu/handle/10993/50613
  unilurail: '盧森堡大學：大區域的鐵路發展',
  // https://www.jiemian.com/article/2074353.html
  jiemianrail: '界面新聞：五座鐵道博物館',
  // https://www.thepaper.cn/newsDetail_forward_3103823
  thepapertangxu: '澎湃新聞：唐胥鐵路',
  // https://www.berlin.de/sen/uvk/presse/pressemitteilungen/2024/pressemitteilung.1512202.php
  berlinampel: '柏林市政府：紅綠燈一百年',
  // https://www.deutschlandmuseum.de/en/history/calendar/1924-12-15-traffic-lights/
  dmampel: '德國博物館（Deutschlandmuseum）：紅綠燈',
  // https://www.srf.ch/kultur/gesellschaft-religion/1923-als-radio-in-deutschland-brandneu-war
  srfradio: '瑞士廣播電視：1923 年的德國廣播',
  // https://www.bpb.de/themen/medien-journalismus/deutsche-fernsehgeschichte-in-ost-und-west/246194/entwicklung-zum-massenmedium/
  bpbtv: '德國聯邦公民教育中心：電視的普及',
  // https://www.planet-wissen.de/kultur/medien/fernsehgeschichte_in_deutschland
  planettv: 'Planet Wissen：德國電視史',
  // https://www.sz.gov.cn/szstory/202301/content/post_10368004.html
  szmcd: '深圳市政府：深圳故事，麥當勞',
  // https://finance.sina.cn/2025-08-06/detail-infkacvn8220141.d.html
  sinasubway: '新浪財經：北京地鐵的歷史',
  // https://www.bjnews.com.cn/detail/1754487437129262.html
  bjnewssubway: '《新京報》：北京地鐵的歷史',
  // https://www.thepaper.cn/newsDetail_forward_1727409
  thepaperdept: '澎湃新聞：上海的百貨公司',
  // https://tech.ifeng.com/c/89a2Gz7QJmp
  ifengatm: '鳳凰網科技：第一臺自動櫃員機',
  // https://www.boc.cn/en/aboutboc/ab5/200811/t20081119_1602016.html
  bocatm: '中國銀行：長城卡',
  // https://govt.chinadaily.com.cn/s/201812/25/WS5c21e535498eb4f01ff252fe/milestone-events.html
  chinadailynet: '《中國日報》：互聯網大事記',
  // https://www.sohu.com/a/48866922_119586
  sohunet: '搜狐：中國互聯網二十年大事記',
  // https://www.huxiu.com/article/258493.html
  huxiucoke: '虎嗅：可樂在中國',
  // https://www.toutiao.com/zixun/7517108304233924642/
  toutiaocoke: '今日頭條：可口可樂重返中國',
  // https://www.news.cn/politics/20260110/bd303db13ae0407397918a598b5d26c5/c.html
  xinhua110: '新華網：第一通 110',
  // https://www.yicai.com/news/2301039.html
  yicaibeer: '第一財經：哈爾濱啤酒',
  // https://www.jiemian.com/article/2588113.html
  jiemianmsg: '界面新聞：味精在中國',
  // https://rex.libraries.wsu.edu/esploro/outputs/doctoral/BUILDING-A-SMOKING-SOCIETY-CULTURE-AND/99900581516601842
  wsucig: '華盛頓州立大學論文：中國的紙菸',
  // https://bg.qianzhan.com/trends/detail/506/201015-a8bda3ed.html
  qianzhannoodle: '前瞻產業研究院：泡麵',
  // https://www.36kr.com/p/1725162815489
  kr36noodle: '36 氪：泡麵',
  // https://journals.sagepub.com/doi/reader/10.1177/0097700419847646
  asenfinger: 'Asen：近代中國的指紋與警察（《Modern China》2020）',
  /* ---- 全世界最早 ---- */
  // https://spectrum.ieee.org/a-history-of-the-microwave-oven
  ieeemicro: '《IEEE Spectrum》：微波爐的歷史',
  // https://www.npr.org/sections/thesalt/2017/09/04/546734768/3-2-1-beeeep-your-microwaves-50th-anniversary-is-ready
  nprmicro: 'NPR：微波爐五十年',
  // https://ethw.org/Walter_Bruch
  ethwbruch: '工程與技術史網：Walter Bruch',
  // https://www.t13.cl/noticia/tendencias/bbc/el-invento-para-observar-el-arma-de-venganza-de-los-nazis-que-origino-la-tecnologia-del-gran-hermano
  t13cctv: 'BBC（T13 轉載）：監視器的起源',
  // https://hackaday.com/2016/09/05/retrotechtacular-home-video-recording
  hackadayvcr: 'Hackaday：家用錄影的歷史',
  // https://www.si.edu/object/nmah_1325627
  sialtair: '史密森尼學會：Altair 8800',
  // https://www.computerhistory.org/collections/catalog/X58.82/
  chmaltair: '電腦歷史博物館：Altair 8800',
  // https://diswww.mit.edu/charon/nanog/172884
  mitworld: 'The World 創辦人的說明（NANOG 郵件列表，2014）',
  // https://www.thehenryford.org/collections/explore/artifact/280860
  henrythor: '亨利福特博物館：Thor 洗衣機',
  // https://www.ashrae.org/about/mission-and-vision/ashrae-industry-history/domelre-first-electric-refrigerator
  ashraefridge: '美國冷凍空調學會：DOMELRE 電冰箱',
  // https://snaccooperative.org/vocab_administrator/resources/6396661
  snacfridge: 'Frigidaire 歷史檔案 1913–1980',
  // https://www.carrier.com/commercial/en/tw/about/history/
  carrierhist: '開利公司：歷史',
  // https://asme.org/topics-resources/content/quiz-air-movers
  asmefan: '美國機械工程師學會：電風扇',
  // https://www.csmonitor.com/1986/0626/efan.html
  csmfan: '《基督科學箴言報》：電風扇',
  // https://www.catawiki.com/stories/5843-a-short-history-of-the-first-motorcycle-ride
  catawikimoto: 'Catawiki：第一輛機車',
  // https://www.thevintagenews.com/2016/03/20/first-motorcycle-built-1885-called-reitwagen-riding-car/
  vintagemoto: 'The Vintage News：1885 年的第一輛機車',
  // https://www.bmj.com/content/327/7417/719
  bmjpager: '《英國醫學期刊》：呼叫器是誰發明的',
  // https://www.encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/invention-sewing-machine
  encsewing: 'Encyclopedia.com：縫紉機的發明',
  // https://www.computerhistory.org/collections/catalog/XD209.80A-C
  chmanita: '電腦歷史博物館：ANITA 計算機',
  // https://www.si.edu/object/nmah_415986
  simp18: '史密森尼學會：MP18',
  // https://www.pressreader.com/uk/iron-cross/20200930/283059827099402
  ironcrossmp18: '《Iron Cross》：戰壕清掃者',
  // https://pbssocal.org/food-living/the-real-mcdonalds-the-san-bernardino-origins-of-a-fast-food-empire
  pbsmcd: 'PBS SoCal：麥當勞的起點',
};
