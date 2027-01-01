/* TEMPT PT — 회원·강사 일정 연동 + 근거 기반 운동·영양 관리
   데이터 원칙: 회원/신체/운동 기록은 한 곳에만 저장하고, 모든 탭은 같은 저장소에서 파생값을 계산한다. */
const { useState, useMemo, useContext, createContext, useEffect, useRef } = React;

/* ───────── 근거 문헌 ───────── */
const REFS = {
  tanaka: "Tanaka H, Monahan KD, Seals DR. Age-predicted maximal heart rate revisited. J Am Coll Cardiol. 2001;37(1):153-156.",
  gellish: "Gellish RL, et al. Longitudinal modeling of the relationship between age and maximal heart rate. Med Sci Sports Exerc. 2007;39(5):822-829.",
  fox: "Fox SM, Naughton JP, Haskell WL. Physical activity and the prevention of coronary heart disease. Ann Clin Res. 1971;3(6):404-432.",
  karvonen: "Karvonen MJ, Kentala E, Mustala O. The effects of training on heart rate: a longitudinal study. Ann Med Exp Biol Fenn. 1957;35(3):307-315.",
  seiler: "Seiler S. What is best practice for training intensity and duration distribution in endurance athletes? Int J Sports Physiol Perform. 2010;5(3):276-291.",
  who: "Bull FC, et al. WHO 2020 guidelines on physical activity and sedentary behaviour. Br J Sports Med. 2020;54(24):1451-1462.",
  donnelly: "Donnelly JE, et al. ACSM Position Stand: Appropriate physical activity intervention strategies for weight loss and prevention of weight regain. Med Sci Sports Exerc. 2009;41(2):459-471.",
  wilson: "Wilson JM, et al. Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. J Strength Cond Res. 2012;26(8):2293-2307.",
  mifflin: "Mifflin MD, St Jeor ST, et al. A new predictive equation for resting energy expenditure in healthy individuals. Am J Clin Nutr. 1990;51(2):241-247.",
  katch: "McArdle WD, Katch FI, Katch VL. Exercise Physiology: Nutrition, Energy, and Human Performance (Katch-McArdle 공식, BMR = 370 + 21.6 × 제지방량).",
  helms: "Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. J Int Soc Sports Nutr. 2014;11:20.",
  morton: "Morton RW, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength. Br J Sports Med. 2018;52(6):376-384.",
  jager: "Jäger R, et al. ISSN Position Stand: protein and exercise. J Int Soc Sports Nutr. 2017;14:20.",
  iraki: "Iraki J, Fitschen P, Espinar S, Helms E. Nutrition recommendations for bodybuilders in the off-season: a narrative review. Sports. 2019;7(7):154.",
  garthe: "Garthe I, et al. Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes. Int J Sport Nutr Exerc Metab. 2011;21(2):97-104.",
  redS: "Mountjoy M, et al. IOC consensus statement on relative energy deficiency in sport (RED-S): 2018 update. Br J Sports Med. 2018;52(11):687-697.",
  ace: "American Council on Exercise (ACE). 성별 체지방률 분류표 (필수지방·운동선수·피트니스·평균·비만).",
  paoli: "Paoli A, Rubini A, Volek JS, Grimaldi KA. Beyond weight loss: a review of the therapeutic uses of very-low-carbohydrate (ketogenic) diets. Eur J Clin Nutr. 2013;67(8):789-796.",
  westman: "Westman EC, et al. Low-carbohydrate nutrition and metabolism. Am J Clin Nutr. 2007;86(2):276-284.",
  aragon: "Aragon AA, et al. ISSN position stand: diets and body composition. J Int Soc Sports Nutr. 2017;14:16.",
  lennerz: "Lennerz BS, et al. Behavioral characteristics and self-reported health status among 2029 adults consuming a \"carnivore diet\". Curr Dev Nutr. 2021;5(12):nzab133.",
  bilsborough: "Bilsborough S, Mann N. A review of issues of dietary protein intake in humans. Int J Sport Nutr Exerc Metab. 2006;16(2):129-152.",
  kouri: "Kouri EM, et al. Fat-free mass index in users and nonusers of anabolic-androgenic steroids. Clin J Sport Med. 1995;5(4):223-228.",
  epley: "Epley B. Poundage Chart. Boyd Epley Workout. Lincoln, NE; 1985. (1RM = w × (1 + r/30))",
  brzycki: "Brzycki M. Strength testing: predicting a one-rep max from reps-to-fatigue. J Phys Educ Recreat Dance. 1993;64(1):88-90.",
  lombardi: "Lombardi VP. Beginning Weight Training. Dubuque, IA: W.C. Brown; 1989. (1RM = w × r^0.10)",
  lesuer: "LeSuer DA, et al. The accuracy of prediction equations for estimating 1-RM performance in the bench press, squat, and deadlift. J Strength Cond Res. 1997;11(4):211-213.",
  reynolds: "Reynolds JM, Gordon TJ, Robergs RA. Prediction of one repetition maximum strength from multiple repetition maximum testing and anthropometry. J Strength Cond Res. 2006;20(3):584-592.",
  zourdos: "Zourdos MC, et al. Novel resistance training-specific RPE scale measuring repetitions in reserve. J Strength Cond Res. 2016;30(1):267-275.",
  helmsRIR: "Helms ER, et al. Application of the repetitions in reserve-based rating of perceived exertion scale for resistance training. Strength Cond J. 2016;38(4):42-49.",
  schoenVol: "Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between weekly resistance training volume and increases in muscle mass. J Sports Sci. 2017;35(11):1073-1082.",
  schoenFreq: "Schoenfeld BJ, Ogborn D, Krieger JW. Effects of resistance training frequency on measures of muscle hypertrophy. Sports Med. 2016;46(11):1689-1697.",
  schoenLoad: "Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. Strength and hypertrophy adaptations between low- vs. high-load resistance training. J Strength Cond Res. 2017;31(12):3508-3523.",
  schoenRest: "Schoenfeld BJ, et al. Longer interset rest periods enhance muscle strength and hypertrophy in resistance-trained men. J Strength Cond Res. 2016;30(7):1805-1812.",
  acsm: "ACSM. Progression models in resistance training for healthy adults. Med Sci Sports Exerc. 2009;41(3):687-708.",
  macdougall: "MacDougall JD, et al. The time course for elevated muscle protein synthesis following heavy resistance exercise. Can J Appl Physiol. 1995;20(4):480-486.",
};

/* ───────── 도메인 상수 ───────── */
const MUSCLES = {
  chest: { name: "가슴", size: "L" }, back: { name: "등", size: "L" }, shoulders: { name: "어깨", size: "M" },
  biceps: { name: "이두", size: "S" }, triceps: { name: "삼두", size: "S" }, forearms: { name: "전완", size: "S", aux: true }, quads: { name: "대퇴사두", size: "L" },
  hamstrings: { name: "햄스트링", size: "L" }, adductors: { name: "내전근", size: "L", aux: true }, glutes: { name: "둔근", size: "L" }, calves: { name: "종아리", size: "S" },
  abs: { name: "복근", size: "S" },
};
// aux: 다른 운동에서 늘 같이 쓰는 부위라 홈의 "10세트 미만" 안내에서는 뺌
const BASE_RECOVERY_H = { L: 72, M: 60, S: 48 };
const EQUIPMENT = ["바벨", "덤벨", "플레이트", "케틀벨", "클럽벨", "머신", "케이블", "맨몸", "밴드", "기타"];
// 운동 종류: 헬스 / 필라테스 (도구 목록이 다름)
const CATS = [["gym", "헬스"], ["pilates", "필라테스"]];
const PILATES_EQ = ["체어", "바렐", "리포머", "캐딜락", "매트", "소도구"];
// 유산소 종목 (헬스·필라테스처럼 고르기). 목록에 없으면 직접 입력
const CARDIO_TYPES = ["달리기", "걷기", "경보 (빠르게 걷기)", "인클라인 걷기", "계단 오르기", "스텝밀", "자전거", "실내 사이클", "줄넘기", "로잉머신", "일립티컬", "수영", "등산"];
const FAV_MAX = 5;
const eqFor = (cat) => (cat === "pilates" ? PILATES_EQ : EQUIPMENT);
// 도감에서 옮긴 헬스 운동: [id, 이름, 주 부위, 보조 부위, 도구, 설명]. 이미 있는 14개와 유산소 6개는 뺌. schema.sql에도 같은 줄이 있음
const CATALOG = [
  ["g002", "덤벨 벤치프레스", ["chest"], ["triceps", "shoulders"], "덤벨"],
  ["g003", "인클라인 바벨 벤치프레스", ["chest"], ["shoulders", "triceps"], "바벨"],
  ["g005", "디클라인 바벨 벤치프레스", ["chest"], ["triceps", "shoulders"], "바벨"],
  ["g006", "디클라인 덤벨 벤치프레스", ["chest"], ["triceps", "shoulders"], "덤벨"],
  ["g007", "스미스 머신 벤치프레스", ["chest"], ["triceps", "shoulders"], "머신"],
  ["g008", "머신 체스트 프레스", ["chest"], ["triceps", "shoulders"], "머신"],
  ["g009", "인클라인 머신 체스트 프레스", ["chest"], ["shoulders", "triceps"], "머신"],
  ["g010", "펙덱 플라이", ["chest"], ["shoulders"], "머신"],
  ["g011", "덤벨 플라이", ["chest"], ["shoulders"], "덤벨"],
  ["g012", "인클라인 덤벨 플라이", ["chest"], ["shoulders"], "덤벨"],
  ["g013", "하이 케이블 플라이", ["chest"], ["shoulders"], "케이블"],
  ["g014", "미드 케이블 플라이", ["chest"], ["shoulders"], "케이블"],
  ["g015", "로우 케이블 플라이", ["chest"], ["shoulders"], "케이블"],
  ["g016", "원 암 케이블 플라이", ["chest"], ["shoulders"], "케이블"],
  ["g017", "푸시업", ["chest"], ["triceps", "shoulders"], "맨몸"],
  ["g018", "인클라인 푸시업", ["chest"], ["triceps", "shoulders"], "맨몸"],
  ["g019", "디클라인 푸시업", ["chest"], ["shoulders", "triceps"], "맨몸"],
  ["g020", "다이아몬드 푸시업", ["chest"], ["triceps", "shoulders"], "맨몸"],
  ["g021", "와이드 푸시업", ["chest"], ["shoulders", "triceps"], "맨몸"],
  ["g023", "덤벨 풀오버", ["chest"], ["back"], "덤벨"],
  ["g024", "케이블 풀오버", ["chest"], ["back"], "케이블"],
  ["g025", "플로어 프레스", ["chest"], ["triceps", "shoulders"], "바벨"],
  ["g026", "밴드 체스트 프레스", ["chest"], ["shoulders", "triceps"], "밴드"],
  ["g027", "클로즈 그립 벤치프레스", ["chest"], ["triceps", "shoulders"], "바벨"],
  ["g028", "원 암 덤벨 벤치프레스", ["chest"], ["triceps", "shoulders"], "덤벨"],
  ["g029", "덤벨 트위스트 프레스", ["chest"], ["triceps", "shoulders"], "덤벨"],
  ["g030", "플라이오 푸시업", ["chest"], ["triceps", "shoulders"], "맨몸"],
  ["g031", "랫 풀다운 (와이드 그립)", ["back"], ["biceps"], "머신"],
  ["g032", "랫 풀다운 (언더그립 내로우)", ["back"], ["biceps"], "머신"],
  ["g033", "랫 풀다운 (뉴트럴 그립)", ["back"], ["biceps"], "머신"],
  ["g034", "원 암 랫 풀다운", ["back"], ["biceps"], "케이블"],
  ["g036", "친업", ["back"], ["biceps"], "맨몸"],
  ["g037", "뉴트럴 그립 풀업", ["back"], ["biceps"], "맨몸"],
  ["g038", "어시스트 풀업 머신", ["back"], ["biceps"], "머신"],
  ["g039", "네거티브 풀업", ["back"], ["biceps"], "맨몸"],
  ["g040", "인버티드 로우", ["back"], ["biceps"], "맨몸"],
  ["g042", "펜들레이 로우", ["back"], ["biceps"], "바벨"],
  ["g043", "원 암 덤벨 로우", ["back"], ["biceps"], "덤벨"],
  ["g044", "덤벨 벤트오버 로우", ["back"], ["biceps"], "덤벨"],
  ["g045", "시티드 케이블 로우", ["back"], ["biceps"], "케이블"],
  ["g046", "와이드 그립 시티드 로우", ["back"], ["biceps"], "케이블"],
  ["g047", "체스트 서포티드 로우 머신", ["back"], ["biceps"], "머신"],
  ["g048", "T바 로우", ["back"], ["biceps"], "바벨"],
  ["g049", "랜드마인 원 암 로우", ["back"], ["biceps"], "바벨"],
  ["g050", "스트레이트 암 풀다운", ["back"], [], "케이블"],
  ["g051", "케이블 풀오버 (등 버전)", ["back"], [], "케이블"],
  ["g052", "페이스 풀", ["shoulders"], ["back"], "케이블"],
  ["g053", "바벨 슈러그", ["back"], [], "바벨"],
  ["g054", "덤벨 슈러그", ["back"], [], "덤벨"],
  ["g055", "머신 슈러그", ["back"], [], "머신"],
  ["g056", "백 익스텐션 (로만 체어)", ["back"], ["glutes"], "맨몸"],
  ["g057", "굿모닝", ["back"], ["glutes"], "바벨"],
  ["g058", "원 암 케이블 풀다운 (하프 니링)", ["back"], ["biceps"], "케이블"],
  ["g059", "인클라인 덤벨 로우", ["back"], ["biceps"], "덤벨"],
  ["g060", "밴드 시티드 로우", ["back"], ["biceps"], "밴드"],
  ["g061", "스캐퓰러 풀업", ["back"], [], "맨몸"],
  ["g062", "파머스 워크", ["back"], ["forearms"], "덤벨"],
  ["g064", "시티드 바벨 숄더 프레스", ["shoulders"], ["triceps"], "바벨"],
  ["g065", "시티드 덤벨 숄더 프레스", ["shoulders"], ["triceps"], "덤벨"],
  ["g066", "스탠딩 덤벨 숄더 프레스", ["shoulders"], ["triceps"], "덤벨"],
  ["g067", "머신 숄더 프레스", ["shoulders"], ["triceps"], "머신"],
  ["g068", "아놀드 프레스", ["shoulders"], ["triceps"], "덤벨"],
  ["g069", "랜드마인 프레스", ["shoulders"], ["triceps"], "바벨"],
  ["g071", "케이블 사이드 레터럴 레이즈", ["shoulders"], [], "케이블"],
  ["g072", "머신 사이드 레터럴 레이즈", ["shoulders"], ["back"], "머신"],
  ["g073", "인클라인 원암 사이드 레터럴 레이즈", ["shoulders"], [], "덤벨"],
  ["g074", "덤벨 프런트 레이즈", ["shoulders"], [], "덤벨"],
  ["g075", "플레이트 프런트 레이즈", ["shoulders"], [], "플레이트"],
  ["g076", "케이블 프런트 레이즈", ["shoulders"], [], "케이블"],
  ["g077", "벤트오버 덤벨 리어 델트 레이즈", ["shoulders"], ["back"], "덤벨"],
  ["g078", "리버스 펙덱 플라이", ["shoulders"], ["back"], "머신"],
  ["g079", "케이블 리어 델트 플라이", ["shoulders"], ["back"], "케이블"],
  ["g080", "바벨 업라이트 로우", ["shoulders"], ["back"], "바벨"],
  ["g081", "덤벨 업라이트 로우", ["shoulders"], ["back"], "덤벨"],
  ["g082", "케이블 페이스 풀 (어깨 편)", ["shoulders"], [], "케이블"],
  ["g083", "핸드스탠드 푸시업", ["shoulders"], ["triceps"], "맨몸"],
  ["g084", "밴드 익스터널 로테이션", ["shoulders"], [], "밴드"],
  ["g085", "사이드 라잉 덤벨 익스터널 로테이션", ["shoulders"], [], "덤벨"],
  ["g086", "케이블 인터널 로테이션", ["shoulders"], ["chest"], "케이블"],
  ["g087", "덤벨 암 서클", ["shoulders"], [], "덤벨"],
  ["g088", "하이 케이블 리어 델트 풀", ["shoulders"], ["back"], "케이블"],
  ["g090", "EZ바 컬", ["biceps"], [], "바벨"],
  ["g091", "덤벨 얼터네이트 컬", ["biceps"], [], "덤벨"],
  ["g092", "해머 컬", ["biceps"], ["forearms"], "덤벨"],
  ["g093", "인클라인 덤벨 컬", ["biceps"], [], "덤벨"],
  ["g094", "프리처 컬", ["biceps"], [], "바벨"],
  ["g095", "컨센트레이션 컬", ["biceps"], [], "덤벨"],
  ["g096", "케이블 컬", ["biceps"], [], "케이블"],
  ["g097", "하이 케이블 더블 바이셉스 컬", ["biceps"], [], "케이블"],
  ["g098", "스파이더 컬", ["biceps"], [], "덤벨"],
  ["g099", "리버스 컬", ["forearms"], ["biceps"], "바벨"],
  ["g100", "조트맨 컬", ["biceps"], ["forearms"], "덤벨"],
  ["g101", "머신 컬", ["biceps"], [], "머신"],
  ["g102", "밴드 컬", ["biceps"], [], "밴드"],
  ["g103", "원암 프리처 컬", ["biceps"], [], "덤벨"],
  ["g104", "드래그 컬", ["biceps"], [], "바벨"],
  ["g105", "케이블 로프 푸시다운", ["triceps"], [], "케이블"],
  ["g106", "케이블 스트레이트바 푸시다운", ["triceps"], [], "케이블"],
  ["g107", "케이블 V바 푸시다운", ["triceps"], [], "케이블"],
  ["g108", "케이블 오버헤드 트라이셉스 익스텐션", ["triceps"], [], "케이블"],
  ["g109", "프렌치 프레스", ["triceps"], [], "바벨"],
  ["g110", "덤벨 오버헤드 익스텐션", ["triceps"], [], "덤벨"],
  ["g111", "원암 덤벨 오버헤드 익스텐션", ["triceps"], [], "덤벨"],
  ["g112", "덤벨 킥백", ["triceps"], [], "덤벨"],
  ["g113", "케이블 킥백 (삼두)", ["triceps"], [], "케이블"],
  ["g114", "딥스 (삼두 버전)", ["triceps"], ["chest", "shoulders"], "맨몸"],
  ["g115", "벤치 딥스", ["triceps"], ["chest", "shoulders"], "맨몸"],
  ["g116", "JM 프레스", ["triceps"], ["chest"], "바벨"],
  ["g117", "라잉 트라이셉스 익스텐션", ["triceps"], [], "바벨"],
  ["g118", "머신 트라이셉스 푸시다운", ["triceps"], [], "머신"],
  ["g119", "다이아몬드 푸시업 (삼두 버전)", ["triceps"], ["chest"], "맨몸"],
  ["g120", "밴드 트라이셉스 푸시다운", ["triceps"], [], "밴드"],
  ["g122", "프론트 스쿼트", ["quads"], ["glutes"], "바벨"],
  ["g123", "고블릿 스쿼트", ["quads"], ["glutes"], "덤벨"],
  ["g124", "스미스 머신 스쿼트", ["quads"], ["glutes"], "머신"],
  ["g125", "핵 스쿼트 머신", ["quads"], ["glutes"], "머신"],
  ["g127", "내로우 레그 프레스", ["quads"], ["glutes"], "머신"],
  ["g128", "원레그 레그 프레스", ["quads"], ["glutes"], "머신"],
  ["g129", "레그 익스텐션", ["quads"], [], "머신"],
  ["g130", "원레그 레그 익스텐션", ["quads"], [], "머신"],
  ["g131", "제자리 런지", ["quads"], ["glutes"], "덤벨"],
  ["g132", "워킹 런지", ["quads"], ["glutes"], "덤벨"],
  ["g133", "리버스 런지", ["quads"], ["glutes"], "덤벨"],
  ["g134", "불가리안 스플릿 스쿼트", ["quads"], ["glutes"], "덤벨"],
  ["g135", "스텝업", ["quads"], ["glutes"], "덤벨"],
  ["g136", "사이드 런지", ["quads"], ["glutes"], "덤벨"],
  ["g137", "코사크 스쿼트", ["quads"], ["glutes"], "맨몸"],
  ["g138", "시시 스쿼트", ["quads"], ["abs"], "맨몸"],
  ["g139", "피스톨 스쿼트", ["quads"], ["glutes"], "맨몸"],
  ["g140", "맨몸 스쿼트", ["quads"], ["glutes"], "맨몸"],
  ["g141", "월 싯", ["quads"], ["glutes"], "맨몸"],
  ["g142", "박스 점프", ["quads"], ["glutes"], "맨몸"],
  ["g143", "바벨 박스 스쿼트", ["quads"], ["glutes"], "바벨"],
  ["g144", "포즈 스쿼트", ["quads"], ["glutes"], "바벨"],
  ["g145", "세이프티 바 스쿼트", ["quads"], ["glutes"], "바벨"],
  ["g146", "랜드마인 스쿼트", ["quads"], ["glutes"], "바벨"],
  ["g147", "밴드 스쿼트", ["quads"], ["glutes"], "밴드"],
  ["g148", "스모 스쿼트", ["quads"], ["adductors", "glutes"], "덤벨"],
  ["g151", "스모 데드리프트", ["glutes"], ["adductors", "quads", "back"], "바벨"],
  ["g152", "싱글 레그 루마니안 데드리프트", ["hamstrings"], ["glutes", "back"], "덤벨"],
  ["g153", "덤벨 루마니안 데드리프트", ["hamstrings"], ["glutes", "back"], "덤벨"],
  ["g154", "트랩바 데드리프트", ["glutes"], ["quads", "back"], "바벨"],
  ["g156", "힙 쓰러스트 머신", ["glutes"], ["hamstrings"], "머신"],
  ["g157", "싱글 레그 힙 쓰러스트", ["glutes"], ["hamstrings"], "맨몸"],
  ["g158", "글루트 브릿지", ["glutes"], ["hamstrings"], "맨몸"],
  ["g159", "라잉 레그 컬", ["hamstrings"], ["calves"], "머신"],
  ["g160", "시티드 레그 컬", ["hamstrings"], ["calves"], "머신"],
  ["g161", "스탠딩 싱글 레그 컬", ["hamstrings"], ["calves"], "머신"],
  ["g162", "노르딕 햄스트링 컬", ["hamstrings"], ["glutes"], "맨몸"],
  ["g163", "굿모닝 (햄스트링·엉덩이)", ["hamstrings"], ["glutes"], "바벨"],
  ["g164", "머신 힙 익스텐션", ["glutes"], ["hamstrings"], "머신"],
  ["g165", "케이블 킥백 (둔근)", ["glutes"], ["hamstrings"], "케이블"],
  ["g166", "머신 힙 어브덕션", ["glutes"], [], "머신"],
  ["g167", "머신 힙 어덕션", ["adductors"], [], "머신"],
  ["g168", "밴드 클램셸", ["glutes"], [], "밴드"],
  ["g169", "밴드 사이드 워크", ["glutes"], [], "밴드"],
  ["g170", "케이블 데드리프트", ["glutes"], ["hamstrings"], "케이블"],
  ["g171", "백 익스텐션 (엉덩이·햄스트링)", ["glutes"], ["hamstrings"], "맨몸"],
  ["g172", "리버스 하이퍼익스텐션", ["glutes"], ["hamstrings"], "머신"],
  ["g173", "버드 독", ["glutes"], ["back"], "맨몸"],
  ["g174", "싱글 레그 글루트 브릿지", ["glutes"], ["hamstrings"], "맨몸"],
  ["g175", "케틀벨 스윙", ["glutes"], ["hamstrings"], "케틀벨"],
  ["g176", "케이블 스트레이트 레그 킥백", ["glutes"], ["hamstrings"], "케이블"],
  ["g177", "스탠딩 카프 레이즈 머신", ["calves"], [], "머신"],
  ["g178", "시티드 카프 레이즈 머신", ["calves"], [], "머신"],
  ["g179", "레그 프레스 카프 레이즈", ["calves"], [], "머신"],
  ["g180", "싱글 레그 카프 레이즈", ["calves"], [], "맨몸"],
  ["g181", "스미스 머신 카프 레이즈", ["calves"], [], "머신"],
  ["g182", "덤벨 카프 레이즈", ["calves"], [], "덤벨"],
  ["g183", "동키 카프 레이즈", ["calves"], [], "머신"],
  ["g184", "익스플로시브 카프 레이즈", ["calves"], [], "맨몸"],
  ["g185", "시티드 싱글 레그 카프 레이즈", ["calves"], [], "덤벨"],
  ["g186", "밴드 카프 레이즈", ["calves"], [], "밴드"],
  ["g187", "플랭크", ["abs"], [], "맨몸"],
  ["g188", "사이드 플랭크", ["abs"], [], "맨몸"],
  ["g189", "플랭크 암 리치", ["abs"], [], "맨몸"],
  ["g190", "크런치", ["abs"], [], "맨몸"],
  ["g191", "디클라인 크런치", ["abs"], [], "맨몸"],
  ["g193", "머신 크런치", ["abs"], [], "머신"],
  ["g194", "라잉 레그 레이즈", ["abs"], [], "맨몸"],
  ["g195", "행잉 레그 레이즈", ["abs"], [], "맨몸"],
  ["g196", "행잉 니 레이즈", ["abs"], [], "맨몸"],
  ["g197", "앱 롤아웃", ["abs"], [], "기타"],
  ["g198", "데드버그", ["abs"], [], "맨몸"],
  ["g199", "케이블 우드 찹", ["abs"], [], "케이블"],
  ["g200", "팔로프 프레스", ["abs"], [], "케이블"],
  ["g201", "러시안 트위스트", ["abs"], [], "맨몸"],
  ["g202", "브이업", ["abs"], [], "맨몸"],
  ["g203", "바이시클 크런치", ["abs"], [], "맨몸"],
  ["g204", "마운틴 클라이머", ["abs"], [], "맨몸"],
  ["g205", "파머스 워크 (코어 버전)", ["abs"], [], "덤벨"],
  ["g206", "수트케이스 캐리", ["abs"], [], "덤벨"],
  ["g207", "드래곤 플래그", ["abs"], [], "맨몸"],
  ["g208", "리버스 크런치", ["abs"], [], "맨몸"],
  ["g209", "밴드 안티로테이션", ["abs"], [], "밴드"],
  ["g210", "덤벨 사이드 벤드", ["abs"], [], "덤벨"],
  ["g211", "바벨 리스트 컬", ["forearms"], [], "바벨"],
  ["g212", "바벨 리버스 리스트 컬", ["forearms"], [], "바벨"],
  ["g213", "덤벨 리스트 컬", ["forearms"], [], "덤벨"],
  ["g214", "핸드 그립 트레이닝", ["forearms"], [], "기타"],
  ["g215", "타월 행", ["forearms"], [], "맨몸"],
  ["g216", "데드행", ["forearms"], [], "맨몸"],
  ["g217", "팻 바 홀드", ["forearms"], [], "바벨"],
  ["g218", "플레이트 핀치", ["forearms"], [], "플레이트"],
  ["g219", "리스트 롤러", ["forearms"], ["shoulders"], "기타"],
  ["g220", "덤벨 리스트 데비에이션", ["forearms"], [], "덤벨"],
  ["g221", "리버스 바벨 컬 (전완 버전)", ["forearms"], ["biceps"], "바벨"],
  ["g222", "밴드 핑거 익스텐션", ["forearms"], [], "밴드"],
  ["g223", "바벨 클린 앤 저크", ["glutes"], ["quads", "shoulders"], "바벨"],
  ["g224", "바벨 하이 풀", ["glutes"], ["quads", "back"], "바벨"],
  ["g225", "덤벨 스내치", ["glutes"], ["quads", "shoulders"], "덤벨"],
  ["g226", "버피", ["quads"], ["chest"], "맨몸"],
  ["g227", "케틀벨 터키시 겟업", ["abs"], ["shoulders"], "케틀벨"],
  ["g228", "슬레드 푸시", ["quads"], ["glutes"], "기타"],
  ["g229", "배틀 로프", ["shoulders"], ["back"], "기타"],
  ["g236", "슬레드 푸시 스프린트", ["glutes"], ["quads", "calves"], "기타"],
  ["g237", "덤벨 쓰러스터", ["quads"], ["glutes", "shoulders"], "덤벨"],
  ["g238", "랜드마인 로테이셔널 프레스", ["shoulders"], ["abs"], "바벨"],
  ["g239", "메디신볼 슬램", ["back"], ["abs"], "기타"],
  ["g240", "마운틴 클라이머 스프린트", ["abs"], [], "맨몸"],
].map(([id, name, p, s, eq, note = ""]) => ({ id, name, p, s, eq, cat: "gym", note, media: [] }));
// 필라테스 운동. 형식은 CATALOG와 같고, 템포·버티기만 다른 동작은 뺌. schema.sql에도 같은 줄이 있음
const PILATES_CATALOG = [
  ["p001", "풋워크 V 포지션", ["quads", "glutes"], ["calves", "adductors"], "리포머"],
  ["p002", "풋워크 발끝 (토즈)", ["quads", "glutes"], ["calves"], "리포머"],
  ["p003", "풋워크 발 아치 (프리헨사일)", ["quads", "glutes"], ["hamstrings", "calves"], "리포머"],
  ["p004", "풋워크 발뒤꿈치 (힐즈)", ["glutes", "hamstrings"], ["quads"], "리포머"],
  ["p005", "풋워크 와이드 (세컨드 포지션)", ["quads", "glutes"], ["adductors"], "리포머"],
  ["p006", "풋워크 텐던 스트레치", ["calves"], ["quads"], "리포머"],
  ["p007", "싱글 레그 풋워크 토즈", ["quads", "glutes"], ["calves", "abs"], "리포머"],
  ["p008", "싱글 레그 풋워크 힐", ["glutes", "hamstrings"], ["quads", "abs"], "리포머"],
  ["p009", "러닝 (리포머)", ["calves"], ["quads", "hamstrings"], "리포머"],
  ["p010", "리포머 브릿지", ["glutes", "hamstrings"], ["abs"], "리포머"],
  ["p011", "싱글 레그 리포머 브릿지", ["glutes", "hamstrings"], ["abs"], "리포머"],
  ["p012", "스트랩 브릿지", ["hamstrings", "glutes"], ["abs"], "리포머"],
  ["p013", "스트랩 프로그", ["adductors", "glutes"], ["quads", "abs"], "리포머"],
  ["p014", "스트랩 레그 서클", ["adductors", "glutes"], ["hamstrings", "abs"], "리포머"],
  ["p015", "스트랩 오프닝", ["adductors"], ["glutes", "abs"], "리포머"],
  ["p016", "스트랩 레그 로워", ["abs"], ["hamstrings", "adductors"], "리포머"],
  ["p017", "스트랩 클램", ["glutes"], [], "리포머"],
  ["p018", "사이드 라잉 풋워크", ["glutes", "quads"], ["hamstrings"], "리포머"],
  ["p019", "사이드 라잉 레그 리프트 (리포머)", ["glutes"], ["abs"], "리포머"],
  ["p020", "사이드 라잉 레그 서클 (리포머)", ["glutes"], ["adductors", "abs"], "리포머"],
  ["p021", "엎드려 풋워크", ["glutes", "quads"], ["hamstrings"], "리포머"],
  ["p022", "엎드려 힙 익스텐션", ["glutes", "hamstrings"], ["back"], "리포머"],
  ["p023", "햄스트링 컬 (리포머)", ["hamstrings"], ["glutes"], "리포머"],
  ["p024", "스트랩 헌드레드", ["abs"], ["shoulders"], "리포머"],
  ["p025", "코디네이션", ["abs"], ["triceps", "adductors"], "리포머"],
  ["p026", "스트랩 앱 컬", ["abs"], [], "리포머"],
  ["p027", "스트랩 오블리크", ["abs"], ["shoulders"], "리포머"],
  ["p028", "숏 스파인", ["abs", "hamstrings"], ["glutes"], "리포머"],
  ["p029", "롱 스파인", ["abs", "hamstrings"], ["glutes", "back"], "리포머"],
  ["p030", "오버헤드 (리포머)", ["abs"], ["shoulders", "back"], "리포머"],
  ["p031", "숏박스 라운드 백", ["abs"], [], "리포머"],
  ["p032", "숏박스 플랫 백", ["abs", "back"], [], "리포머"],
  ["p033", "숏박스 사이드", ["abs"], ["back"], "리포머"],
  ["p034", "숏박스 트위스트", ["abs"], ["back"], "리포머"],
  ["p035", "숏박스 어라운드 더 월드", ["abs"], ["back"], "리포머"],
  ["p036", "숏박스 트리", ["abs"], ["hamstrings", "quads"], "리포머"],
  ["p037", "클라임 어 트리", ["abs"], ["hamstrings"], "리포머"],
  ["p038", "숏박스 오블리크 컬", ["abs"], [], "리포머"],
  ["p039", "숏박스 매직 서클", ["abs"], ["chest", "shoulders"], "리포머"],
  ["p040", "스토막 마사지 라운드", ["abs", "quads"], ["glutes", "calves"], "리포머"],
  ["p041", "스토막 마사지 핸즈 백", ["quads", "back"], ["abs", "glutes"], "리포머"],
  ["p042", "니 스트레치 라운드 백", ["abs", "quads"], ["glutes", "shoulders"], "리포머"],
  ["p043", "니 스트레치 플랫 백", ["glutes", "quads"], ["abs", "back"], "리포머"],
  ["p044", "니 스트레치 니즈 오프", ["abs", "quads"], ["shoulders", "glutes"], "리포머"],
  ["p045", "백스트로크", ["abs"], ["triceps", "shoulders"], "리포머"],
  ["p046", "티저 (롱박스)", ["abs"], ["quads", "shoulders"], "리포머"],
  ["p047", "스완 (롱박스)", ["back"], ["glutes", "hamstrings"], "리포머"],
  ["p048", "롱박스 백 익스텐션", ["back"], ["glutes"], "리포머"],
  ["p049", "풀링 스트랩", ["back"], ["shoulders", "triceps"], "리포머"],
  ["p050", "T 풀", ["back", "shoulders"], ["triceps"], "리포머"],
  ["p051", "그래스호퍼", ["back", "glutes"], ["hamstrings"], "리포머"],
  ["p052", "호스백 (리포머)", ["adductors", "abs"], ["glutes", "shoulders"], "리포머"],
  ["p053", "엎드려 바이셉스", ["biceps"], ["back"], "리포머"],
  ["p054", "엎드려 트라이셉스", ["triceps"], ["back"], "리포머"],
  ["p055", "누워서 암 프레스", ["back"], ["triceps", "abs"], "리포머"],
  ["p056", "누워서 암 서클", ["back", "shoulders"], ["chest"], "리포머"],
  ["p057", "누워서 트라이셉스", ["triceps"], [], "리포머"],
  ["p058", "앉아서 암 풀", ["back"], ["shoulders"], "리포머"],
  ["p059", "앉아서 바이셉스", ["biceps"], ["forearms"], "리포머"],
  ["p060", "앉아서 트라이셉스", ["triceps"], [], "리포머"],
  ["p061", "앉아서 체스트 익스팬션", ["back"], ["shoulders", "triceps"], "리포머"],
  ["p062", "앉아서 암 오프닝", ["back", "shoulders"], [], "리포머"],
  ["p063", "앉아서 스파인 트위스트 (리포머)", ["abs"], ["back"], "리포머"],
  ["p064", "로잉 백 (인투 스터넘)", ["abs", "back"], ["biceps", "shoulders"], "리포머"],
  ["p065", "로잉 프론트 (프롬 체스트)", ["shoulders"], ["triceps", "abs"], "리포머"],
  ["p066", "허그 어 트리", ["chest"], ["shoulders", "biceps"], "리포머"],
  ["p067", "앉아서 설루트", ["shoulders"], ["triceps"], "리포머"],
  ["p068", "무릎 꿇고 체스트 익스팬션", ["back"], ["triceps", "abs"], "리포머"],
  ["p069", "무릎 꿇고 허그", ["chest"], ["shoulders", "abs"], "리포머"],
  ["p070", "무릎 꿇고 바이셉스", ["biceps"], ["abs"], "리포머"],
  ["p071", "무릎 꿇고 트라이셉스", ["triceps"], ["abs"], "리포머"],
  ["p072", "무릎 꿇고 암 서클", ["shoulders"], ["chest", "abs"], "리포머"],
  ["p073", "무릎 꿇고 트위스트", ["abs"], ["back"], "리포머"],
  ["p074", "무릎 꿇고 사이드 벤드", ["abs"], ["back"], "리포머"],
  ["p075", "싸이 스트레치 (리포머)", ["quads"], ["glutes", "abs"], "리포머"],
  ["p076", "다운 스트레치", ["back", "shoulders"], ["abs", "glutes"], "리포머"],
  ["p077", "업 스트레치", ["abs", "shoulders"], ["hamstrings"], "리포머"],
  ["p078", "싱글 레그 엘리펀트", ["hamstrings", "abs"], ["glutes", "shoulders"], "리포머"],
  ["p079", "캐리지 프론트 플랭크", ["abs"], ["shoulders"], "리포머"],
  ["p080", "캐리지 사이드 플랭크", ["abs", "shoulders"], ["glutes"], "리포머"],
  ["p081", "리포머 마운틴 클라이머", ["abs"], ["quads", "shoulders"], "리포머"],
  ["p082", "컨트롤 푸시업", ["chest", "triceps"], ["abs", "shoulders"], "리포머"],
  ["p083", "밸런스 컨트롤 오프", ["abs", "shoulders"], ["glutes"], "리포머"],
  ["p084", "스네이크 / 트위스트", ["abs", "shoulders"], ["hamstrings"], "리포머"],
  ["p085", "스타 (리포머)", ["abs", "glutes"], ["shoulders"], "리포머"],
  ["p086", "네발 자세 레그 익스텐션", ["glutes"], ["hamstrings", "abs"], "리포머"],
  ["p087", "캐리지 버드독", ["abs", "glutes"], ["back", "shoulders"], "리포머"],
  ["p088", "캣 카멜 (리포머)", ["abs"], ["back"], "리포머"],
  ["p089", "스탠딩 런지", ["glutes", "quads"], ["hamstrings"], "리포머"],
  ["p090", "박스 런지", ["glutes", "quads"], ["hamstrings", "abs"], "리포머"],
  ["p091", "박스 스텝 업", ["quads", "glutes"], ["calves"], "리포머"],
  ["p092", "캐리지 스쿼트", ["quads", "glutes"], ["hamstrings"], "리포머"],
  ["p093", "사이드 스플릿", ["adductors", "glutes"], ["quads"], "리포머"],
  ["p094", "사이드 스플릿 스쿼트", ["quads", "glutes"], ["adductors"], "리포머"],
  ["p095", "프론트 스플릿", ["glutes", "quads"], ["hamstrings", "adductors"], "리포머"],
  ["p096", "러시안 스플릿", ["quads", "glutes"], ["hamstrings", "adductors"], "리포머"],
  ["p097", "스탠딩 레그 풀", ["glutes", "hamstrings"], ["abs"], "리포머"],
  ["p098", "스탠딩 내전근", ["adductors"], ["abs"], "리포머"],
  ["p099", "스탠딩 외전근", ["glutes"], ["abs"], "리포머"],
  ["p100", "스탠딩 암 풀", ["back"], ["shoulders", "abs"], "리포머"],
  ["p101", "스탠딩 로테이션", ["abs"], ["shoulders"], "리포머"],
  ["p102", "머메이드 (리포머)", ["abs"], ["back", "shoulders"], "리포머"],
  ["p103", "트위스트 머메이드", ["abs"], ["back", "shoulders"], "리포머"],
  ["p104", "바 햄스트링 스트레치", ["hamstrings"], [], "리포머"],
  ["p105", "바 종아리 스트레치", ["calves"], [], "리포머"],
  ["p106", "고관절 굴곡근 스트레치", ["quads"], ["glutes"], "리포머"],
  ["p107", "스트랩 가슴 스트레치", ["chest"], ["shoulders"], "리포머"],
  ["p108", "소프트 랜딩 (점프보드)", ["quads", "glutes"], ["calves"], "리포머"],
  ["p109", "패럴렐 점프 (점프보드)", ["quads", "glutes"], ["calves", "abs"], "리포머"],
  ["p110", "V 포지션 점프 (점프보드)", ["adductors", "glutes"], ["calves", "abs"], "리포머"],
  ["p111", "세컨드 포지션 점프 (점프보드)", ["adductors", "glutes"], ["quads"], "리포머"],
  ["p112", "러닝 점프 (점프보드)", ["quads", "glutes"], ["calves"], "리포머"],
  ["p113", "싱글 레그 점프 (점프보드)", ["glutes", "quads"], ["calves"], "리포머"],
  ["p114", "턱 점프 (점프보드)", ["quads", "glutes"], ["abs"], "리포머"],
  ["p115", "시저 점프 (점프보드)", ["quads", "hamstrings"], ["abs"], "리포머"],
  ["p116", "사이드 라잉 점프 (점프보드)", ["glutes", "quads"], ["abs"], "리포머"],
  ["p117", "힐 점프 (점프보드)", ["hamstrings", "glutes"], ["abs"], "리포머"],
  ["p118", "스키 점프 (점프보드)", ["abs", "adductors"], ["glutes"], "리포머"],
  ["p119", "포인트 점프 (점프보드)", ["calves", "quads"], ["glutes"], "리포머"],
  ["p120", "브리딩", ["abs"], [], "캐딜락"],
  ["p121", "롤링 인/아웃", ["abs"], ["back"], "캐딜락"],
  ["p122", "롤링 스토막 마사지", ["abs", "quads"], ["glutes"], "캐딜락"],
  ["p123", "숄더 롤다운", ["abs"], ["back"], "캐딜락"],
  ["p124", "타워", ["abs", "hamstrings"], ["glutes", "back"], "캐딜락"],
  ["p125", "몽키", ["hamstrings"], ["abs", "back"], "캐딜락"],
  ["p126", "티저 (캐딜락)", ["abs"], ["back", "adductors"], "캐딜락"],
  ["p127", "스완 (캐딜락)", ["back"], ["glutes", "hamstrings"], "캐딜락"],
  ["p128", "머메이드 (캐딜락)", ["abs"], ["back"], "캐딜락"],
  ["p129", "시티드 푸시스루", ["back"], ["triceps", "abs"], "캐딜락"],
  ["p130", "리버스 푸시스루", ["back"], ["triceps", "abs"], "캐딜락"],
  ["p131", "체스트 익스팬션 (캐딜락)", ["back"], ["shoulders", "triceps"], "캐딜락"],
  ["p132", "싸이 스트레치 (캐딜락)", ["quads"], ["glutes", "abs"], "캐딜락"],
  ["p133", "서서 스쿼트 (바)", ["quads", "glutes"], ["hamstrings"], "캐딜락"],
  ["p134", "집업", ["shoulders"], ["back", "biceps"], "캐딜락"],
  ["p135", "레그 스트레치 프론트 (캐딜락)", ["hamstrings"], ["glutes", "abs"], "캐딜락"],
  ["p136", "레그 스프링 서클", ["adductors", "glutes"], ["hamstrings", "abs"], "캐딜락"],
  ["p137", "레그 스프링 워킹", ["hamstrings", "glutes"], ["abs"], "캐딜락"],
  ["p138", "레그 스프링 프로그", ["adductors", "glutes"], ["quads", "abs"], "캐딜락"],
  ["p139", "레그 스프링 비트", ["adductors", "glutes"], ["abs"], "캐딜락"],
  ["p140", "레그 스프링 바이시클", ["hamstrings", "glutes"], ["quads", "abs"], "캐딜락"],
  ["p141", "레그 스프링 매지션", ["glutes", "hamstrings"], ["adductors", "abs"], "캐딜락"],
  ["p142", "레그 스프링 에어플레인", ["glutes", "hamstrings"], ["abs", "back"], "캐딜락"],
  ["p143", "사이드 레그 스프링 전방/후방", ["glutes"], ["hamstrings", "abs"], "캐딜락"],
  ["p144", "사이드 레그 스프링 서클", ["glutes"], ["adductors", "abs"], "캐딜락"],
  ["p145", "암 스프링 프레스 다운", ["back"], ["triceps", "abs"], "캐딜락"],
  ["p146", "암 스프링 서클", ["shoulders", "back"], ["abs"], "캐딜락"],
  ["p147", "암 스프링 플라잉 이글", ["back", "shoulders"], [], "캐딜락"],
  ["p148", "암 스프링 삼두근", ["triceps"], ["shoulders"], "캐딜락"],
  ["p149", "하프 행잉", ["back"], ["glutes", "hamstrings"], "캐딜락"],
  ["p150", "행잉 스프레드 이글", ["back"], ["glutes", "shoulders"], "캐딜락"],
  ["p151", "행잉 풀업 (트위스트)", ["back", "biceps"], ["abs"], "캐딜락"],
  ["p152", "플라잉 스쿼럴", ["back", "shoulders"], ["glutes"], "캐딜락"],
  ["p153", "몽키 온 어 스틱", ["back"], ["abs", "shoulders"], "캐딜락"],
  ["p154", "푸시 다운 (체어)", ["abs"], ["triceps", "shoulders"], "체어"],
  ["p155", "펌핑 (워셔우먼)", ["abs"], ["hamstrings", "shoulders"], "체어"],
  ["p156", "프로그 (체어)", ["quads", "glutes"], ["adductors"], "체어"],
  ["p157", "스파인 스트레치 포워드 (체어)", ["abs"], ["back"], "체어"],
  ["p158", "머메이드 (체어)", ["abs"], ["back", "shoulders"], "체어"],
  ["p159", "마운틴 클라임 (체어)", ["quads", "glutes"], ["hamstrings", "calves"], "체어"],
  ["p160", "풀업 (체어)", ["abs", "shoulders"], ["triceps"], "체어"],
  ["p161", "고잉 업 프론트", ["quads", "glutes"], ["calves", "abs"], "체어"],
  ["p162", "플라잉 이글 (체어)", ["back"], ["shoulders", "glutes"], "체어"],
  ["p163", "스타 (체어)", ["abs", "shoulders"], ["glutes"], "체어"],
  ["p164", "레그 스트레치 프론트 (바렐)", ["hamstrings"], ["glutes"], "바렐"],
  ["p165", "레그 스트레치 사이드 (바렐)", ["adductors"], ["abs"], "바렐"],
  ["p166", "레그 스트레치 백 (바렐)", ["quads"], ["glutes"], "바렐"],
  ["p167", "숏박스 라운드 (바렐)", ["abs"], [], "바렐"],
  ["p168", "숏박스 트위스트 (바렐)", ["abs"], ["back"], "바렐"],
  ["p169", "숏박스 어라운드 더 월드 (바렐)", ["abs"], ["back"], "바렐"],
  ["p170", "스파인 스트레치 (바렐)", ["back"], ["chest"], "바렐"],
  ["p171", "사이드 싯업 (바렐)", ["abs"], ["back"], "바렐"],
  ["p172", "호스백 (바렐)", ["adductors", "abs"], ["back"], "바렐"],
  ["p173", "백벤드 (바렐)", ["back"], ["glutes", "shoulders"], "바렐"],
  ["p174", "백 워크오버", ["back", "shoulders"], ["glutes", "abs"], "바렐"],
  ["p175", "핸드스탠드 (바렐)", ["shoulders"], ["triceps", "abs"], "바렐"],
  ["p176", "점핑 오프 더 스토막", ["back", "glutes"], ["hamstrings"], "바렐"],
  ["p177", "흉곽 호흡", ["abs"], [], "매트"],
  ["p178", "펠빅 틸트", ["abs"], ["glutes"], "매트"],
  ["p179", "힐 슬라이드", ["abs"], ["hamstrings"], "매트"],
  ["p180", "테이블탑", ["abs"], ["quads"], "매트"],
  ["p181", "니 오프닝", ["abs"], ["adductors"], "매트"],
  ["p182", "발끝 터치", ["abs"], [], "매트"],
  ["p183", "데드버그 (매트)", ["abs"], [], "매트"],
  ["p184", "조절된 마칭", ["abs"], ["quads"], "매트"],
  ["p185", "체스트 리프트", ["abs"], [], "매트"],
  ["p186", "체스트 리프트 회전", ["abs"], [], "매트"],
  ["p187", "펠빅 컬", ["glutes", "hamstrings"], ["abs"], "매트"],
  ["p188", "브릿지 마칭", ["glutes"], ["hamstrings", "abs"], "매트"],
  ["p189", "브릿지 외전", ["glutes"], ["hamstrings", "adductors"], "매트"],
  ["p190", "브릿지 발뒤꿈치 들기", ["glutes", "calves"], ["hamstrings"], "매트"],
  ["p191", "싱글 레그 브릿지", ["glutes", "hamstrings"], ["abs"], "매트"],
  ["p192", "숄더 브릿지", ["glutes", "hamstrings"], ["abs", "back"], "매트"],
  ["p193", "하이 브릿지", ["glutes", "back"], ["shoulders", "triceps"], "매트"],
  ["p194", "싱글 레그 서클", ["abs"], ["adductors", "glutes"], "매트"],
  ["p195", "롤링 라이크 어 볼", ["abs"], [], "매트"],
  ["p196", "싱글 레그 스트레치", ["abs"], ["quads"], "매트"],
  ["p197", "더블 레그 스트레치", ["abs"], ["quads"], "매트"],
  ["p198", "싱글 스트레이트 레그 스트레치", ["abs"], ["hamstrings"], "매트"],
  ["p199", "더블 스트레이트 레그 스트레치", ["abs"], ["quads", "adductors"], "매트"],
  ["p200", "크리스 크로스", ["abs"], [], "매트"],
  ["p201", "스파인 스트레치 포워드", ["abs"], ["hamstrings", "back"], "매트"],
  ["p202", "오픈 레그 로커", ["abs"], ["hamstrings"], "매트"],
  ["p203", "코크스크루", ["abs"], ["adductors", "glutes"], "매트"],
  ["p204", "쏘우", ["abs"], ["hamstrings", "back"], "매트"],
  ["p205", "스핑크스 (베이비 스완)", ["back"], ["glutes"], "매트"],
  ["p206", "스완 (매트)", ["back"], ["glutes", "hamstrings"], "매트"],
  ["p207", "스완 다이브", ["back", "glutes"], ["hamstrings"], "매트"],
  ["p208", "싱글 레그 킥", ["hamstrings"], ["glutes", "back"], "매트"],
  ["p209", "더블 레그 킥", ["hamstrings", "back"], ["glutes"], "매트"],
  ["p210", "넥 롤", ["back"], [], "매트"],
  ["p211", "넥 풀", ["abs"], ["back", "hamstrings"], "매트"],
  ["p212", "시저스", ["abs"], ["hamstrings", "quads"], "매트"],
  ["p213", "바이시클 (매트)", ["abs"], ["hamstrings", "quads"], "매트"],
  ["p214", "스파인 트위스트", ["abs"], ["back"], "매트"],
  ["p215", "롤오버", ["abs"], ["back", "hamstrings"], "매트"],
  ["p216", "잭나이프", ["abs"], ["back", "glutes"], "매트"],
  ["p217", "컨트롤 밸런스", ["abs"], ["glutes", "hamstrings"], "매트"],
  ["p218", "사이드 킥 전방/후방", ["glutes"], ["hamstrings", "abs"], "매트"],
  ["p219", "사이드 킥 업/다운", ["glutes"], ["adductors"], "매트"],
  ["p220", "사이드 킥 서클", ["glutes"], ["adductors", "abs"], "매트"],
  ["p221", "사이드 킥 바이시클", ["glutes"], ["hamstrings", "quads"], "매트"],
  ["p222", "사이드 킥 허벅지 안쪽", ["adductors"], ["abs"], "매트"],
  ["p223", "사이드 킥 핫 포테이토", ["glutes"], ["abs"], "매트"],
  ["p224", "사이드 킥 닐링", ["glutes", "abs"], ["shoulders"], "매트"],
  ["p225", "티저", ["abs"], ["quads"], "매트"],
  ["p226", "티저 트위스트", ["abs"], ["quads"], "매트"],
  ["p227", "힙 서클 (힙 트위스트)", ["abs"], ["quads", "shoulders"], "매트"],
  ["p228", "스위밍", ["back", "glutes"], ["hamstrings", "shoulders"], "매트"],
  ["p229", "레그 풀 프론트", ["abs", "shoulders"], ["glutes"], "매트"],
  ["p230", "레그 풀 백", ["glutes", "triceps"], ["hamstrings", "shoulders"], "매트"],
  ["p231", "사이드 벤드", ["abs", "shoulders"], ["back"], "매트"],
  ["p232", "부메랑", ["abs"], ["back", "triceps"], "매트"],
  ["p233", "씰", ["abs"], [], "매트"],
  ["p234", "크랩", ["abs"], [], "매트"],
  ["p235", "로킹", ["back", "glutes"], ["quads", "chest"], "매트"],
  ["p236", "필라테스 푸시업", ["chest", "triceps"], ["abs", "shoulders"], "매트"],
  ["p237", "밸런스 포인트", ["abs"], ["quads"], "매트"],
  ["p238", "앉아서 롤다운", ["abs"], ["back"], "매트"],
  ["p239", "서서 롤다운", ["abs"], ["back", "hamstrings"], "매트"],
  ["p240", "캣 카우 (캣 스트레치)", ["back"], ["abs"], "매트"],
  ["p241", "버드독 (매트)", ["abs", "glutes"], ["back", "shoulders"], "매트"],
  ["p242", "클램 (클램쉘)", ["glutes"], [], "매트"],
  ["p243", "사이드 레그 리프트", ["glutes"], ["abs"], "매트"],
  ["p244", "네발 자세 둔근 킥", ["glutes"], ["hamstrings", "abs"], "매트"],
  ["p245", "백 익스텐션", ["back"], ["glutes"], "매트"],
  ["p246", "흉추 신전 (T자 팔)", ["back"], ["shoulders"], "매트"],
  ["p247", "엎드려 다리 들어올리기", ["glutes", "hamstrings"], ["back"], "매트"],
  ["p248", "프론트 플랭크", ["abs"], ["shoulders", "glutes"], "매트"],
  ["p249", "플랭크 다리 들어올리기", ["abs", "glutes"], ["shoulders"], "매트"],
  ["p250", "플랭크 어깨 탭", ["abs", "shoulders"], [], "매트"],
  ["p251", "플랭크 잭", ["abs"], ["shoulders", "glutes"], "매트"],
  ["p252", "사이드 플랭크 (매트)", ["abs"], ["glutes", "shoulders"], "매트"],
  ["p253", "사이드 플랭크 골반 딥", ["abs"], ["glutes", "shoulders"], "매트"],
  ["p254", "사이드 플랭크 스레드", ["abs"], ["shoulders", "back"], "매트"],
  ["p255", "스타 (매트)", ["abs", "glutes"], ["shoulders"], "매트"],
  ["p256", "스쿼트 (맨몸)", ["quads", "glutes"], ["hamstrings"], "매트"],
  ["p257", "카프 레이즈 (맨몸)", ["calves"], [], "매트"],
  ["p258", "한 다리 균형", ["glutes"], ["calves", "abs"], "매트"],
  ["p259", "머메이드 (매트)", ["abs"], ["back"], "매트"],
  ["p260", "스레드 더 니들", ["back"], ["shoulders"], "매트"],
  ["p261", "오픈북 (가슴 열기)", ["back"], ["chest"], "매트"],
  ["p262", "앉아서 흉추 회전", ["back", "abs"], [], "매트"],
  ["p263", "무릎 좌우로 넘기기", ["abs"], ["back"], "매트"],
  ["p264", "휴식 자세 (차일드 포즈)", ["back"], [], "매트"],
  ["p265", "누워서 햄스트링 스트레치", ["hamstrings"], [], "매트"],
  ["p266", "누워서 팔 뻗기", ["shoulders"], ["abs"], "매트"],
  ["p267", "서서 팔 돌리기", ["shoulders"], [], "매트"],
  ["p268", "넥 스트레치", ["back"], [], "매트"],
  ["p269", "발목 돌리기 / 펴고 당기기", ["calves"], [], "매트"],
  ["p270", "벽 기대 앉기 (월 싯)", ["quads", "glutes"], ["abs"], "매트"],
  ["p271", "월 스쿼트", ["quads", "glutes"], ["hamstrings"], "매트"],
  ["p272", "월 스쿼트 점프", ["quads", "glutes"], ["calves"], "매트"],
  ["p273", "월 브릿지", ["glutes", "hamstrings"], ["abs"], "매트"],
  ["p274", "월 브릿지 마칭", ["glutes", "hamstrings"], ["abs"], "매트"],
  ["p275", "월 카프 레이즈", ["calves"], [], "매트"],
  ["p276", "월 마칭", ["abs"], ["quads", "glutes"], "매트"],
  ["p277", "월 레그 서클", ["abs"], ["adductors", "glutes"], "매트"],
  ["p278", "월 다리 슬라이드", ["abs"], ["hamstrings"], "매트"],
  ["p279", "월 헌드레드", ["abs"], [], "매트"],
  ["p280", "월 롤다운", ["abs"], ["back", "hamstrings"], "매트"],
  ["p281", "월 엔젤", ["back", "shoulders"], [], "매트"],
  ["p282", "월 가슴 열기", ["chest"], ["shoulders"], "매트"],
  ["p283", "월 푸시업", ["chest", "triceps"], ["shoulders", "abs"], "매트"],
  ["p284", "월 마운틴 클라이머", ["abs"], ["shoulders", "quads"], "매트"],
  ["p285", "월 티저", ["abs"], ["quads"], "매트"],
  ["p286", "월 시저스", ["abs"], ["hamstrings"], "매트"],
  ["p287", "월 머메이드", ["abs"], ["back"], "매트"],
  ["p288", "월 컨트롤 밸런스", ["abs"], ["glutes", "hamstrings"], "매트"],
  ["p289", "월 핸드스탠드", ["shoulders"], ["triceps", "abs"], "매트"],
  ["p290", "월 종아리 스트레치", ["calves"], [], "매트"],
  ["p291", "매직 서클 암 프레스", ["chest"], ["shoulders", "abs"], "소도구"],
  ["p292", "매직 서클 체스트 프레스", ["chest"], ["shoulders", "triceps"], "소도구"],
  ["p293", "매직 서클 오버헤드 프레스", ["shoulders"], ["chest", "abs"], "소도구"],
  ["p294", "매직 서클 내전근", ["adductors"], ["abs"], "소도구"],
  ["p295", "매직 서클 사이드 라잉 내전근", ["adductors"], ["glutes", "abs"], "소도구"],
  ["p296", "매직 서클 외전근", ["glutes"], ["abs"], "소도구"],
  ["p297", "매직 서클 누워서 레그 프레스", ["adductors"], ["abs"], "소도구"],
  ["p298", "매직 서클 스탠딩 스퀴즈", ["adductors"], ["glutes"], "소도구"],
  ["p299", "매직 서클 스쿼트", ["quads", "adductors"], ["glutes"], "소도구"],
  ["p300", "매직 서클 브릿지", ["glutes", "adductors"], ["hamstrings"], "소도구"],
  ["p301", "매직 서클 싱글 레그 브릿지", ["glutes", "hamstrings"], ["adductors"], "소도구"],
  ["p302", "매직 서클 하이 브릿지", ["glutes", "adductors"], ["back", "shoulders"], "소도구"],
  ["p303", "매직 서클 앱 컬", ["abs"], ["adductors"], "소도구"],
  ["p304", "매직 서클 헌드레드", ["abs"], ["adductors"], "소도구"],
  ["p305", "매직 서클 롤업", ["abs"], ["adductors"], "소도구"],
  ["p306", "매직 서클 롤오버", ["abs"], ["adductors"], "소도구"],
  ["p307", "매직 서클 티저", ["abs"], ["chest", "shoulders"], "소도구"],
  ["p308", "매직 서클 앉아서 트위스트", ["abs"], ["chest", "back"], "소도구"],
  ["p309", "매직 서클 머메이드 트위스트", ["abs"], ["chest", "back"], "소도구"],
  ["p310", "매직 서클 컨트롤 밸런스", ["abs"], ["adductors", "glutes"], "소도구"],
  ["p311", "미니볼 브릿지", ["glutes", "adductors"], ["hamstrings"], "소도구"],
  ["p312", "미니볼 앱 컬", ["abs"], [], "소도구"],
  ["p313", "미니볼 앉아서 스퀴즈", ["adductors"], ["abs", "back"], "소도구"],
  ["p314", "미니볼 앉아서 트위스트", ["abs"], ["back"], "소도구"],
  ["p315", "미니볼 테이블탑", ["abs"], ["quads"], "소도구"],
  ["p316", "미니볼 헌드레드", ["abs"], ["adductors"], "소도구"],
  ["p317", "미니볼 하프 롤백", ["abs"], [], "소도구"],
  ["p318", "미니볼 스완 프렙", ["back"], ["glutes"], "소도구"],
  ["p319", "미니볼 사이드 레그 리프트", ["glutes"], ["abs"], "소도구"],
  ["p320", "짐볼 브릿지", ["hamstrings", "glutes"], ["abs"], "소도구"],
  ["p321", "짐볼 싱글 레그 브릿지", ["hamstrings", "glutes"], ["abs"], "소도구"],
  ["p322", "짐볼 헌드레드", ["abs"], ["glutes", "hamstrings"], "소도구"],
  ["p323", "짐볼 복부 컬", ["abs"], [], "소도구"],
  ["p324", "짐볼 복사근 컬", ["abs"], [], "소도구"],
  ["p325", "짐볼 롤다운", ["abs"], [], "소도구"],
  ["p326", "짐볼 롤아웃", ["abs"], ["back", "shoulders"], "소도구"],
  ["p327", "짐볼 벽 스쿼트", ["quads", "glutes"], ["hamstrings"], "소도구"],
  ["p328", "짐볼 플랭크", ["abs"], ["shoulders", "glutes"], "소도구"],
  ["p329", "짐볼 플랭크 다리 들기", ["abs", "glutes"], ["shoulders"], "소도구"],
  ["p330", "짐볼 사이드 플랭크", ["abs"], ["glutes", "shoulders"], "소도구"],
  ["p331", "짐볼 니 턱", ["abs"], ["quads", "shoulders"], "소도구"],
  ["p332", "짐볼 파이크", ["abs"], ["shoulders"], "소도구"],
  ["p333", "짐볼 트위스트 잭나이프", ["abs"], ["shoulders"], "소도구"],
  ["p334", "짐볼 푸시업", ["chest", "triceps"], ["abs", "shoulders"], "소도구"],
  ["p335", "짐볼 등 신전", ["back"], ["glutes", "hamstrings"], "소도구"],
  ["p336", "짐볼 흉추 스트레치", ["back"], ["chest"], "소도구"],
  ["p337", "짐볼 머메이드", ["abs"], ["back"], "소도구"],
  ["p338", "밴드 시티드 로우 (매트)", ["back"], ["biceps"], "소도구"],
  ["p339", "밴드 로우 + 회전", ["back"], ["abs", "biceps"], "소도구"],
  ["p340", "밴드 랫 풀", ["back"], ["shoulders"], "소도구"],
  ["p341", "밴드 랫 풀 + 회전", ["back"], ["abs"], "소도구"],
  ["p342", "밴드 오버헤드 풀", ["back", "shoulders"], [], "소도구"],
  ["p343", "밴드 체스트 오프닝", ["back", "shoulders"], [], "소도구"],
  ["p344", "밴드 체스트 프레스 (앉아서)", ["chest"], ["triceps", "shoulders"], "소도구"],
  ["p345", "밴드 체스트 플라이", ["chest"], ["shoulders"], "소도구"],
  ["p346", "밴드 어깨 외회전", ["shoulders"], ["back"], "소도구"],
  ["p347", "밴드 바이셉스 컬", ["biceps"], ["forearms"], "소도구"],
  ["p348", "밴드 트라이셉스 익스텐션", ["triceps"], ["shoulders"], "소도구"],
  ["p349", "밴드 레그 프레스", ["quads", "glutes"], ["hamstrings"], "소도구"],
  ["p350", "밴드 레그 프레스 업", ["hamstrings", "glutes"], ["quads"], "소도구"],
  ["p351", "밴드 레그 서클", ["adductors", "glutes"], ["abs"], "소도구"],
  ["p352", "밴드 브릿지", ["glutes"], ["hamstrings"], "소도구"],
  ["p353", "밴드 싱글 레그 브릿지", ["glutes", "hamstrings"], ["abs"], "소도구"],
  ["p354", "밴드 클램", ["glutes"], [], "소도구"],
  ["p355", "밴드 사이드 킥", ["glutes"], ["hamstrings", "abs"], "소도구"],
  ["p356", "밴드 사이드 킥 닐링", ["glutes", "abs"], ["shoulders"], "소도구"],
  ["p357", "밴드 사이드 스텝", ["glutes"], ["quads"], "소도구"],
  ["p358", "밴드 롤업", ["abs"], ["back"], "소도구"],
  ["p359", "밴드 롤오버", ["abs"], ["back", "hamstrings"], "소도구"],
  ["p360", "밴드 티저", ["abs"], ["back", "quads"], "소도구"],
  ["p361", "밴드 티저 로우", ["abs", "back"], ["biceps"], "소도구"],
  ["p362", "밴드 스위밍", ["back", "glutes"], ["hamstrings", "shoulders"], "소도구"],
  ["p363", "밴드 머메이드", ["abs"], ["back", "shoulders"], "소도구"],
  ["p364", "밴드 컨트롤 밸런스", ["abs"], ["glutes", "hamstrings"], "소도구"],
  ["p365", "폼롤러 호흡", ["abs"], ["chest"], "소도구"],
  ["p366", "폼롤러 스노우 엔젤", ["chest", "shoulders"], ["back"], "소도구"],
  ["p367", "폼롤러 마칭", ["abs"], ["quads"], "소도구"],
  ["p368", "폼롤러 헌드레드", ["abs"], ["shoulders"], "소도구"],
  ["p369", "폼롤러 롤업", ["abs"], ["back"], "소도구"],
  ["p370", "폼롤러 티저", ["abs"], ["quads"], "소도구"],
  ["p371", "폼롤러 브릿지", ["glutes", "hamstrings"], ["abs"], "소도구"],
  ["p372", "폼롤러 싱글 레그 브릿지", ["hamstrings", "glutes"], ["abs"], "소도구"],
  ["p373", "폼롤러 햄스트링 컬", ["hamstrings"], ["glutes", "abs"], "소도구"],
  ["p374", "폼롤러 플랭크", ["abs"], ["shoulders", "glutes"], "소도구"],
  ["p375", "폼롤러 파이크", ["abs"], ["shoulders"], "소도구"],
  ["p376", "폼롤러 푸시업", ["chest", "triceps"], ["abs", "shoulders"], "소도구"],
  ["p377", "폼롤러 스타", ["abs"], ["glutes", "shoulders"], "소도구"],
  ["p378", "폼롤러 스완", ["back"], ["shoulders"], "소도구"],
  ["p379", "폼롤러 흉추 신전", ["back"], [], "소도구"],
  ["p380", "폼롤러 벽 스쿼트", ["quads", "glutes"], ["back"], "소도구"],
  ["p381", "폼롤러 서서 균형 잡기", ["calves", "glutes"], ["abs"], "소도구"],
  ["p382", "폼롤러 대퇴사두 이완", ["quads"], [], "소도구"],
  ["p383", "폼롤러 햄스트링 이완", ["hamstrings"], ["glutes"], "소도구"],
  ["p384", "폼롤러 종아리 이완", ["calves"], [], "소도구"],
  ["p385", "폼롤러 허벅지 바깥 이완", ["glutes"], ["quads"], "소도구"],
  ["p386", "폼롤러 둔근 이완", ["glutes"], [], "소도구"],
  ["p387", "블록 브릿지", ["glutes", "adductors"], ["hamstrings"], "소도구"],
  ["p388", "블록 지지 브릿지 (휴식)", ["glutes"], ["abs"], "소도구"],
  ["p389", "블록 싱글 레그 브릿지", ["glutes", "hamstrings"], ["abs"], "소도구"],
  ["p390", "블록 하이 브릿지 (한 다리)", ["glutes", "hamstrings"], ["back", "shoulders"], "소도구"],
  ["p391", "블록 헌드레드", ["abs"], ["adductors"], "소도구"],
  ["p392", "블록 티저", ["abs"], ["adductors", "shoulders"], "소도구"],
  ["p393", "블록 플랭크", ["abs", "adductors"], ["shoulders"], "소도구"],
  ["p394", "블록 데피싯 푸시업", ["chest", "triceps"], ["shoulders", "abs"], "소도구"],
  ["p395", "블록 경추 정렬", ["back"], [], "소도구"],
  ["p396", "의자 앉아서 마칭", ["quads"], ["abs"], "소도구"],
  ["p397", "의자 앉아서 무릎 펴기", ["quads"], [], "소도구"],
  ["p398", "의자 앉아서 뒤꿈치·발끝 들기", ["calves"], [], "소도구"],
  ["p399", "의자 트위스트", ["abs"], ["back"], "소도구"],
  ["p400", "의자 팔 올리기", ["shoulders"], ["back"], "소도구"],
  ["p401", "의자 가슴 열기", ["back"], ["chest"], "소도구"],
  ["p402", "의자 사이드 벤드", ["abs"], ["back"], "소도구"],
  ["p403", "의자 앉았다 일어서기", ["quads", "glutes"], ["hamstrings"], "소도구"],
  ["p404", "의자 잡고 뒤꿈치 들기", ["calves"], [], "소도구"],
  ["p405", "의자 잡고 옆으로 다리 들기", ["glutes"], [], "소도구"],
  ["p406", "의자 잡고 뒤로 다리 들기", ["glutes", "hamstrings"], [], "소도구"],
  ["p407", "의자 잡고 한 발 균형", ["glutes"], ["calves", "abs"], "소도구"],
].map(([id, name, p, s, eq]) => ({ id, name, p, s, eq, cat: "pilates", note: "", media: [] }));
// 기본 운동 (서버의 운동 목록 표에도 같은 id로 들어 있음). p = 주 부위, s = 보조 부위, eq = 도구
const DEFAULT_EXERCISES = [
  { id: "bench", name: "벤치프레스", p: ["chest"], s: ["triceps", "shoulders"], eq: "바벨" },
  { id: "incline_db", name: "인클라인 덤벨프레스", p: ["chest"], s: ["shoulders", "triceps"], eq: "덤벨" },
  { id: "dip", name: "딥스", p: ["chest", "triceps"], s: ["shoulders"], eq: "맨몸" },
  { id: "ohp", name: "오버헤드프레스", p: ["shoulders"], s: ["triceps"], eq: "바벨" },
  { id: "lateral", name: "사이드 레터럴 레이즈", p: ["shoulders"], s: [], eq: "덤벨" },
  { id: "pushdown", name: "트라이셉스 푸시다운", p: ["triceps"], s: [], eq: "케이블" },
  { id: "deadlift", name: "데드리프트", p: ["hamstrings", "glutes", "back"], s: ["quads"], eq: "바벨" },
  { id: "row", name: "바벨 로우", p: ["back"], s: ["biceps"], eq: "바벨" },
  { id: "pullup", name: "풀업", p: ["back"], s: ["biceps"], eq: "맨몸" },
  { id: "latpull", name: "랫풀다운", p: ["back"], s: ["biceps"], eq: "머신" },
  { id: "curl", name: "바벨 컬", p: ["biceps"], s: [], eq: "바벨" },
  { id: "squat", name: "백스쿼트", p: ["quads", "glutes"], s: ["hamstrings"], eq: "바벨" },
  { id: "legpress", name: "레그프레스", p: ["quads"], s: ["glutes"], eq: "머신" },
  { id: "rdl", name: "루마니안 데드리프트", p: ["hamstrings"], s: ["glutes", "back"], eq: "바벨" },
  { id: "hipthrust", name: "힙 쓰러스트", p: ["glutes"], s: ["hamstrings"], eq: "바벨" },
  { id: "legcurl", name: "레그 컬", p: ["hamstrings"], s: [], eq: "머신" },
  { id: "calf", name: "카프 레이즈", p: ["calves"], s: [], eq: "머신" },
  { id: "cablecrunch", name: "케이블 크런치", p: ["abs"], s: [], eq: "케이블" },
].map((e) => ({ ...e, cat: "gym", note: "", media: [] })).concat(CATALOG, [
  { id: "pi_footwork", name: "풋워크", p: ["quads", "glutes"], s: ["calves"], eq: "리포머" },
  { id: "pi_hundred", name: "헌드레드", p: ["abs"], s: [], eq: "매트" },
  { id: "pi_rollup", name: "롤업", p: ["abs"], s: [], eq: "매트" },
  { id: "pi_elephant", name: "엘리펀트", p: ["hamstrings", "abs"], s: [], eq: "리포머" },
  { id: "pi_longstretch", name: "롱 스트레치", p: ["abs", "shoulders"], s: ["chest"], eq: "리포머" },
  { id: "pi_rolldown", name: "롤다운", p: ["abs"], s: ["back"], eq: "캐딜락" },
  { id: "pi_legspring", name: "레그 스프링", p: ["hamstrings", "glutes"], s: ["abs"], eq: "캐딜락" },
  { id: "pi_pumpchair", name: "풋워크 (체어)", p: ["quads", "glutes"], s: ["calves"], eq: "체어" },
  { id: "pi_swanchair", name: "스완 (체어)", p: ["back"], s: ["glutes"], eq: "체어" },
  { id: "pi_swanbarrel", name: "스완 (바렐)", p: ["back"], s: ["glutes"], eq: "바렐" },
  { id: "pi_sidestretch", name: "사이드 스트레치", p: ["abs"], s: [], eq: "바렐" },
].map((e) => ({ ...e, cat: "pilates", note: "", media: [] })), PILATES_CATALOG);
// 지금 쓰는 운동 목록 (앱이 그릴 때마다 db.exercises로 갱신)
let EX = Object.fromEntries(DEFAULT_EXERCISES.map((e) => [e.id, e]));
let PEOPLE = {}; // id -> { name, role } 서버에서 볼 수 있는 계정
const setPeople = (p) => { PEOPLE = p || {}; };
const setCatalog = (list) => { EX = Object.fromEntries((list || DEFAULT_EXERCISES).map((e) => [e.id, e])); };
// 세션의 종목: 목록의 운동(exId, 이름·부위 사본도 같이 저장) 또는 예전 방식의 직접 입력(name + muscle)
const exKey = (en) => (en.exId ? en.exId : "c:" + (en.name || "").trim());
const exName = (en) => (en.exId ? EX[en.exId]?.name || en.name || "삭제된 운동" : en.name || "운동");
const exDef = (en) => { const e = en.exId && EX[en.exId]; if (e) return e; const p = (en.mus || (en.muscle ? [en.muscle] : [])).filter((k) => MUSCLES[k]); return p.length ? { p, s: [] } : null; };
const exCat = (e) => (e && e.cat) || "gym";
const entryCat = (en) => (en.kind === "cardio" ? "gym" : en.cat || exCat(EX[en.exId]));
const entryLabel = (e) => (e.kind === "cardio" ? `${e.mode} ${e.minutes}분` : exName(e));
const GOALS = {
  diet: { name: "다이어트", kcal: -0.2, protKg: 2.2, protLbm: 2.6, hr: "fatloss" },
  lean: { name: "린매스업", kcal: 0.05, protKg: 2.0, protLbm: 2.4, hr: "hypertrophy" },
  bulk: { name: "벌크업", kcal: 0.15, protKg: 1.8, protLbm: 2.2, hr: "hypertrophy" },
  maintain: { name: "유지·건강", kcal: 0, protKg: 1.6, protLbm: 2.0, hr: "health" },
  endurance: { name: "지구력 향상", kcal: 0, protKg: 1.6, protLbm: 2.0, hr: "polarized" },
};
// 목적·식단 방식 한 줄 풀이 (고르는 칸 아래에 보임)
const GOAL_DESC = {
  diet: "하루 소비 열량보다 약 20% 적게 먹고, 근력운동으로 근육을 지키면서 체지방을 줄여요.",
  lean: "린매스업: 소비 열량보다 약 5%만 더 먹어서 체지방은 거의 늘리지 않고 근육을 천천히 늘려요.",
  bulk: "벌크업: 소비 열량보다 약 15% 더 먹어서 근육을 빠르게 늘려요. 체지방도 어느 정도 함께 늘어요.",
  maintain: "지금 체중을 유지하면서 건강과 체력을 챙겨요.",
  endurance: "체중은 유지하면서 오래 달리기 같은 유산소 능력을 키워요.",
};
const STYLE_DESC = {
  balanced: "탄수화물·단백질·지방을 고르게 먹는 일반적인 식단이에요.",
  keto: "탄수화물을 아주 적게, 지방을 많이 먹어 몸이 지방을 주 연료로 쓰게 하는 식단이에요.",
  carnivore: "카니보어: 고기·생선·달걀 같은 동물성 식품만 먹고 채소·곡물(탄수화물)은 거의 먹지 않는 식단이에요.",
};
const ZONES = [
  { z: 1, lo: 0.5, hi: 0.6, name: "회복", use: "워밍업·쿨다운·회복일", feel: "RPE 1–2 · 대화 자유로움", fuel: "지방 위주" },
  { z: 2, lo: 0.6, hi: 0.7, name: "유산소 기초", use: "지방 산화·미토콘드리아·심폐 기초", feel: "RPE 3–4 · 문장 대화 가능", fuel: "지방 > 탄수" },
  { z: 3, lo: 0.7, hi: 0.8, name: "템포", use: "유산소 파워·지구력 유지", feel: "RPE 5–6 · 짧은 문장만", fuel: "혼합" },
  { z: 4, lo: 0.8, hi: 0.9, name: "젖산역치", use: "역치 상승·고강도 지속 능력", feel: "RPE 7–8 · 단어 몇 개", fuel: "탄수 위주" },
  { z: 5, lo: 0.9, hi: 1.0, name: "최대", use: "VO2max·인터벌", feel: "RPE 9–10 · 대화 불가", fuel: "탄수·무산소" },
];
const DIET_STYLES = {
  balanced: { name: "균형식", ref: ["helms", "jager"], ratio: "탄 40–55 · 단 20–30 · 지 25–30%",
    how: "목표별 단백질 → 지방 25–30% → 나머지 탄수화물",
    foods: "현미·고구마·귀리, 닭가슴살·생선·달걀, 견과·올리브유, 채소·과일" },
  keto: { name: "키토제닉", ref: ["paoli", "westman", "aragon"], ratio: "탄 5–10 · 단 20–25 · 지 65–75%",
    how: "순탄수 20–50g(총열량 5% 이하)으로 케톤 상태 유도 → 단백질은 목표량 유지 → 나머지 지방",
    foods: "육류·생선·달걀, 버터·올리브유·아보카도, 치즈, 잎채소·브로콜리, 견과 소량",
    cautions: ["적응기 2–4주 동안 고강도·해당과정 위주 운동 수행이 떨어질 수 있습니다", "나트륨·칼륨·마그네슘을 의식적으로 보충합니다 (키토 플루 예방)", "근비대 목표에서는 균형식 대비 제지방 증가가 작았다는 연구가 있어 감량기에 더 적합합니다"] },
  carnivore: { name: "카니보어", ref: ["lennerz", "bilsborough"], ratio: "탄 0–2 · 단 25–35 · 지 65–75%",
    how: "동물성 식품만 섭취, 탄수화물은 달걀·유제품 미량 → 단백질은 총열량 35% 이하로 제한 → 나머지 지방",
    foods: "소·돼지고기(지방 있는 부위), 생선·해산물, 달걀, 버터·우지, 간 등 내장육",
    cautions: ["장기 효과에 대한 대조 연구가 부족하며 근거는 관찰·자가보고 수준입니다", "식이섬유·비타민 C 공급원이 없으므로 내장육·혈액검사로 관리합니다", "LDL 콜레스테롤이 크게 오를 수 있어 시작 전·후 지질 검사를 권합니다", "단백질이 총열량 35%를 넘으면 처리 한계를 넘을 수 있어 지방으로 열량을 채웁니다"] },
};
const macrosFor = (style, target, baseProtein, sex, weightKg) => {
  let protein, carb, fat;
  if (style === "keto") {
    carb = Math.min(50, Math.max(20, (target * 0.05) / 4));
    protein = Math.min(baseProtein, (target * 0.25) / 4);
    fat = Math.max(0, (target - protein * 4 - carb * 4) / 9);
  } else if (style === "carnivore") {
    carb = 5;
    protein = Math.min(Math.max(baseProtein, 2.0 * weightKg), (target * 0.35) / 4);
    fat = Math.max(0, (target - protein * 4 - carb * 4) / 9);
  } else {
    protein = baseProtein;
    fat = Math.max((target * (sex === "F" ? 0.3 : 0.25)) / 9, (sex === "F" ? 0.8 : 0.6) * weightKg);
    carb = Math.max(0, (target - protein * 4 - fat * 9) / 4);
  }
  return { protein, carb, fat };
};
const HR_TEMPLATES = {
  fatloss: { name: "체지방 감량", total: [200, 300], dist: [10, 65, 15, 5, 5], ref: ["donnelly", "who"],
    note: "주 200–300분 중강도 유산소가 유의한 체중 감량과 연관. 근손실을 막기 위해 근력운동과 병행." ,
    week: ["Z2 40분", "근력 + Z1 10분", "Z2 45분", "근력", "Z3 20분 + Z2 20분", "Z2 60분 (걷기·자전거)", "휴식"] },
  health: { name: "건강·기초체력", total: [150, 300], dist: [10, 70, 15, 5, 0], ref: ["who"],
    note: "WHO 권고: 주 150–300분 중강도(대략 Z2–Z3) 또는 75–150분 고강도.",
    week: ["Z2 30분", "근력", "Z2 30분", "휴식", "Z3 20분", "Z2 40분", "휴식"] },
  polarized: { name: "지구력(80/20 양극화)", total: [240, 420], dist: [20, 60, 5, 10, 5], ref: ["seiler"],
    note: "엘리트 지구력 선수의 훈련 강도 분포는 약 80% 저강도, 20% 고강도.",
    week: ["Z2 60분", "Z4 4×8분 인터벌", "Z1–2 45분", "휴식", "Z5 6×3분 인터벌", "Z2 90분 장거리", "Z1 30분"] },
  hypertrophy: { name: "근비대 병행", total: [60, 120], dist: [20, 70, 10, 0, 0], ref: ["wilson"],
    note: "유산소 빈도·시간이 늘수록 근비대·근력 간섭이 커짐. 저충격 Z2 위주로 짧게, 하체 운동일과 분리.",
    week: ["근력", "Z2 20분", "근력", "휴식", "근력", "Z2 30분 (자전거)", "휴식"] },
};
const ACTIVITY = [
  { max: 0, f: 1.2, label: "운동 거의 안 함" }, { max: 2, f: 1.375, label: "주 1–2회" },
  { max: 4, f: 1.55, label: "주 3–4회" }, { max: 6, f: 1.725, label: "주 5–6회" }, { max: 99, f: 1.9, label: "주 7회 이상" },
];
// 성별·나이가 비어 있는 회원(엑셀로 들여온 회원 등)도 화면이 깨지지 않게
const sexShort = (s) => (s === "M" ? "남" : s === "F" ? "여" : "성별 미입력");
const ageText = (a) => (a != null ? `${a}세` : "나이 미입력");
const BF_CLASS = {
  M: [[5, "필수지방"], [13, "운동선수"], [17, "피트니스"], [24, "평균"], [99, "비만"]],
  F: [[13, "필수지방"], [20, "운동선수"], [24, "피트니스"], [31, "평균"], [99, "비만"]],
};

/* ───────── 계산 함수 (모든 탭이 공유) ───────── */
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 9); // 기기 여러 대에서 만들어도 겹치지 않게
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const todayISO = () => iso(new Date());
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const r1 = (x) => Math.round(x * 10) / 10;
const ageOf = (birth) => {
  if (!birth) return null; const b = new Date(birth), n = new Date();
  let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a;
};
const hrMaxOf = (m) => {
  const a = ageOf(m.birth); if (m.hrFormula === "measured" && m.hrMaxMeasured) return +m.hrMaxMeasured;
  if (a == null) return null;
  if (m.hrFormula === "fox") return 220 - a; if (m.hrFormula === "gellish") return Math.round(207 - 0.7 * a);
  return Math.round(208 - 0.7 * a);
};
const zonesOf = (m) => {
  const max = hrMaxOf(m); if (!max) return [];
  const rest = +m.restingHR || 0, karv = m.zoneMethod !== "pct" && rest > 0;
  const bpm = (p) => Math.round(karv ? rest + p * (max - rest) : p * max);
  return ZONES.map((z) => ({ ...z, from: bpm(z.lo), to: bpm(z.hi) }));
};
const zoneForHR = (zones, hr) => { if (!zones.length || !hr) return null; let k = null; zones.forEach((z) => { if (hr >= z.from) k = z.z; }); return k; };
const F1RM = {
  epley: { name: "Epley", f: (w, r) => (r === 1 ? w : w * (1 + r / 30)), pct: (r) => (r === 1 ? 1 : 1 / (1 + r / 30)) },
  brzycki: { name: "Brzycki", f: (w, r) => w * 36 / (37 - r), pct: (r) => (37 - r) / 36 },
  lombardi: { name: "Lombardi", f: (w, r) => w * Math.pow(r, 0.1), pct: (r) => Math.pow(r, -0.1) },
};
const e1rm = (w, r, formula = "avg") => {
  if (!w || !r || r > 30) return 0;
  if (formula === "avg") return (F1RM.epley.f(w, r) + F1RM.brzycki.f(w, r) + F1RM.lombardi.f(w, r)) / 3;
  return F1RM[formula].f(w, r);
};
const pctFor = (r, formula = "avg") => formula === "avg" ? (F1RM.epley.pct(r) + F1RM.brzycki.pct(r) + F1RM.lombardi.pct(r)) / 3 : F1RM[formula].pct(r);
const roundTo = (x, step) => Math.round(x / step) * step;
const sessionTime = (s) => new Date(`${s.date}T${s.time || "19:00"}`);

function derive(db, memberId) {
  const m = db.members.find((x) => x.id === memberId);
  if (!m) return null;
  const meas = db.measurements.filter((x) => x.memberId === memberId).sort((a, b) => a.date.localeCompare(b.date));
  const latest = meas[meas.length - 1] || null;
  const sessions = db.sessions.filter((x) => x.memberId === memberId).sort((a, b) => sessionTime(b) - sessionTime(a));
  const age = ageOf(m.birth);
  const zones = zonesOf(m);

  // 신체 조성
  let body = null;
  if (latest) {
    const h = latest.heightCm / 100, w = +latest.weightKg;
    const fatKg = latest.bodyFatPct ? w * latest.bodyFatPct / 100 : null;
    const lbm = fatKg != null ? w - fatKg : null;
    const bmi = w / (h * h);
    const ffmi = lbm ? lbm / (h * h) : null;
    const cls = latest.bodyFatPct && BF_CLASS[m.sex] ? BF_CLASS[m.sex].find(([mx]) => latest.bodyFatPct <= mx)[1] : null;
    body = { ...latest, fatKg, lbm, bmi, ffmi, ffmiN: ffmi ? ffmi + 6.1 * (1.8 - h) : null, cls };
  }

  // 활동계수: 운동 일지 최근 14일 → 주당 세션 수
  const since14 = new Date(); since14.setDate(since14.getDate() - 14);
  const recent14 = sessions.filter((s) => sessionTime(s) >= since14).length;
  const perWeek = recent14 / 2;
  const autoAct = ACTIVITY.find((a) => perWeek <= a.max);
  const actFactor = m.activityMode === "manual" ? +m.activityManual : autoAct.f;

  // 대사량
  let energy = null;
  if (body && age != null) {
    const mif = 10 * body.weightKg + 6.25 * body.heightCm - 5 * age + (m.sex === "M" ? 5 : -161);
    const km = body.lbm ? 370 + 21.6 * body.lbm : null;
    const method = km ? "katch" : "mifflin";
    const bmr = km || mif;
    const tdee = bmr * actFactor;
    const g = GOALS[m.goal];
    let target = tdee * (1 + g.kcal);
    const floored = target < bmr; if (floored) target = bmr;
    const baseProtein = body.lbm ? g.protLbm * body.lbm : g.protKg * body.weightKg;
    const style = DIET_STYLES[m.dietStyle] ? m.dietStyle : "balanced";
    const styles = Object.fromEntries(Object.keys(DIET_STYLES).map((k) => [k, macrosFor(k, target, baseProtein, m.sex, body.weightKg)]));
    const { protein, carb, fat } = styles[style];
    const ea = body.lbm ? target / body.lbm : null; // 운동 소비 제외 전 값 (상한 추정)
    const weekly = ((target - tdee) * 7) / 7700;
    energy = { mif, km, method, bmr, tdee, target, floored, protein, fat, carb, ea, weekly, goal: g, style, styles, baseProtein };
  }

  // 운동 기록 → 1RM 추정 & 부위별 볼륨/회복
  const best = {}; // exId -> {e1rm, w, r, rir, date}
  const history = {}; // exId -> [{date, e1rm}]
  const names = {}; // 종목 키 -> 이름
  sessions.slice().reverse().forEach((s) => s.entries.forEach((en) => {
    if (en.kind !== "strength" || entryCat(en) === "pilates") return;
    let top = 0, topSet = null;
    en.sets.forEach((st) => {
      const reps = +st.r + (+st.rir || 0); const v = e1rm(+st.w, reps);
      if (v > top) { top = v; topSet = st; }
    });
    if (!top) return;
    const k = exKey(en); names[k] = exName(en);
    (history[k] = history[k] || []).push({ date: s.date, e1rm: top });
    if (!best[k] || top > best[k].e1rm) best[k] = { e1rm: top, ...topSet, date: s.date };
  }));

  const now = new Date(); const since7 = new Date(); since7.setDate(since7.getDate() - 7);
  const weekly = Object.fromEntries(Object.keys(MUSCLES).map((k) => [k, { sets: 0, days: new Set() }]));
  const recovery = {};
  Object.keys(MUSCLES).forEach((k) => {
    for (const s of sessions) {
      let eff = 0, minRir = 9;
      s.entries.forEach((en) => {
        if (en.kind !== "strength") return; const ex = exDef(en); if (!ex) return;
        const wgt = ex.p.includes(k) ? 1 : ex.s.includes(k) ? 0.5 : 0; if (!wgt) return;
        eff += wgt * en.sets.length; if (wgt === 1) en.sets.forEach((st) => { minRir = Math.min(minRir, +st.rir || 0); });
      });
      if (eff > 0) {
        const base = BASE_RECOVERY_H[MUSCLES[k].size];
        const need = base + (eff >= 8 ? 12 : 0) + (minRir <= 1 ? 12 : 0);
        const elapsed = (now - sessionTime(s)) / 36e5;
        recovery[k] = { last: s.date, eff, minRir, need, elapsed, pct: Math.min(1, Math.max(0, elapsed / need)), readyAt: new Date(sessionTime(s).getTime() + need * 36e5) };
        break;
      }
    }
  });
  sessions.filter((s) => sessionTime(s) >= since7).forEach((s) => s.entries.forEach((en) => {
    if (en.kind !== "strength") return; const ex = exDef(en); if (!ex) return;
    ex.p.forEach((k) => { if (!weekly[k]) return; weekly[k].sets += en.sets.length; weekly[k].days.add(s.date); });
    ex.s.forEach((k) => { if (!weekly[k]) return; weekly[k].sets += 0.5 * en.sets.length; });
  }));

  // 유산소: 평균 심박 → 존 (심박 탭의 존 정의를 그대로 사용)
  const zoneMin = [0, 0, 0, 0, 0];
  sessions.filter((s) => sessionTime(s) >= since7).forEach((s) => s.entries.forEach((en) => {
    if (en.kind !== "cardio") return; const z = zoneForHR(zones, +en.avgHR); if (z) zoneMin[z - 1] += +en.minutes;
  }));

  const privates = (db.privates || []).filter((x) => x.memberId === memberId); // 회원이 비공개로 둔 기록은 날짜만
  return { m, meas, latest, body, sessions, privates, age, zones, hrMax: hrMaxOf(m), perWeek, recent14, autoAct, actFactor, energy, best, history, names, weekly, recovery, zoneMin };
}

/* ───────── 샘플 데이터 ───────── */
function sampleDB() {
  const A = "m_minjun", B = "m_seoyeon";
  const st = (w, r, rir, n = 3) => Array.from({ length: n }, () => ({ w, r, rir }));
  const S = (memberId, ago, time, entries) => ({ id: uid(), memberId, date: daysAgo(ago), time, entries: entries.map((e) => ({ id: uid(), ...e })) });
  const str = (exId, sets) => ({ kind: "strength", exId, sets });
  const car = (mode, minutes, avgHR) => ({ kind: "cardio", mode, minutes, avgHR });
  return {
    sample: true,
    exercises: DEFAULT_EXERCISES.map((e) => ({ ...e })),
    activeId: A,
    members: [
      { id: A, name: "김민준", sex: "M", birth: "1991-05-12", phone: "010-1234-5678", goal: "diet", restingHR: 62, hrFormula: "tanaka", zoneMethod: "karvonen", activityMode: "auto", activityManual: 1.55, meals: 4, memo: "허리 디스크 이력, 데드리프트 중량 주의" },
      { id: B, name: "이서연", sex: "F", birth: "1996-09-03", phone: "010-9876-5432", goal: "lean", restingHR: 58, hrFormula: "tanaka", zoneMethod: "karvonen", activityMode: "auto", activityManual: 1.55, meals: 3, memo: "하체·둔근 발달 희망" },
    ],
    measurements: [
      { id: uid(), memberId: A, date: daysAgo(56), heightCm: 178, weightKg: 83.2, smmKg: 35.9, bodyFatPct: 23.1 },
      { id: uid(), memberId: A, date: daysAgo(28), heightCm: 178, weightKg: 81.6, smmKg: 36.1, bodyFatPct: 21.4 },
      { id: uid(), memberId: A, date: daysAgo(2), heightCm: 178, weightKg: 80.3, smmKg: 36.3, bodyFatPct: 19.8 },
      { id: uid(), memberId: B, date: daysAgo(60), heightCm: 163, weightKg: 55.8, smmKg: 21.6, bodyFatPct: 27.4 },
      { id: uid(), memberId: B, date: daysAgo(30), heightCm: 163, weightKg: 56.3, smmKg: 22.2, bodyFatPct: 26.3 },
      { id: uid(), memberId: B, date: daysAgo(3), heightCm: 163, weightKg: 56.9, smmKg: 22.8, bodyFatPct: 25.4 },
    ],
    sessions: [
      S(A, 13, "19:30", [str("bench", st(70, 8, 2)), str("ohp", st(40, 8, 2)), str("pushdown", st(25, 12, 1))]),
      S(A, 11, "19:30", [str("squat", st(90, 6, 2)), str("rdl", st(70, 10, 2)), str("calf", st(60, 15, 1))]),
      S(A, 10, "07:00", [car("러닝", 40, 138)]),
      S(A, 9, "19:30", [str("row", st(65, 10, 2)), str("latpull", st(55, 10, 1)), str("curl", st(30, 12, 1))]),
      S(A, 6, "19:30", [str("bench", st(72.5, 8, 1, 4)), str("incline_db", st(26, 10, 1)), str("lateral", st(10, 15, 1)), str("pushdown", st(27.5, 12, 1))]),
      S(A, 5, "07:00", [car("사이클", 45, 132)]),
      S(A, 4, "19:30", [str("squat", st(95, 5, 1, 4)), str("legpress", st(160, 12, 2)), str("legcurl", st(40, 12, 1)), str("calf", st(60, 15, 1))]),
      S(A, 3, "07:00", [car("인터벌 러닝", 25, 162)]),
      S(A, 2, "19:30", [str("deadlift", st(120, 5, 2)), str("pullup", st(0, 8, 1)), str("row", st(67.5, 10, 1)), str("curl", st(32.5, 10, 1))]),
      S(A, 1, "20:00", [str("bench", [{ w: 75, r: 8, rir: 1 }, { w: 75, r: 7, rir: 0 }, { w: 70, r: 9, rir: 1 }]), str("dip", st(0, 12, 2)), str("cablecrunch", st(30, 15, 2))]),
      S(B, 12, "12:00", [str("squat", st(45, 10, 2)), str("hipthrust", st(70, 10, 2)), str("legcurl", st(25, 12, 2))]),
      S(B, 10, "12:00", [str("latpull", st(30, 12, 2)), str("ohp", st(20, 10, 2)), str("lateral", st(4, 15, 1))]),
      S(B, 8, "07:30", [car("러닝", 35, 150)]),
      S(B, 5, "12:00", [str("squat", st(50, 8, 2, 4)), str("hipthrust", st(80, 10, 1, 4)), str("rdl", st(40, 10, 2))]),
      S(B, 3, "12:00", [str("latpull", st(32.5, 10, 1)), str("row", st(30, 12, 2)), str("incline_db", st(8, 12, 1)), str("curl", st(12.5, 12, 1))]),
      S(B, 1, "12:00", [str("hipthrust", st(85, 8, 1, 4)), str("legpress", st(90, 12, 1)), str("calf", st(30, 15, 1)), str("cablecrunch", st(20, 15, 2))]),
      S(B, 0, "07:30", [car("사이클", 30, 141)]),
    ],
  };
}

/* ───────── 저장소 (단일 원천) ───────── */
const KEY = "crackgym.guide.v1"; // 이전 화면과 같은 이름: 로그인과 이 기기 기록이 그대로 이어짐
const Store = createContext(null);
function loadDB() {
  try { const raw = localStorage.getItem(KEY); if (raw) { const x = JSON.parse(raw); if (!x.exercises) x.exercises = DEFAULT_EXERCISES.map((e) => ({ ...e }));
      else if (!x.pilatesSeeded) { const have = new Set(x.exercises.map((e) => e.id)); x.exercises = x.exercises.map((e) => ({ ...e, cat: e.cat || "gym" })).concat(DEFAULT_EXERCISES.filter((e) => e.cat === "pilates" && !have.has(e.id)).map((e) => ({ ...e }))); }
      x.pilatesSeeded = true;
      if (!x.catalogSeeded) { const nk = (e) => e.name.replace(/\s/g, ""), have = new Set(x.exercises.flatMap((e) => [e.id, nk(e)])); x.exercises = x.exercises.concat(CATALOG.filter((e) => !have.has(e.id) && !have.has(nk(e))).map((e) => ({ ...e }))); }
      x.catalogSeeded = true;
      // 헬스와 필라테스는 같은 이름이 따로 있을 수 있어 필라테스 안에서만 겹치는지 봄
      if (!x.pilatesCatalogSeeded) { const nk = (e) => e.name.replace(/\s/g, ""), have = new Set(x.exercises.flatMap((e) => (e.cat === "pilates" ? [e.id, nk(e)] : [e.id]))); x.exercises = x.exercises.concat(PILATES_CATALOG.filter((e) => !have.has(e.id) && !have.has(nk(e))).map((e) => ({ ...e }))); }
      x.pilatesCatalogSeeded = true; return x; } } catch (e) {}
  return sampleDB();
}
function useStore() { return useContext(Store); }

/* ───────── 서버 저장 (Supabase) · 로그인 ─────────
   저장 원칙은 그대로: 회원 / 인바디 / 운동 세션 3개만 서버 DB에 두고, 나머지는 기기에서 계산.
   모든 수정은 update() 한 곳을 거치므로, 바뀐 행만 골라 서버로 보냅니다(0.7초 모아서). */
// 서버 주소와 공개(anon) 키. 비워 두면 앱의 [계정 > 서버 설정]에서 넣을 수 있습니다(기기에 기억).
const SUPABASE_URL = "https://iriblzwkqukvqzhbexwz.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlyaWJsendrcXVrdnF6aGJleHd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwNjgzNTEsImV4cCI6MjExMDY0NDM1MX0.MJrG0CFbSWop5GG3Dkl33CWdKJB0o6yY3VgKcBIAXns"; // 공개용 anon 키 (접근 제한은 DB 규칙이 담당)
const ACT_KEY = KEY + ".act"; // 마스터가 접속 중인 센터
const CFG_KEY = KEY + ".server", LOCAL_ONLY_KEY = KEY + ".localOnly", ACTIVE_KEY = KEY + ".active", UPLOADED_KEY = KEY + ".uploaded";
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
/* 스토어 앱(Capacitor로 감싼 안드로이드·iOS 앱)인지. 스토어 앱에서는 결제·가격·결제 안내를 보이지 않음(애플 3.1.3(f) 무료 독립 앱).
   강사 구독은 웹사이트에서만 결제. 안내서·약관은 웹 주소로 열어 휴대폰 브라우저에서 보임 */
const STORE_APP = typeof window !== "undefined" && !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const WEB_BASE = "https://tempt-fit.github.io/";
const webUrl = (p) => (STORE_APP ? WEB_BASE + p : p);
const upgradeHint = () => (STORE_APP ? "" : billingOn() ? " 오른쪽 위 내 메뉴 › 마이페이지 › 내 구독에서 등급을 올려 주세요." : " 오른쪽 위 내 메뉴 › 마이페이지 › 센터에 들어가기에서 센터 강사 코드를 넣으면 제한 없이 등록할 수 있어요.");
/* 뒤로가기 (안드로이드 뒤로 버튼): 열린 창·하위 화면을 위에서부터 하나씩 닫음. 다 닫혔으면 App이 이전 탭으로 */
/* 넓은 화면(데스크탑 웹, 1024px 이상)인지. head.html의 데스크탑 배치와 같은 기준 */
const WIDE_MQ = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(min-width:1024px)") : null;
function useWide() {
  const [w, setW] = useState(!!(WIDE_MQ && WIDE_MQ.matches));
  useEffect(() => { if (!WIDE_MQ) return; const f = () => setW(WIDE_MQ.matches); f(); if (WIDE_MQ.addEventListener) { WIDE_MQ.addEventListener("change", f); return () => WIDE_MQ.removeEventListener("change", f); } WIDE_MQ.addListener(f); return () => WIDE_MQ.removeListener(f); }, []);
  return w;
}
/* 화면 모드(다크·파스텔). 색은 head.html의 변수 두 벌, 적용은 head.html의 temptTheme(). 이 기기에 저장하고, 로그인하면 계정(user_metadata.theme)에도 저장해 다른 기기에서도 같음 */
const THEME_KEY = KEY + ".theme", THEMES = [["dark", "다크 모드"], ["pastel", "파스텔 모드"]];
const curTheme = () => (document.documentElement.dataset.theme === "pastel" ? "pastel" : "dark");
const applyTheme = (t) => { window.temptTheme(t); lsSet(THEME_KEY, t); window.dispatchEvent(new Event("tempt-theme")); };
let themeSaving = 0; // 저장 중에는 계정에 있던 예전 값으로 되돌리지 않음
function ThemeCard({ srv }) {
  const [t, setT] = useState(curTheme), [err, setErr] = useState("");
  useEffect(() => { const f = () => setT(curTheme()); window.addEventListener("tempt-theme", f); return () => window.removeEventListener("tempt-theme", f); }, []);
  const pick = async (k) => {
    const old = curTheme(); if (k === old) return;
    setErr(""); applyTheme(k);
    if (!srv) return;
    const n = ++themeSaving;
    let error; try { ({ error } = await srv.sb.auth.updateUser({ data: { theme: k } })); } catch (e) { error = e; }
    if (n !== themeSaving) return; // 그 사이 다시 고름
    themeSaving = 0;
    if (error) { applyTheme(old); setErr("저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); }
  };
  return (
    <Card title="개인 설정 · 화면 모드">
      <div className="modes" role="radiogroup" aria-label="화면 모드" id="theme-pick">
        {THEMES.map(([k, l]) => <button type="button" key={k} role="radio" aria-checked={t === k} data-mode={k} className={"mode" + (t === k ? " on" : "")} onClick={() => pick(k)}>
          <span className={"mode-pv " + k} aria-hidden="true"><i /><i /><span><i /><i /><i /></span></span>
          <span>{l}{t === k && <span aria-hidden="true">✓</span>}</span></button>)}
      </div>
      {err ? <p className="small errtxt" role="alert">{err}</p> : <p className="small muted" style={{ marginTop: 8 }}>{srv ? "누르면 바로 바뀌고, 같은 계정으로 로그인한 다른 기기에도 적용돼요." : "누르면 바로 바뀌고, 이 기기에 저장돼요."}</p>}
    </Card>
  );
}
const BACK = [];
function useBack(fn, on = true) {
  const ref = useRef(fn); ref.current = fn;
  useEffect(() => {
    if (!on) return;
    const h = () => ref.current(); BACK.push(h);
    return () => { const i = BACK.lastIndexOf(h); if (i >= 0) BACK.splice(i, 1); };
  }, [on]);
}
/* 안내서·용어집·약관을 앱 안 창으로 열기 (스토어 앱은 앱에 같이 넣은 파일, 웹은 같은 사이트 파일). 창 밖으로 나가지 않아 뒤로가기로 돌아옴 */
const openDoc = (path) => { try { window.dispatchEvent(new CustomEvent("tempt-doc", { detail: path })); } catch (e) {} };
function DocLink({ path, inApp = STORE_APP, children, ...rest }) {
  return <a href={webUrl(path)} target="_blank" rel="noopener" {...rest} onClick={inApp ? (e) => { e.preventDefault(); e.stopPropagation(); openDoc(path); } : undefined}>{children}</a>;
}
function DocViewer({ path, onClose }) {
  useBack(onClose);
  const title = path.startsWith("guide/glossary") ? "용어집" : path.startsWith("guide/") ? "안내서" : (LEGAL.find(([k]) => path.startsWith("legal/" + k)) || [0, "안내"])[1];
  return (
    <div className="sheet docview" role="dialog" aria-modal="true" id="docview">
      <div className="sheet-h"><b>{title}</b><button className="btn ghost small" id="doc-close" onClick={onClose}>닫기</button></div>
      <iframe title={title} src={path} onLoad={(e) => { try {
        const d = e.target.contentDocument; d.documentElement.setAttribute("data-theme", curTheme() === "pastel" ? "light" : "dark");
        d.addEventListener("click", (ev) => { const a = ev.target.closest && ev.target.closest("a"); if (a && /^\.\.\/?$/.test(a.getAttribute("href") || "")) { ev.preventDefault(); onClose(); } }); // 약관의 ‘앱으로’ 링크 = 창 닫기
      } catch (x) {} }} />
    </div>
  );
}
/* 푸시 알림 (스토어 앱만): Firebase 메시징으로 기기 토큰을 받아 서버 push_tokens에 저장. 알림이 생기면 서버(push 함수)가 보냄 */
const PUSH_KEY = KEY + ".push";
let fcmPlugin = null;
const fcm = () => (STORE_APP && window.Capacitor.registerPlugin ? (fcmPlugin = fcmPlugin || window.Capacitor.registerPlugin("FirebaseMessaging")) : null);
async function pushOn(sb, onTap, onArrive) {
  const m = fcm(); if (!m || !sb) return;
  try {
    let p = await m.checkPermissions();
    if (p.receive === "prompt" || p.receive === "prompt-with-rationale") p = await m.requestPermissions();
    if (p.receive !== "granted") return;
    const { token } = await m.getToken();
    if (token) { await sb.rpc("save_push_token", { tok: token, plat: window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : "" }); lsSet(PUSH_KEY, token); }
    if (!pushOn.bound) {
      pushOn.bound = true;
      m.addListener("notificationActionPerformed", () => onTap && onTap());
      m.addListener("notificationReceived", () => onArrive && onArrive());
      m.addListener("tokenReceived", (e) => { if (e && e.token) { lsSet(PUSH_KEY, e.token); sb.rpc("save_push_token", { tok: e.token, plat: window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : "" }); } });
    }
  } catch (e) {}
}
async function pushOff(sb) { const t = lsGet(PUSH_KEY); if (!t || !sb || !STORE_APP) return; try { await sb.rpc("drop_push_token", { tok: t }); } catch (e) {} lsSet(PUSH_KEY, null); }
function serverCfg() {
  try { const c = JSON.parse(lsGet(CFG_KEY) || "null"); if (c && c.url && c.key) return c; } catch (e) {}
  return SUPABASE_URL && SUPABASE_ANON_KEY ? { url: SUPABASE_URL, key: SUPABASE_ANON_KEY, builtIn: true } : null;
}
// 자동 로그인: 켜면 로그인 정보를 이 기기에 계속 저장(localStorage), 끄면 브라우저(앱)를 닫을 때 지워지는 sessionStorage에만
const REMEMBER_KEY = KEY + ".remember";
const rememberOn = () => { try { return localStorage.getItem(REMEMBER_KEY) !== "0"; } catch (e) { return true; } };
const setRemember = (on) => { try { localStorage.setItem(REMEMBER_KEY, on ? "1" : "0"); } catch (e) {} };
const authStore = {
  getItem: (k) => { try { return (rememberOn() ? localStorage : sessionStorage).getItem(k); } catch (e) { return null; } },
  setItem: (k, v) => { try { const on = rememberOn(); (on ? localStorage : sessionStorage).setItem(k, v); (on ? sessionStorage : localStorage).removeItem(k); } catch (e) {} },
  removeItem: (k) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} },
};
/* ── 간편 로그인 (카카오·네이버·구글·애플) ──
   SOCIAL_LOGINS에 넣은 것만 버튼이 보임. 비어 있으면 이메일 로그인만 (켜는 순서: README 5번).
   웹은 로그인 페이지로 갔다가 돌아오고, 스토어 앱은 휴대폰의 안전한 브라우저 창을 열었다가 APP_LOGIN_URL로 돌아옴. 아이폰 앱의 애플 로그인만 아이폰 기본 창(AppleSignIn 플러그인) */
const SOCIAL_LOGINS = []; // 공개할 때: ["kakao", "naver", "google", "apple"]
const SOCIAL = { kakao: { id: "kakao", name: "카카오" }, naver: { id: "custom:naver", name: "네이버" }, google: { id: "google", name: "Google" }, apple: { id: "apple", name: "Apple" } };
const APP_LOGIN_URL = "com.temptpt.app://login";
const OAUTH_KEY = KEY + ".oauth";
const IOS_APP = STORE_APP && !!window.Capacitor.getPlatform && window.Capacitor.getPlatform() === "ios";
const socialOn = () => {
  const c = serverCfg(), L = ((c && Array.isArray(c.social) && c.social) || SOCIAL_LOGINS).filter((k) => SOCIAL[k]);
  const rest = L.filter((k) => k !== "apple");
  return IOS_APP && L.includes("apple") ? ["apple", ...rest] : rest; // 애플은 아이폰 앱에만(심사 규정 4.8), 웹·안드로이드에는 안 보임
};
const socialKeyOf = (id) => Object.keys(SOCIAL).find((k) => SOCIAL[k].id === id || k === id);
const appPlugin = (name) => (STORE_APP && window.Capacitor.registerPlugin ? (appPlugin[name] = appPlugin[name] || window.Capacitor.registerPlugin(name)) : null);
const social = { back: null, name: "", key: "" }; // back: 로그인 페이지에서 돌아온 결과 { key, link, ok, msg }, name: 애플이 처음 한 번만 주는 이름, key: 방금 로그인한 서비스
function socialMsg(key, text) {
  const nm = SOCIAL[key] ? SOCIAL[key].name : "간편";
  if (/access_denied|cancel/i.test(text)) return `${nm} 로그인을 취소했어요.`;
  if (/identity_already_exists|already linked/i.test(text)) return `이 ${nm} 로그인은 이미 다른 TEMPT PT 계정에 쓰고 있어요. 그 계정으로 로그인해 연결을 해제하거나 계정을 삭제한 뒤 다시 연결해 주세요.`;
  if (/email/i.test(text)) return `${nm}에서 이메일을 받지 못했어요. 이메일 제공에 동의하고 다시 시도해 주세요.`;
  return `${nm} 로그인을 마치지 못했어요. 잠시 뒤 다시 시도해 주세요.`;
}
// 돌아온 주소에서 결과 읽기. 이 기기에서 시작한 로그인이 아니면 null
function socialRead(href) {
  let w = null; try { w = JSON.parse(lsGet(OAUTH_KEY) || "null"); } catch (e) {}
  lsSet(OAUTH_KEY, null);
  if (!w || !SOCIAL[w.key]) return null;
  const u = new URL(href), h = new URLSearchParams(u.hash.slice(1)), get = (k) => u.searchParams.get(k) || h.get(k) || "";
  if (get("error") || get("error_code")) return { ...w, ok: false, msg: socialMsg(w.key, [get("error"), get("error_code"), get("error_description")].join(" ")) };
  return get("code") ? { ...w, ok: true, code: get("code") } : null;
}
if (typeof window !== "undefined" && !STORE_APP) try {
  social.back = socialRead(window.location.href);
  if (social.back) social.key = social.back.key;
  if (social.back && !social.back.ok) window.history.replaceState(null, "", window.location.pathname);
} catch (e) {}
async function socialStart(sb, key, link) {
  if (key === "apple" && !link && IOS_APP) { await appleNative(sb); return; }
  const arg = { provider: SOCIAL[key].id, options: { redirectTo: STORE_APP ? APP_LOGIN_URL : window.location.origin + window.location.pathname, skipBrowserRedirect: true, ...(key === "google" ? { queryParams: { prompt: "select_account" } } : {}) } };
  const { data, error } = link ? await sb.auth.linkIdentity(arg) : await sb.auth.signInWithOAuth(arg);
  if (error) throw error;
  lsSet(OAUTH_KEY, JSON.stringify({ key, link: !!link }));
  if (STORE_APP) await appPlugin("Browser").open({ url: data.url }); else window.location.assign(data.url);
}
async function appleNative(sb) {
  let r; try { r = await appPlugin("AppleSignIn").authorize(); } catch (e) { throw new Error(socialMsg("apple", String((e && (e.code || e.message)) || ""))); }
  social.name = r.name || ""; social.key = "";
  const { error } = await sb.auth.signInWithIdToken({ provider: "apple", token: r.identityToken, nonce: r.nonce });
  if (error) throw error;
  appleCall(sb, { action: "save", code: r.authorizationCode });
}
// 스토어 앱: 브라우저 창에서 앱으로 돌아왔을 때
async function socialReturn(sb, url) {
  if (!String(url || "").startsWith(APP_LOGIN_URL)) return null;
  const b = socialRead(url);
  try { await appPlugin("Browser").close(); } catch (e) {}
  if (!b || !b.ok) return b;
  social.key = b.key;
  const { error } = await sb.auth.exchangeCodeForSession(b.code);
  return error ? { ...b, ok: false, msg: socialMsg(b.key, "") } : b;
}
// 애플 연결 보관·해제 (Edge Function apple). 실패해도 로그인·삭제는 계속
async function appleCall(sb, body) { try { const { data, error } = await sb.functions.invoke("apple", { body }); return error ? null : data; } catch (e) { return null; } }
const usesApple = (user) => (((user && user.app_metadata) || {}).providers || []).includes("apple");
const loginLabel = (user) => user.email || ((((user.app_metadata || {}).providers || []).map(socialKeyOf).filter(Boolean).map((k) => SOCIAL[k].name + " 로그인"))[0] || "간편 로그인");
const SOCIAL_ICON = {
  kakao: <path fill="#000" d="M12 3C6.5 3 2 6.5 2 10.8c0 2.8 1.9 5.2 4.7 6.6l-1 3.6c-.1.4.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.5 10-7.9S17.5 3 12 3z" />,
  naver: <path fill="#fff" transform="translate(4 4) scale(.667)" d="M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845Z" />,
  google: <g transform="scale(.5)"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></g>,
  apple: <path fill="#000" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />,
};
const SocialIcon = ({ k, size = 20 }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{SOCIAL_ICON[k]}</svg>;
function SocialButtons({ sb, onMsg, remember }) {
  const [busy, setBusy] = useState("");
  const list = socialOn();
  useEffect(() => { // 로그인 페이지에서 그냥 돌아오거나 창을 닫으면 버튼을 다시 켬
    const f = () => setBusy(""); window.addEventListener("pageshow", f);
    const B = appPlugin("Browser"); let hd; try { hd = B && B.addListener && B.addListener("browserFinished", f); } catch (e) {}
    return () => { window.removeEventListener("pageshow", f); Promise.resolve(hd).then((h) => h && h.remove && h.remove()).catch(() => {}); };
  }, []);
  if (!list.length) return null;
  const go = async (k) => {
    setBusy(k); onMsg(null); setRemember(remember);
    try { await socialStart(sb, k); if (k === "apple" && IOS_APP) setBusy(""); } catch (e) { setBusy(""); onMsg({ err: true, t: errMsg(e) }); }
  };
  return (
    <div className="social" id="a-social">
      {list.map((k) => <button key={k} type="button" className={"sbtn " + k} data-social={k} disabled={!!busy} onClick={() => go(k)}><SocialIcon k={k} /><span>{busy === k ? "잠시만요…" : `${SOCIAL[k].name}로 계속하기`}</span></button>)}
      <p className="small muted center">이미 이메일로 가입했다면 이메일로 로그인한 뒤 계정 · 저장 창에서 연결하세요.</p>
      <div className="ordiv"><span>또는 이메일로</span></div>
    </div>
  );
}
/* 간편 로그인으로 처음 들어온 사람: 회원·강사와 이름을 한 번만 정함 (서버 finish_signup) */
function FinishSignup({ sb, user, profile, onDone, onLogout, onRemoved }) {
  const [role, setRole] = useState(""), [name, setName] = useState(profile.display_name || social.name || "");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [old, setOld] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setMsg("");
    if (!role) { setMsg("회원인지 강사인지 골라 주세요."); return; }
    if (!name.trim()) { setMsg("이름을 입력하세요."); return; }
    setBusy(true);
    const { error } = await sb.rpc("finish_signup", { r: role, nm: name.trim() });
    if (error && !/already_setup/.test(error.message || "")) { setMsg(errMsg(error)); setBusy(false); return; }
    await onDone(); setBusy(false);
  };
  // 이미 이메일 계정이 있는 사람: 방금 생긴 빈 계정을 지우고 이메일로 로그인하게
  const drop = async () => {
    setBusy(true); setMsg("");
    if (usesApple(user)) await appleCall(sb, { action: "revoke" });
    const { error } = await sb.rpc("delete_my_account");
    if (error) { setMsg(errMsg(error)); setBusy(false); return; }
    onRemoved();
  };
  return (
    <div className="app">
      <header className="top"><div className="brand"><img src={window.TEMPT_MARK} alt="" className="mark" /><div className="wm"><b>TEMPT</b><small>PILATES &amp; PT</small></div></div></header>
      <main className="main"><div className="stack authwrap">
        <Card title="처음 오셨네요">
          <form className="form" onSubmit={save} noValidate id="finish">
            <Field label="나는"><Seg value={role} options={[["member", "회원"], ["trainer", "강사"]]} onChange={setRole} small /></Field>
            <p className="small muted" id="fin-hint">{role === "member" ? "다음 화면에서 강사에게 받은 초대 코드를 넣으면 연결돼요. 코드가 없어도 혼자 기록할 수 있어요." : role === "trainer" ? "회원을 등록하고 초대 코드를 보내 연결해요." : "한 번 정하면 바꿀 수 없어요."}</p>
            <Field label="이름"><input id="fin-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
            {msg && <p className="small errtxt" id="fin-msg" role="status">{msg}</p>}
            <button className="btn" type="submit" id="fin-go" disabled={busy}>{busy ? "잠시만요…" : "시작하기"}</button>
            <p className="small muted center">시작하면 <LegalLinks keys={["terms", "privacy"]} />에 동의하는 것으로 봐요.</p>
          </form>
        </Card>
        <Card title="이미 이메일로 가입했나요?">
          {!old ? <><p className="small muted">새로 시작하지 않고 쓰던 계정에 이 로그인을 연결할 수 있어요.</p><button className="btn ghost small" id="fin-old" onClick={() => setOld(true)}>쓰던 계정에 연결하기</button></> :
          <><p className="small">방금 만들어진 빈 계정을 지우고 로그인 화면으로 가요. 이메일로 로그인한 뒤 계정 · 저장 창의 로그인 방법에서 연결하세요.</p>
            <div className="row wrap"><button className="btn small" id="fin-old-ok" disabled={busy} onClick={drop}>이메일로 로그인하기</button><button className="btn ghost small" disabled={busy} onClick={() => setOld(false)}>취소</button></div></>}
        </Card>
        <div className="row center"><button className="linkbtn" onClick={onLogout}>로그아웃</button></div>
      </div></main>
    </div>
  );
}
/* 간편 로그인으로 가입한 사람이 이메일·비밀번호로도 로그인할 수 있게.
   이메일이 없는 계정(네이버)은 이메일도 넣고, 메일의 링크를 눌러야 그 이메일로 로그인됨. 비밀번호를 만들었는지는 user_metadata.pw로 표시(화면 안내용) */
function PasswordForm({ sb, user, onDone, onCancel }) {
  const [email, setEmail] = useState(user.new_email || ""), [pw, setPw] = useState(""), [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const save = async (e) => {
    e.preventDefault(); setErr("");
    const m = email.replace(/\s+/g, "");
    if (!user.email && !/^[^@]+@[^@]+\.[^@]+$/.test(m)) { setErr("이메일 주소를 정확히 입력하세요. 예: name@gmail.com"); return; }
    if (pw.length < 6) { setErr("비밀번호는 6자 이상으로 입력하세요."); return; }
    if (pw !== pw2) { setErr("두 비밀번호가 서로 달라요."); return; }
    setBusy(true);
    const { data, error } = await sb.auth.updateUser({ password: pw, data: { pw: true }, ...(user.email ? {} : { email: m }) });
    setBusy(false);
    if (error) { setErr(/already.*registered/i.test(error.message || "") ? "이 이메일은 다른 TEMPT PT 계정에서 쓰고 있어요. 다른 이메일을 넣어 주세요." : errMsg(error)); return; }
    onDone(data.user, user.email ? "비밀번호를 저장했어요. 이제 이메일과 비밀번호로도 로그인할 수 있어요." : `${m}로 보낸 메일의 링크를 누르면 이메일로도 로그인할 수 있어요. 메일이 안 보이면 스팸함도 확인해 주세요.`);
  };
  return (
    <form className="form" onSubmit={save} noValidate id="pw-form">
      {user.email ? <p className="small muted">로그인할 이메일: {user.email}</p> : <Field label="이메일"><input id="pw-email" type="email" inputMode="email" autoCapitalize="off" autoCorrect="off" spellCheck="false" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>}
      <Field label="새 비밀번호" hint="6자 이상"><input id="pw-new" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
      <Field label="한 번 더 입력"><input id="pw-again" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></Field>
      {err && <p className="small errtxt" id="pw-msg" role="status">{err}</p>}
      <div className="row"><button className="btn small" type="submit" id="pw-save" disabled={busy}>{busy ? "잠시만요…" : "저장"}</button><button className="btn ghost small" type="button" disabled={busy} onClick={onCancel}>취소</button></div>
    </form>
  );
}
/* 계정 · 저장 창: 로그인 방법 보기 · 연결 · 해제 (모든 계정 유형) */
function LoginMethodsCard({ srv, note }) {
  const [me, setMe] = useState(null), [pwOpen, setPwOpen] = useState(false), [busy, setBusy] = useState(""), [ask, setAsk] = useState(""), [msg, setMsg] = useState(note || null);
  const on = socialOn(), { sb } = srv;
  const load = async () => { const { data, error } = await sb.auth.getUser(); if (error) setMsg({ err: true, t: errMsg(error) }); else setMe(data.user); };
  const ids = me && (me.identities || []);
  useEffect(() => { if (on.length) load(); }, []);
  useEffect(() => { if (note) { setMsg(note); setBusy(""); load(); } }, [note]);
  useEffect(() => { const f = () => setBusy(""); window.addEventListener("pageshow", f); window.addEventListener("focus", f); return () => { window.removeEventListener("pageshow", f); window.removeEventListener("focus", f); }; }, []);
  if (!on.length) return null;
  const mail = (ids || []).find((x) => x.provider === "email"), of = (k) => (ids || []).find((x) => socialKeyOf(x.provider) === k);
  const hasPw = !!(me && (me.user_metadata || {}).pw);
  const list = on.includes("apple") || !of("apple") ? on : [...on, "apple"]; // 아이폰에서 연결한 애플은 웹·안드로이드에서도 보고 해제할 수 있음
  const link = async (k) => { setBusy(k); setMsg(null); try { await srv.flush(); await socialStart(sb, k, true); } catch (e) { setBusy(""); setMsg({ err: true, t: /manual linking/i.test(e.message || "") ? "지금은 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요." : errMsg(e) }); } };
  const unlink = async (k) => {
    setBusy(k); setMsg(null);
    const { error } = await sb.auth.unlinkIdentity(of(k));
    if (error) setMsg({ err: true, t: errMsg(error) });
    else { if (k === "apple") await appleCall(sb, { action: "revoke" }); await load(); setMsg({ t: `${SOCIAL[k].name} 로그인 연결을 해제했어요.` }); }
    setAsk(""); setBusy("");
  };
  return (
    <Card title="로그인 방법">
      <ul className="loginlist" id="acct-logins">
        {me && (mail ? <li data-login="email"><span className="grow">이메일<small className="muted">{me.email}</small></span><span className="pill ok">사용 중</span></li> :
          <li data-login="email"><span className="grow">이메일<small className="muted">{!hasPw ? "만들어 두면 이메일로도 로그인돼요" : me.email || `${me.new_email || "이메일"} · 메일 인증 기다리는 중`}</small></span>
            {!pwOpen && <button className={"btn small" + (hasPw ? " ghost" : "")} id="pw-open" disabled={!!busy} onClick={() => { setMsg(null); setPwOpen(true); }}>{!hasPw ? "비밀번호 만들기" : me.email ? "비밀번호 바꾸기" : "메일 다시 받기"}</button>}</li>)}
        {list.map((k) => <li key={k} data-login={k}><span className={"sico " + k}><SocialIcon k={k} size={16} /></span><span className="grow">{SOCIAL[k].name}</span>
          {!ids ? <span className="muted small">확인 중…</span> : !of(k) ? <button className="btn small" disabled={!!busy} onClick={() => link(k)}>{busy === k ? "여는 중…" : "연결"}</button> :
            ids.length < 2 ? <span className="pill ok">사용 중</span> : ask === k ? <><button className="btn danger small" disabled={!!busy} onClick={() => unlink(k)}>해제하기</button><button className="btn ghost small" disabled={!!busy} onClick={() => setAsk("")}>취소</button></> :
            <button className="btn ghost small" disabled={!!busy} onClick={() => setAsk(k)}>연결 해제</button>}</li>)}
      </ul>
      {pwOpen && <PasswordForm sb={sb} user={me} onCancel={() => setPwOpen(false)} onDone={(u, t) => { setPwOpen(false); if (u) setMe(u); setMsg({ t }); }} />}
      {msg && <p className={"small" + (msg.err ? " errtxt" : "")} id="acct-login-msg" role="status">{msg.t}</p>}
      <p className="small muted">연결해 두면 어느 쪽으로 로그인해도 같은 계정이 열려요.</p>
    </Card>
  );
}
let sbCache = null;
function getSB(cfg) {
  if (!cfg || !window.supabase) return null;
  if (!sbCache || sbCache.url !== cfg.url || sbCache.key !== cfg.key) {
    let client = null;
    try { client = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: KEY + ".auth", storage: authStore, ...(socialOn().length ? { flowType: "pkce" } : {}) } }); } catch (e) {}
    sbCache = { url: cfg.url, key: cfg.key, client };
  }
  return sbCache.client;
}
const USED_EMAIL = "이미 가입된 이메일이에요. 로그인해 주세요. 비밀번호가 없거나 기억나지 않으면 ‘비밀번호를 잊었어요’를 누르세요.";
function errMsg(e) {
  const s = String((e && (e.message || e.error_description)) || e || "");
  if (/fetch|network|load failed/i.test(s)) return "서버에 연결할 수 없습니다. 인터넷 연결과 서버 주소를 확인하세요.";
  if (/does not exist|PGRST20[25]|schema cache/i.test(s) || (e && (e.code === "42P01" || e.code === "PGRST205"))) return "서버에 표가 아직 없습니다. 안내서대로 schema.sql을 SQL Editor에서 실행하세요.";
  if (/Invalid login credentials/i.test(s)) return "이메일 또는 비밀번호가 맞지 않습니다.";
  if (/Email not confirmed/i.test(s)) return "메일 인증이 아직 안 됐습니다. 메일함이나 스팸함의 인증 링크를 누른 뒤 다시 로그인하세요.";
  if (/already registered|already been registered/i.test(s)) return USED_EMAIL;
  if (/different from the old password/i.test(s)) return "지금 쓰는 비밀번호와 달라야 해요.";
  if (/session.{0,12}missing|session_not_found/i.test(s)) return "링크의 기한이 지났어요. 재설정 메일을 다시 받아 주세요.";
  if (/not authorized|error sending/i.test(s)) return "지금은 메일을 보낼 수 없어요. 담당 강사나 센터에 말씀해 주세요.";
  if (/rate limit|too many/i.test(s)) return "잠시 뒤에 다시 시도해 주세요. 짧은 시간에 요청이 너무 많았습니다.";
  if (/Email address .* is invalid|invalid format|validate email/i.test(s)) return "이 이메일 주소는 쓸 수 없습니다. 다른 주소로 가입해 주세요.";
  if (/Signups not allowed/i.test(s)) return "지금은 새 가입이 막혀 있습니다. 잠시 뒤 다시 시도하세요.";
  if (/different from the old password/i.test(s)) return "지금 쓰는 비밀번호와 다르게 정해 주세요.";
  if (/not authorized|Error sending/i.test(s)) return "인증 메일을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.";
  if (/Password should be/i.test(s)) return "비밀번호는 6자 이상이어야 합니다.";
  if (/master_only/.test(s)) return "마스터만 할 수 있는 작업이에요.";
  if (/bad_signup_code/.test(s)) return "센터 강사 코드가 맞지 않아요. 관리자에게 받은 코드를 다시 확인하거나, 비워 두고 가입하세요.";
  if (/need_center_name/.test(s)) return "센터 이름을 입력하세요.";
  if (/already_staff/.test(s)) return "이미 센터에 소속된 계정이에요.";
  if (/has_member_record/.test(s)) return "회원으로 쓰던 계정은 관리자가 될 수 없어요. 다른 이메일로 관리자 가입을 해 주세요.";
  if (/trainer_only/.test(s)) return "강사 계정만 할 수 있어요.";
  if (/last_admin/.test(s)) return "이 센터의 하나뿐인 관리자라 바로 지울 수 없어요. 마스터에게 센터를 넘겨 달라고 한 뒤 지워 주세요.";
  if (/not_billable/.test(s)) return "결제할 수 있는 강사 계정이 아니에요.";
  if (/no_card/.test(s)) return "등록된 카드가 없어요. 카드를 먼저 등록해 주세요.";
  if (/not_paid/.test(s)) return "결제된 구독이 없어요. 먼저 구독해 주세요.";
  if (/use_upgrade|not_upgrade/.test(s)) return "높은 등급으로는 바로 올리기를 눌러 주세요.";
  if (/Database error saving new user/i.test(s)) return "가입 정보를 저장하지 못했어요. 잠시 뒤 다시 시도하세요.";
  if (/name_required/.test(s)) return "이름을 입력하세요.";
  if (/bad_role/.test(s)) return "회원인지 강사인지 골라 주세요.";
  if (/bad_trainer/.test(s)) return "이 회원의 담당 강사가 아니에요. 수업할 강사를 다시 골라 주세요.";
  if (/bad_package/.test(s)) return "이 수업에 쓸 수 없는 수강권이에요. 수강권을 다시 골라 주세요.";
  if (/not_allowed/.test(s)) return "이 작업을 할 권한이 없어요.";
  if (/noshow_future/.test(s)) return "노쇼는 수업 시작 시간이 지난 뒤에 체크할 수 있어요.";
  if (/past_cancel/.test(s)) return "이미 지난 일정은 취소할 수 없어요. 지우려면 삭제를 누르세요.";
  if (/already_done/.test(s)) return "이미 제출한 과제예요.";
  if (/need_time/.test(s)) return "시각을 정해 주세요.";
  if (/member_only/.test(s)) return "회원 계정만 할 수 있어요.";
  if (/title_taken|center_titles_center_id_name/.test(s)) return "같은 이름의 직책이 이미 있어요.";
  if (/pay_locked/.test(s)) return "급여가 다시 가려졌어요. 급여 비밀번호를 넣어 주세요.";
  if (/pay_types_name_idx/.test(s)) return "같은 이름의 근무 형태가 이미 있어요.";
  if (/pay_type_in_use/.test(s)) return "이 근무 형태인 직원이 있어요. 직원 정보에서 먼저 바꿔 주세요.";
  if (/last_pay_type/.test(s)) return "근무 형태는 하나 이상 있어야 해요.";
  if (/product_categories_name_idx/.test(s)) return "같은 이름의 종목이 이미 있어요.";
  if (/bad_category/.test(s)) return "이 센터에 없는 종목이에요. 새로고침하고 다시 골라 주세요.";
  if (/sold_kind/.test(s)) return "이미 판매한 상품은 횟수제·기간제를 바꿀 수 없어요. 새 상품을 만들어 주세요.";
  if (/bad_product/.test(s)) return "이 회원에게 쓸 수 없는 상품이에요. 새로고침하고 다시 골라 주세요.";
  if (/contract_changed/.test(s)) return "그 사이 계약 내용이 바뀌었어요. 다시 확인하고 서명해 주세요.";
  if (/contract_signed/.test(s)) return "이미 서명한 계약서예요.";
  if (/contract_no_price/.test(s)) return "센터가 결제 금액을 적은 뒤에 서명할 수 있어요.";
  if (/no_contract_form/.test(s)) return "쓸 수 있는 계약서가 없어요. 상품 관리 › 계약 관리에서 먼저 만들거나 켜 주세요.";
  if (/contract_rules/.test(s)) return "취소·변경은 0~100%, 홀딩 기준과 일수는 숫자로 적어 주세요.";
  if (/contract_forms_name_idx/.test(s)) return "같은 이름의 계약서가 이미 있어요.";
  if (/contract_biz/.test(s)) return "먼저 사업자 정보에 상호를 적어 주세요.";
  if (/form_used/.test(s)) return "이 계약서를 쓰는 상품이나 서명을 기다리는 회원이 있어 지울 수 없어요.";
  if (/form_kind/.test(s)) return "쓰고 있는 계약서는 횟수제·기간제를 바꿀 수 없어요.";
  if (/bad_form/.test(s)) return "이 상품에 쓸 수 없는 계약서예요. 새로고침하고 다시 골라 주세요.";
  if (/contract_blank/.test(s)) return "계약 내용의 [ ] 빈칸을 모두 채워 주세요.";
  if (/bad_signature/.test(s)) return "서명을 읽지 못했어요. 다시 써 주세요.";
  if (/member_limit/.test(s)) return "구독 등급의 회원 수 한도를 넘었어요." + upgradeHint();
  if (/master_cannot_delete/.test(s)) return "마스터 계정은 앱에서 지울 수 없어요.";
  if (/not_linked/.test(s)) return "연결된 회원·강사만 할 수 있어요.";
  if (/duplicate key|already pending|unique/i.test(s)) return "이미 보낸 요청이 있어요.";
  if (/not_pending|already_decided/.test(s)) return "이미 처리된 요청이에요.";
  if (/not_future|bad_schedule/.test(s)) return "이미 시작했거나 취소된 일정이에요.";
  if (/exceeded the maximum allowed size|Payload too large|413/i.test(s)) return "파일이 너무 큽니다. 50MB 이하로 올려 주세요.";
  if (/mime type|invalid_mime/i.test(s)) return "사진이나 영상 파일만 올릴 수 있습니다.";
  if (/invalid_code/.test(s)) return "코드가 맞지 않거나 이미 사용된 코드입니다.";
  if (/already_linked/.test(s)) return "이미 연결된 코드입니다.";
  if (/row-level security|permission denied/i.test(s)) return "이 기록을 바꿀 권한이 없습니다.";
  if (/Invalid API key|JWT/i.test(s)) return "서버 키가 맞지 않습니다. anon public 키를 다시 확인하세요.";
  return s || "알 수 없는 오류";
}

// 앱 객체 ↔ DB 행
const SERVER_ONLY = ["inviteCode", "linked", "trainerId", "trainerIds", "mine", "userId", "centers", "links"];
const ROLE_NAME = { trainer: "강사", member: "회원", admin: "관리자" };
const NO_CENTER = "none"; // 마스터가 고르는 "센터 없는 회원·개인 강사" 묶음
// 내가 맡은 회원인지: 담당 강사, 또는 지금 센터의 관리자. 회원 본인 기록은 아님
const isMyMember = (srv, m) => !m.mine && ((m.trainerIds || []).includes(srv.user.id) || (srv.admin && (m.centers || []).includes(srv.act)));
const myName = (srv) => srv.profile.display_name || loginLabel(srv.user);
const roleLabel = (srv) => (srv.master ? "마스터" : (srv.centerStaff.find((x) => x.id === srv.user.id) || {}).title || (srv.admin ? "관리자" : ROLE_NAME[srv.profile.role] || "회원"));
const BUCKET = "session-media", PHOTO_BUCKET = "trainer-photo"; // 강사 프로필 사진은 연결된 사람만 봄
const memberRow = (m) => { const data = { ...m }; delete data.id; delete data.name; SERVER_ONLY.forEach((k) => delete data[k]); return { id: m.id, name: m.name || "", data }; };
// 서버에서 온 회원에 빠진 값이 있어도 화면이 멈추지 않게 기본값으로 채움
const MEMBER_BLANK = { sex: "", birth: "", phone: "", goal: "maintain", restingHR: "", hrFormula: "tanaka", zoneMethod: "karvonen", activityMode: "auto", activityManual: 1.55, meals: 4, memo: "" };
const memberData = (x) => { const d = { ...MEMBER_BLANK, ...x }; return GOALS[d.goal] ? d : { ...d, goal: MEMBER_BLANK.goal }; };
const fromMemberRow = (r, me, links, cms = []) => ({ ...memberData(r.data || {}), id: r.id, name: r.name, inviteCode: r.invite_code, linked: !!r.user_id, userId: r.user_id || null, trainerId: r.trainer_id, trainerIds: links.filter((l) => l.member_id === r.id).map((l) => l.trainer_id), mine: r.user_id === me, links: links.filter((l) => l.member_id === r.id).map((l) => ({ t: l.trainer_id, c: l.center_id || null })), centers: cms.filter((c) => c.member_id === r.id).map((c) => c.center_id) });
// 기록마다 쓴 사람·쓴 시각·쓴 센터·공개 여부 (서버가 정하고 앱은 보여 주기만)
const recMeta = (r) => ({ centerId: r.center_id || null, isPublic: r.is_public !== false, by: r.created_by || null, createdAt: r.created_at || null });
const numOrNull = (v) => (v == null || v === "" || isNaN(+v) ? null : +v);
const measRow = (x) => ({ id: x.id, member_id: x.memberId, date: x.date, height_cm: numOrNull(x.heightCm), weight_kg: numOrNull(x.weightKg), smm_kg: numOrNull(x.smmKg), body_fat_pct: numOrNull(x.bodyFatPct), center_id: x.centerId || null });
const fromMeasRow = (r) => ({ id: r.id, memberId: r.member_id, date: String(r.date).slice(0, 10), heightCm: numOrNull(r.height_cm), weightKg: numOrNull(r.weight_kg), smmKg: numOrNull(r.smm_kg), bodyFatPct: numOrNull(r.body_fat_pct), ...recMeta(r) });
const sessRow = (s) => ({ id: s.id, member_id: s.memberId, date: s.date, time: s.time || null, entries: s.entries || [], trainer_ids: s.trainerIds || [], note: s.note || "", schedule_id: s.scheduleId || null, center_id: s.centerId || null });
const fromSessRow = (r) => ({ id: r.id, memberId: r.member_id, date: String(r.date).slice(0, 10), time: r.time || "", entries: r.entries || [], trainerIds: r.trainer_ids || [], note: r.note || "", scheduleId: r.schedule_id || null, assignmentId: r.assignment_id || null, ...recMeta(r) });
// 세션·과제에 붙은 사진·영상 경로 전부 (지운 기록의 파일을 저장소에서도 지우는 데 사용)
const mediaPaths = (db) => {
  const out = new Set();
  (db.sessions || []).forEach((s) => (s.entries || []).forEach((e) => (e.media || []).forEach((x) => out.add(x.path))));
  (db.exercises || []).forEach((e) => (e.media || []).forEach((x) => out.add(x.path)));
  (db.assignments || []).forEach((a) => (a.photos || []).forEach((x) => out.add(x.path)));
  return out;
};
const exRow = (e) => ({ id: e.id, name: e.name || "", category: exCat(e), muscles: e.p || [], muscles2: e.s || [], equipment: e.eq || "", note: e.note || "", media: e.media || [], center_id: e.center || null });
const fromExRow = (r) => ({ id: r.id, name: r.name, cat: r.category || "gym", p: r.muscles || [], s: r.muscles2 || [], eq: r.equipment || "", note: r.note || "", media: r.media || [], by: r.created_by || null, center: r.center_id || null, base: !r.created_by });
const mealRow = (x) => ({ id: x.id, member_id: x.memberId, date: x.date, slot: x.slot, name: x.name || "", amount: +x.amount || 1, unit: x.unit || "", kcal: +x.kcal || 0, carb: +x.carb || 0, protein: +x.protein || 0, fat: +x.fat || 0, sugar: x.sugar == null ? null : +x.sugar, food_id: x.foodId || null });
const fromMealRow = (r) => ({ id: r.id, memberId: r.member_id, date: String(r.date).slice(0, 10), slot: r.slot, name: r.name || "", amount: +r.amount || 1, unit: r.unit || "", kcal: +r.kcal || 0, carb: +r.carb || 0, protein: +r.protein || 0, fat: +r.fat || 0, sugar: r.sugar == null ? null : +r.sugar, foodId: r.food_id || null, ...recMeta(r) });
const TABLES = [["members", memberRow], ["measurements", measRow], ["sessions", sessRow], ["exercises", exRow], ["meals", mealRow]];
// 일정·패키지·요청·과제 (서버 함수와 직접 저장, 계산은 앱)
const fromPkgRow = (r) => ({ id: r.id, trainerId: r.trainer_id, centerId: r.center_id || null, memberId: r.member_id, total: r.total, perDays: r.per_days, startsOn: String(r.starts_on).slice(0, 10), expiresOn: String(r.expires_on).slice(0, 10), note: r.note || "", contractOn: !!r.contract_on, formId: r.form_id || null, productId: r.product_id || null, productName: r.product_name || "", price: r.price, firstTotal: r.first_total || null, kind: r.kind || "count", bookable: !!r.bookable, sales: r.counts_sales !== false, bundleId: r.bundle_id || null, bundleSame: !!r.bundle_same, createdAt: r.created_at });
const fromProdRow = (r) => ({ id: r.id, centerId: r.center_id, name: r.name || "", cat: r.category_id || "", total: r.total, days: r.valid_days, price: r.price, note: r.note || "", active: r.active !== false, share: r.share || "", shareN: r.share_count || "", kind: r.kind || "count", bookable: !!r.bookable, sales: r.counts_sales !== false, rentals: r.rentals || [], formId: r.form_id || null, createdAt: r.created_at });
const fromSchRow = (r) => ({ id: r.id, trainerId: r.trainer_id, bookedBy: r.booked_by || null, memberId: r.member_id, kind: r.kind, at: new Date(r.starts_at), minutes: r.minutes, status: r.status, packageId: r.package_id, plan: r.plan || [], note: r.note || "", cancelReason: r.cancel_reason || "" });
const fromReqRow = (r) => ({ id: r.id, kind: r.kind, memberId: r.member_id, trainerId: r.trainer_id, scheduleId: r.schedule_id, at: r.want_at ? new Date(r.want_at) : null, minutes: r.minutes, reason: r.reason || "", status: r.status, createdAt: r.created_at, decidedAt: r.decided_at });
const fromAsRow = (r) => ({ id: r.id, trainerId: r.trainer_id, memberId: r.member_id, title: r.title || "", items: r.items || [], dueOn: String(r.due_on).slice(0, 10), note: r.note || "", doneAt: r.done_at ? new Date(r.done_at) : null, photos: r.photos || [], memberNote: r.member_note || "", self: !!r.self, createdAt: r.created_at });
const tNameOf = (p) => (p && ((p.tprofile && p.tprofile.nickname) || p.display_name)) || "강사";

async function fetchAll(sb, table, order = ["created_at", "id"], cols = "*") {
  const out = [];
  for (let from = 0; ; from += 1000) {
    let q = sb.from(table).select(cols); order.forEach((c) => { q = q.order(c); });
    const { data, error } = await q.range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}
async function loadServer(sb, user) {
  const ok = (r) => { if (r.error) throw r.error; return r.data || []; };
  const [profs, mem, links, meas, sess, exs, pkgs, schs, reqs, asg, meals, cstaff0, cmem0, cents0, priv, notes, prods, pcats, perms, titles0, pnotes, contracts, forms] = await Promise.all([
    fetchAll(sb, "profiles", ["created_at", "id"]),
    fetchAll(sb, "members"), fetchAll(sb, "member_trainers", ["created_at", "member_id", "trainer_id"]), fetchAll(sb, "measurements"), fetchAll(sb, "sessions"), fetchAll(sb, "exercises"),
    fetchAll(sb, "packages"), fetchAll(sb, "schedules", ["starts_at", "id"]), fetchAll(sb, "requests"), fetchAll(sb, "assignments"), fetchAll(sb, "meals"),
    fetchAll(sb, "center_staff", ["created_at", "center_id", "user_id"]), fetchAll(sb, "center_members", ["created_at", "center_id", "member_id"]),
    sb.from("centers").select("id,name,created_at").order("created_at").then(ok), sb.rpc("private_records").then(ok),
    sb.from("notifications").select("*").order("id", { ascending: false }).limit(100).then(ok),
    fetchAll(sb, "products"), fetchAll(sb, "product_categories"), sb.rpc("my_perms").then((r) => (r.error ? [] : r.data || [])), sb.from("center_titles").select("*").order("sort").order("created_at").then((r) => (r.error ? [] : r.data || [])),
    fetchAll(sb, "package_notes", ["package_id"]), fetchAll(sb, "contracts", ["signed_at", "id"], "id,package_id,member_id,title,signed_at,voided_at"), fetchAll(sb, "contract_forms", ["created_at", "id"], "id,center_id,name,kind,active,created_at"), // 직원 메모(회원에게는 안 옴) · 서명한 계약서 목록(내용과 서명 그림은 열 때 읽음)
  ]);
  const noteOf = new Map(pnotes.map((r) => [r.package_id, r.note]));
  const meta = user.user_metadata || {};
  const p0 = profs.find((p) => p.id === user.id) || { id: user.id, display_name: meta.display_name || "", role: meta.role === "trainer" ? "trainer" : "member" };
  const master = !!p0.is_master;
  // 마스터가 혼자 관리하는 센터(예전 "마스터 개인 회원")는 화면에 센터로 내지 않음. 남은 회원이 있으면 "센터 없음"에서 보임
  const adminsOf = (cid) => cstaff0.filter((s) => s.center_id === cid && s.role === "admin").map((s) => s.user_id);
  const hidden = new Set(master ? cents0.filter((c) => { const a = adminsOf(c.id); return a.length === 1 && a[0] === user.id; }).map((c) => c.id) : []);
  const cents = cents0.filter((c) => !hidden.has(c.id)), cstaff = cstaff0.filter((c) => !hidden.has(c.center_id)), cmem = cmem0.filter((c) => !hidden.has(c.center_id));
  const isT = (p) => p.role === "trainer" || p.role === "admin" || !!p.is_master;
  // 내가 직원인 센터 (관리자인 센터 먼저). 마스터는 고른 센터에 그 센터 관리자로 접속
  const centerNames = Object.fromEntries(cents.map((c) => [c.id, c.name || "센터"]));
  let myCenters = cstaff.filter((c) => c.user_id === user.id).map((c) => ({ id: c.center_id, role: c.role, name: centerNames[c.center_id] || "센터" })).sort((a, b) => (b.role === "admin") - (a.role === "admin"));
  const covered = master || myCenters.length > 0; // 센터 직원은 구독 없이 씀
  let act = (myCenters[0] || {}).id || null, centersAll = [];
  if (master) {
    const nameOf = (id) => { const p = profs.find((x) => x.id === id); return (p && p.display_name) || "관리자"; };
    centersAll = cents.map((c) => ({ id: c.id, name: c.name || "센터",
      admins: cstaff.filter((s) => s.center_id === c.id && s.role === "admin").map((s) => nameOf(s.user_id)),
      trainers: cstaff.filter((s) => s.center_id === c.id && s.role === "trainer").length, members: cmem.filter((x) => x.center_id === c.id).length }));
    const inC = new Set(cmem.map((x) => x.member_id)), inS = new Set(cstaff.map((x) => x.user_id));
    const loose = mem.filter((m) => !inC.has(m.id)).length, solo = profs.filter((p) => p.role === "trainer" && !p.is_master && !inS.has(p.id)).length;
    if (loose || solo || !cents.length) centersAll.push({ id: NO_CENTER, name: "센터 없음", admins: [], trainers: solo, members: loose });
    centerNames[NO_CENTER] = "센터 없음";
    const want = lsGet(ACT_KEY);
    act = (centersAll.find((c) => c.id === want) || centersAll[0]).id;
    myCenters = act === NO_CENTER ? [] : [{ id: act, role: "admin", name: centerNames[act] || "센터" }];
  }
  const admin = master || myCenters.some((c) => c.role === "admin");
  const profile = { ...p0, role: isT(p0) ? "trainer" : "member" };
  // 강사 자동 결제 상태 (표가 아직 없는 서버면 그냥 없음)
  if (profile.role === "trainer" && !covered) { try { const r = await sb.from("subscriptions").select("*").eq("trainer_id", user.id); profile.billing = (!r.error && r.data && r.data[0]) || null; } catch (e) { profile.billing = null; } }
  const staffOf = (id) => cstaff.filter((s) => s.user_id === id);
  const people = Object.fromEntries(profs.map((p) => [p.id, { name: tNameOf(p), realName: p.display_name || "", role: isT(p) ? "trainer" : "member", master: !!p.is_master, admin: p.role === "admin", centers: staffOf(p.id).map((s) => s.center_id), plan: p.plan || null, tprofile: p.tprofile || {}, subUntil: p.sub_until || null }]));
  const staff = profs.filter(isT).map((p) => ({ id: p.id, name: tNameOf(p), role: "trainer", tprofile: p.tprofile || {} }));
  // 지금 센터의 직원 (이름은 실명, 역할은 이 센터에서의 역할). 관리자가 정한 순서이고, 강사를 늘어놓는 곳은 모두 이 순서를 씀
  const centerStaff = cstaff.filter((s) => s.center_id === act).map((s) => ({ id: s.user_id, name: people[s.user_id]?.realName || people[s.user_id]?.name || "강사", role: s.role, sort: s.sort ?? null, titleId: s.title_id || null, title: (titles0.find((x) => x.id === s.title_id) || {}).name || "" })).sort(byStaff);
  const allMembers = mem.map((r) => fromMemberRow(r, user.id, links, cmem));
  const members = !master ? allMembers : allMembers.filter((m) => (act === NO_CENTER ? !m.centers.length : m.centers.includes(act)));
  const mids = new Set(members.map((m) => m.id));
  // 운동 목록: 직원은 기본 운동 + 지금 센터 목록 + 센터 밖에서 연결된 사람이 추가한 것. 맡은 회원이 다니는 다른 센터 운동은 기록에서 이름만 보임
  const allEx = exs.map(fromExRow);
  const inScope = (e) => profile.role === "member" || e.base || e.by === user.id || !e.center || e.center === act;
  const saved = lsGet(ACTIVE_KEY);
  return {
    profile, staff, people, notes,
    meta: { titles: titles0.filter((x) => x.center_id === act).map((x) => ({ id: x.id, name: x.name })), offs: Object.fromEntries(perms.map((x) => [x.center_id, x.off || []])), people, master, admin, covered, act, myCenters, centerNames, centersAll, centerStaff, allMembers, extraEx: allEx.filter((e) => !inScope(e)), wantAdmin: !!meta.want_admin && profile.role === "member" && !members.length },
    db: { server: true, sample: false, activeId: (members.find((m) => m.id === saved) || members.find((m) => m.mine) || members[0] || {}).id || null,
      members, measurements: meas.map(fromMeasRow).filter((x) => mids.has(x.memberId)), sessions: sess.map(fromSessRow).filter((x) => mids.has(x.memberId)), exercises: allEx.filter(inScope), meals: meals.map(fromMealRow).filter((x) => mids.has(x.memberId)),
      privates: priv.map((x) => ({ kind: x.kind, id: x.id, memberId: x.member_id, date: String(x.date).slice(0, 10), centerName: x.center_name || "" })),
      packages: pkgs.map((r) => fromPkgRow({ ...r, note: noteOf.get(r.id) || r.note })), contracts: contracts.map((r) => ({ id: r.id, packageId: r.package_id, memberId: r.member_id, title: r.title, signedAt: r.signed_at, voidedAt: r.voided_at })), forms: forms.map((r) => ({ id: r.id, centerId: r.center_id, name: r.name, kind: r.kind, active: r.active })), products: prods.map(fromProdRow), prodCats: pcats.map((r) => ({ id: r.id, centerId: r.center_id, name: r.name || "", rental: r.kind === "rental" })), schedules: schs.map(fromSchRow), requests: reqs.map(fromReqRow), assignments: asg.map(fromAsRow) },
  };
}
function diffDB(a, b) {
  const out = {}; let n = 0;
  for (const [k, toRow] of TABLES) {
    const real = (L) => (L || []).filter((x) => !x.tpl);
    const A = new Map(real(a[k]).map((x) => [x.id, JSON.stringify(toRow(x))]));
    const d = { add: [], change: [], del: [] };
    for (const x of real(b[k])) { const row = toRow(x); if (!A.has(x.id)) d.add.push(row); else if (A.get(x.id) !== JSON.stringify(row)) d.change.push(row); }
    const B = new Set(real(b[k]).map((x) => x.id));
    for (const id of A.keys()) if (!B.has(id)) d.del.push(id);
    n += d.add.length + d.change.length + d.del.length; out[k] = d;
  }
  out.count = n; return out;
}
// 다시 보내도 안전하도록(중간 실패 후 재시도) 추가는 upsert로
async function pushDiff(sb, diff, me) {
  const ok = (r) => { if (r.error) throw r.error; return r.data; };
  const now = () => new Date().toISOString();
  const M = diff.members; let created = [];
  const owner = me.role === "member" ? { user_id: me.id } : { trainer_id: me.id };
  if (M.add.length) created = ok(await sb.from("members").upsert(M.add.map((r) => ({ ...r, ...owner })), { onConflict: "id", ignoreDuplicates: true }).select("id,invite_code,user_id,trainer_id")) || [];
  for (const r of M.change) ok(await sb.from("members").update({ name: r.name, data: r.data, updated_at: now() }).eq("id", r.id));
  for (const t of ["exercises", "measurements", "sessions", "meals"]) {
    const D = diff[t];
    if (D.del.length) ok(await sb.from(t).delete().in("id", D.del));
    const up = D.add.concat(D.change).map((r) => (t !== "measurements" ? { ...r, updated_at: now() } : r));
    if (up.length) ok(await sb.from(t).upsert(up, { onConflict: "id" }));
  }
  // 기록에서 빠진 사진·영상은 저장소에서도 지움 (회원을 지우기 전에, 실패해도 기록 저장은 유지)
  if (diff.removedMedia && diff.removedMedia.length) { try { await sb.storage.from(BUCKET).remove(diff.removedMedia); } catch (e) {} }
  if (M.del.length) ok(await sb.from("members").delete().in("id", M.del));
  return created;
}
function localDBRaw() { try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }

/* 메일 링크로 들어왔는지 (간편 로그인에서 돌아온 주소는 위에서 먼저 처리함) */
const MAIL_LINK = (() => { const h = (typeof location !== "undefined" && location.hash) || ""; return /type=recovery/.test(h) ? "recovery" : /error_code=otp_expired|error=access_denied/.test(h) ? "expired" : ""; })();
if (MAIL_LINK === "expired") { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }

/* 새 비밀번호 정하기 (재설정 메일의 링크로 들어왔을 때) */
function NewPassword({ sb, email, onDone, onCancel }) {
  const [a, setA] = useState(""), [b, setB] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const save = async (e) => {
    e.preventDefault(); setErr("");
    if (a.length < 6) { setErr("비밀번호는 6자 이상으로 입력하세요."); return; }
    if (a !== b) { setErr("두 비밀번호가 서로 달라요."); return; }
    setBusy(true);
    let error; try { ({ error } = await sb.auth.updateUser({ password: a, data: { pw: true } })); } catch (x) { error = x; }
    setBusy(false);
    if (error) setErr(errMsg(error)); else onDone();
  };
  return (
    <div className="app"><header className="top"><div className="brand"><img src={window.TEMPT_MARK} alt="" className="mark" /><div className="wm"><b>TEMPT</b><small>PILATES &amp; PT</small></div></div></header>
      <main className="main"><div className="stack authwrap"><Card title="새 비밀번호 정하기">
        <form className="form" onSubmit={save} noValidate>
          <p className="small muted">{email} 계정의 비밀번호를 바꿔요. 앱에서도 새 비밀번호로 로그인하세요.</p>
          <input type="hidden" autoComplete="username" value={email} readOnly />
          <Field label="새 비밀번호" hint="6자 이상"><input id="np-a" type="password" value={a} onChange={(e) => setA(e.target.value)} autoComplete="new-password" /></Field>
          <Field label="한 번 더"><input id="np-b" type="password" value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" /></Field>
          {err && <p className="small errtxt" id="np-err" role="status">{err}</p>}
          <button className="btn" id="np-save" type="submit" disabled={busy}>{busy ? "잠시만요…" : "바꾸기"}</button>
          <button className="btn ghost" type="button" onClick={onCancel}>바꾸지 않기</button>
        </form>
      </Card></div></main>
    </div>
  );
}

/* 로그인 · 가입 화면 */
function AuthScreen({ sb, note, onLocal, onSettings }) {
  const [tab, setTab] = useState("in");
  const [f, setF] = useState({ email: "", pw: "", name: "", role: "member", code: "" });
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(note || (MAIL_LINK === "expired" ? { err: true, t: "이미 썼거나 기한이 지난 메일 링크예요. 인증을 마쳤다면 그대로 로그인하고, 비밀번호를 바꾸려면 메일을 다시 받아 주세요." } : null));
  useEffect(() => { if (note) setMsg(note); }, [note]);
  const set = (k, v) => setF({ ...f, [k]: v });
  useEffect(() => { const el = msg && document.getElementById("a-msg"); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, [msg]);
  const [remember, setRememberS] = useState(rememberOn);
  const submit = async (e) => {
    e.preventDefault(); setMsg(null);
    const email = f.email.replace(/\s+/g, "");
    if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) { setMsg({ err: true, t: "이메일 주소를 정확히 입력하세요. 예: name@gmail.com" }); return; }
    if (tab === "forgot") {
      setBusy(true);
      let error; try { ({ error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: WEB_BASE })); } catch (x) { error = x; }
      setBusy(false);
      setMsg(error ? { err: true, t: errMsg(error) } : { t: "가입된 이메일이면 재설정 메일이 가요. 메일의 링크를 누르고 새 비밀번호를 정한 뒤 로그인하세요. 안 보이면 스팸함도 확인해 주세요." });
      return;
    }
    if (f.pw.length < 6) { setMsg({ err: true, t: "비밀번호는 6자 이상으로 입력하세요." }); return; }
    if (tab === "up" && !f.name.trim()) { setMsg({ err: true, t: "이름을 입력하세요." }); return; }
    setBusy(true);
    setRemember(remember);
    try {
      if (tab === "in") {
        const { error } = await sb.auth.signInWithPassword({ email, password: f.pw });
        if (error) throw error;
      } else {
        // 강사가 센터 코드를 적었으면 먼저 확인 (비워 두면 센터 없는 개인 강사)
        const code = f.role === "trainer" ? f.code.trim().toUpperCase() : "";
        if (code) { const chk = await sb.rpc("check_signup_code", { want: "trainer", code }); if (chk.error) throw chk.error; if (!chk.data) throw new Error("bad_signup_code"); }
        const data0 = { role: f.role, display_name: f.name.trim(), ...(code ? { signup_code: code } : {}) };
        const { data, error } = await sb.auth.signUp({ email, password: f.pw, options: { data: data0, emailRedirectTo: WEB_BASE } });
        if (error) throw error;
        // 메일 인증을 켜면 이미 있는 이메일에 서버가 오류 대신 빈 계정을 돌려주고 메일은 보내지 않음
        if (!data.session && data.user && data.user.identities && !data.user.identities.length) { setMsg({ err: true, t: USED_EMAIL }); setTab("in"); }
        else if (!data.session) { setMsg({ t: "가입 완료! 메일함에 온 인증 링크를 누른 뒤 여기서 로그인하세요. 메일이 안 보이면 스팸함도 확인해 주세요." }); setTab("in"); }
      }
    } catch (err) { const t = errMsg(err); setMsg({ err: true, t }); if (t === USED_EMAIL) setTab("in"); }
    setBusy(false);
  };
  return (
    <div className="app">
      <header className="top"><div className="brand"><img src={window.TEMPT_MARK} alt="" className="mark" /><div className="wm"><b>TEMPT</b><small>PILATES &amp; PT</small></div></div></header>
      <main className="main">
        <div className="stack authwrap">
          <Card title={tab === "in" ? "로그인" : tab === "up" ? "회원가입" : "비밀번호 재설정"} right={<Seg value={tab} options={[["in", "로그인"], ["up", "가입"]]} onChange={(v) => { setTab(v); setMsg(null); }} small />}>
            {tab !== "forgot" && <SocialButtons sb={sb} onMsg={setMsg} remember={remember} />}
            <form className="form" onSubmit={submit} noValidate>
              {tab === "up" && <Field label="나는"><Seg value={f.role} options={[["member", "회원"], ["trainer", "강사"], ["admin", "관리자"]]} onChange={(v) => set("role", v)} small /></Field>}
              {tab === "up" && f.role === "member" && <p className="small muted" id="a-member-hint">회원은 가입한 뒤 센터나 강사에게 받은 초대 코드를 넣으면 연결돼요. 코드가 없어도 혼자 기록할 수 있어요.</p>}
              {tab === "up" && f.role === "trainer" && <p className="small muted" id="a-trainer-hint">센터 강사는 관리자에게 받은 센터 강사 코드를 넣으세요. 코드 없이 가입하면 센터에 속하지 않은 개인 강사가 돼요.</p>}
              {tab === "up" && f.role === "trainer" && <Field label="센터 강사 코드 (있으면)"><input id="a-code" value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" /></Field>}
              {tab === "up" && f.role === "admin" && <p className="small muted" id="a-admin-hint">관리자는 가입한 뒤 마스터에게 받은 관리자 초대 코드와 센터 이름을 넣으면 내 센터가 열려요.</p>}
              {tab === "up" && <Field label="이름"><input id="a-name" value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></Field>}
              <Field label="이메일"><input id="a-email" type="email" inputMode="email" autoCapitalize="off" autoCorrect="off" spellCheck="false" value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></Field>
              {tab === "forgot" && <p className="small muted">가입한 이메일로 비밀번호를 새로 정하는 링크를 보내 드려요.</p>}
              {tab !== "forgot" && <Field label="비밀번호" hint={tab === "up" ? "6자 이상" : ""}><input id="a-pw" type="password" value={f.pw} onChange={(e) => set("pw", e.target.value)} autoComplete={tab === "in" ? "current-password" : "new-password"} /></Field>}
              {tab !== "forgot" && <label className="check" htmlFor="a-remember"><input id="a-remember" type="checkbox" checked={remember} onChange={(e) => setRememberS(e.target.checked)} /><span>자동 로그인</span><em className="muted small">{remember ? "이 기기에서 로그인 상태 유지" : "브라우저를 닫으면 로그아웃"}</em></label>}
              {msg && <p id="a-msg" className={"small" + (msg.err ? " errtxt" : "")} role="status" >{msg.t}</p>}
              <button className="btn" type="submit" disabled={busy}>{busy ? "잠시만요…" : tab === "in" ? "로그인" : tab === "up" ? "가입하기" : "재설정 메일 받기"}</button>
              {tab === "in" && <button className="linkbtn" id="a-forgot" type="button" onClick={() => { setTab("forgot"); setMsg(null); }}>비밀번호를 잊었어요</button>}
            </form>
          </Card>
          <p className="small muted center">로그인하면 PC·휴대폰 어디서든 같은 기록을 봅니다. 강사는 회원 수업 일정과 과제를 관리하고, 회원은 강사에게 받은 초대 코드로 연결해 일정과 과제를 함께 봅니다.</p>
          <div className="row center"><button className="linkbtn" onClick={onLocal}>로그인 없이 이 기기에서만 쓰기</button><button className="linkbtn" onClick={onSettings}>서버 설정</button></div>
        </div>
      </main>
    </div>
  );
}

/* 회원 계정: 아직 기록이 없을 때 (강사 초대 코드 연결 또는 혼자 시작) */
function MemberStart() {
  const { srv, update } = useStore();
  const solo = () => update((x) => { const id = uid(); x.members.push({ id, name: srv.profile.display_name || "나", sex: "M", birth: "1995-01-01", phone: "", goal: "maintain", restingHR: "", hrFormula: "tanaka", zoneMethod: "karvonen", activityMode: "auto", activityManual: 1.55, meals: 4, memo: "", mine: true, userId: srv.user.id }); x.activeId = id; });
  return (
    <div className="stack">
      <ClaimCard first />
      <Card title="혼자 시작하기"><p className="small muted">센터나 강사 없이 내 기록부터 쓰고 싶다면 바로 시작하세요. 나중에 초대 코드를 받으면 강사 탭에서 연결할 수 있어요.</p><button className="btn ghost" onClick={solo}>내 기록 만들기</button></Card>
    </div>
  );
}

/* 회원: 강사에게 받은 초대 코드 넣기 (여러 강사와 연결 가능) */
function ClaimCard({ first }) {
  const { srv } = useStore();
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [ok, setOk] = useState("");
  const claim = async () => {
    if (!code.trim()) return; setBusy(true); setErr(""); setOk("");
    await srv.flush();
    const { error } = await srv.sb.rpc("claim_member", { code: code.trim() });
    if (error) { setErr(errMsg(error)); setBusy(false); return; }
    setCode(""); setOk("연결했어요. 센터·강사 목록에서 확인하세요."); await srv.reload(); setBusy(false);
  };
  return (
    <Card title={first ? "센터·강사와 연결" : "초대 코드 입력"}>
      <p className="small">센터나 강사에게 받은 6자리 초대 코드를 넣으면 연결돼요. 센터와 연결하면 그 센터 관리자와 담당 강사가 내 기록을 함께 봐요. 미리 기록해 둔 인바디·운동 기록과 수업 일정도 이어서 봅니다.</p>
      <div className="addbar flat"><input id="claim-code" placeholder="예: 7F3K9Q" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} onKeyDown={(e) => e.key === "Enter" && claim()} /><button className="btn" id="claim-go" onClick={claim} disabled={busy || !code.trim()}>연결</button></div>
      {err && <p className="small errtxt" id="claim-err">{err}</p>}
      {ok && <p className="small" id="claim-ok">{ok}</p>}
    </Card>
  );
}

/* 강사: 회원 정보 화면의 앱 연결 카드 (초대 코드, 연결 해제) */
function LinkCard({ m }) {
  const { srv, staff } = useStore();
  const [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [err, setErr] = useState("");
  const adm = useAdminCalls();
  if (!srv || srv.profile.role === "member" || m.mine) return null;
  const cs = m.centers || [], adminC = srv.myCenters.find((c) => c.role === "admin" && cs.includes(c.id));
  const mayAssign = may(srv, "mem.assign", m);
  // 함께 맡은 강사: 관리자가 센터에서 내보낼 때는 센터 밖 강사만 남음
  const linked = (m.trainerIds || []).filter((id) => id !== srv.user.id);
  const others = adminC ? linked.filter((id) => !srv.centerStaff.some((s) => s.id === id)) : linked;
  const rest = !mayAssign ? [] : srv.centerStaff.filter((t) => t.role === "trainer" && !(m.trainerIds || []).includes(t.id));
  const away = cs.filter((c) => !srv.myCenters.some((x) => x.id === c)).length;
  if (!adminC && !(m.trainerIds || []).includes(srv.user.id) && !srv.master) return null;
  const unlink = async () => {
    setBusy(true); setErr("");
    await srv.flush();
    const { error } = adminC ? await srv.sb.rpc("leave_center", { mid: m.id, c: adminC.id }) : await srv.sb.rpc("unlink_trainer", { mid: m.id, tid: srv.user.id });
    if (error) setErr(errMsg(error)); else await srv.reload();
    setBusy(false); setAsk(false);
  };
  const lose = !m.linked && !others.length && cs.length <= (adminC ? 1 : 0); // 마지막 연결이면 기록째 지워짐
  const why = lose ? "앱과 연결되지 않은 회원이라 기록이 모두 지워져요."
    : adminC ? "이 센터와 연결이 끊기고 센터 강사 배정과 앞으로의 일정이 모두 풀려요. 회원 기록은 " + (m.linked ? "회원에게" : "다른 담당 강사에게") + " 남아요."
    : cs.length ? "내 담당에서 빠지고 앞으로의 일정이 지워져요. 회원은 센터에 그대로 남아요." : "이 회원과 연결이 끊기고 앞으로의 일정이 지워져요. 회원 기록은 회원에게 남아요.";
  return (
    <Fold sum={(m.linked ? "연결됨" : "연결 대기") + ((m.trainerIds || []).length ? " · 담당 " + staffNames(staff, m.trainerIds) : " · 담당 없음")} title="회원 앱 연결" right={<span className={"pill" + (m.linked ? " ok" : "")}>{m.linked ? "연결됨" : "대기"}</span>}>
      {adminC ? <div className="field" id="m-trainers"><span>담당 강사</span><div className="chips">
        {(m.trainerIds || []).map((id) => <span key={id} className="chip t"><button type="button" className="linkbtn" onClick={() => openStaff(id)}>{staffNames(staff, [id])}</button>{mayAssign && <button className="x" aria-label="배정 해제" disabled={adm.busy} onClick={() => adm.call("unassign_trainer", { mid: m.id, tid: id })}>×</button>}</span>)}
        {!(m.trainerIds || []).length && <span className="muted small">담당 없음</span>}
        {rest.length > 0 && <select className="assign-add" id="m-assign-t" aria-label="강사 배정" value="" disabled={adm.busy} onChange={(e) => e.target.value && adm.call("assign_trainer", { mid: m.id, tid: e.target.value })}><option value="">+ 강사 배정</option>{rest.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>}
      </div>{adm.err && <p className="small errtxt">{adm.err}</p>}</div>
        : linked.length > 0 && <p className="small muted" id="m-trainers">함께 맡은 강사: {staffNames(staff, linked)}</p>}
      {away > 0 && <p className="small muted" id="m-away">다른 센터 {away}곳에도 다니는 회원이에요. 그쪽 기록은 회원이 공개한 것만 보여요.</p>}
      {m.linked ? <>
        <p className="small">{m.name} 회원이 자기 계정으로 로그인해 같은 기록과 일정을 봅니다.</p>
      </> : m.inviteCode ? <>
        <p className="invite"><span className="muted small">초대 코드</span><b id="invite-code">{m.inviteCode}</b></p>
        <p className="small muted">회원이 앱에서 ‘회원’으로 가입한 뒤 이 코드를 넣으면 연결됩니다. 이미 앱을 쓰던 회원이면 그 기록에 합쳐져요.</p>
      </> : <p className="small muted">서버에 저장되면 초대 코드가 생깁니다…</p>}
      {adminC && !may(srv, "mem.leave", m) ? null : !ask ? <button className="btn ghost small" id="m-leave" onClick={() => setAsk(true)}>{adminC ? "센터에서 내보내기" : cs.length ? "내 담당에서 빼기" : "연결 해제"}</button> :
        <div className="row wrap"><span className="small">{why}</span><button className="btn danger small" id="m-leave-ok" onClick={unlink} disabled={busy}>해제</button><button className="btn ghost small" onClick={() => setAsk(false)}>취소</button></div>}
      {err && <p className="small errtxt">{err}</p>}
    </Fold>
  );
}

// 구독 상태
const subState = (until) => {
  if (!until) return { on: false, label: "미구독" };
  const on = until >= todayISO();
  return { on, label: on ? `이용 중 · ${until.slice(2).replace(/-/g, ".")}까지` : `만료 · ${until.slice(2).replace(/-/g, ".")}` };
};

// 회원 정렬: 한글(가나다) 먼저, 그다음 영문(ABC), 그 밖의 이름
const nameGroup = (s) => { const c = (s || "").trim().charAt(0); return /[ㄱ-ㅎ가-힣]/.test(c) ? 0 : /[A-Za-z]/.test(c) ? 1 : 2; };
const byName = (a, b) => nameGroup(a.name) - nameGroup(b.name) || (a.name || "").localeCompare(b.name || "", "ko", { sensitivity: "base", numeric: true });
const sortMembers = (list) => list.slice().sort(byName);
const byStaff = (a, b) => (a.sort ?? 1e9) - (b.sort ?? 1e9) || byName(a, b); // 관리자가 정한 순서, 없으면 이름순으로 끝에
const matchMember = (m, q) => { const t = q.trim().toLowerCase(); if (!t) return true; const dg = t.replace(/\D/g, ""); return (m.name || "").toLowerCase().includes(t) || (dg.length >= 3 && (m.phone || "").replace(/\D/g, "").includes(dg)); };

/* 회원·강사 목록 위 검색창 (모든 목록이 같이 씀). list: 이름(·전화번호)이 있는 목록, min명부터 검색창이 나옴 */
function useListSearch(list, id, { ph = "회원 이름·전화번호 검색", min = 2 } = {}) {
  const [q, setQ] = useState("");
  const on = list.length >= min, shown = on ? list.filter((x) => matchMember(x, q)) : list;
  return { shown, box: on && <input id={id} className="search" type="search" autoComplete="off" aria-label={ph} placeholder={ph} value={q} onChange={(e) => setQ(e.target.value)} />,
    none: on && !shown.length && <p className="small muted" data-none={id}>‘{q}’에 맞는 이름이 없어요.</p> };
}

/* 회원 목록: 검색 + 가나다·ABC 순, 누르면 그 회원 정보 화면으로 */
// 회원 관리 탭 첫 화면
function MemberListView({ onPick, onEdit, onAdd, hold }) {
  const { db, srv } = useStore();
  const q = useMemberQuota();
  return (
    <Card title={`회원 목록 · ${db.members.length}명`} right={onAdd && may(srv, "mem.add") && <AddText aria-label="회원 추가" onClick={onAdd} />}>
      {q && q.plan && <p className={"small" + (q.full ? " warn" : " muted")} id="quota">{q.plan.name} 등급 · <QuotaText q={q} />{q.full ? (STORE_APP ? " · 한도가 다 찼어요." : " · 더 등록하려면" + upgradeHint()) : ""}</p>}
      <MemberBrowser onPick={onPick} onEdit={onEdit} hold={hold} />
    </Card>
  );
}
/* 보유 상품 대시보드 (회원 관리 › 회원). 보유 중 = 기한이 남고 세션도 남은 회원권(기간제는 기한만, 대여권은 안 셈). 곧 끝남 = 남은 세션 2회 이하이거나 7일 안에 기한이 끝남 */
const SOON_LEFT = 2, SOON_DAYS = 7;
const HOLD = { have: "보유 중", soon: "곧 끝남", none: "상품 없음" };
function useHoldings(on) {
  const { db, srv } = useStore();
  return useMemo(() => {
    const out = {};
    if (!on || !srv) return out;
    db.members.forEach((m) => {
      if (m.mine) return;
      const all = pkgSeen(db, srv, m.id).filter((p) => !isRental(p)).map((p) => pkgStats(db, p));
      const live = all.filter((p) => p.live).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
      const lost = all.filter((p) => p.expired).reduce((a, p) => a + p.remain, 0), left = live.reduce((a, p) => a + p.remain, 0);
      out[m.id] = { live, lost, have: live.length > 0, none: !live.length, soon: live.length > 0 && ((live.every(isCount) && left <= SOON_LEFT) || Math.max(...live.map((p) => p.daysLeft)) <= SOON_DAYS) };
    });
    return out;
  }, [on, db.members, db.packages, db.schedules, srv && srv.act]);
}
// 목록 한 줄의 오른쪽: 가장 먼저 끝나는 상품의 남은 세션
function HoldRow({ h }) {
  const p = h.live[0];
  return <span className="small mhold">{p ? <><b data-hold={p.productName || p.total + "회"}>{p.productName || p.total + "회 수업"}</b><span className={h.soon ? "warnc" : "muted"}>{isCount(p) ? `${p.remain}/${p.total}회 남음` : `${p.daysLeft}일 남음`}{h.live.length > 1 ? ` 외 ${h.live.length - 1}개` : ""}{h.soon ? ` · ~${mdText(p.expiresOn)}` : ""}</span></>
    : <span className="muted">{h.lost ? `기한 지난 ${h.lost}회` : "상품 없음"}</span>}</span>;
}
function MemberBrowser({ onPick, onEdit, hold }) {
  const { db, srv, staff } = useStore();
  const { mq: q, setMq: setQ } = useStore(), wide = useWide(); // 검색어는 상단 회원 찾기와 하나. 넓은 화면은 상단 검색창만 씀
  const [hf, setHf] = useState("");
  const H = useHoldings(!!hold), hn = (k) => Object.values(H).filter((h) => h[k]).length;
  const list = sortMembers(db.members.filter((m) => matchMember(m, q) && (!hold || !hf || (H[m.id] && H[m.id][hf]))));
  const last = useMemo(() => { const o = {}; db.sessions.forEach((s) => { if (!o[s.memberId] || s.date > o[s.memberId]) o[s.memberId] = s.date; }); return o; }, [db.sessions]);
  const staffView = srv && srv.profile.role !== "member";
  return (
      <div className="mbrowser">
        {!wide ? <input id="ml-q" className="search" type="search" placeholder="이름 또는 전화번호 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          : q.trim() && <p className="small muted" id="ml-filter">‘{q.trim()}’ 검색 결과 {list.length}명 · <button type="button" className="linkbtn" onClick={() => setQ("")}>전체 보기</button></p>}
        {hold && <div className="holdsum" id="hold-dash">
          <div className="kv3 utiles">{Object.keys(HOLD).map((k) => <button key={k} type="button" className={"utile" + (hf === k ? " on" : "")} data-h={k} aria-pressed={hf === k} onClick={() => setHf(hf === k ? "" : k)}><b>{hn(k)}<small>명</small></b><span>{HOLD[k]}</span></button>)}</div>
          {hf && <p className="small muted" id="hold-filter">{HOLD[hf]} 회원만 보는 중{hf === "soon" ? ` (남은 세션 ${SOON_LEFT}회 이하 또는 기한 ${SOON_DAYS}일 이내)` : ""} · <button type="button" className="linkbtn" onClick={() => setHf("")}>전체 보기</button></p>}</div>}
        {list.length === 0 && <p className="small muted center" style={{ marginTop: 16 }}>{q.trim() ? `‘${q}’에 맞는 회원이 없습니다.` : "해당하는 회원이 없습니다."}</p>}
        <ul className="mlist">
          {list.map((m) => (
            <li key={m.id} className={"mlrow" + (m.id === db.activeId ? " on" : "") + ""} data-member={m.name}>
              <button type="button" className="minfo" data-act="edit" onClick={() => (onEdit || onPick)(m.id)}>
                <span className="grow"><span className="mname">{m.name || "(이름 없음)"}</span>
                  <span className="muted small ml1">{[staffView && (m.trainerIds || []).length > 0 && "담당 " + staffNames(staff, m.trainerIds), may(srv, "work.view", m) && last[m.id] && "최근 운동 " + last[m.id].slice(5).replace("-", ".")].filter(Boolean).join(" · ") || GOALS[m.goal]?.name || ""}</span></span>
                {H[m.id] && <HoldRow h={H[m.id]} />}<i className="chev" aria-hidden="true">›</i>
              </button>
            </li>
          ))}
        </ul>
      </div>
  );
}

const staffNames = (staff, ids) => (ids || []).map((id) => (staff || []).find((p) => p.id === id)?.name || PEOPLE[id]?.name || "강사").join(", ");

/* 계정 · 서버 설정 시트 */
function SyncBadge({ sync, local }) {
  if (local) return <span className="pill">이 기기에만 저장</span>;
  const t = { loading: "불러오는 중", saving: "저장 중…", saved: "서버에 저장됨", error: "저장 실패", idle: "" }[sync.state];
  return <span className={"pill" + (sync.state === "saved" ? " ok" : sync.state === "error" ? " bad" : "")}>{t}</span>;
}
function ServerSettings({ cfg, onSave }) {
  const [url, setUrl] = useState(cfg?.url || ""), [key, setKey] = useState(cfg?.builtIn ? "" : cfg?.key || ""), [err, setErr] = useState("");
  const save = () => {
    const u = url.trim().replace(/\/+$/, ""), k = key.trim();
    if (!/^https:\/\/[^\s/]+$/.test(u)) { setErr("주소는 https://로 시작하는 Project URL 전체를 넣으세요. 예: https://abcdefgh.supabase.co"); return; }
    if (k.length < 20) { setErr("anon public 키 전체를 붙여넣으세요."); return; }
    if (/^sb_secret_/.test(k) || /service_role/.test(atobSafe(k.split(".")[1]))) { setErr("service_role 키는 넣으면 안 됩니다. anon public 키를 넣으세요."); return; }
    onSave({ url: u, key: k });
  };
  return (
    <div className="form">
      <Field label="Project URL"><input id="s-url" placeholder="https://xxxx.supabase.co" value={url} onChange={(e) => setUrl(e.target.value)} autoCapitalize="off" /></Field>
      <Field label="anon public 키" hint="Supabase > Project Settings > API"><textarea id="s-key" rows="3" value={key} onChange={(e) => setKey(e.target.value)} autoCapitalize="off" spellCheck="false" /></Field>
      {err && <p className="small errtxt">{err}</p>}
      <div className="row"><button className="btn" onClick={save}>저장하고 연결</button>{cfg && !cfg.builtIn && <button className="btn ghost small" onClick={() => onSave(null)}>서버 설정 지우기</button>}</div>
    </div>
  );
}
function atobSafe(s) { try { return atob((s || "").replace(/-/g, "+").replace(/_/g, "/")); } catch (e) { return ""; } }

function AccountSheet({ onClose, cfg, saveCfg, srv, sync, flush, local, goLogin, deleted, localData, importLocal, loginNote }) {
  useBack(onClose);
  const [showCfg, setShowCfg] = useState(!cfg);
  return (
    <div className="sheet" role="dialog" aria-modal="true">
      <div className="sheet-h"><b>{srv ? "마이페이지 · 계정 · 저장" : "계정 · 저장"}</b><button className="btn ghost small" onClick={onClose}>닫기</button></div>
      <div className="sheet-b"><div className="stack">
        {srv ? <Card title={myName(srv)} right={<SyncBadge sync={sync} />}>
          <p className="small muted">{loginLabel(srv.user)} · <span id="acct-role">{roleLabel(srv)}</span>{srv.myCenters.length ? " · " + srv.myCenters.map((c) => c.name).join(", ") : ""}</p>
          {sync.state === "error" && <p className="small errtxt">{sync.msg} 바뀐 내용은 이 화면이 열려 있는 동안 기억하고 있다가 다시 보냅니다.</p>}
          <div className="row">
            {sync.state === "error" && <button className="btn small" onClick={flush}>다시 저장</button>}
            <button className="btn ghost small" onClick={() => srv.reload()}>서버에서 새로고침</button>
          </div>
        </Card> : <Card title="이 기기에만 저장 중" right={<SyncBadge local />}>
          <p className="small">지금은 기록이 이 브라우저 안에만 있습니다. 서버에 연결하고 로그인하면 PC·휴대폰 어디서든 같은 기록을 보고, 회원도 자기 계정으로 볼 수 있습니다.</p>
          {cfg && <button className="btn" onClick={goLogin}>로그인하기</button>}
        </Card>}
        <ThemeCard srv={srv} />
        {srv && <LoginMethodsCard srv={srv} note={loginNote} />}
        {srv && <Card title="사용법 안내서">
          <div className="row wrap" id="acct-guide">
            {srv.profile.role === "member" || STORE_APP ? <DocLink className="btn small" path="guide/member.html">회원용 안내서 열기</DocLink> : <>
              <DocLink className="btn small" path="guide/trainer.html">강사용 안내서 열기</DocLink>
              <DocLink className="btn ghost small" path="guide/member.html">회원용 안내서</DocLink></>}
          </div>
          <div className="row wrap" style={{ marginTop: 8 }}><button className="btn ghost small" id="acct-tour" onClick={() => { onClose(); window.dispatchEvent(new CustomEvent("tempt-tour")); }}>앱 사용법 다시 보기</button></div>
          <div className="row wrap" style={{ marginTop: 8 }}><DocLink id="acct-glossary" className="btn ghost small" path="guide/glossary.html">용어집 · RIR, 1RM, 기초대사량 등</DocLink></div>
          <p className="small muted">{srv.profile.role === "member" ? "가입, 강사 연결, 일정·과제, 기록 보기·남기기를 순서대로 설명해요." : "회원 등록·초대 코드, 상품 판매, 일정, 과제, 운동 기록을 설명해요. 회원에게 보여 줄 회원용 안내서도 있어요."} 앱에서 점선 밑줄이 있는 용어는 누르면 짧은 설명이 떠요.</p>
        </Card>}
        {srv && srv.profile.role === "trainer" && <TrainerPlanCard />}
        {srv && srv.profile.role === "trainer" && !srv.covered && <JoinCenterCard />}
        {srv && srv.profile.role === "trainer" && !srv.covered && !subState(srv.profile.sub_until).on && <Card title="강사 프로필"><TrainerProfileForm tid={srv.user.id} /></Card>}{/* 구독 전에는 강사 탭이 없어 여기서 */}
        {srv && localData && <Card title="이 기기에 있던 기록 올리기">
          <p className="small">로그인 전에 이 기기에 저장한 회원 {localData.members.length}명(인바디 {localData.measurements.length}회, 운동 {localData.sessions.length}회)이 있습니다. 서버로 옮기면 다른 기기에서도 보입니다.</p>
          <button className="btn" onClick={importLocal}>서버로 올리기</button>
        </Card>}
        {srv && <DeleteAccountCard srv={srv} deleted={deleted} />}
        {STORE_APP && <p className="small muted center"><LegalLinks id="acct-legal" keys={["terms", "privacy"]} /></p>}
        {!STORE_APP && <Card title="서버 설정" right={cfg ? <span className="pill ok">설정됨</span> : <span className="pill">없음</span>} onClick={showCfg ? undefined : () => setShowCfg(true)}>
          {showCfg ? <ServerSettings cfg={cfg} onSave={saveCfg} /> : <p className="small muted">{cfg.url} · 바꾸려면 누르세요</p>}
        </Card>}
      </div></div>
    </div>
  );
}

/* 계정 삭제 (애플·구글 스토어 필수). 서버 delete_my_account()가 본인 계정과 기록을 정리 */
function DeleteAccountCard({ srv, deleted }) {
  const [open, setOpen] = useState(false), [word, setWord] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const trainer = srv.profile.role === "trainer";
  if (srv.master) return null;
  const go = async () => {
    setBusy(true); setMsg("");
    if (usesApple(srv.user)) await appleCall(srv.sb, { action: "revoke" });
    const { error } = await srv.sb.rpc("delete_my_account");
    setBusy(false);
    if (error) { setMsg(errMsg(error)); return; }
    const ph = (srv.profile.tprofile || {}).photo; if (ph) { try { await srv.sb.storage.from(PHOTO_BUCKET).remove([ph]); } catch (e) {} }
    deleted && deleted();
  };
  return (
    <Card title="계정 삭제">
      {!open ? <><p className="small muted">계정과 개인 기록을 지우고 TEMPT PT를 그만 써요.</p>
        <button className="btn ghost small" id="acct-del" onClick={() => setOpen(true)}>계정 삭제하기</button></> :
      <div className="stack" id="acct-del-ask">
        <ul className="small dellist">
          <li>로그인 계정, 프로필, 알림, 예전 문의·채팅 기록이 지워져요.</li>
          {trainer ? <>
            <li>연결된 회원에게 알림이 가고, 앞으로 잡힌 수업과 대기 중인 요청이 지워져요.</li>
            <li>{srv.covered ? "센터 회원 기록은 센터에 그대로 남아요." : "앱 계정이 없는 회원 기록은 함께 지워져요."} 회원 본인 계정이 있는 기록은 회원에게 남아요.</li>
            <li>구독 중이면 자동 결제가 멈추고 남은 기간도 함께 사라져요. 결제 기록만 법에 따라 5년 보관해요.</li>
          </> : <>
            <li>연결된 센터·강사가 없으면 인바디·운동 기록이 모두 지워져요.</li>
            <li>연결된 센터·강사가 있으면 그곳의 회원 기록으로만 남고, 내 계정과는 끊어져요.</li>
          </>}
          {usesApple(srv.user) && <li>Apple 로그인 연결도 함께 끊어요. 아이폰 설정의 ‘Apple로 로그인’ 목록에 남아 있으면 거기서 지워 주세요.</li>}
          <li>지운 계정은 되살릴 수 없어요.</li>
        </ul>
        <label className="small" htmlFor="acct-del-word">계속하려면 <b>삭제</b>라고 적어 주세요.</label>
        <input id="acct-del-word" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
        <div className="row wrap"><button className="btn danger small" id="acct-del-ok" disabled={busy || word.trim() !== "삭제"} onClick={go}>{busy ? "지우는 중…" : "계정 영구 삭제"}</button>
          <button className="btn ghost small" disabled={busy} onClick={() => { setOpen(false); setWord(""); }}>취소</button></div>
        {msg && <p className="small errtxt" role="status">{msg}</p>}
      </div>}
    </Card>);
}

/* ───────── UI 기본 요소 ───────── */
const fmt = (x, d = 0) => (x == null || isNaN(x) ? "—" : Number(x).toLocaleString("ko-KR", { maximumFractionDigits: d, minimumFractionDigits: d }));
/* 제목 속 숫자는 고딕체로 */
const dg = (x) => Array.isArray(x) ? x.map((y, i) => (typeof y === "string" ? <React.Fragment key={"d" + i}>{dg(y)}</React.Fragment> : y))
  : typeof x !== "string" ? x : x.split(/(\d[\d.,:–\-/%]*)/).map((p, i) => (i % 2 ? <span key={i} className="dg">{p}</span> : p));
function Card({ title, right, children, onClick, tone }) {
  return (
    <section className={"card" + (onClick ? " tap" : "") + (tone ? " " + tone : "")} onClick={onClick}>
      {(title || right) && <header className="card-h"><h3>{dg(tx(title))}</h3>{right}</header>}
      {children}
    </section>
  );
}
/* 휴대폰에서는 제목과 한 줄 요약만 보이고 누르면 펼쳐지는 카드. 넓은 화면은 늘 펼침 */
function Fold({ title, sum, right, tone, children, start = false }) {
  const wide = useWide(), [open, setOpen] = useState(start);
  if (wide) return <Card title={title} right={right} tone={tone}>{children}</Card>;
  return (
    <section className={"card fold" + (open ? " open" : "")} data-fold={title}>
      <button type="button" className="foldh" aria-expanded={open} onClick={() => setOpen(!open)}><b>{title}</b><span className="muted small">{sum}</span><i aria-hidden="true">⌄</i></button>
      <div hidden={!open}>{right && <div className="foldr">{right}</div>}{children}</div>
    </section>
  );
}
/* ───────── 용어 말풍선 ─────────
   회원이 모를 수 있는 용어·약자: 누르면 짧은 설명이 뜨고, 다시 누르면 닫힘. 끝에 용어집(guide/glossary.html#키) 링크 */
const TERMS = {
  rir: { t: "RIR (남은 반복 수)", d: "세트를 마쳤을 때 몇 번 더 할 수 있었는지를 적는 숫자예요. RIR 2면 2회 더 할 힘이 남았다는 뜻이에요." },
  rpe: { t: "RPE (운동 자각도)", d: "지금 운동이 얼마나 힘든지를 1(아주 편함)부터 10(최대)까지 매긴 점수예요." },
  "1rm": { t: "1RM (1회 최대 중량)", d: "딱 한 번 들 수 있는 가장 무거운 무게예요. 이 앱은 실제로 들지 않고 여러 번 든 기록으로 추정해요." },
  rm: { t: "RM (최대 반복)", d: "그 무게로 최대 몇 번 들 수 있는지예요. 10RM은 딱 10번 들 수 있는 무게예요." },
  rmf: { t: "1RM 추정 공식", d: "Epley·Brzycki·Lombardi는 여러 번 든 기록으로 1RM을 계산하는 공식이에요. 반복 수가 많을수록 공식마다 결과가 조금씩 달라져요." },
  volume: { t: "볼륨 (운동량)", d: "이 앱에서는 부위별로 일주일 동안 한 세트 수예요. 보조로 쓰인 부위는 0.5세트로 셉니다." },
  hyper: { t: "근비대 · 근력 · 근지구력", d: "근비대는 근육을 키우는 것, 근력은 무거운 무게를 드는 힘, 근지구력은 가벼운 무게를 오래 반복하는 힘이에요." },
  joint: { t: "다관절 · 단관절 운동", d: "다관절은 스쿼트처럼 여러 관절이 함께 움직이는 운동, 단관절은 바벨 컬처럼 한 관절만 움직이는 운동이에요." },
  inbody: { t: "인바디 (체성분 측정)", d: "몸무게를 근육·지방·수분으로 나눠 재는 체성분 측정이에요. 골격근량과 체지방률을 여기서 얻어요." },
  smm: { t: "골격근량", d: "팔·다리·몸통을 움직이는 근육의 무게예요. 인바디로 측정해요." },
  bf: { t: "체지방률", d: "몸무게 중 지방이 차지하는 비율(%)이에요." },
  lbm: { t: "제지방량", d: "몸무게에서 지방을 뺀 나머지(근육·뼈·수분 등) 무게예요." },
  bmi: { t: "BMI (체질량지수)", d: "몸무게(kg)를 키(m)의 제곱으로 나눈 값이에요. 근육과 지방을 구분하지 못해 참고용이에요." },
  ffmi: { t: "FFMI (제지방량 지수)", d: "키를 고려한 근육량 지표예요. 제지방량을 키(m)의 제곱으로 나눠요." },
  ace: { t: "ACE 체지방 분류", d: "미국운동협회(ACE)가 정한 성별 체지방률 구간(운동선수·피트니스·평균·비만)이에요." },
  bmr: { t: "BMR (기초대사량)", d: "아무것도 하지 않고 쉬기만 해도 하루에 쓰는 열량이에요." },
  tdee: { t: "TDEE (하루 총 소비 열량)", d: "기초대사량에 활동계수를 곱한, 하루 동안 실제로 쓰는 열량이에요. 목표 섭취량은 여기서 더하거나 빼서 정해요." },
  act: { t: "활동계수", d: "평소 활동량을 숫자로 나타낸 값이에요. 이 앱은 최근 14일 운동 횟수로 자동 계산해 기초대사량에 곱해요." },
  mifflin: { t: "Mifflin-St Jeor 공식", d: "키·몸무게·나이·성별로 기초대사량을 계산하는 공식이에요. 체지방률을 모를 때 써요." },
  katch: { t: "Katch-McArdle 공식", d: "제지방량으로 기초대사량을 계산하는 공식이에요. 인바디 체지방률이 있으면 이 공식을 써요." },
  macro: { t: "탄단지", d: "탄수화물·단백질·지방, 열량을 내는 3대 영양소예요." },
  keto: { t: "키토제닉 식단", d: "탄수화물을 아주 적게, 지방을 많이 먹어 몸이 지방을 주 연료로 쓰게 하는 식단이에요." },
  carni: { t: "카니보어 식단", d: "고기·생선·달걀 같은 동물성 식품 위주로 먹고 탄수화물을 거의 먹지 않는 식단이에요." },
  ea: { t: "에너지 가용성", d: "먹은 열량에서 운동으로 쓴 열량을 빼고 제지방량으로 나눈 값이에요. 30kcal/kg보다 낮으면 회복과 호르몬에 무리가 갈 수 있어요." },
  hrmax: { t: "최대심박 (HRmax)", d: "심장이 1분에 뛸 수 있는 최대 횟수예요. 나이로 추정해요." },
  rhr: { t: "안정시 심박", d: "편히 쉬고 있을 때의 1분 심박수예요. 아침에 일어나자마자 재면 가장 정확해요." },
  hrr: { t: "여유심박 (HRR)", d: "최대심박에서 안정시 심박을 뺀 값으로, 운동에 쓸 수 있는 심박 범위예요." },
  karvonen: { t: "Karvonen 방식", d: "여유심박으로 운동 강도를 정하는 방법이에요. 안정시 심박을 반영해서 사람마다 더 잘 맞아요." },
  tanaka: { t: "Tanaka 공식", d: "최대심박을 208 − 0.7×나이로 추정하는 공식이에요. 흔히 쓰는 220−나이보다 오차가 작아요." },
  zone: { t: "심박 존 (Zone 1–5)", d: "운동 강도를 심박수에 따라 5단계로 나눈 구간이에요. 숫자가 클수록 힘든 운동이에요." },
  bpm: { t: "bpm", d: "1분 동안 심장이 뛰는 횟수예요." },
  vo2: { t: "VO2max (최대 산소 섭취량)", d: "운동할 때 몸이 쓸 수 있는 산소의 최대치로, 심폐 체력을 보여 주는 지표예요." },
  lt: { t: "젖산역치", d: "운동이 갑자기 힘들어지며 피로 물질이 빠르게 쌓이기 시작하는 강도예요. 이 지점을 높이면 더 오래 빠르게 운동할 수 있어요." },
  mito: { t: "미토콘드리아", d: "세포 안에서 산소로 에너지를 만드는 작은 공장이에요. Zone 2 운동으로 늘릴 수 있어요." },
  interval: { t: "인터벌", d: "아주 힘든 구간과 쉬는 구간을 번갈아 반복하는 훈련이에요." },
  glyco: { t: "해당과정", d: "탄수화물(포도당)을 빠르게 분해해 에너지를 만드는 과정이에요. 고강도 운동에서 많이 써요." },
  reds: { t: "RED-S (상대적 에너지 결핍)", d: "운동량에 비해 너무 적게 먹어 생기는 상태예요. 피로·부상·생리 불순·골밀도 저하로 이어질 수 있어요." },
  usage: { t: "소진률", d: "판매한 수업 수 중 이미 끝난 수업(노쇼 포함, 취소 제외)의 비율이에요. 20회 중 12회 끝났으면 60%예요." },
  pace: { t: "소진 속도", d: "최근 4주 동안 끝난 수업 수를 주 단위로 바꾼 값이에요. 시작한 지 4주가 안 됐으면 시작일부터 계산해요. 계획 속도는 수업 수를 수업 기한으로 나눈 값이에요." },
  finish: { t: "예상 소진일", d: "남은 세션을 다 쓸 것으로 보이는 날이에요. 잡아 둔 수업으로 먼저 채우고, 모자라면 마지막 수업 뒤로 소진 속도대로 이어서 계산해요." },
  renew: { t: "재등록 예정", d: "예상 소진일과 소진 기한 중 빠른 날이 이번 달이면 ‘이번 달’, 다음 달이면 ‘다음 달’이에요. 세션을 다 썼거나 기한이 지났으면 ‘지금 필요’예요." },
  mu_chest: { t: "가슴 (대흉근)", d: "가슴 앞쪽을 덮는 넓은 근육이에요. 팔을 앞으로 미는 동작(벤치프레스·푸시업)에 써요." },
  mu_back: { t: "등 (광배근·승모근 등)", d: "겨드랑이 아래부터 허리 위까지 몸 뒤쪽을 덮는 근육이에요. 당기는 동작(풀업·랫풀다운·로우)에 써요." },
  mu_shoulders: { t: "어깨 (삼각근)", d: "어깨를 둥글게 감싼 근육이에요. 팔을 앞·옆·뒤로 들어 올릴 때 써요(오버헤드프레스·레터럴 레이즈)." },
  mu_biceps: { t: "이두 (위팔 두갈래근)", d: "위팔 앞쪽, 흔히 ‘알통’이라 부르는 근육이에요. 팔꿈치를 굽힐 때 써요(바벨 컬·로우·풀업 보조)." },
  mu_triceps: { t: "삼두 (위팔 세갈래근)", d: "위팔 뒤쪽 근육으로, 팔 굵기의 절반 이상을 차지해요. 팔꿈치를 펼 때 써요(푸시다운·딥스·벤치프레스 보조)." },
  mu_forearms: { t: "전완 (팔꿈치 아래 팔)", d: "팔꿈치와 손목 사이 근육이에요. 무언가를 꽉 쥐거나 손목을 굽히고 펼 때 써요(리스트 컬·데드행·파머스 워크)." },
  mu_quads: { t: "대퇴사두 (허벅지 앞쪽)", d: "허벅지 앞쪽의 네 갈래 근육이에요. 무릎을 펼 때 써요(스쿼트·런지·레그 익스텐션)." },
  mu_hamstrings: { t: "햄스트링 (허벅지 뒤쪽)", d: "허벅지 뒤쪽의 세 근육(대퇴이두근·반건양근·반막양근)을 묶어 부르는 이름이에요. 무릎을 굽히고 상체를 세울 때 써요(데드리프트·레그 컬).",
    why: ["왜 햄스트링만 영어인가요?", "한 근육이 아니라 세 근육의 묶음이라, ‘대퇴사두’처럼 짧게 굳은 우리말 이름이 없어요. ‘넓적다리뒤근육’ 같은 의학 용어는 있지만 책마다 이름이 달라서, 운동할 때 가장 널리 통하는 ‘햄스트링’으로 적었어요."] },
  mu_adductors: { t: "내전근 (허벅지 안쪽)", d: "허벅지 안쪽 근육이에요. 벌린 다리를 모으고 골반을 잡아 줄 때 써요(힙 어덕션·스모 스쿼트·스모 데드리프트)." },
  mu_glutes: { t: "둔근 (엉덩이 근육)", d: "엉덩이 근육이에요. 다리를 뒤로 밀고 골반을 세울 때 써요(힙 쓰러스트·스쿼트·데드리프트)." },
  mu_calves: { t: "종아리 (비복근·가자미근)", d: "무릎 아래 다리 뒤쪽 근육이에요. 발끝으로 설 때 써요(카프 레이즈·걷기·달리기)." },
  mu_abs: { t: "복근 (복직근·복사근)", d: "배 앞쪽과 옆쪽 근육이에요. 몸통을 굽히고 버틸 때 써요(크런치·플랭크)." },
  lean: { t: "린매스업", d: "체지방은 거의 늘리지 않으면서 근육을 천천히 늘리는 방법이에요. 하루 소비 열량보다 조금(약 5%)만 더 먹고 근력운동을 꾸준히 해요." },
  bulk: { t: "벌크업", d: "근육을 빨리 늘리려고 하루 소비 열량보다 넉넉히(약 15%) 더 먹는 방법이에요. 근육과 함께 체지방도 어느 정도 늘어요." },
  ketoflu: { t: "키토 플루", d: "키토제닉 식단 초기에 생기는 두통·피로·무기력 같은 증상이에요. 물과 전해질을 챙기면 줄어요." },
};
/* 이름을 왜 이렇게 적었는지 (TERMS의 why: [질문, 답]). 말풍선·회복 신체도·부위 설명 목록이 같이 씀 */
const TermWhy = ({ why }) => (why ? <span className="termwhy"><b>{why[0]}</b>{why[1]}</span> : null);
/* 문자열 속 용어 자동 표시: 긴 것부터, 문자열마다 용어당 첫 번째만 */
const TERM_TOKENS = [
  ["Katch-McArdle", "katch"], ["Mifflin", "mifflin"], ["Karvonen", "karvonen"], ["Tanaka", "tanaka"], ["VO2max", "vo2"],
  ["Epley", "rmf"], ["Brzycki", "rmf"], ["Lombardi", "rmf"], ["HRmax", "hrmax"], ["HRR", "hrr"], ["TDEE", "tdee"], ["BMR", "bmr"],
  ["RED-S", "reds"], ["FFMI", "ffmi"], ["BMI", "bmi"], ["ACE", "ace"], ["RIR", "rir"], ["RPE", "rpe"], ["1RM", "1rm"], ["bpm", "bpm"],
  ["에너지 가용성", "ea"], ["안정시 심박", "rhr"], ["여유심박", "hrr"], ["최대심박수", "hrmax"], ["최대심박", "hrmax"], ["활동계수", "act"],
  ["골격근량", "smm"], ["골격근", "smm"], ["체지방률", "bf"], ["체지방", "bf"], ["제지방량", "lbm"], ["제지방", "lbm"], ["젖산역치", "lt"], ["미토콘드리아", "mito"],
  ["인터벌", "interval"], ["해당과정", "glyco"], ["키토 플루", "ketoflu"], ["키토제닉", "keto"], ["카니보어", "carni"], ["탄단지", "macro"],
  ["린매스업", "lean"], ["벌크업", "bulk"], ["대퇴사두", "mu_quads"], ["햄스트링", "mu_hamstrings"],
    ["볼륨", "volume"], ["심박 존", "zone"], ["인바디", "inbody"], ["근비대", "hyper"], ["근지구력", "hyper"], ["다관절", "joint"], ["단관절", "joint"],
];
const TERM_RE = new RegExp("(^|[^A-Za-z0-9])(" + TERM_TOKENS.map(([w]) => w.replace(/[-]/g, "\\-")).join("|") + ")(?![A-Za-z])", "g");
const TERM_OF = Object.fromEntries(TERM_TOKENS);
function tx(s) {
  if (typeof s !== "string") return s;
  const out = [], seen = new Set(); let last = 0, m, i = 0;
  TERM_RE.lastIndex = 0;
  while ((m = TERM_RE.exec(s))) {
    const k = TERM_OF[m[2]], at = m.index + m[1].length; if (seen.has(k)) continue; seen.add(k);
    if (at > last) out.push(s.slice(last, at));
    out.push(<Term key={i++} k={k}>{m[2]}</Term>); last = at + m[2].length;
  }
  if (!out.length) return s;
  if (last < s.length) out.push(s.slice(last));
  return out;
}
/* 신체도 (앞·뒤). 직접 그린 도형, 부위 키는 MUSCLES와 같음. fill: {부위: 색}, on: 고른 부위, onPick: 누르면 */
const BODY = { base: "<circle cx=\"60\" cy=\"18\" r=\"12\"/><rect x=\"53\" y=\"28\" width=\"14\" height=\"12\" rx=\"4\"/><path d=\"M30 44 Q60 34 90 44 L92 70 Q88 96 84 118 L80 138 Q60 146 40 138 L36 118 Q32 96 28 70 Z\"/><path d=\"M27 48 Q18 52 19 70 L17 100 Q15 118 17 134 L25 134 Q28 116 30 100 L36 70 Z\"/><path d=\"M93 48 Q102 52 101 70 L103 100 Q105 118 103 134 L95 134 Q92 116 90 100 L84 70 Z\"/><path d=\"M40 134 Q60 142 80 134 L82 150 Q80 190 76 212 L74 252 L64 252 Q62 210 60 160 Q58 210 56 252 L46 252 L44 212 Q40 190 38 150 Z\"/>", lines: { f: "<path d=\"M60 77 V117 M52 88 H68 M52 99 H68 M52 109 H68\"/>", b: "<path d=\"M60 44 V110\"/>" },
  f: {"shoulders":"<ellipse cx=\"31\" cy=\"52\" rx=\"9\" ry=\"10\"/><ellipse cx=\"89\" cy=\"52\" rx=\"9\" ry=\"10\"/>","chest":"<path d=\"M59 47 Q46 45 38 52 Q37 66 44 71 Q53 73 59 69 Z\"/><path d=\"M61 47 Q74 45 82 52 Q83 66 76 71 Q67 73 61 69 Z\"/>","biceps":"<ellipse cx=\"26\" cy=\"78\" rx=\"6\" ry=\"14\" transform=\"rotate(8 26 78)\"/><ellipse cx=\"94\" cy=\"78\" rx=\"6\" ry=\"14\" transform=\"rotate(-8 94 78)\"/>","forearms":"<ellipse cx=\"22.5\" cy=\"113\" rx=\"5\" ry=\"16\" transform=\"rotate(4 22.5 113)\"/><ellipse cx=\"97.5\" cy=\"113\" rx=\"5\" ry=\"16\" transform=\"rotate(-4 97.5 113)\"/>","abs":"<rect x=\"51\" y=\"75\" width=\"18\" height=\"44\" rx=\"6\"/><path d=\"M45 78 Q49 96 49 118 L44 114 Q41 96 42 80 Z\"/><path d=\"M75 78 Q71 96 71 118 L76 114 Q79 96 78 80 Z\"/>","quads":"<path d=\"M42 146 Q51 142 58 150 Q59 176 55 200 Q49 206 45 200 Q39 176 42 146 Z\"/><path d=\"M78 146 Q69 142 62 150 Q61 176 65 200 Q71 206 75 200 Q81 176 78 146 Z\"/>","adductors":"<path d=\"M59.4 147 Q55 143 50 146 Q53 166 58 184 Q59.4 166 59.4 147 Z\"/><path d=\"M60.6 147 Q65 143 70 146 Q67 166 62 184 Q60.6 166 60.6 147 Z\"/>","calves":"<path d=\"M46 214 Q50 208 54 214 Q55 230 53 244 L48 244 Q45 228 46 214 Z\"/><path d=\"M74 214 Q70 208 66 214 Q65 230 67 244 L72 244 Q75 228 74 214 Z\"/>"},
  b: {"back":"<path d=\"M44 42 Q60 36 76 42 L72 56 Q60 60 48 56 Z\"/><path d=\"M40 58 Q60 64 80 58 Q83 80 74 104 Q66 112 60 112 Q54 112 46 104 Q37 80 40 58 Z\"/>","shoulders":"<ellipse cx=\"31\" cy=\"52\" rx=\"9\" ry=\"10\"/><ellipse cx=\"89\" cy=\"52\" rx=\"9\" ry=\"10\"/>","triceps":"<ellipse cx=\"25\" cy=\"79\" rx=\"6\" ry=\"14\" transform=\"rotate(8 25 79)\"/><ellipse cx=\"95\" cy=\"79\" rx=\"6\" ry=\"14\" transform=\"rotate(-8 95 79)\"/>","forearms":"<ellipse cx=\"22.5\" cy=\"113\" rx=\"5\" ry=\"16\" transform=\"rotate(4 22.5 113)\"/><ellipse cx=\"97.5\" cy=\"113\" rx=\"5\" ry=\"16\" transform=\"rotate(-4 97.5 113)\"/>","glutes":"<path d=\"M41 128 Q50 120 59 126 L59 146 Q50 152 42 146 Q38 136 41 128 Z\"/><path d=\"M79 128 Q70 120 61 126 L61 146 Q70 152 78 146 Q82 136 79 128 Z\"/>","hamstrings":"<path d=\"M43 154 Q51 150 58 156 Q58 180 55 200 Q49 204 46 200 Q41 178 43 154 Z\"/><path d=\"M77 154 Q69 150 62 156 Q62 180 65 200 Q71 204 74 200 Q79 178 77 154 Z\"/>","calves":"<path d=\"M46 212 Q51 206 55 212 Q57 228 54 240 L48 240 Q44 226 46 212 Z\"/><path d=\"M74 212 Q69 206 65 212 Q63 228 66 240 L72 240 Q76 226 74 212 Z\"/>"} };
function BodyMap({ fill = {}, on, onPick, small, id }) {
  const fig = (side, dx) => <g transform={"translate(" + dx + " 0)"}>
    <g className="bm-base" dangerouslySetInnerHTML={{ __html: BODY.base }} />
    {Object.entries(BODY[side]).map(([k, h]) => <g key={k} data-mu={k} className={"bm-mu" + (on === k ? " on" : "") + (onPick ? " tap" : "")} style={fill[k] ? { fill: fill[k] } : undefined}
      onClick={onPick ? (e) => { e.stopPropagation(); onPick(k); } : undefined} dangerouslySetInnerHTML={{ __html: h }} />)}
    <g className="bm-line" dangerouslySetInnerHTML={{ __html: BODY.lines[side] }} />
    <text x="60" y="259" className="bm-t">{side === "f" ? "앞" : "뒤"}</text>
  </g>;
  return <svg className={"bodymap" + (small ? " sm" : "")} id={id} viewBox="0 0 250 262" role="img" aria-label="신체 부위 그림">{fig("f", 0)}{fig("b", 130)}</svg>;
}
let termSeq = 0;
function Term({ k, children }) {
  const info = TERMS[k]; const id = useRef(++termSeq).current; const ref = useRef(null), pop = useRef(null);
  const [pos, setPos] = useState(null);
  useEffect(() => {
    if (!pos) return;
    const other = (e) => { if (e.detail !== id) setPos(null); };
    const outside = (e) => { if (ref.current && ref.current.contains(e.target)) return; if (pop.current && pop.current.contains(e.target)) return; setPos(null); };
    const close = () => setPos(null);
    window.addEventListener("term-open", other); document.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", close, true); window.addEventListener("resize", close);
    return () => { window.removeEventListener("term-open", other); document.removeEventListener("pointerdown", outside, true); window.removeEventListener("scroll", close, true); window.removeEventListener("resize", close); };
  }, [pos]);
  // 설명이 길어 위·아래 어느 쪽에도 다 안 들어가면 화면 안으로 옮김
  React.useLayoutEffect(() => {
    if (!pos || !pop.current) return;
    const r = pop.current.getBoundingClientRect(), vh = window.innerHeight;
    if (r.top < 8 || r.bottom > vh - 8) { const top = Math.max(8, Math.min(r.top, vh - r.height - 8)); if (top !== pos.top) setPos({ ...pos, top, bottom: null }); }
  }, [pos]);
  useBack(() => setPos(null), !!pos);
  if (!info) return children;
  const toggle = (e) => {
    e.stopPropagation(); e.preventDefault();
    if (pos) { setPos(null); return; }
    const r = ref.current.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, w = Math.min(300, vw - 24);
    const left = Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2));
    const need = (k.startsWith("mu_") ? 330 : 190) + (info.why ? 180 : 0), below = r.bottom + need < vh || r.top < need + 10;
    setPos({ left, w, top: below ? r.bottom + 8 : null, bottom: below ? null : vh - r.top + 8 });
    window.dispatchEvent(new CustomEvent("term-open", { detail: id }));
  };
  return (<>
    <span ref={ref} className={"term" + (pos ? " on" : "")} role="button" tabIndex={0} data-term={k} aria-expanded={!!pos}
      onClick={toggle} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") toggle(e); }}>{children || info.t}</span>
    {pos && ReactDOM.createPortal(
      <div ref={pop} className="termpop" role="dialog" aria-label={info.t} onClick={(e) => e.stopPropagation()}
        style={{ left: pos.left, width: pos.w, top: pos.top ?? "auto", bottom: pos.bottom ?? "auto" }}>
        <b>{info.t}</b>{k.startsWith("mu_") && MUSCLES[k.slice(3)] && <BodyMap small on={k.slice(3)} fill={{ [k.slice(3)]: "var(--fill)" }} />}<p>{info.d}</p><TermWhy why={info.why} />
        <a href={webUrl("guide/glossary.html#" + k)} onClick={(e) => { e.preventDefault(); setPos(null); openDoc("guide/glossary.html#" + k); }}>자세한 설명 보기 ›</a>
      </div>, document.body)}
  </>);
}
function Cite({ ids }) {
  const { openRefs } = useStore();
  return <button className="cite" onClick={(e) => { e.stopPropagation(); openRefs(ids); }}>근거 {ids.length}</button>;
}
function Seg({ value, options, onChange, small }) {
  return (
    <div className={"seg" + (small ? " sm" : "")} role="tablist">
      {options.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}
/* 한 탭 안의 화면을 나누는 큰 탭: 그림 + 이름. 그 아래에서 다시 나눌 때는 Seg */
function BigTabs({ value, options, onChange }) {
  return (
    <div className="seg tiles" role="tablist">
      {options.map(([v, l]) => <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}><Ic k={v} />{l}</button>)}
    </div>
  );
}
/* 카드 제목 옆 글자 단추: 추가+ (열려 있으면 닫기) */
const AddText = ({ open, onClick, ...rest }) => <button type="button" className="textbtn" aria-expanded={!!open} onClick={onClick} {...rest}>{open ? "닫기" : "추가+"}</button>;
function Field({ label, children, hint }) {
  return <label className="field"><span>{tx(label)}</span>{children}{hint && <em>{tx(hint)}</em>}</label>;
}
/* 계산에 쓰인 입력값 칸: 다른 수치 칸(kv3)과 같은 모양. 누르면 그 값을 고치는 탭으로 */
function Source({ label, value, sub, onClick }) {
  const Tag = onClick ? "button" : "div";
  return <Tag type={onClick ? "button" : undefined} className={"srct" + (onClick ? " tap" : "")} onClick={onClick}>
    <span className="srct-l">{tx(label)}{onClick && <i aria-hidden="true">›</i>}</span>
    <b>{value}</b>{sub && <span className="srct-s">{sub}</span>}
  </Tag>;
}
function Spark({ data, h = 44, unit = "" }) {
  if (data.length < 2) return <p className="muted small">기록이 2개 이상이면 추세가 표시됩니다.</p>;
  const w = 300, vals = data.map((d) => d.v), mn = Math.min(...vals), mx = Math.max(...vals), pad = (mx - mn) * 0.15 || 1;
  const x = (i) => 6 + (i * (w - 12)) / (data.length - 1), y = (v) => 6 + (h - 12) * (1 - (v - mn + pad) / (mx - mn + 2 * pad));
  const pts = data.map((d, i) => `${x(i)},${y(d.v)}`).join(" ");
  const last = data[data.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="spark" preserveAspectRatio="none" aria-label={`추세, 최근 ${fmt(last.v, 1)}${unit}`}>
      <polyline points={`${x(0)},${h} ${pts} ${x(data.length - 1)},${h}`} fill="var(--accent-soft)" stroke="none" />
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <circle cx={x(data.length - 1)} cy={y(last.v)} r="3.5" fill="var(--accent)" />
    </svg>
  );
}
// 회복 %: 다 되기 전에는 반올림으로 100%가 되지 않게 99%까지만
const pct100 = (x) => (x >= 1 ? 100 : Math.min(99, Math.round(x * 100)));
function Bar({ pct, color }) { return <div className="bar"><i style={{ width: `${Math.min(100, Math.max(0, pct * 100))}%`, background: color || "var(--accent)" }} /></div>; }
const ZCOL = ["var(--z1)", "var(--z2)", "var(--z3)", "var(--z4)", "var(--z5)"];

/* ───────── 홈 ───────── */
function Home({ d, go }) {
  const { m, body, energy, zones, recovery, weekly, sessions, zoneMin } = d;
  const { db, srv } = useStore(), see = (k) => may(srv, k, m);
  const ready = Object.keys(MUSCLES).filter((k) => !recovery[k] || recovery[k].pct >= 1);
  const resting = Object.keys(MUSCLES).filter((k) => recovery[k] && recovery[k].pct < 1);
  const tpl = HR_TEMPLATES[GOALS[m.goal].hr];
  const cardioWeek = zoneMin.reduce((a, b) => a + b, 0);
  const lowVol = Object.entries(weekly).filter(([k, v]) => v.sets < 10 && !MUSCLES[k].aux).map(([k]) => MUSCLES[k].name);
  return (
    <div className="stack">
      <div className="hero">
        <div>
          <p className="eyebrow">{GOALS[m.goal].name} · {sexShort(m.sex)} · {ageText(d.age)}</p>
          <h2>{m.name} 회원님</h2>
          <p className="muted small">{see("work.view") && <>최근 14일 운동 {d.recent14}회 · </>}<Term k="act">활동계수</Term> {d.actFactor}</p>
        </div>
        <button className="btn ghost" onClick={() => go("member")}>프로필</button>
      </div>

      <div className="grid2">
        {see("meal.view") && <Card title="오늘 목표 섭취" onClick={() => go("nutrition")} right={energy && <span className="chip">{energy.method === "katch" ? <Term k="katch">Katch-McArdle</Term> : <Term k="mifflin">Mifflin</Term>}</span>}>
          {energy ? <>
            <p className="big">{fmt(energy.target)}<small> kcal</small></p>
            <div className="macro-row"><span>단 {fmt(energy.protein)}g</span><span>탄 {fmt(energy.carb)}g</span><span>지 {fmt(energy.fat)}g</span></div>
            {(() => { const t = mealSum(mealsOn(db, d.m.id, todayISO())); const p = pctOf(t.kcal, energy.target); return <div id="home-meal" style={{ marginTop: 8 }}><p className="small"><span className="nw">오늘 먹은 것 {fmt(t.kcal)}kcal</span> · <b>{p}%</b></p><Bar pct={Math.min(1, p / 100)} color={p > 110 ? "var(--z5)" : p >= 90 ? "var(--ok-fill)" : "var(--fill)"} /></div>; })()}
          </> : <p className="muted">신체 정보를 입력하면 계산됩니다.</p>}
        </Card>}
        <Card title="최근 인바디" onClick={() => go("member")} right={body && <span className="muted small">{body.date}</span>}>
          {body ? <div className="kv3">
            <div><b>{fmt(body.weightKg, 1)}<small>kg</small></b><span>체중</span></div>
            <div><b>{fmt(body.smmKg, 1)}<small>kg</small></b><span><Term k="smm">골격근</Term></span></div>
            <div><b>{fmt(body.bodyFatPct, 1)}<small>%</small></b><span><Term k="bf">체지방</Term></span></div>
          </div> : <p className="muted">아직 측정 기록이 없습니다.</p>}
        </Card>
      </div>

      <div className="pcols"><div className="pcol">
      {see("stats.view") && <Card title="부위별 회복 상태" onClick={() => go("recovery")} right={<span className="muted small">운동 가능 {ready.length}/{Object.keys(MUSCLES).length}</span>}>
        <div className="chips">
          {ready.map((k) => <span key={k} className="chip ok">{MUSCLES[k].name}</span>)}
          {resting.map((k) => <span key={k} className="chip wait">{MUSCLES[k].name} {pct100(recovery[k].pct)}%</span>)}
        </div>
        {lowVol.length > 0 && <p className="small muted" style={{ marginTop: 10 }}>이번 주 10세트 미만: {lowVol.join(", ")}</p>}
      </Card>}

      </div><div className="pcol">
      {see("stats.view") && <Card title="심박 존" onClick={() => go("heart")} right={d.hrMax ? <span className="muted small">최대 {d.hrMax} bpm</span> : null}>
        <div className="zstrip">{zones.map((z) => <div key={z.z} style={{ background: ZCOL[z.z - 1] }}><b>Z{z.z}</b><span>{z.from}–{z.to}</span></div>)}</div>
        <p className="small muted" style={{ marginTop: 10 }}>이번 주 유산소 {cardioWeek}분 · 템플릿 「{tpl.name}」 목표 <span className="nw">{tpl.total[0]}–{tpl.total[1]}분</span></p>
        <Bar pct={cardioWeek / tpl.total[0]} />
      </Card>}

      {see("work.view") && <Card title="최근 운동" onClick={() => go("workout")} right={<span className="muted small">{sessions.length}회 기록</span>}>
        {sessions.slice(0, 3).map((s) => <SessionLine key={s.id} s={s} />)}
      </Card>}
      </div></div>
    </div>
  );
}
/* 한 줄에 들어가는 만큼만 이름을 보여 주고 나머지는 "외 N개" (글자 잘림·줄바꿈 없이) */
let _fitCtx = null;
function FitList({ items, className }) {
  const ref = useRef(null); const [k, setK] = useState(items.length);
  const key = items.join("\u0001");
  const fit = () => {
    const el = ref.current; if (!el) return;
    const w = el.clientWidth; if (!w) return;
    _fitCtx = _fitCtx || document.createElement("canvas").getContext("2d");
    const cs = getComputedStyle(el); _fitCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const n = items.length; let best = 0;
    for (let i = n; i >= 1; i--) { const t = items.slice(0, i).join(" · ") + (i < n ? ` 외 ${n - i}개` : ""); if (_fitCtx.measureText(t).width <= w - 2) { best = i; break; } }
    setK(best);
  };
  React.useLayoutEffect(() => { fit(); const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (ro && ref.current) ro.observe(ref.current); return () => ro && ro.disconnect(); }, [key]);
  const n = items.length;
  return <span ref={ref} className={className} title={items.join(" · ")}>{k === 0 ? <span className="more">운동 {n}개</span> : <>{items.slice(0, k).join(" · ")}{k < n && <span className="more"> 외 {n - k}개</span>}</>}</span>;
}
function SessionLine({ s }) {
  const names = s.entries.map(entryLabel);
  const media = s.entries.reduce((a, e) => a + (e.media || []).length, 0);
  const sets = s.entries.reduce((a, e) => a + (e.kind === "strength" ? e.sets.length : 0), 0);
  return <div className="sline"><span className="date">{s.date.slice(5).replace("-", ".")}</span><FitList className="names" items={names} />{(s.trainerIds || []).length > 0 && <span className="tag pt">수업</span>}{media > 0 && <span className="muted small">첨부 {media}</span>}{sets > 0 && <span className="muted small">{sets}세트</span>}</div>;
}

/* 저장 버튼: 입력하면 자동 저장되지만, 눌러서 바로 저장하고 상태를 확인할 수 있게 */
function SaveBar() {
  const { srv, sync } = useStore();
  const [done, setDone] = useState(0);
  const save = async () => { if (srv) await srv.flush(); setDone(Date.now()); };
  const t = (ms) => new Date(ms).toTimeString().slice(0, 5);
  const st = !srv ? (done ? `이 기기에 저장했어요 (${t(done)})` : "입력하는 대로 이 기기에 자동 저장됩니다")
    : sync.state === "saving" ? "저장 중…" : sync.state === "error" ? "저장 실패: " + sync.msg
    : sync.state === "saved" && sync.at ? `서버에 저장됨 (${t(sync.at)}) · 입력하는 대로 자동 저장` : "입력하는 대로 자동 저장됩니다";
  return (
    <div className="savebar">
      <button className="btn" id="m-save" onClick={save} disabled={srv && sync.state === "saving"}>회원 정보 저장</button>
      <span className={"small" + (srv && sync.state === "error" ? " errtxt" : " muted")} role="status">{st}</span>
    </div>
  );
}

/* ───────── 회원 · 신체 기록 ───────── */
function MemberTab({ d, onBack }) {
  useBack(onBack || (() => {}), !!onBack);
  const { update, srv } = useStore();
  const { m, meas, body } = d;
  const role = srv?.profile.role;
  // 보유 상품: 휴대폰은 맨 위, 넓은 화면은 오른쪽 열 맨 위 (왼쪽은 회원 정보)
  const wide = useWide(), hold = srv && role === "trainer" && !m.mine && <div className="holdcard"><PackageCard m={m} />{may(srv, "lesson.view", m) && <PastPayCard m={m} />}</div> || srv && role === "member" && m.mine && <div className="holdcard"><MyProducts m={m} /></div>;
  // 서버 규칙과 같게: 마스터, 아무와도 연결 없는 회원 본인, 앱 연결 전인 회원을 혼자 맡은 강사(센터 없는 회원) 또는 관리자(내 센터만 다니는 회원)
  const tids = m.trainerIds || [], cs = m.centers || [];
  const inMine = (id) => id === srv.user.id || srv.centerStaff.some((s) => s.id === id);
  const see = (k) => may(srv, k, m), canDelete = see("mem.del") && (!srv || srv.master || (m.mine ? !tids.length && !cs.length : !m.linked && (cs.length ? srv.admin && cs.every((c) => c === srv.act) && tids.every(inMine) : tids.every((id) => id === srv.user.id))));
  const [form, setForm] = useState({ date: todayISO(), heightCm: body?.heightCm || "", weightKg: "", smmKg: "", bodyFatPct: "" });
  const [confirmDel, setConfirmDel] = useState(false);
  const up = (k, v) => update((x) => { x.members = x.members.map((mm) => (mm.id === m.id ? { ...mm, [k]: v } : mm)); });
  const addMeas = () => {
    if (!form.heightCm || !form.weightKg) return;
    update((x) => { x.measurements.push({ id: uid(), memberId: m.id, date: form.date, heightCm: +form.heightCm, weightKg: +form.weightKg, smmKg: form.smmKg ? +form.smmKg : null, bodyFatPct: form.bodyFatPct ? +form.bodyFatPct : null, ...stampRec(srv, m) }); });
    setForm({ ...form, weightKg: "", smmKg: "", bodyFatPct: "" });
  };
  const delMember = () => update((x) => {
    x.members = x.members.filter((mm) => mm.id !== m.id);
    x.measurements = x.measurements.filter((r) => r.memberId !== m.id);
    x.sessions = x.sessions.filter((r) => r.memberId !== m.id);
    x.activeId = x.members[0]?.id || null;
  });
  return (
    <div className="stack">
      {onBack && <div className="row between"><button className="textbtn" id="m-back" onClick={onBack}>‹ 회원 목록</button><b className="gold">{m.name}</b></div>}
      <div className="pcols mcols"><div className="pcol">
      {!wide && hold}
      <Fold sum={[GOALS[m.goal]?.name, { M: "남", F: "여" }[m.sex], d.age != null && d.age + "세", m.phone].filter(Boolean).join(" · ")} title="회원 정보" right={<span className="muted small">한 번 입력하면 영양·분석에 반영</span>}>
        <fieldset className="plain" disabled={!see("mem.edit")}><div className="form">
          <Field label="이름"><input id="m-name" value={m.name} onChange={(e) => up("name", e.target.value)} /></Field>
          <Field label="성별"><Seg value={m.sex} options={[["M", "남"], ["F", "여"]]} onChange={(v) => up("sex", v)} small /></Field>
          <Field label="생년월일" hint={d.age != null ? `만 ${d.age}세` : ""}><input id="m-birth" type="date" value={m.birth} onChange={(e) => up("birth", e.target.value)} /></Field>
          <Field label="연락처"><input id="m-phone" value={m.phone || ""} onChange={(e) => up("phone", e.target.value)} /></Field>
          <Field label="운동 목적" hint={GOAL_DESC[m.goal]}>
            <select id="m-goal" value={m.goal} onChange={(e) => up("goal", e.target.value)}>{Object.entries(GOALS).map(([k, g]) => <option key={k} value={k}>{g.name}</option>)}</select>
          </Field>
          <Field label="안정시 심박 (bpm, 선택)" hint="아침에 눈뜨자마자 누운 채로 1분 동안 맥박 수, 또는 워치의 ‘안정시 심박’. 모르면 비워 두세요."><input id="m-rhr" type="number" inputMode="numeric" value={m.restingHR || ""} onChange={(e) => up("restingHR", e.target.value ? +e.target.value : "")} /></Field>
          {role === "member" && (m.trainerIds || []).length + (m.centers || []).length ? <div className="field"><span>강사 메모 (부상·특이사항)</span><p className="note" id="m-memo-ro">{m.memo || "없음"}</p><em>강사가 적는 칸이에요. 바꿀 내용은 강사에게 말해 주세요.</em></div>
            : <Field label="메모 (부상·특이사항)" ><textarea id="m-memo" rows="2" value={m.memo || ""} onChange={(e) => up("memo", e.target.value)} /></Field>}
        </div></fieldset>
        {see("mem.edit") ? <SaveBar /> : <p className="small muted" id="m-off">{offText("회원 정보 수정")}</p>}
      </Fold>

      <LinkCard m={m} />

      </div><div className="pcol">
      {wide && hold}
      {see("body.add") && <Fold sum={body ? `최근 ${body.weightKg}kg` : "아직 없음"} title="인바디 · 신체 측정 추가">
        <div className="form cols">
          <Field label="측정일"><input id="b-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="키 cm"><input id="b-h" type="number" inputMode="decimal" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} /></Field>
          <Field label="체중 kg"><input id="b-w" type="number" inputMode="decimal" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} /></Field>
          <Field label="골격근량 kg"><input id="b-smm" type="number" inputMode="decimal" value={form.smmKg} onChange={(e) => setForm({ ...form, smmKg: e.target.value })} /></Field>
          <Field label="체지방률 %" hint="있으면 제지방 기반 공식 사용"><input id="b-bf" type="number" inputMode="decimal" value={form.bodyFatPct} onChange={(e) => setForm({ ...form, bodyFatPct: e.target.value })} /></Field>
        </div>
        <button className="btn" onClick={addMeas} disabled={!form.heightCm || !form.weightKg}>측정 기록 저장</button>
      </Fold>}

      {body && <Fold sum={`BMI ${fmt(body.bmi, 1)} · 제지방 ${fmt(body.lbm, 1)}kg`} title="신체 조성 분석" right={<Cite ids={["ace", "kouri"]} />}>
        <div className="kv3">
          <div><b>{fmt(body.bmi, 1)}</b><span>{tx("BMI")}</span></div>
          <div><b>{fmt(body.lbm, 1)}</b><span>{tx("제지방량 kg")}</span></div>
          <div><b>{fmt(body.ffmiN, 1)}</b><span>{tx("FFMI(보정)")}</span></div>
        </div>
        {body.cls && <p className="small" style={{ marginTop: 10 }}>체지방률 {body.bodyFatPct}% → <b>{m.sex === "M" ? "남성" : "여성"} 기준 「{body.cls}」</b> 범위 (<Term k="ace">ACE</Term>)</p>}
      </Fold>}

      <Fold sum={meas.length ? `${meas.length}회 · 마지막 ${mdText(meas[meas.length - 1].date)}` : "기록 없음"} title="측정 이력" right={<span className="muted small">{meas.length}회</span>}>
        <div className="grid2 tight">
          <div><p className="small muted">체중 kg</p><Spark data={meas.map((x) => ({ v: x.weightKg }))} unit="kg" /></div>
          <div><p className="small muted">체지방 %</p><Spark data={meas.filter((x) => x.bodyFatPct).map((x) => ({ v: x.bodyFatPct }))} unit="%" /></div>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>날짜</th><th>키</th><th>체중</th><th><Term k="smm">골격근</Term></th><th><Term k="bf">체지방</Term></th><th /></tr></thead>
          <tbody>{[...meas, ...d.privates.filter((x) => x.kind === "measurement").map((x) => ({ ...x, stub: true }))].sort((a, b) => b.date.localeCompare(a.date)).map((x) => x.stub
            ? <tr key={x.id} className="private-row"><td>{x.date}</td><td colSpan="5" className="muted small">비공개 기록{x.centerName ? ` · ${x.centerName}` : ""}</td></tr>
            : <tr key={x.id} data-meas={x.id}>
            <td>{x.date}{srv && <RecTag r={x} m={m} />}</td><td>{x.heightCm}</td><td>{x.weightKg}</td><td>{x.smmKg ?? "—"}</td><td>{x.bodyFatPct ?? "—"}</td>
            <td className="nowrap"><PublicToggle kind="measurement" r={x} m={m} />{canEditRec(srv, x, m, "body.del") && <button className="x" aria-label="삭제" onClick={() => update((y) => { y.measurements = y.measurements.filter((r) => r.id !== x.id); })}>×</button>}</td>
          </tr>)}</tbody>
        </table></div>
        {srv && <p className="small muted">{!see("body.del") ? offText("인바디 삭제") : m.mine ? "내가 쓴 기록만 지울 수 있어요." : srv.admin ? "우리 센터에서 쓴 기록은 언제든 지울 수 있어요." : "강사는 쓴 지 3일 안의 기록만 지울 수 있어요."}</p>}
      </Fold>

      </div></div>
    {canDelete && <div className="danger-zone">
        {!confirmDel ? <button className="btn ghost small" onClick={() => setConfirmDel(true)}>이 회원 삭제</button> :
          <div className="row"><span className="small">{m.name} 회원의 모든 기록이 삭제됩니다.</span><button className="btn danger small" onClick={delMember}>삭제</button><button className="btn ghost small" onClick={() => setConfirmDel(false)}>취소</button></div>}
      </div>}
    </div>
  );
}

/* ───────── 운동 일지 + 강도 계산기 ───────── */
/* ───────── 사진·영상 (Supabase Storage, 회원 폴더별) ───────── */
const signedCache = new Map(); // path -> { url, exp }
function useSignedUrls(paths, bucket = BUCKET) {
  const { srv } = useStore();
  const key = paths.join("|");
  const [, bump] = useState(0);
  useEffect(() => {
    if (!srv || !paths.length) return;
    const need = paths.filter((p) => { const c = signedCache.get(p); return !c || c.exp < Date.now() + 60000; });
    if (!need.length) return;
    let alive = true;
    srv.sb.storage.from(bucket).createSignedUrls(need, 3600).then(({ data }) => {
      (data || []).forEach((r) => { if (r.signedUrl && r.path) signedCache.set(r.path, { url: r.signedUrl, exp: Date.now() + 3600e3 }); });
      if (alive) bump((n) => n + 1);
    }).catch(() => {});
    return () => { alive = false; };
  }, [key, !!srv]);
  return (p) => signedCache.get(p)?.url || null;
}
function MediaThumbs({ items, onRemove }) {
  const url = useSignedUrls((items || []).map((x) => x.path));
  const [open, setOpen] = useState(null);
  if (!items || !items.length) return null;
  return (
    <div className="media">
      {items.map((x, i) => { const u = url(x.path); return (
        <div key={x.path} className="thumb">
          {!u ? <span className="ph">{x.type === "video" ? "영상" : "사진"}</span>
            : x.type === "video" ? <video src={u + "#t=0.1"} preload="metadata" muted playsInline onClick={() => setOpen(x)} />
            : <img src={u} alt={x.name || "운동 사진"} loading="lazy" onClick={() => setOpen(x)} />}
          {x.type === "video" && <span className="play" aria-hidden="true">▶</span>}
          {onRemove && <button className="x" aria-label="첨부 삭제" onClick={() => onRemove(i)}>×</button>}
        </div>); })}
      {open && <div className="viewer" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
        {open.type === "video" ? <video src={url(open.path)} controls autoPlay playsInline onClick={(e) => e.stopPropagation()} /> : <img src={url(open.path)} alt={open.name || ""} />}
        <button className="btn ghost small" onClick={() => setOpen(null)}>닫기</button>
      </div>}
    </div>
  );
}
// 사진은 긴 변 1600px JPEG로 줄여서 올림 (휴대폰 원본 사진은 너무 큼)
async function shrinkImage(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 1.5e6) return file;
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch (e) { return file; }
}
const MAX_FILE = 50 * 1024 * 1024;
function MediaPicker({ memberId, folder, onAdd, label = "사진·영상 첨부" }) {
  const { srv } = useStore();
  const [busy, setBusy] = useState(0), [err, setErr] = useState("");
  const ref = useRef(null);
  if (!srv) return <p className="small muted">사진·영상 첨부는 로그인하면 쓸 수 있어요.</p>;
  const pick = async (files) => {
    setErr("");
    for (const f0 of Array.from(files || [])) {
      const video = f0.type.startsWith("video/");
      if (!video && !f0.type.startsWith("image/")) { setErr("사진이나 영상만 첨부할 수 있어요."); continue; }
      setBusy((n) => n + 1);
      try {
        const f = video ? f0 : await shrinkImage(f0);
        if (f.size > MAX_FILE) throw new Error(`${f0.name}: 50MB 이하만 올릴 수 있어요. 영상은 짧게 자르거나 화질을 낮춰 주세요.`);
        const ext = ((f.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5)) || (video ? "mp4" : "jpg");
        const path = `${folder || memberId}/${uid()}.${ext}`;
        const { error } = await srv.sb.storage.from(BUCKET).upload(path, f, { contentType: f.type || undefined, upsert: false });
        if (error) throw error;
        onAdd({ path, type: video ? "video" : "image", name: f0.name });
      } catch (e) { setErr(errMsg(e)); }
      setBusy((n) => n - 1);
    }
    if (ref.current) ref.current.value = "";
  };
  return (
    <div className="mpick">
      <label className="btn ghost small">{label}<input ref={ref} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => pick(e.target.files)} /></label>
      {busy > 0 && <span className="small muted">올리는 중…</span>}
      {err && <span className="small errtxt">{err}</span>}
    </div>
  );
}
/* 강사 프로필: 사진과 내용 (회원 화면·강사 본인 미리보기 공용) */
function TrainerPhoto({ path, name, big }) {
  const url = useSignedUrls(path ? [path] : [], PHOTO_BUCKET)(path);
  return <span className={"tphoto" + (big ? " big" : "")}>{url ? <img src={url} alt={(name || "강사") + " 프로필 사진"} /> : <i aria-hidden="true">{(name || "강").trim().slice(0, 1)}</i>}</span>;
}
function ProfileBody({ name, realName, tp }) {
  const sec = (label, v, id) => v ? <div className="tp-sec" id={id}><span>{label}</span><p>{v}</p></div> : null;
  return <>
    <div className="tp-head"><TrainerPhoto path={tp.photo} name={name} big /><div><b>{name}</b>{realName && realName !== name && <p className="small muted">{realName}</p>}</div></div>
    {sec("강사로서 철학", tp.philosophy, "tp-philo")}{sec("경력", tp.career, "tp-career")}{sec("자격", tp.certs, "tp-certs")}
    {!tp.philosophy && !tp.career && !tp.certs && <p className="small muted">강사가 아직 프로필을 작성하지 않았어요.</p>}
  </>;
}
const dropFiles = (srv, paths) => { if (srv && paths.length) srv.sb.storage.from(BUCKET).remove(paths).catch(() => {}); };

/* ───────── 탭별 세부 권한 ─────────
   항목 이름은 서버의 perm_keys와 같아야 함. 처음에는 모두 켜져 있고, 서버(my_perms)는 내 센터마다 꺼진 항목만 알려 줌(srv.offs).
   막는 일은 서버가 하고, 여기서는 못 하는 일의 메뉴와 버튼을 숨김. '.view'를 끄면 같은 묶음의 나머지도 꺼짐 */
const P_WORK = [
  ["일정 › 캘린더", [["cal.add", "수업 추가"], ["cal.edit", "수업 수정·이동", "취소와 노쇼 체크도 포함"], ["cal.del", "수업 삭제"], ["cal.req", "회원 요청 승인·거절"]]],
  ["일정 › 과제", [["asg.view", "보기"], ["asg.add", "추가"], ["asg.edit", "수정"], ["asg.del", "삭제"]]],
  ["회원 관리 › 회원", [["mem.add", "회원 추가"], ["mem.edit", "회원 정보 수정"], ["body.add", "인바디 추가"], ["body.del", "인바디 삭제"]]],
  ["회원 관리 › 운동", [["work.view", "기록 보기"], ["work.add", "기록 추가"], ["work.edit", "기록 수정"], ["work.del", "기록 삭제"], ["ex.add", "센터 운동 목록에 추가"]]],
  ["회원 관리 › 영양", [["meal.view", "보기"]]], ["회원 관리 › 분석", [["stats.view", "보기"]]],
];
const P_SELL = [["lesson.view", "보기"], ["lesson.sell", "회원에게 판매"], ["lesson.edit", "판매한 상품 수정"], ["lesson.del", "판매한 상품 삭제"]], P_USAGE = ["회원 관리 › 소진률", [["usage.view", "보기"]]];
const PERM_TABS = {
  trainer: [...P_WORK, ["회원 관리 › 상품 판매", P_SELL], P_USAGE, ["강사", [["prof.edit", "내 프로필 수정"]]]],
  admin: [...P_WORK.map(([t, L]) => (t === "회원 관리 › 회원" ? [t, [...L, ["mem.assign", "담당 강사 배정"], ["mem.leave", "센터에서 내보내기"], ["mem.del", "회원 삭제"]]] : [t, L])), P_USAGE,
    ["상품 관리 › 상품 판매", P_SELL], ["상품 관리 › 상품 생성", [["prod.view", "보기"], ["prod.add", "추가"], ["prod.edit", "수정"], ["prod.del", "삭제"]]], ["상품 관리 › 계약 관리", [["ctr.view", "보기"], ["ctr.add", "추가"], ["ctr.edit", "수정", "사업자 정보와 사용 여부도 포함"], ["ctr.del", "삭제"]]],
    ["직원 관리 › 직원 목록", [["staff.view", "보기"], ["staff.edit", "직원 정보 수정"], ["staff.out", "센터에서 해제"], ["staff.code", "강사 가입 코드"]]], ["직원 관리 › 급여 설정", [["wage.view", "보기"], ["wage.edit", "수정"]]],
    ["권한 관리", [["perm.edit", "강사·회원 권한 바꾸기"]]]],
  member: [["일정", [["req.send", "수업 일정 요청", "취소 요청은 늘 할 수 있어요"]]], ["강사", [["coach.view", "담당 강사 프로필 보기", "남은 세션과 센터 연결은 그대로 보여요"]]]],
};
// 이 탭을 보는 데 필요한 항목 (없으면 늘 보임)
const TAB_PERM = { assign: "asg.view", workout: "work.view", nutrition: "meal.view", stats: "stats.view", usage: "usage.view", lesson: "lesson.view", products: "lesson.view", prodmake: "prod.view", contract: "ctr.view", staff: "staff.view", pay: "wage.view", admin: "perm.edit" };
// 할 수 있는지. m(회원이나 { centers })을 주면 그 회원이 다니는 내 센터 중 한 곳이라도 켜져 있을 때, 없으면 지금 센터 기준
function may(srv, k, m) {
  if (!srv || srv.master || (m && m.mine)) return true;
  const L = (m ? m.centers || [] : srv.offs[srv.act] ? [srv.act] : Object.keys(srv.offs)).filter((c) => srv.offs[c]);
  return !L.length || L.some((c) => !srv.offs[c].includes(k));
}
const mayRec = (srv, r, m, k) => may(srv, k, r.centerId && srv && srv.offs[r.centerId] && !(m && m.mine) ? { centers: [r.centerId] } : m);
const mayMem = (db, srv, mid, k) => may(srv, k, db.members.find((m) => m.id === mid));
const mayReq = (srv, tid) => may(srv, "req.send", { centers: (PEOPLE[tid] || {}).centers }); // 회원이 이 강사에게 수업을 요청해도 되는지
const offText = (what) => `센터에서 ${what} 권한을 꺼 두었어요.`;

/* 세션 한 건 상세 (캘린더·일지·복기에서 같이 사용) */
const setsText = (en) => entryCat(en) === "pilates" ? en.sets.map((x) => `${x.w !== "" && x.w != null ? x.w + " · " : ""}${x.r}회`).join(", ") : en.sets.map((x) => `${x.w}×${x.r}${x.rir != null && x.rir !== "" ? `@${x.rir}` : ""}`).join(", ");
const sessWho = (staff, s) => ((s.trainerIds || []).length ? staffNames(staff, s.trainerIds) + " 강사와 수업" : "개인 운동");
function EntryLine({ en, d }) {
  if (en.kind === "cardio") { const z = zoneForHR(d.zones, en.avgHR); return <p className="small">{en.mode} {en.minutes}분{en.avgHR ? ` · 평균 ${en.avgHR}bpm` : ""}{z && <> · <span className="zt" style={{ background: ZCOL[z - 1] }}>Z{z}</span></>}</p>; }
  return <p className="small"><b>{exName(en)}</b>{EX[en.exId]?.eq && <span className="muted"> · {EX[en.exId].eq}</span>} {setsText(en)}</p>;
}
const isStaff = (srv) => !srv || srv.profile.role !== "member";
const EDIT_DAYS = 3;
const stampRec = (srv, m) => (srv ? { by: srv.user.id, createdAt: new Date().toISOString(), centerId: m && !m.mine && (m.centers || []).includes(srv.act) ? srv.act : null, isPublic: true } : {});
const recAge = (r) => (r.createdAt ? (Date.now() - new Date(r.createdAt).getTime()) / 864e5 : 0);
// 서버 can_edit_record와 같게: 마스터는 언제든, 회원은 자기가 쓴 기록, 관리자는 자기 센터 기록, 강사는 자기 센터 기록(개인 강사는 자기가 쓴 기록)을 3일 안에
// k를 주면 센터가 그 일을 켜 두었는지도 같이 봄
const canEditRec = (srv, r, m, k) => inRecRule(srv, r, m) && (!k || mayRec(srv, r, m, k));
const inRecRule = (srv, r, m) => {
  if (!srv || srv.master) return true;
  if (m && m.mine) return !r.by || r.by === srv.user.id;
  const c = r.centerId && srv.myCenters.find((x) => x.id === r.centerId);
  if (c && c.role === "admin") return true;
  return (m?.trainerIds || []).includes(srv.user.id) && (c || (!r.centerId && r.by === srv.user.id)) && recAge(r) < EDIT_DAYS;
};
const whyNoEdit = (srv, r, m) => {
  if (inRecRule(srv, r, m)) return offText("기록 수정·삭제");
  if (m && m.mine) return "강사가 쓴 기록은 강사만 고칠 수 있어요.";
  if (r.centerId ? !srv.myCenters.some((c) => c.id === r.centerId) : r.by !== srv.user.id)
    return r.centerId ? "다른 센터에서 쓴 기록이라 볼 수만 있어요." : PEOPLE[r.by]?.role === "member" ? "회원이 직접 남긴 기록은 회원만 고칠 수 있어요." : "다른 강사가 쓴 기록이라 볼 수만 있어요.";
  return `쓴 지 ${EDIT_DAYS}일이 지난 기록은 강사가 고칠 수 없어요.`;
};
// 기록 출처 표시: 다른 센터에서 쓴 기록은 센터 이름, 그 밖에는 내가 아닌 쓴 사람
function RecTag({ r, m }) {
  const { srv } = useStore();
  if (!srv) return null;
  if (r.centerId && (m.mine ? (m.centers || []).length > 1 : !srv.myCenters.some((c) => c.id === r.centerId))) return <span className="tag src">{srv.centerNames[r.centerId] || "다른 센터"}</span>;
  if (m.mine || !r.by || r.by === srv.user.id) return null;
  const p = PEOPLE[r.by];
  return <span className="tag src">{p && p.role === "trainer" ? p.name + " 강사" : "회원 기록"}</span>;
}
// 회원 본인: 이 기록을 다른 센터·강사에게 보일지 (그 기록을 쓴 센터·강사에게는 항상 보임)
function PublicToggle({ kind, r, m }) {
  const { srv, setDB } = useStore();
  const [busy, setBusy] = useState(false);
  if (!srv || !m.mine || !((m.centers || []).length + (m.trainerIds || []).length)) return null;
  const flip = async () => {
    setBusy(true);
    await srv.flush();
    const { error } = await srv.sb.rpc("set_record_public", { kind, rid: r.id, pub: !r.isPublic });
    setBusy(false);
    if (error) { alertMsg(errMsg(error)); return; }
    const k = kind === "session" ? "sessions" : "measurements";
    setDB((x) => ({ ...x, [k]: x[k].map((y) => (y.id === r.id ? { ...y, isPublic: !r.isPublic } : y)) }));
  };
  return <button type="button" className={"pubtog" + (r.isPublic ? "" : " off")} disabled={busy} onClick={flip} data-pub={r.isPublic ? "1" : "0"}
    aria-label={r.isPublic ? "공개 중, 누르면 비공개" : "비공개, 누르면 공개"} title="비공개로 두면 이 기록을 쓴 센터·강사에게만 보여요">{r.isPublic ? "공개" : "비공개"}</button>;
}
const alertMsg = (t) => { try { window.dispatchEvent(new CustomEvent("tempt-msg", { detail: t })); } catch (e) {} };
function SessionDetail({ s, d }) {
  const { update, staff, srv } = useStore();
  const canE = canEditRec(srv, s, d.m, "work.edit"), canD = canEditRec(srv, s, d.m, "work.del");
  const [edit, setEdit] = useState(false), [ask, setAsk] = useState(false);
  const setMedia = (eid, fn) => update((x) => { x.sessions = x.sessions.map((ss) => (ss.id !== s.id ? ss : { ...ss, entries: ss.entries.map((e) => (e.id === eid ? { ...e, media: fn(e.media || []) } : e)) })); });
  return (
    <div className="sdetail" data-session={s.id}>
      <p className="small"><b>{s.time || "시간 미입력"}</b> · <span className={"tag" + ((s.trainerIds || []).length ? " pt" : "")}>{sessWho(staff, s)}</span>{s.entries.some((en) => entryCat(en) === "pilates") && <span className="tag eq">필라테스</span>}<RecTag r={s} m={d.m} /><PublicToggle kind="session" r={s} m={d.m} />{s.assignmentId && <span className="tag pt">{/^자율학습:/.test(s.note) ? "자율학습" : "과제"}</span>}</p>
      {s.note && <p className="note">{s.note}</p>}
      {s.entries.map((en) => (
        <div key={en.id} className="sd-e">
          <EntryLine en={en} d={d} />
          <MediaThumbs items={en.media} onRemove={edit ? (i) => setMedia(en.id, (a) => a.filter((_, j) => j !== i)) : null} />
          {edit && <MediaPicker memberId={s.memberId} onAdd={(it) => setMedia(en.id, (a) => [...a, it])} label="이 운동에 사진·영상 추가" />}
        </div>
      ))}
      {!canE && !canD ? <p className="small muted noedit">{whyNoEdit(srv, s, d.m)}</p> : <div className="row">
        {canE && <button className="btn small" data-edit-session={s.id} onClick={() => window.dispatchEvent(new CustomEvent("tempt-edit-session", { detail: s.id }))}>기록 수정</button>}
        {srv && canE && <button className="btn ghost small" onClick={() => setEdit(!edit)}>{edit ? "완료" : "사진·영상 편집"}</button>}
        {!canD ? null : !ask ? <button className="btn ghost small" onClick={() => setAsk(true)}>기록 삭제</button> : <>
          <span className="small">이 기록과 첨부 파일이 지워집니다.</span>
          <button className="btn danger small" onClick={() => update((x) => { x.sessions = x.sessions.filter((r) => r.id !== s.id); })}>삭제</button>
          <button className="btn ghost small" onClick={() => setAsk(false)}>취소</button></>}
      </div>}
    </div>
  );
}

/* ───────── 운동: 캘린더 · 기록 · 복기 · 강도 계산기 ───────── */
function WorkoutTab({ d, sub, setSub }) {
  const { srv } = useStore(), add = may(srv, "work.add", d.m);
  const [preset, setPreset] = useState(null);
  const [editId, setEditId] = useState(null);
  useEffect(() => {
    const top = () => { const el = document.querySelector(".main"); if (el) el.scrollTop = 0; window.scrollTo(0, 0); };
    const on = (e) => { setEditId(e.detail); setSub("log"); top(); };
    // 일정 → 운동 기록 쓰기 (App이 회원을 바꾼 뒤 보냄)
    window.addEventListener("tempt-edit-session", on);
    return () => window.removeEventListener("tempt-edit-session", on);
  }, []);
  useTabCmd("tempt-log-preset", (p) => { setEditId(null); setPreset(p); setSub("log"); const el = document.querySelector(".main"); if (el) el.scrollTop = 0; });
  const at = sub === "log" && !add && !editId ? "cal" : sub; // 추가를 꺼도 기록 수정은 같은 화면에서
  return (
    <div className="stack">
      <Seg value={at} options={[["cal", "캘린더"], ...(add || editId ? [["log", add ? "기록하기" : "기록 수정"]] : []), ["review", "운동 복기"], ["calc", "1RM 계산"]]} onChange={setSub} />
      {at === "cal" ? <CalendarView d={d} onAdd={!add ? null : (date) => { setPreset(date); setSub("log"); }} />
        : at === "review" ? <ReviewView d={d} />
        : at === "calc" ? <CalcView d={d} />
        : <LogView d={d} preset={preset} clearPreset={() => setPreset(null)} editId={editId} clearEdit={() => setEditId(null)} />}
    </div>
  );
}

const WD = ["일", "월", "화", "수", "목", "금", "토"];
function CalendarView({ d, onAdd }) {
  const today = todayISO();
  const [ym, setYm] = useState(today.slice(0, 7));
  const [sel, setSel] = useState(today);
  const byDate = useMemo(() => {
    const m = {};
    d.sessions.forEach((s) => (m[s.date] = m[s.date] || []).push(s));
    Object.values(m).forEach((a) => a.sort((x, y) => (x.time || "").localeCompare(y.time || "")));
    return m;
  }, [d.sessions]);
  const [y, mo] = ym.split("-").map(Number);
  const lead = new Date(y, mo - 1, 1).getDay(), days = new Date(y, mo, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`)];
  const shift = (n) => setYm(iso(new Date(y, mo - 1 + n, 1)).slice(0, 7));
  const inMonth = d.sessions.filter((s) => s.date.startsWith(ym));
  const pt = inMonth.filter((s) => (s.trainerIds || []).length).length;
  const days_ = new Set(inMonth.map((s) => s.date)).size;
  const list = byDate[sel] || [];
  const privBy = useMemo(() => { const m = {}; d.privates.filter((x) => x.kind === "session").forEach((x) => (m[x.date] = m[x.date] || []).push(x)); return m; }, [d.privates]);
  const privList = privBy[sel] || [];
  return (
    <>
      <div className="pcols wide-l"><div className="pcol">
      <Card title={`${y}년 ${mo}월`} right={<div className="row nowrap">
        <button className="btn ghost small" aria-label="이전 달" onClick={() => shift(-1)}>‹</button>
        <button className="btn ghost small" onClick={() => { setYm(today.slice(0, 7)); setSel(today); }}>오늘</button>
        <button className="btn ghost small" aria-label="다음 달" onClick={() => shift(1)}>›</button></div>}>
        <p className="small muted">운동한 날 {days_}일 · 강사와 수업 {pt}회 · 개인 운동 {inMonth.length - pt}회</p>
        <div className="cal">
          {WD.map((w, i) => <div key={w} className={"cal-wd" + (i === 0 ? " sun" : i === 6 ? " sat" : "")}>{w}</div>)}
          {cells.map((c, i) => {
            if (!c) return <div key={"e" + i} />;
            const ss = byDate[c] || []; const hasPT = ss.some((s) => (s.trainerIds || []).length);
            return (
              <button key={c} data-date={c} className={"cal-d" + (c === sel ? " sel" : "") + (c === today ? " today" : "") + (ss.length ? " has" : "")} onClick={() => setSel(c)}
                aria-label={`${mo}월 ${+c.slice(8)}일${ss.length ? `, 운동 ${ss.length}회, ${ss[0].time || ""}` : ""}`} aria-pressed={c === sel}>
                <span className="n">{+c.slice(8)}</span>
                {ss.length > 0 && <span className={"cmark" + (hasPT ? " pt" : "")}>{ss.length > 1 ? ss.length : ""}</span>}
                {ss.length > 0 && <span className="t">{ss[0].time}</span>}
                {!ss.length && privBy[c] && <span className="cmark priv" />}
              </button>
            );
          })}
        </div>
        <p className="small muted legend"><span className="cmark pt" /> 강사와 수업 <span className="cmark" /> 개인 운동 · 숫자는 그날 운동 횟수, 아래는 시작 시각</p>
      </Card>
      </div><div className="pcol">
      <Card title={`${+sel.slice(5, 7)}월 ${+sel.slice(8)}일 ${WD[new Date(sel + "T00:00").getDay()]}요일`} right={onAdd && <button className="btn small" onClick={() => onAdd(sel)}>이 날 기록하기</button>}>
        {list.map((s) => <SessionDetail key={s.id} s={s} d={d} />)}
        {privList.map((x) => <div key={x.id} className="sdetail private-row"><p className="small muted">비공개 기록{x.centerName ? ` · ${x.centerName}` : ""} · 회원이 비공개로 설정했어요</p></div>)}
        {!list.length && !privList.length && <p className="small muted">이 날은 운동 기록이 없습니다.</p>}
      </Card>
    </div></div>
    </>
  );
}

function ReviewView({ d }) {
  const [view, setView] = useState("review");
  const [cat, setCat] = useState(() => { try { return localStorage.getItem("tempt.cat") || "gym"; } catch (e) { return "gym"; } });
  const pickCat = (c) => { setCat(c); try { localStorage.setItem("tempt.cat", c); } catch (e) {} };
  return (
    <>
      <div id="rv-cat"><Seg value={cat} options={CATS} onChange={pickCat} /></div>
      <Seg value={view} options={[["review", "기록 복기"], ["lib", "운동 목록"]]} onChange={setView} small />
      {view === "lib" ? <ExerciseLibrary d={d} cat={cat} /> : <ReviewList d={d} cat={cat} />}
    </>
  );
}

/* 운동 목록: 공용 사전 (이름만으로 추가, 부위·도구·설명·시범 사진/영상 수정, 삭제) */
const musNames = (ks) => (ks || []).map((k) => MUSCLES[k]?.name).filter(Boolean).join("·");
function canEditEx(srv, e) { return !srv || (!e.tpl && (srv.master || (!!e.by && e.by === srv.user.id))); }
// 운동을 추가한 사람: 기본 운동 / 내가 추가 / ○○ 강사(회원) 추가
const exBy = (srv, e) => {
  const cn = "";
  if (!e.by || e.base) return cn + "기본 운동";
  if (!srv || e.by === srv.user.id) return cn + "내가 추가";
  const p = PEOPLE[e.by]; return cn + `${p?.name || "다른 사람"} ${ROLE_NAME[p?.role] || ""} 추가`.replace(/\s+추가$/, " 추가");
};
const usesMus = (e, mus) => !mus || (e.p || []).includes(mus) || (e.s || []).includes(mus);
function MusFilter({ id, value, onChange }) {
  return <select id={id} aria-label="부위로 좁혀 보기" value={value} onChange={(e) => onChange(e.target.value)}><option value="">모든 부위</option>{Object.entries(MUSCLES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select>;
}
function MusclePicks({ value, onChange, other = [] }) {
  return <div className="chips">{Object.entries(MUSCLES).map(([k, v]) => (
    <button key={k} type="button" className={"chip tog" + (value.includes(k) ? " on" : "")} aria-pressed={value.includes(k)} disabled={other.includes(k)}
      onClick={() => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k])}>{v.name}</button>))}</div>;
}
function ExerciseEditor({ e, uses, onDone }) {
  const { update, srv } = useStore();
  const [ask, setAsk] = useState(false);
  const set = (patch) => update((x) => { x.exercises = x.exercises.map((y) => (y.id === e.id ? { ...y, ...patch } : y)); });
  const del = () => { update((x) => { x.exercises = x.exercises.filter((y) => y.id !== e.id); }); onDone(); };
  return (
    <div className="exedit" onClick={(ev) => ev.stopPropagation()}>
      <Field label="운동 이름"><input id="ex-name" value={e.name} onChange={(ev) => set({ name: ev.target.value })} /></Field>
      <div className="field"><span>주 부위</span><MusclePicks value={e.p || []} other={e.s || []} onChange={(v) => set({ p: v })} /></div>
      <div className="field"><span>보조 부위</span><MusclePicks value={e.s || []} other={e.p || []} onChange={(v) => set({ s: v })} /><em>주 부위는 세트 수 그대로, 보조 부위는 절반으로 주간 볼륨·회복에 반영됩니다</em></div>
      <div className="field"><span>운동 도구</span><div className="chips" id="ex-eq">{eqFor(exCat(e)).map((q) => (
        <button key={q} type="button" className={"chip tog" + (e.eq === q ? " on" : "")} aria-pressed={e.eq === q} onClick={() => set({ eq: e.eq === q ? "" : q })}>{q}</button>))}</div></div>
      <Field label="자세 포인트 · 설명"><textarea id="ex-note" rows="2" placeholder={exCat(e) === "pilates" ? "예: 스프링 레드 2개, 골반 중립 유지하고 숨 내쉬며 밀기" : "예: 견갑을 모으고 바를 가슴 아래쪽으로"} value={e.note || ""} onChange={(ev) => set({ note: ev.target.value })} /></Field>
      <div className="field"><span>시범 사진 · 영상</span>
        <MediaThumbs items={e.media} onRemove={(i) => set({ media: e.media.filter((_, j) => j !== i) })} />
        <MediaPicker folder={"lib/" + e.id} onAdd={(it) => update((x) => { x.exercises = x.exercises.map((y) => (y.id === e.id ? { ...y, media: [...(y.media || []), it] } : y)); })} />
      </div>
      <div className="row">
        <button className="btn small" onClick={onDone}>완료</button>
        {!ask ? <button className="btn ghost small" onClick={() => setAsk(true)}>이 운동 삭제</button> : <>
          <span className="small">{uses ? `지난 기록 ${uses}회는 그대로 남고, ` : ""}목록에서만 빠집니다.</span>
          <button className="btn danger small" onClick={del}>삭제</button><button className="btn ghost small" onClick={() => setAsk(false)}>취소</button></>}
      </div>
      {srv && <p className="small muted">고친 내용은 바로 저장되고, {srv.profile.role === "trainer" ? srv.myCenters.length ? "우리 센터 강사와 회원" : "나와 연결된 회원" : "나와 연결된 센터·강사"}의 운동 목록에 같이 반영됩니다.</p>}
    </div>
  );
}
function ExerciseLibrary({ d, cat = "gym" }) {
  const { db, update, srv, favs = [], toggleFav } = useStore();
  const [favMsg, setFavMsg] = useState("");
  const [name, setName] = useState(""), [q, setQ] = useState(""), [eq, setEq] = useState(""), [mus, setMus] = useState(""), [open, setOpen] = useState(null);
  const uses = useMemo(() => { const o = {}; db.sessions.forEach((s) => s.entries.forEach((en) => { if (en.exId) o[en.exId] = (o[en.exId] || 0) + 1; })); return o; }, [db.sessions]);
  const all = (db.exercises || []).filter((e) => exCat(e) === cat);
  const catName = cat === "pilates" ? "필라테스" : "헬스";
  useEffect(() => { setEq(""); setOpen(null); }, [cat]);
  const list0 = sortMembers(all.filter((e) => (!q.trim() || e.name.toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, ""))) && (!eq || e.eq === eq) && usesMus(e, mus)));
  const list = [...list0.filter((e) => favs.includes(e.id)), ...list0.filter((e) => !favs.includes(e.id))];
  const favN = all.filter((e) => favs.includes(e.id)).length;
  const star = (e) => { const okk = toggleFav(e); setFavMsg(okk ? "" : `즐겨찾기는 ${catName} ${FAV_MAX}개까지예요. 다른 운동의 별을 먼저 빼 주세요.`); };
  const add = () => {
    const nm = name.trim(); if (!nm) return;
    const dup = all.find((e) => e.name.replace(/\s/g, "") === nm.replace(/\s/g, ""));
    // 다른 종류(헬스/필라테스)에 같은 이름이 있어도 따로 추가 가능
    if (dup) { setOpen(dup.id); setName(""); setQ(""); return; }
    const id = "x" + uid();
    update((x) => { x.exercises = [...(x.exercises || []), { id, name: nm, cat, p: [], s: [], eq: "", note: "", media: [], by: srv?.user.id || null, center: srv && isStaff(srv) && srv.act !== NO_CENTER ? srv.act : null }]; });
    setName(""); setQ(""); setOpen(id);
  };
  return (
    <>
      {may(srv, "ex.add") && <Card title={`${catName} 운동 추가`}>
        <div className="addbar flat"><input id="ex-new" placeholder={`운동 이름 (예: ${cat === "pilates" ? "티저" : "케틀벨 스윙"})`} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /><button className="btn" onClick={add} disabled={!name.trim()}>추가</button></div>
        <p className="small muted">추가한 뒤 부위·도구·설명·시범 영상은 아래에서 언제든 채울 수 있어요. 같은 이름이 이미 있으면 그 운동을 열어 줍니다. 추가한 운동은 나와 연결된 강사·회원이 함께 보고, 고치거나 지우는 건 추가한 사람만 할 수 있어요.</p>
      </Card>}
      <Card title={`${catName} 운동 목록 · ${all.length}개`} right={<span className="muted small" id="fav-n">★ {favN}/{FAV_MAX}</span>}>
        <p className="small muted">별을 누르면 즐겨찾기(최대 {FAV_MAX}개)가 돼요. 목록 맨 위, 기록하기, 1RM 계산에서 먼저 보입니다.</p>
        {favMsg && <p className="warn small" id="fav-msg">{favMsg}</p>}
        <input id="ex-q" className="search" type="search" placeholder="운동 이름 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="row wrap exfilter">
          <MusFilter id="ex-fmus" value={mus} onChange={setMus} />
          <select id="ex-feq" value={eq} onChange={(e) => setEq(e.target.value)}><option value="">모든 도구</option>{eqFor(cat).map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        {list.length === 0 && <p className="small muted center">조건에 맞는 운동이 없습니다.</p>}
        <ul className="mlist">{list.map((e) => { const isOpen = open === e.id, can = canEditEx(srv, e); return (
          <li key={e.id} className={"exrow" + (isOpen ? " open" : "")} data-ex={e.name}>
            <div className="exhead">
            <button type="button" className={"star" + (favs.includes(e.id) ? " on" : "")} aria-pressed={favs.includes(e.id)} aria-label={e.name + " 즐겨찾기"} onClick={() => star(e)}>{favs.includes(e.id) ? "★" : "☆"}</button>
            <button className="mrow" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen}>
              <span className="mname">{e.name}</span>
              <span className="muted small mlast"><span className={"tag by" + (e.by && srv && e.by === srv.user.id ? " me" : "")}>{exBy(srv, e)}</span>{uses[e.id] ? ` 기록 ${uses[e.id]}회` : ""}{(e.media || []).length ? ` · 영상/사진 ${(e.media || []).length}` : ""}</span>
              <span className="muted small">{musNames(e.p) || "부위 미정"}{(e.s || []).length ? ` (+${musNames(e.s)})` : ""}{e.eq ? <span className="tag eq">{e.eq}</span> : null}</span>
            </button>
            </div>
            {isOpen && (can ? <ExerciseEditor e={e} uses={uses[e.id] || 0} onDone={() => setOpen(null)} /> : <div className="exedit">
              {e.note && <p className="note">{e.note}</p>}<MediaThumbs items={e.media} />
              <p className="small muted">{e.base ? "기본 운동은 모두가 함께 써요. 바꾸고 싶으면 내 운동으로 새로 추가하세요." : "추가한 사람만 고치거나 지울 수 있어요."}</p></div>)}
          </li>); })}</ul>
      </Card>
    </>
  );
}

function ReviewList({ d, cat = "gym" }) {
  const { staff } = useStore();
  const [q, setQ] = useState(""), [onlyMedia, setOnlyMedia] = useState(false), [open, setOpen] = useState(null);
  // 기록된 운동을 종목별로 모음 (세션은 최신순이라 items[0]이 가장 최근)
  const lib = useMemo(() => {
    const m = new Map();
    d.sessions.forEach((s) => s.entries.forEach((en) => {
      if (entryCat(en) !== cat) return;
      const cardio = en.kind === "cardio";
      const k = cardio ? "cardio:" + en.mode : exKey(en);
      const it = m.get(k) || { k, name: cardio ? en.mode : exName(en), cardio, custom: !cardio && !en.exId, items: [], media: 0 };
      it.items.push({ s, en }); it.media += (en.media || []).length; m.set(k, it);
    }));
    return [...m.values()];
  }, [d.sessions, cat]);
  const list = lib.filter((it) => (!q.trim() || it.name.includes(q.trim())) && (!onlyMedia || it.media > 0));
  return (
    <>
      <Card title={cat === "pilates" ? "필라테스 복기" : "헬스 복기"} right={<span className="muted small">{lib.length}종목</span>}>
        <p className="small muted">{cat === "pilates" ? "필라테스 수업에서 한 동작을" : "수업에서 배운 운동을"} 종목별로 모았습니다. 혼자 운동할 때 지난 세트와 강사 메모, 사진·영상을 다시 보세요.</p>
        <div className="row wrap">
          <input id="rv-q" className="grow" placeholder="운동 이름 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className={"chip tog" + (onlyMedia ? " on" : "")} aria-pressed={onlyMedia} onClick={() => setOnlyMedia(!onlyMedia)}>사진·영상 있는 것만</button>
        </div>
      </Card>
      {list.length === 0 && <p className="small muted center">조건에 맞는 운동이 없습니다.</p>}
      <div className="duo top-al">
      {list.map((it) => { const last = it.items[0]; const isOpen = open === it.k; return (
        <Card key={it.k} title={it.name} onClick={isOpen ? undefined : () => setOpen(it.k)} right={<span className="muted small">{it.items.length}회{it.media ? ` · 첨부 ${it.media}` : ""}</span>}>
          <p className="small">최근 {last.s.date.slice(5).replace("-", ".")} · {sessWho(staff, last.s)}{it.custom && <span className="muted"> · 직접 입력</span>}</p>
          {!it.cardio && <p className="small muted">{setsText(last.en)}</p>}
          {isOpen && EX[it.k] && (EX[it.k].note || (EX[it.k].media || []).length > 0) && <div className="demo">
            <p className="small"><b>운동 목록의 설명·시범</b>{EX[it.k].eq ? ` · ${EX[it.k].eq}` : ""}</p>
            {EX[it.k].note && <p className="note">{EX[it.k].note}</p>}
            <MediaThumbs items={EX[it.k].media} />
          </div>}
          {!isOpen ? <MediaThumbs items={(last.en.media || []).slice(0, 4)} /> : <div className="rv-list">
            {it.items.map(({ s, en }) => (
              <div key={s.id + en.id} className="rv-i">
                <p className="small"><b>{s.date.replace(/-/g, ".")} {s.time}</b> · {sessWho(staff, s)}</p>
                <EntryLine en={en} d={d} />
                {s.note && <p className="note">{s.note}</p>}
                <MediaThumbs items={en.media} />
              </div>))}
            <button className="btn ghost small" onClick={() => setOpen(null)}>접기</button>
          </div>}
        </Card>); })}
      </div>
    </>
  );
}

function LogView({ d, preset, clearPreset, editId, clearEdit }) {
  const { update, srv, staff } = useStore();
  const me = srv?.user.id, role = srv?.profile.role;
  // 고치는 중인 기록 (없으면 새 기록)
  const orig = editId ? d.sessions.find((x) => x.id === editId) : null;
  // 수업한 강사 후보: 이 회원의 담당 강사 (+ 기록하는 내가 강사면 나, 고치는 기록에 이미 있던 강사)
  const tCands = role === "member" ? [] : staff.filter((t) => (d.m.trainerIds || []).includes(t.id) || t.id === me || (orig?.trainerIds || []).includes(t.id));
  const defT = role && role !== "member" && me ? [me] : [];
  const blank = (date) => ({ date: date || todayISO(), time: new Date().toTimeString().slice(0, 5), entries: [], trainerIds: defT, note: "" });
  const [draft, setDraft] = useState(() => blank(preset));
  useEffect(() => {
    if (!preset) return;
    // 일정에서 넘어오면 날짜·시각·미리 정한 운동·강사·메모를 그대로 채움
    if (typeof preset === "object") setDraft({ ...blank(preset.date), time: preset.time || blank().time, entries: (preset.entries || []).map((e) => ({ ...JSON.parse(JSON.stringify(e)), id: uid(), media: [] })), trainerIds: preset.trainerIds || defT, note: preset.note || "", scheduleId: preset.scheduleId || null });
    else setDraft((x) => ({ ...x, date: preset }));
    clearPreset();
  }, [preset]);
  useEffect(() => {
    if (!orig) return;
    const c = JSON.parse(JSON.stringify(orig));
    setDraft({ date: c.date, time: c.time || "", entries: c.entries || [], trainerIds: c.trainerIds || [], note: c.note || "" });
  }, [editId]);
  const editing = !!orig;
  const cancelEdit = () => { clearEdit(); setDraft(blank()); };
  const mediaPaths = (es) => es.flatMap((e) => (e.media || []).map((m) => m.path)).filter(Boolean);
  const [exId, setExId] = useState("bench");
  const [custom, setCustom] = useState({ name: "", muscle: "", eq: "" });
  const { db } = useStore();
  // 운동 목록을 도구별로 묶어 가나다순으로
  const [mode, setMode] = useState("strength");
  const pcat = mode === "pilates" ? "pilates" : "gym";
  const { favs = [] } = useStore();
  const newOk = may(srv, "ex.add"); // 센터 운동 목록에 새 운동을 넣어도 되는지
  const [exMus, setExMus] = useState(""); // 고를 운동을 주 부위로 좁힘
  const inMus = (e) => !exMus || (e.p || []).includes(exMus);
  const favList = favs.map((id) => EX[id]).filter((e) => e && exCat(e) === pcat && inMus(e));
  const groups = useMemo(() => {
    const g = {}; sortMembers((db.exercises || []).filter((e) => exCat(e) === pcat && inMus(e))).forEach((e) => (g[e.eq || "기타·미정"] = g[e.eq || "기타·미정"] || []).push(e));
    return [...eqFor(pcat), "기타·미정"].filter((k) => g[k]).map((k) => [k, g[k]]);
  }, [db.exercises, pcat, exMus]);
  // 헬스/필라테스를 바꾸면 그 종류의 첫 운동을 고름
  useEffect(() => { if (mode === "cardio") return; if (exId !== "__new" && exCat(EX[exId]) === pcat && inMus(EX[exId] || {})) return; setExId(groups[0]?.[1][0]?.id || "__new"); }, [pcat, exMus]);
  const [cardio, setCardio] = useState({ mode: "달리기", minutes: 30, avgHR: "" });
  const [cardioOwn, setCardioOwn] = useState(false); // 목록에 없는 종목 직접 입력
  // 직접 입력한 운동은 운동 목록에도 추가해서 다음부터 바로 고를 수 있게
  const addEx = () => {
    let ex;
    if (exId === "__new") {
      const nm = custom.name.trim(); if (!nm) return;
      ex = (db.exercises || []).find((e) => exCat(e) === pcat && e.name.replace(/\s/g, "") === nm.replace(/\s/g, ""));
      if (!ex) {
        ex = { id: "x" + uid(), name: nm, cat: pcat, p: custom.muscle ? [custom.muscle] : [], s: [], eq: custom.eq || "", note: "", media: [], by: srv?.user.id || null, center: srv && isStaff(srv) && srv.act !== NO_CENTER ? srv.act : null };
        const nx = ex; update((x) => { x.exercises = [...(x.exercises || []), nx]; });
      }
      setCustom({ name: "", muscle: "", eq: "" }); if (ex.id) setExId(ex.id);
    } else ex = EX[exId];
    if (!ex) return;
    const b = d.best[ex.id];
    // 이름·부위 사본도 저장 → 나중에 목록에서 지워도 지난 기록은 그대로
    setDraft((x) => ({ ...x, entries: [...x.entries, { id: uid(), kind: "strength", cat: exCat(ex), exId: ex.id, name: ex.name, mus: ex.p || [], sets: [exCat(ex) === "pilates" ? { w: "", r: 10, rir: 3 } : { w: b ? roundTo(b.w, 2.5) : ex.eq === "맨몸" ? 0 : 20, r: 10, rir: 2 }], media: [] }] }));
  };
  const addCardio = () => { const mode = cardio.mode.trim(); if (!mode || !(+cardio.minutes > 0)) return; setDraft((x) => ({ ...x, entries: [...x.entries, { id: uid(), kind: "cardio", ...cardio, mode, minutes: +cardio.minutes, avgHR: +cardio.avgHR || null, media: [] }] })); };
  const setEntry = (id, fn) => setDraft((x) => ({ ...x, entries: x.entries.map((e) => (e.id === id ? fn(e) : e)) }));
  const dropEntry = (en) => { if (!editing) dropFiles(srv, (en.media || []).map((m) => m.path)); setDraft((x) => ({ ...x, entries: x.entries.filter((e) => e.id !== en.id) })); };
  const toggleT = (id) => setDraft((x) => ({ ...x, trainerIds: x.trainerIds.includes(id) ? x.trainerIds.filter((t) => t !== id) : [...x.trainerIds, id] }));
  const save = () => {
    if (!draft.entries.length) return;
    const tIds = draft.trainerIds.filter((id) => tCands.some((t) => t.id === id));
    if (editing) {
      const keep = new Set(mediaPaths(draft.entries)); dropFiles(srv, mediaPaths(orig.entries || []).filter((p) => !keep.has(p)));
      update((x) => { x.sessions = x.sessions.map((r) => (r.id !== orig.id ? r : { ...r, date: draft.date, time: draft.time, entries: draft.entries, trainerIds: tIds, note: draft.note.trim() })); });
      clearEdit(); setDraft(blank()); return;
    }
    update((x) => { x.sessions.push({ id: uid(), memberId: d.m.id, ...draft, trainerIds: tIds, note: draft.note.trim(), ...stampRec(srv, d.m) }); });
    setDraft(blank());
  };
  const cz = zoneForHR(d.zones, +cardio.avgHR);
  const mediaRow = (en) => <>
    <MediaThumbs items={en.media} onRemove={(i) => { if (!editing) dropFiles(srv, [en.media[i].path]); setEntry(en.id, (x) => ({ ...x, media: x.media.filter((_, j) => j !== i) })); }} />
    <MediaPicker memberId={d.m.id} onAdd={(it) => setEntry(en.id, (x) => ({ ...x, media: [...(x.media || []), it] }))} />
  </>;
  return (
    <>
      <div className="pcols wide-l"><div className="pcol">
      <Card title={editing ? `기록 수정 · ${orig.date.slice(5).replace("-", "/")}` : "새 운동 기록"} tone={editing ? "editing" : undefined} right={editing ? <button className="btn ghost small" id="s-cancel" onClick={cancelEdit}>수정 취소</button> : null}>
        <div className="form cols">
          <Field label="날짜"><input id="s-date" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
          <Field label="시작 시각" hint="캘린더와 회복 시간 계산에 사용"><input id="s-time" type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} /></Field>
        </div>
        {tCands.length > 0 && <div className="field"><span>수업한 강사</span>
          <div className="chips" id="s-trainers">{tCands.map((t) => <button key={t.id} type="button" className={"chip tog" + (draft.trainerIds.includes(t.id) ? " on" : "")} aria-pressed={draft.trainerIds.includes(t.id)} onClick={() => toggleT(t.id)}>{t.name}</button>)}</div>
          <em>{draft.trainerIds.filter((id) => tCands.some((t) => t.id === id)).length ? "고른 강사와의 수업으로 기록됩니다" : "아무도 고르지 않으면 개인 운동으로 기록됩니다"}</em></div>}
        <Field label="수업 내용 · 메모"><textarea id="s-note" rows="2" placeholder="예: 힙힌지 패턴 교정, 다음 시간 데드리프트 진도" value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></Field>
        <div id="s-mode"><Seg value={mode} options={[["strength", "헬스"], ["pilates", "필라테스"], ["cardio", "유산소"]]} onChange={(v) => { setMode(v); setExMus(""); }} small /></div>
        {mode !== "cardio" ? <div style={{ marginTop: 10 }}>
          <div className="row wrap exfilter"><MusFilter id="s-exmus" value={exMus} onChange={setExMus} /></div>
          <div className="row wrap">
            <select id="s-ex" value={exId} onChange={(e) => setExId(e.target.value)} className="grow">
              {favList.length > 0 && <optgroup label="★ 즐겨찾기">{favList.map((e) => <option key={"f" + e.id} value={e.id}>★ {e.name}</option>)}</optgroup>}
              {groups.map(([g, list]) => <optgroup key={g} label={g}>{list.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</optgroup>)}
              {newOk && <option value="__new">+ 직접 입력 (운동 목록에 추가)…</option>}
            </select>
            <button className="btn" onClick={addEx} disabled={exId === "__new" && (!newOk || !custom.name.trim())}>종목 추가</button>
          </div>
          {newOk && exId === "__new" && <div className="form cols" style={{ marginTop: 8 }}>
            <Field label="운동 이름"><input id="s-custom" placeholder={pcat === "pilates" ? "예: 티저" : "예: 케틀벨 스윙"} value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /></Field>
            <Field label="주로 쓰는 부위" hint="고르면 회복·주간 볼륨에도 반영"><select id="s-muscle" value={custom.muscle} onChange={(e) => setCustom({ ...custom, muscle: e.target.value })}>
              <option value="">선택 안 함</option>{Object.entries(MUSCLES).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></Field>
            <Field label="도구"><select id="s-eq" value={custom.eq} onChange={(e) => setCustom({ ...custom, eq: e.target.value })}>
              <option value="">선택 안 함</option>{eqFor(pcat).map((x) => <option key={x}>{x}</option>)}</select></Field>
          </div>}
        </div> : <div style={{ marginTop: 10 }}>
          <div className="form cols">
            <Field label="종목"><select id="c-type" value={cardioOwn ? "__own" : cardio.mode} onChange={(e) => { const v = e.target.value; if (v === "__own") { setCardioOwn(true); setCardio({ ...cardio, mode: "" }); } else { setCardioOwn(false); setCardio({ ...cardio, mode: v }); } }}>
              {CARDIO_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}<option value="__own">+ 직접 입력…</option></select></Field>
            {cardioOwn && <Field label="종목 이름"><input id="c-mode" placeholder="예: 에어로빅" value={cardio.mode} onChange={(e) => setCardio({ ...cardio, mode: e.target.value })} /></Field>}
            <Field label="시간 (분)"><input id="c-min" type="number" inputMode="numeric" value={cardio.minutes} onChange={(e) => setCardio({ ...cardio, minutes: e.target.value })} /></Field>
            <Field label="평균 심박 (선택)" hint={cz ? `→ Zone ${cz} 로 자동 분류` : "운동 끝나고 워치·밴드·러닝머신 화면에 나온 ‘평균 심박’을 적어요. 모르면 비워 두세요(심박 존 분류만 빠져요)."}><input id="c-hr" type="number" inputMode="numeric" placeholder="예: 135" value={cardio.avgHR} onChange={(e) => setCardio({ ...cardio, avgHR: e.target.value })} /></Field>
          </div>
          <button className="btn" onClick={addCardio} disabled={!cardio.mode.trim() || !(+cardio.minutes > 0)}>유산소 추가</button>
        </div>}

        {draft.entries.map((en) => en.kind === "cardio" ? (
          <div key={en.id} className="entry"><div className="entry-h"><b>{en.mode}</b><span className="muted small">{en.minutes}분{en.avgHR ? ` · ${en.avgHR}bpm · Z${zoneForHR(d.zones, en.avgHR) || "?"}` : " · 심박 없음"}</span>
            <button className="x" aria-label="종목 빼기" onClick={() => dropEntry(en)}>×</button></div>{mediaRow(en)}</div>
        ) : (
          <div key={en.id} className="entry">
            <div className="entry-h"><b>{exName(en)}</b>
              {d.best[exKey(en)] && <span className="muted small">추정 1RM {fmt(d.best[exKey(en)].e1rm, 1)}kg</span>}
              <button className="x" aria-label="종목 빼기" onClick={() => dropEntry(en)}>×</button></div>
            {entryCat(en) === "pilates" ? <div className="sets-h"><span>세트</span><span>스프링·강도</span><span>회</span><span /><span /></div>
              : <div className="sets-h"><span>세트</span><span>kg</span><span>회</span><span><Term k="rir">RIR</Term></span><span /></div>}
            {en.sets.map((s, i) => (
              <div key={i} className="sets">
                <span className="muted">{i + 1}</span>
                <input type={entryCat(en) === "pilates" ? "text" : "number"} inputMode={entryCat(en) === "pilates" ? "text" : "decimal"} placeholder={entryCat(en) === "pilates" ? "예: 레드2" : ""} value={s.w} onChange={(e) => setEntry(en.id, (x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, w: e.target.value } : y)) }))} />
                <input type="number" inputMode="numeric" value={s.r} onChange={(e) => setEntry(en.id, (x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, r: e.target.value } : y)) }))} />
                {entryCat(en) === "pilates" ? <span /> : <select value={s.rir} onChange={(e) => setEntry(en.id, (x) => ({ ...x, sets: x.sets.map((y, j) => (j === i ? { ...y, rir: +e.target.value } : y)) }))}>{[0, 1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{v}</option>)}</select>}
                <button className="x" onClick={() => setEntry(en.id, (x) => ({ ...x, sets: x.sets.filter((_, j) => j !== i) }))}>×</button>
              </div>
            ))}
            <button className="btn ghost small" onClick={() => setEntry(en.id, (x) => ({ ...x, sets: [...x.sets, { ...x.sets[x.sets.length - 1] || { w: 20, r: 10, rir: 2 } }] }))}>+ 세트</button>
            {mediaRow(en)}
          </div>
        ))}
        {draft.entries.length > 0 && <button className="btn wide" id="s-save" onClick={save}>{editing ? "수정한 내용 저장" : "운동 저장 · 캘린더·1RM·회복에 반영"}</button>}
      </Card>

      </div><div className="pcol">
      <Card title="기록" right={<Cite ids={["zourdos", "helmsRIR"]} />}>
        {d.sessions.map((s) => (
          <details key={s.id} className="sess">
            <summary><SessionLine s={s} /></summary>
            <SessionDetail s={s} d={d} />
          </details>
        ))}
      </Card>
    </div></div>
    </>
  );
}
/* 가로로 끌어서 넘기는 운동 선택 바 (휴대폰은 손가락, PC는 마우스 드래그) */
function ExStrip({ items, value, onPick }) {
  const ref = useRef(null), drag = useRef(null);
  const down = (e) => { if (e.pointerType !== "mouse") return; drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }; };
  const move = (e) => { const g = drag.current; if (!g) return; const dx = e.clientX - g.x; if (Math.abs(dx) > 5) g.moved = true; if (g.moved) ref.current.scrollLeft = g.left - dx; };
  const up = () => { setTimeout(() => { drag.current = null; }, 0); };
  return (
    <div className="exstrip" id="k-strip" ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} role="listbox" aria-label="1RM을 볼 운동">
      {items.map((it) => (
        <button key={it.k} type="button" role="option" aria-selected={value === it.k} data-ex={it.name} className={"exchip" + (value === it.k ? " on" : "") + (it.best ? "" : " none")}
          onClick={(e) => { if (drag.current && drag.current.moved) { e.preventDefault(); return; } onPick(it); }}>
          <b>{it.fav && <span className="fv">★ </span>}{it.name}</b><small>{it.best ? `1RM ${fmt(it.best.e1rm, 1)}kg` : "기록 없음"}</small>
        </button>))}
    </div>
  );
}

// 1RM 공식·표 단위 설명 (반복 수 r, 중량 w)
const FORMULA_HELP = {
  avg: "세 공식(Epley·Brzycki·Lombardi)의 평균이에요. 한쪽으로 치우치지 않아 기본값으로 권장해요.",
  epley: "1RM = 중량 × (1 + 반복/30). 가장 널리 쓰는 공식으로, 반복이 많을수록 조금 높게 나와요.",
  brzycki: "1RM = 중량 × 36 ÷ (37 − 반복). 10회 이하 저반복에서 정확하고, 반복이 많으면 크게 높아져요.",
  lombardi: "1RM = 중량 × 반복^0.1. 셋 중 가장 낮게(보수적으로) 나오는 편이에요.",
};
const STEP_HELP = {
  2.5: "아래 강도표 중량을 2.5kg 단위로 반올림해요. 바벨에 양쪽 1.25kg 원판을 끼우는 기준이에요.",
  1: "1kg 단위로 반올림해요. 1kg 간격 덤벨이나 머신 무게에 맞출 때 쓰세요.",
  0.5: "0.5kg 단위로 반올림해요. 작은 원판(0.25kg)으로 세밀하게 올릴 때 쓰세요.",
};
function CalcView({ d }) {
  const { db, favs = [] } = useStore();
  const [kq, setKq] = useState("");
  const logged = Object.keys(d.best);
  // 헬스 운동 목록 + 목록에 없는 예전 직접 입력 기록. 기록 있는 운동을 앞에
  const items = useMemo(() => {
    const gym = (db.exercises || []).filter((e) => exCat(e) === "gym").map((e) => ({ k: e.id, name: e.name, best: d.best[e.id] }));
    const extra = logged.filter((k) => !gym.some((g) => g.k === k)).map((k) => ({ k, name: d.names[k] || k, best: d.best[k] }));
    const all = sortMembers([...gym, ...extra]).map((x) => ({ ...x, fav: favs.includes(x.k) }));
    const fav = favs.map((id) => all.find((x) => x.k === id)).filter(Boolean);
    return [...fav, ...all.filter((x) => !x.fav && x.best), ...all.filter((x) => !x.fav && !x.best)];
  }, [db.exercises, d.best, favs]);
  const shown = kq.trim() ? items.filter((x) => x.name.toLowerCase().replace(/\s/g, "").includes(kq.trim().toLowerCase().replace(/\s/g, ""))) : items;
  const [src, setSrc] = useState(logged.length ? "log" : "manual");
  const [exId, setExId] = useState(logged.includes("bench") ? "bench" : logged[0] || "bench");
  const exNm = (items.find((x) => x.k === exId) || {}).name || d.names[exId] || "";
  const pick = (it) => { setExId(it.k); setSrc(it.best ? "log" : "manual"); };
  const [w, setW] = useState(80), [r, setR] = useState(8), [rir, setRir] = useState(0);
  const [formula, setFormula] = useState("avg");
  const [step, setStep] = useState(2.5);
  const b = d.best[exId];
  const useW = src === "log" && b ? +b.w : +w, useR = src === "log" && b ? +b.r + (+b.rir || 0) : +r + +rir;
  const one = e1rm(useW, useR, formula);
  const hist = (d.history[exId] || []).map((h) => ({ v: h.e1rm }));
  const band = (n) => (n <= 5 ? ["근력", "s1", "3–5분"] : n <= 12 ? ["근비대", "s2", "1.5–3분"] : ["근지구력", "s3", "30–90초"]);
  return (
    <>
      <div className="pcols"><div className="pcol">
      <Card title="운동 고르기" right={<span className="muted small">옆으로 넘겨서 선택</span>}>
        <input id="k-q" className="search" type="search" placeholder="운동 이름 검색" value={kq} onChange={(e) => setKq(e.target.value)} />
        {shown.length ? <ExStrip items={shown} value={exId} onPick={pick} /> : <p className="small muted" style={{ margin: "8px 0 12px" }}>"{kq}"에 맞는 헬스 운동이 없어요. 운동 복기 → 운동 목록에서 추가할 수 있어요.</p>}
        <Seg value={src} options={[["log", "운동 기록에서"], ["manual", "직접 입력"]]} onChange={setSrc} small />
        {src === "log" ? (b ? <div style={{ marginTop: 10 }}>
          <p className="small" id="k-best"><b>{exNm}</b> 최고 세트 {b.w}kg × {b.r}회 (<Term k="rir">RIR</Term> {b.rir}) · <span className="nw">{b.date}</span></p>
          {hist.length > 1 && <><p className="small muted">추정 1RM 추세</p><Spark data={hist} unit="kg" /></>}
        </div> : <p className="muted small" style={{ marginTop: 10 }}>{exNm ? `${exNm}은(는) 아직 헬스 기록이 없어요. 기록하기에서 남기거나 직접 입력으로 계산하세요.` : "헬스 기록이 없습니다."}</p>) : (<>
          {!b && exNm && <p className="muted small" style={{ marginTop: 10 }}>{exNm}은(는) 아직 헬스 기록이 없어요. 아래 중량·횟수로 계산합니다.</p>}
          <div className="form cols" style={{ marginTop: 10 }}>
            <Field label="중량 kg"><input id="k-w" type="number" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} /></Field>
            <Field label="반복 수"><input id="k-r" type="number" inputMode="numeric" value={r} onChange={(e) => setR(e.target.value)} /></Field>
            <Field label="RIR"><select id="k-rir" value={rir} onChange={(e) => setRir(+e.target.value)}>{[0, 1, 2, 3, 4].map((v) => <option key={v}>{v}</option>)}</select></Field>
          </div></>
        )}
        <div className="calc-opts" style={{ marginTop: 12 }}>
          <div className="field"><span>계산 공식</span>
            <Seg value={formula} options={[["avg", "평균"], ["epley", "Epley"], ["brzycki", "Brzycki"], ["lombardi", "Lombardi"]]} onChange={setFormula} small />
            <em id="k-fhelp">{tx(FORMULA_HELP[formula])}</em></div>
          <div className="field"><span>표 중량 단위</span>
            <Seg value={step} options={[[2.5, "2.5kg"], [1, "1kg"], [0.5, "0.5kg"]]} onChange={setStep} small />
            <em id="k-shelp">{STEP_HELP[step]}</em></div>
        </div>
      </Card>

      <Card title={src === "log" && b ? `추정 1RM · ${exNm}` : "추정 1RM"} right={<Cite ids={["epley", "brzycki", "lombardi", "lesuer", "reynolds"]} />}>
        <p className="big">{fmt(one, 1)}<small> kg</small></p>
        <div className="kv3">{Object.entries(F1RM).map(([k, f]) => <div key={k}><b>{fmt(e1rm(useW, useR, k), 1)}</b><span>{f.name}</span></div>)}</div>
        {useR > 10 && <p className="warn small">반복 수가 10회를 넘으면 공식 간 오차가 커집니다. 3–10회 기록으로 추정하는 것이 더 정확합니다.</p>}
      </Card>

      </div><div className="pcol">
      <Card title={src === "log" && b ? `1RM–20RM 강도표 · ${exNm}` : "1RM–20RM 강도표"} right={<Cite ids={["schoenLoad", "schoenRest", "acsm"]} />}>
        <div className="tbl-wrap"><table className="tbl rm">
          <thead><tr><th><Term k="rm">RM</Term></th><th>%<Term k="1rm">1RM</Term></th><th>중량</th><th>목적</th><th>세트 간 휴식</th></tr></thead>
          <tbody>{Array.from({ length: 20 }, (_, i) => i + 1).map((n) => { const p = pctFor(n, formula); const [nm, cls, rest] = band(n); return (
            <tr key={n} className={n === Math.round(useR) ? "hl" : ""}><td><b>{n}</b></td><td>{fmt(p * 100, 0)}%</td><td><b>{fmt(roundTo(one * p, step), step < 1 ? 1 : step === 2.5 ? 1 : 0)}</b></td><td><span className={"band " + cls}>{nm}</span></td><td className="muted">{rest}</td></tr>); })}</tbody>
        </table></div>
        <p className="small muted" style={{ marginTop: 8 }}>근비대는 실패 근처까지 수행하면 저중량(약 30% 1RM 이상)·고중량 모두 비슷하게 일어나고, 최대 근력은 고중량에서 더 크게 향상됩니다.</p>
      </Card>
    </div></div>
    </>
  );
}

/* ───────── 심박 존 ───────── */
function HeartTab({ d, go }) {
  const { update, srv } = useStore();
  const { m, zones, zoneMin } = d;
  const up = (k, v) => !may(srv, "mem.edit", m) ? alertMsg(offText("회원 정보 수정")) : update((x) => { x.members = x.members.map((mm) => (mm.id === m.id ? { ...mm, [k]: v } : mm)); });
  const [tplKey, setTplKey] = useState(GOALS[m.goal].hr);
  useEffect(() => setTplKey(GOALS[m.goal].hr), [m.id, m.goal]);
  const tpl = HR_TEMPLATES[tplKey];
  const total = zoneMin.reduce((a, b) => a + b, 0);
  const days = ["월", "화", "수", "목", "금", "토", "일"];
  return (
    <div className="stack">
      <div className="pcols"><div className="pcol">
      <Fold sum={"3단계 안내"} title="심박이 처음이라면" tone="feature">
        <ol className="list small" id="hr-start">
          <li><b>아무것도 바꾸지 않아도 돼요.</b> 나이만 있으면 아래 설정(권장값)으로 운동 강도 구간이 자동으로 정해져요.</li>
          <li><b>안정시 심박</b>(선택): 아침에 눈뜨자마자 누운 채로 1분 동안 맥박을 세거나, 워치·밴드의 ‘안정시 심박’을 내 정보에 적으면 더 정확해져요.</li>
          <li><b>유산소 기록</b>: 운동이 끝나면 워치·러닝머신 화면의 ‘평균 심박’을 운동 › 유산소에 적어요. 그러면 몇 번째 구간(Zone)에서 운동했는지 자동으로 나눠 줘요. 심박을 모르면 비워도 기록돼요.</li>
        </ol>
      </Fold>
      <Fold sum={"나이·안정시 심박·계산 공식"} title="최대심박수 설정" right={<Cite ids={["tanaka", "gellish", "fox", "karvonen"]} />}>
        <div className="srcgrid"><Source label="나이" value={ageText(d.age)} sub="회원 정보" onClick={() => go("member")} /><Source label="안정시 심박" value={m.restingHR ? `${m.restingHR} bpm` : "—"} sub="회원 정보" onClick={() => go("member")} /></div>
        <Field label="공식">
          <select id="h-f" value={m.hrFormula} onChange={(e) => up("hrFormula", e.target.value)}>
            <option value="tanaka">Tanaka (208 − 0.7×나이) · 권장</option>
            <option value="gellish">Gellish (207 − 0.7×나이)</option>
            <option value="fox">Fox (220 − 나이)</option>
            <option value="measured">실측값 사용</option>
          </select>
        </Field>
        {m.hrFormula === "measured" && <Field label="실측 최대심박"><input id="h-m" type="number" inputMode="numeric" value={m.hrMaxMeasured || ""} onChange={(e) => up("hrMaxMeasured", e.target.value)} /></Field>}
        <Field label="존 계산 방식">
          <Seg value={m.zoneMethod} options={[["karvonen", "여유심박(Karvonen)"], ["pct", "%최대심박"]]} onChange={(v) => up("zoneMethod", v)} small />
        </Field>
        <p className="big">{d.hrMax}<small> bpm 최대</small></p>
        <p className="small muted">{tx("220−나이 공식은 40세 이상에서 최대심박을 과소평가하는 경향이 있어 Tanaka 공식을 기본으로 씁니다. 안정시 심박이 있으면 개인차를 반영하는 Karvonen 방식이 더 정확합니다.")}</p>
      </Fold>

      </div><div className="pcol">
      <Card title="Zone 1–5 가이드">
        {zones.map((z) => (
          <div key={z.z} className="zone">
            <div className="zbadge" style={{ background: ZCOL[z.z - 1] }}>Z{z.z}</div>
            <div className="zbody">
              <div className="row between"><b>{tx(z.name)}</b><b className="num nw">{z.from}–{z.to} bpm</b></div>
              <p className="small">{tx(z.use)}</p>
              <p className="small muted">{tx(`${z.feel} · ${Math.round(z.lo * 100)}–${Math.round(z.hi * 100)}% ${m.zoneMethod === "pct" ? "HRmax" : "HRR"} · ${z.fuel}`)}</p>
            </div>
          </div>
        ))}
      </Card>

      <Fold sum={tpl.name} title="주간 템플릿" right={<Cite ids={tpl.ref} />}>
        <select id="h-t" value={tplKey} onChange={(e) => setTplKey(e.target.value)}>{Object.entries(HR_TEMPLATES).map(([k, t]) => <option key={k} value={k}>{t.name}{k === GOALS[m.goal].hr ? " (목적 기반 추천)" : ""}</option>)}</select>
        <p className="small" style={{ marginTop: 8 }}>{tpl.note}</p>
        <p className="small muted">주 <span className="nw">{tpl.total[0]}–{tpl.total[1]}분</span> · 분포 {tpl.dist.map((p, i) => <React.Fragment key={i}>{i ? " / " : ""}<span className="nw">Z{i + 1} {p}%</span></React.Fragment>)}</p>
        <ul className="wlist" id="h-week">{tpl.week.map((t, i) => {
          const rest = t === "휴식";
          return <li key={i} className={"wrow" + (rest ? " rest" : "")}><b className={i >= 5 ? "we" : ""}>{days[i]}</b>
            <span className="wtxt">{t.split(/(Z\d)/).map((x, j) => (/^Z\d$/.test(x) ? <span key={j} className="zt" style={{ background: ZCOL[+x[1] - 1] }}>{x}</span> : x))}</span></li>;
        })}</ul>
      </Fold>

      <Fold sum={`유산소 ${total}분`} title="이번 주 실제 존 분포" right={<span className="muted small">운동 일지 유산소 {total}분</span>}>
        {zoneMin.map((min, i) => {
          const goal = (tpl.total[0] * tpl.dist[i]) / 100;
          return <div key={i} className="zrow"><span className="zt" style={{ background: ZCOL[i] }}>Z{i + 1}</span><div className="grow"><Bar pct={goal ? min / goal : min ? 1 : 0} color={ZCOL[i]} /></div><span className="num small zval">{min}/{Math.round(goal)}분</span></div>;
        })}
        <p className="small muted" style={{ marginTop: 8 }}>운동 일지에 평균 심박과 시간을 기록하면 위 존 기준으로 자동 분류됩니다.</p>
      </Fold>
    </div></div>
    </div>
  );
}

/* ───────── 영양 ───────── */
/* ───────── 식단 ───────── */
// 음식 목록: [id, 이름, 1회 제공량, kcal, 탄수화물g, 단백질g, 지방g, 대표값이면 1].
// 값: 식약처 식품영양성분 DB(K-FIND, 2026-12 조회)의 100g당 값 × 1회 양. DB에 맞는 항목이 없는 것(끝에 1)은 대표값. 고른 뒤 숫자를 고칠 수 있음
const FOODS = [
  // 밥·곡류·빵
  ["rice", "흰쌀밥", "1공기 210g", 349, 78.4, 7.1, 0.7], ["brown", "현미밥", "1공기 210g", 361, 81.7, 6.5, 1], ["multi", "잡곡밥", "1공기 210g", 307, 61.6, 11.1, 1.8],
  ["rice_half", "흰쌀밥 반 공기", "105g", 174, 39.2, 3.5, 0.3], ["oat", "오트밀", "40g", 153, 26, 5.3, 3.3], ["sweetpot", "고구마", "1개 150g", 245, 59.1, 1.6, 0.2],
  ["potato", "감자 (삶은)", "1개 150g", 113, 25.9, 2.9, 0.1], ["corn", "옥수수", "1개 150g", 198, 38.1, 9.9, 2.1], ["bread", "식빵", "1장 35g", 92, 17.8, 3.3, 0.9],
  ["wbread", "통밀빵", "1장 35g", 85, 15, 4, 1.2, 1], ["bagel", "베이글", "1개 120g", 367, 64.2, 12, 7], ["rcake", "가래떡", "100g", 195, 43.7, 3.9, 0.5],
  ["granola", "그래놀라", "40g", 180, 27, 4, 6.5, 1], ["cereal", "시리얼", "30g", 115, 26, 2, 0.5, 1],
  // 고기·생선·달걀·콩
  ["chick", "닭가슴살 (삶은)", "100g", 127, 0, 28.1, 0.9], ["chickpk", "훈제 닭가슴살", "1팩 100g", 120, 2, 22, 2.5, 1], ["thigh", "닭다리살 (구운)", "100g", 210, 0, 26, 11, 1],
  ["egg", "달걀", "1개 50g", 70, 0.5, 6.4, 4.3], ["white", "달걀 흰자", "1개 33g", 17, 0, 3.8, 0], ["eggroll", "계란말이", "2조각 80g", 154, 1.2, 13.8, 10.6],
  ["beefr", "소고기 우둔 (살코기)", "100g", 191, 0, 20.4, 11.2], ["beefs", "소고기 등심", "100g", 313, 0, 15.6, 26.3], ["porkt", "돼지 안심", "100g", 123, 0, 22.2, 3.2],
  ["porkb", "삼겹살", "100g", 372, 0, 13.9, 33.3], ["porkn", "돼지 목살", "100g", 227, 0, 17.2, 16.4], ["salmon", "연어", "100g", 106, 0.2, 20.6, 1.9],
  ["mack", "고등어구이", "1토막 100g", 264, 0.4, 25.2, 22.4], ["tuna", "참치캔 (기름 뺀)", "1캔 100g", 197, 0, 23, 10.6], ["shrimp", "새우", "100g", 98, 0, 21.2, 0.9],
  ["tofu", "두부", "1/2모 150g", 146, 5.6, 14.4, 6.9], ["edam", "삶은 콩 (풋콩)", "100g", 120, 9, 11, 5, 1],
  // 유제품·보충제·견과
  ["milk", "우유", "1컵 200ml", 134, 9.7, 6.2, 7.7], ["lmilk", "저지방 우유", "1컵 200ml", 92, 9.9, 6.5, 2.9], ["soy", "두유", "1팩 190ml", 118, 6.5, 5.7, 7.4],
  ["greek", "그릭요거트 (무가당)", "100g", 95, 4, 9, 5, 1], ["yog", "떠먹는 요거트", "1개 85g", 73, 8.2, 3.9, 2.7], ["cheese", "슬라이스 치즈", "1장 20g", 60, 1, 3.6, 4.6, 1],
  ["whey", "단백질 쉐이크 (유청)", "1스쿱 30g", 120, 3, 24, 1.5, 1], ["pbar", "프로틴바", "1개 60g", 220, 22, 20, 7, 1], ["almond", "아몬드", "10알 12g", 71, 2.5, 2.8, 6.2],
  ["nuts", "하루견과", "1봉 25g", 150, 6, 5, 12, 1], ["pbutter", "땅콩버터", "1큰술 16g", 95, 3, 4, 8, 1],
  // 과일·채소
  ["banana", "바나나", "1개 120g", 92, 24, 1.3, 0.2], ["apple", "사과", "1개 200g", 104, 27.9, 0.5, 0.1], ["blue", "블루베리", "100g", 43, 11.1, 0.5, 0.1],
  ["straw", "딸기", "100g", 33, 8.2, 0.8, 0.1], ["mand", "귤", "1개 100g", 39, 10, 0.5, 0.1], ["tomato", "방울토마토", "10개 150g", 38, 8.8, 1.5, 0.3],
  ["grape", "포도", "100g", 57, 15.1, 0.5, 0.1], ["avocado", "아보카도", "1/2개 70g", 112, 6, 1.4, 10.3], ["salad", "채소 샐러드 (드레싱 포함)", "1그릇", 150, 10, 3, 11, 1],
  ["csalad", "닭가슴살 샐러드", "1그릇 300g", 111, 6.1, 12.3, 4.1], ["broc", "브로콜리 (데친)", "100g", 26, 4.5, 3.2, 0.2], ["kimchi", "배추김치", "1접시 50g", 19, 3.2, 1, 0.2],
  ["namul", "나물 반찬", "1접시 70g", 48, 2.4, 2.6, 3.1],
  // 한식·외식
  ["kjjigae", "김치찌개", "1그릇 400g", 244, 11.9, 15.1, 15], ["djjigae", "된장찌개", "1그릇 200g", 92, 8.9, 6.8, 3.3], ["miyeok", "미역국", "1그릇 400g", 48, 3.5, 2.6, 2.4],
  ["bibim", "비빔밥", "1그릇 450g", 639, 84.8, 30.9, 19.4], ["kimbap", "김밥", "1줄 230g", 322, 46, 11.1, 10.5], ["ramen", "라면", "1그릇 550g", 451, 75.1, 9.5, 12.5],
  ["jjajang", "짜장면", "1그릇 600g", 918, 174.8, 31.8, 15.4], ["jjamp", "짬뽕", "1그릇 800g", 464, 66.1, 22.3, 12.3], ["jeyuk", "제육볶음", "1인분 200g", 302, 11.5, 24.4, 16.8],
  ["bulgogi", "불고기", "1인분 200g", 340, 8.5, 32.8, 19.3], ["tteokb", "떡볶이", "1인분 200g", 288, 51.9, 7, 5.9], ["fchick", "후라이드 치킨", "1조각 100g", 290, 11, 18, 19, 1],
  ["pizza", "피자", "1조각 100g", 258, 35.5, 10, 8.4], ["burger", "햄버거", "1개 200g", 528, 43.3, 25.7, 28], ["sand", "샌드위치", "1개 155g", 319, 29.6, 6.6, 19.4],
  ["donkatsu", "돈가스", "1인분 200g", 560, 31.8, 27.7, 35.9], ["curry", "카레라이스", "1그릇 480g", 518, 99.6, 14.9, 6.7], ["fried", "볶음밥", "1그릇 350g", 641, 118.9, 19.5, 9.7],
  ["soba", "냉면 (물)", "1그릇 780g", 749, 142.1, 28.1, 5.5], ["kalgook", "칼국수", "1그릇 700g", 539, 104.3, 23.1, 3.4], ["samgye", "삼계탕", "1그릇 900g", 909, 34.6, 96.1, 43.2],
  ["sundae", "순대", "1인분 150g", 281, 53.6, 4.1, 5.5],
  // 간식·음료
  ["americano", "아메리카노", "1잔 360ml", 22, 0, 1.3, 0.1], ["latte", "카페라떼", "1잔 355ml", 135, 12.7, 6, 6.5], ["juice", "오렌지주스", "1컵 200ml", 90, 21, 1.4, 0.2, 1],
  ["sports", "스포츠음료", "500ml", 125, 31, 0, 0, 1], ["cola", "콜라", "1캔 355ml", 150, 39, 0, 0, 1], ["beer", "맥주", "1캔 355ml", 160, 11.8, 0.7, 0],
  ["soju", "소주", "1병 360ml", 400, 0, 0, 0, 1], ["choco", "초콜릿", "1개 40g", 220, 22.5, 3.1, 13], ["chips", "감자칩", "1봉 60g", 320, 32, 3.5, 20, 1],
  ["icecream", "아이스크림 (콘)", "1개", 250, 30, 4, 13, 1], ["cookie", "쿠키", "2개 30g", 150, 20, 2, 7, 1], ["ricecake", "쌀과자", "3개 15g", 60, 13, 1, 0.5, 1],
].map(([id, name, unit, kcal, carb, protein, fat, est]) => ({ id, name, unit, kcal, carb, protein, fat, est: !!est }));
const SLOTS = [["breakfast", "아침"], ["lunch", "점심"], ["dinner", "저녁"], ["snack", "간식"]];
const AMOUNTS = [0.5, 1, 1.5, 2, 3];
const mealSum = (list) => list.reduce((a, x) => ({ kcal: a.kcal + x.kcal, carb: a.carb + x.carb, protein: a.protein + x.protein, fat: a.fat + x.fat, sugar: a.sugar + (x.sugar || 0) }), { kcal: 0, carb: 0, protein: 0, fat: 0, sugar: 0 });
const mealsOn = (db, mid, day) => (db.meals || []).filter((x) => x.memberId === mid && x.date === day);
// 1회 양 글에서 숫자와 단위 읽기: "1공기 210g" → 210 g, "100ml" → 100 ml (bare: 숫자와 단위만 있는 글)
const QTY_UNITS = ["g", "ml", "개", "인분"];
const qtyOf = (unit) => { const t = (unit || "").trim(), m = /(?:^|\s)(\d+(?:\.\d+)?)\s*(g|ml|개|인분)$/i.exec(t); return m && +m[1] > 0 ? { n: +m[1], u: m[2].toLowerCase(), bare: m[0] === t } : null; };
const NUTRI = ["kcal", "carb", "sugar", "protein", "fat"];
const optNum = (v) => (v == null || v === "" ? null : +v); // 당류는 모르면 비워 둠 (0과 구분)
const scale = (x, k) => NUTRI.reduce((o, n) => ({ ...o, [n]: x[n] == null || x[n] === "" ? (n === "sugar" ? null : 0) : r1(+x[n] * k) }), {});
const foodText = (x) => `탄${fmt(x.carb)}${x.sugar != null ? `(당${fmt(x.sugar)})` : ""} 단${fmt(x.protein)} 지${fmt(x.fat)}`;
const pctOf = (v, goal) => (goal > 0 ? Math.round((v / goal) * 100) : 0);
// 목표 대비 막대: 100%까지 금색, 넘으면 주황으로
function GoalBar({ label, v, goal, unit, id }) {
  const p = pctOf(v, goal);
  if (!goal) return <div className="gbar" data-g={id}><div className="row between"><b>{label}</b><span className="num small"><b>{fmt(v)}</b>{unit}</span></div></div>;
  return <div className="gbar" data-g={id}>
    <div className="row between"><b>{label}</b><span className="num small"><b>{fmt(v)}</b> / {fmt(goal)}{unit} · <b className={p > 110 ? "warn" : ""}>{p}%</b></span></div>
    <Bar pct={Math.min(1, p / 100)} color={p > 110 ? "var(--z5)" : p >= 90 ? "var(--ok-fill)" : "var(--fill)"} />
  </div>;
}
// 오늘 먹은 것: 목표(영양 탭 계산) 대비 실시간 %. 회원 본인만 적고, 강사는 보기만
function MealLog({ d, e }) {
  const { db, update, srv } = useStore();
  const m = d.m;
  const canEdit = !srv || (srv.profile.role === "member" && m.mine);
  const [day, setDay] = useState(todayISO());
  const [slot, setSlot] = useState(() => { const h = new Date().getHours(); return h < 10 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snack"; });
  const [q, setQ] = useState("");
  const [f, setF] = useState(null); // 추가할 음식 (고른 뒤 숫자 고치기)
  const [save, setSave] = useState(false);
  const list = mealsOn(db, m.id, day);
  const sum = mealSum(list);
  const myFoods = m.myFoods || [];
  const all = [...myFoods.map((x) => ({ ...x, mine: true })), ...FOODS];
  const hits = q.trim() ? all.filter((x) => x.name.replace(/\s/g, "").includes(q.replace(/\s/g, ""))).slice(0, 8) : [];
  const pick = (x) => { setF({ foodId: x.mine ? null : x.id, name: x.name, unit: x.unit, base: x, amount: 1, eat: null, kcal: x.kcal, carb: x.carb, sugar: x.sugar == null ? "" : x.sugar, protein: x.protein, fat: x.fat }); setQ(""); setSave(false); };
  const own = () => { setF({ own: true, foodId: null, name: q.trim(), per: "100", pu: "g", eat: null, base: null, amount: 1, kcal: "", carb: "", sugar: "", protein: "", fat: "" }); setQ(""); setSave(true); };
  // 고른 음식: 먹은 양(배수 또는 g·ml)을 바꾸면 영양값도 같이. 직접 입력: 영양값은 성분표 기준 양 그대로 두고 더할 때 곱함
  const rescale = (x, a, eat) => { const v = scale(x.base, a); return { ...x, amount: a, eat, ...v, sugar: v.sugar == null ? "" : v.sugar }; };
  const setAmt = (a) => setF((x) => (x.base ? rescale(x, a, null) : { ...x, amount: a }));
  const setEat = (t) => setF((x) => (x.own ? { ...x, eat: t } : rescale(x, +t > 0 ? +t / qtyOf(x.base.unit).n : 0, t)));
  const setPer = (per) => setF((x) => ({ ...x, per }));
  const setPu = (pu) => setF((x) => ({ ...x, pu, eat: null, per: x.per === "100" || x.per === "1" ? (pu === "g" || pu === "ml" ? "100" : "1") : x.per }));
  const entry = (x) => { // 식단에 적힐 한 줄: 먹은 양(글)과 그 양의 영양값
    const n = (v) => +(+v).toFixed(2);
    if (x.own) { const per = +x.per, eat = x.eat == null ? per : +x.eat; return { ok: per > 0 && eat > 0, amount: 1, unit: `${n(eat)}${x.pu}`, ...scale(x, per > 0 ? eat / per : 0) }; }
    const qt = qtyOf(x.unit), sum = qt && (x.eat != null || (qt.bare && x.amount !== 1)); // 150g처럼 실제 먹은 양으로 적음
    return { ok: x.amount > 0, amount: sum ? 1 : +x.amount || 1, unit: sum ? `${n(x.eat != null ? +x.eat : qt.n * x.amount)}${qt.u}` : x.unit || "", ...scale(x, 1) };
  };
  const now = f && entry(f);
  const over = now && NUTRI.some((k) => now[k] < 0 || now[k] > (k === "kcal" ? 10000 : 2000)); // 서버가 받는 범위
  const ready = !!f && !!f.name.trim() && f.kcal !== "" && now.ok && !over;
  const add = () => {
    if (!ready) return;
    const { ok, ...v } = now;
    const row = { id: "f" + uid(), memberId: m.id, date: day, slot, name: f.name.trim(), ...v, foodId: f.foodId };
    // 내 음식에는 성분표 기준 양과 값을 그대로 (다음에 먹은 양만 바꿔 쓰게)
    const mine = f.own ? { unit: `${+f.per}${f.pu}`, ...scale(f, 1) } : { unit: row.unit || "1회", ...scale(row, 1 / row.amount) };
    update((x) => {
      x.meals = [...(x.meals || []), row];
      if (save && !f.base) x.members = x.members.map((mm) => (mm.id !== m.id ? mm : { ...mm, myFoods: [{ id: "my" + uid(), name: row.name, ...mine }, ...(mm.myFoods || []).filter((y) => y.name !== row.name)].slice(0, 30) }));
    });
    setF(null);
  };
  const del = (id) => update((x) => { x.meals = (x.meals || []).filter((y) => y.id !== id); });
  // 최근 7일(오늘 제외, 기록 있는 날만) 평균 열량 달성률
  const days7 = Array.from({ length: 7 }, (_, i) => addDays(todayISO(), -1 - i)).map((dd) => mealSum(mealsOn(db, m.id, dd))).filter((x) => x.kcal > 0);
  const avg7 = days7.length && e ? pctOf(days7.reduce((a, x) => a + x.kcal, 0) / days7.length, e.target) : null;
  const num = (k, label) => <Field label={label}><input id={"fd-" + k} type="number" inputMode="decimal" value={f[k]} min="0" onChange={(ev) => { const v = ev.target.value; setF((x) => (k === "sugar" && x.base ? { ...x, sugar: v, base: { ...x.base, sugar: v === "" || !(x.amount > 0) ? null : +v / x.amount } } : { ...x, [k]: v, base: null })); }} /></Field>;
  const sugarN = list.filter((x) => x.sugar != null).length;
  return (
    <Card title={day === todayISO() ? "오늘 먹은 것" : `${mdText(day)} 먹은 것`} right={<div className="row nowrap"><button className="btn ghost small" aria-label="이전 날" onClick={() => setDay(addDays(day, -1))}>‹</button>{day !== todayISO() && <button className="btn ghost small" onClick={() => setDay(todayISO())}>오늘</button>}<button className="btn ghost small" aria-label="다음 날" disabled={day >= todayISO()} onClick={() => setDay(addDays(day, 1))}>›</button></div>} tone="feature">
      <div id="meal-goal" className="stack tight">
        <GoalBar id="kcal" label="열량" v={sum.kcal} goal={e && e.target} unit="kcal" />
        <GoalBar id="carb" label="탄수화물" v={sum.carb} goal={e && e.carb} unit="g" />
        <GoalBar id="protein" label="단백질" v={sum.protein} goal={e && e.protein} unit="g" />
        <GoalBar id="fat" label="지방" v={sum.fat} goal={e && e.fat} unit="g" />
        {sugarN > 0 && <p className="small" id="meal-sugar">당류 <b className="num">{r1(sum.sugar)}g</b> <span className="muted">{sugarN < list.length ? `당류를 적은 음식 ${sugarN}개만 더한 값이에요.` : "탄수화물에 포함된 양이에요."}</span></p>}
        {!e && <p className="small muted">키·체중을 입력하면 목표 대비 몇 %인지 보여 줘요.</p>}
      </div>
      {avg7 != null && <p className="small muted" id="meal-avg7">최근 7일 평균(기록한 {days7.length}일) 목표 열량의 <b>{avg7}%</b> 먹었어요.</p>}
      <div className="meal-list" id="meal-list">
        {SLOTS.map(([k, l]) => { const L = list.filter((x) => x.slot === k); if (!L.length) return null; const t = mealSum(L);
          return <div key={k} className="meal-slot"><div className="row between"><b>{l}</b><span className="small muted num">{fmt(t.kcal)}kcal</span></div>
            {L.map((x) => <div key={x.id} className="meal-it" data-meal={x.name}><span className="grow">{x.name}<small className="muted"> {x.amount !== 1 ? `${x.amount}×` : ""}{x.unit}</small></span><span className="meal-v"><span className="num small">{fmt(x.kcal)}kcal · {foodText(x)}</span>{canEdit && <button className="x" aria-label="빼기" onClick={() => del(x.id)}>×</button>}</span></div>)}
          </div>; })}
        {!list.length && <p className="small muted">{canEdit ? "아직 적은 음식이 없어요. 아래에서 먹은 음식을 찾아 추가하세요." : "이 날 회원이 적은 식단이 없어요."}</p>}
      </div>
      {canEdit ? <div className="meal-add" id="meal-add">
        <Seg value={slot} options={SLOTS} onChange={setSlot} small />
        {!f ? <>
          <input id="food-q" placeholder="음식 찾기 (예: 닭가슴살, 김밥)" value={q} onChange={(ev) => setQ(ev.target.value)} />
          {q.trim() && <div className="food-hits" id="food-hits">
            {hits.map((x) => <button key={(x.mine ? "m" : "") + x.id} type="button" className="food-hit" onClick={() => pick(x)}><span className="grow">{x.mine ? "★ " : ""}{x.name} <small className="muted">{x.unit}{x.est ? " · 대표값" : ""}</small></span><span className="num small">{fmt(x.kcal)}kcal</span></button>)}
            <button type="button" className="food-hit own" id="food-own" onClick={own}>+ ‘{q.trim()}’ 직접 입력 (포장지 숫자 보고)</button>
          </div>}
          <p className="small muted" id="food-src">음식 목록의 값은 식약처 식품영양성분 DB의 100g당 값을 1회 양으로 계산한 거예요(‘대표값’ 표시는 DB에 맞는 항목이 없어 평균으로 넣은 것). 제품마다 다르니 포장지가 있으면 숫자를 고쳐 적어요.</p>
        </> : <div className="stack tight" id="food-form">
          <div className="row between"><b>{f.base ? f.name : "직접 입력"}</b><button className="btn ghost small" onClick={() => setF(null)}>취소</button></div>
          {!f.base && <Field label="음식 이름"><input id="fd-name" value={f.name} onChange={(ev) => setF({ ...f, name: ev.target.value })} /></Field>}
          {f.own && <div className="form cols2">
            <Field label="영양성분 기준 양"><span className="qty"><input id="fd-per" type="number" inputMode="decimal" min="0" value={f.per} onChange={(ev) => setPer(ev.target.value)} /><select id="fd-pu" aria-label="단위" value={f.pu} onChange={(ev) => setPu(ev.target.value)}>{QTY_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}</select></span></Field>
            <Field label="먹은 양"><span className="qty"><input id="fd-eat" type="number" inputMode="decimal" min="0" value={f.eat == null ? f.per : f.eat} onChange={(ev) => setEat(ev.target.value)} /><i>{f.pu}</i></span></Field>
          </div>}
          {f.base && <Field label={`먹은 양 (1회 = ${f.unit})`}><Seg value={f.eat == null ? f.amount : null} options={AMOUNTS.map((a) => [a, a === 1 ? "1회" : a + "배"])} onChange={setAmt} small /></Field>}
          {f.base && qtyOf(f.base.unit) && <Field label={`또는 먹은 ${qtyOf(f.base.unit).u} 적기`}><span className="qty"><input id="fd-eat" type="number" inputMode="decimal" min="0" value={f.eat == null ? +(qtyOf(f.base.unit).n * f.amount).toFixed(2) : f.eat} onChange={(ev) => setEat(ev.target.value)} /><i>{qtyOf(f.base.unit).u}</i></span></Field>}
          {f.own && <p className="small" id="fd-head"><b>{+f.per > 0 ? `${+f.per}${f.pu}당 영양성분` : "영양성분"}</b> <span className="muted">포장지 성분표 숫자를 그대로 적으면 먹은 양만큼 계산해요.</span></p>}
          <div className="form cols5">{num("kcal", "열량 kcal")}{num("carb", "탄수화물 g")}{num("sugar", "당류 g (선택)")}{num("protein", "단백질 g")}{num("fat", "지방 g")}</div>
          {f.own && f.kcal !== "" && now.ok && !over && <p className="food-info small num" id="fd-now" role="status"><b>{now.unit} 먹음 · {fmt(now.kcal)}kcal</b> · {foodText(now)}</p>}
          {f.kcal !== "" && !now.ok && <p className="small muted" id="fd-bad">{f.own && !(+f.per > 0) ? "영양성분 기준 양을 적어 주세요." : "먹은 양을 적어 주세요."}</p>}
          {over && <p className="small errtxt" id="fd-bad">숫자가 너무 크거나 0보다 작아요. 양과 영양성분을 다시 확인해 주세요.</p>}
          {!f.base && <label className="row small"><input type="checkbox" checked={save} onChange={(ev) => setSave(ev.target.checked)} /> 내 음식에 저장 (다음에 검색하면 ★로 나와요)</label>}
          <button className="btn" id="food-add" onClick={add} disabled={!ready}>{SLOTS.find(([k]) => k === slot)[1]}에 추가</button>
        </div>}
      </div> : <p className="small muted" id="meal-ro">식단은 회원이 직접 적어요. 강사는 보기만 할 수 있어요.</p>}
    </Card>
  );
}
function NutritionTab({ d, go }) {
  const { update, srv } = useStore();
  const { m, body, energy } = d;
  const up = (k, v) => !may(srv, "mem.edit", m) ? alertMsg(offText("회원 정보 수정")) : update((x) => { x.members = x.members.map((mm) => (mm.id === m.id ? { ...mm, [k]: v } : mm)); });
  if (!body || !energy) return <div className="stack"><MealLog d={d} e={null} /><Card title="영양 가이드"><p className="muted">키·체중을 입력하면 계산됩니다.</p><button className="btn" onClick={() => go("member")}>신체 정보 입력</button></Card></div>;
  const e = energy, kc = [e.protein * 4, e.carb * 4, e.fat * 9], tot = kc[0] + kc[1] + kc[2];
  const meals = m.meals || 4;
  return (
    <div className="stack">
      <div className="pcols"><div className="pcol">
      <MealLog d={d} e={e} />
      <Fold sum={`${DIET_STYLES[e.style].name} · 활동계수와 목적 고르기`} title="계산에 쓰인 데이터">
        <div className="srcgrid">
          <Source label={body.date ? `체중 · ${body.date.slice(5).replace("-", "/")}` : "체중"} value={`${body.weightKg}kg`} sub={`${sexShort(m.sex)} · ${ageText(d.age)} · ${body.heightCm}cm`} onClick={() => go("member")} />
          <Source label="제지방량" value={body.lbm ? `${fmt(body.lbm, 1)}kg` : "—"} sub={`체지방 ${body.bodyFatPct ?? "—"}%`} onClick={() => go("member")} />
          <Source label="운동 빈도" value={d.autoAct.label} sub={`최근 14일 ${d.recent14}회`} onClick={() => go("workout")} />
        </div>
        <Field label="운동 목적 (회원 정보와 동일)" hint={GOAL_DESC[m.goal]}>
          <Seg value={m.goal} options={Object.entries(GOALS).map(([k, g]) => [k, g.name])} onChange={(v) => up("goal", v)} small />
        </Field>
        <Field label="식단 방식" hint={(STYLE_DESC[energy.style] || "") + " 회원별로 저장되고 아래 탄단지와 홈 화면에 바로 반영돼요."}>
          <Seg value={energy.style} options={Object.entries(DIET_STYLES).map(([k, s]) => [k, s.name])} onChange={(v) => up("dietStyle", v)} small />
        </Field>
        <Field label="활동계수">
          <div className="row wrap">
            <Seg value={m.activityMode} options={[["auto", `자동 ${d.autoAct.f}`], ["manual", "수동"]]} onChange={(v) => up("activityMode", v)} small />
            {m.activityMode === "manual" && <select id="n-act" value={m.activityManual} onChange={(ev) => up("activityManual", +ev.target.value)}>{ACTIVITY.map((a) => <option key={a.f} value={a.f}>{a.f} · {a.label}</option>)}</select>}
          </div>
        </Field>
      </Fold>

      </div><div className="pcol">
      <Fold sum={"기초대사량과 하루 소비 열량"} title="에너지" right={<Cite ids={["mifflin", "katch"]} />}>
        <div className="kv3">
          <div className={e.method === "mifflin" ? "pick" : ""}><b>{fmt(e.mif)}</b><span><Term k="bmr">BMR</Term></span><span><Term k="mifflin">Mifflin</Term></span></div>
          <div className={e.method === "katch" ? "pick" : ""}><b>{fmt(e.km)}</b><span><Term k="bmr">BMR</Term></span><span><Term k="katch">Katch</Term></span></div>
          <div><b>{fmt(e.tdee)}</b><span><Term k="tdee">TDEE</Term></span><span>×{d.actFactor}</span></div>
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>{tx(e.method === "katch" ? "인바디 체지방률이 있어 제지방량 기반 Katch-McArdle 공식을 사용합니다. 근육량이 많거나 적은 회원에게 더 정확합니다." : "체지방률이 없어 성별·나이·키·체중 기반 Mifflin-St Jeor 공식을 사용합니다.")}</p>
      </Fold>

      <Card title={`목표: ${e.goal.name} · ${DIET_STYLES[e.style].name}`} right={<Cite ids={m.goal === "diet" ? ["helms", "garthe", "redS"] : m.goal === "endurance" || m.goal === "maintain" ? ["jager", "morton"] : ["iraki", "morton"]} />} tone="feature">
        <p className="big">{fmt(e.target)}<small> kcal / 일</small></p>
        <p className="small">TDEE 대비 {e.goal.kcal > 0 ? "+" : ""}{Math.round(e.goal.kcal * 100)}% · 예상 체중 변화 주 {e.weekly > 0 ? "+" : ""}{fmt(e.weekly, 2)}kg ({fmt((e.weekly / body.weightKg) * 100, 2)}% 체중)</p>
        <div className="macros">
          {[["단백질", e.protein, kc[0], "var(--z4)", e.style === "keto" ? "목표량 유지 · 총열량 25% 이하" : e.style === "carnivore" ? "체중 kg당 2.0g 이상 · 총열량 35% 이하" : body.lbm ? `제지방 kg당 ${e.goal.protLbm}g` : `체중 kg당 ${e.goal.protKg}g`],
            ["탄수화물", e.carb, kc[1], "var(--z3)", e.style === "keto" ? "순탄수 20–50g · 케톤 상태 유지선" : e.style === "carnivore" ? "달걀·유제품 미량" : "남은 열량"],
            ["지방", e.fat, kc[2], "var(--z5)", e.style === "balanced" ? `${m.sex === "F" ? 30 : 25}% · 최소 ${m.sex === "F" ? 0.8 : 0.6}g/kg` : "남은 열량 (주 에너지원)"]].map(([n, g, k, c, why]) => (
            <div key={n} className="macro">
              <div className="row between"><b>{n}</b><span className="num"><b>{fmt(g)}</b>g · {Math.round((k / tot) * 100)}%</span></div>
              <Bar pct={k / tot} color={c} />
              <p className="small muted">{why} · 한 끼 {fmt(g / meals)}g</p>
            </div>))}
        </div>
        <Field label="하루 끼니 수"><Seg value={meals} options={[[3, "3끼"], [4, "4끼"], [5, "5끼"]]} onChange={(v) => up("meals", v)} small /></Field>
      </Card>

      <Fold sum={"균형식 · 키토제닉 · 카니보어"} title="식단 방식별 비율 비교" right={<Cite ids={DIET_STYLES[e.style].ref} />}>
        <p className="small muted">같은 목표 열량 {fmt(e.target)}kcal 기준입니다. 눌러서 이 회원의 식단 방식으로 지정할 수 있습니다.</p>
        <div className="dstyles">
          {Object.entries(DIET_STYLES).map(([k, st]) => {
            const x = e.styles[k], kk = [x.carb * 4, x.protein * 4, x.fat * 9], t = kk[0] + kk[1] + kk[2];
            return (
              <button key={k} className={"dstyle" + (k === e.style ? " on" : "")} onClick={() => up("dietStyle", k)} aria-pressed={k === e.style}>
                <div className="row between"><b>{st.name}</b><span className="small muted">{st.ratio}</span></div>
                <div className="stackbar">{kk.map((v, i) => <i key={i} style={{ width: `${(v / t) * 100}%`, background: ["var(--z3)", "var(--z4)", "var(--z5)"][i] }} />)}</div>
                <div className="row between small num mrat"><span>탄 {fmt(x.carb)}g · {Math.round((kk[0] / t) * 100)}%</span><span>단 {fmt(x.protein)}g · {Math.round((kk[1] / t) * 100)}%</span><span>지 {fmt(x.fat)}g · {Math.round((kk[2] / t) * 100)}%</span></div>
              </button>
            );
          })}
        </div>
        <p className="small" style={{ marginTop: 10 }}><b>{DIET_STYLES[e.style].name} 계산 방식</b> · {DIET_STYLES[e.style].how}</p>
        <p className="small muted">추천 식품: {DIET_STYLES[e.style].foods}</p>
        {DIET_STYLES[e.style].cautions && <ul className="list small" style={{ marginTop: 8 }}>{DIET_STYLES[e.style].cautions.map((c, i) => <li key={i}>{tx(c)}</li>)}</ul>}
      </Fold>

      <Fold sum={"섭취량과 감량 속도 확인"} title={m.sex === "M" ? "남성 맞춤 체크" : m.sex === "F" ? "여성 맞춤 체크" : "맞춤 체크 (성별을 입력하면 더 정확해요)"}>
        <ul className="list">
          {m.sex === "F" && <li>지방 섭취를 체중 kg당 0.8g 이상, 총열량의 30% 수준으로 유지합니다. 지나친 저지방·저열량은 생리 주기와 골 건강에 영향을 줄 수 있습니다.</li>}
          {e.ea != null && <li className={e.ea < 30 ? "warn" : ""}>제지방 kg당 섭취 열량 {fmt(e.ea, 1)}kcal{tx(e.ea < 30 ? " · 운동 소비량을 빼면 에너지 가용성 30kcal/kg 미만 위험 구간입니다. 감량 폭을 줄이세요." : " (운동 소비량 제외 전 값, 30 미만이면 RED-S 위험)")}</li>}
          {e.floored && <li className="warn">계산된 목표가 기초대사량보다 낮아 BMR({fmt(e.bmr)}kcal)로 하한을 걸었습니다.</li>}
          {m.goal === "diet" && <li>감량 속도는 주당 체중의 0.5–1%가 근손실을 줄이는 범위입니다. 느린 감량(주 0.7%)이 제지방 유지에 유리했습니다.</li>}
          {(m.goal === "bulk" || m.goal === "lean") && <li>{m.goal === "bulk" ? "벌크업은 주당 체중의 0.25–0.5% 증가를 목표로 하고, 그 이상은 체지방 증가 비율이 커집니다." : "린매스업은 소폭 잉여(+5%)로 체지방 증가를 최소화하며 근육량을 늘립니다. 체중이 2주 이상 정체되면 100–150kcal 올립니다."}</li>}
          {body.cls && <li>현재 체지방률 「{body.cls}」 범위{(body.cls === "평균" || body.cls === "비만") && m.goal === "bulk" ? " · 벌크업 전에 감량 또는 린매스업을 먼저 고려하세요." : ""}</li>}
        </ul>
      </Fold>
    </div></div>
    </div>
  );
}

/* ───────── 회복 · 볼륨 ───────── */
function RecoveryTab({ d }) {
  const { recovery, weekly } = d;
  const fmtT = (dt) => `${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, "0")}시`;
  return (
    <div className="stack">
      <div className="pcols"><div className="pcol">
      <Card title="부위별 회복" right={<Cite ids={["acsm", "macdougall"]} />}>
        <p className="small muted">{tx("기본 회복 시간: 큰 근육(가슴·등·하체) 72h, 어깨 60h, 작은 근육(팔·종아리·복근) 48h. 해당 세션에서 8세트 이상이면 +12h, 실패 근접(RIR 0–1)이면 +12h.")}</p>
        <p className="small muted">같은 부위는 48시간 이상 쉬고 다시 운동하라는 ACSM 권고(성인 남녀 공통)에, 큰 근육일수록 더 오래 쉬도록 시간을 늘려 잡았어요. 운동을 막 시작했거나 근육통이 남아 있으면 하루 더 쉬어도 괜찮아요.</p>
        <RecoveryMap recovery={recovery} />
        <div className="rgrid">
          {Object.entries(MUSCLES).map(([k, mu]) => {
            const r = recovery[k]; const pct = r ? r.pct : 1; const st = pct >= 1 ? "ok" : pct >= 0.7 ? "mid" : "low";
            return (
              <div key={k} className={"rcell " + st}>
                <div className="row between"><b><Term k={"mu_" + k}>{mu.name}</Term></b><span className="num small">{pct100(pct)}%</span></div>
                <Bar pct={pct} color={st === "ok" ? "var(--ok-fill)" : st === "mid" ? "var(--z3)" : "var(--z5)"} />
                <p className="small muted rsub">{r ? (pct >= 1 ? <><span>준비됨</span><span>마지막 {r.last.slice(5).replace("-", "/")}</span></> : <><span>{fmtT(r.readyAt)} 이후</span><span>회복 {r.need}시간</span></>) : "최근 기록 없음"}</p>
              </div>
            );
          })}
        </div>
        <details className="mudesc" id="mu-desc"><summary>부위 이름이 낯설다면 · 어디에 있는 근육인지 보기</summary>
          <ul className="list small">{Object.keys(MUSCLES).map((k) => <li key={k}><b>{TERMS["mu_" + k].t}</b> {TERMS["mu_" + k].d}<TermWhy why={TERMS["mu_" + k].why} /></li>)}</ul>
        </details>
      </Card>

      </div><div className="pcol">
      <Fold sum={"주당 10~20세트 기준"} title="최근 7일 부위별 볼륨" right={<Cite ids={["schoenVol", "schoenFreq"]} />}>
        <p className="small muted">{tx("주당 10세트 이상에서 근비대가 더 컸고, 같은 볼륨이면 주 2회 이상 나눠 하는 편이 유리했습니다. 보조근은 0.5세트로 계산합니다.")}</p>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>부위</th><th>세트</th><th style={{ width: "40%" }}>10–20세트 기준</th><th>빈도</th></tr></thead>
          <tbody>{Object.entries(weekly).map(([k, v]) => {
            const st = v.sets < 10 ? "low" : v.sets > 20 ? "high" : "ok";
            return <tr key={k}><td><Term k={"mu_" + k}>{MUSCLES[k].name}</Term></td><td className="num"><b>{fmt(v.sets, 1)}</b></td><td><Bar pct={v.sets / 20} color={st === "ok" ? "var(--ok-fill)" : st === "low" ? "var(--z3)" : "var(--z5)"} /></td><td className={v.days.size < 2 ? "muted" : ""}>{v.days.size}회</td></tr>;
          })}</tbody>
        </table></div>
      </Fold>

      <Fold sum={"근력 · 근비대 · 근지구력"} title="세트 간 휴식 가이드" right={<Cite ids={["schoenRest", "acsm"]} />}>
        <div className="tbl-wrap"><table className="tbl rest" id="rest-guide">
          <thead><tr><th>목적</th><th>강도</th><th>휴식</th></tr></thead>
          <tbody>
            <tr><td><span className="band s1">근력</span></td><td>1–5RM<small>85% 이상</small></td><td><b>3–5분</b></td></tr>
            <tr><td><span className="band s2">근비대</span></td><td>6–12RM<small>67–85%</small></td><td><b>2–3분</b><small><Term k="joint">다관절</Term></small><b>1–2분</b><small><Term k="joint">단관절</Term></small></td></tr>
            <tr><td><span className="band s3">근지구력</span></td><td>13–20RM+<small>67% 이하</small></td><td><b>30–90초</b></td></tr>
          </tbody>
        </table></div>
        <p className="small muted" style={{ marginTop: 8 }}>근력운동을 꾸준히 해 온 젊은 남성 21명을 8주 동안 비교한 연구에서, 세트 사이 3분 휴식이 1분 휴식보다 근력·근비대 모두 더 크게 늘었어요.</p>
        <p className="small muted">여성이나 운동을 막 시작한 사람만 따로 본 연구는 아니지만, ACSM 가이드라인은 성별과 관계없이 무거운 다관절 운동은 2–3분 이상, 초보자의 가벼운 운동이나 단관절 운동은 1–2분 휴식을 권해요. 숨이 고르고 다음 세트를 같은 자세로 할 수 있을 때가 기준이에요.</p>
      </Fold>
    </div></div>
    </div>
  );
}

/* 회복 신체도: 부위 색 = 회복 상태. 누르면 그 부위 이름·위치·회복 */
const recCol = (pct) => (pct >= 1 ? "var(--ok-fill)" : pct >= 0.7 ? "var(--z3)" : "var(--z5)");
function RecoveryMap({ recovery }) {
  const [pick, setPick] = useState(null);
  const fill = Object.fromEntries(Object.keys(MUSCLES).map((k) => [k, recCol(recovery[k] ? recovery[k].pct : 1)]));
  const r = pick && recovery[pick], t = pick && TERMS["mu_" + pick];
  return <div className="recmap" id="rec-map">
    <BodyMap fill={fill} on={pick} onPick={(k) => setPick(pick === k ? null : k)} />
    <p className="small muted recmap-leg"><i style={{ background: "var(--ok-fill)" }} />준비됨 <i style={{ background: "var(--z3)" }} />거의 회복 <i style={{ background: "var(--z5)" }} />회복 중 · 부위를 누르면 설명</p>
    {pick && <div className="recmap-pick" id="rec-pick"><b>{t.t}</b> <span className="num">{Math.round((r ? r.pct : 1) * 100)}%</span><p className="small">{t.d}</p><TermWhy why={t.why} /></div>}
  </div>;
}

/* ───────── 근거 · 구조 시트 ───────── */
function Sheet({ ids, onClose }) {
  useBack(onClose);
  const { srv } = useStore();
  const dev = !!(srv && srv.master); // 데이터 구조는 마스터(개발·관리)만
  const [view, setView] = useState(ids || !dev ? "refs" : "arch");
  const list = ids || Object.keys(REFS);
  return (
    <div className="sheet" role="dialog" aria-modal="true">
      <div className="sheet-h">{dev ? <Seg value={view} options={[["refs", ids ? "이 계산의 근거" : "전체 근거"], ["arch", "데이터 구조"]]} onChange={setView} small /> : <b>{ids ? "이 계산의 근거 문헌" : "근거 문헌"}</b>}<button className="btn ghost small" onClick={onClose}>닫기</button></div>
      <div className="sheet-b">
        {!dev || view === "refs" ? <>{!dev && <p className="small muted" style={{ marginBottom: 10 }}>앱의 계산이 어떤 연구·가이드라인을 따랐는지 보여 주는 목록이에요. 읽지 않아도 앱을 쓰는 데 문제없어요.</p>}<ol className="refs">{list.map((k) => <li key={k}>{REFS[k]}</li>)}</ol></> : <Arch />}
      </div>
    </div>
  );
}
function Arch() {
  return (
    <div className="stack">
      <p className="small">모든 데이터는 아래 세 테이블에만 저장되고, 화면에 보이는 값은 모두 여기서 계산됩니다. 같은 값을 두 탭에서 따로 입력하는 일이 없습니다.</p>
      <pre className="code">{`Member      id, name, sex, birth, phone, goal,
            restingHR, hrFormula, zoneMethod,
            activityMode, activityManual, meals, memo
Measurement id, memberId, date, heightCm, weightKg,
            smmKg, bodyFatPct          (인바디 1회 = 1행)
Session     id, memberId, date, time, trainerIds[], note
            entries[]  strength: exId | name+muscle, sets[{w, r, rir}]
                       cardio:   mode, minutes, avgHR
                       media[]:  사진·영상 파일 경로`}</pre>
      <div className="flow">
        <div><b>회원 정보</b><span>나이·성별·목적·안정시 심박</span></div>
        <div><b>인바디</b><span>키·체중·골격근·체지방</span></div>
        <div><b>운동 일지</b><span>세트·RIR·유산소 심박</span></div>
      </div>
      <ul className="list small">
        <li><b>영양</b> ← 성별·나이(회원) + 최신 인바디 + 최근 14일 운동 빈도(일지)</li>
        <li><b>심박 존</b> ← 나이·안정시 심박(회원). 일지의 유산소 평균 심박을 이 존으로 자동 분류</li>
        <li><b>1RM 계산기</b> ← 일지의 종목별 최고 세트(반복+RIR)</li>
        <li><b>회복</b> ← 일지의 마지막 부위별 세트 수·RIR·시각 (직접 입력한 운동은 고른 부위로)</li>
        <li><b>캘린더 · 운동 복기</b> ← 같은 운동 세션을 날짜별·종목별로 다시 보여줌 (따로 저장하지 않음)</li>
        <li><b>목적</b>은 회원 정보 한 곳에 저장. 영양 탭과 심박 템플릿이 같은 값을 읽고 수정합니다</li>
      </ul>
      <p className="small muted">서버(Supabase/Postgres)에는 회원·측정·운동 기록 표와 로그인 계정 profiles(마스터·강사·회원), 회원↔강사 연결(member_trainers), 수업 패키지(packages), 일정(schedules), 회원 요청(requests), 과제(assignments), 알림(notifications), 사진·영상 저장소가 있습니다. 강사는 연결된 회원만, 회원은 자기 기록과 연결된 강사의 일정·과제만 보고, 마스터는 전체를 봅니다. 세션 소진·남은 세션·과제 도장 같은 계산값은 서버에 저장하지 않고 일정에서 바로 계산합니다.</p>
    </div>
  );
}

/* ═════════ TEMPT PT: 일정 · 수업 패키지 · 요청 · 과제 · 강사 · 알림 ═════════ */
const SCH_KIND = { lesson: "수업", bonus: "보강" };
const DAY_START = 5, DAY_END = 24; // 05시 ~ 00시
const WD_MON = ["월", "화", "수", "목", "금", "토", "일"];
const pad2 = (n) => String(n).padStart(2, "0");
const hm = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const dayOf = (d) => iso(d);
const atOf = (date, time) => new Date(`${date}T${time}:00`);
const addDays = (date, n) => { const x = new Date(date + "T00:00"); x.setDate(x.getDate() + n); return iso(x); };
const mondayOf = (date) => { const x = new Date(date + "T00:00"); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return iso(x); };
const wkEnd = (date) => { const k = new Date(date + "T00:00").getDay(); return k === 0 ? " sun" : k === 6 ? " sat" : ""; };
const mdText = (date) => `${+date.slice(5, 7)}.${+date.slice(8)}`;
const wdOf = (date) => WD[new Date(date + "T00:00").getDay()];
const schEnd = (s) => new Date(s.at.getTime() + s.minutes * 6e4);
// 상태: 예정 / 완료(시간 지남) / 노쇼 / 취소
const schState = (s, now = new Date()) => (s.status === "canceled" ? "canceled" : s.status === "noshow" ? "noshow" : schEnd(s) <= now ? "done" : "planned");
const STATE_NAME = { planned: "예정", done: "완료", noshow: "노쇼", canceled: "취소" };
// 30분 단위 시간 (05:00 ~ 23:30), 10분 단위 시간 (05:00 ~ 23:50)
const SLOTS30 = Array.from({ length: (DAY_END - DAY_START) * 2 }, (_, i) => `${pad2(DAY_START + (i >> 1))}:${i % 2 ? "30" : "00"}`);
const SLOTS10 = Array.from({ length: (DAY_END - DAY_START) * 6 }, (_, i) => `${pad2(DAY_START + Math.floor(i / 6))}:${pad2((i % 6) * 10)}`);
const MINUTES = Array.from({ length: 18 }, (_, i) => (i + 1) * 10);
const DEF_MIN = 50;
const shortName = (n) => { const t = (n || "").trim(); return /^[가-힣]{3,4}$/.test(t) ? t.slice(1) : t.slice(0, 3); };
// 월간 칸용 두 글자 이름 (김민수 → 민수, Alex → Al)
const tinyName = (n) => { const t = (n || "").trim(); return /^[가-힣]{3,}$/.test(t) ? t.slice(-2) : t.slice(0, 2); };
const memberName = (db, id) => db.members.find((m) => m.id === id)?.name || "회원";
// 탭 사이 명령: 받는 탭이 아직 안 떴으면 떴을 때 꺼내 씀
const tabCmd = (ev, detail) => { window["__" + ev] = detail; window.dispatchEvent(new CustomEvent(ev, { detail })); };
function useTabCmd(ev, fn) {
  useEffect(() => {
    const f = (e) => { window["__" + ev] = null; fn(e.detail || {}); };
    window.addEventListener(ev, f);
    const p = window["__" + ev]; if (p) { window["__" + ev] = null; fn(p); }
    return () => window.removeEventListener(ev, f);
  }, []);
}
const runSrv = async (srv, fn) => { await srv.flush(); const r = await fn(); if (r && r.error) { alertMsg(errMsg(r.error)); return null; } await srv.reload(); return r ? r.data ?? true : true; };

// 수업 패키지 계산 (저장하지 않음): 소진 = 취소되지 않은 수업 중 끝난 것, 예정 = 아직 안 끝난 것.
// 횟수제(count)만 남은 횟수가 있음. 기간제(period)는 수업 예약에 쓰면 제한 없이 잡고, 대여권(rental)은 수업에 안 씀. live = 지금 쓸 수 있음
const isCount = (p) => p.kind === "count", isRental = (p) => p.kind === "rental";
const leftText = (n) => (n === Infinity ? "제한 없음" : Math.max(0, n));
function pkgStats(db, p, now = new Date()) {
  const ls = (db.schedules || []).filter((s) => s.packageId === p.id && s.kind === "lesson" && s.status !== "canceled");
  const used = ls.filter((s) => schEnd(s) <= now).length, future = ls.length - used;
  const expired = todayISO() > p.expiresOn;
  const remain = isCount(p) ? Math.max(0, p.total - used) : 0;
  return { ...p, used, future, remain, live: !expired && (!isCount(p) || remain > 0), canBook: isCount(p) ? p.total - used - future : p.bookable && !expired ? Infinity : 0, expired, daysLeft: Math.round((new Date(p.expiresOn + "T00:00") - new Date(todayISO() + "T00:00")) / 864e5) };
}
// 이 강사가 이 회원을 맡는 센터들. 같은 센터 강사라면 누가 수업해도 같은 상품에서 세션이 빠짐 (서버 teach_in·pick_package와 같은 규칙)
function teachCenters(db, tid, mid) {
  const m = db.members.find((x) => x.id === mid) || {}, own = m.centers || [];
  return [...((PEOPLE[tid] || {}).centers || []), ...(m.links || []).filter((l) => l.t === tid).map((l) => l.c)].filter((c) => c && own.includes(c));
}
// 상품 묶음의 합계. first: 이 강사가 판 상품을 먼저 씀
function poolStats(db, packs, loose, first) {
  const pk = [...packs].sort((a, b) => (a.startsOn + a.createdAt).localeCompare(b.startsOn + b.createdAt)).map((p) => pkgStats(db, p));
  const live = pk.filter((p) => isCount(p) && (!p.expired || p.future > 0));
  const sum = (k, L = live) => L.reduce((a, p) => a + p[k], 0);
  const open = pk.filter((p) => !p.expired && p.canBook > 0);
  const cur = open.find((p) => isCount(p) && p.trainerId === first) || open.find(isCount) || open[0] || pk[pk.length - 1] || null;
  return { list: pk, cur, total: sum("total"), used: sum("used"), future: sum("future"), remain: sum("remain"), canBook: open.some((p) => !isCount(p)) ? Infinity : sum("canBook") - loose, loose, expiresOn: cur ? cur.expiresOn : null, expired: cur ? cur.expired : false };
}
const looseOf = (db, mid, fits) => (db.schedules || []).filter((s) => s.memberId === mid && s.kind === "lesson" && s.status !== "canceled" && !s.packageId && fits(s.trainerId)).length;
// 이 강사와 이어진 이 회원의 상품 (판 강사이거나 같은 센터)
const pairPacks = (db, tid, mid, cs = teachCenters(db, tid, mid)) => (db.packages || []).filter((p) => p.memberId === mid && (p.trainerId === tid || cs.includes(p.centerId)));
const forLesson = (p) => isCount(p) || p.bookable; // 수업에 쓸 수 있는 상품 (서버 pkg_fits와 같음)
// 이 강사의 수업에서 쓸 수 있는 이 회원의 상품
function pairStats(db, tid, mid) {
  const cs = teachCenters(db, tid, mid);
  return poolStats(db, pairPacks(db, tid, mid, cs).filter(forLesson),
    looseOf(db, mid, (t) => t === tid || teachCenters(db, t, mid).some((c) => cs.includes(c))), tid);
}
// 재등록 예상 (저장하지 않음, 2026-11-29): 남은 세션 · 소진 속도 · 예상 소진일 → 재등록 달
const PACE_DAYS = 28;
const dayDiff = (a, b) => Math.round((new Date(b + "T00:00") - new Date(a + "T00:00")) / 864e5);
const monthEnd = (date) => { const x = new Date(date.slice(0, 7) + "-01T00:00"); x.setMonth(x.getMonth() + 1); x.setDate(0); return iso(x); };
function renewalOf(db, tid, mid, now = new Date()) {
  const today = iso(now);
  const st = pairStats(db, tid, mid), cl = st.list.filter(isCount), pl = pairPacks(db, tid, mid).filter((p) => p.kind === "period").map((p) => pkgStats(db, p));
  if (!cl.length && !pl.length) return { mid, state: "none", bucket: "none" };
  const live = cl.filter((p) => p.live), lp = pl.filter((p) => p.live);
  if (!live.length && (lp.length || !cl.length)) { // 기간제만 쓰는 회원: 종료일로 재등록 달을 정함
    const p = (lp.length ? lp : pl).reduce((a, x) => (x.expiresOn > a.expiresOn ? x : a)), due = p.live ? p.expiresOn : today, end = monthEnd(today);
    return { mid, period: p, state: p.live ? "live" : "expired", used: p.used, deadline: p.expiresOn, due, future: p.future, bucket: !p.live ? "now" : due <= end ? "this" : due <= monthEnd(addDays(end, 1)) ? "next" : "later" };
  }
  const base = live.length ? live : [cl[cl.length - 1]];
  const total = base.reduce((a, p) => a + p.total, 0), used = base.reduce((a, p) => a + p.used, 0), remain = base.reduce((a, p) => a + p.remain, 0);
  const ids = new Set(base.map((p) => p.id)), every = new Set(cl.map((p) => p.id));
  const lessons = (db.schedules || []).filter((s) => (s.trainerId === tid || every.has(s.packageId)) && s.memberId === mid && s.kind === "lesson" && s.status !== "canceled");
  // 최근 4주 끝난 수업 수 (시작한 지 4주가 안 됐으면 시작일부터, 최소 7일)
  const first = lessons.filter((s) => ids.has(s.packageId)).reduce((a, s) => (dayOf(s.at) < a ? dayOf(s.at) : a), base.reduce((a, p) => (p.startsOn < a ? p.startsOn : a), today));
  const from = addDays(today, -PACE_DAYS) > first ? addDays(today, -PACE_DAYS) : first;
  const span = Math.max(7, dayDiff(from, today));
  const done = lessons.filter((s) => schEnd(s) <= now && dayOf(s.at) >= from).length;
  const perDays = (st.cur && isCount(st.cur) ? st.cur : base[0]).perDays || 7;
  const pace = (done / span) * 7, plan = 7 / perDays;
  const paceTag = !done ? "none" : pace >= plan * 1.15 ? "fast" : pace <= plan * 0.85 ? "slow" : "ok";
  const deadline = base.reduce((a, p) => (p.expiresOn > a ? p.expiresOn : a), base[0].expiresOn);
  const out = { mid, total, used, remain, pct: total ? used / total : 0, pace, plan, paceTag, deadline, future: 0 };
  if (!live.length) return { ...out, state: cl[cl.length - 1].remain > 0 ? "expired" : "done", bucket: "now", due: today };
  // 예상 소진일: 잡아 둔 수업으로 채우고, 모자라면 마지막 수업 뒤로 속도대로
  const fut = lessons.filter((s) => schEnd(s) > now && ids.has(s.packageId)).sort((a, b) => a.at - b.at);
  out.future = Math.min(fut.length, remain);
  let finish;
  if (fut.length >= remain) finish = dayOf(fut[remain - 1].at);
  else {
    const from2 = fut.length ? dayOf(fut[fut.length - 1].at) : today;
    const perDay = done ? done / span : 1 / perDays;
    finish = addDays(from2, Math.ceil((remain - fut.length) / perDay));
  }
  const due = finish < deadline ? finish : deadline;
  const leftAtDeadline = finish > deadline ? Math.max(1, Math.round(remain - fut.filter((s) => dayOf(s.at) <= deadline).length - Math.max(0, dayDiff(fut.length ? dayOf(fut[fut.length - 1].at) : today, deadline)) * (done ? done / span : 1 / perDays))) : 0;
  const end1 = monthEnd(today), end2 = monthEnd(addDays(end1, 1));
  const bucket = due <= end1 ? "this" : due <= end2 ? "next" : "later";
  return { ...out, state: "live", finish, due, bucket, leftAtDeadline };
}
function useRenewals() {
  const { db, srv } = useStore();
  return useMemo(() => {
    const tid = srv.user.id;
    // 마스터: 보고 있는 센터 전체. 담당 강사가 있거나 상품이 있는 회원 (상품은 같은 센터면 누가 수업해도 함께 셈)
    if (srv.master) return db.members.filter((m) => !m.mine && isMyMember(srv, m)).map((m) => {
      const pk = (db.packages || []).filter((p) => p.memberId === m.id).sort((a, b) => b.startsOn.localeCompare(a.startsOn))[0], t = pk ? pk.trainerId : (m.trainerIds || [])[0];
      return t && { m, ...renewalOf(db, t, m.id) };
    }).filter(Boolean);
    // 관리자는 담당이 아니어도 직접 상품을 판매한 회원까지
    return db.members.filter((m) => !m.mine && ((m.trainerIds || []).includes(tid) || (isMyMember(srv, m) && (db.packages || []).some((p) => p.trainerId === tid && p.memberId === m.id)))).map((m) => ({ m, ...renewalOf(db, tid, m.id) }));
  }, [db.members, db.packages, db.schedules, srv.master, srv.act]);
}
const RB_NAME = { now: "지금 필요", this: "이번 달", next: "다음 달", later: "여유", none: "수업 없음" };
const PACE_TAG = { fast: "빠름", ok: "알맞음", slow: "느림", none: "최근 수업 없음" };
const wk = (x) => fmt(x, Math.abs(x - Math.round(x)) < 0.05 ? 0 : 1);
const dueRank = (r) => (r.bucket === "none" ? "9" : r.bucket === "now" ? "0" : "1" + r.due);
// 강사 홈: 재등록 예정 요약 (누르면 소진률 화면)
function RenewHomeCard({ go }) {
  const list = useRenewals();
  if (!list.some((r) => r.bucket !== "none")) return null;
  const n = (b) => list.filter((r) => r.bucket === b).length;
  return (
    <Card title="재등록 예정" onClick={() => go("usage")} right={<span className="muted small">소진률 보기 ›</span>}>
      <div className="kv3" id="renew-home">
        <div><b>{n("this")}<small>명</small></b><span>이번 달</span></div>
        <div><b>{n("next")}<small>명</small></b><span>다음 달</span></div>
        <div><b>{n("now")}<small>명</small></b><span>지금 필요</span></div>
      </div>
    </Card>
  );
}
// 강사 전용: 회원별 소진률 · 소진 속도 · 남은 세션 · 재등록 예정
function UsageTab() {
  const { openMember } = useStore();
  const list = useRenewals();
  const [f, setF] = useState("all");
  const n = (b) => list.filter((r) => r.bucket === b).length;
  const find = useListSearch(list.map((r) => r.m), "usage-q"), hit = new Set(find.shown.map((m) => m.id));
  const shown = list.filter((r) => hit.has(r.mid) && (f === "all" || r.bucket === f)).sort((a, b) => dueRank(a).localeCompare(dueRank(b)) || (a.m.name || "").localeCompare(b.m.name || "", "ko"));
  const tile = (b, label) => <button type="button" className={"utile" + (f === b ? " on" : "")} data-f={b} aria-pressed={f === b} onClick={() => setF(f === b ? "all" : b)}><b>{n(b)}<small>명</small></b><span>{label}</span></button>;
  return (
    <Card title={`회원 소진률 · ${list.length}명`} right={<Term k="renew">재등록 예정</Term>}>
      {find.box}
      <p className="small muted ulabel">재등록 예정 인원</p>
      <div className="kv3 utiles" id="usage-tiles">{tile("this", "이번 달")}{tile("next", "다음 달")}{tile("now", "지금 필요")}</div>
      <p className="small muted" id="usage-filter">{f === "all" ? <>숫자를 누르면 그 회원만 보여요. 계산 방법: <Term k="usage">소진률</Term> · <Term k="pace">소진 속도</Term> · <Term k="finish">예상 소진일</Term></> : <>{RB_NAME[f]} {n(f)}명만 보는 중 · <button type="button" className="linkbtn" id="usage-all" onClick={() => setF("all")}>전체 보기</button></>}</p>
      {!list.length && <p className="small muted">아직 연결된 회원이 없어요.</p>}
      {find.none || (list.length > 0 && !shown.length && <p className="small muted">해당하는 회원이 없어요.</p>)}
      <ul className="ulist" id="usage-list">{shown.map((r) => (
        <li key={r.mid} data-member={r.m.name} data-bucket={r.bucket}>
          <button type="button" className="urow" onClick={() => openMember(r.mid)} aria-label={(r.m.name || "회원") + " 회원 화면 열기"}>
            <span className="uhead"><b className="uname">{r.m.name || "(이름 없음)"}</b><span className="pill">{GOALS[r.m.goal]?.name || "목표 없음"}</span><span className={"pill ub-" + r.bucket}>{RB_NAME[r.bucket]}</span></span>
            {r.bucket === "none" ? <span className="ufacts small muted"><span className="nw">판매한 상품이 없어요</span><span className="nw">‘상품 판매’에서 넣을 수 있어요</span></span> : r.period ? <span className="ufacts small" data-k="period"><span className="nw"><b className="gold">{r.period.productName}</b> 기간제</span><span className="nw">{r.state === "live" ? `${r.period.daysLeft}일 남음 · ${mdText(r.deadline)}까지` : `기한 ${mdText(r.deadline)} 지남`}</span><span className="nw muted">이용 {r.used}회</span></span> : <>
              <Bar pct={r.pct} />
              <span className="ufacts small"><span className="nw" data-k="used">소진 {r.used}/{r.total}회 ({Math.round(r.pct * 100)}%)</span><span className="nw" data-k="remain">남은 세션 <b className="gold">{r.remain}</b>회{r.future ? ` (잡은 수업 ${r.future})` : ""}</span></span>
              <span className="ufacts small muted"><span className="nw" data-k="pace">속도 주 {wk(r.pace)}회 · 계획 주 {wk(r.plan)}회</span><span className={"nw up-" + r.paceTag}>{PACE_TAG[r.paceTag]}</span></span>
              <span className="ufacts small muted">{r.state === "live" ? <><span className="nw" data-k="finish">예상 소진 {mdText(r.finish)} ({wdOf(r.finish)})</span><span className="nw">기한 {mdText(r.deadline)}</span></>
                : <span className="nw" data-k="finish">{r.state === "done" ? "세션을 다 썼어요" : `기한 ${mdText(r.deadline)} 지남 · ${r.remain}회 남김`}</span>}</span>
              {r.leftAtDeadline > 0 && <span className="small warn ublock">기한 {mdText(r.deadline)}까지 {r.leftAtDeadline}회 남을 예정</span>}
            </>}
          </button>
        </li>))}
      </ul>
    </Card>
  );
}

// 과제 도장: 기한 안 제출 / 기한 뒤 제출 / 기한이 지나도 안 함
function asStamp(a) {
  if (a.doneAt) return dayOf(a.doneAt) <= a.dueOn ? "ok" : "late";
  return todayISO() > a.dueOn ? "miss" : null;
}
const STAMP = { ok: "제출 완료", late: "지연 제출", miss: "미제출" };
function Stamp({ k, small }) { return k ? <span className={"stamp st-" + k + (small ? " sm" : "")} data-stamp={k}>{STAMP[k]}</span> : null; }

// 화면에서 쓰는 일정 목록 (강사: 내가 잡은 일정, 회원: 내 일정)
function useMySchedules() {
  const { db, srv } = useStore();
  const role = srv?.profile.role;
  return useMemo(() => {
    const mine = new Set(db.members.filter((m) => m.mine).map((m) => m.id));
    const sch = (db.schedules || []).filter((s) => (role === "member" ? mine.has(s.memberId) : s.trainerId === srv.user.id));
    const asg = (db.assignments || []).filter((a) => (role === "member" ? mine.has(a.memberId) : a.trainerId === srv.user.id));
    return { sch, asg, mine };
  }, [db.schedules, db.assignments, db.members, role]);
}
function countIn(sch, asg, from, to) {
  const inR = (date) => date >= from && date <= to;
  const live = sch.filter((s) => s.status !== "canceled" && inR(dayOf(s.at)));
  return { lesson: live.filter((s) => s.kind === "lesson").length, bonus: live.filter((s) => s.kind === "bonus").length, task: asg.filter((a) => inR(a.dueOn)).length };
}

/* ───────── 일정 탭 ───────── */
// 일정 첫 화면과 일간·주간·월간 순서. 계정(user_metadata.cal)에 저장해 다른 기기에서도 같음
const CAL_VIEWS = { day: "일간", week: "주간", month: "월간" };
const CAL_DEF = { first: "last", order: ["month", "week", "day"] }; // last = 마지막에 본 화면
const calSaved = {}; // 저장이 끝나기 전에 탭을 옮겨도 방금 고른 값이 보이게
function calPref(user) {
  const c = calSaved[user.id] || (user.user_metadata || {}).cal || {};
  const order = Array.isArray(c.order) ? [...new Set(c.order)].filter((v) => CAL_VIEWS[v]) : [];
  return { first: CAL_VIEWS[c.first] ? c.first : "last", order: order.length === 3 ? order : CAL_DEF.order };
}
function calFirst(user) {
  const { first } = calPref(user);
  if (first !== "last") return first;
  const v = lsGet(KEY + ".calview"); return CAL_VIEWS[v] ? v : window.innerWidth >= 1024 ? "week" : "day";
}
function CalSettings({ pref, onChange, err }) {
  const { first, order } = pref;
  const move = (i, n) => { const o = [...order]; [o[i], o[i + n]] = [o[i + n], o[i]]; onChange({ first, order: o }); };
  return (
    <div className="calset" id="cal-set">
      <div className="calset-b"><b className="small">일정을 열 때 먼저 볼 화면</b>
        <div className="chips" id="cal-first" role="radiogroup" aria-label="일정을 열 때 먼저 볼 화면">
          {[...order, "last"].map((v) => <button key={v} type="button" role="radio" aria-checked={first === v} data-v={v} className={"chip tog" + (first === v ? " on" : "")} onClick={() => onChange({ first: v, order })}>{CAL_VIEWS[v] || "마지막에 본 화면"}</button>)}
        </div></div>
      <div className="calset-b"><b className="small">위쪽 버튼 순서</b>
        <ol id="cal-order">{order.map((v, i) => (
          <li key={v} data-v={v}><span>{i + 1}. {CAL_VIEWS[v]}</span>
            <span className="row nowrap">
              <button type="button" className="btn ghost small" aria-label={CAL_VIEWS[v] + " 앞으로"} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="btn ghost small" aria-label={CAL_VIEWS[v] + " 뒤로"} disabled={i === 2} onClick={() => move(i, 1)}>↓</button>
            </span></li>))}
        </ol></div>
      {err ? <p className="small errtxt" id="cal-set-err">{err}</p> : <p className="small muted">바꾸면 바로 저장되고, 같은 계정으로 로그인한 다른 기기에도 적용돼요.</p>}
    </div>
  );
}
/* 캘린더 필터: 위쪽 탭(전체·수업·보강·과제 중 하나)과 강사별보기(담당 강사 여럿). 끈 항목만 이 기기에 저장해서 새로 등록된 강사는 처음부터 보임 */
const CAL_KINDS = [["lesson", "수업"], ["bonus", "보강"], ["task", "과제"]];
// 담당에 나올 강사. 센터 관리자·마스터: 센터에 등록된 강사 모두, 회원: 내 일정을 잡은 강사들, 강사: 내 일정만 보므로 없음
function useCalTrainers(own) {
  const { db, srv } = useStore();
  return useMemo(() => {
    const me = srv.user.id;
    let ids = [];
    if (srv.profile.role === "member") ids = [...own.sch, ...own.asg].map((x) => x.trainerId);
    else if (srv.master || srv.centerStaff.some((p) => p.id === me && p.role === "admin")) ids = [...srv.centerStaff.map((p) => p.id), ...(own.sch.length || own.asg.length ? [me] : [])];
    const at = (id) => { const i = srv.centerStaff.findIndex((s) => s.id === id); return i < 0 ? 1e9 : i; };
    return [...new Set(ids.filter(Boolean))].map((id) => ({ id, name: staffNames(srv.centerStaff, [id]), me: id === me }))
      .sort((a, b) => b.me - a.me || at(a.id) - at(b.id) || a.name.localeCompare(b.name, "ko"));
  }, [own, db.schedules, db.assignments, srv.centerStaff, srv.master, srv.profile.role]);
}
function useCalFilter() {
  const { db, srv } = useStore();
  const own = useMySchedules();
  const trainers = useCalTrainers(own);
  const key = KEY + ".calfilter." + srv.user.id;
  const [off, setOff] = useState(() => { try { const v = JSON.parse(lsGet(key)); return Array.isArray(v) ? v : []; } catch (e) { return []; } });
  const kinds = CAL_KINDS.map(([v]) => v), seen = kinds.filter((v) => !off.includes(v)), kind = seen.length === 1 ? seen[0] : "all"; // 예전에 체크박스로 둘만 켜 둔 값은 전체로
  const change = (ids, on) => { const v = [...off.filter((x) => !ids.includes(x)), ...(on ? [] : ids)]; setOff(v); lsSet(key, v.length ? JSON.stringify(v) : null); };
  const setKind = (k) => { const v = [...off.filter((x) => !kinds.includes(x)), ...(k === "all" ? [] : kinds.filter((x) => x !== k))]; setOff(v); lsSet(key, v.length ? JSON.stringify(v) : null); };
  const byTrainer = trainers.length > 1; // 고를 강사가 한 명뿐이면 담당 줄이 필요 없음
  const all = useMemo(() => {
    const ids = new Set(trainers.map((t) => t.id)), all = byTrainer && srv.profile.role !== "member";
    const pick = (list, mineOnly) => (all ? list.filter((x) => ids.has(x.trainerId)) : mineOnly).filter((x) => !byTrainer || !off.includes(x.trainerId));
    return { sch: pick(db.schedules || [], own.sch), asg: pick(db.assignments || [], own.asg) };
  }, [db.schedules, db.assignments, own, trainers, off]);
  const sch = useMemo(() => (kind === "all" ? all.sch : all.sch.filter((s) => s.kind === kind)), [all, kind]);
  const asg = kind === "all" || kind === "task" ? all.asg : [];
  return { own, all, sch, asg, kind, setKind, off, change, trainers: byTrainer ? trainers : [] };
}
function CalTrainers({ off, change, trainers }) {
  const find = useListSearch(trainers, "cal-f-q", { ph: "강사 이름 검색", min: 6 }); // 강사가 적을 때는 한눈에 보여 검색창 없이
  const ids = trainers.map((t) => t.id), all = ids.every((v) => !off.includes(v));
  return (
    <div className="calfilter" id="cal-f-trainer" role="group" aria-label="강사별보기">
      {find.box}
      <div className="calf-opts">
        <label className="check small"><input type="checkbox" data-f="all" checked={all} onChange={() => change(ids, !all)} />전체보기</label>
        {find.shown.map((t) => <label key={t.id} className="check small"><input type="checkbox" data-f={t.id} checked={!off.includes(t.id)} onChange={(e) => change([t.id], e.target.checked)} />{t.name + (t.me ? " (나)" : "")}</label>)}
      </div>
      {find.none}
    </div>
  );
}
// 큰 날짜 제목. 숫자(일)만 굵게
function CalTitle({ view, range }) {
  const [a, b] = range, y = (d) => +d.slice(0, 4), m = (d) => +d.slice(5, 7), day = (d) => <b>{+d.slice(8)}일</b>;
  if (view === "month") return <>{y(a)}년 <b>{m(a)}월</b></>;
  if (view === "day") return <>{y(a)}년 {m(a)}월 {day(a)} {wdOf(a)}요일</>;
  return <><span className="nw">{y(a)}년 {m(a)}월 {day(a)}</span> ~ <span className="nw">{y(b) !== y(a) ? y(b) + "년 " : ""}{m(b)}월 {day(b)}</span></>;
}
/* 날짜 바로 가기: 날짜 → (월 누르기) 월 → (연도 누르기) 연도. 주간은 그 주 전체를 표시하고, 월간은 월만 고르면 됨 */
function DatePop({ date, view, range, onPick, onClose }) {
  const [mode, setMode] = useState(view === "month" ? "month" : "day"); // day | month | year
  const [y, setY] = useState(+date.slice(0, 4)), [m, setM] = useState(+date.slice(5, 7));
  const box = useRef(null);
  useBack(onClose);
  useEffect(() => {
    const out = (e) => { if (box.current && !box.current.contains(e.target) && !e.target.closest("#cal-jump")) onClose(); };
    const esc = (e) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", out); window.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); window.removeEventListener("keydown", esc); };
  }, []);
  const go = (n) => { const x = new Date(y, m - 1 + n, 1); setY(x.getFullYear()); setM(x.getMonth() + 1); };
  const ten = y - (y % 10), today = todayISO(), sy = +date.slice(0, 4), sm = +date.slice(5, 7);
  const first = mondayOf(`${y}-${pad2(m)}-01`), days = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  const [a, b] = view === "day" ? [date, date] : range;
  const pickMonth = (k) => { if (view === "month") onPick(`${y}-${pad2(k)}-01`); else { setM(k); setMode("day"); } };
  const nav = (id, label, d, fn) => <button type="button" className="dp-nav" data-nav={id} aria-label={label} onClick={fn}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></button>;
  const L1 = "M15 5l-7 7 7 7", R1 = "M9 5l7 7-7 7", L2 = "M12 5l-7 7 7 7M19 5l-7 7 7 7", R2 = "M12 5l7 7-7 7M5 5l7 7-7 7";
  const step = mode === "year" ? 10 : 1, unit = mode === "year" ? "10년" : "해";
  return (
    <div className="datepop" id="date-pop" ref={box} role="dialog" aria-label="날짜 바로 가기" data-mode={mode}>
      <div className="dp-h">
        {nav("y-", "이전 " + unit, L2, () => setY(y - step))}
        {mode === "day" && nav("m-", "이전 달로", L1, () => go(-1))}
        <span className="dp-t">
          {mode === "year" ? <b>{ten}년 - {ten + 9}년</b> : <button type="button" id="dp-year" onClick={() => setMode("year")}>{y}년</button>}
          {mode === "day" && <button type="button" id="dp-month" onClick={() => setMode("month")}>{m}월</button>}
        </span>
        {mode === "day" && nav("m+", "다음 달로", R1, () => go(1))}
        {nav("y+", "다음 " + unit, R2, () => setY(y + step))}
      </div>
      {mode === "day" && <div className="dp-days">
        {WD_MON.map((w) => <span key={w} className="dp-wd">{w}</span>)}
        {days.map((d) => { const inR = d >= a && d <= b && view !== "month", edge = inR && (d === a || d === b);
          return <button type="button" key={d} data-d={d} aria-label={`${+d.slice(5, 7)}월 ${+d.slice(8)}일`} aria-pressed={inR} aria-current={d === today ? "date" : undefined}
            className={(+d.slice(5, 7) !== m ? "out" : "") + (inR && a !== b ? " in" : "") + (d === a ? " a" : "") + (d === b ? " b" : "") + (edge ? " edge" : "") + (d === today ? " today" : "") + wkEnd(d)} onClick={() => onPick(d)}><i>{+d.slice(8)}</i></button>; })}
      </div>}
      {mode === "month" && <div className="dp-grid">{Array.from({ length: 12 }, (_, i) => i + 1).map((k) => <button type="button" key={k} data-m={k} className={y === sy && k === sm ? "on" : ""} onClick={() => pickMonth(k)}>{k}월</button>)}</div>}
      {mode === "year" && <div className="dp-grid">{Array.from({ length: 10 }, (_, i) => ten + i).map((k) => <button type="button" key={k} data-y={k} className={k === sy ? "on" : ""} onClick={() => { setY(k); setMode("month"); }}>{k}</button>)}</div>}
    </div>
  );
}
function ScheduleTab() {
  const { db, srv } = useStore();
  const role = srv.profile.role;
  const { own, all, sch, asg, kind, setKind, off, change, trainers } = useCalFilter();
  const wide = useWide();
  const mine = own.mine;
  const [view, setView] = useState(() => calFirst(srv.user));
  const [pref, setPref] = useState(() => calPref(srv.user));
  const [setting, setSetting] = useState(false), [prefErr, setPrefErr] = useState("");
  const savePref = async (p) => {
    const old = pref; calSaved[srv.user.id] = p; setPref(p); setPrefErr("");
    const { error } = await srv.sb.auth.updateUser({ data: { cal: p } });
    if (error && calSaved[srv.user.id] === p) { calSaved[srv.user.id] = old; setPref(old); setPrefErr("저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); }
  };
  const [date, setDate] = useState(todayISO());
  const [open, setOpen] = useState(null);   // 일정 상세 (id 또는 {new})
  const [quick, setQuick] = useState(null); // 빈 칸 터치 {date, time}, + 버튼은 {date, time, free}
  const [drop, setDrop] = useState(null);   // 끌어 놓은 일정 { s, date, time }
  const [jump, setJump] = useState(false);  // 날짜 바로 가기 창
  const [byT, setByT] = useState(false);    // 강사별보기 펼침
  const [bulk, setBulk] = useState(null);   // 일괄 잡기 {memberId}
  useEffect(() => { lsSet(KEY + ".calview", view); }, [view]);
  useTabCmd("tempt-cal", (x) => { if (x.date) setDate(x.date); if (x.view) setView(x.view); if (x.open) setOpen(x.open); if (x.bulk) setBulk(x.bulk); });
  const pending = (db.requests || []).filter((r) => r.status === "pending" && (role === "member" ? mine.has(r.memberId) : r.trainerId === srv.user.id));
  const range = view === "day" ? [date, date] : view === "week" ? [mondayOf(date), addDays(mondayOf(date), 6)] : [date.slice(0, 8) + "01", iso(new Date(+date.slice(0, 4), +date.slice(5, 7), 0))];
  const shift = (n) => setDate(view === "day" ? addDays(date, n) : view === "week" ? addDays(date, 7 * n) : iso(new Date(+date.slice(0, 4), +date.slice(5, 7) - 1 + n, 1)));
  const tap = (d, t) => setQuick({ date: d, time: t });
  if (bulk) return <BulkSchedule memberId={bulk.memberId} trainerId={bulk.trainerId} packageId={bulk.packageId} onClose={() => setBulk(null)} />;
  const isMem = role === "member";
  const c = countIn(all.sch, all.asg, range[0], range[1]);
  const someOff = trainers.some((t) => off.includes(t.id)), noT = trainers.length > 0 && trainers.every((t) => off.includes(t.id));
  // + 버튼: 보고 있는 기간에 오늘이 있으면 오늘 다음 정시, 아니면 그 기간 첫날 9시
  const plus = () => {
    const today = todayISO(), inR = today >= range[0] && today <= range[1], h = new Date().getHours() + 1;
    const d = inR ? today : isMem && range[0] < today ? today : range[0];
    setQuick({ date: d, time: d === today && h >= DAY_START && h < DAY_END ? `${pad2(h)}:00` : "09:00", free: true });
  };
  const myTs = db.members.find((m) => m.mine)?.trainerIds || [];
  const canAdd = isMem ? !myTs.length || myTs.some((t) => mayReq(srv, t)) : may(srv, "cal.add"), kinds = CAL_KINDS.filter(([k]) => k !== "task" || may(srv, "asg.view"));
  const goDay = (d) => { setDate(d); setView("day"); };
  return (
    <div className="stack">
      {pending.length > 0 && <RequestList list={pending} />}
      <Card tone="calcard">
        <div className="calhead">
          <h3 id="cal-title"><CalTitle view={view} range={range} /></h3>
          <button type="button" className={"caldrop" + (jump ? " on" : "")} id="cal-jump" aria-label="날짜 바로 가기" aria-haspopup="dialog" aria-expanded={jump} onClick={() => setJump(!jump)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
          {jump && <DatePop date={date} view={view} range={range} onPick={(d) => { setDate(d); setJump(false); }} onClose={() => setJump(false)} />}
          <button type="button" className={"calgear" + (setting ? " on" : "")} id="cal-gear" aria-label="달력 설정" aria-expanded={setting} onClick={() => { setSetting(!setting); setPrefErr(""); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></svg><span>달력 설정</span></button>
        </div>
        {setting && <CalSettings pref={pref} onChange={savePref} err={prefErr} />}
        <div className="calbar sched">
          <div className="calrow">
            <div className="caltabs" id="cal-tabs" role="tablist" aria-label="일정 종류">
              {[["all", "전체"], ...kinds].map(([v, l]) => <button key={v} type="button" role="tab" data-k={v} aria-selected={kind === v} className={kind === v ? "on" : ""} onClick={() => setKind(v)}>{l}{v !== "all" && <i>{c[v]}</i>}</button>)}
            </div>
            {trainers.length > 0 && <button type="button" className={"btn ghost small calby" + (byT || someOff ? " on" : "")} id="cal-by" aria-expanded={byT} onClick={() => setByT(!byT)}>강사별보기</button>}
          </div>
          <div className="calrow">
            <div className="row nowrap calnav">
              <button className="btn ghost small" aria-label="이전" onClick={() => shift(-1)}>‹</button>
              <button className="btn ghost small" id="cal-now" onClick={() => setDate(todayISO())}>{{ day: "오늘", week: "이번주", month: "이번달" }[view]}</button>
              <button className="btn ghost small" aria-label="다음" onClick={() => shift(1)}>›</button>
            </div>
            <Seg value={view} options={pref.order.map((v) => [v, CAL_VIEWS[v]])} onChange={setView} small />
          </div>
        </div>
        {byT && trainers.length > 0 && <CalTrainers off={off} change={change} trainers={trainers} />}
        {noT && <p className="small warn" id="cal-f-none">강사별보기에서 고른 강사가 없어 일정이 보이지 않아요.</p>}
        {view === "month" ? <MonthGrid ym={date.slice(0, 7)} sch={sch} asg={asg} onDay={goDay} />
          : <TimeGrid key={view} days={view === "day" ? [date] : Array.from({ length: 7 }, (_, i) => addDays(range[0], i))} sch={sch} own={own.sch} asg={asg} all={all} tasks={kind === "task"} onTap={canAdd ? tap : null} onOpen={setOpen} onDay={view === "week" ? goDay : null} onDrop={setDrop} />}
        <p className="small muted legend"><span className="lg k-lesson" />수업 <span className="lg k-bonus" />보강 {kinds.length > 2 && <><span className="lg k-task" />과제 기한 </>}<span className="lg k-noshow" />노쇼</p>
        <p className="small muted cal-hint" id="cal-hint">{kind === "task" && view !== "month" ? "과제를 누르면 과제 화면으로 가요" : !canAdd ? offText(isMem ? "수업 일정 요청" : "수업 추가") : isMem ? "빈 칸을 누르면 수업 일정을 요청해요" : view === "month" ? "날짜를 누르면 그날 일간으로 가요" : `빈 칸 위쪽은 정시, 아래쪽은 30분에 잡아요. 일정을 ${wide ? "" : "길게 눌러 "}끌면 시간을 바꾸거나 복사해요`}</p>
      </Card>
      {canAdd && <button type="button" className="calfab" id="cal-add" aria-label={isMem ? "수업 일정 요청하기" : "일정 추가"} onClick={plus}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>}
      {open && <ScheduleSheet id={open.id} draft={open.draft} onClose={() => setOpen(null)} />}
      {drop && <DropSheet {...drop} onClose={() => setDrop(null)} />}
      {quick && (isMem ? <RequestBook date={quick.date} time={quick.time} onClose={() => setQuick(null)} /> : <QuickAdd date={quick.date} time={quick.time} free={quick.free} onClose={() => setQuick(null)} onMore={(dft) => { setQuick(null); setOpen({ draft: dft }); }} onBulk={(memberId, trainerId, packageId) => { setQuick(null); setBulk({ memberId, trainerId, packageId }); }} />)}
    </div>
  );
}

/* 일간·주간: 왼쪽 시간 눈금 + 날짜 열. 칸 위쪽 반은 정시, 아래쪽 반은 30분 */
// 같은 시간에 강사가 여럿이면 강사별로 나란히 (own = 필터와 상관없는 내 일정, 빈 칸 판단용)
function lanesOf(list) {
  const out = {}; let group = [], end = 0;
  const close = () => { const g = group, ts = [...new Set(group.map((s) => s.trainerId))]; group.forEach((s) => { out[s.id] = { i: ts.indexOf(s.trainerId), n: ts.length, ts, group: g }; }); group = []; };
  [...list].sort((a, b) => a.at - b.at).forEach((s) => { if (group.length && +s.at >= end) { close(); end = 0; } group.push(s); end = Math.max(end, +schEnd(s)); });
  close();
  return out;
}
/* 일정 끌어 옮기기: 마우스는 바로, 터치는 길게 눌러(0.35초) 잡음. 놓을 자리는 30분 단위, 놓으면 onDrop({ s, date, time }) */
function useEventDrag(box, px, onDrop) {
  const [to, setTo] = useState(null); // 끄는 중 { s, date, time }
  const cur = useRef(null), moved = useRef(false), end = useRef(null);
  useEffect(() => { // 잡은 뒤에는 화면이 같이 스크롤되지 않게 (passive가 아니어야 막을 수 있음)
    const el = box.current, f = (e) => { if (cur.current && cur.current.on) e.preventDefault(); };
    el.addEventListener("touchmove", f, { passive: false });
    return () => { el.removeEventListener("touchmove", f); if (end.current) end.current(); };
  }, []);
  const start = (e, s) => {
    if (e.button > 0 || !e.isPrimary || cur.current) return;
    const touch = e.pointerType !== "mouse", r = e.currentTarget.getBoundingClientRect();
    const g = cur.current = { on: false, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, dy: e.clientY - r.top, to: null };
    moved.current = false;
    const place = () => {
      const col = [...box.current.querySelectorAll("[data-col]")].find((c) => { const q = c.getBoundingClientRect(); return g.x >= q.left && g.x < q.right; });
      if (!col) return;
      const half = Math.max(0, Math.min((DAY_END - DAY_START) * 2 - 1, Math.round((g.y - g.dy - col.getBoundingClientRect().top) / (px / 2))));
      if (g.to && g.to.date === col.dataset.col && g.to.time === SLOTS30[half]) return;
      g.to = { s, date: col.dataset.col, time: SLOTS30[half] }; setTo(g.to);
    };
    // 위아래 끝에 가면 저절로 스크롤
    const sc = box.current.scrollHeight > box.current.clientHeight + 1 ? box.current : box.current.closest(".main");
    const tick = () => {
      if (!g.on) return;
      const q = sc.getBoundingClientRect(), head = box.current.querySelector(".tg-head").offsetHeight;
      const v = g.y < q.top + head + 24 ? -8 : g.y > q.bottom - 40 ? 8 : 0;
      if (v && moved.current) { sc.scrollTop += v; place(); }
      requestAnimationFrame(tick);
    };
    const grab = () => { g.on = true; if (touch && navigator.vibrate) navigator.vibrate(15); setTo({ s, date: dayOf(s.at), time: hm(s.at) }); requestAnimationFrame(tick); };
    const timer = touch ? setTimeout(grab, 350) : 0;
    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      g.x = ev.clientX; g.y = ev.clientY;
      const far = Math.hypot(g.x - g.x0, g.y - g.y0) > 6;
      if (!g.on) { if (!far) return; if (touch) return stop(); grab(); }
      if (far) moved.current = true;
      if (moved.current) place();
    };
    const stop = () => {
      clearTimeout(timer); g.on = false; cur.current = null; end.current = null; setTo(null);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", stop); window.removeEventListener("keydown", esc, true);
    };
    const up = (ev) => { if (ev.pointerId !== e.pointerId) return; const t = g.on && moved.current ? g.to : null; stop(); if (t && (t.date !== dayOf(s.at) || t.time !== hm(s.at))) onDrop(t); };
    const esc = (ev) => { if (ev.key === "Escape" && g.on) { ev.stopPropagation(); stop(); } };
    end.current = stop;
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", stop); window.addEventListener("keydown", esc, true);
  };
  return { to, start, wasDrag: () => { const m = moved.current; moved.current = false; return m; } };
}
function TimeGrid({ days, sch, own, asg, all, tasks, onTap, onOpen, onDay, onDrop }) {
  const wide = useWide(), HOUR_PX = wide ? 76 : 56;
  const { db, srv } = useStore();
  const isMem = srv.profile.role === "member";
  const now = new Date(), today = todayISO();
  const hours = Array.from({ length: DAY_END - DAY_START }, (_, i) => DAY_START + i);
  const week = days.length > 1;
  const top = (d) => ((d.getHours() + d.getMinutes() / 60) - DAY_START) * HOUR_PX;
  // 넓은 화면은 시간표 안에서만 스크롤: 오늘이 보이면 한 시간 전부터, 아니면 첫 일정부터
  const box = useRef(null);
  useEffect(() => {
    if (!wide || !box.current) return;
    const first = sch.filter((s) => s.status !== "canceled" && days.includes(dayOf(s.at))).reduce((a, s) => Math.min(a, s.at.getHours()), 24);
    box.current.scrollTop = Math.max(0, (days.includes(today) ? now.getHours() - 1 : first < 24 ? first : 8) - DAY_START) * HOUR_PX;
  }, [days[0], wide, tasks]);
  const drag = useEventDrag(box, HOUR_PX, onDrop);
  const busy = (date, t) => own.some((s) => { const st = schState(s, now); if (st === "canceled" || st === "noshow") return false; const a = atOf(date, t); return a >= s.at && a < schEnd(s); });
  return (
    <div ref={box} style={{ "--hp": HOUR_PX + "px" }} className={"tgrid" + (week ? " wk" : " dy") + (drag.to ? " dragging" : "")} id={week ? "cal-week" : "cal-day"}>
      <div className="tg-head">
        <span className="tg-gut" />
        {days.map((d) => { const c = countIn(all.sch, all.asg, d, d); return (
          <button type="button" key={d} className={"tg-dh" + (d === today ? " today" : "") + wkEnd(d)} onClick={() => onDay && onDay(d)} disabled={!onDay} data-day={d}>
            <span className="tg-dt"><span>{+d.slice(8)}</span><b>{WD_MON[(new Date(d + "T00:00").getDay() + 6) % 7]}</b></span>
            <span className="tg-cnt">{CAL_KINDS.map(([k, l]) => <i key={k} className={"k-" + k + (c[k] ? "" : " zero")}>{l} <em>{c[k]}</em></i>)}</span>
          </button>); })}
      </div>
      {tasks ? <div className="tg-body tg-tasks">
        <div className="tg-gut" />
        {days.map((d) => <div key={d} className={"tg-col" + (week ? wkEnd(d) : "") + (d === today && week ? " today" : "")}>
          {asg.filter((a) => a.dueOn === d).map((a) => <button type="button" key={a.id} className={"tg-tk" + (a.doneAt ? " done" : "")} data-task={a.id} onClick={() => window.dispatchEvent(new CustomEvent("tempt-go", { detail: { tab: "assign" } }))}><b>{isMem ? a.title : memberName(db, a.memberId)}</b>{!isMem && <span>{a.title}</span>}</button>)}
        </div>)}
      </div> : <div className="tg-body" style={{ height: hours.length * HOUR_PX }}>
        <div className="tg-gut">{hours.map((h) => <span key={h} style={{ top: (h - DAY_START) * HOUR_PX }}>{pad2(h)}:00</span>)}<span style={{ top: hours.length * HOUR_PX }}>00:00</span></div>
        {days.map((d) => (
          <div key={d} className={"tg-col" + (week ? wkEnd(d) : "") + (d === today && week ? " today" : "")} data-col={d}>
            {hours.map((h) => [0, 30].map((mm) => { const t = `${pad2(h)}:${mm ? "30" : "00"}`; return (
              <button type="button" key={t} className={"tg-slot" + (mm ? " half" : "")} style={{ top: (h - DAY_START) * HOUR_PX + (mm ? HOUR_PX / 2 : 0), height: HOUR_PX / 2 }}
                data-slot={`${d} ${t}`} aria-label={`${mdText(d)} ${t} ${isMem ? "수업 요청" : "일정 잡기"}`} disabled={!onTap || busy(d, t)} onClick={() => onTap(d, t)} />); }))}
            {((list) => { const lanes = lanesOf(list); return list.map((s) => {
              const st = schState(s, now), h = Math.max(18, (s.minutes / 60) * HOUR_PX - 2);
              const nm = isMem ? PEOPLE[s.trainerId]?.name || "강사" : memberName(db, s.memberId);
              const tight = week && lanes[s.id].n > (wide ? 2 : 1); // 칸이 좁아 이름만 (시각은 왼쪽 눈금)
              // 휴대폰 주간에서 강사 셋 이상이 겹치면 읽을 수 없으므로 개수로 묶고, 누르면 그날 일간으로
              if (week && !wide && lanes[s.id].n > 2) {
                const g = lanes[s.id].group; if (g[0] !== s) return null;
                const bottom = Math.max(...g.map((x) => top(x.at) + (x.minutes / 60) * HOUR_PX));
                return <button type="button" key={s.id} className="tg-ev k-lesson many" style={{ top: top(s.at) + 1, height: bottom - top(s.at) - 2 }} data-many={g.length} onClick={() => onDay(d)} aria-label={`${hm(s.at)} 일정 ${g.length}개, 일간으로 보기`}><b>{g.length}건</b><span>{hm(s.at)}</span></button>;
              }
              const req = (db.requests || []).some((r) => r.kind === "cancel" && r.scheduleId === s.id && r.status === "pending");
              const other = !isMem && s.trainerId !== srv.user.id ? PEOPLE[s.trainerId]?.name || "강사" : "";
              // 다른 강사 수업만 있는 시간은 오른쪽을 비워 내 일정을 잡을 수 있게
              const { i, n, ts } = lanes[s.id], w = !isMem && !ts.includes(srv.user.id) && (!week || wide) ? 84 : 100;
              const lane = n > 1 || w < 100 ? { left: `calc(${(i * w) / n}% + ${week ? 1 : 4}px)`, width: `calc(${w / n}% - ${week ? 2 : 6}px)`, right: "auto" } : null;
              const can = !isMem && (!other || srv.master) && (mayMem(db, srv, s.memberId, "cal.edit") || mayMem(db, srv, s.memberId, "cal.add")); // 끌어 옮기기: 내 일정만 (마스터는 모두)
              return (
                <button type="button" key={s.id} onPointerDown={can ? (e) => drag.start(e, s) : undefined} onContextMenu={can ? (e) => e.preventDefault() : undefined} className={`tg-ev k-${s.kind} s-${st}${lane ? " lane" : ""}${tight ? " tight" : ""}${can ? " can" : ""}${drag.to && drag.to.s.id === s.id ? " held" : ""}`} style={{ top: top(s.at) + 1, height: h, ...lane }} data-sch={s.id} data-name={nm} data-trainer={s.trainerId}
                  onClick={() => { if (!drag.wasDrag()) onOpen({ id: s.id }); }} aria-label={`${hm(s.at)} ${nm} ${SCH_KIND[s.kind]} ${STATE_NAME[st]}${other ? " 담당 " + other : ""}`}>
                  <b>{week && (!wide || n > 1) ? tinyName(nm) : nm}</b>{!week && (n > 1 ? <span>{hm(s.at)} {other || SCH_KIND[s.kind]}</span> : <span>{hm(s.at)}–{hm(schEnd(s))}{other && !wide && s.kind === "lesson" ? "" : " · " + SCH_KIND[s.kind]}{st !== "planned" ? " · " + STATE_NAME[st] : ""}{other ? " · " + other : ""}</span>)}
                  {week && !tight && <span>{hm(s.at)}{other && wide && n === 1 ? " " + other : ""}</span>}{req && <i className="ev-req">취소 요청</i>}
                </button>);
            }); })(sch.filter((s) => dayOf(s.at) === d && s.status !== "canceled"))}
            {drag.to && drag.to.date === d && <div className={"tg-drop k-" + drag.to.s.kind} id="tg-drop" style={{ top: top(atOf(d, drag.to.time)) + 1, height: Math.max(18, (drag.to.s.minutes / 60) * HOUR_PX - 2) }}><b>{drag.to.time}</b></div>}
            {d === today && now.getHours() >= DAY_START && <i className="tg-now" style={{ top: top(now) }} />}
          </div>
        ))}
      </div>}
    </div>
  );
}

/* 월간: 날짜 칸마다 그날 일정 미리보기, 누르면 일간으로 */
function MonthGrid({ ym, sch, asg, onDay, pick, picked }) {
  const wide = useWide() && !pick, max = wide ? 4 : 2;
  const { db, srv } = useStore();
  const isMem = srv.profile.role === "member";
  const [y, mo] = ym.split("-").map(Number);
  const lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7, n = new Date(y, mo, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${ym}-${pad2(i + 1)}`)];
  const today = todayISO();
  return (
    <div className={"mgrid" + (pick ? " pick" : "") + (isMem ? "" : " byname")} id={pick ? "bulk-cal" : "cal-month"}>
      {WD_MON.map((w, i) => <div key={w} className={"cal-wd" + (i === 6 ? " sun" : i === 5 ? " sat" : "")}>{w}</div>)}
      {cells.map((c, i) => {
        if (!c) return <div key={"e" + i} className="mblank" />;
        const ss = sch.filter((s) => dayOf(s.at) === c && s.status !== "canceled").sort((a, b) => a.at - b.at);
        const due = asg.filter((a) => a.dueOn === c).length;
        const pk = picked && picked[c];
        return (
          <button type="button" key={c} data-date={c} className={"mcell" + wkEnd(c) + (c === today ? " today" : "") + (ss.length ? " has" : "") + (pk ? " on" : "") + (pick && c < today ? " past" : "")}
            onClick={() => onDay(c)} aria-pressed={pick ? !!pk : undefined} aria-label={`${mo}월 ${+c.slice(8)}일, 일정 ${ss.length}개${due ? `, 과제 ${due}개` : ""}`}>
            <span className="n">{+c.slice(8)}</span>
            {pk ? <span className="mev k-pick">{pk.time || "?"}</span> : <>
              {ss.slice(0, max).map((s) => <span key={s.id} className={`mev k-${s.kind} s-${schState(s)}`}><i>{hm(s.at)}</i><em> {(wide ? (x) => x : tinyName)(isMem ? PEOPLE[s.trainerId]?.name || "강사" : memberName(db, s.memberId))}</em></span>)}
              {ss.length > max && <span className="mev more">외 {ss.length - max}개</span>}
              {due > 0 && <span className="mev k-task">과제 {due}</span>}
            </>}
          </button>
        );
      })}
    </div>
  );
}

/* 수업할 강사: 관리자가 이 회원의 담당 강사 중에서 고름 (서버 can_book_for와 같은 규칙). 강사는 늘 자기 수업. 내가 담당이면 처음엔 나, 아니면 첫 담당 강사.
   마스터는 관리용 계정이라 본인이 담당인 회원이 아니면 목록에서 뺌 */
function teachersOf(srv, m) {
  const me = srv.user.id, linked = m ? m.trainerIds || [] : [];
  const ts = (m ? m.links || [] : []).filter((l) => l.t !== me && l.c && srv.myCenters.some((c) => c.role === "admin" && c.id === l.c)).map((l) => l.t);
  const at = (id) => { const i = srv.centerStaff.findIndex((s) => s.id === id); return i < 0 ? 1e9 : i; };
  return linked.includes(me) || !ts.length ? [me, ...ts.sort((a, b) => at(a) - at(b))] : [...ts.sort((a, b) => at(a) - at(b)), ...(srv.master ? [] : [me])];
}
function useTeacher(mid, init) {
  const { db, srv } = useStore();
  const [pick, setPick] = useState(init || ""), ids = teachersOf(srv, db.members.find((m) => m.id === mid));
  const tid = ids.includes(pick) ? pick : ids[0];
  const box = mid && ids.length > 1 ? <div className="field"><span>수업할 강사</span>
    <div className="chips" id="teacher">{ids.map((t) => <button key={t} type="button" className={"chip tog" + (t === tid ? " on" : "")} aria-pressed={t === tid} data-t={t} onClick={() => setPick(t)}>{staffNames(srv.centerStaff, [t])}{t === srv.user.id ? " (나)" : ""}</button>)}</div>
  </div> : null;
  return { tid, box, name: tid === srv.user.id ? "" : staffNames(srv.centerStaff, [tid]) + " 강사 " };
}

/* 이 수업에 쓸 수강권: 이 강사가 쓸 수 있는 것 중 가장 최근에 등록한 것이 맨 앞이고 처음에 골라져 있음. 다 썼거나 기한이 지난 것은 빼되, 모두 그러면 가장 최근 것 하나만.
   cur: 고치는 일정이 지금 쓰는 수강권 (늘 보이고 처음에 골라져 있음) */
const pkgName = (p) => p.productName || (/회 남음 \(.*기준\)/.test(p.note) ? p.note.split(" · ")[0].replace(/^스튜디오메이트 /, "") : "") || p.total + "회 수업";
function usePkgPick(st, date, init, cur) {
  const [pick, setPick] = useState(init || "");
  const all = st ? [...st.list].sort((a, b) => isCount(b) - isCount(a) || b.createdAt.localeCompare(a.createdAt) || b.startsOn.localeCompare(a.startsOn)) : []; // 횟수제 먼저
  const can = all.filter((p) => p.id === cur || (p.canBook > 0 && p.expiresOn >= date && (isCount(p) || p.startsOn <= date))), list = can.length ? can : all.slice(0, 1);
  const p = list.find((x) => x.id === pick) || list.find((x) => x.id === cur) || list[0] || null;
  const box = list.length > 0 && <div className="field"><span>수강권</span>
    <div className="pkpick" id="pkg-pick" role="radiogroup" aria-label="수강권">{list.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x === p} className={"pkopt" + (x === p ? " on" : "")} data-pkg={x.id} onClick={() => setPick(x.id)}>
      <b>{pkgName(x)}</b><span className="small muted">{isCount(x) ? `더 잡을 수 있는 수 ${Math.max(0, x.canBook)}회` : "기간제 · 횟수 차감 없음"} · {mdText(x.startsOn)} ~ {mdText(x.expiresOn)}</span></button>)}</div>
  </div>;
  return { p, id: p ? p.id : null, box, st: p ? { ...p, list: [p], expired: p.expiresOn < date } : st };
}

/* 빈 칸 터치·+ 버튼(free: 날짜와 시각도 고름): 회원 고르고 바로 잡기 (정시·30분), 자세히는 상세 화면에서 10분 단위, 여러 날은 월간 일괄 잡기로 */
function QuickAdd({ date: date0, time, free, onClose, onMore, onBulk }) {
  const { db, srv } = useStore();
  const members = sortMembers(db.members.filter((m) => isMyMember(srv, m) && may(srv, "cal.add", m)));
  const [mid, setMid] = useState(members.length === 1 ? members[0].id : ""), [kind, setKind] = useState("lesson"), [date, setDate] = useState(date0), [t, setT] = useState(time), [busy, setBusy] = useState(false);
  const find = useListSearch(members, "qa-q"), shown = find.shown;
  const who = useTeacher(mid), st0 = mid ? pairStats(db, who.tid, mid) : null, pk = usePkgPick(st0, date), st = pk.st;
  const clash = mid ? clashOf(db, who.tid, atOf(date, t), DEF_MIN) : [];
  const go = async () => {
    setBusy(true);
    const ok = await runSrv(srv, () => srv.sb.from("schedules").insert({ id: "s" + uid(), member_id: mid, trainer_id: who.tid, kind, starts_at: atOf(date, t).toISOString(), minutes: DEF_MIN, ...(kind === "lesson" ? { package_id: pk.id } : {}) }));
    setBusy(false); if (ok) { alertMsg(`${memberName(db, mid)} 회원 ${who.name}${SCH_KIND[kind]}을 ${mdText(date)} ${t}에 잡았어요.`); onClose(); }
  };
  return (
    <Modal title={free ? "일정 추가" : `${mdText(date)} ${wdOf(date)} · 일정 잡기`} onClose={onClose} id="quick-add">
      {free ? <div className="form cols">
        <Field label="날짜"><input id="qa-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label="시작 시각"><select id="qa-time" value={t} onChange={(e) => setT(e.target.value)}>{SLOTS30.map((x) => <option key={x}>{x}</option>)}</select></Field>
      </div> : <div className="field"><span>시작 시각</span><Seg value={t} options={[t.slice(0, 3) + "00", t.slice(0, 3) + "30"].map((x) => [x, x])} onChange={setT} small /></div>}
      <div className="field"><span>유형</span><Seg value={kind} options={[["lesson", "수업"], ["bonus", "보강 (세션 안 씀)"]]} onChange={setKind} small /></div>
      <div className="field"><span>회원</span>
        {find.box}{find.none}
        <div className="chips" id="qa-members">{shown.map((m) => <button key={m.id} type="button" className={"chip tog" + (mid === m.id ? " on" : "")} aria-pressed={mid === m.id} data-m={m.name} onClick={() => setMid(m.id)}>{m.name}</button>)}</div>
        {!members.length && <em>연결된 회원이 없어요. 회원 관리 탭에서 먼저 등록하세요.</em>}
      </div>
      {who.box}
      {clash.length > 0 && <p className="small warn" id="qa-clash">같은 시간에 {clash.map((x) => memberName(db, x.memberId)).join(", ")} 회원 일정이 있어요.</p>}
      {kind === "lesson" && pk.box}
      {st && kind === "lesson" && <PkgLine st={st} />}
      <p className="small muted">수업 길이는 {DEF_MIN}분이에요. 10분 단위로 바꾸려면 ‘자세히’를 누르세요.</p>
      <div className="row wrap">
        <button className="btn" id="qa-go" disabled={!mid || busy} onClick={go}>{busy ? "잠시만요…" : "잡기"}</button>
        <button className="btn ghost small" id="qa-more" disabled={!mid} onClick={() => onMore({ memberId: mid, trainerId: who.tid, packageId: pk.id, kind, date, time: t, minutes: DEF_MIN })}>자세히</button>
        <button className="btn ghost small" id="qa-bulk" disabled={!mid} onClick={() => onBulk(mid, who.tid, pk.id)}>여러 날 한꺼번에 잡기</button>
      </div>
    </Modal>
  );
}
// 이 강사가 그 시각에 이미 잡아 둔 일정 (내가 볼 수 있는 회원 것만)
const clashOf = (db, tid, at, mins, skip) => (db.schedules || []).filter((x) => x.id !== skip && x.trainerId === tid && x.status === "planned" && x.at < new Date(at.getTime() + mins * 6e4) && schEnd(x) > at);
function PkgLine({ st }) {
  if (!st.list.length) return <p className="small warn" id="pkg-line">수업에 쓸 상품이 없어요. ‘상품 판매’에서 먼저 넣어 주세요. (잡을 수는 있어요)</p>;
  if (!st.list.some(isCount)) return <p className={"small" + (st.expired ? " warn" : " muted")} id="pkg-line"><span className="nw">기간제 · 횟수 차감 없음</span> · <span className="nw">기한 {mdText(st.expiresOn)}</span>{st.expired ? " · 기한이 지났어요" : ""}</p>;
  return <p className={"small" + (st.canBook <= 0 || st.expired ? " warn" : " muted")} id="pkg-line">
    <span className="nw">남은 세션 <b>{st.remain}</b></span> · <span className="nw">예정 {st.future}</span> · <span className="nw">더 잡을 수 있는 수 <b>{leftText(st.canBook)}</b></span>{st.expiresOn ? <> · <span className="nw">기한 {mdText(st.expiresOn)}</span></> : ""}
    {st.canBook <= 0 ? " · 남은 세션보다 많이 잡게 돼요" : ""}{st.expired ? " · 기한이 지났어요" : ""}</p>;
}

/* 끌어 놓은 뒤: 시간 변경(원래 일정을 옮김) 또는 복사(같은 내용으로 하나 더). 시각은 10분 단위로 다듬을 수 있음 */
function DropSheet({ s, date, time, onClose }) {
  const { db, srv } = useStore();
  const [d, setD] = useState(date), [t, setT] = useState(time), [busy, setBusy] = useState(false);
  const at = atOf(d, t), kind = SCH_KIND[s.kind], who = memberName(db, s.memberId) + " 회원";
  const same = +at === +s.at;
  const clash = clashOf(db, s.trainerId, at, s.minutes);
  const names = (L) => L.map((x) => memberName(db, x.memberId)).join(", ");
  const other = clash.filter((x) => x.id !== s.id);
  const pk0 = s.kind === "lesson" && s.packageId ? (db.packages || []).filter((p) => p.id === s.packageId).map((p) => pkgStats(db, p))[0] : null, keep = pk0 && pk0.canBook > 0 && pk0.expiresOn >= d; // 복사도 같은 수강권에서 (자리가 있을 때)
  const run = async (copy) => {
    setBusy(true);
    const row = { starts_at: at.toISOString() };
    const ok = await runSrv(srv, () => (copy
      ? srv.sb.from("schedules").insert({ id: "s" + uid(), member_id: s.memberId, kind: s.kind, minutes: s.minutes, note: s.note || "", plan: s.plan || [], trainer_id: s.trainerId, ...(keep ? { package_id: s.packageId } : {}), ...row })
      : srv.sb.from("schedules").update({ ...row, ...(s.status === "noshow" && at > new Date() ? { status: "planned" } : {}) }).eq("id", s.id)));
    setBusy(false); if (ok) { alertMsg(`${who} ${kind}을 ${mdText(d)} ${t}${copy ? "에 복사했어요." : "으로 옮겼어요."}`); onClose(); }
  };
  const when = (x) => `${mdText(dayOf(x))} ${wdOf(dayOf(x))} ${hm(x)}`;
  return (
    <Modal title={`${who} · ${kind}`} onClose={onClose} id="drop-sheet">
      <p id="drop-when"><span className="muted">{when(s.at)}</span> → <b className="gold">{when(at)}</b></p>
      <div className="form cols">
        <Field label="날짜"><input id="drop-date" type="date" value={d} onChange={(e) => e.target.value && setD(e.target.value)} /></Field>
        <Field label="시작 (10분 단위)"><select id="drop-time" value={t} onChange={(e) => setT(e.target.value)}>{SLOTS10.map((x) => <option key={x}>{x}</option>)}</select></Field>
      </div>
      {other.length > 0 ? <p className="small warn" id="drop-clash">같은 시간에 {names(other)} 회원 일정이 있어요.</p> : clash.length > 0 && !same && <p className="small warn" id="drop-clash">복사하면 원래 일정과 시간이 겹쳐요.</p>}
      {s.kind === "lesson" && <PkgLine st={pairStats(db, s.trainerId, s.memberId)} />}
      <div className="row wrap">
        {mayMem(db, srv, s.memberId, "cal.edit") && <button className="btn" id="drop-move" disabled={busy || same} onClick={() => run(false)}>시간 변경</button>}
        {mayMem(db, srv, s.memberId, "cal.add") && <button className="btn ghost" id="drop-copy" disabled={busy || same} onClick={() => run(true)}>{kind} 복사</button>}
      </div>
      <p className="small muted">시간 변경은 이 일정을 옮기고, 복사는 원래 일정을 두고 같은 내용(길이·메모·미리 할 운동)으로 하나 더 잡아요.{s.kind === "lesson" ? " 복사한 수업도 세션을 1회 써요." : ""} 연결된 회원에게 알림이 가요.</p>
    </Modal>
  );
}

/* 공용 창 */
function Modal({ title, onClose, children, id, wide }) {
  useBack(onClose);
  useEffect(() => { const f = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className={"modal" + (wide ? " wide" : "")} id={id} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-h"><b>{title}</b><button className="btn ghost small" onClick={onClose}>닫기</button></div>
        <div className="modal-b">{children}</div>
      </div>
    </div>
  );
}

/* 일정 상세: 강사는 시각(10분 단위)·길이·유형·미리 할 운동·메모, 노쇼·취소·삭제. 회원은 보기와 취소 요청 */
function ScheduleSheet({ id, draft, onClose }) {
  const { db, srv } = useStore();
  const isMem = srv.profile.role === "member";
  const s0 = id ? (db.schedules || []).find((s) => s.id === id) : null;
  const [f, setF] = useState(() => s0 ? { memberId: s0.memberId, kind: s0.kind, date: dayOf(s0.at), time: hm(s0.at), minutes: s0.minutes, note: s0.note, plan: s0.plan || [] }
    : { memberId: draft.memberId, kind: draft.kind || "lesson", date: draft.date, time: draft.time, minutes: draft.minutes || DEF_MIN, note: "", plan: [] });
  const [busy, setBusy] = useState(false), [ask, setAsk] = useState(null), [reason, setReason] = useState("");
  const pickT = useTeacher(s0 ? "" : f.memberId, draft && draft.trainerId), tid = s0 ? s0.trainerId : pickT.tid;
  const pst = !isMem && f.memberId ? pairStats(db, tid, f.memberId) : null, pk = usePkgPick(pst, f.date, draft && draft.packageId, s0 && s0.packageId);
  if (id && !s0) return <Modal title="일정" onClose={onClose}><p className="small muted">지워진 일정이에요.</p></Modal>;
  const now = new Date();
  const st = s0 ? schState(s0, now) : "planned";
  const past = s0 && s0.at <= now;
  const mine = !isMem && (!s0 || s0.trainerId === srv.user.id || s0.bookedBy === srv.user.id || srv.master);
  const see = (k) => mayMem(db, srv, f.memberId, k), ro = isMem || !mine || !!s0 && !see("cal.edit"); // 보기만
  const at = atOf(f.date, f.time);
  const clash = clashOf(db, tid, at, f.minutes, id);
  const myReq = s0 && (db.requests || []).find((r) => r.kind === "cancel" && r.scheduleId === s0.id && r.status === "pending");
  const save = async () => {
    setBusy(true);
    const row = { member_id: f.memberId, kind: f.kind, starts_at: at.toISOString(), minutes: +f.minutes, note: f.note, plan: f.plan, ...(f.kind === "lesson" && pk.id && (!s0 || pk.id !== s0.packageId) ? { package_id: pk.id } : {}) };
    const ok = await runSrv(srv, () => (s0 ? srv.sb.from("schedules").update(row).eq("id", s0.id) : srv.sb.from("schedules").insert({ id: "s" + uid(), trainer_id: tid, ...row })));
    setBusy(false); if (ok) onClose();
  };
  const setStatus = async (status) => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.from("schedules").update({ status }).eq("id", s0.id)); setBusy(false); setAsk(null); if (ok && status === "canceled") onClose(); };
  const del = async () => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.from("schedules").delete().eq("id", s0.id)); setBusy(false); if (ok) { alertMsg(s0.kind === "lesson" && past ? "일정을 지웠어요. 소진된 세션이 복구됐어요." : "일정을 지웠어요."); onClose(); } };
  const askCancel = async () => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.from("requests").insert({ kind: "cancel", schedule_id: s0.id, member_id: s0.memberId, trainer_id: s0.trainerId, reason: reason.trim() })); setBusy(false); if (ok) { alertMsg("취소 요청을 보냈어요. 강사가 확인하면 알려 드려요."); setAsk(null); } };
  const withdraw = async () => { setBusy(true); await runSrv(srv, () => srv.sb.from("requests").delete().eq("id", myReq.id)); setBusy(false); };
  const toLog = () => { window.dispatchEvent(new CustomEvent("tempt-go", { detail: { tab: "workout", log: { memberId: s0.memberId, preset: { date: dayOf(s0.at), time: hm(s0.at), entries: s0.plan || [], trainerIds: [s0.trainerId], note: s0.note || "", scheduleId: s0.id } } } })); onClose(); };
  const logged = s0 && db.sessions.some((x) => x.scheduleId === s0.id);
  const who = isMem ? (PEOPLE[s0.trainerId]?.name || "강사") + " 강사" : memberName(db, f.memberId) + " 회원";
  return (
    <Modal title={s0 ? `${who} · ${SCH_KIND[s0.kind]}` : `${who} · 새 일정`} onClose={onClose} id="sch-sheet" wide>
      {s0 && <p className="small" id="sch-state"><span className={`pill s-${st}`}>{STATE_NAME[st]}</span> {mdText(dayOf(s0.at))} {wdOf(dayOf(s0.at))} {hm(s0.at)}–{hm(schEnd(s0))} · {s0.minutes}분
        {s0.kind === "lesson" ? (st === "canceled" ? " · 세션 소진 안 됨" : st === "planned" ? " · 끝나면 세션 1회 소진" : " · 세션 1회 소진") : " · 보강은 세션을 쓰지 않아요"}</p>}
      {s0 && s0.cancelReason && <p className="small muted">취소 사유: {s0.cancelReason}</p>}
      {s0 && !isMem && s0.trainerId !== srv.user.id && <p className="small muted" id="sch-owner">담당 {PEOPLE[s0.trainerId]?.name || "강사"} 강사{!mine ? " · 보기만 할 수 있어요" : ""}</p>}
      {s0 && mine && ro && <p className="small muted" id="sch-off">{offText("수업 수정")}</p>}
      {ro ? <>
        {s0.note && <p className="note">{s0.note}</p>}
        {(s0.plan || []).length > 0 && <div className="field"><span>미리 정한 운동</span>{s0.plan.map((en) => <EntryLine key={en.id} en={en} d={{ best: {} }} />)}</div>}
      </> : <div className="form">
        <Field label="유형"><Seg value={f.kind} options={[["lesson", "수업"], ["bonus", "보강 (세션 안 씀)"]]} onChange={(v) => setF({ ...f, kind: v })} small /></Field>
        <div className="form cols">
          <Field label="날짜"><input id="sch-date" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="시작 (10분 단위)"><select id="sch-time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })}>{(SLOTS10.includes(f.time) ? SLOTS10 : [f.time, ...SLOTS10]).map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="길이"><select id="sch-min" value={f.minutes} onChange={(e) => setF({ ...f, minutes: +e.target.value })}>{MINUTES.map((x) => <option key={x} value={x}>{x}분</option>)}</select></Field>
        </div>
        {!s0 && pickT.box}
        {clash.length > 0 && <p className="small warn" id="sch-clash">같은 시간에 {clash.map((x) => memberName(db, x.memberId)).join(", ")} 회원 일정이 있어요.</p>}
        {f.kind === "lesson" && pk.box}
        {pst && f.kind === "lesson" && <PkgLine st={pk.st} />}
        <Field label="메모"><textarea id="sch-note" rows="2" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="예: 하체 위주, 무릎 상태 확인" /></Field>
        <div className="field"><span>미리 할 운동 (수업 날 운동 기록으로 이어져요)</span><PlanEditor items={f.plan} onChange={(plan) => setF({ ...f, plan })} /></div>
        <button className="btn" id="sch-save" disabled={busy || !f.memberId} onClick={save}>{busy ? "저장 중…" : s0 ? "저장" : "일정 잡기"}</button>
      </div>}
      {s0 && !isMem && mine && <div className="sch-acts">
        {s0.kind === "lesson" && past && st !== "canceled" && !ro && <button className={"btn small" + (st === "noshow" ? " ghost" : " danger")} id="sch-noshow" disabled={busy} onClick={() => setStatus(st === "noshow" ? "planned" : "noshow")}>{st === "noshow" ? "노쇼 해제" : "노쇼 체크"}</button>}
        {past && st !== "canceled" && (logged ? <span className="small muted">운동 기록을 남겼어요.</span> : see("work.add") && <button className="btn ghost small" id="sch-log" onClick={toLog}>운동 기록 쓰기</button>)}
        {!past && !ro && st === "planned" && (ask !== "cancel" ? <button className="btn ghost small" id="sch-cancel" onClick={() => setAsk("cancel")}>일정 취소</button>
          : <span className="row wrap"><span className="small">취소하면 세션이 소진되지 않아요.</span><button className="btn danger small" id="sch-cancel-ok" disabled={busy} onClick={() => setStatus("canceled")}>취소하기</button><button className="btn ghost small" onClick={() => setAsk(null)}>돌아가기</button></span>)}
        {!see("cal.del") ? null : ask !== "del" ? <button className="btn ghost small" id="sch-del" onClick={() => setAsk("del")}>삭제</button>
          : <span className="row wrap"><span className="small">{s0.kind === "lesson" && past && st !== "canceled" ? "지난 수업을 지우면 소진된 세션 1회가 복구돼요." : "이 일정을 지워요."}</span><button className="btn danger small" id="sch-del-ok" disabled={busy} onClick={del}>삭제</button><button className="btn ghost small" onClick={() => setAsk(null)}>돌아가기</button></span>}
        {st === "noshow" && <p className="small muted">노쇼로 표시된 시간에는 다른 수업을 새로 잡을 수 있어요. 노쇼도 세션 1회가 소진돼요.</p>}
      </div>}
      {s0 && isMem && st === "planned" && !past && <div className="sch-acts">
        {myReq ? <><span className="pill" id="req-pending">취소 요청됨 · 강사 확인 중</span><button className="btn ghost small" id="req-withdraw" disabled={busy} onClick={withdraw}>요청 거두기</button></>
          : ask !== "creq" ? <button className="btn ghost small" id="req-cancel" onClick={() => setAsk("creq")}>취소 요청</button>
          : <div className="form"><Field label="취소 사유 (선택)"><input id="req-reason" value={reason} maxLength={100} onChange={(e) => setReason(e.target.value)} placeholder="예: 야근이 잡혔어요" /></Field>
            <div className="row"><button className="btn small" id="req-send" disabled={busy} onClick={askCancel}>취소 요청 보내기</button><button className="btn ghost small" onClick={() => setAsk(null)}>돌아가기</button></div>
            <p className="small muted">강사가 승인하면 취소되고 세션은 소진되지 않아요. 확인 전에 수업 시간이 지나면 일단 소진되고, 나중에 승인되면 돌아와요.</p></div>}
      </div>}
    </Modal>
  );
}

/* 미리 할 운동 · 과제 운동 고르기: 운동 목록에서 여러 개 체크 → 운동마다 무게·횟수·RIR 세트 */
function PlanEditor({ items, onChange }) {
  const { db } = useStore();
  const [cat, setCat] = useState("gym"), [q, setQ] = useState(""), [mus, setMus] = useState(""), [pick, setPick] = useState(false);
  const has = new Set(items.map((x) => x.exId));
  const lib = sortMembers((db.exercises || []).filter((e) => exCat(e) === cat && usesMus(e, mus) && (!q.trim() || e.name.toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")))));
  const toggle = (e) => {
    if (has.has(e.id)) onChange(items.filter((x) => x.exId !== e.id));
    else onChange([...items, { id: uid(), kind: "strength", cat: exCat(e), exId: e.id, name: e.name, mus: e.p || [], sets: [cat === "pilates" ? { w: "", r: 10, rir: 3 } : { w: e.eq === "맨몸" ? 0 : 20, r: 10, rir: 2 }] }]);
  };
  const setSets = (id, fn) => onChange(items.map((x) => (x.id === id ? { ...x, sets: fn(x.sets) } : x)));
  return (
    <div className="plan">
      {items.map((en) => (
        <div key={en.id} className="plan-e" data-plan={en.name}>
          <div className="row between"><b>{exName(en)}</b><button type="button" className="x" aria-label={en.name + " 빼기"} onClick={() => onChange(items.filter((x) => x.id !== en.id))}>×</button></div>
          <div className="sets-h"><span>세트</span><span>{en.cat === "pilates" ? "스프링·무게" : "무게 kg"}</span><span>횟수</span><span><Term k="rir">RIR</Term></span><span /></div>
          {en.sets.map((st, i) => (
            <div key={i} className="sets">
              <span>{i + 1}</span>
              <input type={en.cat === "pilates" ? "text" : "number"} inputMode="decimal" value={st.w} aria-label="무게" onChange={(e) => setSets(en.id, (a) => a.map((x, j) => (j === i ? { ...x, w: e.target.value } : x)))} />
              <input type="number" inputMode="numeric" value={st.r} aria-label="횟수" onChange={(e) => setSets(en.id, (a) => a.map((x, j) => (j === i ? { ...x, r: e.target.value } : x)))} />
              <select value={st.rir} aria-label="RIR" onChange={(e) => setSets(en.id, (a) => a.map((x, j) => (j === i ? { ...x, rir: +e.target.value } : x)))}>{[0, 1, 2, 3, 4, 5].map((k) => <option key={k}>{k}</option>)}</select>
              <button type="button" className="x" aria-label="세트 빼기" disabled={en.sets.length < 2} onClick={() => setSets(en.id, (a) => a.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button type="button" className="linkbtn small" onClick={() => setSets(en.id, (a) => [...a, { ...a[a.length - 1] }])}>+ 세트</button>
        </div>
      ))}
      {!pick ? <button type="button" className="btn ghost small" id="plan-add" onClick={() => setPick(true)}>{items.length ? "+ 운동 더 고르기" : "+ 운동 고르기"}</button> : <div className="plan-pick">
        <div className="row wrap"><Seg value={cat} options={CATS} onChange={setCat} small /><input className="search grow" type="search" placeholder="운동 이름 검색" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="row wrap exfilter"><MusFilter id="plan-mus" value={mus} onChange={setMus} /></div>
        {!lib.length && <p className="small muted center">조건에 맞는 운동이 없습니다.</p>}
        <ul className="pick-list" id="plan-lib">{lib.map((e) => <li key={e.id}><label className="check" data-ex={e.name}><input type="checkbox" checked={has.has(e.id)} onChange={() => toggle(e)} /><span>{e.name}</span><small className="muted">{musNames(e.p)}{e.eq ? " · " + e.eq : ""}</small></label></li>)}</ul>
        <button type="button" className="btn small" id="plan-done" onClick={() => setPick(false)}>고르기 끝</button>
      </div>}
    </div>
  );
}

/* 요청 목록: 강사는 승인·거절(수업 일정 요청은 시각을 바꿔 승인 가능), 회원은 내 요청 상태와 거두기 */
function RequestList({ list }) {
  const { db, srv } = useStore();
  const isMem = srv.profile.role === "member";
  const [busy, setBusy] = useState(false), [alt, setAlt] = useState({});
  const decide = async (r, ok) => {
    setBusy(true);
    const a = alt[r.id];
    const args = { rid: r.id, ok, at: a ? atOf(a.date, a.time).toISOString() : null, mins: null };
    const res = await runSrv(srv, () => srv.sb.rpc("decide_request", args));
    setBusy(false); if (res) alertMsg(ok ? "승인했어요. 회원에게 알림이 갔어요." : "거절했어요.");
  };
  const withdraw = async (r) => { setBusy(true); await runSrv(srv, () => srv.sb.from("requests").delete().eq("id", r.id)); setBusy(false); };
  return (
    <Card title={isMem ? "보낸 요청" : "회원 요청"} tone="feature" right={<span className="pill bad" id="req-count">{list.length}건</span>}>
      <ul className="clist" id="req-list">{list.map((r) => { const s = r.scheduleId && (db.schedules || []).find((x) => x.id === r.scheduleId); const when = r.kind === "book" ? r.at : s ? s.at : null; const a = alt[r.id]; return (
        <li key={r.id} data-req={r.kind}>
          <span><b>{r.kind === "book" ? "수업 일정 요청" : "취소 요청"}</b> <span className="small">{isMem ? (PEOPLE[r.trainerId]?.name || "강사") + " 강사" : memberName(db, r.memberId) + " 회원"} · {when ? `${mdText(dayOf(when))} ${wdOf(dayOf(when))} ${hm(when)}` : ""}</span>
            {r.reason && <span className="small muted"> · “{r.reason}”</span>}</span>
          {isMem ? <button className="btn ghost small" disabled={busy} onClick={() => withdraw(r)}>거두기</button> : !mayMem(db, srv, r.memberId, "cal.req") ? <span className="small muted" data-off="cal.req">{offText("요청 승인")}</span> : <span className="row wrap">
            {r.kind === "book" && (a ? <span className="row nowrap"><input type="date" value={a.date} onChange={(e) => setAlt({ ...alt, [r.id]: { ...a, date: e.target.value } })} /><select value={a.time} onChange={(e) => setAlt({ ...alt, [r.id]: { ...a, time: e.target.value } })}>{SLOTS10.map((x) => <option key={x}>{x}</option>)}</select></span>
              : <button className="btn ghost small" onClick={() => setAlt({ ...alt, [r.id]: { date: dayOf(r.at), time: hm(r.at) } })}>시각 바꾸기</button>)}
            <button className="btn small" data-act="approve" disabled={busy} onClick={() => decide(r, true)}>승인</button>
            <button className="btn ghost small" data-act="reject" disabled={busy} onClick={() => decide(r, false)}>거절</button></span>}
        </li>); })}</ul>
    </Card>
  );
}

/* 회원: 빈 칸·날짜를 눌러 수업 일정 요청 → 연결된 강사 중 고르기 */
function RequestBook({ date, time, trainerId, onClose }) {
  const { db, srv } = useStore();
  const me = db.members.find((m) => m.mine);
  const ts = (me?.trainerIds || []).filter((id) => mayReq(srv, id)).map((id) => ({ id, name: PEOPLE[id]?.name || "강사" }));
  const [tid, setTid] = useState(trainerId || (ts.length === 1 ? ts[0].id : "")), [d, setD] = useState(date || todayISO()), [t, setT] = useState(time || "19:00"), [memo, setMemo] = useState(""), [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const ok = await runSrv(srv, () => srv.sb.from("requests").insert({ kind: "book", member_id: me.id, trainer_id: tid, want_at: atOf(d, t).toISOString(), minutes: DEF_MIN, reason: memo.trim() }));
    setBusy(false); if (ok) { alertMsg("수업 일정 요청을 보냈어요. 강사가 승인하면 일정에 들어가요."); onClose(); }
  };
  return (
    <Modal title="수업 일정 요청하기" onClose={onClose} id="req-book">
      {!me ? <p className="small muted">먼저 강사 탭에서 강사와 연결하세요.</p> : !ts.length ? <p className="small muted">연결된 강사가 없어요. 강사 탭에서 초대 코드를 넣어 연결하세요.</p> : <>
        <div className="field"><span>강사</span><div className="chips" id="rb-trainers">{ts.map((x) => <button key={x.id} type="button" className={"chip tog" + (tid === x.id ? " on" : "")} aria-pressed={tid === x.id} data-t={x.name} onClick={() => setTid(x.id)}>{x.name}</button>)}</div></div>
        <div className="form cols">
          <Field label="날짜"><input id="rb-date" type="date" value={d} min={todayISO()} onChange={(e) => setD(e.target.value)} /></Field>
          <Field label="시각 (30분 단위)"><select id="rb-time" value={t} onChange={(e) => setT(e.target.value)}>{SLOTS30.map((x) => <option key={x}>{x}</option>)}</select></Field>
        </div>
        <Field label="메모 (선택)"><input id="rb-memo" value={memo} maxLength={100} onChange={(e) => setMemo(e.target.value)} placeholder="예: 하체 운동 원해요" /></Field>
        {tid && <PkgLine st={pairStats(db, tid, me.id)} />}
        <button className="btn" id="rb-send" disabled={!tid || busy || atOf(d, t) <= new Date()} onClick={send}>{busy ? "보내는 중…" : "요청 보내기"}</button>
      </>}
    </Modal>
  );
}

/* 월간 일괄 일정 잡기: 날짜 누르기 → 시간 고르기 반복 → 한꺼번에 등록 */
function BulkSchedule({ memberId, trainerId, packageId, onClose }) {
  useBack(onClose);
  const { db, srv } = useStore();
  const m = db.members.find((x) => x.id === memberId);
  const [ym, setYm] = useState(todayISO().slice(0, 7));
  const [picked, setPicked] = useState({}); // date -> { time, kind }
  const [cur, setCur] = useState(null), [kind, setKind] = useState("lesson"), [mins, setMins] = useState(DEF_MIN), [busy, setBusy] = useState(false);
  const who = useTeacher(memberId, trainerId), st0 = pairStats(db, who.tid, memberId), pk = usePkgPick(st0, todayISO(), packageId), st = pk.st;
  const own = useMySchedules(), asg = own.asg, sch = who.tid === srv.user.id ? own.sch : (db.schedules || []).filter((s) => s.trainerId === who.tid); // 수업할 강사의 일정
  const today = todayISO();
  const dates = Object.keys(picked).sort();
  const lessons = dates.filter((d) => picked[d].time && picked[d].kind === "lesson").length;
  const ready = dates.filter((d) => picked[d].time);
  const tapDay = (d) => { if (d < today) return; if (picked[d] && cur === d) { const n = { ...picked }; delete n[d]; setPicked(n); setCur(null); return; } setPicked({ ...picked, [d]: picked[d] || { time: "", kind } }); setCur(d); };
  const setTime = (t) => { setPicked({ ...picked, [cur]: { ...picked[cur], time: t } }); };
  const taken = (d, t) => sch.some((s) => s.status === "planned" && dayOf(s.at) === d && atOf(d, t) < schEnd(s) && new Date(atOf(d, t).getTime() + mins * 6e4) > s.at);
  const shift = (n) => setYm(iso(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).slice(0, 7));
  const over = lessons - Math.max(0, st.canBook), rest = st.canBook === Infinity ? 0 : Math.max(0, st0.canBook - Math.max(0, st.canBook)); // rest: 다른 수강권에 남은 자리
  const late = st.expiresOn ? ready.filter((d) => d > st.expiresOn && picked[d].kind === "lesson") : [];
  const go = async () => {
    setBusy(true);
    let room = Math.max(0, st.canBook); // 고른 수강권에 자리가 있는 만큼 먼저, 넘치면 서버가 다른 수강권에서 고름
    const rows = ready.map((d) => ({ id: "s" + uid(), member_id: memberId, trainer_id: who.tid, kind: picked[d].kind, starts_at: atOf(d, picked[d].time).toISOString(), minutes: mins, ...(picked[d].kind === "lesson" && (!rest || (d <= st.expiresOn && room-- > 0)) ? { package_id: pk.id } : {}) }));
    const n = await runSrv(srv, () => srv.sb.rpc("bulk_schedule", { rows }));
    setBusy(false); if (n) { alertMsg(`${m?.name || "회원"} 회원 ${who.name}일정 ${rows.length}개를 한꺼번에 잡았어요.`); onClose(); }
  };
  return (
    <div className="stack" id="bulk">
      <button className="btn ghost small back" onClick={onClose}>‹ 일정으로</button>
      <Card title={`${m?.name || "회원"} 회원 · 일정 잡기`} right={<span className="muted small">{ready.length}개 담음</span>}>
        {who.box}
        {pk.box}
        <PkgLine st={st} />
        <div className="row wrap">
          <Seg value={kind} options={[["lesson", "수업"], ["bonus", "보강"]]} onChange={(v) => { setKind(v); if (cur) setPicked({ ...picked, [cur]: { ...picked[cur], kind: v } }); }} small />
          <select id="bulk-min" value={mins} onChange={(e) => setMins(+e.target.value)} aria-label="수업 길이">{MINUTES.map((x) => <option key={x} value={x}>{x}분</option>)}</select>
        </div>
        <div className="calbar"><b>{+ym.slice(0, 4)}년 {+ym.slice(5)}월</b><div className="row nowrap"><button className="btn ghost small" aria-label="이전 달" onClick={() => shift(-1)}>‹</button><button className="btn ghost small" aria-label="다음 달" onClick={() => shift(1)}>›</button></div></div>
        <div className="bulkwrap">
          <MonthGrid ym={ym} sch={sch} asg={asg} onDay={tapDay} pick picked={picked} />
          {cur && <div className="slotpick" id="bulk-times">
            <p className="small"><b>{mdText(cur)} {wdOf(cur)}</b> 시간을 고르세요 <button type="button" className="linkbtn small" onClick={() => { const n = { ...picked }; delete n[cur]; setPicked(n); setCur(null); }}>이 날 빼기</button></p>
            <div className="slots">{SLOTS30.map((t) => <button key={t} type="button" className={"slot" + (picked[cur]?.time === t ? " on" : "")} data-t={t} disabled={taken(cur, t)} aria-pressed={picked[cur]?.time === t} onClick={() => setTime(t)}>{t}</button>)}</div>
          </div>}
        </div>
        <p className="small muted">날짜를 누르면 05시부터 00시까지 30분 단위 시간이 나와요. 이미 일정이 있는 시간은 고를 수 없어요. 고른 날짜를 한 번 더 누르면 빠져요.</p>
      </Card>
      {dates.length > 0 && <Card title="담은 일정">
        <ul className="clist" id="bulk-list">{dates.map((d) => <li key={d}><span><b>{mdText(d)} {wdOf(d)}</b> <span className="small">{picked[d].time || "시간을 고르세요"} · {SCH_KIND[picked[d].kind]}</span></span>
          <span className="row nowrap"><button className="btn ghost small" onClick={() => setCur(d)}>시간</button><button className="x" aria-label="빼기" onClick={() => { const n = { ...picked }; delete n[d]; setPicked(n); if (cur === d) setCur(null); }}>×</button></span></li>)}</ul>
        {over > 0 && <p className="small warn" id="bulk-over">고른 수강권에 더 잡을 수 있는 수({Math.max(0, st.canBook)}회)보다 수업을 {over}회 더 담았어요. {rest > 0 ? "넘치는 수업은 다른 수강권에서 빠져요." : "그래도 잡을 수 있어요."}</p>}
        {late.length > 0 && <p className="small warn">소진 기한({mdText(st.expiresOn)})이 지난 날짜가 {late.length}개 있어요.</p>}
        <button className="btn" id="bulk-go" disabled={busy || !ready.length || ready.length !== dates.length} onClick={go}>{busy ? "등록 중…" : `한꺼번에 등록 (${ready.length}개)`}</button>
        {ready.length !== dates.length && <p className="small muted">시간을 안 고른 날짜가 있어요.</p>}
      </Card>}
    </div>
  );
}

/* ───────── 상품 ─────────
   상품(products)은 상품 관리 › 상품 생성에서 만들고, 상품 판매(관리자: 상품 관리, 강사: 회원 관리)과 회원 목록·회원 정보에서 같은 판매 창(SellSheet)으로 팖. 판매하면 그 회원의 수업 패키지(packages)가 생김 */
const isInt = (v, lo, hi) => /^\d+$/.test(String(v).trim()) && +v >= lo && +v <= hi;
const DAYS_PER = 5; // 수업 기한 기본값: 1회당 5일 (센터 기준). 따로 고친 기한은 그대로 둠
const daysFor = (total, old, days) => (isInt(total, 1, 500) && (String(days).trim() === "" || !isInt(old, 1, 500) || +days === +old * DAYS_PER) ? +total * DAYS_PER : days);
const priceOk = (v) => String(v).trim() === "" || isInt(v, 0, 100000000);
const toPrice = (v) => (String(v).trim() === "" ? null : +v);
// 공유 상품. 세션 공유: 산 세션을 여럿이 나눠 씀(가격은 그대로), 레슨 공유: 수업을 여럿이 같이 들음(적은 가격은 1인 가격, 총 결제 금액 = 가격 × 인원)
const SHARE = { session: "세션 공유", lesson: "레슨 공유" };
const SHARE_MAX = 20;
const shareText = (p) => (SHARE[p.share] ? `${SHARE[p.share]} ${p.shareN}명` : "");
const isPrice = (v) => v != null && String(v).trim() !== "" && priceOk(v);
const shareSum = (p) => (p.share === "lesson" && isPrice(p.price) && isInt(p.shareN, 2, SHARE_MAX) ? +p.price * +p.shareN : null);
const priceText = (p) => (p.price == null ? "가격 미정" : shareSum(p) != null ? `1인 ${won(p.price)} · 총 ${won(shareSum(p))}` : won(p.price));
const MONTHS = [1, 3, 6, 12]; // 기간제·대여권의 기간 단추. 한 달 = 30일
const daysText = (d) => (MONTHS.includes(d / 30) ? `${d / 30}개월 (${d}일)` : d + "일");
const specText = (p) => (isCount(p) ? `수업 ${p.total}회 · 기한 ${p.days}일` : `${isRental(p) ? "대여" : "기간제"} ${daysText(+p.days)}`);
const prodLine = (p) => [specText(p), shareText(p), priceText(p)].filter(Boolean).join(" · ");
// 회원권에 연결한 대여권 [{...대여권, own}]. 지웠거나 판매를 멈춘 대여권은 빠짐
const rentalsOf = (db, p) => (isRental(p) ? [] : (p.rentals || []).map((x) => { const g = (db.products || []).find((y) => y.id === x.id && isRental(y) && y.active); return g && { ...g, own: !!x.own }; }).filter(Boolean));
const rentalLine = (db, p) => { const L = rentalsOf(db, p); return L.length ? "대여 포함: " + L.map((x) => x.name).join(", ") : ""; };
// 총 결제 금액 줄 (레슨 공유일 때만)
function ShareSum({ p }) {
  if (p.share !== "lesson") return null;
  const sum = shareSum(p);
  return <div className="sharesum" id="share-sum"><span className="small">총 결제 금액</span>{sum == null ? <span className="small muted">가격과 공유 인원을 적으면 계산돼요</span> : <span><b className="gold">{won(sum)}</b> <span className="small muted">{won(+p.price)} × {p.shareN}명</span></span>}</div>;
}
// 가격 칸: 1,000 단위 쉼표를 자동으로 넣음. 값은 숫자만 넘기고, 중간을 고쳐도 커서는 제자리
const commas = (v) => String(v ?? "").replace(/\B(?=(\d{3})+$)/g, ",");
function PriceInput({ value, onChange, ...rest }) {
  const ref = useRef(null), right = useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (right.current == null || !el || document.activeElement !== el) return;
    let i = el.value.length; for (let n = right.current; i > 0 && n > 0; i--) if (el.value[i - 1] !== ",") n--;
    right.current = null; el.setSelectionRange(i, i);
  });
  return <input ref={ref} type="text" inputMode="numeric" autoComplete="off" {...rest} value={commas(value)} onChange={(e) => {
    const t = e.target; right.current = t.value.slice(t.selectionStart ?? t.value.length).replace(/\D/g, "").length;
    onChange(t.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9));
  }} />;
}
const byKo = (a, b) => a.name.localeCompare(b.name, "ko", { numeric: true }); // 11회, 22회, 100회 순
// 카테고리별로 묶기 (만든 순서, 없는 상품은 끝). 회원권은 종목, rental이면 대여권을 대여 종류로
function prodGroups(db, list0, cids, rental = false) {
  const cats = (db.prodCats || []).filter((c) => cids.includes(c.centerId) && c.rental === rental), list = list0.filter((p) => isRental(p) === rental);
  return [...cats, { id: "", name: rental ? "종류 없음" : "종목 없음" }].map((c) => ({ ...c, items: list.filter((p) => (c.id ? p.cat === c.id : !cats.some((x) => x.id === p.cat))).sort(byKo) }));
}
// 이 회원의 상품 중 내가 보는 것: 내가 판 것과 내 센터의 것(센터 강사 누구의 수업에서든 빠지므로 강사에게도 보임). 마스터는 모두
const pkgSeen = (db, srv, mid) => (db.packages || []).filter((p) => p.memberId === mid && (p.trainerId === srv.user.id || srv.master || srv.myCenters.some((c) => c.id === p.centerId)));
// 고치고 지우기: 판 강사 본인과 그 센터 관리자 (서버 can_manage_package와 같음)
const pkgMine = (srv, p) => p.trainerId === srv.user.id || srv.master || srv.myCenters.some((c) => c.role === "admin" && c.id === p.centerId);

/* 상품 판매 창. product: 상품 판매에서 누른 상품, member: 회원 정보에서 연 회원 (없는 쪽을 창에서 고름) */
function SellSheet({ product, member, onClose }) {
  const { db, srv, openMember } = useStore();
  const [mid, setMid] = useState(member ? member.id : ""), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const fill = (p, start) => ({ productId: p ? p.id : "", total: !p ? 10 : isCount(p) ? p.total : "", days: p ? p.days : 10 * DAYS_PER, price: p && p.price != null ? p.price : "", startsOn: start, expiresOn: addDays(start, p ? p.days : 10 * DAYS_PER), form: "" });
  const [f, setF] = useState(() => ({ ...fill(product, todayISO()), note: "" })), [tid, setTid] = useState(""), [skip, setSkip] = useState([]); // skip: 이번 판매에서 뺀 대여권
  const m = db.members.find((x) => x.id === mid);
  const can = db.members.filter((x) => isMyMember(srv, x) && may(srv, "lesson.sell", x) && (!product || (x.centers || []).includes(product.centerId)));
  const hits = q.trim() ? sortMembers(can.filter((x) => matchMember(x, q))) : [];
  const prods = !member ? [] : (db.products || []).filter((p) => p.active && (member.centers || []).includes(p.centerId)).sort(byKo);
  // 관리자가 팔 때는 어느 강사의 판매인지 정함 (매출·인센티브). 세션은 같은 센터 강사 누구의 수업에서든 빠짐. 강사는 항상 본인
  const owners = !m || !srv.admin ? [] : [...(m.trainerIds || []).filter((t) => t !== srv.user.id && (srv.master || srv.centerStaff.some((s) => s.id === t))), srv.user.id];
  const owner = owners.includes(tid) ? tid : owners[0] || srv.user.id;
  const upd = (k, v) => setF((x) => { const n = { ...x, [k]: v }; if (k === "total" && !x.productId) n.days = daysFor(v, x.total, x.days); if ((k === "total" || k === "days" || k === "startsOn") && isInt(n.days, 1, 3650) && n.startsOn) n.expiresOn = addDays(n.startsOn, +n.days); if (k === "expiresOn" && v && n.startsOn) n.days = Math.max(0, dayDiff(n.startsOn, v)); return n; });
  const sold = product || prods.find((p) => p.id === f.productId); // 고른 상품 (직접 입력이면 없음)
  const cnt = !sold || isCount(sold), links = sold ? rentalsOf(db, sold) : [], inc = links.filter((x) => !skip.includes(x.id));
  const rentEnd = (x) => (x.own ? addDays(f.startsOn, +x.days) : f.expiresOn); // 포함된 대여권의 종료일
  // 상품으로 팔면 상품의 계약서가 서버에서 붙고, 직접 입력일 때만 여기서 고름
  const forms = !sold && m ? formsFor(db, "count", (m.centers || []).filter((c) => srv.myCenters.some((x) => x.id === c))) : [];
  const good = m && (!forms.length || f.form) && (!cnt || isInt(f.total, 1, 500)) && f.startsOn && f.expiresOn && f.expiresOn >= f.startsOn && priceOk(f.price);
  const sell = async () => {
    setBusy(true);
    const row = { id: "p" + uid(), member_id: m.id, trainer_id: owner, total: cnt ? +f.total : null, per_days: cnt ? perDaysOf(f) : 7, starts_on: f.startsOn, expires_on: f.expiresOn, price: toPrice(f.price), note: f.note.trim(), product_id: f.productId || null, form_id: forms.some((x) => x.id === f.form) ? f.form : null, bundle_id: null, bundle_same: false };
    // 포함된 대여권도 한 번에 넣음 (하나라도 안 되면 모두 안 들어감). 금액은 회원권에 들어 있어 0원
    const rents = inc.map((x) => ({ ...row, id: "p" + uid(), total: null, per_days: 7, expires_on: rentEnd(x), price: 0, note: "", product_id: x.id, bundle_id: row.id, bundle_same: !x.own }));
    const ok = await runSrv(srv, () => srv.sb.from("packages").insert(rents.length ? [row, ...rents] : row));
    setBusy(false); if (!ok) return;
    if (member) { alertMsg("상품을 넣었어요."); onClose(); } else setDone(true);
  };
  if (done) return <Modal title="판매 완료" id="sell" onClose={onClose}>
    <p id="sell-done"><b>{m ? m.name : "회원"}</b> 회원 정보에 <b className="gold">{product.name}</b> 상품을 넣었어요.</p>
    <p className="small muted">{f.startsOn.replace(/-/g, ".")} ~ {f.expiresOn.replace(/-/g, ".")}{cnt ? ` · 수업 ${f.total}회` : ""}</p>
    {inc.length > 0 && <p className="small muted" id="sell-done-rent">함께 들어간 대여권: {inc.map((x) => x.name).join(", ")}</p>}
    <div className="row"><button className="btn" id="sell-open" onClick={() => { onClose(); openMember(mid); }}>회원 정보 보기</button><button className="btn ghost small" onClick={onClose}>닫기</button></div>
  </Modal>;
  return (
    <Modal title="상품 판매" id="sell" onClose={onClose}>
      {product ? <p id="sell-product"><b className="gold">{product.name}</b><br /><span className="small muted">{prodLine(product)}</span></p>
        : <Field label="상품"><select id="pkg-product" value={f.productId} onChange={(e) => { const p = prods.find((x) => x.id === e.target.value); setSkip([]); setF(p ? { ...f, ...fill(p, f.startsOn) } : cnt ? { ...f, productId: "" } : { ...f, ...fill(null, f.startsOn) }); }}><option value="">직접 입력</option>{[false, true].flatMap((rent) => prodGroups(db, prods, member.centers || [], rent).filter((g) => g.items.length).map((g) => ({ ...g, rent }))).map((g) => <optgroup key={g.rent + g.id} label={g.rent ? "대여권 · " + g.name : g.name}>{g.items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select></Field>}
      {m ? <div className="curbar" id="sell-member"><span><b>{m.name || "(이름 없음)"}</b> 회원{m.phone ? <span className="small muted"> · {m.phone}</span> : ""}</span>{!member && <button className="linkbtn small" onClick={() => setMid("")}>다시 고르기</button>}</div>
        : <>
          <Field label="회원 이름"><input id="sell-q" type="search" autoComplete="off" placeholder="이름이나 전화번호를 넣으세요" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
          {hits.length > 0 && <div className="chips" id="sell-hits">{hits.slice(0, 20).map((x) => <button key={x.id} type="button" className="chip tog" data-member={x.name} onClick={() => { setMid(x.id); setQ(""); }}>{x.name || "(이름 없음)"}{x.phone ? " · " + x.phone.slice(-4) : ""}</button>)}</div>}
          {q.trim() && !hits.length && <p className="small warn" id="sell-none">이 이름의 회원이 없어요. 회원 관리에서 먼저 등록해 주세요.</p>}
        </>}
      {owners.length > 1 && <Field label="판매 강사" hint={sold && !sold.sales ? "매출 인정을 끈 상품이라 강사 판매 금액에는 안 들어가요" : cnt ? "판매 실적이 이 강사에게 잡혀요. 세션은 담당 강사 누가 수업해도 빠져요" : "판매 실적이 이 강사에게 잡혀요"}><select id="sell-owner" value={owner} onChange={(e) => setTid(e.target.value)}>{owners.map((t) => <option key={t} value={t}>{t === srv.user.id ? "나" : staffNames(srv.centerStaff, [t])}</option>)}</select></Field>}
      <div className="form cols">
        {cnt && <Field label="수업 수"><input id="pkg-total" type="number" inputMode="numeric" min="1" max="500" value={f.total} onChange={(e) => upd("total", e.target.value)} /></Field>}
        <Field label={cnt ? "수업 기한 (일)" : "기간 (일)"}><input id="pkg-days" type="number" inputMode="numeric" min="1" max="3650" value={f.days} onChange={(e) => upd("days", e.target.value)} /></Field>
        <Field label="시작일"><input id="pkg-start" type="date" value={f.startsOn} onChange={(e) => upd("startsOn", e.target.value)} /></Field>
        <Field label="종료일"><input id="pkg-exp" type="date" min={f.startsOn} value={f.expiresOn} onChange={(e) => upd("expiresOn", e.target.value)} /></Field>
        <Field label="판매 가격 (원)"><PriceInput id="pkg-price" value={f.price} onChange={(v) => upd("price", v)} placeholder="가격 미정" /></Field>
      </div>
      {links.length > 0 && <div className="field" id="sell-rent"><span>함께 들어가는 대여권</span>
        {links.map((x) => <label key={x.id} className="check small"><input type="checkbox" data-rent={x.name} checked={!skip.includes(x.id)} onChange={(e) => setSkip(e.target.checked ? skip.filter((i) => i !== x.id) : [...skip, x.id])} /><span>{x.name}{f.startsOn && f.expiresOn ? ` · ${mdText(rentEnd(x))}까지` : ""}</span></label>)}
        <em>회원권 가격에 포함돼 추가 금액이 없어요.</em></div>}
      {sold && <ShareSum p={{ ...sold, price: f.price }} />}
      {sold && sold.share === "lesson" && <p className="small muted">이 회원에게는 1인 가격이 적혀요. 같이 듣는 회원에게도 각각 판매해 주세요.</p>}
      {forms.length > 0 && <Field label="계약서"><select id="pkg-form-id" value={f.form} onChange={(e) => upd("form", e.target.value)}>{!f.form && <option value="" disabled>계약서를 골라 주세요</option>}{forms.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="none">계약서 없음</option></select></Field>}
      {sold && !isRental(sold) && <p className="small muted" id="sell-form">{formText(db, sold)}{(formOf(db, sold.formId) || {}).active ? " · 회원이 앱에서 서명해요" : formOf(db, sold.formId) ? " · 계약서 없이 팔려요" : ""}</p>}
      <Field label="메모 (선택)"><input id="pkg-note" value={f.note} onChange={(e) => upd("note", e.target.value)} placeholder="예: 재등록" /></Field>
      {f.startsOn && f.expiresOn && f.expiresOn < f.startsOn && <p className="small warn">종료일이 시작일보다 빨라요.</p>}
      <button className="btn wide" id="pkg-save" disabled={busy || !good} onClick={sell}>{busy ? "잠시만요…" : m ? "판매" : "회원을 먼저 골라 주세요"}</button>
    </Modal>
  );
}
// 소진 속도 계산에 쓰는 1회당 며칠
const perDaysOf = (f) => Math.max(1, Math.min(365, Math.round(dayDiff(f.startsOn, f.expiresOn) / +f.total)));

/* 상품 판매 (관리자: 상품 관리 안, 강사: 회원 관리 안): 상품 생성에서 만든 회원권과 대여권을 보고, 누르면 판매 창 */
const KINDS = [["pass", "회원권"], ["rental", "대여권"]];
function LessonTab() {
  const { db, srv } = useStore();
  const [cat, setCat] = useState("all"), [sell, setSell] = useState(null), [view, setView] = useState("pass");
  const sellOk = may(srv, "lesson.sell");
  const cids = srv.myCenters.map((c) => c.id);
  const list = (db.products || []).filter((p) => p.active && cids.includes(p.centerId)), both = list.some(isRental) && !list.every(isRental), rent = both ? view === "rental" : list.some(isRental);
  const groups = prodGroups(db, list, cids, rent).filter((g) => g.items.length);
  const shown = groups.some((g) => g.id === cat) ? groups.filter((g) => g.id === cat) : groups;
  return (
    <Card title={`상품 판매 · ${list.length}개`}>
      {both && <div id="lesson-kind"><Seg value={view} options={KINDS} onChange={(v) => { setView(v); setCat("all"); }} small /></div>}
      {!list.length ? <p className="small muted" id="lesson-empty">{!cids.length ? (srv.master ? "오른쪽 위에서 센터를 먼저 골라 주세요." : "센터에 들어가면 센터의 상품이 여기에 보여요.") : srv.admin ? "아직 상품이 없어요. ‘상품 생성’에서 종목과 상품을 만들면 여기에 보여요." : "아직 상품이 없어요. 센터 관리자가 상품을 만들면 여기에 보여요."}</p> : <>
        <p className="small muted" id="lesson-hint">{!sellOk ? offText("상품 판매") : "상품을 누르면 판매 창이 열려요. 회원을 고르면 그 회원 정보에 상품이 들어가요."}</p>
        {groups.length > 1 && <div className="chips" id="lesson-cats">{[{ id: "all", name: "전체" }, ...groups].map((g) => <button key={g.id} type="button" className={"chip tog" + ((shown.length > 1 || cat === "all" ? "all" : cat) === g.id ? " on" : "")} aria-pressed={cat === g.id} onClick={() => setCat(g.id)}>{g.name}</button>)}</div>}
        {shown.map((g) => <div key={g.id} className="lesson-g" data-cat={g.name}>
          <h4>{g.name}{cids.length > 1 && g.id ? <span className="small muted"> · {srv.centerNames[g.centerId]}</span> : ""}</h4>
          <div className="lesson-grid">{g.items.map((p) => <button key={p.id} type="button" className="lesson" data-lesson={p.name} disabled={!sellOk} onClick={() => setSell(p)}>
            <b>{p.name}</b><span className="small muted">{specText(p)}</span>{rentalsOf(db, p).length > 0 && <span className="small muted">{rentalLine(db, p)}</span>}{p.share && <span className="small muted">{shareText(p)}</span>}<span className="lesson-price">{p.price == null ? "가격 미정" : shareSum(p) != null ? "총 " + won(shareSum(p)) : won(p.price)}</span>{shareSum(p) != null && <span className="small muted">1인 {won(p.price)}</span>}{p.note && <span className="small muted">{p.note}</span>}
          </button>)}</div>
        </div>)}
      </>}
      {sell && <SellSheet product={sell} onClose={() => setSell(null)} />}
    </Card>
  );
}

/* ───────── 계약서 · 자필 서명 ─────────
   계약서(contract_forms)는 상품 관리 › 계약 관리에서 여러 개 만들고, 상품마다 하나를 고름(products.formId). 팔 때의 계약서가 packages.formId에 남음. 사업자 정보(contract_biz)는 센터에 하나. 상품 조건은 양식에 적지 않고 판매한 상품(packages)에서 자동으로 들어감.
   서명 전에는 서버가 지금 조건으로 내용을 만들고(get_contract), 회원이 서명하면 그 내용이 그대로 굳음(contracts). 화면은 회원과 직원이 같은 ContractSheet를 씀 */
const dotDate = (d) => String(d).slice(0, 10).replace(/-/g, ".");
const kOf = (db, p) => (db.contracts || []).find((k) => k.packageId === p.id && !k.voidedAt) || null; // 지금 유효한 서명
const formsFor = (db, kind, cids) => (db.forms || []).filter((f) => f.kind === kind && f.active && cids.includes(f.centerId)); // 지금 붙일 수 있는 계약서
const formOf = (db, id) => (db.forms || []).find((f) => f.id === id);
const FORM_KIND = { count: "횟수제", period: "기간제" };
const formText = (db, g) => { const f = formOf(db, g.formId); return !f ? "계약서 없음" : f.active ? "계약서: " + f.name : `계약서 꺼짐: ${f.name}`; };
const needSign = (db, p) => p.contractOn && !kOf(db, p);
const CONTRACT_INFO = [["name", "상호"], ["owner", "대표자"], ["bizNo", "사업자등록번호"], ["addr", "주소"], ["tel", "전화"]];
// 처음 여는 양식의 초안. [ ]는 센터가 채워야 저장됨 (서버도 막음)
const CONTRACT_DRAFT = `제1조 (계약 내용)
센터는 회원에게 위 표의 상품을 제공하고, 회원은 표에 적힌 금액을 결제합니다.

제2조 (이용 기간)
수업은 종료일까지 쓸 수 있습니다. 종료일이 지나면 남은 횟수는 쓸 수 없으며, 기한을 늘리려면 종료일 전에 센터와 정해야 합니다.

제3조 (예약 변경과 취소)
수업을 바꾸거나 취소하려면 수업 시작 [ ]시간 전까지 알려야 합니다. 그 뒤에 취소하거나 알리지 않고 오지 않으면 1회를 이용한 것으로 봅니다.

제4조 (이용 정지)
회원이 질병, 부상, 출장 등으로 수업을 받을 수 없으면 최대 [ ]일까지 이용을 멈출 수 있고, 멈춘 만큼 종료일을 늘립니다.

제5조 (중도 해지와 환급)
1. 회원은 기간 중 언제든 계약을 해지할 수 있습니다.
2. 회원 사정으로 해지하면 실제 결제 금액에서 이용한 횟수의 금액과 위약금(실제 결제 금액의 10%)을 빼고 돌려드립니다. 1회 금액은 실제 결제 금액을 전체 횟수로 나눈 금액입니다.
3. 센터 사정으로 수업을 계속할 수 없으면 실제 결제 금액에서 이용한 횟수의 금액만 빼고, 실제 결제 금액의 10%를 더해 돌려드립니다.
4. 환급금은 해지 사유가 생긴 날부터 3영업일 안에 돌려드립니다.

제6조 (휴업과 폐업)
센터가 휴업하거나 폐업하려면 예정일 14일 전까지 회원에게 알립니다.

제7조 (건강과 안전)
회원은 질병, 부상, 임신 등 운동에 영향을 주는 사항을 미리 알려야 합니다. 센터의 잘못으로 회원이 다치면 센터가 책임집니다.

제8조 (그 밖의 사항)
이 계약서에 없는 내용은 관계 법령과 공정거래위원회 표준약관에 따릅니다.`;
// 기간제 초안: 이용 기간·정지·환급만 다름. 홀딩 일수와 환급 계산은 센터 규정이라 빈칸
const swapPart = (t, from, to, body) => t.slice(0, t.indexOf(from)) + body + t.slice(t.indexOf(to));
const PERIOD_DRAFT = swapPart(swapPart(CONTRACT_DRAFT, "제2조", "제3조", `제2조 (이용 기간)
회원은 위 표의 기간 동안 센터를 이용할 수 있습니다. 종료일이 지나면 이용할 수 없으며, 기한을 늘리려면 종료일 전에 센터와 정해야 합니다.

`), "제3조", "제6조", `제3조 (예약 변경과 취소)
예약한 수업을 바꾸거나 취소하려면 수업 시작 [ ]시간 전까지 알려야 합니다.

제4조 (이용 정지)
회원이 질병, 부상, 출장 등으로 이용할 수 없으면 최대 [ ]일까지 이용을 멈출 수 있고, 멈춘 만큼 종료일을 늘립니다.

제5조 (중도 해지와 환급)
1. 회원은 기간 중 언제든 계약을 해지할 수 있습니다.
2. 회원 사정으로 해지하면 실제 결제 금액에서 이미 이용한 기간의 금액과 위약금(실제 결제 금액의 [ ]%)을 빼고 돌려드립니다. 이용한 기간의 금액은 [ ] 계산합니다.
3. 센터 사정으로 이용을 계속할 수 없으면 실제 결제 금액에서 이미 이용한 기간의 금액만 빼고, 실제 결제 금액의 [ ]%를 더해 돌려드립니다.
4. 환급금은 해지 사유가 생긴 날부터 3영업일 안에 돌려드립니다.

`);

/* 계약 내용 글. ==이렇게== 감싼 곳은 강조색으로, 조 제목은 굵게 보여 줌 */
const hasMark = (t) => /==[^=]+==/.test(t || "");
const ContractText = ({ text }) => <div className="ctext">{String(text || "").split("\n").map((l, i) => {
  const parts = l.split(/==([^=]+)==/).map((x, j) => (j % 2 ? <mark key={j}>{x}</mark> : x)), sub = /^\s+/.test(l);
  return <div key={i} className={!l.trim() ? "gap" : /^(제\d+조|\d+\. [^.]{1,20}$)/.test(l) ? "h" : sub ? "sub" : undefined}>{parts}</div>;
})}</div>;
// 다른 프로그램에서 옮겨 온 수강권: total은 옮길 때 남은 횟수라 처음 등록한 횟수를 같이 보여 줌
const movedPkg = (p) => !!p.firstTotal && p.firstTotal !== p.total;
function ContractDoc({ doc }) {
  const c = doc.center || {}, m = doc.member || {}, p = doc.product || {}, t = doc.terms || {}, of = t.of ? <> (처음 등록한 {t.of}회 기준)</> : null;
  const row = (k, v) => (v ? <tr><th>{k}</th><td>{v}</td></tr> : null);
  return (
    <div className="cdoc" id="k-doc">
      <table><tbody>
        {row("상품", p.name)}{p.kind === "period" ? row("이용 방식", "기간제") : row("수업 수", movedPkg(p) ? `${p.firstTotal}회 (옮길 때 ${p.total}회 남음)` : p.total + "회")}{row("기간", `${dotDate(p.startsOn)} ~ ${dotDate(p.expiresOn)}`)}{(doc.product.rentals || []).map((x, i) => <React.Fragment key={i}>{row(i ? " " : "포함된 대여권", `${x.name} · ${dotDate(x.startsOn)} ~ ${dotDate(x.expiresOn)}`)}</React.Fragment>)}
        {row(p.share === "lesson" ? "결제 금액 (1인)" : "결제 금액", p.price == null ? "아직 정하지 않음" : won(p.price))}{t.cancel != null && row("취소·변경", <><mark>{t.cancel ? `최대 ${t.cancel}회` : "없음"}</mark>{of}</>)}{t.hold != null && row("홀딩", <><mark>{t.hold ? `최대 ${t.hold}일` : "없음"}</mark>{of}</>)}{row("공유", shareText(p))}{row("판매일", dotDate(doc.soldOn))}
        {row("회원", [m.name, m.phone].filter(Boolean).join(" · "))}{row("센터", c.center)}{CONTRACT_INFO.map(([k, l]) => <React.Fragment key={k}>{row(l, c[k])}</React.Fragment>)}
      </tbody></table>
      <ContractText text={doc.body} />
    </div>
  );
}
/* 손가락·펜·마우스로 쓰는 서명 칸. 다 쓰면 흰 바탕에 검은 글씨 그림(PNG)으로 넘김 */
function SignPad({ onChange }) {
  const ref = useRef(null), st = useRef({ on: null, len: 0, x: 0, y: 0 }), [has, setHas] = useState(false);
  const clear = () => { const c = ref.current, g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); st.current = { on: null, len: 0, x: 0, y: 0 }; setHas(false); onChange(null); };
  useEffect(clear, []);
  const at = (e) => { const c = ref.current, r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  const down = (e) => { if (st.current.on != null || e.button > 0) return; e.preventDefault(); try { ref.current.setPointerCapture(e.pointerId); } catch (x) {} const [x, y] = at(e); Object.assign(st.current, { on: e.pointerId, x, y }); setHas(true); };
  const move = (e) => {
    const s = st.current; if (s.on !== e.pointerId) return;
    const g = ref.current.getContext("2d"), [x, y] = at(e); g.strokeStyle = "#111"; g.lineWidth = 5; g.lineCap = g.lineJoin = "round";
    g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(x, y); g.stroke(); s.len += Math.hypot(x - s.x, y - s.y); s.x = x; s.y = y;
  };
  const up = (e) => { const s = st.current; if (s.on !== e.pointerId) return; s.on = null; onChange(s.len > 120 ? ref.current.toDataURL("image/png") : null); }; // 점 하나만 찍은 것은 서명으로 안 봄
  return (
    <div className="signpad">
      <canvas ref={ref} id="k-pad" width="900" height="360" aria-label="서명 칸" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {!has && <span className="signhint" aria-hidden="true">여기에 손가락으로 서명해 주세요</span>}
      {has && <button type="button" className="textbtn sub" id="k-clear" onClick={clear}>다시 쓰기</button>}
    </div>
  );
}
// 서명한 뒤 상품에서 바뀐 것 (계약서는 그대로 두고 알려만 줌)
function changedSince(doc, p, db) {
  const q = doc.product || {}, out = [];
  if (isCount(p) && q.total !== p.total) out.push(`수업 수 ${p.total}회`);
  if (q.startsOn !== p.startsOn) out.push(`시작일 ${dotDate(p.startsOn)}`);
  if (q.expiresOn !== p.expiresOn) out.push(`종료일 ${dotDate(p.expiresOn)}`);
  if (q.price !== p.price) out.push("금액 " + (p.price == null ? "미정" : won(p.price)));
  const now = (db.packages || []).filter((x) => x.bundleId === p.id).map((x) => x.productName), gone = (q.rentals || []).filter((x) => !now.includes(x.name));
  if (gone.length) out.push("지운 대여권 " + gone.map((x) => x.name).join(", "));
  return out;
}
/* 계약서 창. p: 상품(서명 전이면 필수), k: 서명한 계약서. 회원 본인이고 서명 전이면 아래에 서명 칸 */
function ContractSheet({ p, k, mine, onVoid, onClose }) {
  const { db, srv } = useStore();
  const [v, setV] = useState(null), [err, setErr] = useState(""), [agree, setAgree] = useState(false), [sig, setSig] = useState(null), [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [n, setN] = useState(0);
  useEffect(() => {
    let live = true; setV(null); setErr("");
    (k ? srv.sb.from("contracts").select("*").eq("id", k.id).single() : srv.sb.rpc("get_contract", { pid: p.id })).then(({ data, error }) => { if (!live) return; if (error) setErr(errMsg(error)); else setV(data); });
    return () => { live = false; };
  }, [n]);
  const sign = async () => {
    setBusy(true); const { error } = await srv.sb.rpc("sign_contract", { pid: p.id, seen: v.hash, sig });
    if (error) { setBusy(false); alertMsg(errMsg(error)); if (/contract_changed/.test(error.message || "")) { setAgree(false); setSig(null); setN(n + 1); srv.reload(); } return; }
    await srv.reload(); alertMsg("계약서에 서명했어요. 내 정보에서 언제든 다시 볼 수 있어요."); onClose();
  };
  const diff = k && p && !k.voidedAt && v ? changedSince(v.doc, p, db) : [];
  return (
    <Modal title="계약서" id="contract" wide onClose={onClose}>
      {err ? <p className="small warn" id="k-err">{err}</p> : !v ? <p className="small muted">불러오는 중…</p> : <>
        {k && k.voidedAt && <p className="small warn">{dotDate(iso(new Date(k.voidedAt)))}부터 쓰지 않는 예전 계약서예요.</p>}
        <ContractDoc doc={v.doc} />
        {diff.length > 0 && <p className="small warn" id="k-diff">서명한 뒤 상품이 바뀌었어요: {diff.join(", ")}</p>}
        {k ? <div className="signed" id="k-signed"><span className="small muted">{dotDate(iso(new Date(v.signed_at)))} {hm(new Date(v.signed_at))} 자필 서명</span><img src={v.signature} alt={`${(v.doc.member || {}).name || "회원"} 회원의 서명`} /></div>
          : v.doc.product.price == null ? <p className="small warn" id="k-noprice">{mine ? "센터가 결제 금액을 적으면 서명할 수 있어요." : "판매 가격을 적어야 회원이 서명할 수 있어요. 보유 상품의 ‘수정’에서 적어 주세요."}</p>
          : !mine ? <p className="small muted" id="k-wait">아직 회원이 서명하지 않았어요. 회원 앱의 내 정보에서 서명해요.</p>
          : <div className="signbox">
            <label className="check"><input type="checkbox" id="k-agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>{hasMark(v.doc.body) ? "색으로 강조된 부분을 포함해 " : ""}계약 내용을 모두 확인했고 동의해요</span></label>
            <SignPad key={n} onChange={setSig} />
            <button className="btn wide" id="k-sign" disabled={busy || !agree || !sig} onClick={sign}>{busy ? "잠시만요…" : "서명하기"}</button>
          </div>}
        {onVoid && k && p && !k.voidedAt && (ask ? <div className="row wrap"><span className="small">{p.formId ? "지금 상품 조건으로 다시 서명을 요청해요." : "쓰던 계약서가 지워져서, 누른 뒤 ‘계약서 서명 요청’에서 계약서를 새로 골라야 해요."} 이 계약서는 지난 계약서로 남아요.</span><button className="btn small" id="k-void-ok" disabled={busy} onClick={async () => { setBusy(true); const ok = await onVoid(k); setBusy(false); if (ok !== null) onClose(); }}>{p.formId ? "다시 요청" : "다시 받기"}</button><button className="btn ghost small" onClick={() => setAsk(false)}>취소</button></div>
          : <button className="textbtn sub" id="k-void" onClick={() => setAsk(true)}>다시 서명 받기</button>)}
      </>}
    </Modal>
  );
}
// 상품 한 줄의 계약서 단추 (회원·직원 같이 씀)
const ContractBtn = ({ p, mine, onOpen }) => {
  const { db } = useStore(), k = kOf(db, p);
  if (!k && !p.contractOn) return null;
  return <button type="button" className={"textbtn" + (k || !mine || p.price == null ? " sub" : "")} data-act="contract" onClick={() => onOpen({ p, k })}>{k ? "계약서 보기" : mine ? (p.price == null ? "계약서 보기 · 금액 확인 중" : "계약서 확인하고 서명") : "계약서 · 서명 전"}</button>;
};
// 지운 상품의 계약서와 다시 서명해서 안 쓰는 계약서
function OldContracts({ mid, onOpen }) {
  const { db } = useStore(), has = new Set((db.packages || []).map((p) => p.id));
  const old = (db.contracts || []).filter((k) => k.memberId === mid && (k.voidedAt || !has.has(k.packageId)));
  if (!old.length) return null;
  return <div id="k-old"><p className="small muted">지난 계약서</p>{old.map((k) => <button key={k.id} type="button" className="textbtn sub oldk" onClick={() => onOpen({ k })}>{k.title} · {dotDate(iso(new Date(k.signedAt)))} 서명</button>)}</div>;
}
/* ── 상품 관리 › 계약 관리 (관리자) ── */
const cleanHold = (h) => (h || []).filter(([a, b]) => a !== "" || b !== "");
const cleanRules = (r, kind) => { const o = {}, k = kind === "period" ? "holdDays" : "hold", hold = cleanHold(r[k]); if (kind !== "period" && r.cancelPct != null && r.cancelPct !== "") o.cancelPct = r.cancelPct; if (hold.length) o[k] = hold; return o; };
/* 사업자 정보: 센터에 하나, 모든 계약서가 같이 씀 */
function BizCard({ info, reload }) {
  const { srv } = useStore(), [f, setF] = useState(null), [busy, setBusy] = useState(false), ed = may(srv, "ctr.edit"), has = !!info.name;
  const save = async () => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.rpc("save_contract_biz", { c: srv.act, inf: f })); setBusy(false); if (ok !== null) { setF(null); reload(); } };
  return (
    <Card title="사업자 정보" right={ed && !f && <button type="button" className="textbtn" id="biz-edit" onClick={() => setF({ ...info })}>{has ? "수정" : "적기"}</button>}>
      {f ? <div className="form" id="biz-form">
        <div className="form cols">{CONTRACT_INFO.map(([k, l]) => <Field key={k} label={l}><input id={"cf-" + k} maxLength={120} value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}</div>
        <div className="row"><button className="btn" id="biz-save" disabled={busy || !(f.name || "").trim()} onClick={save}>저장</button><button className="btn ghost small" onClick={() => setF(null)}>취소</button></div>
      </div> : <p className="small muted" id="biz-sum">{has ? CONTRACT_INFO.map(([k]) => info[k]).filter(Boolean).join(" · ") : "상호를 적어야 계약서를 쓸 수 있어요."}{has && <><br />모든 계약서에 똑같이 들어가요.</>}</p>}
    </Card>
  );
}
/* 계약서 하나 쓰기. rules는 상품 횟수나 기간마다 달라지는 기준이고, 회원 계약서의 표에 계산해서 보여 줌. fixed: 쓰는 곳이 있어 이용 방식을 못 바꿈 */
function FormEditor({ init, fixed, biz, onSaved, onCancel }) {
  const { srv } = useStore();
  const [f, setF] = useState(init), [busy, setBusy] = useState(false), [pre, setPre] = useState(false), area = useRef(null);
  const blanks = (f.body.match(/\[\s*\]/g) || []).length, period = f.kind === "period", hk = period ? "holdDays" : "hold";
  const save = async (act) => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.rpc("save_contract_form", { c: srv.act, fid: f.id || null, nm: f.name, knd: f.kind, txt: f.body, act, rul: cleanRules(f.rules, f.kind) })); setBusy(false); if (ok !== null) { alertMsg("계약서를 저장했어요."); onSaved(); } };
  // 고른 글을 강조하거나, 이미 강조된 글이면 풀기. 여러 줄을 고르면 줄마다 따로
  const mark = () => {
    const el = area.current, a = el.selectionStart, b = el.selectionEnd, t = f.body.slice(a, b); if (!t.trim()) { alertMsg("강조할 글을 먼저 골라 주세요."); return; }
    const out = t.includes("==") ? t.replace(/==/g, "") : t.split("\n").map((l) => l.replace(/^(\s*)(.*?\S)(\s*)$/, "$1==$2==$3")).join("\n");
    setF({ ...f, body: f.body.slice(0, a) + out + f.body.slice(b) });
  };
  const rule = (x) => setF({ ...f, rules: { ...f.rules, ...x } }), holds = f.rules[hk] && f.rules[hk].length ? f.rules[hk] : [["", ""]];
  const setHold = (i, j) => (e) => rule({ [hk]: holds.map((h, k) => (k === i ? h.map((y, l) => (l === j ? e.target.value.replace(/\D/g, "") : y)) : h)) });
  const off = busy || blanks > 0 || !f.body.trim() || !f.name.trim();
  // 처음 쓰는 초안 그대로면 이용 방식에 맞는 초안으로 바꿔 줌
  const setKind = (k) => k !== f.kind && setF({ ...f, kind: k, body: f.body === CONTRACT_DRAFT || f.body === PERIOD_DRAFT ? (k === "period" ? PERIOD_DRAFT : CONTRACT_DRAFT) : f.body });
  return (
    <div className="form" id="cf-form">
      <Field label="계약서 이름" hint="상품을 만들 때 고르는 이름이에요. 회원에게는 보이지 않아요."><input id="cf-title" value={f.name} maxLength={40} placeholder={period ? "예: 기간제 회원권 계약서" : "예: 개인 레슨 계약서"} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <div className="field" id="cf-kind"><span>쓰는 회원권</span>{fixed ? <b>{FORM_KIND[f.kind]} <span className="small muted">쓰고 있어서 바꿀 수 없어요</span></b> : <Seg small value={f.kind} options={Object.entries(FORM_KIND)} onChange={setKind} />}</div>
      <p className="small muted">상품 이름, {period ? "" : "수업 수, "}기간, 결제 금액, 포함된 대여권, 회원 이름은 계약서 맨 위에 자동으로 들어가요.</p>
      <div className="field"><span>{period ? "기간마다" : "횟수마다"} 다른 기준 (계약서 표에 상품에 맞게 계산해서 보여요)</span>
        {!period && <div className="cfrule"><span>취소·변경은 전체 횟수의</span><input id="cf-cancel" inputMode="numeric" maxLength={3} aria-label="취소·변경 비율" value={f.rules.cancelPct ?? ""} onChange={(e) => rule({ cancelPct: e.target.value.replace(/\D/g, "") })} /><span>%까지</span></div>}
        {holds.map((h, i) => <div className="cfrule" key={i}><span>홀딩은</span><input data-hold={i + "-n"} inputMode="numeric" maxLength={period ? 4 : 3} aria-label={period ? "홀딩 기준 기간(일)" : "홀딩 기준 횟수"} value={h[0]} onChange={setHold(i, 0)} /><span>{period ? "일 상품부터" : "회부터"}</span><input data-hold={i + "-d"} inputMode="numeric" maxLength={3} aria-label="홀딩 일수" value={h[1]} onChange={setHold(i, 1)} /><span>일</span></div>)}
        {period && <em>한 달은 30일로 계산해요. 3개월 상품이면 90을 적어 주세요.</em>}
        {holds.length < 10 && <button type="button" className="textbtn sub" id="cf-hold-add" onClick={() => rule({ [hk]: [...holds, ["", ""]] })}>홀딩 기준 추가</button>}</div>
      <div className="field"><label htmlFor="cf-body">계약 내용</label>
        <span className="row nowrap textbtns">{!pre && <button type="button" className="textbtn" id="cf-mark" onMouseDown={(e) => e.preventDefault()} onClick={mark}>고른 글 강조</button>}<button type="button" className="textbtn sub" id="cf-pre" onClick={() => setPre(!pre)}>{pre ? "글 고치기" : "회원 화면으로 보기"}</button></span>
        {pre ? <div className="cdoc" id="cf-preview"><ContractText text={f.body} /></div> : <textarea ref={area} id="cf-body" rows="18" maxLength={20000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />}
        {!pre && <span className="small muted">==이렇게== 두 등호로 감싼 글은 회원 계약서에서 색으로 강조돼요.</span>}</div>
      {f.draft && <p className="small muted">초안은 예시예요. 센터 규정에 맞게 고치고, 쓰기 전에 전문가에게 확인받는 것을 권해요.</p>}
      {blanks > 0 && <p className="small warn" id="cf-blank">[ ] 빈칸 {blanks}곳을 채워 주세요.</p>}
      {!f.id && !biz && <p className="small warn" id="cf-nobiz">사업자 정보에 상호를 적기 전에는 꺼 둔 채로만 저장할 수 있어요.</p>}
      <div className="row wrap">{f.id ? <button className="btn" id="cf-save" disabled={off} onClick={() => save(f.active)}>저장</button>
        : <><button className="btn" id="cf-save" disabled={off || !biz} onClick={() => save(true)}>저장하고 사용</button><button className="btn ghost small" id="cf-save-off" disabled={off} onClick={() => save(false)}>꺼 둔 채 저장</button></>}<button className="btn ghost small" onClick={onCancel}>취소</button></div>
    </div>
  );
}
function ContractAdmin() {
  const { db, srv } = useStore();
  const [data, setData] = useState(null), [n, setN] = useState(0), [f, setF] = useState(null), [adding, setAdding] = useState(false), [open, setOpen] = useState(null), [ask, setAsk] = useState(null), [busy, setBusy] = useState(false);
  const list = (db.forms || []).filter((x) => x.centerId === srv.act), reload = () => setN((x) => x + 1), ed = may(srv, "ctr.edit"), add = may(srv, "ctr.add"), rm = may(srv, "ctr.del");
  useEffect(() => { let live = true; Promise.all([srv.sb.from("contract_biz").select("*").eq("center_id", srv.act), srv.sb.from("contract_forms").select("*").eq("center_id", srv.act)]).then(([b, c]) => { if (live) setData(b.error || c.error ? { bad: errMsg(b.error || c.error) } : { info: ((b.data || [])[0] || {}).info || {}, full: new Map((c.data || []).map((x) => [x.id, x])) }); }); return () => { live = false; }; }, [n]);
  if (!data) return <p className="small muted">불러오는 중…</p>;
  if (data.bad) return <Card title="계약 관리"><p className="small warn">{data.bad}</p></Card>;
  const biz = !!data.info.name, prods = (id) => (db.products || []).filter((p) => p.formId === id), waits = (id) => (db.packages || []).filter((p) => p.formId === id && needSign(db, p));
  const start = (x) => { setAdding(false); setAsk(null); setOpen(null); setF(x); }, close = () => setF(null), saved = () => { setF(null); reload(); };
  const run = async (fn) => { setBusy(true); const ok = await runSrv(srv, fn); setBusy(false); setAsk(null); if (ok !== null) reload(); };
  const draft = (kind) => start({ name: "", kind, body: kind === "period" ? PERIOD_DRAFT : CONTRACT_DRAFT, rules: {}, draft: true });
  const copy = (x) => { const r = data.full.get(x.id); if (r) start({ name: (x.name + " 복사").slice(0, 40), kind: r.kind, body: r.body, rules: r.rules || {} }); };
  const edit = (x) => { const r = data.full.get(x.id); if (r) start({ id: r.id, name: r.name, kind: r.kind, body: r.body, rules: r.rules || {}, active: r.active }); };
  const editor = f && <FormEditor key={f.id || f.kind + f.name} init={f} fixed={!!f.id && (prods(f.id).length > 0 || waits(f.id).length > 0)} biz={biz} onSaved={saved} onCancel={close} />;
  return (
    <>
      <BizCard info={data.info} reload={reload} />
      <Card title={`계약서 · ${list.length}개`} right={add && <AddText id="cf-new" open={adding || (f && !f.id)} onClick={() => { const on = adding || (f && !f.id); setF(null); setAdding(!on); }} />}>
        {adding && <div className="pkgform" id="cf-start"><p className="small muted">무엇으로 시작할까요?</p><div className="chips">
          <button type="button" className="chip tog" data-start="count" onClick={() => draft("count")}>횟수제 초안</button><button type="button" className="chip tog" data-start="period" onClick={() => draft("period")}>기간제 초안</button>
          {list.map((x) => <button key={x.id} type="button" className="chip tog" data-copy={x.name} onClick={() => copy(x)}>‘{x.name}’ 복사</button>)}</div></div>}
        {f && !f.id && editor}
        {list.length > 0 && <ul className="mlist" id="cf-list">{list.map((x) => { const ps = prods(x.id), ws = waits(x.id), used = ps.length + ws.length > 0; return <li key={x.id} data-form={x.name} className={x.active ? "" : "used"}>
          {f && f.id === x.id ? editor : <>
            <button type="button" className="mrow prow" aria-expanded={open === x.id} onClick={() => { setAsk(null); setOpen(open === x.id ? null : x.id); }}>
              <span className="mname">{x.name}</span><span className="mlast"><span className={"small " + (x.active ? "gold" : "muted")}>{x.active ? "사용 중" : "사용 안 함"}</span><i className="chev" aria-hidden="true">⌄</i></span>
              <span className="muted small">{FORM_KIND[x.kind]} · {ps.length ? `상품 ${ps.length}개` : "쓰는 상품 없음"}{ws.length ? ` · 서명 전 ${ws.length}건` : ""}</span></button>
            {open === x.id && <div className="prowx">
              {ps.length > 0 && <p className="small muted">쓰는 상품: {ps.map((p) => p.name).join(", ")}</p>}
              {!x.active && ps.length > 0 && <p className="small muted">꺼져 있어서 이 상품들은 계약서 없이 팔려요.</p>}
              {ask === x.id ? (used ? <span className="row wrap" id="cf-inuse"><span className="small warn">{ps.length ? `상품 ${ps.length}개가 쓰고 있어요. 상품 생성에서 다른 계약서로 바꾼 뒤 지워 주세요.` : `서명을 기다리는 회원이 있어요: ${[...new Set(ws.map((p) => (db.members.find((m) => m.id === p.memberId) || {}).name || "회원"))].join(", ")}`}</span><button className="btn ghost small" onClick={() => setAsk(null)}>닫기</button></span>
                : <span className="row wrap"><span className="small">이 계약서를 지워요. 이미 서명한 계약서는 남아요.</span><button className="btn danger small" id="cf-del-ok" disabled={busy} onClick={() => run(() => srv.sb.rpc("delete_contract_form", { fid: x.id }))}>삭제</button><button className="btn ghost small" onClick={() => setAsk(null)}>취소</button></span>)
                : <span className="row wrap textbtns">{ed && <><button className="textbtn" data-act="cf-edit" onClick={() => edit(x)}>수정</button><button className="textbtn sub" data-act="cf-active" disabled={busy} onClick={() => run(() => srv.sb.rpc("set_contract_form_active", { fid: x.id, act: !x.active }))}>{x.active ? "사용 안 하기" : "사용하기"}</button></>}{add && <button className="textbtn sub" data-act="cf-copy" onClick={() => copy(x)}>복사</button>}{rm && <button className="textbtn sub" data-act="cf-del" onClick={() => setAsk(x.id)}>삭제</button>}</span>}
            </div>}
          </>}</li>; })}</ul>}
        {!list.length && !f && !adding && <p className="small muted">아직 계약서가 없어요.{add ? " ‘추가+’를 눌러 만들어 주세요." : ""}</p>}
        <p className="small muted">상품 생성에서 상품마다 계약서를 골라요. 이미 서명한 계약서는 여기서 고쳐도 바뀌지 않아요.</p>
      </Card>
    </>
  );
}

/* 회원 본인 › 내 정보 맨 위: 내 상품 (보기만). 숫자는 직원의 보유 상품과 같은 pkgStats */
const myPacks = (db, m) => (db.packages || []).filter((p) => p.memberId === m.id).map((p) => pkgStats(db, p)).sort((a, b) => b.startsOn.localeCompare(a.startsOn) || String(b.createdAt).localeCompare(String(a.createdAt)));
const packLive = (p) => p.live;
function MyProducts({ m }) {
  const { db, srv } = useStore();
  const all = myPacks(db, m), live = all.filter((p) => packLive(p) || needSign(db, p)), done = all.filter((p) => !live.includes(p));
  const [open, setOpen] = useState(null), [old, setOld] = useState(false), many = new Set(all.map((p) => p.centerId)).size > 1;
  useTabCmd("tempt-contract", (x) => { const p = (db.packages || []).find((q) => q.id === x.id); if (p && (p.contractOn || kOf(db, p))) setOpen({ p, k: kOf(db, p) }); });
  const passes = live.filter((p) => !isRental(p)), rents = live.filter(isRental);
  const row = (p) => <li key={p.id} data-my={p.id}><span>
    <b className="gold">{pkgName(p)}</b>{p.expired ? <span className="pill bad ml1">기한 만료</span> : isCount(p) && !p.remain ? <span className="pill ml1">다 씀</span> : p.daysLeft <= 7 ? <span className="pill ml1">D-{p.daysLeft}</span> : null}
    <span className="small pkg-dates">{dotDate(p.startsOn)} ~ {dotDate(p.expiresOn)}</span>
    <span className="small muted">{isRental(p) ? "대여권" : isCount(p) ? (movedPkg(p) ? `처음 ${p.firstTotal}회 중 옮길 때 ${p.total}회 남음` : `전체 ${p.total}회`) : "기간제"}{!isRental(p) && (isCount(p) || p.bookable) ? ` · 이용 ${p.used}회` : ""}{p.future ? ` · 예정 ${p.future}회` : ""}{p.bundleId ? " · 회원권에 포함" : p.price != null ? " · " + won(p.price) : ""}{many && srv.centerNames[p.centerId] ? " · " + srv.centerNames[p.centerId] : ""}</span></span>
    <b className="nowrap myleft">{isCount(p) ? `${p.remain}회 남음` : p.expired ? "끝남" : `${p.daysLeft}일 남음`}</b><ContractBtn p={p} mine onOpen={setOpen} />
  </li>;
  return (
    <Card title="내 상품">
      {!all.length && <p className="small muted" id="my-empty">등록한 상품이 없어요. 센터에서 상품을 등록하면 여기에 보여요.</p>}
      {passes.length > 0 && <ul className="clist pkglist" id="my-list">{passes.map(row)}</ul>}
      {rents.length > 0 && <><p className="small muted pkg-sub">대여권</p><ul className="clist pkglist" id="my-rents">{rents.map(row)}</ul></>}
      {all.length > 0 && !live.length && <p className="small muted">지금 쓰는 상품이 없어요.</p>}
      {done.length > 0 && <><button type="button" className="textbtn sub" id="my-done" aria-expanded={old} onClick={() => setOld(!old)}>{old ? "끝난 상품 접기" : `끝난 상품 ${done.length}개 보기`}</button>{old && <ul className="clist pkglist" id="my-done-list">{done.map(row)}</ul>}</>}
      <OldContracts mid={m.id} onOpen={setOpen} />
      {open && <ContractSheet {...open} mine onClose={() => setOpen(null)} />}
    </Card>
  );
}
/* 회원 홈의 한 줄: 먼저 끝나는 상품과 서명할 계약서. 누르면 내 정보 */
function MyProductLine({ m, go }) {
  const { db } = useStore(), all = myPacks(db, m), live = all.filter((x) => packLive(x) && !isRental(x)).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn)), p = live[0], n = all.filter((x) => needSign(db, x) && x.price != null).length;
  if (!p && !n) return null;
  return <button type="button" className={"myline" + (n ? " todo" : "")} id="home-product" onClick={() => go("member")}>
    <span>{p && <span className="ml-a"><b>{pkgName(p)}</b> {isCount(p) ? `${p.remain}회` : `${p.daysLeft}일`} 남음 · {mdText(p.expiresOn)}까지{live.length > 1 ? ` 외 ${live.length - 1}개` : ""}</span>}{n > 0 && <span className="ml-b">서명할 계약서가 {n}개 있어요</span>}</span><i aria-hidden="true">›</i></button>;
}

/* 회원 정보 › 보유 상품: 판매한 상품, 남은 세션, 시작일·종료일 고치기 */
function PackageCard({ m }) {
  const { db, srv } = useStore();
  const me = srv.user.id, seen = pkgSeen(db, srv, m.id), st = poolStats(db, seen.filter(forLesson), looseOf(db, m.id, (t) => t === me || srv.master || teachCenters(db, t, m.id).some((c) => srv.myCenters.some((x) => x.id === c))), me);
  const byStart = (a, b) => (b.startsOn + b.createdAt).localeCompare(a.startsOn + a.createdAt), list = seen.filter((p) => !isRental(p)).map((p) => pkgStats(db, p)).sort(byStart), rents = seen.filter(isRental).map((p) => pkgStats(db, p)).sort(byStart), late = st.expired ? st.remain : 0, { loose, canBook } = st;
  const [sell, setSell] = useState(false), [busy, setBusy] = useState(false), [edit, setEdit] = useState(null), [ask, setAsk] = useState(null), [kon, setKon] = useState(null);
  const see = (k) => may(srv, k, m);
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  const good = edit && (!edit.cnt || isInt(edit.total, 1, 500)) && edit.startsOn && edit.expiresOn && edit.expiresOn >= edit.startsOn && priceOk(edit.price);
  // 종료일만 늘릴 때는 처음 계획한 소진 속도를 그대로 둠
  const save = async (p) => { setBusy(true); const plan = isCount(p) ? { total: +edit.total, ...(edit.startsOn !== p.startsOn || +edit.total !== p.total ? { per_days: perDaysOf(edit) } : {}) } : {}; const ok = await runSrv(srv, () => srv.sb.from("packages").update({ starts_on: edit.startsOn, expires_on: edit.expiresOn, ...(p.bundleId ? {} : { price: toPrice(edit.price) }), ...plan }).eq("id", p.id)); setBusy(false); if (ok) setEdit(null); };
  const del = async (p) => { setBusy(true); await runSrv(srv, () => srv.sb.from("packages").delete().eq("id", p.id)); setBusy(false); setAsk(null); };
  const [sign, setSign] = useState(null); // 서명 요청할 상품과 고른 계약서
  const signForms = (p) => formsFor(db, p.kind, [p.centerId]);
  const openSign = (p) => { const L = signForms(p), g = (db.products || []).find((x) => x.id === p.productId); if (!L.length) { alertMsg(`사용 중인 ${FORM_KIND[p.kind]} 계약서가 없어요. 관리자가 상품 관리 › 계약 관리에서 만들거나 켜야 해요.`); return; } setSign({ id: p.id, form: (L.find((x) => g && x.id === g.formId) || (L.length === 1 ? L[0] : {})).id || "" }); };
  const askSign = async (p) => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.from("packages").update({ contract_on: true, form_id: sign.form }).eq("id", p.id)); setBusy(false); if (ok) { setSign(null); alertMsg(p.price == null ? "계약서를 붙였어요. 판매 가격을 적으면 회원에게 서명 요청이 가요." : "회원에게 서명을 요청했어요."); } };
  const voidK = (k) => runSrv(srv, () => srv.sb.rpc("void_contract", { kid: k.id }));
  return (
    <Card title="보유 상품" right={see("lesson.sell") && <AddText id="pkg-new" aria-label="상품 추가" onClick={() => setSell(true)} />}>
      {st.list.length ? <div className="kv3" id="pkg-sum">
        <div><b>{st.remain}</b><span>남은 세션</span></div>
        <div><b>{st.future}</b><span>예정 수업</span></div>
        <div><b className={canBook <= 0 ? "warnc" : ""}>{leftText(canBook)}</b><span>더 잡을 수 있는 수</span></div>
      </div> : list.length || rents.length ? null : <p className="small muted">아직 판매한 상품이 없어요. 상품을 판매하면 수업 일정이 지날 때마다 1회씩 자동으로 소진돼요.</p>}
      {[["pkg-list", list], ["rent-list", rents]].map(([lid, L]) => L.length > 0 && <React.Fragment key={lid}>{lid === "rent-list" && <p className="small muted pkg-sub">대여권</p>}<ul className="clist pkglist" id={lid}>{L.map((p) => <li key={p.id} data-pkg={p.total} data-name={p.productName}>
        {edit && edit.id === p.id ? <div className="pkgform" id="pkg-edit">
          <b className="gold">{p.productName || p.total + "회 수업"}</b>
          <div className="form cols">
            <Field label="시작일"><input id="pe-start" type="date" value={edit.startsOn} onChange={set("startsOn")} /></Field>
            <Field label="종료일"><input id="pe-exp" type="date" min={edit.startsOn} value={edit.expiresOn} onChange={set("expiresOn")} /></Field>
            {isCount(p) && <Field label="수업 수"><input id="pe-total" type="number" inputMode="numeric" min="1" max="500" value={edit.total} onChange={set("total")} /></Field>}
            {!p.bundleId && <Field label="판매 가격 (원)"><PriceInput id="pe-price" value={edit.price} onChange={(v) => setEdit({ ...edit, price: v })} placeholder="가격 미정" /></Field>}
          </div>
          {edit.startsOn && edit.expiresOn && edit.expiresOn < edit.startsOn && <p className="small warn">종료일이 시작일보다 빨라요.</p>}
          <div className="row"><button className="btn small" id="pe-save" disabled={busy || !good} onClick={() => save(p)}>저장</button><button className="btn ghost small" onClick={() => setEdit(null)}>취소</button></div>
        </div> : <>
          <span>{p.productName && <b className="gold">{p.productName} </b>}<b>{isCount(p) ? p.total + "회" : isRental(p) ? "" : "기간제"}</b>{p.expired ? <span className="pill bad ml1">기한 만료</span> : p.daysLeft <= 7 ? <span className="pill ml1">D-{p.daysLeft}</span> : null}
            <span className="small pkg-dates">{p.startsOn.replace(/-/g, ".")} ~ {p.expiresOn.replace(/-/g, ".")}</span>
            <span className="small muted">{[isCount(p) ? `소진 ${p.used} · 남은 ${p.remain}` : p.expired ? "기간 끝남" : `${p.daysLeft}일 남음`, p.kind === "period" && (p.bookable ? `이용 ${p.used}` : "수업 예약 안 씀"), p.bundleId ? `${pkgName(seen.find((x) => x.id === p.bundleId) || { productName: "회원권" })}에 포함` : p.price != null && won(p.price), !p.sales && !p.bundleId && "매출 제외"].filter(Boolean).join(" · ")}{p.trainerId !== me ? ` · 판매 ${staffNames(srv.centerStaff, [p.trainerId])} 강사` : ""}{p.note ? " · " + p.note : ""}</span></span>
          {ask === p.id ? <span className="row wrap"><span className="small">이 상품을 회원 정보에서 지워요.{(n => n ? ` 포함된 대여권 ${n}개도 같이 지워져요.` : "")(rents.filter((x) => x.bundleId === p.id).length)}{isRental(p) ? "" : ` 붙어 있던 일정${kOf(db, p) ? "과 서명한 계약서는" : "은"} 남아요.`}</span><button className="btn danger small" disabled={busy} onClick={() => del(p)}>삭제</button><button className="btn ghost small" onClick={() => setAsk(null)}>취소</button></span>
            : <span className="row nowrap">{see("lesson.edit") && pkgMine(srv, p) && !p.bundleSame && <button className="btn ghost small" data-act="pkg-edit" onClick={() => { setAsk(null); setEdit({ id: p.id, cnt: isCount(p), total: p.total, startsOn: p.startsOn, expiresOn: p.expiresOn, price: p.price == null ? "" : p.price }); }}>{p.expired ? "기한 연장" : "수정"}</button>}{see("lesson.del") && pkgMine(srv, p) && <button className="x" aria-label="삭제" onClick={() => setAsk(p.id)}>×</button>}</span>}
          {see("lesson.view") && <ContractBtn p={p} onOpen={setKon} />}{p.centerId && !isRental(p) && !p.contractOn && !kOf(db, p) && see("lesson.edit") && pkgMine(srv, p) && (sign && sign.id === p.id ? <span className="row wrap" id="sign-pick"><select aria-label="받을 계약서" value={sign.form} onChange={(e) => setSign({ ...sign, form: e.target.value })}>{!sign.form && <option value="" disabled>계약서를 골라 주세요</option>}{signForms(p).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><button type="button" className="btn small" id="sign-ok" disabled={busy || !sign.form} onClick={() => askSign(p)}>요청</button><button type="button" className="btn ghost small" onClick={() => setSign(null)}>취소</button></span>
            : <button type="button" className="textbtn sub" data-act="ask-sign" disabled={busy} onClick={() => openSign(p)}>계약서 서명 요청</button>)}
        </>}
      </li>)}</ul></React.Fragment>)}
      {see("lesson.view") && <OldContracts mid={m.id} onOpen={setKon} />}
      {late > 0 && <p className="small warn" id="pkg-expired">종료일이 지났는데 세션이 {late}회 남아 있어요. 기한을 연장할지 정해 주세요.</p>}
      {loose > 0 && <p className="small muted">판매한 상품 밖에서 잡은 수업이 {loose}회 있어요.</p>}
      <div className="row wrap">
        {see("cal.add") && <button className="btn ghost small" id="m-bulk" onClick={() => window.dispatchEvent(new CustomEvent("tempt-go", { detail: { tab: "schedule", cal: { bulk: { memberId: m.id } } } }))}>일정 잡기 (여러 날)</button>}
        {see("asg.add") && <button className="btn ghost small" id="m-assign" onClick={() => window.dispatchEvent(new CustomEvent("tempt-go", { detail: { tab: "assign", assign: { memberId: m.id } } }))}>과제 주기</button>}
      </div>
      {sell && <SellSheet member={m} onClose={() => setSell(false)} />}
      {kon && <ContractSheet {...kon} onVoid={kon.p && see("lesson.edit") && pkgMine(srv, kon.p) ? voidK : null} onClose={() => setKon(null)} />}
    </Card>
  );
}

/* 회원 정보 › 예전 결제 내역: 스튜디오메이트에서 옮겨 온 기록 (보기만, 매출·보유 상품 계산에는 안 씀). 없으면 카드를 내지 않음 */
function PastPayCard({ m }) {
  const { srv } = useStore();
  const [rows, setRows] = useState([]), [all, setAll] = useState(false);
  useEffect(() => {
    let alive = true; setRows([]); setAll(false);
    srv.sb.from("past_payments").select("*").eq("member_id", m.id).order("paid_at", { ascending: false }).then(({ data, error }) => { if (alive && !error) setRows(data || []); });
    return () => { alive = false; };
  }, [m.id]);
  if (!rows.length) return null;
  const sum = rows.reduce((a, r) => a + +r.amount, 0), due = rows.reduce((a, r) => a + +r.unpaid, 0);
  return (
    <Fold title="예전 결제 내역" sum={`${rows.length}건 · ${won(sum)}`} right={<span className="muted small">스튜디오메이트에서 옮김</span>}>
      <p className="small" id="pp-sum">모두 {rows.length}건 · <b className="gold">{won(sum)}</b>{due > 0 && <span className="warnc"> · 미수금 {won(due)}</span>}</p>
      <ul className="clist" id="pp-list">{(all ? rows : rows.slice(0, 5)).map((r) => <li key={r.id}>
        <span><b>{r.title || "상품"}</b>{r.kind && r.kind !== "발급" && <span className="pill ml1">{r.kind}</span>}
          <span className="small muted pkg-dates">{iso(new Date(r.paid_at)).replace(/-/g, ".")}{r.method ? " · " + r.method : ""}{+r.unpaid > 0 ? " · 미수금 " + won(+r.unpaid) : ""}</span></span>
        <b className="nowrap">{won(+r.amount)}</b>
      </li>)}</ul>
      {rows.length > 5 && <button className="linkbtn small" id="pp-more" onClick={() => setAll(!all)}>{all ? "접기" : `${rows.length - 5}건 더 보기`}</button>}
    </Fold>
  );
}

/* ───────── 과제 탭 ───────── */
// 과제 두 가지: 강사가 회원에게 주는 과제, 회원이 스스로 만드는 자율학습(self). 강사는 회원 자율학습을 보기만 하고 제출 때 알림을 받음
const AsWho = ({ a, isMem, db }) => <>{!isMem && memberName(db, a.memberId) + " 회원 · "}{a.self ? <span className="tag self">자율학습</span> : isMem ? (PEOPLE[a.trainerId]?.name || "강사") + " 강사" : ""}</>;
function AssignTab() {
  const { db, srv } = useStore();
  const isMem = srv.profile.role === "member";
  const [form, setForm] = useState(null), [open, setOpen] = useState(null), [filter, setFilter] = useState("all"), [src, setSrc] = useState(isMem ? "all" : "sent");
  const { asg, mine } = useMySchedules();
  // 강사: 연결된 회원의 자율학습 (보기만)
  const selfOf = useMemo(() => (isMem ? [] : (db.assignments || []).filter((a) => a.self && db.members.some((m) => m.id === a.memberId && isMyMember(srv, m)))), [db.assignments, db.members, isMem]);
  const all = isMem ? asg : asg.concat(selfOf);
  useTabCmd("tempt-assign", (x) => {
    if (x.memberId && mayMem(db, srv, x.memberId, "asg.add")) setForm({ memberId: x.memberId });
    if (x.open) { setOpen(x.open); const t = (db.assignments || []).find((a) => a.id === x.open); if (t && !isMem) setSrc(t.self ? "self" : "sent"); }
  });
  const myId = isMem ? db.members.find((m) => m.mine)?.id : null;
  const base = isMem ? asg.filter((a) => src === "all" || (src === "self" ? a.self : !a.self)) : src === "self" ? selfOf : asg;
  const sorted = base.slice().sort((a, b) => (!!a.doneAt - !!b.doneAt) || a.dueOn.localeCompare(b.dueOn));
  const find = useListSearch(isMem ? [] : [...new Set(base.map((a) => a.memberId))].map((id) => db.members.find((m) => m.id === id) || { id, name: memberName(db, id) }), "as-q"), hit = new Set(find.shown.map((m) => m.id));
  const list = sorted.filter((a) => (isMem || hit.has(a.memberId)) && (filter === "all" || (filter === "todo" ? !a.doneAt : !!a.doneAt)));
  if (form) return <AssignForm init={form} self={isMem} memberId={myId} onClose={() => setForm(null)} />;
  const a0 = open && all.find((a) => a.id === open);
  const empty = isMem ? (src === "self" ? "아직 만든 자율학습이 없어요. 스스로 할 운동을 정해 보세요." : src === "trainer" ? "받은 과제가 없어요. 강사가 과제를 보내면 알림이 와요." : "과제가 없어요. 강사가 보낸 과제와 내가 만든 자율학습이 여기에 모여요.")
    : src === "self" ? "회원이 만든 자율학습이 없어요. 회원이 마치면 알림이 와요." : "아직 보낸 과제가 없어요.";
  return (
    <div className="stack">
      <div id="as-src"><Seg value={src} options={isMem ? [["all", "전체"], ["trainer", "강사 과제"], ["self", "자율학습"]] : [["sent", "보낸 과제"], ["self", "회원 자율학습"]]} onChange={setSrc} /></div>
      <Card title={isMem ? (src === "self" ? "내 자율학습" : src === "trainer" ? "강사 과제" : "내 과제") : src === "self" ? "회원 자율학습" : "보낸 과제"} right={isMem ? myId && <AddText id="as-self-new" aria-label="자율학습 만들기" onClick={() => setForm({})} /> : may(srv, "asg.add") && <AddText id="as-new" aria-label="과제 주기" onClick={() => setForm({})} />}>
        <Seg value={filter} options={[["all", "전체"], ["todo", isMem ? "할 것" : "미제출"], ["done", "제출"]]} onChange={setFilter} small />
        {find.box}
        {find.none || (!list.length && <p className="small muted" id="as-empty">{empty}</p>)}
        <ul className="aslist" id="as-list">{list.map((a) => { const k = asStamp(a), dl = Math.round((new Date(a.dueOn + "T00:00") - new Date(todayISO() + "T00:00")) / 864e5); return (
          <li key={a.id} data-as={a.title} data-self={a.self ? "1" : undefined}>
            <button type="button" className="asrow" onClick={() => setOpen(a.id)}>
              <span className="grow"><b>{a.title || (a.self ? "자율학습" : "운동 과제")}</b><span className="small muted">{isMem ? <AsWho a={a} isMem db={db} /> : memberName(db, a.memberId) + " 회원"} · 운동 {a.items.length}개 · 기한 {mdText(a.dueOn)}{!a.doneAt && dl >= 0 ? ` · D-${dl}` : ""}</span></span>
              <Stamp k={k} small />
            </button>
          </li>); })}</ul>
      </Card>
      {a0 && <AssignSheet a={a0} onClose={() => setOpen(null)} onEdit={() => { setOpen(null); setForm({ edit: a0 }); }} />}
    </div>
  );
}
// 과제 주기(강사) · 자율학습 만들기(회원 본인, 회원 고르는 칸 없음)
function AssignForm({ init, self, memberId, onClose }) {
  useBack(onClose);
  const { db, srv } = useStore();
  const e0 = init.edit;
  const members = self ? [] : sortMembers(db.members.filter((m) => isMyMember(srv, m) && may(srv, "asg.add", m)));
  const find = useListSearch(members, "as-mq");
  const [f, setF] = useState(() => e0 ? { memberId: e0.memberId, title: e0.title, items: e0.items, dueOn: e0.dueOn, note: e0.note } : { memberId: self ? memberId : init.memberId || (members.length === 1 ? members[0].id : ""), title: "", items: [], dueOn: addDays(todayISO(), self ? 0 : 3), note: "" });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const row = { member_id: f.memberId, title: f.title.trim() || (self ? "자율학습" : "운동 과제"), items: f.items, due_on: f.dueOn, note: f.note.trim() };
    const ok = await runSrv(srv, () => (e0 ? srv.sb.from("assignments").update(row).eq("id", e0.id) : srv.sb.from("assignments").insert({ id: "a" + uid(), ...row, ...(self ? { self: true } : {}) })));
    setBusy(false); if (ok) { alertMsg(e0 ? (self ? "자율학습을 고쳤어요." : "과제를 고쳤어요.") : self ? "자율학습을 만들었어요. 다 하면 체크하고 제출하세요." : `${memberName(db, f.memberId)} 회원에게 과제를 보냈어요.`); onClose(); }
  };
  return (
    <div className="stack" id="as-form">
      <button className="btn ghost small back" onClick={onClose}>‹ 과제 목록</button>
      <Card title={self ? (e0 ? "자율학습 고치기" : "자율학습 만들기") : e0 ? "과제 고치기" : "과제 주기"}>
        <div className="form">
          {self && !e0 && <p className="small muted">스스로 할 운동을 정해 두고, 다 하면 체크해서 제출해요. 제출하면 운동 기록에 들어가고 연결된 강사에게 알림이 가요.</p>}
          {!self && !e0 && <div className="field"><span>회원</span>{find.box}{find.none}<div className="chips" id="as-members">{find.shown.map((m) => <button key={m.id} type="button" className={"chip tog" + (f.memberId === m.id ? " on" : "")} aria-pressed={f.memberId === m.id} data-m={m.name} onClick={() => setF({ ...f, memberId: m.id })}>{m.name}</button>)}</div>
            {!members.length && <em>연결된 회원이 없어요.</em>}</div>}
          <div className="form cols">
            <Field label="제목"><input id="as-title" value={f.title} maxLength={40} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={self ? "예: 아침 스트레칭" : "예: 하체 홈트"} /></Field>
            <Field label="기한"><input id="as-due" type="date" value={f.dueOn} onChange={(e) => setF({ ...f, dueOn: e.target.value })} /></Field>
          </div>
          <div className="field"><span>운동 (여러 개 체크 → 무게·횟수·RIR)</span><PlanEditor items={f.items} onChange={(items) => setF({ ...f, items })} /></div>
          <Field label={self ? "메모 (선택)" : "설명 (선택)"}><textarea id="as-note" rows="2" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={self ? "예: 출근 전 20분" : "예: 세트 사이 1분 휴식, 무릎이 아프면 중단"} /></Field>
          <button className="btn" id="as-save" disabled={busy || !f.memberId || !f.items.length || !f.dueOn} onClick={save}>{busy ? (self ? "저장 중…" : "보내는 중…") : e0 ? "저장" : self ? "자율학습 만들기" : "과제 보내기"}</button>
        </div>
      </Card>
    </div>
  );
}
function AssignSheet({ a, onClose, onEdit }) {
  const { db, srv } = useStore();
  const isMem = srv.profile.role === "member";
  const k = asStamp(a);
  const [checks, setChecks] = useState(() => a.items.map(() => !!a.doneAt)), [pics, setPics] = useState([]), [memo, setMemo] = useState(""), [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [stampKey, setStampKey] = useState(0);
  const allDone = checks.every(Boolean);
  const submit = async () => {
    setBusy(true);
    const ok = await runSrv(srv, () => srv.sb.rpc("submit_assignment", { aid: a.id, pics, memo: memo.trim() }));
    setBusy(false); if (ok) setStampKey((n) => n + 1);
  };
  const del = async () => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.from("assignments").delete().eq("id", a.id)); setBusy(false); if (ok) onClose(); };
  return (
    <Modal title={a.title || (a.self ? "자율학습" : "운동 과제")} onClose={onClose} id="as-sheet" wide>
      <div className="as-top">
        <p className="small"><AsWho a={a} isMem={isMem} db={db} /> · 기한 <b>{mdText(a.dueOn)} {wdOf(a.dueOn)}</b>{a.doneAt ? ` · 제출 ${mdText(dayOf(a.doneAt))} ${hm(a.doneAt)}` : ""}</p>
        <Stamp key={stampKey} k={k} />
      </div>
      {a.note && <p className="note">{a.note}</p>}
      <ul className="as-items" id="as-items">{a.items.map((en, i) => <li key={en.id || i}>
        <label className="check"><input type="checkbox" disabled={!isMem || !!a.doneAt} checked={checks[i]} onChange={() => setChecks(checks.map((c, j) => (j === i ? !c : c)))} />
          <span><b>{exName(en)}</b> <span className="small muted">{en.sets.length}세트 · {en.sets.map((s) => `${s.w !== "" && s.w != null ? s.w + (en.cat === "pilates" ? "" : "kg") + "×" : ""}${s.r}회`).join(", ")} · RIR {en.sets.map((s) => s.rir).join("/")}</span></span></label>
      </li>)}</ul>
      {a.doneAt ? <>
        {a.memberNote && <p className="note">회원 메모: {a.memberNote}</p>}
        <MediaThumbs items={a.photos} />
        {isMem && <p className="small muted">제출한 {a.self ? "자율학습은" : "과제는"} 운동 기록에도 들어갔어요.</p>}
      </> : isMem ? <div className="form">
        <div className="field"><span>인증 사진</span><MediaThumbs items={pics} onRemove={(i) => setPics(pics.filter((_, j) => j !== i))} /><MediaPicker memberId={a.memberId} onAdd={(it) => setPics([...pics, it])} label="사진 첨부" /></div>
        <Field label="한 줄 메모 (선택)"><input id="as-memo" value={memo} maxLength={100} onChange={(e) => setMemo(e.target.value)} placeholder="예: 마지막 세트 힘들었어요" /></Field>
        <button className="btn" id="as-submit" disabled={busy || !allDone} onClick={submit}>{busy ? "제출 중…" : allDone ? "완료 · 제출하기" : "운동을 모두 체크하면 제출할 수 있어요"}</button>
        {todayISO() > a.dueOn && <p className="small warn">기한이 지났어요. 지금 제출하면 ‘지연 제출’ 도장이 찍혀요.</p>}
      </div> : <p className="small muted">{a.self ? "회원이 스스로 만든 자율학습이에요. 마치면 알림이 와요." : "회원이 제출하면 알림이 와요."}</p>}
      {(a.self ? isMem : !isMem && a.trainerId === srv.user.id) && <div className="row wrap sch-acts">
        {!a.doneAt && mayMem(db, srv, a.memberId, "asg.edit") && <button className="btn ghost small" id="as-edit" onClick={onEdit}>고치기</button>}
        {!mayMem(db, srv, a.memberId, "asg.del") ? null : !ask ? <button className="btn ghost small" id="as-del" onClick={() => setAsk(true)}>삭제</button> : <><span className="small">{a.self ? "자율학습을 지워요." : "과제를 지워요."}</span><button className="btn danger small" disabled={busy} onClick={del}>삭제</button><button className="btn ghost small" onClick={() => setAsk(false)}>취소</button></>}
      </div>}
    </Modal>
  );
}

/* ───────── 회원 강사 탭 (연결된 강사 목록 → 강사 프로필) ───────── */
function TrainersTab() {
  return <div className="stack" id="trainers"><MyTrainers /></div>;
}
function MyTrainers() {
  const { db, srv } = useStore();
  const me = db.members.find((m) => m.mine);
  const [open, setOpen] = useState(null), [req, setReq] = useState(null);
  const ts = sortMembers((me?.trainerIds || []).map((id) => ({ id, name: PEOPLE[id]?.name || "강사", p: PEOPLE[id] || {} })));
  const find = useListSearch(ts, "tr-q", { ph: "강사 이름 검색" });
  const now = new Date();
  const next = (tid) => (db.schedules || []).filter((s) => s.trainerId === tid && me && s.memberId === me.id && s.status === "planned" && s.at > now).sort((a, b) => a.at - b.at)[0];
  const t0 = open && ts.find((t) => t.id === open);
  if (t0 && ts.length > 1) return <TrainerProfile t={t0} me={me} onBack={() => setOpen(null)} />;
  const more = <>{me && (me.centers || []).length > 0 && <CenterCard m={me} />}<ClaimCard /></>;
  if (ts.length === 1) return <div className="stack"><TrainerProfile key={ts[0].id} t={ts[0]} me={me} />{more}</div>; // 담당이 한 명이면 바로 프로필
  return (
    <div className="stack">
      <Card title={`내 강사 · ${ts.length}명`}>
        {find.box}{find.none}
        {ts.length ? <ul className="mlist" id="tr-list">{find.shown.map((t) => { const st = pairStats(db, t.id, me.id), nx = next(t.id); return (
          <li key={t.id} className="mlrow" data-trainer={t.name}>
            <button type="button" className="minfo" onClick={() => setOpen(t.id)}>
              <span className="mname"><TrainerPhoto path={(t.p.tprofile || {}).photo} name={t.name} />{t.name}</span>
              <span className="muted small ml1">{st.list.some(isCount) ? `남은 세션 ${st.remain}회` : st.list.length ? (st.expired ? "기간제 기한 지남" : `기간제 · ${mdText(st.expiresOn)}까지`) : "남은 상품 없음"}</span>
              <span className="muted small ml1">{nx ? `다음 수업 ${mdText(dayOf(nx.at))} ${hm(nx.at)}` : "잡힌 수업 없음"}</span>
            </button>
            <div className="mbtns"><button type="button" className="btn small" onClick={() => setOpen(t.id)}>프로필</button><button type="button" className="btn ghost small" onClick={() => setReq(t.id)}>수업 요청</button></div>
          </li>); })}</ul> : <p className="small muted">아직 연결된 강사가 없어요. 강사에게 받은 초대 코드를 아래에 넣으세요.</p>}
      </Card>
      {more}
      {req && <RequestBook trainerId={req} onClose={() => setReq(null)} />}
    </div>
  );
}
const BackHook = ({ fn }) => { useBack(fn); return null; };
function TrainerProfile({ t, me, onBack }) {
  const { db, srv } = useStore();
  const tp = t.p.tprofile || {};
  const st = pairStats(db, t.id, me.id);
  const [req, setReq] = useState(false), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false);
  const now = new Date();
  const upcoming = (db.schedules || []).filter((s) => s.trainerId === t.id && s.memberId === me.id && s.status === "planned" && s.at > now).sort((a, b) => a.at - b.at).slice(0, 5);
  const unlink = async () => { setBusy(true); const ok = await runSrv(srv, () => srv.sb.rpc("unlink_trainer", { mid: me.id, tid: t.id })); setBusy(false); if (ok && onBack) onBack(); };
  return (
    <div className="stack" id="tr-profile" data-trainer={t.name}>
      {onBack && <><BackHook fn={onBack} /><button className="btn ghost small back" onClick={onBack}>‹ 강사 목록</button></>}
      {may(srv, "coach.view", { centers: t.p.centers }) && <Card title="담당 강사" tone="feature">
        <ProfileBody name={t.name} realName={t.p.realName} tp={tp} />
      </Card>}
      <Card title="이 강사와의 수업" right={mayReq(srv, t.id) && <button className="btn small" id="tp-req" onClick={() => setReq(true)}>수업 일정 요청</button>}>
        {st.list.length ? <div className="kv3">{st.list.some(isCount) ? <div><b>{st.remain}</b><span>남은 세션</span></div> : <div><b>기간제</b><span>횟수 차감 없음</span></div>}<div><b>{st.future}</b><span>예정 수업</span></div><div><b>{st.expiresOn ? mdText(st.expiresOn) : "—"}</b><span>소진 기한</span></div></div>
          : <p className="small muted">아직 구매한 상품이 없어요.</p>}
        {st.list.some((p) => isCount(p) && p.centerId) && (me.trainerIds || []).length > 1 && <p className="small muted">같은 센터 강사 누구와 수업해도 이 세션에서 1회씩 줄어요.</p>}
        {upcoming.length > 0 && <ul className="clist">{upcoming.map((s) => <li key={s.id}><span><b>{mdText(dayOf(s.at))} {wdOf(dayOf(s.at))} {hm(s.at)}</b> <span className="small">{SCH_KIND[s.kind]} · {s.minutes}분</span></span></li>)}</ul>}
      </Card>
      <div className="danger-zone">{!ask ? <button className="btn ghost small" onClick={() => setAsk(true)}>이 강사와 연결 해제</button> :
        <div className="row wrap"><span className="small">연결을 끊으면 이 강사는 내 기록을 볼 수 없고 앞으로의 일정도 지워져요.</span><button className="btn danger small" disabled={busy} onClick={unlink}>해제</button><button className="btn ghost small" onClick={() => setAsk(false)}>취소</button></div>}</div>
      {req && <RequestBook trainerId={t.id} onClose={() => setReq(false)} />}
    </div>
  );
}

/* 강사 프로필 쓰기: 강사 본인(강사 탭)과 센터 관리자(직원 관리 탭 › 회원에게 보이는 프로필)가 같은 프로필을 고침. */
function TrainerProfileForm({ tid, locked: locked0, preview }) {
  const { srv } = useStore(), offMe = tid === srv.user.id && !may(srv, "prof.edit"), locked = locked0 || offMe;
  const P = PEOPLE[tid] || {}, tp = P.tprofile || {};
  const base = { photo: tp.photo || "", nickname: tp.nickname || P.realName || "", philosophy: tp.philosophy || "", career: tp.career || "", certs: tp.certs || "", };
  const [f, setF] = useState(base), k0 = JSON.stringify(base);
  useEffect(() => { setF(base); }, [k0]);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const dirty = JSON.stringify(f) !== k0;
  const drop = (path) => { if (path) srv.sb.storage.from(PHOTO_BUCKET).remove([path]).catch(() => {}); };
  const pick = async (e) => {
    const f0 = e.target.files && e.target.files[0]; e.target.value = ""; if (!f0) return;
    setErr(""); setMsg("");
    if (!/^image\/(jpeg|png|webp)$/.test(f0.type)) { setErr("JPG, PNG, WebP 사진만 올릴 수 있어요."); return; }
    setBusy(true);
    try {
      const x = await shrinkImage(f0);
      if (x.size > 5 * 1024 * 1024) throw new Error("사진이 너무 커요. 5MB 이하로 올려 주세요.");
      const path = `${tid}/${uid()}.${x.type === "image/png" ? "png" : x.type === "image/webp" ? "webp" : "jpg"}`;
      const { error } = await srv.sb.storage.from(PHOTO_BUCKET).upload(path, x, { contentType: x.type, upsert: false });
      if (error) throw error;
      if (f.photo && f.photo !== base.photo) drop(f.photo); // 저장하지 않고 다시 고른 사진
      setF((y) => ({ ...y, photo: path }));
    } catch (e2) { setErr(errMsg(e2)); }
    setBusy(false);
  };
  const save = async () => {
    setBusy(true); setMsg(""); setErr("");
    const ch = Object.fromEntries(Object.keys(f).filter((k) => JSON.stringify(f[k]) !== JSON.stringify(base[k]) || (k === "nickname" && !tp.nickname)).map((k) => [k, f[k]])); // 고친 칸만 보내 다른 사람이 고친 칸을 덮지 않음
    const old = base.photo, ok = await runSrv(srv, () => srv.sb.rpc("save_trainer_profile", { tid, prof: ch }));
    setBusy(false); if (ok === null) return; // 반환값 없는 함수는 빈 값일 수 있음
    if (old && "photo" in ch) drop(old);
    setMsg("저장했어요. 담당 회원의 강사 탭에 보여요.");
  };
  const form = (
    <fieldset className="plain" disabled={locked}><div className="form" id="tp-form">
      <div className="field"><span>프로필 사진</span><div className="row wrap"><TrainerPhoto path={f.photo} name={f.nickname} big />
        <label className="btn ghost small">{busy ? "잠시만요…" : f.photo ? "사진 바꾸기" : "사진 올리기"}<input id="tp-photo" type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy || locked} onChange={pick} /></label>
        {f.photo && <button type="button" className="btn ghost small" id="tp-photo-del" disabled={busy} onClick={() => { if (f.photo !== base.photo) drop(f.photo); setF({ ...f, photo: "" }); }}>사진 빼기</button>}</div></div>
      <Field label="이름 또는 닉네임"><input id="tp-nick" value={f.nickname} maxLength={20} onChange={(e) => setF({ ...f, nickname: e.target.value })} /></Field>
      <Field label="강사로서 철학"><textarea id="tp-philo-in" rows="3" maxLength={2000} value={f.philosophy} onChange={(e) => setF({ ...f, philosophy: e.target.value })} placeholder="예: 다치지 않고 오래 운동하는 몸을 만듭니다" /></Field>
      <Field label="경력"><textarea id="tp-career-in" rows="3" maxLength={2000} value={f.career} onChange={(e) => setF({ ...f, career: e.target.value })} placeholder="예: 2018~ 퍼스널 트레이너, 재활 PT 5년" /></Field>
      <Field label="자격"><textarea id="tp-certs-in" rows="2" maxLength={2000} value={f.certs} onChange={(e) => setF({ ...f, certs: e.target.value })} placeholder="예: 생활스포츠지도사 2급, NASM-CPT" /></Field>
      {!locked && <button className="btn" id="tp-save" disabled={busy || !dirty || !f.nickname.trim()} onClick={save}>{busy ? "잠시만요…" : "프로필 저장"}</button>}
      {msg && !dirty && <p className="small" id="tp-msg">{msg}</p>}{err && <p className="small errtxt" id="tp-err">{err}</p>}
    </div></fieldset>);
  if (!preview) return form;
  return <div className="stack" id="my-profile"><div className="duo top-al">
    <Card title="내 프로필" right={<span className="muted small">담당 회원에게 보여요</span>}>{srv.covered && <p className="small muted">센터 관리자도 이 프로필을 고칠 수 있어요.</p>}{offMe && <p className="small muted" id="tp-off">{offText("프로필 수정")}</p>}{form}</Card>
    <Card title="회원에게 보이는 모습" tone="feature"><div id="tp-preview"><ProfileBody name={f.nickname.trim() || P.realName || "강사"} realName={P.realName} tp={f} /></div></Card>
  </div></div>;
}

/* ───────── 알림 ───────── */
// 알림 종류: 서버의 kind에 일정 알림은 제목(새 … 일정 / 일정 변경 / 일정 취소)으로 예약·변경·취소를 나눔
const NOTE_TYPES = { book: "예약", change: "일정 변경", cancel: "일정 취소", request: "일정 요청", task: "과제", link: "회원·강사 연결", contract: "계약서", billing: "구독", etc: "기타" };
const noteType = (n) => (n.kind === "schedule" ? (n.title === "일정 취소" ? "cancel" : n.title === "일정 변경" ? "change" : "book")
  : n.kind === "request" || n.kind === "decided" ? "request" : n.kind === "assignment" || n.kind === "submitted" ? "task" : n.kind === "link" || n.kind === "unlink" ? "link" : n.kind === "billing" ? "billing" : n.kind === "contract" ? "contract" : "etc");
const NOTE_GO = { schedule: "일정 보기", decided: "일정 보기", request: "요청 보기", assignment: "과제 보기", submitted: "과제 보기", billing: "내 구독 보기", contract: "계약서 보기" };
// 지운 일정은 목록에 없으므로 알림 글의 날짜(MM.DD, 바뀌었으면 뒤쪽)로 그날을 엶. 해가 바뀌는 때는 알림 받은 날과 가까운 해로
const noteDay = (n) => {
  const m = (n.body.match(/\d\d\.\d\d(?= \d\d:\d\d)/g) || []).pop(); if (!m) return null;
  const c = new Date(n.created_at), y = c.getFullYear(), [mo, d] = m.split(".").map(Number);
  return iso([y - 1, y, y + 1].map((x) => new Date(x, mo - 1, d)).sort((p, q) => Math.abs(p - c) - Math.abs(q - c))[0]);
};
function NotifySheet({ notes, onClose, onGo }) {
  useBack(onClose);
  const { srv } = useStore();
  const [type, setType] = useState(""), [busy, setBusy] = useState(false);
  const types = Object.keys(NOTE_TYPES).filter((k) => notes.some((n) => noteType(n) === k));
  const cur = types.includes(type) ? type : "", list = cur ? notes.filter((n) => noteType(n) === cur) : notes, fresh = list.filter((n) => !n.read);
  const when = (t) => { const d = new Date(t), day = dayOf(d); return day === iso(new Date()) ? hm(d) : `${mdText(day)} ${hm(d)}`; };
  const goText = (n) => NOTE_GO[n.kind] || (n.kind === "link" ? (srv.profile.role === "member" ? "강사 보기" : "회원 보기") : null);
  const refresh = async () => { setBusy(true); await srv.flush(); await srv.reload(); setBusy(false); };
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="알림" id="notify">
      <div className="sheet-h"><b>알림</b><div className="row">
        <button className="icon line" id="note-refresh" aria-label="알림 새로고침" disabled={busy} onClick={refresh}><Ic k="refresh" /></button>
        <button className="btn ghost small" onClick={onClose}>닫기</button></div></div>
      <div className="notebar">
        <select id="note-type" aria-label="알림 종류" value={cur} onChange={(e) => setType(e.target.value)}>
          <option value="">전체 알림</option>{types.map((k) => <option key={k} value={k}>{NOTE_TYPES[k]}</option>)}</select>
        <button className="btn ghost small" id="note-all" disabled={!fresh.length} onClick={() => srv.markRead(cur ? fresh.map((n) => n.id) : null)}>모두 읽음</button>
      </div>
      <div className="sheet-b">
        {!list.length && <p className="small muted">새 알림이 없어요.</p>}
        <ul className="nlist">{list.map((n) => <li key={n.id} className={n.read ? "" : "new"} data-kind={n.kind} data-type={noteType(n)}>
          <div className="nhead"><b>{n.title}</b><span className="small muted">{when(n.created_at)}{!n.read && <i className="ndot" role="img" aria-label="안 읽음" />}</span></div>
          <p>{n.body}</p>
          {(goText(n) || !n.read) && <div className="nacts">{goText(n) && <button type="button" data-act="go" onClick={() => onGo(n)}>{goText(n)}</button>}{!n.read && <button type="button" data-act="read" onClick={() => srv.markRead([n.id])}>읽음</button>}</div>}
        </li>)}</ul>
      </div>
    </div>
  );
}

/* ───────── 상단 메뉴: 회원 찾기 · 내 메뉴 ───────── */
const Ic = ({ k }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[k]} /></svg>;
/* 회원 찾기. filter면 화면에 있는 회원 목록이 바로 걸러지고(검색어를 목록과 같이 씀), 아니면 찾은 회원을 아래에 보여 줌 */
const FIND_MAX = 8;
function MemberFind({ q, setQ, filter, onPick, onClose, autoFocus }) {
  const { db, srv, staff } = useStore();
  const [open, setOpen] = useState(true), [at, setAt] = useState(0);
  const all = q.trim() ? sortMembers(db.members.filter((m) => matchMember(m, q))) : [], list = all.slice(0, FIND_MAX), show = open && !filter && !!q.trim(), i = Math.min(at, list.length - 1);
  const pick = (m) => { if (m) onPick(m.id); };
  const key = (e) => {
    if (e.key === "Escape") { if (q) setQ(""); else if (onClose) onClose(); return; }
    if (e.nativeEvent.isComposing || !show) return; // 한글 입력 중의 Enter는 글자 확정
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(0, Math.min(list.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); }
    else if (e.key === "Enter") pick(list[i]);
  };
  return (
    <div className="mfind" role="search">
      <Ic k="search" />
      <input id="top-q" type="search" autoComplete="off" autoFocus={autoFocus} placeholder="이름 또는 전화번호로 검색" aria-label="회원 이름 또는 전화번호로 검색" role="combobox" aria-expanded={show} aria-controls="find-list" aria-activedescendant={show && list[i] ? "find-" + i : undefined}
        value={q} onChange={(e) => { setQ(e.target.value); setAt(0); setOpen(true); }} onKeyDown={key} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} />
      {show && <div className="findpop" id="find-list" role="listbox" aria-label="찾은 회원" onMouseDown={(e) => e.preventDefault()}>
        {list.map((m, n) => <button key={m.id} type="button" id={"find-" + n} role="option" aria-selected={n === i} tabIndex={-1} className={"mitem" + (n === i ? " on" : "")} data-find={m.name} onClick={() => pick(m)}>
          <b>{m.name || "(이름 없음)"}</b><span className="small muted">{[m.phone, srv && (m.trainerIds || []).length ? "담당 " + staffNames(staff, m.trainerIds) : ""].filter(Boolean).join(" · ") || "전화번호 없음"}</span></button>)}
        {!list.length && <p className="small muted">‘{q.trim()}’에 맞는 회원이 없어요.</p>}
        {all.length > list.length && <p className="small muted">외 {all.length - list.length}명. 이름을 더 넣어 주세요.</p>}
      </div>}
    </div>
  );
}
function MyMenu({ srv, onClose, onMy, onLogout, onLogin }) {
  useBack(onClose);
  const run = (f) => () => { onClose(); f(); };
  return (
    <>
      <div className="mmenu-bg" onClick={onClose} />
      <div className="mmenu" id="my-menu" role="menu">
        <p className="small muted">{srv ? <><b className="fgc">{myName(srv)}</b> · {roleLabel(srv)}{srv.myCenters.length > 0 && <><br />{srv.myCenters.map((c) => c.name).join(", ")}</>}</> : "이 기기에만 저장 중"}</p>
        <button role="menuitem" className="mitem" id="menu-my" onClick={run(onMy)}>마이페이지</button>
        {srv ? <button role="menuitem" className="mitem" id="acct-logout" onClick={run(onLogout)}>로그아웃</button> : onLogin && <button role="menuitem" className="mitem" id="menu-login" onClick={run(onLogin)}>로그인</button>}
      </div>
    </>
  );
}

/* ───────── 센터 · 관리자 ───────── */
/* 관리자로 가입한 뒤: 마스터가 준 코드로 센터 열기 */
function AdminActivate() {
  const { srv } = useStore();
  const [code, setCode] = useState(""), [name, setName] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async () => {
    if (!code.trim() || !name.trim()) { setErr("관리자 초대 코드와 센터 이름을 모두 넣어 주세요."); return; }
    setBusy(true); setErr("");
    const { error } = await srv.sb.rpc("activate_admin", { code: code.trim(), center_name: name.trim() });
    if (error) { setErr(errMsg(error)); setBusy(false); return; }
    await srv.reload(); setBusy(false);
  };
  return (
    <Card title="관리자 계정 활성화" tone="feature">
      <p className="small">마스터에게 받은 관리자 초대 코드와 운영할 센터 이름을 넣으면 내 센터가 열리고 관리자 기능을 쓸 수 있어요.</p>
      <div className="form">
        <Field label="관리자 초대 코드"><input id="act-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" /></Field>
        <Field label="센터 이름" hint="회원·강사 화면에 보이는 이름입니다"><input id="act-center" value={name} onChange={(e) => setName(e.target.value)} autoComplete="organization" /></Field>
        <button className="btn" id="act-go" disabled={busy} onClick={go}>{busy ? "잠시만요…" : "활성화"}</button>
      </div>
      {err && <p className="small errtxt" id="act-err">{err}</p>}
    </Card>
  );
}

/* 개인 강사: 센터 강사 코드로 센터에 들어가기 */
function JoinCenterCard() {
  const { srv } = useStore();
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async () => {
    if (!code.trim()) return; setBusy(true); setErr("");
    const { error } = await srv.sb.rpc("join_center", { code: code.trim() });
    if (error) setErr(errMsg(error)); else { alertMsg("센터에 들어왔어요. 배정받은 회원이 회원 관리 탭에 보여요."); await srv.reload(); }
    setBusy(false);
  };
  return (
    <Card title="센터에 들어가기">
      <p className="small muted">센터 관리자에게 받은 강사 코드를 넣으면 그 센터 강사가 되고, 구독 없이 쓸 수 있어요. 지금까지의 내 회원은 그대로 남아요.</p>
      <div className="addbar flat"><input id="join-code" placeholder="센터 강사 코드" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={10} onKeyDown={(e) => e.key === "Enter" && go()} /><button className="btn" id="join-go" onClick={go} disabled={busy || !code.trim()}>들어가기</button></div>
      {err && <p className="small errtxt" id="join-err">{err}</p>}
    </Card>
  );
}
const centerWho = (c) => (c.id === NO_CENTER ? "센터에 속하지 않은 회원" : c.admins.length ? "관리자 " + c.admins.join(", ") : "관리자 없음");
/* 마스터: 모든 센터, 그 센터의 탭별 권한, 관리자 초대 코드 */
function MasterAdmins() {
  const { srv } = useStore();
  const [list, setList] = useState(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const load = async () => { const { data, error } = await srv.sb.from("admin_invites").select("*").order("created_at", { ascending: false }); if (error) setErr(errMsg(error)); else setList(data || []); };
  useEffect(() => { load(); }, []);
  const issue = async () => {
    setBusy(true); setErr("");
    const { error } = await srv.sb.rpc("issue_admin_code", { nt: note.trim() });
    if (error) setErr(errMsg(error)); else { setNote(""); await load(); }
    setBusy(false);
  };
  const drop = async (code) => { setBusy(true); const { error } = await srv.sb.from("admin_invites").delete().eq("code", code); if (error) setErr(errMsg(error)); else await load(); setBusy(false); };
  const center = srv.act && srv.act !== NO_CENTER;
  const invite = (
      <>
        <p className="small muted">새 센터 관리자에게 이 코드를 보내세요(한 번만 쓸 수 있어요). 관리자로 가입한 뒤 코드와 센터 이름을 넣으면 센터가 열려요.</p>
        <div className="addbar flat"><input id="inv-note" placeholder="메모 (예: 강남점 김원장)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={40} /><button className="btn" id="inv-issue" disabled={busy} onClick={issue}>코드 발급</button></div>
        {list && (list.length ? <ul className="clist" id="inv-list">{list.map((x) => <li key={x.code} data-code={x.code} className={x.used_by ? "used" : ""}>
          <span><b className="mono">{x.code}</b> <span className="small muted">{x.note ? x.note + " · " : ""}{x.used_by ? `사용됨 · ${PEOPLE[x.used_by]?.name || "관리자"} · ${srv.centerNames[x.center_id] || "센터"}` : "아직 안 씀"}</span></span>
          {!x.used_by && <button className="btn ghost small" disabled={busy} onClick={() => drop(x.code)}>취소</button>}
        </li>)}</ul> : <p className="small muted">발급한 코드가 없어요.</p>)}
        {err && <p className="small errtxt">{err}</p>}
      </>);
  return (
    <>
      <PermAdmin key={srv.act} invite={center ? invite : null} />
      {!center && <Card title="관리자 초대 코드">{invite}</Card>}
      <Card title="센터" right={<span className="muted small">{srv.centersAll.length}곳</span>}>
        <p className="small muted">센터를 고르면 모든 탭이 그 센터 기준으로 바뀌어요. 오른쪽 위 센터 이름을 눌러도 바꿀 수 있어요.</p>
        <ul className="clist" id="adm-centers">{srv.centersAll.map((c) => <li key={c.id} data-center={c.name}>
          <span><b>{c.name}</b> <span className="small muted ml1">{centerWho(c)}</span><span className="small muted ml1">강사 {c.trainers}명 · 회원 {c.members}명</span></span>
          {c.id === srv.act ? <span className="pill ok">보는 중</span> : <button className="btn ghost small" disabled={busy} onClick={() => srv.switchAct(c.id)}>보기</button>}
        </li>)}</ul>
      </Card>
    </>
  );
}

/* 권한 관리 › 탭별 권한: 위에서 관리자·직원·회원을 고르면 그 목록(직원은 직책 목록)이 나오고, 한 줄을 누르면 그 권한만 보임.
   사람별 → 만든 직책(center_titles, 강사만) → 강사·관리자·회원 기본값 순서로 먼저 정해진 값을 따름(center_perms). 마스터는 관리자·직원·회원, 센터 관리자는 자기 센터의 직원·회원.
   급여 보이기는 급여 설정과 같은 값(staff_info.show_pay)을 보고 고침. invite: 마스터에게만 주는 관리자 초대 코드 */
const PERM_WHO = { admin: "관리자", trainer: "직원", member: "회원" };
function PermAdmin({ invite }) {
  const { srv, db } = useStore();
  const adm = useAdminCalls(), wide = useWide();
  const [role, setRole] = useState("trainer"), [sel0, setSel] = useState(null); // sel: 고른 줄 { tid: 만든 직책, who: 한 사람 }, 둘 다 null이면 전체(기본값)
  const [add, setAdd] = useState(false), [nm, setNm] = useState(""), [ren, setRen] = useState(null), [ord, setOrd] = useState(false), [put, setPut] = useState(false);
  const [data, setData] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [ask, setAsk] = useState(false), [open, setOpen] = useState([]);
  const c = srv.act, center = c && c !== NO_CENTER, payOk = may(srv, "wage.view") || may(srv, "staff.view");
  const load = async () => {
    if (!center) return;
    const [p, i] = await Promise.all([srv.sb.from("center_perms").select("*").eq("center_id", c), srv.sb.from("staff_info").select("*").eq("center_id", c)]);
    if (p.error || i.error) { setErr(errMsg(p.error || i.error)); return; }
    setData({ rows: p.data, notes: Object.fromEntries(i.data.map((x) => [x.trainer_id, { show: !!x.show_pay }])) });
  };
  useEffect(() => { load(); }, []);
  const go = (x) => { setSel(x); setErr(""); setAsk(false); setRen(null); setPut(false); };
  const pick = (r) => { setRole(r); go(null); setAdd(false); setOrd(false); setNm(""); };
  useTabCmd("tempt-perm", (x) => { const s = srv.centerStaff.find((y) => y.id === x.open); pick(s ? s.role : "trainer"); if (s) go({ tid: s.titleId, who: s.id }); });
  const peopleOf = (r) => (r === "member" ? sortMembers(db.members.filter((m) => m.userId && (m.centers || []).includes(c))).map((m) => ({ id: m.userId, name: m.name || "회원", phone: m.phone }))
    : srv.centerStaff.filter((s) => s.role === r && !(PEOPLE[s.id] || {}).master));
  const people = peopleOf(role), L0 = srv.titles, crewOf = (id) => (role === "trainer" ? people.filter((p) => (p.titleId || null) === id) : people);
  const find = useListSearch(people, "perm-q", { ph: "회원 이름 검색", min: 6 });
  if (!center) return <PickCenter what="권한을 정할" />;
  if (!data) return <Card title="권한 관리"><p className={"small " + (err ? "errtxt" : "muted")}>{err || "불러오는 중…"}</p></Card>;
  const groups = PERM_TABS[role], keys = groups.flatMap(([, L]) => L.map((x) => [L, x[0]]));
  const rowOf = (uid, tid = null) => (data.rows.find((x) => x.role === role && (x.user_id || null) === uid && (x.title_id || null) === tid) || {}).perms || {};
  const sel = sel0 || (wide ? { tid: null, who: null } : null), one = !!(sel && sel.who), t = one ? people.find((p) => p.id === sel.who) : null;
  const tl = role === "trainer" && sel ? L0.find((x) => x.id === (t ? t.titleId : sel.tid)) || null : null, all = role === "trainer" ? "강사" : `모든 ${ROLE_NAME[role]}`, rname = tl ? tl.name : all;
  // 켜졌는지: 사람 → 만든 직책 → 기본값 → 켜짐 순서로 먼저 정해진 값. 같은 묶음의 보기가 꺼지면 나머지도 꺼짐
  const viewOf = (L) => L.map(([k]) => k).find((k) => k.endsWith(".view")), under = (L, k) => { const v = viewOf(L); return v && k !== v && k.split(".")[0] === v.split(".")[0] ? v : null; };
  const reader = (layers) => { const val = (k) => { const x = layers.find((y) => k in y); return x ? x[k] : true; }; return { val, on: (L, k) => val(k) && (!under(L, k) || val(under(L, k))) }; };
  const layersOf = (tid, who) => [...(who ? [rowOf(who)] : []), ...(tid ? [rowOf(null, tid)] : []), rowOf(null)];
  const offSum = (tid, who) => { const R = reader(layersOf(tid, who)), n = keys.filter(([L, k]) => !R.on(L, k)).length; return n ? `꺼짐 ${n}개` : "모두 켜짐"; };
  const ownN = (id) => Object.keys(rowOf(id)).length, sub = one || !!tl, mine = t ? rowOf(t.id) : rowOf(null, tl ? tl.id : null), changed = Object.keys(mine).length;
  const R = reader(layersOf(tl ? tl.id : null, t ? t.id : null)), up = `‘${one ? rname : all}’`; // up: 따로 정한 것을 지우면 따를 설정
  const save = async (patch) => {
    setBusy(true); setErr("");
    const { error } = await srv.sb.rpc("save_perms", { c, r: role, uid: t ? t.id : null, patch, tl: !one && tl ? tl.id : null });
    if (error) setErr(errMsg(error)); else await load();
    setBusy(false); setAsk(false);
  };
  const addTitle = async () => {
    const n = nm.trim(); if (!n) return;
    if ([...Object.values(ROLE_NAME), "마스터"].includes(n)) { setErr("‘" + n + "’는 이미 있는 이름이에요."); return; }
    setErr(""); const id = await adm.call("save_title", { c, tl: null, nm: n }); if (id) { setNm(""); setAdd(false); go({ tid: id, who: null }); }
  };
  const names = (L) => (L.length ? L.slice(0, 3).map((p) => p.name).join(", ") + (L.length > 3 ? ` 외 ${L.length - 3}명` : "") : "직원 없음");
  const isSel = (tid, who) => sel && (sel.who || null) === who && (who || (sel.tid || null) === tid);
  const line = (key, name, meta, right, tid, who, own) => <button key={key} type="button" data-row={name} className={"mrow permrow" + (isSel(tid, who) || (sel && !who && t && role === "trainer" && (t.titleId || null) === tid) ? " on" : "")} onClick={() => go({ tid, who })}>
    <span className="mname">{name}</span><span className="muted small mlast">{right}<i aria-hidden="true">›</i></span>
    <span className="muted small">{meta}{own && <i className="tag pt own">{own}</i>}</span></button>;
  const titleLine = (tid, name) => { const L = crewOf(tid), n = L.filter((p) => ownN(p.id)).length; return line(tid || "base", name, names(L), offSum(tid, null), tid, null, n ? `따로 설정 ${n}명` : ""); };
  const picked = people.filter((p) => role === "admin" || ownN(p.id) || (t && t.id === p.id));
  const errBox = (err || adm.err) && <p className="small errtxt" id="perm-err">{err || adm.err}</p>, showErrIn = add || ord || !sel ? "list" : "one";
  const addText = <button type="button" className="textbtn" id="perm-add" aria-expanded={add} onClick={() => { setAdd(!add); setOrd(false); setErr(""); setNm(""); }}>{add ? "닫기" : "추가+"}</button>;
  const list = <Card title={role === "trainer" ? "직책" : PERM_WHO[role]} right={<span className="row nowrap textbtns">{role === "trainer" && L0.length > 1 && !add && <button type="button" className="textbtn sub" id="title-ord" onClick={() => setOrd(!ord)}>{ord ? "닫기" : "순서"}</button>}{!ord && (role !== "admin" || invite) && addText}</span>}>
    {add && role === "trainer" && <div className="field permpick"><div className="addbar flat"><input id="title-new" autoFocus aria-label="새 직책" placeholder="예: 팀장, 수석 강사" value={nm} maxLength={20} onChange={(e) => setNm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && addTitle()} /><button className="btn" id="title-add" disabled={adm.busy || !nm.trim()} onClick={addTitle}>저장</button></div>
      <em>새 직책은 ‘강사’와 같은 권한에서 시작해요.</em></div>}
    {add && role === "member" && <div className="field permpick" id="perm-people">{find.box}{find.none}
      <div className="chips">{find.shown.slice(0, 40).map((p) => <button key={p.id} type="button" data-who={p.name} className="chip tog" onClick={() => { setAdd(false); go({ tid: null, who: p.id }); }}>{p.name}</button>)}</div>
      <em>{!people.length ? "앱에 가입해 이 센터와 연결된 회원이 없어요." : find.shown.length > 40 ? `외 ${find.shown.length - 40}명은 이름으로 검색하세요.` : "권한을 따로 정할 회원을 고르세요."}</em></div>}
    {add && role === "admin" && <div className="permpick" id="perm-invite">{invite}</div>}
    {ord ? <OrderList id="title-order" list={L0} note="직원 정보의 직책 고르는 칸도 같은 순서로 보여요." busy={adm.busy} onSave={async (ids) => { if (await adm.call("save_title_order", { c, ids })) setOrd(false); }} onClose={() => setOrd(false)} />
      : <div className="permrows" id="perm-rows">
        {role === "trainer" ? [titleLine(null, "강사"), ...L0.map((x) => titleLine(x.id, x.name))]
          : [line("base", all, `${people.length}명에게 적용`, offSum(null, null), null, null, ""), ...picked.map((p) => line(p.id, p.name, role === "admin" ? "센터 주인" : "", offSum(null, p.id), null, p.id, ownN(p.id) ? "따로 설정" : ""))]}
      </div>}
    {role === "admin" && !people.length && <p className="small muted" id="perm-nobody">이 센터에 관리자가 없어요.</p>}
    {showErrIn === "list" && errBox}
  </Card>;
  const crew = role === "trainer" && sel ? crewOf(tl ? tl.id : null) : [];
  const detail = sel && <Card title={role === "trainer" ? rname : t ? t.name : all} right={tl && !one && !ren ? <span className="row nowrap textbtns"><button type="button" className="textbtn sub" id="title-ren" onClick={() => setRen({ name: tl.name })}>이름 바꾸기</button><button type="button" className="textbtn sub" id="title-del" onClick={() => setRen({ del: true })}>삭제</button></span> : null}>
    {ren && tl && (ren.del ? <div className="row wrap"><span className="small">이 직책과 직책 권한을 지워요.{crew.length ? ` ${crew.length}명은 ‘강사’가 돼요.` : ""}</span><button className="btn danger small" id="title-del-ok" disabled={adm.busy} onClick={async () => { if (await adm.call("delete_title", { c, tl: tl.id })) { go(null); await load(); } }}>삭제</button><button className="btn ghost small" onClick={() => setRen(null)}>취소</button></div>
      : <div className="addbar flat"><input id="title-name" aria-label="직책 이름" value={ren.name} maxLength={20} onChange={(e) => setRen({ name: e.target.value })} /><button className="btn" id="title-save" disabled={adm.busy || !ren.name.trim() || ren.name.trim() === tl.name} onClick={async () => { if (await adm.call("save_title", { c, tl: tl.id, nm: ren.name.trim() })) setRen(null); }}>저장</button><button className="btn ghost small" onClick={() => setRen(null)}>취소</button></div>)}
    {role === "trainer" && <div className="field permpick"><div className="row between nowrap"><span>{put ? "이 직책으로 할 직원" : "적용할 사람"}</span>{tl && people.length > 0 && <button type="button" className="textbtn sub" id="title-put" onClick={() => { if (one) go({ tid: tl.id, who: null }); setPut(!put); }}>{put ? "다 골랐어요" : "직원 넣기·빼기"}</button>}</div>
      {put && tl ? <><div className="chips" id="title-staff">{people.map((p) => { const on = p.titleId === tl.id; return <button key={p.id} type="button" data-staff={p.name} className={"chip tog" + (on ? " on" : "")} aria-pressed={on} disabled={adm.busy} onClick={() => adm.call("set_staff_title", { c, uid: p.id, tl: on ? null : tl.id })}>{p.name}{!on ? ` · ${p.title || "강사"}` : ""}</button>; })}</div><em>다시 누르면 ‘강사’로 돌아가요. 직원 정보의 직책과 같은 값이에요.</em></>
        : <div className="chips" id="perm-people"><button type="button" data-all className={"chip tog" + (!one ? " on" : "")} aria-pressed={!one} onClick={() => go({ tid: tl ? tl.id : null, who: null })}>전체</button>{crew.map((p) => <button key={p.id} type="button" data-who={p.name} className={"chip tog" + (t && t.id === p.id ? " on" : "")} aria-pressed={!!t && t.id === p.id} onClick={() => go({ tid: tl ? tl.id : null, who: p.id })}>{p.name}{ownN(p.id) > 0 && <i className="tag pt own">따로 설정</i>}</button>)}</div>}
    </div>}
    <p className="small muted" id="perm-now">{one ? <>{changed ? <><b className="fgc">{changed}개</b>를 이 사람만 따로 설정했어요. 나머지는 {up}{role === "trainer" ? "" : "의"} 설정을 따라요.</> : <>지금은 {up} 설정을 그대로 따라요. 바꾸면 이 사람만 따로 설정돼요.</>}</>
      : tl ? <>{changed ? <><b className="fgc">{changed}개</b>를 이 직책만 다르게 정했어요. 나머지는 ‘강사’ 설정을 따라요.</> : "지금은 ‘강사’ 설정과 같아요. 바꾸면 이 직책만 달라져요."}</> : "끄면 메뉴와 버튼이 사라져요. 상대 화면은 앱을 다시 열 때 바뀌어요."}</p>
    <div className="permgrid" id="perm-list">{groups.map(([name, L]) => { const pay = name === "강사" && role === "trainer" && t && payOk, offL = L.filter(([k]) => !R.on(L, k)), op = open.includes(name); return (
      <section key={name} className={"permsec" + (op ? " open" : "")} data-perm-tab={name}>
        <button type="button" className="permhead" aria-expanded={op} onClick={() => setOpen(op ? open.filter((x) => x !== name) : [...open, name])}><b>{name}</b><span className={"small " + (offL.length ? "offs" : "muted")}>{offL.length === L.length ? "모두 꺼짐" : offL.length ? offL.map((x) => x[1]).join(", ") + " 꺼짐" : "모두 켜짐"}</span><i aria-hidden="true">⌄</i></button>
        <div hidden={!op}>{L.map(([k, label, hint]) => { const v = under(L, k), dep = v && !R.val(v); return (
          <label key={k} className={"swrow" + (dep ? " dep" : "")} data-perm={k}><span>{label}{sub && k in mine && <button type="button" className="tag pt own" aria-label={label + " 따로 설정 지우기"} disabled={busy} onClick={(e) => { e.preventDefault(); save({ [k]: null }); }}>{one ? "따로 설정" : "직책 설정"} ×</button>}{hint && <small className="muted">{hint}</small>}</span>
            <input type="checkbox" role="switch" className="switch" checked={R.on(L, k)} disabled={busy || !!dep} onChange={(e) => save({ [k]: e.target.checked })} /></label>); })}
          {pay && <label className="swrow" data-perm="pay"><span>내 급여 보기<small className="muted">‘급여 설정’의 강사에게 급여 보이기와 같은 설정이에요</small></span>
            <input type="checkbox" role="switch" className="switch" checked={!!data.notes[t.id]?.show} disabled={adm.busy} onChange={async (e) => { if (await adm.call("save_pay_visible", { c, tid: t.id, vis: e.target.checked })) await load(); }} /></label>}</div>
      </section>); })}</div>
    {role === "member" && <p className="small muted">회원 본인이 쓴 운동·식단·인바디 기록은 끌 수 없어요.</p>}
    {role === "trainer" && <p className="small muted">직원은 켜 두어도 담당 회원만 보고, 쓴 지 {EDIT_DAYS}일이 지난 기록은 고칠 수 없어요.</p>}
    {changed > 0 && <div className="row wrap" id="perm-reset">{!ask ? <button type="button" className="textbtn sub" disabled={busy} onClick={() => setAsk(true)}>{sub ? "따로 설정 모두 지우기" : "모두 켜기"}</button>
      : <><span className="small">{sub ? `${changed}개를 지우고 ${up} 설정을 따르게 해요.` : `꺼 둔 ${changed}개를 모두 켜요. 다른 직책이나 사람별로 따로 설정한 것은 남아요.`}</span><button type="button" className="btn small" id="perm-reset-ok" disabled={busy} onClick={() => save(null)}>{sub ? "지우기" : "모두 켜기"}</button><button type="button" className="btn ghost small" onClick={() => setAsk(false)}>취소</button></>}</div>}
    {showErrIn === "one" && errBox}
  </Card>;
  const back = <button type="button" className="textbtn" id="perm-back" onClick={() => go(null)}>‹ {role === "trainer" ? "직책 목록" : PERM_WHO[role] + " 목록"}</button>;
  return (
    <>
      <div className="permtabs" id="perm-role" role="tablist" aria-label="누구의 권한을 정할지">{[...(srv.master ? ["admin"] : []), "trainer", "member"].map((r) => <button key={r} type="button" role="tab" data-role={r} aria-selected={role === r} className={role === r ? "on" : ""} onClick={() => pick(r)}>
        <Ic k={r === "trainer" ? "staff" : r} /><b>{PERM_WHO[r]}</b><small>{r === "member" ? "앱 가입 " : ""}{peopleOf(r).length}명</small></button>)}</div>
      {wide ? <div className="mdsplit"><div className="mdlist stack">{list}</div>{detail}</div> : sel ? <><div>{back}</div>{detail}</> : list}
    </>
  );
}

/* 마스터: 오른쪽 위에서 볼 센터 고르기 */
function MasterMenu({ srv, onClose }) {
  return (
    <>
      <div className="mmenu-bg" onClick={onClose} />
      <div className="mmenu" id="master-menu" role="menu">
        <p className="small muted">마스터 · 볼 센터 고르기</p>
        {srv.centersAll.map((c) => <button key={c.id} role="menuitem" className={"mitem" + (c.id === srv.act ? " on" : "")} data-center={c.name} onClick={() => { onClose(); if (c.id !== srv.act) srv.switchAct(c.id); }}>
          <b>{c.name}</b><span className="small muted">{centerWho(c)}{c.id === srv.act ? " · 보는 중" : ""}</span></button>)}
      </div>
    </>
  );
}

/* 회원 본인: 연결된 센터와 연결 해제 (연결은 초대 코드 카드 하나로) */
function CenterCard({ m }) {
  const { srv } = useStore();
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [ask, setAsk] = useState(null);
  const cs = m.centers || [];
  const run = async (fn, args) => {
    setBusy(true); setErr("");
    await srv.flush();
    const { error } = await srv.sb.rpc(fn, args);
    if (error) setErr(errMsg(error)); else { setAsk(null); await srv.reload(); }
    setBusy(false);
  };
  return (
    <Card title="내 센터" right={<span className="muted small">{cs.length}곳</span>}>
      {cs.length ? <ul className="clist" id="my-centers">{cs.map((c) => <li key={c} data-center={srv.centerNames[c] || "센터"}>
        <b>{srv.centerNames[c] || "센터"}</b>
        {ask !== c ? <button className="btn ghost small" onClick={() => setAsk(c)}>연결 해제</button> : <span className="row nowrap">
          <button className="btn danger small" disabled={busy} onClick={() => run("leave_center", { mid: m.id, c })}>해제</button><button className="btn ghost small" onClick={() => setAsk(null)}>취소</button></span>}
        {ask === c && <p className="small warn">해제하면 이 센터 관리자·강사는 내 기록을 볼 수 없고 앞으로의 수업 일정이 지워져요. 지금까지의 기록은 나에게 남아요.</p>}
      </li>)}</ul> : <p className="small muted">아직 연결된 센터가 없어요. 혼자 기록 중이에요.</p>}
      {err && <p className="small errtxt">{err}</p>}
      <p className="small muted">다른 센터·강사에게 보이기 싫은 기록은 운동 캘린더와 측정 이력에서 ‘공개’를 눌러 비공개로 바꾸세요.</p>
    </Card>
  );
}

/* 직원 관리·회원 정보 공용: 서버 함수 부르기, 여러 회원 한 번에 배정 */
function useAdminCalls() {
  const { srv } = useStore();
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const call = async (fn, args) => {
    setBusy(true); setErr("");
    await srv.flush();
    const { data, error } = await srv.sb.rpc(fn, args);
    if (error && /pay_locked/.test(error.message || "")) payClose(srv.sb);
    if (error) setErr(/self_role/.test(error.message || "") ? "내 계정의 관리자 직책은 여기서 바꿀 수 없어요." : errMsg(error)); else await srv.reload();
    setBusy(false); return error ? null : data == null || data === "" ? true : data; // 반환값 없는 함수는 빈 값이 와서 true로
  };
  // 여러 회원을 한 강사에게 한 번에 배정 (끝나고 한 번만 새로고침)
  const assignMany = async (tid, mids) => {
    setBusy(true); setErr("");
    await srv.flush();
    let fail = 0;
    for (const mid of mids) { const { error } = await srv.sb.rpc("assign_trainer", { mid, tid }); if (error) fail++; }
    await srv.reload(); setBusy(false);
    if (fail) setErr(`${fail}명은 배정하지 못했어요. 다시 시도해 주세요.`);
    return mids.length - fail;
  };
  return { call, assignMany, busy, err, setErr };
}
const goTab = (tab) => window.dispatchEvent(new CustomEvent("tempt-go", { detail: { tab } }));
const openPerm = (id) => { tabCmd("tempt-perm", { open: id }); goTab("admin"); };
const openStaff = (id, part) => { tabCmd("tempt-staff", { open: id, part }); goTab("staff"); };

/* 강사 가입 코드 (직원 관리 탭) */
function SignupCode({ onClose }) {
  const { srv } = useStore();
  const { call, busy, err, setErr } = useAdminCalls();
  const [codes, setCodes] = useState(null);
  const on = may(srv, "staff.code");
  useEffect(() => { setCodes(null); if (on) srv.sb.rpc("my_center_codes").then(({ data, error }) => { if (error) setErr(errMsg(error)); else setCodes((data || []).find((c) => c.id === srv.act) || null); }); }, [srv.act, on]);
  const regen = async () => { const c = await call("regen_signup_code", { kind: "trainer", c: srv.act }); if (c) setCodes({ ...codes, trainer_code: c }); };
  if (!on) return null;
  return (
    <Card title={"강사 초대 · " + (srv.centerNames[srv.act] || "센터")} right={onClose && <button type="button" className="textbtn sub" onClick={onClose}>닫기</button>}>
      {codes ? <div className="codes">
        <div><span className="muted small">강사 가입 코드</span><b id="trainer-code">{codes.trainer_code}</b><button className="btn ghost small" disabled={busy} onClick={regen}>새로 발급</button></div>
      </div> : <p className="small muted">불러오는 중…</p>}
      <p className="small muted">새 강사는 가입할 때 ‘강사’를 고르고 이 코드를 넣으면 이 센터에 들어와요. 이미 가입한 개인 강사는 오른쪽 위 내 메뉴 › 마이페이지 › 센터에 들어가기에서 넣어요. 새로 발급하면 예전 코드는 쓸 수 없어요.</p>
      {err && <p className="small errtxt">{err}</p>}
    </Card>
  );
}
// 마스터가 센터를 고르지 않았을 때 (상품 관리·직원 관리)
const PickCenter = ({ what }) => <Card title="센터를 골라 주세요"><p className="small muted">오른쪽 위 ‘센터 없음’을 눌러 {what} 센터를 고르세요.</p></Card>;

/* 상품 관리 › 상품 생성 (관리자): 회원권(횟수제·기간제)과 대여권을 나눠서 만들고 고치고 지움. 판매는 상품 판매. 카테고리는 회원권이면 종목, 대여권이면 대여 종류 */
function ProductCats({ cats, count, run, busy, rent }) {
  const noun = rent ? "대여 종류" : "종목", [ga, eul] = rent ? ["가", "를"] : ["이", "을"];
  const { srv } = useStore();
  const ed = may(srv, "prod.edit"), rm = may(srv, "prod.del");
  const [nm, setNm] = useState(""), [on, setOn] = useState(null), [open, setOpen] = useState(false);
  const t = () => srv.sb.from("product_categories"), sel = on && cats.find((c) => c.id === on.id);
  const add = async () => { if (nm.trim() && await run(() => t().insert({ id: "k" + uid(), center_id: srv.act, name: nm.trim(), kind: rent ? "rental" : "pass" }))) { setNm(""); setOpen(false); } };
  const rename = async () => { if (on.name.trim() && await run(() => t().update({ name: on.name.trim() }).eq("id", on.id))) setOn(null); };
  return (
    <Card title={noun} right={may(srv, "prod.add") && <AddText id="cat-open" open={open} onClick={() => setOpen(!open)} />}>
      {!cats.length && !open && <p className="small muted">아직 {noun}{ga} 없어요.</p>}
      {cats.length > 0 && <div className="chips" id="cat-list">{cats.map((c) => <button key={c.id} type="button" data-cat={c.name} className={"chip tog" + (sel && on.id === c.id ? " on" : "")} disabled={!ed && !rm} aria-pressed={!!sel && on.id === c.id} onClick={() => setOn(sel && on.id === c.id ? null : { id: c.id, name: c.name })}>{c.name} · {count(c.id)}개</button>)}</div>}
      {sel && <div className="pkgform" id="cat-edit">
        <Field label={noun + " 이름"}><input id="cat-name" value={on.name} maxLength={20} disabled={!ed} onChange={(e) => setOn({ ...on, name: e.target.value })} /></Field>
        {on.ask ? <div className="row wrap"><span className="small">‘{sel.name}’ {noun}{eul} 지워요.{count(sel.id) ? ` 상품 ${count(sel.id)}개는 ‘${rent ? "종류" : "종목"} 없음’으로 남아요.` : ""}</span><button className="btn danger small" id="cat-del-ok" disabled={busy} onClick={async () => { if (await run(() => t().delete().eq("id", on.id))) setOn(null); }}>삭제</button><button className="btn ghost small" onClick={() => setOn({ ...on, ask: false })}>취소</button></div>
          : <div className="row">{ed && <button className="btn small" id="cat-save" disabled={busy || !on.name.trim() || on.name.trim() === sel.name} onClick={rename}>이름 저장</button>}{rm && <button className="btn ghost small" id="cat-del" onClick={() => setOn({ ...on, ask: true })}>{noun} 삭제</button>}</div>}
      </div>}
      {open && <div className="addbar flat"><input id="cat-new" autoFocus placeholder={rent ? "새 대여 종류 (예: 수건)" : "새 종목 (예: 1:1 PT, 필라테스)"} value={nm} maxLength={20} onChange={(e) => setNm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && add()} /><button className="btn" id="cat-add" disabled={busy || !nm.trim()} onClick={add}>저장</button></div>}
    </Card>
  );
}
function ProductAdmin() {
  const { db, srv } = useStore();
  const ed = may(srv, "prod.edit");
  const [f, setF] = useState(null), [busy, setBusy] = useState(false), [ask, setAsk] = useState(null), [open, setOpen] = useState(null), [view, setView] = useState("pass"), rent = view === "rental";
  const mine = (db.products || []).filter((p) => p.centerId === srv.act), list = mine.filter((p) => isRental(p) === rent), cats = (db.prodCats || []).filter((c) => c.centerId === srv.act && c.rental === rent);
  const groups = prodGroups(db, list, [srv.act], rent).filter((g) => g.items.length);
  const used = (id) => (db.packages || []).filter((x) => x.productId === id).length;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const cnt = f && isCount(f), linkable = mine.filter((p) => isRental(p) && (p.active || (f && (f.rentals || []).some((x) => x.id === p.id)))).sort(byKo), own = (id) => (f.rentals || []).find((x) => x.id === id);
  const myForms = f ? (db.forms || []).filter((x) => x.centerId === srv.act && x.kind === f.kind) : [];
  const blank = () => ({ name: "", cat: (cats[0] || {}).id || "", kind: rent ? "rental" : "count", total: 10, days: rent ? 30 : 10 * DAYS_PER, price: "", note: "", share: "", shareN: "", bookable: false, sales: !rent, rentals: [], form: rent ? "none" : "" }); // form: ""는 아직 안 고름, "none"은 계약서 없음
  const good = f && f.name.trim() && (!cnt || isInt(f.total, 1, 500)) && isInt(f.days, 1, 3650) && priceOk(f.price) && (!f.share || isInt(f.shareN, 2, SHARE_MAX)) && !!f.form;
  const run = async (fn) => { setBusy(true); const r = await runSrv(srv, fn); setBusy(false); return r; };
  const save = async () => {
    const row = { name: f.name.trim(), category_id: cats.some((c) => c.id === f.cat) ? f.cat : null, kind: f.kind, total: cnt ? +f.total : null, valid_days: +f.days, bookable: f.kind === "period" && f.bookable, counts_sales: f.sales, rentals: isRental(f) ? [] : (f.rentals || []).filter((x) => linkable.some((p) => p.id === x.id)).map(({ id, own }) => ({ id, own: !!own })), price: toPrice(f.price), note: f.note.trim(), share: f.share, share_count: f.share ? +f.shareN : null, form_id: f.form === "none" ? null : f.form };
    const t = () => srv.sb.from("products");
    if (await run(() => (f.id ? t().update(row).eq("id", f.id) : t().insert({ id: "g" + uid(), center_id: srv.act, ...row })))) { setF(null); alertMsg("상품을 저장했어요."); }
  };
  const months = f && !cnt && <div className="chips" id="prod-months">{MONTHS.map((n) => <button key={n} type="button" className={"chip tog" + (+f.days === n * 30 ? " on" : "")} aria-pressed={+f.days === n * 30} onClick={() => setF({ ...f, days: n * 30 })}>{n}개월</button>)}</div>;
  const form = f && <div className="pkgform" id="prod-form">
    {!rent && <div className="field" id="prod-kind"><span>이용 방식</span>{f.id && used(f.id) ? <b>{cnt ? "횟수제" : "기간제"} <span className="small muted">이미 판매해서 바꿀 수 없어요</span></b>
      : <Seg small value={f.kind} options={[["count", "횟수제"], ["period", "기간제"]]} onChange={(k) => k !== f.kind && setF({ ...f, kind: k, total: 10, days: k === "count" ? 10 * DAYS_PER : 30, form: "", ...(k === "period" && f.share === "session" ? { share: "", shareN: "" } : {}) })} />}</div>}
    <Field label={rent ? "대여 종류" : "종목"}><select id="prod-cat" value={cats.some((c) => c.id === f.cat) ? f.cat : ""} onChange={set("cat")}><option value="">{rent ? "종류 없음" : "종목 없음"}</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
    {!rent && <Field label="공유"><select id="prod-share" value={f.share} onChange={(e) => setF({ ...f, share: e.target.value, shareN: e.target.value ? f.shareN || 2 : "" })}><option value="">공유 안 함</option>{Object.entries(SHARE).filter(([k]) => cnt || k !== "session").map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>}
    {f.share && <Field label="공유 인원 (명)" hint={f.share === "lesson" ? "수업을 같이 듣는 인원" : "세션을 나눠 쓰는 인원"}><input id="prod-share-n" type="number" inputMode="numeric" min="2" max={SHARE_MAX} value={f.shareN} onChange={set("shareN")} /></Field>}
    <Field label="상품 이름"><input id="prod-name" value={f.name} maxLength={40} onChange={set("name")} placeholder={rent ? "예: 개인 락커 1개월" : cnt ? "예: 1:1 PT 20회" : "예: 3개월 회원권"} /></Field>
    {months}
    <div className="form cols">
      {cnt && <Field label="수업 수"><input id="prod-total" type="number" inputMode="numeric" min="1" max="500" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value, days: daysFor(e.target.value, f.total, f.days) })} /></Field>}
      <Field label={cnt ? "수업 기한 (일)" : "기간 (일)"} hint={cnt ? "1회당 5일로 자동 계산, 고쳐도 돼요" : "한 달은 30일로 계산해요"}><input id="prod-days" type="number" inputMode="numeric" min="1" max="3650" value={f.days} onChange={set("days")} /></Field>
      <Field label={f.share === "lesson" ? "가격 (1인, 원)" : "가격 (원)"} hint="비워 두면 가격 미정"><PriceInput id="prod-price" value={f.price} onChange={(v) => setF({ ...f, price: v })} /></Field>
    </div>
    <ShareSum p={f} />
    {f.kind === "period" && <label className="check"><input type="checkbox" id="prod-book" checked={f.bookable} onChange={(e) => setF({ ...f, bookable: e.target.checked })} /><span>수업 예약에 쓰기</span><em className="small muted">켜면 이 회원권으로 수업을 잡을 수 있어요. 횟수는 줄지 않아요.</em></label>}
    <label className="check"><input type="checkbox" id="prod-sales" checked={f.sales} onChange={(e) => setF({ ...f, sales: e.target.checked })} /><span>매출 인정</span><em className="small muted">켜면 판매 금액이 강사의 월 판매 금액(인센티브)에 들어가요.{f.id && used(f.id) ? " 이미 판매한 것은 그대로예요." : ""}</em></label>
    {!rent && <div className="field" id="prod-rent"><span>대여상품 연결하기</span>
      {linkable.length ? linkable.map((p) => { const x = own(p.id); return <div key={p.id} className="rentpick"><label className="check small"><input type="checkbox" data-rent={p.name} checked={!!x} onChange={(e) => setF({ ...f, rentals: e.target.checked ? [...(f.rentals || []), { id: p.id, own: false }] : f.rentals.filter((y) => y.id !== p.id) })} /><span>{p.name}{!p.active ? " (판매 중지)" : ""}</span></label>
        {x && <Seg small value={x.own ? "own" : "same"} options={[["same", "회원권과 같은 기간"], ["own", daysText(p.days).replace(/ \(.*/, "")]]} onChange={(v) => setF({ ...f, rentals: f.rentals.map((y) => (y.id === p.id ? { ...y, own: v === "own" } : y)) })} />}</div>; })
        : <em id="prod-rent-none">연결할 대여권이 없어요. 위의 ‘대여권’에서 먼저 만들어 주세요.</em>}
      {linkable.length > 0 && <em>고른 대여권은 추가 금액 없이 회원권과 함께 판매돼요.</em>}</div>}
    {!rent && <Field label="계약서" hint={myForms.length ? "판매하면 이 계약서가 붙고, 회원이 앱에서 서명해요" : `${cnt ? "횟수제" : "기간제"} 계약서가 아직 없어요. 계약 관리에서 만든 뒤 고를 수 있어요`}><select id="prod-form-id" value={f.form} onChange={set("form")}>{!f.form && <option value="" disabled>계약서를 골라 주세요</option>}{myForms.map((x) => <option key={x.id} value={x.id}>{x.name}{x.active ? "" : " (사용 안 함)"}</option>)}<option value="none">계약서 없음</option></select></Field>}
    <Field label="메모 (선택)"><input id="prod-note" value={f.note} maxLength={200} onChange={set("note")} placeholder="예: 평일 낮 전용" /></Field>
    <div className="row"><button className="btn" id="prod-save" disabled={busy || !good} onClick={save}>저장</button><button className="btn ghost small" onClick={() => setF(null)}>취소</button></div>
  </div>;
  const row = (p) => <li key={p.id} data-product={p.name} className={p.active ? "" : "used"}>
    {f && f.id === p.id ? form : <>
      <button type="button" className="mrow prow" aria-expanded={open === p.id} onClick={() => { setAsk(null); setOpen(open === p.id ? null : p.id); }}>
        <span className="mname">{p.name}{!p.active && <> <span className="pill">판매 중지</span></>}</span><span className="mlast"><b className="gold">{p.price == null ? "가격 미정" : won(shareSum(p) != null ? shareSum(p) : p.price)}</b><i className="chev" aria-hidden="true">⌄</i></span>
        <span className="muted small">{isCount(p) ? `${p.total}회 · 기한 ${p.days}일` : specText(p)}{p.share ? " · " + shareText(p) : ""}{p.sales ? "" : " · 매출 제외"}{!rent && formOf(db, p.formId) && !formOf(db, p.formId).active ? " · 계약서 꺼짐" : ""}{used(p.id) ? ` · 판매 ${used(p.id)}건` : ""}</span></button>
      {open === p.id && <div className="prowx">{(!rent || p.note) && <p className="small muted">{[p.share && prodLine(p), p.bookable && "수업 예약에 씀", rentalLine(db, p), !rent && formText(db, p), p.note].filter(Boolean).join(" · ")}</p>}
        {ask === p.id ? <span className="row wrap"><span className="small">상품을 지워요. 이미 판매한 회원의 상품은 남아요.{rent && mine.some((x) => (x.rentals || []).some((y) => y.id === p.id)) ? " 연결한 회원권에서는 빠져요." : ""}</span><button className="btn danger small" disabled={busy} onClick={async () => { await run(() => srv.sb.from("products").delete().eq("id", p.id)); setAsk(null); }}>삭제</button><button className="btn ghost small" onClick={() => setAsk(null)}>취소</button></span>
        : <span className="row nowrap textbtns">{ed && <><button className="textbtn" disabled={busy} onClick={() => setF({ ...p, form: p.formId || "none", price: p.price == null ? "" : p.price })}>수정</button><button className="textbtn sub" disabled={busy} onClick={() => run(() => srv.sb.from("products").update({ active: !p.active }).eq("id", p.id))}>{p.active ? "판매 중지" : "다시 판매"}</button></>}{may(srv, "prod.del") && <button className="textbtn sub" aria-label="상품 삭제" onClick={() => setAsk(p.id)}>삭제</button>}</span>}</div>}
    </>}
  </li>;
  return (
    <>
      <div id="prod-view"><Seg value={view} options={KINDS} onChange={(v) => { setView(v); setF(null); setAsk(null); setOpen(null); }} /></div>
      <ProductCats key={view} rent={rent} cats={cats} count={(id) => list.filter((p) => p.cat === id).length} run={run} busy={busy} />
      <Card title={`${rent ? "대여권" : "회원권"} · ${list.length}개`} right={may(srv, "prod.add") && <AddText id="prod-new" open={f && !f.id} onClick={() => { setAsk(null); setF(f && !f.id ? null : blank()); }} />}>
        {f && !f.id && form}
        {groups.map((g) => <div key={g.id} className="lesson-g" data-cat={g.name}><h4>{g.name}</h4><ul className="mlist">{g.items.map(row)}</ul></div>)}
        {!list.length && !f && <p className="small muted">{rent ? "아직 대여권이 없어요. ‘추가+’를 눌러 운동복이나 락커 대여권을 만들어 보세요." : "아직 회원권이 없어요. 종목을 먼저 만들고 회원권을 추가해 보세요."}</p>}
      </Card>
          </>
  );
}

/* 회원 여러 명을 골라 한 강사에게 배정 (직원 관리 탭) */
function PickMembers({ members, who, busy, onAssign, onClose }) {
  const { staff } = useStore();
  const hasNone = members.some((m) => !(m.trainerIds || []).length);
  const [q, setQ] = useState(""), [onlyNone, setOnlyNone] = useState(hasNone), [sel, setSel] = useState(() => new Set()), [msg, setMsg] = useState("");
  const shown = sortMembers(members.filter((m) => (!onlyNone || !(m.trainerIds || []).length) && matchMember(m, q)));
  const allOn = shown.length > 0 && shown.every((m) => sel.has(m.id));
  const toggle = (id) => { const n = new Set(sel); n.has(id) ? n.delete(id) : n.add(id); setSel(n); setMsg(""); };
  const toggleAll = () => { const n = new Set(sel); shown.forEach((m) => (allOn ? n.delete(m.id) : n.add(m.id))); setSel(n); setMsg(""); };
  const go = async () => { const k = await onAssign([...sel]); setSel(new Set()); setMsg(`${k}명을 ${who} 강사에게 배정했어요.`); };
  return (
    <div className="pick" id="pick">
      <div className="pick-bar">
        <input className="search" type="search" id="pick-q" placeholder="회원 이름·전화번호 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="check small" htmlFor="pick-none"><input id="pick-none" type="checkbox" checked={onlyNone} onChange={(e) => setOnlyNone(e.target.checked)} /><span>담당 없는 회원만</span></label>
      </div>
      {shown.length ? <>
        <button type="button" className="linkbtn small" id="pick-all" onClick={toggleAll}>{allOn ? "선택 모두 풀기" : `보이는 ${shown.length}명 모두 선택`}</button>
        <ul className="pick-list">{shown.map((m) => { const ids = m.trainerIds || []; return (
          <li key={m.id}><label className="check" data-pick={m.name}><input type="checkbox" checked={sel.has(m.id)} onChange={() => toggle(m.id)} /><span>{m.name}</span>
            <small className="muted">{ids.length ? "담당 " + staffNames(staff, ids) : "담당 없음"}</small></label></li>); })}</ul>
      </> : <p className="small muted">{onlyNone ? "담당 없는 회원이 없어요. 체크를 풀면 모든 회원이 보여요." : "조건에 맞는 회원이 없어요."}</p>}
      <div className="row">
        <button type="button" className="btn small" id="pick-go" disabled={busy || !sel.size} onClick={go}>{sel.size ? `${sel.size}명 ${who} 강사에게 배정` : "회원을 체크하세요"}</button>
        {onClose && <button type="button" className="btn ghost small" onClick={onClose}>닫기</button>}
        {msg && <span className="small muted" id="pick-msg">{msg}</span>}
      </div>
    </div>
  );
}

/* ───────── 급여 가리기 ─────────
   급여 금액이 나오는 곳(급여 설정, 직원의 급여, 강사 본인의 세전·세후)은 모두 PayGate 안에. 급여 비밀번호를 넣어야 서버가 금액을 보냄(pay_open).
   앱을 새로 열거나, 다른 탭으로 가거나, 3분 동안 쓰지 않으면 다시 가림. 상태는 이 화면에서 하나만 두고 모든 곳이 같이 씀 */
const PAY_IDLE = 3 * 60000, PAY_MAX = 115 * 60000; // PAY_MAX: 서버가 닫는 2시간보다 조금 짧게
const payLock = { uid: null, st: null, subs: new Set(), gates: 0, last: 0, at: 0 }; // st: null(확인 중) · "bad" · { set, login, open }
const paySt = (st) => { payLock.st = st; payLock.subs.forEach((f) => f()); };
async function payClose(sb) {
  const was = payLock.st;
  if (was && was.open) paySt({ ...was, open: false });
  const uid = payLock.uid, { data, error } = await sb.rpc("pay_lock");
  if (uid !== payLock.uid || (payLock.st && payLock.st.open)) return;
  if (!error) paySt({ ...data, open: false }); else if (!was) paySt("bad");
}
const payOpened = () => { payLock.at = payLock.last = Date.now(); paySt({ ...payLock.st, set: true, open: true }); };
function usePayLock() {
  const { srv } = useStore(), [, bump] = useState(0), uid = srv.user.id;
  useEffect(() => {
    const f = () => bump((n) => n + 1); payLock.subs.add(f);
    if (payLock.uid !== uid) { payLock.uid = uid; payLock.st = null; payClose(srv.sb); }
    return () => { payLock.subs.delete(f); };
  }, [uid]);
  return payLock.uid === uid ? payLock.st : null;
}
function PayGate({ inline, children }) {
  const { srv } = useStore(), st = usePayLock(), open = !!(st && st.open);
  useEffect(() => {
    if (!open) return;
    payLock.gates++;
    const chk = () => { const n = Date.now(); if (n - payLock.last > PAY_IDLE || n - payLock.at > PAY_MAX) { payClose(srv.sb); return; } };
    const hit = () => { chk(); payLock.last = Date.now(); }, on = ["pointerdown", "pointermove", "keydown", "wheel", "touchmove"], t = setInterval(chk, 5000);
    on.forEach((e) => window.addEventListener(e, hit, { passive: true })); document.addEventListener("visibilitychange", chk);
    return () => {
      clearInterval(t); on.forEach((e) => window.removeEventListener(e, hit)); document.removeEventListener("visibilitychange", chk);
      payLock.gates--; setTimeout(() => { if (!payLock.gates && payLock.st && payLock.st.open) payClose(srv.sb); }, 1500); // 급여 화면끼리 옮겨 갈 때는 그대로
    };
  }, [open]);
  if (open) return <><div className="paybar"><span className="small muted">다른 탭으로 가거나 3분 동안 쓰지 않으면 가려져요.</span><button type="button" className="textbtn" id="pay-hide" onClick={() => payClose(srv.sb)}>지금 가리기</button></div>{children}</>;
  const body = !st ? <p className="small muted">불러오는 중…</p> : st === "bad" ? <p className="small errtxt">급여를 열 수 있는지 확인하지 못했어요. <button type="button" className="linkbtn" onClick={() => payClose(srv.sb)}>다시 시도</button></p> : <PayKey st={st} />;
  return inline ? <div className="paykey in">{body}</div> : <Card title="급여는 가려져 있어요"><div className="paykey">{body}</div></Card>;
}
// 급여 비밀번호 넣기 · 처음 정하기 · 바꾸기. 숫자만 받고 브라우저가 저장하거나 채우지 않게 함 (사무실 PC에서 저절로 열리지 않도록)
const PinInput = ({ id, value, onChange, ...rest }) => <input id={id} type="text" className="pwmask" inputMode="numeric" maxLength={8} autoComplete="off" autoCorrect="off" spellCheck="false" data-lpignore="true" data-1p-ignore="" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} {...rest} />;
function PayKey({ st }) {
  const { srv } = useStore();
  const [chg, setChg] = useState(false), [pin, setPin] = useState(""), [pin2, setPin2] = useState(""), [login, setLogin] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const make = chg || !st.set;
  const send = async (e) => {
    e.preventDefault(); setErr("");
    if (make && pin !== pin2) { setErr("두 급여 비밀번호가 서로 달라요."); return; }
    setBusy(true);
    const { data, error } = await (make ? srv.sb.rpc("pay_lock_set", { login, pw: pin }) : srv.sb.rpc("pay_unlock", { pw: pin }));
    setBusy(false);
    if (!error && data === "ok") { payOpened(); return; }
    if (!make) setPin("");
    setErr(error ? errMsg(error) : { wrong: make ? "로그인 비밀번호가 맞지 않아요." : "급여 비밀번호가 맞지 않아요.", blocked: "다섯 번 틀려서 5분 동안 열 수 없어요.", format: "급여 비밀번호는 숫자 4~8자리로 정해 주세요.", none: "급여 비밀번호를 먼저 정해 주세요." }[data] || "열지 못했어요. 다시 시도해 주세요.");
  };
  const go = (v) => { setChg(v); setErr(""); setPin(""); setPin2(""); setLogin(""); };
  if (make && !st.login) return <p className="small" id="pay-nologin">간편 로그인만 쓰는 계정이에요. 오른쪽 위 내 메뉴 › 마이페이지에서 로그인 비밀번호를 먼저 만들면 급여 비밀번호를 정할 수 있어요.</p>;
  return (
    <form className="form" id={make ? "pay-key-set" : "pay-key"} onSubmit={send} noValidate autoComplete="off">
      <p className="small muted">{make ? "급여를 볼 때 넣을 비밀번호를 정해 주세요. 내 계정에만 쓰이고, 로그인 비밀번호와는 따로예요." : "급여 비밀번호를 넣으면 보여요."}</p>
      {make && <Field label="지금 로그인 비밀번호" hint="본인인지 확인해요"><input id="pay-login" type="password" autoComplete="new-password" value={login} onChange={(e) => setLogin(e.target.value)} /></Field>}
      <Field label={make ? "새 급여 비밀번호" : "급여 비밀번호"} hint={make ? "숫자 4~8자리" : ""}><PinInput id="pay-pin" value={pin} onChange={setPin} /></Field>
      {make && <Field label="한 번 더 입력"><PinInput id="pay-pin2" value={pin2} onChange={setPin2} /></Field>}
      {err && <p className="small errtxt" id="pay-key-err" role="status">{err}</p>}
      <div className="row wrap"><button className="btn small" id="pay-key-ok" disabled={busy || pin.length < 4 || (make && (!login || pin2.length < 4))}>{make ? "정하고 보기" : "급여 보기"}</button>
        {st.set && <button type="button" className="linkbtn small" id="pay-key-chg" onClick={() => go(!chg)}>{chg ? "취소" : "비밀번호를 잊었거나 바꿀래요"}</button>}</div>
    </form>
  );
}

/* ───────── 급여 설정 (관리자만) ─────────
   근무 형태(pay_types)마다 급여 설정이 있고, 직원은 직원 정보의 '근무 형태'를 따름. 따로 설정한 직원만 staff_pay에 자기 설정이 있음.
   급여 금액은 저장하지 않고 서버의 pay_calc가 일정과 판매한 상품으로 계산. 설정은 서버의 pay_clean과 같은 모양.
   강사 본인에게는 이번 달 수업 횟수만, 관리자가 켠 강사는 세전·세후까지 보임(MyPayCard, 서버 my_pay) */
const PAY_SIZE = [["1", "개인 수업 (1:1)"], ["2", "듀엣 수업 (1:2)"], ["3", "트리플 수업 (1:3)"]];
const PAY_TAX = [3.3, 3.4];
const payN = (v) => { const n = parseFloat(v); return n > 0 ? n : 0; };
const payBlank = (g) => !payN(g.from) && !payN(g.to) && !payN(g.pay);
// 화면에 적은 값(글자 섞임) → 저장할 모양
function payNorm(c) {
  const x = c || {}, inc = x.inc || {}, tax = x.tax || {}, three = (o) => Object.fromEntries(PAY_SIZE.map(([k]) => [k, payN((o || {})[k])]));
  return { base: payN(x.base), inc: { on: inc.on || "all", how: inc.how || "", min: payN(inc.min), val: payN(inc.val), unit: inc.unit || "%" }, tax: { on: tax.on !== false, rate: tax.rate == null ? PAY_TAX[0] : payN(tax.rate) }, absent: x.absent !== false,
    group: (x.group || []).filter((g) => !payBlank(g)).map((g) => ({ from: payN(g.from), to: payN(g.to), pay: payN(g.pay) })), priv: three(x.priv), trial: three(x.trial) };
}
const paySame = (a, b) => JSON.stringify(payNorm(a)) === JSON.stringify(payNorm(b));
function payBad(c) {
  const n = payNorm(c), g = n.group.slice().sort((a, b) => a.from - b.from);
  if (g.some((x) => !x.from || x.to < x.from)) return "그룹 수업료의 출석 인원을 1명 이상, 작은 수부터 적어 주세요.";
  if (g.some((x, i) => i && x.from <= g[i - 1].to)) return "그룹 수업료의 출석 인원이 서로 겹쳐요.";
  if (n.inc.how && n.inc.unit === "%" && n.inc.val > 100) return "인센티브는 100% 이하로 적어 주세요.";
  if (n.tax.on && n.tax.rate > 100) return "공제율은 100% 이하로 적어 주세요.";
  return "";
}
// 개인정보처리방침에 급여 설정이 들어가는 날. 그 전에는 직원별 금액을 넣지 않도록 안내 (지나면 저절로 사라짐)
const PAY_FROM = "2027-01-05";
const PayNotice = () => (todayISO() < PAY_FROM ? <p className="small warn" id="pay-notice">직원의 급여는 개인정보처리방침이 바뀌는 {+PAY_FROM.slice(5, 7)}월 {+PAY_FROM.slice(8)}일부터 넣어 주세요. 그 전에는 화면만 둘러보세요.</p> : null);
const PaySec = ({ no, title, desc, on, onToggle, id, children }) => (
  <section className="paysec" id={id}>
    <b className="paysec-n" aria-hidden="true">{no}</b>
    <div>
      <header><h4>{title}</h4>{onToggle && <label className="check small"><input type="checkbox" checked={on} onChange={(e) => onToggle(e.target.checked)} />포함</label>}</header>
      {desc && <p className="small muted">{desc}</p>}
      {children}
    </div>
  </section>
);
const PayWon = ({ unit = "원", ...rest }) => <span className="paywon"><PriceInput {...rest} />{unit && <i>{unit}</i>}</span>;
/* 급여 설정 칸: 근무 형태와 '이 직원만 따로 설정'이 같이 씀 */
function PayForm({ value: v, onChange, ro }) {
  const [part, setPart] = useState("base"), n = payNorm(v);
  const [own, setOwn] = useState(!PAY_TAX.includes(n.tax.rate));
  const set = (k, x) => onChange({ ...v, [k]: x }), inc = { ...n.inc, ...(v.inc || {}) }, tax = { ...n.tax, ...(v.tax || {}) };
  const rows = v.group && v.group.length ? v.group : [{ from: "", to: "", pay: "" }];
  const setRow = (i, k, x) => set("group", rows.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
  const bad = payBad(v);
  const sizes = (k, id) => { const o = { ...n[k], ...(v[k] || {}) }; return <div className="payrows">{PAY_SIZE.map(([s, l]) => <div key={s} className="payrow"><label htmlFor={`${id}-${s}`}>{l}</label><PayWon id={`${id}-${s}`} value={o[s]} onChange={(x) => set(k, { ...o, [s]: x })} />
    {s === "1" && <button type="button" className="btn ghost small" id={id + "-all"} onClick={() => set(k, { 1: o[1], 2: o[1], 3: o[1] })}>모두 같은 금액</button>}</div>)}</div>; };
  return (
    <div className="payform">
      <Seg value={part} options={[["base", "기본 설정"], ["fee", "수업료 설정"]]} onChange={setPart} small />
      <fieldset className="plain" disabled={ro}>
      {part === "base" ? <>
        <PaySec no="01" title="기본급"><PayWon id="pay-base" aria-label="기본급" value={v.base ?? 0} onChange={(x) => set("base", x)} /></PaySec>
        <PaySec no="02" title="인센티브" desc="그 달에 판매한 상품 금액이 기준을 넘으면 더해요.">
          <div className="form cols">
            <Field label="대상 상품"><select id="pay-inc-on" value={inc.on} disabled={!inc.how} onChange={(e) => set("inc", { ...inc, on: e.target.value })}><option value="all">전체</option><option value="private">1:1 ~ 1:3 상품</option><option value="group">그룹 상품 (4명부터)</option></select></Field>
            <Field label="계산 방법" hint="판매 금액에는 ‘매출 인정’을 켠 상품만 들어가요"><select id="pay-inc-how" value={inc.how} onChange={(e) => set("inc", { ...inc, how: e.target.value })}><option value="">설정 안 함</option><option value="over">넘은 금액 기준</option><option value="total">판매 금액 전체 기준</option></select></Field>
          </div>
          {inc.how && <>
            <div className="payrow inc"><label htmlFor="pay-inc-min">월 판매 금액</label><PayWon id="pay-inc-min" value={inc.min} unit="원 초과 시" onChange={(x) => set("inc", { ...inc, min: x })} /></div>
            <div className="chips">{[[50000, "5만원"], [100000, "10만원"], [1000000, "100만원"]].map(([a, l]) => <button key={a} type="button" className="chip tog" onClick={() => set("inc", { ...inc, min: Math.min(999999999, payN(inc.min) + a) })}>+{l}</button>)}</div>
            <div className="payrow inc"><label htmlFor="pay-inc-val">추가 지급</label>{inc.unit === "won" ? <PayWon id="pay-inc-val" unit="" value={inc.val} onChange={(x) => set("inc", { ...inc, val: x })} /> : <span className="paywon"><input id="pay-inc-val" type="number" inputMode="decimal" min="0" max="100" step="0.1" value={inc.val} onChange={(e) => set("inc", { ...inc, val: e.target.value })} /></span>}
              <select id="pay-inc-unit" className="payunit" aria-label="추가 지급 단위" value={inc.unit} onChange={(e) => set("inc", { ...inc, unit: e.target.value, val: 0 })}><option value="%">%</option><option value="won">원</option></select></div>
          </>}
        </PaySec>
        <PaySec no="03" title="세금 공제율" desc="급여에서 공제율만큼 뺀 금액으로 계산해요." id="pay-tax" on={tax.on} onToggle={(on) => set("tax", { ...tax, on })}>
          {tax.on && <div className="row wrap" role="radiogroup" aria-label="공제율">{PAY_TAX.map((r) => <label key={r} className="check small"><input type="radio" checked={!own && n.tax.rate === r} onChange={() => { setOwn(false); set("tax", { ...tax, rate: r }); }} />{r}%</label>)}
            <label className="check small"><input type="radio" id="pay-tax-own" checked={own} onChange={() => setOwn(true)} />직접 입력</label>
            {own && <span className="paywon"><input id="pay-tax-rate" type="number" inputMode="decimal" min="0" max="100" step="0.1" aria-label="공제율 직접 입력" value={tax.rate} onChange={(e) => set("tax", { ...tax, rate: e.target.value })} /><i>%</i></span>}</div>}
        </PaySec>
        <PaySec no="04" title="결석 포함" desc="노쇼로 표시한 수업도 수업료에 넣어요." id="pay-absent" on={n.absent} onToggle={(on) => set("absent", on)} />
      </> : <>
        <PaySec no="01" title="그룹 수업료" desc="4명 이상 듣는 수업이에요. 출석 인원에 맞는 회당 금액 × 수업 수로 계산해요." id="pay-group">
          {rows.map((r, i) => <div key={i} className="paygrp">
            <span className="payppl"><input type="number" inputMode="numeric" min="1" max="999" aria-label={`${i + 1}번째 줄 최소 인원`} value={r.from} onChange={(e) => setRow(i, "from", e.target.value)} />명부터<input type="number" inputMode="numeric" min="1" max="999" aria-label={`${i + 1}번째 줄 최대 인원`} value={r.to} onChange={(e) => setRow(i, "to", e.target.value)} />명까지</span>
            <span className="paygrp-p"><span className="small">회당</span><PayWon aria-label={`${i + 1}번째 줄 회당 금액`} value={r.pay} onChange={(x) => setRow(i, "pay", x)} />
            <button type="button" className="x" aria-label={`${i + 1}번째 줄 지우기`} disabled={rows.length === 1 && payBlank(r)} onClick={() => set("group", rows.filter((_, j) => j !== i))}>×</button></span>
          </div>)}
          {rows.length < 20 && <button type="button" className="btn ghost small" id="pay-group-add" onClick={() => { const top = Math.max(0, ...rows.map((r) => payN(r.to))); set("group", [...rows, { from: top ? top + 1 : "", to: "", pay: "" }]); }}>+ 인원 구간 추가</button>}
        </PaySec>
        <PaySec no="02" title="프라이빗 수업료" desc="수업 수 × 회당 금액으로 계산해요.">{sizes("priv", "pay-priv")}</PaySec>
        <PaySec no="03" title="체험 수업료" desc="상품이나 종목 이름에 ‘체험’이 들어간 수업이에요.">{sizes("trial", "pay-trial")}</PaySec>
      </>}
      </fieldset>
      {bad && <p className="small warn" id="pay-bad">{bad}</p>}
    </div>
  );
}
// 근무 정보·급여 설정 불러오기 (직원 목록과 급여 설정이 같이 씀). 다 불러온 뒤에만 고칠 수 있게 (못 불러온 채 저장하면 적어 둔 내용이 빈칸으로 덮임)
function useStaffData() {
  const { srv } = useStore();
  const [data, setData] = useState(null), [bad, setBad] = useState(false), act = useRef(srv.act), st = usePayLock(), open = !!(st && st.open);
  act.current = srv.act;
  const load = async () => {
    const c = srv.act; setBad(false);
    const [n, i, t, p, o, w] = await Promise.all([srv.sb.from("staff_notes").select("*"), ...["staff_info", "pay_types", "staff_pay", "center_perms"].map((x) => srv.sb.from(x).select("*").eq("center_id", c)), srv.sb.rpc("pay_type_names", { c })]);
    if (act.current !== c) return;
    if (n.error || i.error || t.error || p.error || w.error) { setBad(true); return; }
    const notes = {};
    n.data.forEach((x) => { notes[x.trainer_id] = { phone: x.phone, memo: x.memo }; });
    i.data.forEach((x) => { notes[x.trainer_id] = { ...notes[x.trainer_id], info: x.info, show: !!x.show_pay }; });
    p.data.forEach((x) => { notes[x.trainer_id] = { ...notes[x.trainer_id], pay: x.cfg }; });
    (o.data || []).filter((x) => x.user_id).forEach((x) => { notes[x.user_id] = { ...notes[x.user_id], perm: true }; });
    const cfg = Object.fromEntries(t.data.map((x) => [x.id, x.cfg])); // 급여가 가려져 있으면 서버가 이름만 보냄
    setData({ notes, paid: t.data.length > 0, types: (w.data || []).map((x) => ({ ...x, cfg: cfg[x.id] })).sort((a, b) => a.sort - b.sort || String(a.created_at).localeCompare(String(b.created_at))) });
  };
  useEffect(() => { setData(null); if (srv.act !== NO_CENTER) load(); }, [srv.act]);
  const was = useRef(open);
  useEffect(() => { if (was.current !== open) { was.current = open; if (srv.act !== NO_CENTER) load(); } }, [open]);
  return { data, bad, load };
}
const StaffLoading = ({ bad, load }) => (bad ? <p className="small errtxt" id="st-bad">직원 정보를 불러오지 못했어요. <button type="button" className="linkbtn" onClick={load}>다시 시도</button></p> : <p className="small muted">불러오는 중…</p>);

/* 직원 관리 › 급여 설정: 근무 형태를 고르고 그 형태의 급여를 정함 */
const PaySettings = () => <PayGate><PaySettingsIn /></PayGate>;
function PaySettingsIn() {
  const { srv } = useStore();
  const { call, busy, err } = useAdminCalls();
  const { data, bad, load } = useStaffData();
  const ed = may(srv, "wage.edit");
  const [sel, setSel] = useState(null), [nm, setNm] = useState(""), [ord, setOrd] = useState(false), [open, setOpen] = useState(false);
  if (!data || bad || !data.paid) return <Card title="급여 설정"><StaffLoading bad={bad} load={load} /></Card>;
  const types = data.types, cur = types.find((t) => t.id === sel) || types[0];
  const staffOf = (t) => srv.centerStaff.filter((s) => data.notes[s.id]?.info?.work === t.name);
  const add = async () => { const id = nm.trim() && await call("save_pay_type", { c: srv.act, pid: null, nm: nm.trim(), conf: {}, all_staff: false }); if (id) { await load(); setNm(""); setOpen(false); setSel(id); } };
  return (
    <div className="mdsplit">
      <div className="mdlist stack"><Card title="근무 형태" right={ed && <span className="row nowrap textbtns">{types.length > 1 && !open && <button type="button" className="textbtn sub" id="pay-ord" onClick={() => setOrd(!ord)}>{ord ? "닫기" : "순서"}</button>}{!ord && <AddText id="pay-open" open={open} onClick={() => setOpen(!open)} />}</span>}>
        {open && !ord && <div className="addbar flat"><input id="pay-new" autoFocus aria-label="새 근무 형태" placeholder="새 근무 형태" value={nm} maxLength={20} onChange={(e) => setNm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && add()} /><button className="btn" id="pay-add" disabled={busy || !nm.trim()} onClick={add}>저장</button></div>}
        {ord ? <OrderList id="pay-order" list={types} note="직원 정보의 근무 형태 고르는 칸도 같은 순서로 보여요." busy={busy} onSave={async (ids) => { if (await call("save_pay_type_order", { c: srv.act, ids })) { await load(); setOrd(false); alertMsg("근무 형태 순서를 저장했어요."); } }} onClose={() => setOrd(false)} /> : <>
        <div className="paytypes" id="pay-types">{types.map((t) => <button key={t.id} type="button" data-type={t.name} className={t === cur ? "on" : ""} aria-pressed={t === cur} onClick={() => setSel(t.id)}><span>{t.name}</span><small className="muted">{staffOf(t).length}명</small></button>)}</div></>}
        {err && <p className="small errtxt" id="pay-err">{err}</p>}
      </Card>
      <PayVisible notes={data.notes} call={call} busy={busy} load={load} /></div>
      {cur && <PayTypeCard key={cur.id} t={cur} staff={staffOf(cur)} notes={data.notes} only={types.length === 1} call={call} busy={busy} load={load} />}
    </div>
  );
}
/* 강사별로 급여를 본인에게 보일지. 끄면 이번 달 수업 횟수만, 켜면 세전·세후까지 */
function PayVisible({ notes, call, busy, load }) {
  const { srv } = useStore(), wide = useWide();
  const ed = may(srv, "wage.edit") || may(srv, "perm.edit"), L = srv.centerStaff.filter((s) => s.role === "trainer"), on = L.filter((s) => notes[s.id]?.show).length;
  const set = async (tid, vis) => { if (await call("save_pay_visible", { c: srv.act, tid, vis })) await load(); };
  if (!L.length) return null;
  return <Fold title="강사에게 급여 보이기" sum={`${on}/${L.length}명 켬`} right={wide && <span className="muted small">{on}/{L.length}명 켬</span>}>
      <p className="small muted">켜면 강사 본인이 이번 달 세전·세후 급여와 수업 횟수를 봐요. 끄면 수업 횟수만 보여요.</p>
      <div className="payshow" id="pay-show">{L.map((s) => <label key={s.id} className="swrow" data-show={s.name}><span>{s.name}</span><input type="checkbox" role="switch" className="switch" checked={!!notes[s.id]?.show} disabled={busy || !ed} onChange={(e) => set(s.id, e.target.checked)} /></label>)}</div>
      {ed && L.length > 1 && <div className="row"><button type="button" className="btn ghost small" id="pay-show-all" disabled={busy || on === L.length} onClick={() => set(null, true)}>모두 켜기</button><button type="button" className="btn ghost small" id="pay-show-none" disabled={busy || !on} onClick={() => set(null, false)}>모두 끄기</button></div>}
  </Fold>;
}
/* 강사 본인: 이번 달 수업 횟수, 관리자가 켜면 세전·세후까지. 무엇을 보낼지는 서버(my_pay)가 정함 */
function MyPayCard() {
  const { srv, db } = useStore();
  const [rows, setRows] = useState(null), [ask, setAsk] = useState(false), st = usePayLock(), open = !!(st && st.open);
  useEffect(() => { let live = true; srv.sb.rpc("my_pay").then(({ data, error }) => { if (live) setRows(error ? "bad" : data || []); }); return () => { live = false; }; }, [db.schedules, db.packages, open]);
  useEffect(() => { if (open) setAsk(false); }, [open]);
  if (rows === "bad") return <Card title="이번 달 수업"><p className="small errtxt">이번 달 수업을 불러오지 못했어요. 새로고침해 주세요.</p></Card>;
  if (!rows || !rows.length) return null;
  return rows.map((r) => (
    <Card key={r.center_id} title={`${+todayISO().slice(5, 7)}월 수업${r.show_pay ? " · 급여" : ""}`} tone="feature" right={<span className="muted small">{r.center_name}</span>}>
      <div className="mypay" data-mypay={r.center_name}>
        <div><span className="small muted">수업 횟수</span><b data-k="count">{r.lessons}회</b></div>
        {r.show_pay && !open && <div><span className="small muted">세전 · 세후</span><b className="hid" data-k="hidden" aria-label="가려짐">●●●●</b></div>}
        {r.show_pay && open && r.gross != null && <><div><span className="small muted">세전</span><b data-k="gross">{won(+r.gross)}</b></div><div><span className="small muted">세후</span><b data-k="net">{won(+r.net)}</b></div></>}
      </div>
      {r.show_pay && (open || ask) && <PayGate inline />}
      {r.show_pay && !open && !ask && <button type="button" className="textbtn" id="mypay-show" onClick={() => setAsk(true)}>금액 보기</button>}
      {r.show_pay && open && r.gross == null && <p className="small muted">관리자가 아직 급여를 정하지 않았어요.</p>}
      <p className="small muted">오늘까지 끝난 수업 기준이에요.{r.planned > 0 ? ` 이번 달에 예정된 수업이 ${r.planned}회 더 있어요.` : ""}{r.show_pay && open && r.gross != null ? " 예상 금액이라 실제 지급액과 다를 수 있어요." : ""}</p>
    </Card>
  ));
}
function PayTypeCard({ t, staff, notes, only, call, busy, load }) {
  const { srv } = useStore();
  const ed = may(srv, "wage.edit");
  const [f, setF] = useState(t.cfg), [name, setName] = useState(t.name), [all, setAll] = useState(false), [msg, setMsg] = useState(""), [ask, setAsk] = useState(false);
  const own = staff.filter((s) => notes[s.id]?.pay && (s.role !== "admin" || s.id === srv.user.id || srv.master)); // 일괄 적용할 수 있는, 따로 설정한 직원
  const dirty = !paySame(f, t.cfg) || name.trim() !== t.name || (all && own.length > 0);
  const save = async () => {
    setMsg("");
    if (!(await call("save_pay_type", { c: srv.act, pid: t.id, nm: name.trim(), conf: payNorm(f), all_staff: all }))) return;
    await load(); setAll(false); setMsg("저장했어요.");
  };
  return (
    <Card title={t.name} right={<span className="muted small">직원 {staff.length}명</span>}>
      <p className="small muted">{ed ? "관리자만 보고 고칠 수 있어요." : offText("급여 설정 수정")} 이 근무 형태인 직원의 급여 계산에 바로 쓰여요.</p>
      <PayNotice />
      <Field label="근무 형태 이름"><input id="pay-name" value={name} maxLength={20} disabled={!ed} onChange={(e) => setName(e.target.value)} /></Field>
      <PayForm value={f} ro={!ed} onChange={(x) => { setF(x); setMsg(""); }} />
      {staff.length > 0 && <div className="field"><span>이 근무 형태인 직원</span><div className="chips" id="pay-staff">{staff.map((s) => <span key={s.id} className="chip t"><button type="button" className="linkbtn" onClick={() => openStaff(s.id, "pay")}>{s.name}</button>{notes[s.id]?.pay ? " · 따로 설정" : ""}</span>)}</div></div>}
      {ed && own.length > 0 && <label className="check small" htmlFor="pay-all"><input id="pay-all" type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /><span>이미 따로 설정한 직원 {own.length}명에게도 일괄 적용</span></label>}
      {ed && <div className="row wrap">
        <button className="btn small" id="pay-save" disabled={busy || !dirty || !name.trim() || !!payBad(f)} onClick={save}>저장</button>
        {ask ? <><span className="small">‘{t.name}’ 근무 형태와 급여 설정을 지워요.</span><button className="btn danger small" id="pay-del-ok" disabled={busy} onClick={async () => { if (await call("delete_pay_type", { pid: t.id })) await load(); else setAsk(false); }}>삭제</button><button className="btn ghost small" onClick={() => setAsk(false)}>취소</button></>
          : !only && <button className="btn ghost small" id="pay-del" disabled={staff.length > 0} onClick={() => setAsk(true)}>근무 형태 삭제</button>}
        {msg && !dirty && <span className="small muted" id="pay-msg">{msg}</span>}
      </div>}
      {ed && staff.length > 0 && !only && <p className="small muted">이 근무 형태인 직원이 있어서 지울 수 없어요.</p>}
    </Card>
  );
}
/* 직원 한 명의 급여: 한 달 예상 급여 + 이 직원만 따로 설정 */
function StaffPay({ t, note, types, locked: locked0, call, busy, onSaved }) {
  const { db, srv } = useStore(), locked = locked0 || !may(srv, "wage.edit");
  const type = types.find((x) => x.name === note.info?.work), saved = note.pay || null, eff = saved || (type && type.cfg);
  const [own, setOwn] = useState(!!saved), [f, setF] = useState(eff || {}), [last, setLast] = useState(false), [msg, setMsg] = useState("");
  const k0 = JSON.stringify([saved, type && type.cfg]);
  useEffect(() => { setOwn(!!saved); setF(eff || {}); }, [k0]);
  const dirty = own !== !!saved || (own && !paySame(f, saved));
  const save = async () => { setMsg(""); if (await call("save_staff_pay", { c: srv.act, tid: t.id, conf: own ? payNorm(f) : null })) { await onSaved(); setMsg("저장했어요."); } };
  const ym = (last ? addDays(todayISO().slice(0, 8) + "01", -1) : todayISO()).slice(0, 7);
  const [calc, setCalc] = useState(null); // { r: 끝난 수업까지, more: 예정까지 }
  useEffect(() => {
    let live = true; setCalc(null);
    if (!eff) return;
    const get = (all) => srv.sb.rpc("staff_pay_calc", { c: srv.act, tid: t.id, ym, all_month: all });
    Promise.all([get(false), last ? null : get(true)]).then(([a, b]) => { if (live) setCalc(a.error || (b && b.error) ? { bad: true } : { r: a.data, more: b && b.data }); });
    return () => { live = false; };
  }, [k0, ym, db.schedules, db.packages]);
  const { r, more } = calc || {};
  const line = (l, v, sub) => <li key={l}><span>{l}{sub && <small className="muted"> {sub}</small>}</span><b>{v}</b></li>;
  return (
    <div className="staffpay" id="st-pay">
      <p className="small muted" style={{ marginTop: 12 }}>회원에게는 보이지 않아요. {t.role !== "trainer" ? "관리자만 볼 수 있어요." : note.show ? "이 강사는 이번 달 세전·세후 급여를 볼 수 있어요." : "이 강사는 이번 달 수업 횟수만 볼 수 있어요."}{t.role === "trainer" && <> <button type="button" className="linkbtn" id="pay-show-go" onClick={() => goTab("pay")}>보이기 설정</button></>}</p>
      {eff && !r ? <p className={"small " + (calc && calc.bad ? "errtxt" : "muted")}>{calc && calc.bad ? "급여를 계산하지 못했어요. 새로고침해 주세요." : "계산하는 중…"}</p> : r ? <div className="paysum" id="pay-sum">
        <Seg value={last ? "last" : "now"} options={[["now", "이번 달"], ["last", "지난달"]]} onChange={(v) => setLast(v === "last")} small />
        <div className="paysum-h"><span className="small muted">{+ym.slice(5)}월 예상 급여</span><b id="pay-net">{won(r.net)}</b></div>
        <ul>
          {line("기본급", won(r.c.base))}
          {r.lessons.map((x) => line(x.label, won(x.n * x.pay), `${won(x.pay)} × ${x.n}회`))}
          {!r.lessons.length && line("수업료", won(0), "끝난 수업 없음")}
          {r.c.inc.how && line("인센티브", won(r.inc), `판매 ${won(r.sales)}`)}
          {r.c.tax.on && line("세전 합계", won(r.gross))}
          {r.c.tax.on && line("세금 공제", "-" + won(r.tax), `${r.c.tax.rate}%`)}
        </ul>
        {more && more.count > r.count && <p className="small muted" id="pay-more">남은 예정 수업 {more.count - r.count}회까지 더하면 {won(more.net)}</p>}
        {r.c.inc.how && r.noPrice > 0 && <p className="small muted">가격을 적지 않은 판매 {r.noPrice}건은 빠졌어요.</p>}
        <p className="small muted">끝난 수업까지 계산한 금액이에요. 보강은 넣지 않고, 같은 시각 수업은 한 수업으로 세요.</p>
      </div> : <p className="small muted" id="pay-none">근무 정보에서 근무 형태를 고르고 저장하면 급여가 계산돼요.</p>}
      <div className="field"><span>급여 설정</span>
        <p className="small" id="pay-from">{saved ? "이 직원만 따로 설정했어요." : type ? <>‘{type.name}’ 설정을 따라요. <button type="button" className="linkbtn" onClick={() => goTab("pay")}>급여 설정 보기</button></> : "아직 정한 설정이 없어요."}</p></div>
      {!locked && <>
        <label className="check small" htmlFor="pay-own"><input id="pay-own" type="checkbox" checked={own} onChange={(e) => { setOwn(e.target.checked); setMsg(""); }} /><span>이 직원만 따로 설정</span></label>
        {own && <PayNotice />}{own && <PayForm key={k0} value={f} onChange={(x) => { setF(x); setMsg(""); }} />}
        {(own || dirty || msg) && <div className="row"><button className="btn small" id="st-pay-save" disabled={busy || !dirty || (own && !!payBad(f))} onClick={save}>저장</button>{msg && !dirty && <span className="small muted" id="st-pay-msg">{msg}</span>}</div>}
      </>}
    </div>
  );
}

/* 순서 바꾸기 (직원 목록·근무 형태 공용): 손잡이를 끌거나 화살표로. 저장하면 이 센터 관리자 모두에게 같은 순서. list: id·name(·sub) */
function OrderList({ id, list, note, busy, onSave, onClose }) {
  const [L, setL] = useState(list), [drag, setDrag] = useState(null), box = useRef(null);
  const move = (id, to) => setL((o) => { const i = o.findIndex((x) => x.id === id); if (i < 0 || to < 0 || to >= o.length || to === i) return o; const n = o.slice(); n.splice(to, 0, n.splice(i, 1)[0]); return n; });
  const onMove = (e) => {
    if (!drag) return;
    const rows = [...box.current.children], y = e.clientY, i = L.findIndex((x) => x.id === drag);
    // 옆 줄의 가운데를 넘었을 때만 자리를 바꿈
    const mid = (k) => { const r = rows[k].getBoundingClientRect(); return r.top + r.height / 2; };
    let to = i; while (to > 0 && y < mid(to - 1)) to--; while (to < rows.length - 1 && y > mid(to + 1)) to++;
    if (to !== i) move(drag, to);
  };
  const end = () => setDrag(null), same = L.every((x, i) => x.id === list[i].id);
  return (
    <div id={id}>
      <p className="small muted">손잡이(≡)를 끌거나 화살표를 눌러 옮기세요. {note}</p>
      <ul className="ordlist" ref={box}>{L.map((t, i) => <li key={t.id} data-order={t.name} className={drag === t.id ? "drag" : ""}>
        <span className="ordgrip" aria-hidden="true" onPointerDown={(e) => { if (e.button > 0) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag(t.id); }} onPointerMove={onMove} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>≡</span>
        <span className="ordname">{t.name}{t.sub && <small className="muted"> {t.sub}</small>}</span>
        <button type="button" className="btn ghost small" aria-label={t.name + " 위로"} disabled={!i} onClick={() => move(t.id, i - 1)}>↑</button>
        <button type="button" className="btn ghost small" aria-label={t.name + " 아래로"} disabled={i === L.length - 1} onClick={() => move(t.id, i + 1)}>↓</button>
      </li>)}</ul>
      <div className="row wrap"><button className="btn small" id="ord-save" disabled={busy || same} onClick={() => onSave(L.map((x) => x.id))}>순서 저장</button><button className="btn ghost small" id="ord-name" onClick={() => setL(sortMembers(L))}>가나다순</button><button className="btn ghost small" onClick={onClose}>취소</button></div>
    </div>
  );
}

/* 직원 관리 탭 (관리자용. 강사 본인은 TrainerProfileForm, 회원은 TrainersTab): 센터 강사의 정보 적기, 담당 회원, 수업 기록. 연락처·메모는 staff_notes, 이 센터에서의 근무 정보는 staff_info, 급여는 위 급여 설정 */
const INFO_BLANK = { joined: "", work: "", hours: "", cats: [], certs: "" };
function StaffTab() {
  const { srv, db } = useStore();
  const { call, assignMany, busy, err } = useAdminCalls();
  const wide = useWide(), trainers = srv.centerStaff, center = srv.act !== NO_CENTER;
  const { data, bad, load } = useStaffData();
  const [q, setQ] = useState(""), [open, setOpen] = useState(null), [ord, setOrd] = useState(false), [part, setPart] = useState("info"), [inv, setInv] = useState(false);
  useTabCmd("tempt-staff", (x) => { if (x.open) { setQ(""); setOrd(false); setOpen(x.open); setPart(x.part || "info"); } });
  useEffect(() => { setOrd(false); setOpen((id) => (trainers.some((t) => t.id === id) ? id : null)); }, [srv.act]);
  if (!center) return <PickCenter what="강사를 볼" />;
  const N = data ? data.notes : {}, ym = todayISO().slice(0, 7);
  const stat = (t) => {
    const members = db.members.filter((m) => (m.trainerIds || []).includes(t.id));
    const cls = db.sessions.filter((s) => (s.trainerIds || []).includes(t.id)).sort((a, b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || "")));
    // 이번 달 수업은 일정 기준 (취소 제외). 지난 수업 내용은 아래 운동 기록에서
    const month = (db.schedules || []).filter((s) => s.trainerId === t.id && s.kind === "lesson" && s.status !== "canceled" && dayOf(s.at).startsWith(ym)).length;
    return { members, cls, month };
  };
  const qq = q.trim().replace(/\s/g, "").toLowerCase();
  const list = trainers.filter((t) => !qq || t.name.replace(/\s/g, "").toLowerCase().includes(qq) || (N[t.id]?.phone || "").replace(/\D/g, "").includes(qq.replace(/\D/g, "") || "#"));
  const detail = (t) => (bad || !data ? <StaffLoading bad={bad} load={load} />
    : <StaffDetail key={t.id} t={t} note={N[t.id] || {}} types={data.types} paid={data.paid} part={part} setPart={setPart} st={stat(t)} call={call} assignMany={assignMany} busy={busy} onSaved={load} />);
  const hasTrainer = trainers.some((t) => t.role === "trainer");
  // 넓은 화면은 늘 한 명을 옆에 펼쳐 둠
  const sel = wide ? list.find((t) => t.id === open) || list.find((t) => t.role === "trainer") || list[0] : null;
  const one = !wide && open ? trainers.find((t) => t.id === open) : null;
  useBack(() => setOpen(null), !!one);
  const listCard = (
    <Card title={`직원 · ${trainers.length}명`} right={<span className="row nowrap textbtns">{trainers.length > 1 && may(srv, "staff.edit") && <button type="button" className="textbtn sub" id="st-ord" onClick={() => { setQ(""); setInv(false); setOrd(!ord); }}>{ord ? "닫기" : "순서"}</button>}{!ord && hasTrainer && may(srv, "staff.code") && <AddText id="st-add" open={inv} onClick={() => setInv(!inv)} />}</span>}>
      {ord ? <OrderList id="st-order" list={trainers.map((t) => ({ ...t, sub: t.title || ROLE_NAME[t.role] }))} note="일정의 강사별보기와 강사 고르는 칸도 같은 순서로 보여요." busy={busy} onSave={async (ids) => { if (await call("save_staff_order", { c: srv.act, ids })) { setOrd(false); alertMsg("직원 순서를 저장했어요."); } }} onClose={() => setOrd(false)} /> : <>
      <input id="st-q" className="search" type="search" placeholder="직원 이름·연락처 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      {!hasTrainer && <p className="small muted" id="st-none">아직 이 센터에 들어온 강사가 없어요. {may(srv, "staff.code") ? "위 강사 가입 코드를 보내 주세요." : "강사 가입 코드는 마스터에게 물어보세요."}</p>}
      {list.length === 0 && <p className="small muted center">조건에 맞는 직원이 없습니다.</p>}
      <ul className="mlist">{list.map((t) => { const st = stat(t), i = N[t.id]?.info || {}, isOpen = wide ? sel === t : open === t.id; return (
        <li key={t.id} className={"exrow" + (isOpen ? " open" : "")} data-staff={t.name}>
          <button className="mrow" onClick={() => setOpen(isOpen && !wide ? null : t.id)} aria-expanded={isOpen}>
            <span className="mname">{t.name}</span>
            <span className="muted small mlast">{t.title || ROLE_NAME[t.role]}{t.id === srv.user.id ? " · 나" : ""}<i className="chev" aria-hidden="true">›</i></span>
            <span className="muted small">담당 {st.members.length}명 · 이번 달 수업 {st.month}회{[...(i.cats || []).map((k) => (CATS.find(([c]) => c === k) || [])[1]), i.work, N[t.id]?.phone].filter(Boolean).map((x) => ` · ${x}`).join("")}{N[t.id]?.perm && <i className="tag pt own">권한 따로 설정</i>}{N[t.id]?.pay && <i className="tag pt own">급여 따로 설정</i>}</span>
          </button>
        </li>); })}</ul></>}
    </Card>
  );
  return (
    <>
      {wide ? <div className="mdsplit"><div className="mdlist stack">{(inv || !hasTrainer) && <SignupCode onClose={hasTrainer ? () => setInv(false) : null} />}{listCard}</div>{sel && <Card title={sel.name} right={<span className="muted small">{sel.title || ROLE_NAME[sel.role]}</span>}>{detail(sel)}</Card>}</div> : one ? <><div><button type="button" className="textbtn" id="st-back" onClick={() => setOpen(null)}>‹ 직원 목록</button></div><div data-staff={one.name} className="open"><Card title={one.name} right={<span className="muted small mlast">{one.title || ROLE_NAME[one.role]}</span>}>{detail(one)}</Card></div></> : <>{(inv || !hasTrainer) && <SignupCode onClose={hasTrainer ? () => setInv(false) : null} />}{listCard}</>}
      {err && <p className="small errtxt" id="adm-err">{err}</p>}
    </>
  );
}
/* 근무 요일·시간: 요일 체크 + 시작·종료 시각 선택. 저장은 한 줄 글자로 (staff_info.info.hours, 예: "월·수·금 14:00~22:00, 토 09:00~14:00") */
const WORK_TIMES = Array.from({ length: (DAY_END - DAY_START) * 2 + 1 }, (_, i) => `${pad2(DAY_START + Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`);
// 글자 → { 월: ["14:00", "22:00"], … }. 예전에 자유롭게 적은 글이면 null
function parseHours(text) {
  const out = {};
  for (const seg of (text || "").split(", ").filter(Boolean)) {
    const m = seg.match(/^([월화수목금토일](?:·[월화수목금토일])*)(?: (\d\d:\d\d)?~(\d\d:\d\d)?)?$/);
    if (!m) return null;
    m[1].split("·").forEach((d) => { out[d] = [m[2] || "", m[3] || ""]; });
  }
  return out;
}
function hoursText(map) {
  const groups = new Map(); // 시간이 같은 요일끼리 묶음
  WD_MON.filter((d) => map[d]).forEach((d) => { const [s, e] = map[d], k = s || e ? ` ${s}~${e}` : ""; groups.set(k, [...(groups.get(k) || []), d]); });
  return [...groups].map(([k, ds]) => ds.join("·") + k).join(", ");
}
const hoursOk = (text) => Object.values(parseHours(text) || {}).every(([s, e]) => (!s && !e) || (s && e && s < e));
function WorkHours({ value, onChange }) {
  const [split, setSplit] = useState(false);
  const old = parseHours(value) === null, map = parseHours(value) || {};
  const days = WD_MON.filter((d) => map[d]), first = days.length ? map[days[0]] : ["", ""];
  const each = days.length > 1 && (split || days.some((d) => map[d].join() !== first.join()));
  const put = (m) => onChange(hoursText(m));
  const setTime = (ds, [s, e]) => put({ ...map, ...Object.fromEntries(ds.map((d) => [d, [s, s && e && e <= s ? "" : e]])) });
  const pick = (id, label, ds, [s, e]) => (
    <div className="wh-time" id={id}>
      {label && <b>{label}</b>}
      <select aria-label={(label ? label + "요일 " : "") + "시작 시간"} disabled={!days.length} value={s} onChange={(ev) => setTime(ds, [ev.target.value, e])}><option value="">시작 시간</option>{WORK_TIMES.slice(0, -1).map((x) => <option key={x}>{x}</option>)}</select>
      <span>~</span>
      <select aria-label={(label ? label + "요일 " : "") + "종료 시간"} disabled={!days.length} value={e} onChange={(ev) => setTime(ds, [s, ev.target.value])}><option value="">종료 시간</option>{WORK_TIMES.filter((x) => x > (s || WORK_TIMES[0])).map((x) => <option key={x}>{x}</option>)}</select>
    </div>);
  return (
    <div className="field" id="st-hours"><span>근무 요일·시간</span>
      {old && <p className="small muted" id="wh-old">전에 적은 내용: {value} · 요일을 고르면 새 내용으로 바뀌어요.</p>}
      <div className="wh-days" role="group" aria-label="근무 요일">{WD_MON.map((d) => <label key={d} className="check small"><input type="checkbox" data-wd={d} checked={!!map[d]} onChange={(e) => { const m = { ...map }; if (e.target.checked) m[d] = first; else delete m[d]; put(m); }} />{d}</label>)}</div>
      {each ? days.map((d) => <React.Fragment key={d}>{pick("wh-" + WD_MON.indexOf(d), d, [d], map[d])}</React.Fragment>) : pick("wh-all", "", days, first)}
      {days.length > 1 && <label className="check small"><input type="checkbox" id="wh-each" checked={each} onChange={(e) => { setSplit(e.target.checked); if (!e.target.checked) setTime(days, first); }} />요일마다 시간 다르게</label>}
      {!hoursOk(value) && <p className="small warn" id="wh-warn">시작 시간과 종료 시간을 모두 골라 주세요.</p>}
    </div>
  );
}
function StaffDetail({ t, note, types, paid, part, setPart, st, call, assignMany, busy, onSaved }) {
  const { srv, db, openMember } = useStore();
  const self = t.id === srv.user.id;
  const edOk = may(srv, "staff.edit"), outOk = may(srv, "staff.out"), wageOk = may(srv, "wage.view"), permOk = may(srv, "perm.edit");
  const locked = t.role === "admin" && !self && !srv.master; // 다른 관리자의 정보는 마스터만 고침 (서버도 같음)
  const base = { name: t.name, role: t.role, phone: note.phone || "", memo: note.memo || "", title: t.titleId || "" }, info0 = { ...INFO_BLANK, ...(note.info || {}) };
  const [f, setF] = useState(base), [info, setInfo] = useState(info0);
  const k0 = JSON.stringify([base, info0]);
  useEffect(() => { setF(base); setInfo(info0); }, [k0]);
  const [msg, setMsg] = useState("");
  const dirtyT = f.title !== base.title && f.role === "trainer" && t.role === "trainer",  dirtyA = JSON.stringify({ ...f, title: "" }) !== JSON.stringify({ ...base, title: "" }), dirtyB = JSON.stringify(info) !== JSON.stringify(info0), dirty = dirtyA || dirtyB || dirtyT;
  const out = f.role === "member" && f.role !== t.role;
  const save = async () => {
    setMsg("");
    if (dirtyT && !(await call("set_staff_title", { c: srv.act, uid: t.id, tl: f.title || null }))) return;
    // 근무 정보를 먼저: 앞 호출이 끝나면 화면을 새로 불러오므로
    if (dirtyB && !out && !(await call("save_staff_info", { c: srv.act, tid: t.id, inf: info }))) return;
    if (dirtyA && !(await call("save_staff", { tid: t.id, nm: f.name, rl: f.role, ph: f.phone.trim(), mm: f.memo }))) { await onSaved(); return; }
    await onSaved(); setMsg("저장했어요.");
  };
  const adminIds = srv.myCenters.filter((c) => c.role === "admin").map((c) => c.id);
  const rest = sortMembers(db.members.filter((m) => (m.centers || []).some((c) => adminIds.includes(c)) && !(m.trainerIds || []).includes(t.id) && may(srv, "mem.assign", m)));
  const mname = (id) => db.members.find((m) => m.id === id)?.name || "회원";
  const [picking, setPicking] = useState(false);
  const find = useListSearch(sortMembers(st.members), "st-mq");
  const setI = (k, v) => setInfo({ ...info, [k]: v });
  return (
    <div className="exedit staffedit" onClick={(ev) => ev.stopPropagation()}>
      {locked && <p className="small muted" id="st-locked">다른 관리자의 정보는 마스터만 고칠 수 있어요.</p>}
      {!locked && !edOk && <p className="small muted" id="st-off">{offText("직원 정보 수정")}</p>}
      {note.perm && <p className="small" id="st-perm-own">이 사람은 권한을 따로 설정했어요. {t.role === "trainer" ? "직책 설정" : "관리자 전체 설정"}보다 먼저 따라요.{permOk && !locked && <> <button type="button" className="linkbtn" onClick={() => openPerm(t.id)}>설정 보기</button></>}</p>}
      <div id="st-part" style={{ marginTop: 12 }}><Seg value={part === "pay" && !wageOk ? "info" : part} options={[["info", "근무 정보"], ...(wageOk ? [["pay", "급여"]] : []), ["profile", "회원용 프로필"]]} onChange={setPart} small /></div>
      <div hidden={part !== "profile"}><p className="small muted" style={{ margin: "12px 0" }}>강사가 직접 쓰는 프로필과 같은 내용이에요. 담당 회원에게 보여요.</p><TrainerProfileForm tid={t.id} locked={locked || !edOk} /></div>
      {part === "pay" && wageOk && <PayGate inline>{paid ? <StaffPay t={t} note={note} types={types} locked={locked} call={call} busy={busy} onSaved={onSaved} /> : <StaffLoading />}</PayGate>}
      <div hidden={part !== "info" && !(part === "pay" && !wageOk)}>
      <p className="small muted" style={{ marginTop: 12 }}>이 칸은 관리자만 봐요. 강사와 회원에게는 보이지 않아요.</p>
      <fieldset className="plain" disabled={locked || !edOk}>
      <div className="form cols">
        <Field label="이름"><input id="st-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="연락처"><input id="st-phone" type="tel" inputMode="tel" maxLength={30} placeholder="010-0000-0000" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        {t.role === "trainer" ? <Field label="직책" hint={permOk ? <>권한은 직책을 따라요. <button type="button" className="linkbtn" id="st-title-go" onClick={() => { tabCmd("tempt-perm", {}); goTab("admin"); }}>직책 추가·권한</button></> : ""}><select id="st-role" value={f.role === "trainer" && f.title ? "t:" + f.title : f.role} onChange={(e) => { const v = e.target.value, x = v.startsWith("t:"); setF({ ...f, role: x ? "trainer" : v, title: x ? v.slice(2) : "" }); }}>
          <option value="trainer" disabled={!permOk && !!base.title}>강사</option>{srv.titles.map((x) => <option key={x.id} value={"t:" + x.id} disabled={!permOk && x.id !== base.title}>{x.name}</option>)}{srv.master && <option value="admin">센터 관리자로 바꾸기</option>}{(outOk || out) && <option value="member">센터에서 강사 해제</option>}</select></Field>
          : srv.master && !self && <Field label="센터 관리자" hint="관리자는 센터 주인이라 직책이 없어요"><select id="st-role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="admin">관리자</option><option value="trainer">강사로 바꾸기</option><option value="member">센터에서 해제</option></select></Field>}
        <Field label="근무 형태" hint={wageOk ? <>급여 계산에 쓰여요. <button type="button" className="linkbtn" id="st-work-go" onClick={() => goTab("pay")}>근무 형태 추가·수정</button></> : offText("급여 설정 보기")}><select id="st-work" disabled={!wageOk} value={info.work} onChange={(e) => setI("work", e.target.value)}><option value="">선택 안 함</option>{[...types.map((x) => x.name), ...(info.work && !types.some((x) => x.name === info.work) ? [info.work] : [])].map((w) => <option key={w}>{w}</option>)}</select></Field>
        <Field label="입사일"><input id="st-joined" type="date" value={info.joined} onChange={(e) => setI("joined", e.target.value)} /></Field>
      </div>
      <div className="field"><span>담당 종목</span><div className="chips" id="st-cats">{CATS.map(([k, l]) => <button key={k} type="button" className={"chip tog" + (info.cats.includes(k) ? " on" : "")} aria-pressed={info.cats.includes(k)}
        onClick={() => setI("cats", CATS.map(([c]) => c).filter((c) => (c === k) !== info.cats.includes(c)))}>{l}</button>)}</div></div>
      <WorkHours key={t.id} value={info.hours} onChange={(v) => setI("hours", v)} />
      {info0.certs && <Field label="자격·경력 (관리자 기록)" hint="회원에게 보여 줄 자격·경력은 ‘회원용 프로필’에 적으세요"><textarea id="st-certs" rows="2" maxLength={1000} value={info.certs} onChange={(e) => setI("certs", e.target.value)} /></Field>}
      <Field label="관리자 메모"><textarea id="st-memo" rows="2" maxLength={2000} placeholder="예: 신규 상담 가능, 12월 휴가 예정" value={f.memo} onChange={(e) => setF({ ...f, memo: e.target.value })} /></Field>
      </fieldset>
      {out && <p className="warn small">해제하면 이 센터에서 빠지고 여기 적은 근무 정보가 지워지며, 담당 회원 {st.members.length}명의 배정과 앞으로의 수업 일정이 모두 풀려요. 회원과 지난 기록은 센터에 남고, 그 강사는 센터 없는 개인 강사가 돼요.</p>}
      {!locked && !edOk && outOk && t.role === "trainer" && <button type="button" className="btn ghost small" id="st-out" onClick={() => setF({ ...f, role: out ? t.role : "member" })}>{out ? "해제 안 하기" : "센터에서 강사 해제"}</button>}
      {!locked && (edOk || out) && <div className="row">
        <button className={"btn small" + (out ? " danger" : "")} id="st-save" disabled={busy || !dirty || !f.name.trim() || (!out && !hoursOk(info.hours))} onClick={save}>{out ? "강사 해제" : "저장"}</button>
        {msg && !dirty && <span className="small muted" id="st-msg">{msg}</span>}
      </div>}
      </div>

      <div className="field"><span>담당 회원 {st.members.length}명</span>{find.box}{find.none}
        <div className="chips" id="st-members">
          {find.shown.map((m) => <span key={m.id} className="chip t"><button type="button" className="linkbtn" onClick={() => openMember(m.id)}>{m.name}</button>{may(srv, "mem.assign", m) && <button className="x" aria-label={m.name + " 배정 해제"} disabled={busy} onClick={() => call("unassign_trainer", { mid: m.id, tid: t.id })}>×</button>}</span>)}
          {!st.members.length && <span className="muted small">담당 회원 없음</span>}
        </div><em>회원 이름을 누르면 그 회원 화면으로 갑니다</em>
        {rest.length > 0 && (picking
          ? <PickMembers members={rest} who={t.name} busy={busy} onAssign={(ids) => assignMany(t.id, ids)} onClose={() => setPicking(false)} />
          : <button type="button" className="btn ghost small" id="st-assign" disabled={busy} onClick={() => setPicking(true)}>+ 회원 배정 (여러 명 선택)</button>)}
      </div>

      {may(srv, "work.view") && <div className="field"><span>수업한 운동 기록 · 총 {st.cls.length}회</span>
        {st.cls.length ? <div className="st-cls">{st.cls.slice(0, 8).map((s) => (
          <div key={s.id} className="sline"><span className="date">{s.date.slice(5).replace("-", ".")} {s.time}</span>
            <span className="names"><button type="button" className="linkbtn" onClick={() => openMember(s.memberId)}>{mname(s.memberId)}</button> · {s.entries.map(entryLabel).join(" · ")}</span></div>))}
          {st.cls.length > 8 && <p className="small muted">최근 8회만 보여요. 전체는 각 회원의 캘린더에서 볼 수 있어요.</p>}
        </div> : <p className="small muted">아직 이 강사와의 수업 기록이 없어요.</p>}
      </div>}
    </div>
  );
}


/* 홈 맨 위: 오늘 일정 · 확인할 요청 · 남은 과제 */
function TodayCard({ go }) {
  const { db, srv } = useStore();
  const isMem = srv.profile.role === "member";
  const { sch: own, asg, mine } = useMySchedules();
  // 마스터: 보고 있는 센터 강사들의 일정 모두 (일정 탭의 전체와 같은 범위)
  const all = srv.master, ids = new Set([srv.user.id, ...srv.centerStaff.map((p) => p.id)]), sch = all ? (db.schedules || []).filter((s) => ids.has(s.trainerId)) : own;
  const now = new Date(), today = todayISO();
  const todays = sch.filter((s) => dayOf(s.at) === today && s.status !== "canceled").sort((a, b) => a.at - b.at);
  const ended = todays.filter((s) => schEnd(s) <= now).length; // 센터 전체는 많아서 남은 일정만 줄로 보여 줌
  const next = sch.filter((s) => s.status === "planned" && s.at > now).sort((a, b) => a.at - b.at)[0];
  const reqs = (db.requests || []).filter((r) => r.status === "pending" && (isMem ? mine.has(r.memberId) : r.trainerId === srv.user.id)).length;
  const todo = asg.filter((a) => (isMem ? !a.doneAt : a.doneAt && dayOf(a.doneAt) >= addDays(today, -3))).length;
  const nm = (s) => (isMem ? (PEOPLE[s.trainerId]?.name || "강사") + " 강사" : memberName(db, s.memberId));
  return (
    <Card title={`${all ? "센터 오늘 일정" : "오늘 일정"} · ${todays.length}개`} tone="feature" right={<button className="btn ghost small" onClick={() => go("schedule")}>일정 보기</button>}>
      {todays.length ? <><ul className="clist" id="today-list">{(all ? todays.filter((s) => schEnd(s) > now) : todays).map((s) => <li key={s.id}><span><b>{hm(s.at)}</b> {nm(s)} <span className="small muted">{SCH_KIND[s.kind]} · {STATE_NAME[schState(s, now)]}{all && s.trainerId !== srv.user.id ? ` · ${staffNames(srv.centerStaff, [s.trainerId])}` : ""}</span></span></li>)}</ul>{all && ended > 0 && <p className="small muted" id="today-ended">끝난 일정 {ended}개는 일정 탭에서 볼 수 있어요.</p>}</>
        : <p className="small muted">{next ? `다음 일정: ${mdText(dayOf(next.at))} ${wdOf(dayOf(next.at))} ${hm(next.at)} · ${nm(next)}` : "잡힌 일정이 없어요."}</p>}
      {(reqs > 0 || todo > 0) && <div className="row wrap" style={{ marginTop: 8 }}>
        {reqs > 0 && <button className="btn small" onClick={() => go("schedule")}>{isMem ? `보낸 요청 ${reqs}건` : `확인할 요청 ${reqs}건`}</button>}
        {todo > 0 && <button className="btn ghost small" onClick={() => go("assign")}>{isMem ? `남은 과제 ${todo}개` : `최근 제출한 과제 ${todo}개`}</button>}
      </div>}
    </Card>
  );
}


/* 강사 구독 등급 (2026-11-26): 월 요금 · 연결 회원 수. 회원은 무료 */
const PLANS = [
  { id: "basic", name: "베이직", price: 9000, limit: 15 },
  { id: "standard", name: "스탠다드", price: 15000, limit: 30 },
  { id: "pro", name: "프로", price: 23800, limit: null },
];
const euro = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; const j = c >= 0 && c < 11172 ? c % 28 : 0; return w + (j === 0 || j === 8 ? "로" : "으로"); };
const planOf = (id) => PLANS.find((p) => p.id === id) || null;
const won = (n) => n.toLocaleString("ko-KR") + "원";
const limitText = (p) => (p.limit == null ? "회원 무제한" : `회원 ${p.limit}명`);
// 강사의 회원 수 (서버 member_limit_check와 같은 기준: 등록 대기 포함, 회원 본인 행 제외)와 한도
function quotaOf(db, tid, planId, master) {
  const used = db.members.filter((m) => !m.mine && (m.trainerIds || []).includes(tid)).length;
  if (master) return { used, limit: null, plan: null, full: false };
  const plan = planOf(planId);
  const limit = plan ? plan.limit : 0;
  return { used, limit, plan, full: limit != null && used >= limit };
}
function useMemberQuota() {
  const { db, srv } = useStore();
  if (!srv || srv.profile.role !== "trainer") return null;
  return quotaOf(db, srv.user.id, srv.profile.plan, srv.covered);
}
const QuotaText = ({ q }) => <span className="nw">회원 <b>{q.used}</b>{q.limit != null ? ` / ${q.limit}명` : "명 (무제한)"}</span>;
function PlanPicker({ value, onChange }) {
  return (
    <div className="plans" id="plan-pick" role="radiogroup" aria-label="강사 구독 등급">
      {PLANS.map((p) => <button key={p.id} type="button" role="radio" aria-checked={value === p.id} data-plan={p.id} className={"plan" + (value === p.id ? " on" : "") + (p.id === "pro" ? " best" : "")} onClick={() => onChange(p.id)}>
        <span className="pn"><b>{p.name}</b><span className="lm">{limitText(p)} 연동</span></span><span className="pr">월 {won(p.price)}</span>
      </button>)}
    </div>
  );
}

/* ───────── 강사 구독 결제 (토스페이먼츠 자동결제, 2026-11-29) ─────────
   카드 등록(토스 창) → 돌아오면 Edge Function(billing)이 빌링키 발급·첫 결제 → 등급·만료일은 서버가 바꿈.
   클라이언트 키(test_ck_… / live_ck_…)는 공개해도 되는 값. 비어 있으면 구독을 받지 않고, 개인 강사는 센터 강사 코드로만 열림. */
const TOSS_CLIENT_KEY = "";
const tossKey = () => (typeof window !== "undefined" && window.CG_TOSS_CK) || TOSS_CLIENT_KEY;
const billingOn = () => !!tossKey();
// 판매자 정보: 사업자등록·통신판매업 신고 뒤 채워 주세요 (빈칸이면 "등록 중"으로 보여요). 약관 페이지(legal)도 같이
const BIZ = { name: "크랙짐(CrackGym)", owner: "신석환", regNo: "550-08-02926", mailOrder: "", addr: "서울특별시 용산구 효창원로 184, 5층 501호(청파동3가)", tel: "", email: "crackgym00@gmail.com" };
const LEGAL = [["terms", "이용약관"], ["refund", "환불 정책"], ["privacy", "개인정보처리방침"]];
const LegalLinks = ({ id, keys }) => <span className="legal" id={id}>{LEGAL.filter(([k]) => !keys || keys.includes(k)).map(([k, l], i) => <React.Fragment key={k}>{i > 0 && " · "}<DocLink path={`legal/${k}.html`} className="nw">{l}</DocLink></React.Fragment>)}</span>;
function BizInfo() {
  const v = (x) => x || "등록 중";
  return <p className="small muted bizinfo" id="biz-info">
    <span className="nw">상호 {v(BIZ.name)}</span> · <span className="nw">대표 {v(BIZ.owner)}</span> · <span className="nw">사업자등록번호 {v(BIZ.regNo)}</span> · <span className="nw">통신판매업 {v(BIZ.mailOrder)}</span>{BIZ.addr && <> · {BIZ.addr}</>} · <span className="nw">문의 {v(BIZ.tel || BIZ.email)}</span>
  </p>;
}
const mdDot = (iso) => (iso ? `${+iso.slice(5, 7)}.${+iso.slice(8, 10)}` : "");
const addDaysISO = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const PAY_KIND = { first: "첫 결제", renew: "정기 결제", upgrade: "등급 올리기" };
const PAY_STATE = { done: "완료", failed: "실패", canceled: "환불", pending: "확인 중" };
async function callBilling(sb, body) {
  const { data, error } = await sb.functions.invoke("billing", { body });
  if (error) throw new Error("결제 서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  return data || { ok: false, error: "응답이 없어요." };
}
let tossLoading = null;
function loadToss() {
  if (window.TossPayments) return Promise.resolve(window.TossPayments);
  if (!tossLoading) tossLoading = new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = "https://js.tosspayments.com/v2/standard";
    s.onload = () => (window.TossPayments ? ok(window.TossPayments) : no(new Error("결제 창을 불러오지 못했어요.")));
    s.onerror = () => { tossLoading = null; no(new Error("결제 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.")); };
    document.head.appendChild(s);
  });
  return tossLoading;
}
// 카드 등록 창 열기 → 성공하면 이 주소로 돌아와요(?billing=ok&plan=…&customerKey=…&authKey=…)
async function startCardAuth(srv, plan) {
  const { data: ck, error } = await srv.sb.rpc("billing_customer");
  if (error) throw error;
  const TP = await loadToss();
  const base = location.href.split("?")[0].split("#")[0];
  const payment = TP(tossKey()).payment({ customerKey: ck });
  await payment.requestBillingAuth({
    method: "CARD", successUrl: `${base}?billing=ok&plan=${plan}`, failUrl: `${base}?billing=fail`,
    customerEmail: srv.user.email || undefined, customerName: srv.profile.display_name || undefined,
  });
}
// 토스 창에서 돌아왔을 때 한 번 처리
function useBillingReturn(srv, toast) {
  const done = useRef(false);
  useEffect(() => {
    if (!srv || done.current) return;
    const q = new URLSearchParams(location.search);
    if (!q.get("billing")) return;
    done.current = true;
    const clean = () => { try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {} };
    if (q.get("billing") === "fail") { clean(); if (q.get("code") !== "PAY_PROCESS_CANCELED") toast("카드 등록이 안 됐어요" + (q.get("message") ? `: ${q.get("message")}` : ".")); return; }
    const body = { action: "issue", authKey: q.get("authKey"), customerKey: q.get("customerKey"), plan: q.get("plan") };
    clean(); toast("카드를 확인하고 결제하는 중이에요…");
    callBilling(srv.sb, body).then((r) => {
      toast(r.ok ? (r.none ? "카드를 바꿨어요. 다음 결제부터 이 카드로 결제돼요." : `결제됐어요${r.amount ? ` (${won(r.amount)})` : ""}. 강사 기능을 모두 쓸 수 있어요.`) : r.error);
      srv.reload();
    }).catch((e) => { toast(errMsg(e)); srv.reload(); });
  }, [srv]);
}
// 구독 상태 한 줄 (자동 결제 기준)
function billLine(bill, plan) {
  if (!bill || !bill.paid_until) return null;
  const p = planOf(plan);
  if (bill.fail_count > 0) return { warn: true, text: bill.fail_count >= 3 ? `결제가 세 번 안 돼서 구독이 멈췄어요. 카드를 바꾸면 바로 다시 결제해요.` : `결제가 안 됐어요${bill.last_error ? ` (${bill.last_error})` : ""}. 내일 아침 다시 시도해요. 카드를 바꾸면 바로 결제해요.` };
  if (!bill.auto_renew) return { text: `자동 결제 해지됨 · ${mdDot(bill.paid_until)}까지 사용` };
  const next = planOf(bill.next_plan) || p;
  return { text: `다음 결제 ${mdDot(addDaysISO(bill.paid_until, 1))} · 월 ${won(next ? next.price : 0)}${bill.next_plan ? ` (${euro(next.name)} 바뀜)` : ""}` };
}

function AgreeBox({ on, set, plan }) {
  const p = planOf(plan);
  return <label className="agree" id="bill-agree"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
    <span className="small">매달 같은 날 <b className="nw">{won(p.price)}</b>이 자동 결제돼요. 언제든 해지할 수 있고 해지해도 결제한 기간 끝까지 써요. <LegalLinks />에 동의해요.</span></label>;
}

/* 강사 잠금: 구독 전에는 이 화면만 */
function TrainerLock() {
  const { srv } = useStore();
  if (STORE_APP || !billingOn()) return <StoreLock srv={srv} />;
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [plan, setPlan] = useState(srv.profile.plan || "standard"), [agree, setAgree] = useState(false);
  const s = subState(srv.profile.sub_until);
  const bill = srv.profile.billing;
  const card = async () => { setBusy(true); setMsg(""); try { await startCardAuth(srv, plan); } catch (e) { setMsg(errMsg(e)); } setBusy(false); };
  const again = async () => { setBusy(true); setMsg(""); try { const r = await callBilling(srv.sb, { action: "start", plan }); setMsg(r.ok ? "결제됐어요. 잠시만요…" : r.error); await srv.reload(); } catch (e) { setMsg(errMsg(e)); } setBusy(false); };
  const check = async () => { setBusy(true); await srv.reload(); setBusy(false); setMsg("아직 잠겨 있어요. 열리면 이 화면이 바로 사라져요."); };
  return (
    <div className="stack lockwrap" id="trainer-lock">
      <div className="lockicon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5" /></svg></div>
      <Card title="강사 구독이 필요해요" tone="feature">
        <p className="small">가입은 끝났어요. 구독하면 TEMPT PT 강사 기능을 모두 쓸 수 있어요.</p>
        <ul className="lockfeat small">
          <li>회원 등록 · 초대 코드로 회원과 연결</li>
          <li>회원권·대여권 판매 · 세션 자동 소진</li>
          <li>일정 일간·주간·월간 · 여러 날 한꺼번에 잡기</li>
          <li>회원 요청 승인 · 과제 주기와 도장</li>
        </ul>
        <p className="small" style={{ marginTop: 12 }}><b className="gold">등급을 고르세요</b> · 연결할 회원 수에 맞게</p>
        <PlanPicker value={plan} onChange={setPlan} />
        <p className="small muted">회원은 TEMPT PT를 무료로 써요. 요금은 강사 구독만 있어요.</p>
        {srv.profile.sub_until && !s.on && <p className="small warnc">구독이 {s.label.replace("만료 · ", "")}에 끝났어요.{bill && bill.fail_count >= 3 ? " 카드 결제가 세 번 안 됐어요." : ""}</p>}
        <>
          <AgreeBox on={agree} set={setAgree} plan={plan} />
          {bill && bill.card ? <>
            <button className="btn wide" id="lock-again" disabled={busy || !agree} onClick={again}>{busy ? "잠시만요…" : "등록된 카드로 구독하기"}</button>
            <p className="small muted" id="lock-card">등록된 카드 {bill.card} · <button className="linkbtn" disabled={busy || !agree} onClick={card}>다른 카드 등록</button></p>
          </> : <button className="btn wide" id="lock-pay" disabled={busy || !agree} onClick={card}>{busy ? "잠시만요…" : "카드 등록하고 구독하기"}</button>}
          {msg && <p className="small" id="lock-msg" role="status">{msg}</p>}
          <p className="small muted">결제는 토스페이먼츠가 안전하게 처리해요. 카드 번호는 TEMPT PT에 저장되지 않아요.</p>
        </>
        <button className="btn ghost small" id="lock-check" disabled={busy} onClick={check}>열렸는지 확인</button>
      </Card>
      <JoinCenterCard />
      <p className="small muted center">강사 프로필은 지금도 오른쪽 위 내 메뉴 › 마이페이지에서 쓸 수 있어요.</p>
    </div>
  );
}

/* 스토어 앱, 그리고 카드 결제가 꺼져 있을 때의 잠금 화면: 가격·결제 안내 없이 센터 강사 코드로 여는 길만 */
function StoreLock({ srv }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const s = subState(srv.profile.sub_until);
  const check = async () => { setBusy(true); await srv.reload(); setBusy(false); setMsg("아직 열리지 않았어요. 열리면 이 화면이 바로 사라져요."); };
  return (
    <div className="stack lockwrap" id="trainer-lock">
      <div className="lockicon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5" /></svg></div>
      <Card title="강사 기능이 아직 열리지 않았어요" tone="feature">
        <p className="small" id="store-lock-line">{srv.profile.sub_until && !s.on ? `이 계정의 이용 기간이 ${s.label.replace("만료 · ", "")}에 끝났어요.` : "가입은 끝났어요."} 센터 관리자에게 받은 강사 코드를 아래에 넣으면 강사 기능이 바로 열려요.</p>
        <ul className="lockfeat small">
          <li>회원 등록 · 초대 코드로 회원과 연결</li>
          <li>회원권·대여권 판매 · 세션 자동 소진</li>
          <li>일정 일간·주간·월간 · 여러 날 한꺼번에 잡기</li>
          <li>회원 요청 승인 · 과제 주기와 도장</li>
        </ul>
        <p className="small muted">회원은 TEMPT PT를 무료로 써요.</p>
        <button className="btn ghost small" id="lock-check" disabled={busy} onClick={check}>열렸는지 확인</button>
        {msg && <p className="small" id="lock-msg" role="status">{msg}</p>}
      </Card>
      <JoinCenterCard />
      <p className="small muted center">강사 프로필은 지금도 오른쪽 위 내 메뉴 › 마이페이지에서 쓸 수 있어요.</p>
    </div>
  );
}

/* 결제 내역 (최근 12개) */
function PayHistory({ srv }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { srv.sb.from("payments").select("*").eq("trainer_id", srv.user.id).order("id", { ascending: false }).limit(12).then((r) => setRows(r.data || [])); }, []);
  if (!rows) return <p className="small muted">불러오는 중…</p>;
  if (!rows.length) return <p className="small muted" id="pay-none">결제 내역이 아직 없어요.</p>;
  return <ul className="clist paylist" id="pay-list">{rows.map((r) => <li key={r.id} data-pay={r.kind}>
    <span><b className="nw">{won(r.amount)}</b> <span className="small nw">{PAY_KIND[r.kind]} · {planOf(r.plan)?.name || ""}</span>{" "}
      <span className="small muted nw">{mdDot(String(r.created_at).slice(0, 10))}{r.period_start && r.kind !== "upgrade" ? ` · ${mdDot(r.period_start)}~${mdDot(r.period_end)}` : ""}</span></span>
    <span className="row nowrap"><span className={"pill" + (r.status === "done" ? " ok" : r.status === "failed" ? " bad" : "")}>{PAY_STATE[r.status]}</span>{r.receipt_url && <a className="small" href={r.receipt_url} target="_blank" rel="noopener">영수증</a>}</span>
  </li>)}</ul>;
}

/* 강사: 내 구독 등급 · 회원 수 · 등급 바꾸기 · 카드 · 해지 · 결제 내역 */
function TrainerPlanCard() {
  const { srv } = useStore();
  const q = useMemberQuota();
  const s = subState(srv.profile.sub_until);
  const bill = srv.profile.billing;
  const pay = billingOn();
  const [open, setOpen] = useState(""), [plan, setPlan] = useState(srv.profile.plan || "standard"), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [quote, setQuote] = useState(null), [refund, setRefund] = useState(false);
  const paid = !!(bill && bill.paid_until && bill.paid_until >= todayISO());
  useEffect(() => { if (pay && paid && srv.sb && !srv.covered) srv.sb.rpc("refund_ok").then((r) => setRefund(r.data === true)); }, [bill && bill.paid_until]);
  const cur = planOf(srv.profile.plan), sel = planOf(plan);
  const up = pay && paid && cur && sel.price > cur.price, down = pay && paid && cur && sel.price < cur.price;
  useEffect(() => { setQuote(null); if (open === "plan" && up) srv.sb.rpc("billing_quote", { p_plan: plan }).then((r) => setQuote(r.error ? { error: errMsg(r.error) } : { amount: r.data })); }, [open, plan]);
  if (srv.covered) return (
    <Card title="내 구독" right={<span className="pill ok" id="tplan-state">{srv.master ? "마스터" : "센터 소속"}</span>}>
      <p className="small" id="tplan-line">프로 등급과 같은 기능 · <span className="nw">구독료 면제</span></p>
    </Card>);
  if (!q) return null;
  if (STORE_APP) return (
    <Card title="내 등급" right={<span className={"pill" + (s.on ? " ok" : "")} id="tplan-state">{q.plan ? q.plan.name : "등급 없음"}</span>}>
      <p className="small" id="tplan-line">{q.plan ? <><QuotaText q={q} /> · <span className="nw">{s.label}</span></> : "이용 중인 등급이 없어요."}</p>
    </Card>);
  const run = async (fn, okMsg) => { setBusy(true); setMsg(""); try { const r = await fn(); if (r && r.error) throw r.error; if (r && r.ok === false) throw new Error(r.error); setMsg(typeof okMsg === "function" ? okMsg(r) : okMsg); setOpen(""); await srv.reload(); } catch (e) { setMsg(errMsg(e)); } setBusy(false); };
  const doUp = () => run(() => callBilling(srv.sb, { action: "upgrade", plan }), (r) => (r.free ? `${euro(sel.name)} 바꿨어요.` : `${won(r.amount)} 결제하고 ${euro(sel.name)} 바꿨어요.`));
  const doDown = () => run(() => srv.sb.rpc("billing_set_next_plan", { p_plan: plan }), plan === srv.profile.plan ? "등급 내리기 예약을 취소했어요." : `다음 결제일부터 ${euro(sel.name)} 바뀌어요.`);
  const card = async () => { setBusy(true); setMsg(""); try { await startCardAuth(srv, srv.profile.plan || plan); } catch (e) { setMsg(errMsg(e)); } setBusy(false); };
  const auto = (on) => run(() => srv.sb.rpc("billing_set_auto", { p_on: on }), on ? "자동 결제를 다시 켰어요." : `자동 결제를 해지했어요. ${mdDot(bill.paid_until)}까지는 그대로 써요.`);
  const doRefund = () => run(() => callBilling(srv.sb, { action: "refund" }), (r) => `${won(r.amount)} 환불했어요. 카드사에 따라 3~7일 걸려요.`);
  const bl = pay ? billLine(bill, srv.profile.plan) : null;
  return (
    <Card title="내 구독" right={<span className={"pill" + (s.on ? " ok" : "")} id="tplan-state">{q.plan ? q.plan.name : "등급 없음"}</span>}>
      <p className="small" id="tplan-line">{q.plan ? <>월 {won(q.plan.price)} · <QuotaText q={q} /> · <span className="nw">{s.label}</span></> : "등급이 아직 정해지지 않았어요."}</p>
      {bl && <p className={"small" + (bl.warn ? " warn" : " muted")} id="tplan-bill">{bl.text}</p>}
      {pay && bill && bill.card && <p className="small muted" id="tplan-card">결제 카드 {bill.card}</p>}
      {pay && !paid && <p className="small muted">자동 결제가 아직 없어요. 잠금 화면이나 아래 카드 등록으로 시작해요.</p>}
      {!open && <div className="row wrap" id="tplan-btns">
        {pay && paid && <button className="btn ghost small" id="tplan-change" onClick={() => setOpen("plan")}>등급 바꾸기</button>}
        {pay && <button className="btn ghost small" id="tplan-cardbtn" disabled={busy} onClick={card}>{bill && bill.card ? "카드 바꾸기" : "카드 등록"}</button>}
        {pay && bill && bill.paid_until && <button className="btn ghost small" id="tplan-history" onClick={() => setOpen("history")}>결제 내역</button>}
        {pay && paid && (bill.auto_renew ? <button className="btn ghost small" id="tplan-cancel" onClick={() => setOpen("cancel")}>해지하기</button> : <button className="btn ghost small" id="tplan-resume" disabled={busy || !bill.card} onClick={() => auto(true)}>자동 결제 다시 켜기</button>)}
        {pay && refund && <button className="btn ghost small" id="tplan-refund" onClick={() => setOpen("refund")}>환불 신청</button>}
      </div>}
      {open === "plan" && <>
        <PlanPicker value={plan} onChange={setPlan} />
        <>
          <p className="small" id="tplan-quote">{up ? (quote == null ? "차액 계산 중…" : quote.error ? quote.error : quote.amount ? <>지금 <b className="gold nw">{won(quote.amount)}</b>(남은 기간 차액)을 결제하고 바로 바뀌어요.</> : "남은 기간이 짧아 추가 결제 없이 바로 바뀌어요.") :
            down ? <>다음 결제일({mdDot(addDaysISO(bill.paid_until, 1))})부터 바뀌어요. 지금 회원은 그대로 두고, 한도를 넘으면 새 회원 추가만 막혀요.</> :
            bill.next_plan ? "지금 등급을 고르면 등급 내리기 예약이 취소돼요." : "지금 쓰는 등급이에요."}</p>
          <div className="row wrap">
            {up && <button className="btn small" id="tplan-up" disabled={busy || !quote || !!quote.error} onClick={doUp}>{euro(sel.name)} 올리기</button>}
            {down && <button className="btn small" id="tplan-down" disabled={busy} onClick={doDown}>{euro(sel.name)} 내리기 예약</button>}
            {!up && !down && bill.next_plan && <button className="btn small" id="tplan-keep" disabled={busy} onClick={doDown}>예약 취소</button>}
            <button className="btn ghost small" onClick={() => setOpen("")}>닫기</button>
          </div>
        </>
      </>}
      {open === "history" && <><PayHistory srv={srv} /><button className="btn ghost small" onClick={() => setOpen("")}>닫기</button></>}
      {open === "cancel" && <div className="stack" id="tplan-cancel-ask">
        <p className="small">해지하면 다음 결제({mdDot(addDaysISO(bill.paid_until, 1))})부터 결제되지 않아요. {mdDot(bill.paid_until)}까지는 지금처럼 쓰고, 그 뒤에는 강사 기능이 잠겨요. 회원과 기록은 그대로 남아요.</p>
        <div className="row wrap"><button className="btn danger small" id="tplan-cancel-ok" disabled={busy} onClick={() => auto(false)}>해지하기</button><button className="btn ghost small" onClick={() => setOpen("")}>계속 쓰기</button></div>
      </div>}
      {open === "refund" && <div className="stack" id="tplan-refund-ask">
        <p className="small">첫 결제 후 7일 안이고 연결한 회원이 없어서 전액 환불할 수 있어요. 환불하면 바로 구독이 끝나고 강사 기능이 잠겨요.</p>
        <div className="row wrap"><button className="btn danger small" id="tplan-refund-ok" disabled={busy} onClick={doRefund}>전액 환불</button><button className="btn ghost small" onClick={() => setOpen("")}>닫기</button></div>
      </div>}
      {msg && <p className="small" id="tplan-msg" role="status">{msg}</p>}
      {pay && <p className="small muted" style={{ marginTop: 8 }}><LegalLinks id="tplan-legal" /></p>}
    </Card>
  );
}

/* ───────── 앱 셸 ───────── */
// 탭: 강사·회원·이 기기 전용이 서로 다름 (센터 관리자: 상품 관리·직원 관리, 마스터: 모든 센터를 보는 권한 관리까지)
const TABS_LOCAL = [["home", "홈"], ["member", "회원 관리"]];
const TABS_TRAINER = [["home", "홈"], ["schedule", "일정"], ["member", "회원 관리"], ["staff", "강사"]];
const TABS_MEMBER = [["home", "홈"], ["schedule", "일정"], ["trainers", "강사"], ["workout", "운동"], ["nutrition", "영양"], ["stats", "분석"], ["member", "내 정보"]];
const TABS_ADMIN = [...TABS_TRAINER.slice(0, 3), ["products", "상품 관리"], ["staff", "직원 관리"]]; // 센터 관리자
const TABS_MASTER = [...TABS_ADMIN, ["admin", "권한 관리"]]; // 센터 관리자도 마스터가 꺼 두지 않았으면 권한 관리를 봄
// 한 탭 안에서 위쪽 버튼으로 나눠 보는 화면 (아래 탭 수 줄이기). 회원 관리: 운동·영양·분석은 고른 회원의 기록, 소진률은 회원 전체.
// 상품 판매는 상품 관리 안에 있고, 상품 관리가 없는 강사만 회원 관리 안에서 봄
const RECORD_TABS = [["workout", "운동"], ["nutrition", "영양"], ["stats", "분석"]];
const SUBTABS = { schedule: [["schedule", "캘린더"], ["assign", "과제"]], memberT: [["member", "회원"], ...RECORD_TABS, ["lesson", "상품 판매"], ["usage", "소진률"]], memberA: [["member", "회원"], ...RECORD_TABS, ["usage", "소진률"]], products: [["products", "상품 판매"], ["prodmake", "상품 생성"], ["contract", "계약 관리"]], staff: [["staff", "직원 목록"], ["pay", "급여 설정"]], memberL: [["member", "회원"], ...RECORD_TABS] };
const PARENT = { assign: "schedule", workout: "member", nutrition: "member", stats: "member", usage: "member", lesson: "member", prodmake: "products", contract: "products", pay: "staff" };
const ANA = [["heart", "심박"], ["recovery", "회복"]];
/* 처음 쓰는 사람용 사용법 (첫 로그인 때 한 번 물어봄). 탭을 하나씩 열어 보여 주고, 하든 안 하든 마지막에 안내서 위치를 알려 줌.
   어느 단계에서든 X로 닫음. 닫은 것은 이 기기와 계정(user_metadata.tour)에 저장해 다른 기기에서도 다시 안 뜸 */
const TOUR_KEY = KEY + ".tour";
const tourDone = (id) => { const v = lsGet(TOUR_KEY) || ""; return v === "*" || v.split(",").includes(id); };
const tourMark = (id) => { const v = lsGet(TOUR_KEY) || ""; if (v !== "*" && !v.split(",").includes(id)) lsSet(TOUR_KEY, (v ? v + "," : "") + id); };
const TOUR_STEPS = {
  member: [
    ["home", "홈", "오늘 수업·과제와 부위별 회복 상태, 최근 인바디를 한눈에 봐요."],
    ["schedule", "일정", "강사가 잡은 수업을 캘린더로 보고, 빈 시간에 수업을 요청하거나 취소를 요청해요. ‘과제’에서는 강사가 준 운동을 하고 도장을 받아요."],
    ["trainers", "강사", "담당 강사의 프로필과 남은 세션을 봐요. 초대 코드 연결도 여기 있어요."],
    ["workout", "운동", "‘기록하기’에서 헬스·필라테스·유산소를 적어요. 세트마다 무게·횟수와 RIR(몇 번 더 할 수 있었는지)을 적으면 1RM과 회복이 자동으로 계산돼요."],
    ["nutrition", "영양", "목표(다이어트·린매스업 등)에 맞는 하루 열량과 탄수화물·단백질·지방 양을 알려 줘요."],
    ["stats", "분석", "심박 존과 부위별 회복을 봐요. 회복은 신체 그림에 색으로 표시되고, 부위를 누르면 어디 근육인지 알려 줘요."],
    ["member", "내 정보", "등록한 상품의 남은 횟수와 계약서를 보고, 키·체중 같은 인바디 기록을 관리해요."],
  ],
  trainer: [
    ["home", "홈", "오늘 수업, 재등록이 다가온 회원, 회원 기록 요약을 한눈에 봐요."],
    ["schedule", "일정", "수업·보강을 잡고(빈 칸이나 + 버튼, 여러 날 한꺼번에 잡기), 회원 요청을 처리해요. ‘과제’에서 회원에게 운동 과제를 줘요."],
    ["member", "회원 관리", "회원을 추가하면 초대 코드가 생겨요. 여기서 회원을 고르면 위쪽 운동·영양·분석이 그 회원 기록으로 바뀌어요. 회원마다 보유 상품을 보고 바로 추가할 수 있고, 소진률·재등록 예정도 여기 있어요."],
    ["workout", "회원 관리 › 운동", "고른 회원의 운동을 기록해요. 세트마다 무게·횟수·RIR을 적으면 1RM과 회복이 자동으로 계산돼요."],
    ["nutrition", "회원 관리 › 영양", "회원 목표에 맞는 하루 열량과 탄단지를 계산해요."],
    ["stats", "회원 관리 › 분석", "회원의 심박 존과 부위별 회복(신체 그림)을 봐요."],
    ["staff", "강사", "이번 달 수업 횟수를 보고, 사진·경력·자격 같은 강사 프로필을 올리고 고쳐요. 프로필은 담당 회원에게 보여요."],
  ],
};
const TOUR_ADMIN = [
  ["products", "상품 관리", "‘상품 판매’에서 회원에게 판매하고, ‘상품 생성’에서 회원권(횟수제·기간제)과 대여권을 만들고 고쳐요. ‘계약 관리’에서 만든 계약서를 상품마다 골라 붙여요."],
  ["staff", "직원 관리", "센터 직원의 정보와 담당 회원을 관리하고, 강사 가입 코드를 확인해요. ‘급여 설정’에서 근무 형태별 급여를 정해요."],
  ["admin", "권한 관리", "강사와 회원이 탭마다 무엇을 보고 고칠 수 있는지 켜고 꺼요. 직책을 여러 개 만들어 직책별로, 또 사람마다 따로 정할 수도 있어요."],
];
function Tour({ role, admin, go, tabOk, onDone }) {
  const steps = (role === "member" ? TOUR_STEPS.member : admin ? [...TOUR_STEPS.trainer.filter(([k]) => k !== "staff"), ...TOUR_ADMIN] : TOUR_STEPS.trainer).filter(([k]) => tabOk(k));
  const [i, setI] = useState(-1); // -1 물어보기, 0..n-1 탭 설명, n 안내서 위치
  const n = steps.length;
  useEffect(() => { if (i >= 0 && i < n) go(steps[i][0], "list"); if (i === n) go("home"); }, [i]);
  useBack(() => (i > 0 && i < n ? setI(i - 1) : i === n ? onDone() : setI(n)));
  const guide = role === "member" ? "회원용 안내서" : "강사용 안내서";
  return (
    <div className={"tour" + (i < 0 ? " ask" : "")} id="tour" role="dialog" aria-label="앱 사용법">
      <button type="button" className="tour-x" id="tour-x" aria-label="안내 닫기" onClick={onDone}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      {i < 0 ? <>
        <b>TEMPT PT에 오신 걸 환영해요</b>
        <p className="small">처음이라면 화면을 하나씩 짧게 둘러볼까요? 1분이면 끝나요.</p>
        <div className="row"><button className="btn" id="tour-yes" onClick={() => setI(0)}>둘러보기</button><button className="btn ghost" id="tour-no" onClick={() => setI(n)}>괜찮아요</button></div>
      </> : i < n ? <>
        <div className="row between tour-h"><b>{steps[i][1]}</b><span className="small muted">{i + 1} / {n}</span></div>
        <p className="small">{tx(steps[i][2])}</p>
        <div className="row nowrap"><button className="btn ghost small" id="tour-skip" onClick={() => setI(n)}>그만 보기</button><span className="grow" />{i > 0 && <button className="btn ghost small" onClick={() => setI(i - 1)}>이전</button>}<button className="btn small" id="tour-next" onClick={() => setI(i + 1)}>다음</button></div>
      </> : <>
        <b>사용법이 궁금할 땐 여기서</b>
        <p className="small" id="tour-guide">오른쪽 위 <span className="tour-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ICONS.member} /></svg></span> 사람 아이콘을 누르고 <b>마이페이지</b>를 열면 <b>{guide}</b>와 <b>용어집</b>이 있어요. 이 둘러보기도 거기서 다시 볼 수 있어요. 화면에서 밑줄 친 용어는 누르면 바로 설명이 나와요.</p>
        <div className="row"><button className="btn" id="tour-done" onClick={onDone}>시작하기</button></div>
      </>}
    </div>
  );
}
const ICONS = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  member: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0",
  workout: "M2 10h3v4H2zM19 10h3v4h-3zM5 7h3v10H5zM16 7h3v10h-3zM8 11h8v2H8z",
  schedule: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3v3H8z",
  assign: "M8 4h8v3H8zM6 5H5v16h14V5h-1M8.5 13l2.5 2.5 4.5-5",
  trainers: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M17 7.5l1.2 2.3 2.5.4-1.8 1.8.4 2.5-2.3-1.2-2.3 1.2.4-2.5-1.8-1.8 2.5-.4z",
  staff: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M17 7.5l1.2 2.3 2.5.4-1.8 1.8.4 2.5-2.3-1.2-2.3 1.2.4-2.5-1.8-1.8 2.5-.4z",
  stats: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  nutrition: "M12 21c-4 0-7-3-7-7 0-3 2-6 7-7 5 1 7 4 7 7 0 4-3 7-7 7zM12 7c0-2 1-4 3-4",
  admin: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4",
  products: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  lesson: "M4 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v3h16v-3a2 2 0 0 1 0-4v0a2 2 0 0 0 0-4V5H4zM14 5v14",
  contract: "M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 15h4M9 18h1.5l1-1.500 1.500 1.500H16",
  prodmake: "M12 4H5v15h15v-7M10 14l1-4 8-8 3 3-8 8z",
  usage: "M12 3a9 9 0 1 0 9 9h-9zM16 3.5A9 9 0 0 1 20.500 8H16z",
  pay: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM7 9l2.500 7L12 9.500l2.500 6.500L17 9M6.500 12.500h11",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3L21 21",
  addmember: "M10 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2.5 20.5a7.5 7.5 0 0 1 11.5-6.3M18 14v7M14.5 17.5h7",
  refresh: "M20 12a8 8 0 1 1-2.4-5.7M20 3v4.5h-4.5",
  bell: "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4",
};
// 일정 시각(Date)이 문자열로 바뀌지 않게 복사
const deepCopy = (x) => (typeof structuredClone === "function" ? structuredClone(x) : JSON.parse(JSON.stringify(x), (k, v) => ((k === "at" || k === "doneAt") && typeof v === "string" ? new Date(v) : v)));
function App() {
  const [cfg, setCfg] = useState(serverCfg);
  const sb = useMemo(() => getSB(cfg), [cfg]);
  const [localOnly, setLocalOnly] = useState(() => lsGet(LOCAL_ONLY_KEY) === "1");
  const [recover, setRecover] = useState(MAIL_LINK === "recovery");
  const [session, setSession] = useState(undefined); // undefined = 확인 중
  const [profile, setProfile] = useState(null);
  const [staff, setStaff] = useState([]);
  const [smeta, setSmeta] = useState({ offs: {}, titles: [], people: {}, master: false, admin: false, covered: false, act: null, myCenters: [], centerNames: {}, centersAll: [], centerStaff: [], allMembers: [], extraEx: [] });
  const [notes, setNotes] = useState([]);
  const [bell, setBell] = useState(false);
  const wide = useWide();
  useEffect(() => { // 키보드 Esc로 옆 창 닫기 (.modal은 스스로 닫음)
    const f = (e) => { if (e.key === "Escape" && BACK.length && document.querySelector(".sheet, #my-menu") && !document.querySelector(".modal-bg, .viewer")) BACK[BACK.length - 1](); };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, []);
  const [menu, setMenu] = useState(""); // 상단에서 열린 메뉴: center(마스터: 센터 고르기) · my(내 메뉴)
  const [mq, setMq] = useState(""), [find, setFind] = useState(false); // 회원 찾기: 검색어, 휴대폰에서 검색줄이 열렸는지
  useBack(() => setFind(false), find && !wide);
  const [toast, setToast] = useState("");
  useEffect(() => { // 숫자 범위·날짜(100–150, 2026-11-21)가 줄 끝에서 쪼개지지 않게
    const root = document.querySelector(".app"); if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const v = n.nodeValue; if (/\d[–-]\d/.test(v)) { const nv = v.replace(/(\d)([–-])(?=\d)/g, "$1$2⁠"); if (nv !== v) n.nodeValue = nv; } }
  });
  useEffect(() => { const f = (e) => { setToast(e.detail); setTimeout(() => setToast(""), 3500); }; window.addEventListener("tempt-msg", f); return () => window.removeEventListener("tempt-msg", f); }, []);
  const [db, setDB] = useState(loadDB);
  const [sync, setSync] = useState({ state: "idle" });
  const [tab, setTab] = useState(() => lsGet(KEY + ".tab") || "home");
  const [ana, setAna] = useState(() => lsGet(KEY + ".ana") || "heart");
  const [sub, setSub] = useState("cal");
  const [refs, setRefs] = useState(null);
  const [acct, setAcct] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [favLocal, setFavLocal] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY + ".favs")) || []; } catch (e) { return []; } });
  const [, bump] = useState(0);
  const synced = useRef(null), dbRef = useRef(db), timer = useRef(null), flushing = useRef(false), again = useRef(false), meRef = useRef(null), lastLoad = useRef(0), notesRef = useRef(notes);
  dbRef.current = db; notesRef.current = notes;

  const userId = session?.user?.id || null;
  const mode = !cfg || !sb || localOnly ? "local" : session === undefined ? "checking" : !session ? "auth" : !profile ? "loading" : "server";
  meRef.current = mode === "server" ? { sb, id: userId, role: profile.role } : null;

  const acctTour = !!(session?.user?.user_metadata || {}).tour; // 다른 기기에서 이미 닫은 둘러보기
  const acctTheme = (session?.user?.user_metadata || {}).theme; // 계정에 저장한 화면 모드
  useEffect(() => { if (userId && !localOnly && !themeSaving && acctTheme && acctTheme !== curTheme()) applyTheme(acctTheme); }, [userId, acctTheme, localOnly]);
  // 간편 로그인 결과: 로그인 실패는 로그인 화면에, 연결 결과는 계정 · 저장 창에 보여 줌
  const [authNote, setAuthNote] = useState(null), [loginNote, setLoginNote] = useState(null);
  const socialDone = (b, signedIn) => {
    if (!b) return;
    if (b.link && signedIn) { setLoginNote(b.ok ? { t: `${SOCIAL[b.key].name} 로그인을 연결했어요.` } : { err: true, t: b.msg }); setAcct(true); }
    else if (!b.ok) setAuthNote({ err: true, t: b.msg });
  };
  useEffect(() => { // 스토어 앱: 브라우저 창에서 돌아오는 주소(com.temptpt.app://login)
    const A = appPlugin("App"); if (!A || !sb || typeof A.addListener !== "function" || !socialOn().length) return;
    let hd; try { hd = A.addListener("appUrlOpen", async (e) => {
      const b = await socialReturn(sb, e && e.url); if (!b) return;
      const { data } = await sb.auth.getSession(); socialDone(b, !!data.session);
    }); } catch (e) { return; }
    return () => { Promise.resolve(hd).then((h) => h && h.remove && h.remove()).catch(() => {}); };
  }, [sb]);
  // 로그인 상태 구독
  useEffect(() => {
    if (!sb) { setSession(null); return; }
    let alive = true;
    sb.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const b = social.back; social.back = null; // 웹: 간편 로그인 페이지에서 돌아온 결과
      if (b) socialDone(data.session || b.msg ? b : { ...b, ok: false, msg: socialMsg(b.key, "") }, !!data.session);
      setSession(data.session || null);
    }).catch(() => alive && setSession(null));
    const { data } = sb.auth.onAuthStateChange((e, s) => {
      if (alive && e === "PASSWORD_RECOVERY") setRecover(true);
      if (alive) setSession(s || null);
      if (s && s.provider_refresh_token && social.key === "apple") { const t = s.provider_refresh_token; social.key = ""; setTimeout(() => appleCall(sb, { action: "save", refresh_token: t }), 0); }
    });
    return () => { alive = false; data?.subscription?.unsubscribe(); };
  }, [sb]);

  const reload = async () => {
    if (!sb || !session) return;
    setSync({ state: "loading" });
    try {
      const r = await loadServer(sb, session.user);
      synced.current = r.db; lastLoad.current = Date.now();
      setProfile(r.profile); setStaff(r.staff); setSmeta(r.meta); setNotes(r.notes || []); setDB(r.db); setSync({ state: "saved", at: Date.now() });
    } catch (e) { setSync({ state: "error", msg: errMsg(e), load: true }); }
  };
  // 로그인/로그아웃 시 서버 기록 ↔ 이 기기 기록 전환
  useEffect(() => {
    if (userId) setAuthNote(null);
    if (userId && !localOnly && sb) { reload(); return; }
    synced.current = null; setProfile(null); setNotes([]);
    setDB((cur) => (cur.server ? loadDB() : cur));
  }, [userId, localOnly, sb]);

  // 이 기기 저장은 로그인 없이 쓸 때만
  useEffect(() => { if (!db.server) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} } else lsSet(ACTIVE_KEY, db.activeId || ""); }, [db]);
  useEffect(() => { lsSet(KEY + ".tab", tab); }, [tab]);
  useEffect(() => { lsSet(KEY + ".ana", ana); }, [ana]);

  // 바뀐 행만 서버로
  const flush = async () => {
    const me = meRef.current; clearTimeout(timer.current); timer.current = null;
    if (!me || !synced.current) return;
    if (flushing.current) { again.current = true; return; }
    const target = dbRef.current; if (!target.server) return;
    const diff = diffDB(synced.current, target);
    if (!diff.count) return;
    const now = mediaPaths(target); diff.removedMedia = [...mediaPaths(synced.current)].filter((p) => !now.has(p));
    flushing.current = true; setSync({ state: "saving" });
    try {
      const created = await pushDiff(me.sb, diff, me);
      synced.current = target;
      if (created.length) {
        const patch = (x) => ({ ...x, members: x.members.map((mm) => { const r = created.find((c) => c.id === mm.id); return r ? { ...mm, inviteCode: r.invite_code, linked: !!r.user_id, trainerId: r.trainer_id, mine: r.user_id === me.id } : mm; }) });
        synced.current = patch(synced.current); setDB(patch);
        reload(); // 서버가 정한 초대 코드·담당 강사를 받아 옴
      }
      setSync({ state: "saved", at: Date.now() });
    } catch (e) { setSync({ state: "error", msg: errMsg(e) }); }
    flushing.current = false;
    if (again.current) { again.current = false; flush(); }
  };
  useEffect(() => {
    if (!db.server || !synced.current) return;
    clearTimeout(timer.current); timer.current = setTimeout(flush, 700);
  }, [db]);
  const idle = () => !(timer.current || flushing.current || (synced.current && diffDB(synced.current, dbRef.current).count));
  // 화면을 떠날 때는 바로 저장, 돌아오면 다른 기기에서 바뀐 내용 불러오기
  useEffect(() => {
    const onVis = () => {
      if (!meRef.current || !synced.current) return;
      if (document.visibilityState === "hidden") { flush(); return; }
      if (idle() && Date.now() - lastLoad.current > 15000) reload();
    };
    document.addEventListener("visibilitychange", onVis); window.addEventListener("focus", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); window.removeEventListener("focus", onVis); };
  });
  // 새 알림 확인 (40초마다, 화면이 보일 때만). 새 알림이 있으면 일정·요청·과제를 다시 받아 옴
  useEffect(() => {
    if (mode !== "server") return;
    const t = setInterval(async () => {
      if (document.visibilityState !== "visible" || !idle()) return;
      try {
        const { data } = await sb.from("notifications").select("id").order("id", { ascending: false }).limit(1);
        const top = data && data[0] ? data[0].id : 0, known = notesRef.current[0] ? notesRef.current[0].id : 0;
        if (top > known) reload();
      } catch (e) {}
    }, 40000);
    return () => clearInterval(t);
  }, [mode, sb]);
  // 푸시 알림 켜기 (스토어 앱, 로그인한 사람마다 한 번). 알림을 누르면 알림 창, 앱이 켜진 채 받으면 바로 새로고침
  useEffect(() => {
    if (mode !== "server" || !userId || !STORE_APP || profile.setup_done === false) return;
    pushOn(sb, () => { reload(); setBell(true); }, () => { if (idle()) reload(); });
  }, [mode, userId, profile && profile.setup_done]);

  const update = (fn) => setDB((prev) => { const next = deepCopy(prev); fn(next); next.sample = false; return next; });
  setCatalog(db.server ? [...smeta.extraEx, ...db.exercises] : db.exercises); setPeople(smeta.people);
  const d = useMemo(() => derive(db, db.activeId), [db]);
  const [mview, setMview] = useState("list"); // 회원 관리 탭: 목록 → 정보
  const role = mode === "server" ? profile.role : null;
  // 탭 이동 기록 (뒤로가기로 이전 탭·화면으로). 뒤로가기 중의 이동은 기록하지 않음
  const navHist = useRef([]), navNow = useRef(null), backing = useRef(false), lastBack = useRef(0);
  const go = (t, view = "detail") => {
    const was = navNow.current;
    if (ANA.some(([k]) => k === t)) { setAna(t); t = "stats"; }
    if (t === "member") setMview(view);
    setTab(t); const el = document.querySelector(".main"); if (el) el.scrollTop = 0;
    if (was && !backing.current && (was.tab !== t || (t === "member" && was.mview !== view))) { const h = navHist.current; h.push(was); if (h.length > 30) h.shift(); }
  };
  // 뒤로가기 한 번: 열린 창 → 하위 화면 → 이전 탭 → 홈. 더 갈 곳이 없으면 false
  const back = () => {
    backing.current = true;
    try {
      if (BACK.length) { BACK[BACK.length - 1](); return true; }
      const p = navHist.current.pop();
      if (p) { setAna(p.ana); setMview(p.mview); setTab(p.tab); const el = document.querySelector(".main"); if (el) el.scrollTop = 0; return true; }
      if (navNow.current && navNow.current.tab !== "home") { setTab("home"); return true; }
      return false;
    } finally { backing.current = false; }
  };
  const backRef = useRef(back); backRef.current = back;
  useEffect(() => { // 안드로이드 뒤로 버튼 (스토어 앱). 맨 처음 화면에서는 한 번 더 누르면 앱 닫힘
    const A = STORE_APP && window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin("App") : null;
    if (!A || typeof A.addListener !== "function") return;
    let hd; try { hd = A.addListener("backButton", () => {
      if (backRef.current()) return;
      if (Date.now() - lastBack.current < 2000) { A.exitApp(); return; }
      lastBack.current = Date.now(); alertMsg("한 번 더 누르면 앱이 닫혀요.");
    }); } catch (e) { return; }
    return () => { Promise.resolve(hd).then((h) => h && h.remove && h.remove()).catch(() => {}); };
  }, []);
  const [tour, setTour] = useState(false), [tourSeen, setTourSeen] = useState(null); // tourSeen: 방금 닫은 계정 (저장소만 바꾸면 화면이 다시 그려지지 않음)
  const closeTour = () => {
    setTour(false); if (!userId) return;
    tourMark(userId); setTourSeen(userId);
    if (!acctTour && sb) sb.auth.updateUser({ data: { tour: true } }).catch(() => {}); // 실패해도 이 기기에는 저장됨
  };
  useEffect(() => { const f = () => setTour(true); window.addEventListener("tempt-tour", f); return () => window.removeEventListener("tempt-tour", f); }, []);
  // 안내서·용어집 창
  const [doc, setDoc] = useState(null);
  useEffect(() => { const f = (e) => setDoc(e.detail); window.addEventListener("tempt-doc", f); return () => window.removeEventListener("tempt-doc", f); }, []);
  // 다른 화면에서 온 이동 요청 (회원 화면 → 일정 잡기·과제 주기, 일정 → 운동 기록 쓰기)
  useEffect(() => {
    const f = (e) => {
      const x = e.detail || {};
      if (x.log) { update((y) => { y.activeId = x.log.memberId; }); tabCmd("tempt-log-preset", x.log.preset); }
      if (x.cal) tabCmd("tempt-cal", x.cal);
      if (x.assign) tabCmd("tempt-assign", x.assign);
      if (x.tab) go(x.tab);
    };
    window.addEventListener("tempt-go", f); return () => window.removeEventListener("tempt-go", f);
  }, []);
  const addMember = () => {
    if (!newName.trim()) return;
    if (quota && quota.full) { alertMsg(`${quota.plan ? quota.plan.name + " 등급은 " : ""}회원 ${quota.limit}명까지 연결할 수 있어요.${upgradeHint()}`); return; }
    if (srv && srv.act === NO_CENTER && srv.centersAll.length > 1) { alertMsg("오른쪽 위에서 회원을 등록할 센터를 먼저 골라 주세요."); return; }
    const id = uid();
    // 관리자가 등록하면 담당은 비워 두고 회원 정보나 직원 관리에서 배정. _center: 마스터가 고른 센터로 등록하기 위해
    const real = srv && srv.act !== NO_CENTER ? srv.act : null;
    const own = srv ? { trainerIds: srv.admin && real ? [] : [userId], centers: real ? [real] : [], ...(real ? { _center: real } : {}) } : {};
    update((x) => { x.members.push({ id, name: newName.trim(), sex: "M", birth: "1995-01-01", phone: "", goal: "maintain", restingHR: "", hrFormula: "tanaka", zoneMethod: "karvonen", activityMode: "auto", activityManual: 1.55, meals: 4, memo: "", ...own }); x.activeId = id; });
    setNewName(""); setAdding(false); setMview("detail"); setTab("member");
  };
  const saveCfg = (c) => {
    lsSet(CFG_KEY, c ? JSON.stringify(c) : null); lsSet(LOCAL_ONLY_KEY, null);
    setLocalOnly(false); setSession(undefined); setCfg(serverCfg()); setAcct(false);
  };
  const useLocal = () => { lsSet(LOCAL_ONLY_KEY, "1"); setLocalOnly(true); };
  const goLogin = () => { lsSet(LOCAL_ONLY_KEY, null); setLocalOnly(false); setAcct(false); };
  const logout = async () => { await flush(); setAcct(false); await pushOff(sb); try { await sb.auth.signOut(); } catch (e) {} setSession(null); };
  const deleted = async () => { setAcct(false); try { await sb.auth.signOut({ scope: "local" }); } catch (e) {} setSession(null); alertMsg("계정을 삭제했어요. 그동안 TEMPT PT를 써 주셔서 고마워요."); };
  const srvMeta = mode === "server" ? smeta : null;
  const localRaw = mode === "server" && role === "trainer" && may(srvMeta, "mem.add") && lsGet(UPLOADED_KEY) !== "1" ? localDBRaw() : null;
  const localData = localRaw && !localRaw.sample && localRaw.members?.length ? localRaw : null;
  const importLocal = () => {
    const L = localData; if (!L) return;
    update((x) => {
      const has = new Set(x.members.map((mm) => mm.id));
      const mem = L.members.filter((mm) => !has.has(mm.id)), ids = new Set(mem.map((mm) => mm.id));
      x.members.push(...mem);
      x.measurements.push(...L.measurements.filter((r) => ids.has(r.memberId)));
      x.sessions.push(...L.sessions.filter((r) => ids.has(r.memberId)));
      if (!x.activeId && mem[0]) x.activeId = mem[0].id;
    });
    lsSet(UPLOADED_KEY, "1"); bump((n) => n + 1);
  };
  // 알림 읽음: ids를 주면 그 알림만, 없으면 모두. 화면을 먼저 바꾸고, 저장이 안 되면 되돌림
  const markRead = async (ids) => {
    const before = notesRef.current, hit = before.filter((n) => !n.read && (!ids || ids.includes(n.id))).map((n) => n.id); if (!hit.length) return;
    const put = (read) => setNotes((L) => L.map((n) => (hit.includes(n.id) ? { ...n, read } : n)));
    put(true);
    const { error } = await (ids ? sb.rpc("read_notes", { ids: hit }) : sb.rpc("read_notifications", { upto: before[0].id }));
    if (error) { put(false); alertMsg("읽음으로 저장하지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
  };
  const switchAct = async (id) => { await flush(); lsSet(ACT_KEY, id); lsSet(ACTIVE_KEY, null); setMview("list"); await reload(); };
  const srv = mode === "server" ? { sb, user: session.user, profile, staff, reload, flush, markRead, switchAct, ...smeta } : null;
  // 즐겨찾기 운동: 계정마다 (서버는 profiles.fav_exercises, 로컬은 이 기기)
  const favs = mode === "server" ? profile.fav_exercises || [] : favLocal;
  const setFavs = (ids) => {
    if (mode === "server") {
      setProfile((p) => ({ ...p, fav_exercises: ids }));
      sb.rpc("set_fav_exercises", { ids }).then(({ error }) => { if (error) setSync({ state: "error", msg: "즐겨찾기 저장 실패: " + error.message }); });
    } else { setFavLocal(ids); try { localStorage.setItem(KEY + ".favs", JSON.stringify(ids)); } catch (e) {} }
  };
  // 종류(헬스·필라테스)마다 5개까지. 넘으면 false
  const toggleFav = (e) => {
    if (favs.includes(e.id)) { setFavs(favs.filter((x) => x !== e.id)); return true; }
    if (favs.filter((x) => EX[x] && exCat(EX[x]) === exCat(e)).length >= FAV_MAX) return false;
    setFavs([...favs.filter((x) => EX[x]), e.id]); return true;
  };
  const ctx = { mq, setMq, db, setDB, update, srv, toast, sync, favs, toggleFav, openMember: (id) => { update((x) => { x.activeId = id; }); go("member"); }, openAdd: () => setAdding(true), staff: srv ? staff : [], openRefs: (ids) => setRefs({ ids }) };
  // 볼 권한이 꺼진 탭은 메뉴에서 뺌. 묶음 탭(상품 관리 등)은 볼 수 있는 화면이 하나라도 있으면 남고, 누르면 그 화면이 열림
  const tabOk = (k) => !srv || !TAB_PERM[k] || role === "member" || (k === "staff" && !srv.admin) || may(srv, TAB_PERM[k], ["workout", "nutrition", "stats"].includes(k) && d ? d.m : null);
  const segOf = (parent) => SUBTABS[parent !== "member" ? parent : !srv ? "memberL" : srv.admin ? "memberA" : "memberT"] || [[parent]];
  const subsOf = (k) => (k === "staff" && srv && !srv.admin ? [[k]] : segOf(k)).filter(([x]) => tabOk(x));
  const tabs = mode !== "server" ? TABS_LOCAL : role === "member" ? TABS_MEMBER : (srv.admin ? TABS_MASTER : TABS_TRAINER).filter(([k]) => subsOf(k).length > 0);
  const onNav = (k) => tabs.some(([t]) => t === k);
  // 메뉴에 따로 있는 탭(회원의 운동·영양·분석)은 다른 탭 안에 넣지 않음
  const subOk = (k) => PARENT[k] && !onNav(k) && onNav(PARENT[k]) && ((k !== "usage" && k !== "lesson") || (mode === "server" && role === "trainer" && (k !== "lesson" || !srv.admin)));
  const at = onNav(tab) && !tabOk(tab) ? subsOf(tab)[0][0] : tab;
  const cur = onNav(at) || subOk(at) && tabOk(at) ? at : "home";
  const navOn = subOk(cur) ? PARENT[cur] : cur;
  navNow.current = { tab: cur, mview, ana };
  useEffect(() => { setMq(""); setFind(false); }, [navOn]);
  const subSeg = (parent) => parent === "member" && role === "member" || segOf(parent).filter(([k]) => tabOk(k)).length < 2 ? null : <BigTabs value={cur} options={segOf(parent).filter(([k]) => tabOk(k))} onChange={(k) => go(k, "list")} />;
  const bellNotes = notes.filter((n) => n.kind !== "chat" && n.kind !== "consult"); // 문의·채팅은 없앴으므로 예전 알림도 숨김
  const unread = bellNotes.filter((n) => !n.read).length;
  useBillingReturn(srv, alertMsg);
  const locked = !!srv && role === "trainer" && !srv.covered && !subState(profile.sub_until).on;
  const tourOn = !locked && !(srv && srv.wantAdmin) && (tour || (!!srv && !acctTour && tourSeen !== userId && !tourDone(userId)));
  const quota = srv && role === "trainer" && !srv.covered ? quotaOf(db, userId, profile.plan, false) : null;
  const openNote = (n) => {
    setBell(false); if (!n.read) markRead([n.id]);
    if (n.kind === "schedule" || n.kind === "decided" || n.kind === "request") { const s = n.ref && (db.schedules || []).find((x) => x.id === n.ref); tabCmd("tempt-cal", s ? { date: dayOf(s.at), view: "day", open: { id: s.id } } : n.kind === "request" ? {} : { date: noteDay(n) || todayISO(), view: "day" }); go("schedule"); }
    else if ((n.kind === "assignment" || n.kind === "submitted") && !tabOk("assign")) alertMsg(offText("과제 보기"));
    else if (n.kind === "assignment" || n.kind === "submitted") { tabCmd("tempt-assign", n.ref && (db.assignments || []).some((a) => a.id === n.ref) ? { open: n.ref } : {}); go("assign"); }
    else if (n.kind === "billing") setAcct(true);
    else if (n.kind === "contract" && role === "member") { tabCmd("tempt-contract", { id: n.ref }); go("member"); }
    else if (n.kind === "contract") { if (n.ref && db.members.some((m) => m.id === n.ref)) ctx.openMember(n.ref); else go("member", "list"); }
    else if (n.kind === "link") { if (role === "member") go("trainers"); else if (n.ref && db.members.some((m) => m.id === n.ref)) ctx.openMember(n.ref); else go("member", "list"); }
  };

  if (recover && sb && session) return <NewPassword sb={sb} email={session.user.email} onDone={() => { setRecover(false); lsSet(LOCAL_ONLY_KEY, null); setLocalOnly(false); }} onCancel={() => setRecover(false)} />;
  if (mode === "checking" || mode === "loading") return (
    <div className="app"><main className="main"><div className="stack authwrap">
      <Card title={sync.state === "error" ? "불러오지 못했습니다" : "불러오는 중…"}>
        {sync.state === "error" ? <><p className="small errtxt">{sync.msg}</p><div className="row"><button className="btn" onClick={reload}>다시 시도</button><button className="btn ghost small" onClick={logout}>로그아웃</button><button className="btn ghost small" onClick={useLocal}>이 기기에서만 쓰기</button></div></> : <p className="small muted">서버에서 기록과 일정을 가져오고 있습니다.</p>}
      </Card>
    </div></main></div>
  );
  if (mode === "auth") return <>
    <AuthScreen sb={sb} note={authNote} onLocal={useLocal} onSettings={() => setAcct(true)} />
    {acct && <AccountSheet onClose={() => setAcct(false)} cfg={cfg} saveCfg={saveCfg} sync={sync} />}
    {doc && <DocViewer path={doc} onClose={() => setDoc(null)} />}
  </>;
  if (mode === "server" && profile.setup_done === false) return <>
    <FinishSignup sb={sb} user={session.user} profile={profile} onDone={reload} onLogout={logout} onRemoved={async () => {
      setAuthNote({ t: "이메일로 로그인한 뒤 오른쪽 위 내 메뉴 › 마이페이지 › 로그인 방법에서 연결하세요." });
      try { await sb.auth.signOut({ scope: "local" }); } catch (e) {} setSession(null); }} />
    {doc && <DocViewer path={doc} onClose={() => setDoc(null)} />}
  </>;

  const addOk = may(srv, "mem.add");
  const body = () => {
    if (locked) return <TrainerLock />;
    // 회원 기록이 없어도 열리는 탭
    if (srv) {
      if (cur === "schedule" || cur === "assign") return <div className="stack" id="sub-schedule">{subSeg("schedule")}{cur === "assign" ? <AssignTab /> : <ScheduleTab />}</div>;
      if (cur === "trainers") return <TrainersTab />;
      if (cur === "usage") return <div className="stack" id="sub-member">{subSeg("member")}<UsageTab /></div>;
      if (cur === "lesson") return <div className="stack" id="sub-member">{subSeg("member")}<LessonTab /></div>;
      if (cur === "pay" && srv.admin) return <div className="stack" id="staff-tab">{subSeg("staff")}{srv.act === NO_CENTER ? <PickCenter what="급여를 설정할" /> : <PaySettings key={srv.act} />}</div>;
      if (cur === "staff" || cur === "pay") return srv.admin ? <div className="stack" id="staff-tab">{subSeg("staff")}<StaffTab /></div> : <div className="stack" id="my-staff"><MyPayCard /><TrainerProfileForm tid={srv.user.id} preview /></div>;
      if (cur === "products" || cur === "prodmake" || cur === "contract") return <div className="stack" id="products-tab">{subSeg("products")}{srv.act === NO_CENTER ? <PickCenter what="상품을 관리할" /> : cur === "products" ? <LessonTab key={srv.act} /> : cur === "contract" ? <ContractAdmin key={srv.act} /> : <ProductAdmin key={srv.act} />}</div>;
      if (cur === "admin") return <div className="stack" id="perm-tab">{srv.master ? <MasterAdmins /> : <PermAdmin key={srv.act} />}</div>;
      if (srv.wantAdmin) return <AdminActivate />;
    }
    if (!d) {
      if (role === "member") return <div className="stack" id={cur === "member" ? "sub-member" : undefined}>{cur === "home" && <TodayCard go={go} />}{cur === "member" && subSeg("member")}<MemberStart /></div>;
      if (navOn === "member") return <div className="stack" id="sub-member">{subSeg("member")}<Card title="회원이 없습니다" right={addOk && <AddText aria-label="회원 추가" onClick={() => setAdding(true)} />}><p className="muted">{addOk ? "‘추가+’를 눌러 회원을 등록하세요." : offText("회원 추가")}{srv && addOk ? " 등록하면 초대 코드가 생기고, 회원이 그 코드를 넣으면 앱에서 연결돼요." : ""}</p></Card></div>;
      return <div className="stack">{srv && cur === "home" && <TodayCard go={go} />}<Card title="회원이 없습니다" right={addOk && <AddText aria-label="회원 추가" onClick={() => setAdding(true)} />}><p className="muted">{addOk ? "‘추가+’를 눌러 회원을 등록하세요." : offText("회원 추가")}{role === "trainer" && addOk ? " 등록하면 초대 코드가 생기고, 회원이 그 코드를 넣으면 앱에서 연결돼요." : ""}</p></Card></div>;
    }
    const multi = role !== "member" || db.members.length > 1;
    const curBar = multi ? <div className="curbar" id="cur-member"><span><b>{d.m.name || "(이름 없음)"}</b> 회원 기록</span><button className="linkbtn small" onClick={() => go("member", "list")}>회원 바꾸기</button></div> : null;
    const hasList = multi, inMember = navOn === "member" && role !== "member"; // 강사·관리자·이 기기: 회원 관리 탭 안
    const pickMember = (id) => { const nm = db.members.find((m) => m.id === id)?.name || "회원"; update((x) => { x.activeId = id; }); alertMsg(`${nm} 회원을 선택했어요. ${inMember ? "운동·영양·분석도" : "다른 탭도"} 이 회원 기준으로 바뀌어요.`); };
    // 넓은 화면: 왼쪽 회원 목록은 그대로 두고 오른쪽만 회원 정보·운동·영양·분석으로 바뀜
    const holds = !!srv && role === "trainer"; // 회원 화면의 목록에만 보유 상품 대시보드
    const beside = (el, hold) => <div className="stack" id="sub-member">{role !== "member" && subSeg("member")}<div className="mdsplit">
      <div className="mdlist"><MemberListView onPick={pickMember} hold={hold} /></div><div className="mdbody">{el}</div></div></div>;
    const record = (el) => (!inMember ? <>{curBar}{el}</> : wide ? beside(el) : <div className="stack" id="sub-member">{subSeg("member")}{curBar}{el}</div>);
    switch (cur) {
      case "member": {
        if (hasList && wide) return beside(<MemberTab key={d.m.id} d={d} />, holds);
        if (hasList && mview === "list") return <div className="stack" id="sub-member">{subSeg("member")}<MemberListView onPick={pickMember} onEdit={(id) => { update((x) => { x.activeId = id; }); go("member"); }} onAdd={role !== "member" ? () => setAdding(true) : null} hold={holds} /></div>;
        return <div className="stack" id="sub-member">{subSeg("member")}<MemberTab key={d.m.id} d={d} onBack={hasList ? () => go("member", "list") : null} /></div>;
      }
      case "workout": return record(<WorkoutTab key={d.m.id} d={d} sub={sub} setSub={setSub} />);
      case "nutrition": return record(<NutritionTab d={d} go={go} />);
      case "stats": return record(<div className="stack"><Seg value={ana} options={ANA} onChange={setAna} />
        {ana === "recovery" ? <RecoveryTab d={d} /> : <HeartTab key={d.m.id} d={d} go={go} />}</div>);
      default: return <div className="stack">{srv && <div className="duo"><TodayCard go={go} />{role === "trainer" && tabOk("usage") && <RenewHomeCard go={go} />}</div>}{srv && role === "member" && d.m.mine && <MyProductLine m={d.m} go={go} />}<Home d={d} go={go} /></div>;
    }
  };
  const hasNav = !locked && !(srv && srv.wantAdmin);
  const canFind = hasNav && role !== "member"; // 강사·관리자·마스터·이 기기에서만 쓸 때
  const listOn = canFind && !!d && (wide ? navOn === "member" && !["usage", "lesson"].includes(cur) : cur === "member" && mview === "list"); // 화면에 회원 목록이 있으면 그 목록을 거름
  const findPick = (id) => { setMq(""); setFind(false); ctx.openMember(id); };
  const openFind = () => { const el = listOn && document.getElementById("ml-q"); if (el) { el.scrollIntoView({ block: "center" }); el.focus(); } else setFind(!find); };
  const addBtn = addOk && <button className="icon line" id="top-add" aria-label="회원 추가" title="회원 추가" onClick={() => { setFind(false); setAdding(true); }}><Ic k="addmember" /></button>;
  const dot = mode === "local" ? "" : sync.state === "error" ? " bad" : sync.state === "saving" || sync.state === "loading" ? " busy" : " ok";
  return (
    <Store.Provider value={ctx}>
      <div className={"app" + (hasNav ? " shell" : "")}>
        <header className="top">
          {hasNav && <b className="ptitle">{(tabs.find(([k]) => k === navOn) || [])[1]}</b>}
          <div className="brand"><img src={window.TEMPT_MARK} alt="" className="mark" /><div className="wm"><b>TEMPT</b><small>PILATES &amp; PT</small></div></div>
          <div className="row nowrap">
            {canFind && (wide ? <><MemberFind q={mq} setQ={setMq} filter={listOn} onPick={findPick} />{addBtn}</> : <button className="icon line" id="top-find" aria-label="회원 찾기" aria-expanded={find} onClick={openFind}><Ic k="search" /></button>)}
            {srv && srv.master && <button className="actchip" id="act-chip" aria-haspopup="menu" aria-expanded={menu === "center"} aria-label="볼 센터 고르기" onClick={() => setMenu(menu === "center" ? "" : "center")}><span>{srv.centerNames[srv.act] || "센터"}</span><i aria-hidden="true">▾</i></button>}
            {srv && <button className="icon bell" id="bell" aria-label={unread ? `알림 ${unread}개` : "알림"} onClick={() => setBell(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS.bell} /></svg>{unread > 0 && <i className="badge">{unread > 9 ? "9+" : unread}</i>}</button>}
            <button className="whobtn" id="my-btn" aria-label={"내 메뉴" + (srv ? " · " + myName(srv) : "")} aria-haspopup="menu" aria-expanded={menu === "my"} onClick={() => setMenu(menu === "my" ? "" : "my")}><span className={"icon acct" + dot}><Ic k="member" /></span>{srv && <span className="whoname"><b>{myName(srv)}</b> {roleLabel(srv)}</span>}<i aria-hidden="true">▾</i></button>
          </div>
          {menu === "center" && srv && srv.master && <MasterMenu srv={srv} onClose={() => setMenu("")} />}
          {menu === "my" && <MyMenu srv={srv} onClose={() => setMenu("")} onMy={() => setAcct(true)} onLogout={logout} onLogin={cfg ? goLogin : null} />}
        </header>
        {find && !wide && canFind && !listOn && <div className="addbar findbar"><MemberFind q={mq} setQ={setMq} onPick={findPick} onClose={() => setFind(false)} autoFocus />{addBtn}<button className="btn ghost small" onClick={() => { setMq(""); setFind(false); }}>닫기</button></div>}
        {adding && role !== "member" && !locked && addOk && <div className="addbar"><input id="new-name" placeholder="새 회원 이름" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addMember()} /><button className="btn" onClick={addMember}>추가</button><button className="btn ghost small" onClick={() => { setAdding(false); setNewName(""); }}>취소</button></div>}
        {mode === "local" && <div className="notice">지금은 이 기기에만 저장됩니다. 일정·과제·강사 연결은 <button className="linkbtn" onClick={() => (cfg ? goLogin() : setAcct(true))}>{cfg ? "로그인" : "서버 연결"}</button>하면 쓸 수 있어요.{db.sample && <> 아래는 예시 회원 2명의 샘플입니다. <button className="linkbtn" onClick={() => setDB({ sample: false, activeId: null, members: [], measurements: [], sessions: [], exercises: db.exercises || DEFAULT_EXERCISES })}>모두 비우기</button></>}</div>}
        {mode === "server" && sync.state === "error" && <div className="notice bad">{sync.msg} <button className="linkbtn" onClick={flush}>다시 저장</button></div>}
        {toast && <div className="toast" role="status">{toast}</div>}
        {srv && billingOn() && !STORE_APP && !locked && profile.billing && profile.billing.fail_count > 0 && <div className="notice bad" id="bill-fail">구독 결제가 안 됐어요. {subState(profile.sub_until).on ? `${mdDot(profile.sub_until)}까지 카드를 바꾸지 않으면 강사 기능이 잠겨요.` : ""} <button className="linkbtn" onClick={() => setAcct(true)}>카드 바꾸기</button></div>}
        <main className="main">{body()}
          {(cur === "home" || RECORD_TABS.some(([k]) => k === cur) || locked) && <p className="foot">이 앱의 수치는 공인 공식에 따른 추정치이며 의료적 진단을 대신하지 않습니다. <button className="linkbtn" id="foot-refs" onClick={() => setRefs({ ids: null })}>{srv && srv.master ? "근거·데이터 구조 보기" : "근거 문헌 보기"}</button>{mode === "local" && <> <button className="linkbtn" onClick={() => { setDB(sampleDB()); }}>샘플 데이터 다시 불러오기</button></>}</p>}
          {(cur === "home" || locked) && <><p className="foot" id="foot-legal"><LegalLinks keys={STORE_APP ? ["terms", "privacy"] : null} /></p>
          <BizInfo /></>}
        </main>
        {hasNav && <nav className={"nav n" + tabs.length} style={{ gridTemplateColumns: `repeat(${tabs.length},1fr)` }}>
          {tabs.map(([k, l]) => <button key={k} data-tab={k} className={navOn === k ? "on" : ""} onClick={() => go(k, "list")} aria-current={navOn === k ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[k]} /></svg><span>{l}</span></button>)}
        </nav>}
        {refs && <Sheet ids={refs.ids} onClose={() => setRefs(null)} />}
        {tourOn && <Tour role={role} admin={!!(srv && srv.admin)} go={go} tabOk={tabOk} onDone={closeTour} />}
        {doc && <DocViewer path={doc} onClose={() => setDoc(null)} />}
        {bell && srv && <NotifySheet notes={bellNotes} onClose={() => setBell(false)} onGo={openNote} />}
        {acct && <AccountSheet onClose={() => { setAcct(false); setLoginNote(null); }} loginNote={loginNote} cfg={cfg} saveCfg={saveCfg} srv={srv} sync={sync} flush={flush} local={mode === "local"} goLogin={goLogin} deleted={deleted} localData={localData} importLocal={importLocal} />}
      </div>
    </Store.Provider>
  );
}
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
