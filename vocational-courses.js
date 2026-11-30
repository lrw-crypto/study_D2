const vocational = (() => {
  const platform = 'https://course.k12ea.gov.tw/courseinformation/indextea01.asp';
  const caotunPlans = {
    113: 'https://www.ttvs.ntct.edu.tw/ischool/wr/file/1/2855/f67211c7b663f58d4670c290768812dc.pdf',
    114: 'https://www.ttvs.ntct.edu.tw/ischool/wr/file/1/2855/3f8309fefd17d013dd0446ced36ad2c2.pdf',
  };
  const caotunCert = 'https://www.ttvs.ntct.edu.tw/ischool/publish_page/37/?cid=2217';
  const caotunSubjects = {
    機械科: ['電腦輔助製圖與實習', '車床實習', '機械加工實習', '專題實作'],
    資料處理科: ['數位邏輯設計實務', '程式語言與設計', '資料庫應用', '專題實作'],
    會計事務科: ['會計軟體應用', '會計與管理專題初探', '專題實作', '金融與證券投資實務'],
  };
  const caotunAdditional114 = {
    配管科: ['機械製圖實習', '電腦輔助製圖與實習', '銲接實習'],
    商業經營科: ['門市經營實務', '行銷實務', '資料彙整與分析', '專題實作'],
    應用英語科: ['中階英語聽講練習', '外語文書處理實務', '英文商業書信寫作', '中階英文閱讀與寫作練習'],
  };
  function reference({ school, department, year }) {
    if (!Object.hasOwn(caotunPlans, year) || !/^(草屯商工|草商|國立草屯商工|草屯高級商工職業學校|國立草屯高級商工職業學校)$/.test(school.replace(/\s/g, ''))) return null;
    const key = admissions.departmentName(department);
    const subjects = year === '113' && key === '資料處理科'
      ? ['數位邏輯設計實務', '程式語言與設計', '多媒體製作與應用', '專題實作']
      : Object.hasOwn(caotunSubjects, key) ? caotunSubjects[key]
        : year === '114' && Object.hasOwn(caotunAdditional114, key) ? caotunAdditional114[key] : null;
    if (!subjects) return null;
    return { subjects, title: `草屯商工 ${year} 學年度入學｜${key} 課程計畫`, url: caotunPlans[year], cert: key === '會計事務科' ? caotunCert : '' };
  }

  const directions = [
    { key: 'drawing', match: /製圖|CAD|電腦輔助(?:機械)?設計|機械設計|機構|工程圖/i, words: '把圖上的尺寸、視圖和實物對起來' },
    { key: 'making', match: /車床|加工|製造|量測|機械工程|機械系|機械與|精密|品管|品質管理/, words: '量完再比對規格，找出成品有落差的原因' },
    { key: 'piping', match: /配管|管線|冷凍空調|能源工程|銲接|焊接/, words: '把圖面和現場量測對起來，找出尺寸有落差的原因' },
    { key: 'logic', match: /邏輯|電子|電機|電路|微控制|電資|嵌入式|自動控制/, words: '把輸入和結果一個個測過，找出錯在哪一步' },
    { key: 'software', match: /資訊管理|資管|資訊工程|資工|商務資訊|程式|資料庫|軟體工程|系統分析|資料分析|資訊科技/, words: '把資料、處理步驟和結果整理成可以查驗的流程' },
    { key: 'accounting', match: /會計|記帳|審計|稅務|帳務/, words: '從原始單據查到分錄，再核對報表' },
    { key: 'finance', match: /財金|財務|金融|投資|風險|經濟/, words: '用有依據的數字比較，再說明差異可能從哪裡來' },
    { key: 'business', match: /企管|企業管理|商業經營|行銷|經營管理|工業工程|專案管理|物流|流通|國際貿易/, words: '比較成本、時間和分工，再說明為什麼選了這個做法' },
    { key: 'english', match: /英語|英文|應用外語|翻譯|商業書信/, words: '依對象調整用字，確認對方能抓到訊息重點' },
    { key: 'design', match: /視覺|傳達|多媒體|創意設計|互動設計|產品設計|工業設計/, words: '比較修改前後，確認別人能不能看懂或用得順' },
  ];

  const practice = [
    { match: /製圖|電腦繪圖|電腦輔助(?:機械)?設計|CAD|工程圖/i, keys: ['drawing', 'making', 'design'],
      problem: '圖畫得出來，但視圖或尺寸標錯', method: '用同一個基準對照三視圖和尺寸標註',
      hint: '哪個視圖或哪個尺寸畫錯？你拿什麼對照？',
      example: '我畫零件圖時把側視圖的孔位標反了，後來對照立體圖和基準邊，才找出哪個尺寸要改。' },
    { match: /車床|車削|機械加工|精密加工|數值控制機械|電腦輔助製造|CNC/i, keys: ['making', 'drawing'],
      problem: '實習成品量起來和圖面尺寸不一樣', method: '記下圖面和實測尺寸，請老師一起檢查差異',
      hint: '你量的是哪個位置？原本預期多少？兩次量測看出什麼？',
      example: '車床實習時，我把圖面的外徑和完成後量到的數字寫在一起，再請老師一起看差在哪裡。' },
    { match: /配管|管線|銲接|焊接/, keys: ['piping', 'making', 'drawing'],
      problem: '實習成品的位置或尺寸和圖面對不上', method: '把圖面和實測一起記下，逐一比對有落差的位置',
      hint: '圖面上哪裡和成品不同？你用什麼方法確認？',
      example: '管線實習時，我把圖面和量到的距離寫在同一張表上，再和組員確認從哪裡開始量。' },
    { match: /門市|行銷|資料彙整|商品陳列/, keys: ['business', 'software'],
      problem: '我原本以為大家最在意價格，看到回饋才發現資訊不夠清楚', method: '把回饋依原因整理，挑一項改掉再請人看',
      hint: '大家在哪裡看不懂？你改了哪個字、哪張圖或哪個擺放位置？',
      example: '同學看過我們的商品海報後問了好幾次份量，我把份量和價格放在一起，再請他看一次。' },
    { match: /英語|英文|外語文書|商業書信|翻譯/, keys: ['english', 'business'],
      problem: '字面上看得懂，但對方抓不到我要他做什麼', method: '先說清楚目的和下一步，再請同學用自己的話說一遍',
      hint: '這段話要給誰看或聽？你改了哪一句？',
      example: '寫英文詢價信時，我把想問的規格和回覆日期分成兩行，請同學看能不能立刻找出問題。' },
    { match: /邏輯|真值表|邏輯閘|布林/, keys: ['logic', 'software'],
      problem: '其中一組輸入算出來的結果和真值表不同', method: '逐列比對真值表，再沿著邏輯閘檢查',
      hint: '哪一組輸入對不上？你最後在哪一段找到差異？',
      example: '有一組輸入的結果和真值表對不上，我把每段輸出先寫下來，才發現自己把一個邏輯閘看反了。' },
    { match: /程式|資料庫|試算表|資料處理|數位科技應用|計算機應用|電腦軟體|網頁|行動裝置應用/, keys: ['software', 'logic', 'business'],
      problem: '資料看起來有填好，查詢時卻對不上', method: '挑一筆資料測試，再逐欄比對編號和內容',
      hint: '哪一筆資料查不到？你先檢查哪個欄位？',
      example: '查詢時找不到一筆資料，我先用它的編號測試，才發現兩張表的編號格式不同。' },
    { match: /會計.*(?:檢定|證照)/, keys: ['accounting', 'software', 'finance'],
      problem: '做檢定練習時，常在同一類題目出錯', method: '把錯題按原因整理，再挑一題重做核對',
      hint: '你在哪一類術科題最容易卡住？重練後怎麼知道自己弄懂了？',
      example: '我把會計資訊術科裡做錯的題目分成漏登和科目用錯兩種，下一次練習時特別留時間核對。' },
    { match: /會計軟體|財會軟體|會計資訊|會計事務.*資訊|會計證照|記帳|會計學|會計實務/, keys: ['accounting', 'software', 'finance'],
      problem: '分錄輸入後，試算表和原始單據對不上', method: '先按憑證編號找原始資料，再核對科目和金額',
      hint: '是科目、借貸方向還是金額有差？後來如何核對？',
      example: '試算表的金額和練習單不一樣，我從憑證編號往回查，才發現有一筆分錄用錯科目。' },
    { match: /投資|金融|理財|財務報表|財報|證券|經濟/, keys: ['finance', 'accounting', 'business'],
      problem: '兩份資料的數字看起來不同，卻不知道能不能比', method: '先確認期間和單位，再列成同一張比較表',
      hint: '你比的是哪兩筆數字？原本的單位或期間差在哪裡？',
      example: '我原本把單月和整季的數據放在一起比，改用相同期間後，才比較看得出變化。' },
    { match: /專題|小論文|成果報告/, keys: ['business', 'design', 'software'],
      problem: '專題做了很多事，報告時還是說不清楚結果', method: '整理自己負責的部分，再拿一項資料或作品來說明',
      hint: '你負責哪一塊？用哪份表、圖、作品或紀錄讓同學看懂？',
      example: '我們做完報告後，我把自己負責的兩個版本排在一起，補上每次改動的原因。' },
  ];
  const exploratory = {
    機械科: ['電腦輔助機械製圖', '車床實習', '機械加工實習', '專題實作'],
    資料處理科: ['數位邏輯設計', '程式語言與設計', '資料庫應用', '專題實作'],
    會計事務科: ['會計軟體應用', '會計事務（資訊）檢定練習', '專題實作', '金融與證券投資實務'],
  };
  function examples(department) {
    const key = admissions.departmentName(department);
    if (Object.hasOwn(caotunAdditional114, key)) return caotunAdditional114[key];
    if (/會計/.test(department)) return exploratory.會計事務科;
    if (/資料處理|資處|資訊科/.test(department)) return exploratory.資料處理科;
    if (/機械/.test(department)) return exploratory.機械科;
    return [];
  }
  function scenario(name) {
    return practice.find(({ match }) => match.test(name)) ?? {
      keys: [], problem: `「${name}」有一步反覆出錯`, method: '找出最常出錯的地方，對照課堂範例再試一次',
      hint: '哪一個步驟最容易錯？你用什麼確認有進步？',
      example: '我把做錯的部分先圈出來，對照老師的範例，再用另一題檢查自己有沒有弄懂。',
    };
  }
  function matchDirections(text) {
    return directions.filter(({ match }) => match.test(text));
  }
  function profile({ source, highSchool, subjects, department, universitySource, universityCourse, selected }) {
    const official = reference(highSchool);
    const sourceNames = subjects(source);
    const names = source ? sourceNames : official ? official.subjects : examples(highSchool.department);
    const certificateAllowed = !source && official?.cert;
    const candidates = [...new Set([...names, ...(certificateAllowed ? ['會計事務（資訊）檢定練習'] : [])])];
    const sameCourse = universityCourse ? matchDirections(universityCourse) : [];
    const universityDirections = matchDirections(department);
    const listedDirections = matchDirections(universitySource);
    const target = sameCourse[0] ?? universityDirections[0] ?? listedDirections[0];
    const score = (name) => {
      const { keys } = scenario(name);
      return (target && keys[0] === target.key ? 12 : target && keys.includes(target.key) ? 5 : 0)
        + universityDirections.filter(({ key }) => keys.includes(key)).length * 3
        + listedDirections.filter(({ key }) => keys.includes(key)).length;
    };
    const ordered = candidates.sort((a, b) => score(b) - score(a));
    const chosen = selected || '';
    const forReflection = (chosen ? [chosen, ...ordered.filter((name) => name !== chosen)] : ordered).map((name) => ({ name, ...scenario(name) }));
    const angle = chosen ? target?.words || '' : '';
    return { ordered, chosen, forReflection, angle, official: source ? null : official, examplesOnly: !source && !official && ordered.length > 0 };
  }
  return { platform, reference, profile };
})();
