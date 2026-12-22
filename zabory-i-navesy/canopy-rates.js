// Временные цены с монтажом и доставкой. Источники и условия см. в YARD-PRICES.md.
export const canopyRates = {
  delivery:14500,
  assemblyShare:0.25, // Приблизительная доля по обзору цен. Отдельная ставка не опубликована.
  // Ширина и длина в метрах. Ключи совпадают с параметрами конструктора.
  // mono — односкатный, gable — двускатный, none — каркас, poly — сотовый ПК.
  packages:[
    {width:3,length:3, mono:{none:126263,profile:151231},             gable:{profile:172046,poly:166030}},
    {width:4,length:4, mono:{none:170485,profile:206900},             gable:{profile:227610,poly:214830}},
    {width:3,length:6, mono:{none:180063,profile:219687,poly:201159}, gable:{profile:243746,poly:233853,none:191554,tile:241860}},
    {width:4,length:6, mono:{none:193878,profile:241132,poly:214973}, gable:{profile:266506,poly:256795,none:214313,tile:264622}},
    {width:5,length:6, mono:{none:217894,profile:272256},             gable:{profile:304372,poly:280445}},
    {width:6,length:6, mono:{none:241906,profile:303899,poly:283465}, gable:{profile:348605,poly:315497,none:272830,tile:335522}},
    {width:5,length:7, mono:{none:268099,profile:327926},             gable:{profile:363762,poly:349340}},
    {width:6,length:7, mono:{none:296551,profile:364790}},
    {width:6,length:8, mono:{none:325359,profile:401316},             gable:{profile:461027,poly:424970}},
    {width:8,length:8, mono:{none:394155,profile:494220},             gable:{profile:540665,poly:486227}},
    {width:6,length:10,mono:{none:393134,profile:477743},             gable:{profile:548010,poly:516646}}
  ]
}
