// Korean, English, Japanese, Simplified Chinese and Traditional Chinese.
const pigeonLocale = (() => {
  const languages = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant'];
  const names = ['한국어', 'English', '日本語', '简体中文', '繁體中文'];
  const messages = {
    language: ['언어', 'Language', '言語', '语言', '語言'],
    auto: ['자동', 'Auto', '自動', '自动', '自動'],
    title: ['비둘기 게임', 'Pigeon Game', 'ハトゲーム', '鸽子游戏', '鴿子遊戲'],
    previewAlt: ['도시 광장의 비둘기 한 마리', 'A pigeon in a city square', '街の広場にいる一羽のハト', '城市广场上的一只鸽子', '城市廣場上的一隻鴿子'],
    fly: ['날기', 'Fly', '飛ぶ', '飞行', '飛行'],
    flyKeys: ['스페이스 / 오른쪽 버튼', 'Space / wing button on the right', 'スペースキー／右の翼ボタン', '空格键／右侧翅膀按钮', '空白鍵／右側翅膀按鈕'],
    steer: ['방향', 'Steer', '移動', '方向', '方向'],
    steerKeys: ['WASD · 방향키 / 왼쪽 스틱', 'WASD or arrow keys / left stick', 'WASD・矢印キー／左スティック', 'WASD 或方向键／左侧摇杆', 'WASD 或方向鍵／左側搖桿'],
    flap: ['날갯짓', 'Flap wings', '羽ばたく', '拍动翅膀', '拍動翅膀'],
    coo: ['울기', 'Coo', '鳴く', '咕咕叫', '咕咕叫'],
    report: ['신고하기', 'Report', '通報する', '举报', '檢舉'],
    start: ['시작', 'Start', 'はじめる', '开始', '開始'],
    again: ['다시', 'Play again', 'もう一度', '再玩一次', '再玩一次'],

    feedingSubject: ['비둘기', 'Do not feed', 'ハトへの', '禁止投喂', '禁止餵食'],
    feedingBan: ['먹이주기 금지', 'pigeons', '餌やり禁止', '鸽子', '鴿子'],
    ecosystem: ['과도한 먹이주기는 도시생태계에 위해를 끼칠 수 있습니다', 'Overfeeding can harm the urban ecosystem.', '過度な餌やりは都市の生態系を損なうおそれがあります', '过度投喂可能损害城市生态系统', '過度餵食可能危害都市生態系'],
    appealLead: ['비둘기 먹이 주기는', 'Please refrain from', 'ハトへの餌やりは', '请停止', '請停止'],
    appealStop: ['이제 그만 !', 'feeding pigeons', 'ご遠慮ください', '投喂鸽子', '餵食鴿子'],
    residents: ['비둘기는 무리를 이뤄 주민에게 혐오감을 주고, 분변, 털 날림 등으로 주거환경이 나빠지고 있습니다.', 'Flocks of pigeons disturb residents. Droppings and feathers foul the neighbourhood.', '群れるハトに不快感を覚える住民がいます。ふんや羽が生活環境を悪化させています。', '成群的鸽子引起居民反感，粪便和四处飘落的羽毛影响了居住环境。', '成群的鴿子引起居民反感，排泄物和四處飄落的羽毛影響了居住環境。'],
    cooperate: ['비둘기가 스스로 먹이를 찾을 수 있도록 주민 여러분의 많은 협조 부탁드립니다.', 'Please help by letting pigeons find their own food.', 'ハトが自力で餌を探せるよう、皆様のご協力をお願いします。', '请居民配合，让鸽子自己觅食。', '敬請居民配合，讓鴿子自己覓食。'],
    requestLead: ['비둘기', 'Please', 'ハト', '请勿', '請勿'],
    requestParticle: ['에게', '', 'に', '', ''],
    requestBan: ['먹이를 주지마세요', 'do not feed pigeons', '餌を与えないでください', '给鸽子喂食', '餵食鴿子'],
    forage: ['비둘기가 스스로 먹이를 찾아 생태계의 당당한 일원이 될 수 있도록 도와주세요', 'Let pigeons forage for themselves and play their part in the ecosystem.', 'ハトが自力で餌を探し、生態系の一員として生きられるようご協力ください。', '请让鸽子自行觅食，成为生态系统中自立的一员。', '請讓鴿子自行覓食，成為生態系中自立的一員。'],
    park: ['공원 내', 'In this park', '公園内では', '公园内', '公園內'],
    boardGames: ['장기·바둑 등', 'Janggi, Go and\nother games', 'チャンギ・囲碁などの', '韩国象棋、围棋等', '韓國象棋、圍棋等'],
    forbidden: ['오락행위 금지', 'are prohibited', '遊戯を禁止します', '娱乐活动一律禁止', '遊憩活動一律禁止'],
  };
  const storageKey = 'pigeon.language';
  const select = document.getElementById('gameLanguage');
  const bindings = document.querySelectorAll('[data-label], [data-tooltip], meta[data-copy]');
  let choice = 'auto';
  try {
    const saved = localStorage.getItem(storageKey);
    if (languages.includes(saved)) choice = saved;
  } catch { /* In-memory selection still works. */ }

  function browserLanguage() {
    for (const tag of [...(navigator.languages || []), navigator.language || '']) {
      const [base, ...parts] = tag.toLowerCase().split('-');
      if (base === 'zh') {
        if (parts.includes('hans')) return 'zh-Hans';
        if (parts.includes('hant') || parts.some(p => ['tw', 'hk', 'mo'].includes(p))) return 'zh-Hant';
        return 'zh-Hans';
      }
      if (languages.includes(base)) return base;
    }
    return 'ko';
  }
  let column;
  const text = key => messages[key][column];
  function refresh() {
    const language = choice === 'auto' ? browserLanguage() : choice;
    const changed = column !== languages.indexOf(language);
    column = languages.indexOf(language);
    document.documentElement.lang = language;
    if (changed) {
      for (const el of bindings) {
        if (el.dataset.label) el.textContent = text(el.dataset.label);
        if (el.dataset.copy) el.content = text(el.dataset.copy);
        if (el.dataset.tooltip) {
          el.title = text(el.dataset.tooltip);
          el.setAttribute('aria-label', el.title);
        }
      }
      document.querySelector('meta[property="og:locale"]').content = ['ko_KR','en_US','ja_JP','zh_CN','zh_TW'][column];
      window.dispatchEvent(new Event('pigeon-language'));
    }
    select.options[0].text = text('auto') + ' · ' + names[languages.indexOf(browserLanguage())];
    select.value = choice;
  }
  let pointerChoice = false;
  select.addEventListener('pointerdown', () => { pointerChoice = true; });
  select.addEventListener('keydown', () => { pointerChoice = false; });
  select.addEventListener('blur', () => { pointerChoice = false; });
  select.addEventListener('change', () => {
    choice = select.value;
    try {
      if (choice === 'auto') localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, choice);
    } catch { /* Keep the choice for the current visit. */ }
    refresh();
    if (pointerChoice) select.blur();
  });
  window.addEventListener('languagechange', refresh);
  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    choice = languages.includes(event.newValue) ? event.newValue : 'auto';
    refresh();
  });
  refresh();
  return { text };
})();
