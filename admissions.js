const admissions = (() => {
  const groups = {
    '01': '機械群', '02': '動力機械群', '03': '電機與電子群電機類', '04': '電機與電子群資電類',
    '05': '化工群', '06': '土木與建築群', '07': '設計群', '08': '工程與管理類',
    '09': '商業與管理群', '10': '衛生與護理類', '11': '食品群', '12': '家政群幼保類',
    '13': '家政群生活應用類', '14': '農業群', '15': '外語群英語類', '16': '外語群日語類',
    '17': '餐旅群', '18': '海事群', '19': '水產群', '20': '藝術群影視類', '21': '資管類',
  };
  const cross = {
    '51': ['電機與電子群（跨群）', ['03', '04']],
    '52': ['家政群（跨群）', ['12', '13']],
    '53': ['商管外語群（一）', ['09', '15']],
    '54': ['商管外語群（二）', ['09', '16']],
    '55': ['商管外語群（三）', ['15', '16']],
    '56': ['商管外語群（四）', ['09', '15', '16']],
  };
  const departments = {
    機械科: ['01', '製圖、車床與機械加工', '機械工程、機械設計、精密製造'],
    配管科: ['01', '管線實作、製圖與銲接', '機械工程、冷凍空調與能源'],
    商業經營科: ['09', '門市經營、行銷與資料分析', '企業管理、行銷與流通、國際貿易'],
    會計事務科: ['09', '會計軟體、帳務核對與專題', '會計、會計資訊、財務金融'],
    資料處理科: ['09', '程式設計、資料整理與專題，數位邏輯可寫成課內經驗', '資訊管理、商務資訊、智慧商務'],
    應用英語科: ['15', '英語聽講、閱讀寫作與商業書信', '應用英語、應用外語英語組'],
  };
  const aliases = { 機械: '機械科', 配管: '配管科', 商經: '商業經營科', 商經科: '商業經營科', 會計: '會計事務科', 會計科: '會計事務科', 資處: '資料處理科', 資處科: '資料處理科', 資料處理: '資料處理科', 應英: '應用英語科', 應英科: '應用英語科', 應用外語科英文組: '應用英語科', 應用外語科英語組: '應用英語科' };
  const ruleUrl = 'https://www.techadmi.edu.tw/qa_detail.php?gid=573&nid=1848';
  const officialUrl = 'https://www.jctv.ntut.edu.tw/enter42/apply/';
  const subjectQueryUrl = 'https://www.techadmi.edu.tw/bbs-detail.php?gid=480&nid=1748';
  const coursePlanUrl = 'https://www.ttvs.ntct.edu.tw/ischool/wr/file/1/2855/3f8309fefd17d013dd0446ced36ad2c2.pdf';
  const pathways = [
    ['甄選入學一般組', '以統測群類與校系採計科目核對志願，通過一階後依校系要求準備 D2 等資料。', officialUrl],
    ['日間部聯合登記分發', '依統測成績、招生群類與志願序分發，採計科目看當年簡章。', 'https://www.techadmi.edu.tw/page.php?gid=967&pid=969'],
    ['科技繁星', '符合資格的應屆生由高職推薦，先問校內遴選方式。', 'https://www.jctv.ntut.edu.tw/star/'],
    ['技優保送／技優甄審', '先依各自簡章核對競賽名次或證照等資格，再查可選職類。', 'https://www.techadmi.edu.tw/page.php?gid=1015&pid=1036'],
    ['特殊選才與各校單獨招生', '依當年校系的身分、專長或其他報名條件查詢。', 'https://www.techadmi.edu.tw/page.php?pid=29'],
  ];

  function departmentName(name) {
    const cleaned = name.replace(/[\s（）()]/g, '');
    return Object.hasOwn(aliases, cleaned) ? aliases[cleaned] : cleaned;
  }

  function groupOptions(year, exam) {
    const entries = Object.entries(groups)
      .sort(([a], [b]) => a.localeCompare(b))
      .filter(([code]) => (code !== '08' || !year || Number(year) < 116) && (!exam || code !== '21'));
    return exam ? entries.concat(Object.entries(cross).map(([code, [name]]) => [code, name])) : entries;
  }

  function departmentProfile(name) {
    const key = departmentName(name);
    return Object.hasOwn(departments, key) ? departments[key] : null;
  }

  function assess({ exam, intake, year, department, vocDepartment }) {
    const examLabel = groupOptions(year, true).find(([code]) => code === exam)?.[1];
    const intakeLabel = groupOptions(year, false).find(([code]) => code === intake)?.[1];
    const examGroups = !examLabel ? [] : Object.hasOwn(cross, exam) ? cross[exam][1] : [exam];
    if (examLabel && intakeLabel) {
      const compatible = examGroups.includes(intake) || (intake === '21' && examGroups.includes('09'));
      const selection = `統測 ${exam} ${examLabel}，志願 ${intake} ${intakeLabel}。`;
      return compatible
        ? { blocked: false, message: `${selection}群類可對應，還要核對當年度分則的採計科目與其他資格。` }
        : { blocked: true, message: `${selection}依甄選一般組規則，這組群類無法選填。可以先寫高中反思，回到分則重選志願。` };
    }
    const defaultGroup = departmentProfile(vocDepartment)?.[0];
    const business = examGroups.includes('09') || (!examLabel && defaultGroup === '09');
    const electrical = intakeLabel ? ['03', '04'].includes(intake) : /電機|電子工程|電子系|資電|資訊工程|資工/.test(department);
    if (business && electrical) {
      return { blocked: true, message: '請先查這個校系組的招生群類。若只考 09 商管群，無法選填 03 電機類或 04 資電類的志願。可先查有招 09 或 21 資管類的校系，並寫下自己做過的高職經驗。' };
    }
    return { blocked: false, message: '請到申請年度的招生分則核對校系組、招生群類及採計科目，再填入你實際報考的統測群類。' };
  }

  return { departments, departmentName, departmentProfile, groups, groupOptions, assess, ruleUrl, officialUrl, subjectQueryUrl, coursePlanUrl, pathways };
})();
