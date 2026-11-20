const Tablets = (function(){
  const BLANK_S = 25;
  const LEVEL_NAME = ["I", "II", "III"];
  const HOLDS_TO_OPEN = 3;
  const chapters = [
    {
      id:"psalm23", name:"Psalm 23", r:"Psalm 23:1-6", subtitle:"The LORD is my shepherd", pace:1,
      blanks:[
        { r:"Psalm 23:1", prefix:"The LORD is my shepherd; I shall not", a:"want", suffix:".", d:["fear","fall","fail","wander","stumble"] },
        { r:"Psalm 23:2", prefix:"He maketh me to lie down in green", a:"pastures", suffix:":", d:["meadows","valleys","fields","gardens","wilderness"] },
        { r:"Psalm 23:2", prefix:"he leadeth me beside the still", a:"waters", suffix:".", d:["rivers","streams","fountains","wells","seas"] },
        { r:"Psalm 23:3", prefix:"He restoreth my", a:"soul", suffix:":", d:["heart","spirit","strength","flesh","body"] },
        { r:"Psalm 23:3", prefix:"he leadeth me in the paths of", a:"righteousness", suffix:"for his name's sake.", d:["holiness","peace","truth","wisdom","judgment"] },
        { r:"Psalm 23:4", prefix:"Yea, though I walk through the valley of the shadow of death, I will fear no", a:"evil", suffix:":", d:["death","darkness","trouble","sin","lion"] },
        { r:"Psalm 23:4", prefix:"for thou art with me; thy rod and thy", a:"staff", suffix:"they comfort me.", d:["shield","sword","hand","spear","bow"] },
        { r:"Psalm 23:5", prefix:"Thou preparest a table before me in the presence of mine", a:"enemies", suffix:":", d:["foes","brethren","rulers","servants","kings"] },
        { r:"Psalm 23:5", prefix:"thou anointest my head with", a:"oil", suffix:"; my cup runneth over.", d:["wine","grace","water","myrrh","honey"] },
        { r:"Psalm 23:6", prefix:"Surely goodness and", a:"mercy", suffix:"shall follow me all the days of my life:", d:["truth","peace","glory","love","faith"] },
        { r:"Psalm 23:6", prefix:"and I will dwell in the house of the LORD for", a:"ever", suffix:".", d:["ages","safety","eternity","now","once"] }
      ]
    },
    {
      id:"psalm91", name:"Psalm 91", r:"Psalm 91", subtitle:"The secret place of the most High", pace:1,
      blanks:[
        { r:"Psalm 91:1", prefix:"He that dwelleth in the secret place of the most High shall abide under the shadow of the", a:"Almighty", suffix:".", d:["Father","Rock","King","Creator","Judge"] },
        { r:"Psalm 91:2", prefix:"I will say of the LORD, He is my refuge and my", a:"fortress", suffix:": my God; in him will I trust.", d:["strength","shield","tower","garden","wilderness"] },
        { r:"Psalm 91:3", prefix:"Surely he shall deliver thee from the snare of the", a:"fowler", suffix:", and from the noisome pestilence.", d:["hunter","wicked","lion","shepherd","watchman"] },
        { r:"Psalm 91:4", prefix:"He shall cover thee with his", a:"feathers", suffix:", and under his wings shalt thou trust:", d:["hands","mantle","shadow","garments","gold"] },
        { r:"Psalm 91:4", prefix:"his truth shall be thy shield and", a:"buckler", suffix:".", d:["helmet","sword","rock","spear","breastplate"] },
        { r:"Psalm 91:5", prefix:"Thou shalt not be afraid for the terror by", a:"night", suffix:"; nor for the arrow that flieth by day;", d:["storm","death","fire","wind","thunder"] },
        { r:"Psalm 91:6", prefix:"Nor for the pestilence that walketh in darkness; nor for the destruction that wasteth at", a:"noonday", suffix:".", d:["midnight","daybreak","evening","morning","night"] },
        { r:"Psalm 91:7", prefix:"A thousand shall fall at thy side, and ten thousand at thy", a:"right", suffix:"hand; but it shall not come nigh thee.", d:["left","own","other","mighty","holy"] },
        { r:"Psalm 91:8", prefix:"Only with thine eyes shalt thou behold and see the reward of the", a:"wicked", suffix:".", d:["righteous","nations","proud","heathen","rich"] },
        { r:"Psalm 91:9", prefix:"Because thou hast made the LORD, which is my refuge, even the most High, thy", a:"habitation", suffix:";", d:["dwelling","fortress","refuge","portion","inheritance"] },
        { r:"Psalm 91:10", prefix:"There shall no evil befall thee, neither shall any plague come nigh thy", a:"dwelling", suffix:".", d:["house","tent","habitation","camp","city"] },
        { r:"Psalm 91:11", prefix:"For he shall give his", a:"angels", suffix:"charge over thee, to keep thee in all thy ways.", d:["spirits","hosts","saints","servants","prophets"] },
        { r:"Psalm 91:12", prefix:"They shall bear thee up in their hands, lest thou dash thy foot against a", a:"stone", suffix:".", d:["rock","snare","serpent","thorn","bush"] },
        { r:"Psalm 91:13", prefix:"Thou shalt tread upon the lion and adder: the young lion and the dragon shalt thou", a:"trample", suffix:"under feet.", d:["conquer","cast","break","slay","devour"] },
        { r:"Psalm 91:14", prefix:"Because he hath set his love upon me, therefore will I", a:"deliver", suffix:"him: I will set him on high, because he hath known my name.", d:["preserve","save","strengthen","forsake","bless"] },
        { r:"Psalm 91:15", prefix:"He shall call upon me, and I will answer him: I will be with him in", a:"trouble", suffix:"; I will deliver him, and honour him.", d:["danger","need","battle","fire","sickness"] },
        { r:"Psalm 91:16", prefix:"With long life will I satisfy him, and shew him my", a:"salvation", suffix:".", d:["mercy","glory","favour","strength","wisdom"] }
      ]
    },
    {
      id:"john1", name:"John 1", r:"John 1", subtitle:"In the beginning was the Word", pace:1,
      blanks:[
        { r:"John 1:1", prefix:"In the beginning was the", a:"Word", suffix:", and the Word was with God, and the Word was God.", d:["Light","Law","Voice","Life","Spirit"] },
        { r:"John 1:2", prefix:"The same was in the beginning with", a:"God", suffix:".", d:["man","heaven","us","Moses","Abraham"] },
        { r:"John 1:3", prefix:"All things were made by him; and without him was not any thing", a:"made", suffix:"that was made.", d:["done","seen","formed","begotten","born"] },
        { r:"John 1:4", prefix:"In him was life; and the life was the light of", a:"men", suffix:".", d:["God","heaven","angels","saints","kings"] },
        { r:"John 1:5", prefix:"And the light shineth in darkness; and the darkness comprehended it", a:"not", suffix:".", d:["well","fully","ever","then","now"] },
        { r:"John 1:6", prefix:"There was a man sent from God, whose name was", a:"John", suffix:".", d:["Jesus","Elijah","Moses","Peter","Paul"] },
        { r:"John 1:7", prefix:"The same came for a witness, to bear witness of the Light, that all men through him might", a:"believe", suffix:".", d:["live","see","follow","hear","know"] },
        { r:"John 1:8", prefix:"He was not that Light, but was sent to bear witness of that", a:"Light", suffix:".", d:["Word","truth","life","Saviour","Prophet"] },
        { r:"John 1:9", prefix:"That was the true Light, which lighteth every man that cometh into the", a:"world", suffix:".", d:["kingdom","earth","day","city","house"] },
        { r:"John 1:10", prefix:"He was in the world, and the world was made by him, and the world knew him", a:"not", suffix:".", d:["never","little","again","well","fully"] },
        { r:"John 1:11", prefix:"He came unto his own, and his own received him", a:"not", suffix:".", d:["gladly","fully","never","well","again"] },
        { r:"John 1:12", prefix:"But as many as received him, to them gave he power to become the sons of", a:"God", suffix:", even to them that believe on his name:", d:["man","Abraham","Israel","Adam","Jacob"] },
        { r:"John 1:13", prefix:"Which were born, not of blood, nor of the will of the flesh, nor of the will of man, but of", a:"God", suffix:".", d:["grace","heaven","truth","Jesus","Abraham"] },
        { r:"John 1:14", prefix:"And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the", a:"Father", suffix:",) full of grace and truth.", d:["Son","Lord","Most High","Spirit","Christ"] },
        { r:"John 1:15", prefix:"John bare witness of him, and cried, saying, This was he of whom I spake, He that cometh after me is preferred before me: for he was", a:"before", suffix:"me.", d:["above","with","near","behind","beyond"] },
        { r:"John 1:16", prefix:"And of his fulness have all we received, and grace for", a:"grace", suffix:".", d:["mercy","truth","truth's sake","love","faith"] },
        { r:"John 1:17", prefix:"For the law was given by Moses, but grace and truth came by Jesus", a:"Christ", suffix:".", d:["the Lord","of Nazareth","Messiah","Abraham","David"] },
        { r:"John 1:18", prefix:"No man hath seen God at any time; the only begotten Son, which is in the bosom of the Father, he hath", a:"declared", suffix:"him.", d:["revealed","seen","known","beheld","sought"] },
        { r:"John 1:19", prefix:"And this is the record of John, when the Jews sent priests and Levites from Jerusalem to ask him, Who art", a:"thou", suffix:"?", d:["ye","he","this","you","thyself"] },
        { r:"John 1:20", prefix:"And he confessed, and denied not; but confessed, I am not the", a:"Christ", suffix:".", d:["prophet","Messiah","king","Lord","Elias"] },
        { r:"John 1:21", prefix:"And they asked him, What then? Art thou Elias? And he saith, I am not. Art thou that", a:"prophet", suffix:"? And he answered, No.", d:["priest","scribe","teacher","judge","shepherd"] },
        { r:"John 1:22", prefix:"Then said they unto him, Who art thou? that we may give an answer to them that sent us. What sayest thou of", a:"thyself", suffix:"?", d:["the Christ","the kingdom","this man","others","prophets"] },
        { r:"John 1:23", prefix:"He said, I am the voice of one crying in the wilderness, Make straight the way of the", a:"Lord", suffix:", as said the prophet Esaias.", d:["king","Christ","Most High","Father","Shepherd"] },
        { r:"John 1:24", prefix:"And they which were sent were of the", a:"Pharisees", suffix:".", d:["Sadducees","scribes","priests","Romans","Egyptians"] },
        { r:"John 1:25", prefix:"Why baptizest thou then, if thou be not that Christ, nor Elias, neither that", a:"prophet", suffix:"?", d:["priest","teacher","king","judge","shepherd"] },
        { r:"John 1:26", prefix:"John answered them, saying, I baptize with water: but there standeth one among you, whom ye know", a:"not", suffix:";", d:["little","already","well","now","again"] },
        { r:"John 1:27", prefix:"He it is, who coming after me is preferred before me, whose shoe's latchet I am not worthy to", a:"unloose", suffix:".", d:["bear","touch","take","wash","kiss"] },
        { r:"John 1:28", prefix:"These things were done in Bethabara beyond Jordan, where John was", a:"baptizing", suffix:".", d:["preaching","dwelling","teaching","praying","fasting"] },
        { r:"John 1:29", prefix:"The next day John seeth Jesus coming unto him, and saith, Behold the Lamb of God, which taketh away the sin of the", a:"world", suffix:".", d:["people","nations","earth","land","city"] },
        { r:"John 1:30", prefix:"After me cometh a man which is preferred before me: for he was", a:"before", suffix:"me.", d:["above","with","near","behind","beyond"] },
        { r:"John 1:31", prefix:"And I knew him not: but that he should be made manifest to Israel, therefore am I come", a:"baptizing", suffix:"with water.", d:["preaching","teaching","calling","fasting","rejoicing"] },
        { r:"John 1:32", prefix:"And John bare record, saying, I saw the Spirit descending from heaven like a", a:"dove", suffix:", and it abode upon him.", d:["cloud","flame","bird","eagle","lamb"] },
        { r:"John 1:33", prefix:"Upon whom thou shalt see the Spirit descending, and remaining on him, the same is he which baptizeth with the Holy", a:"Ghost", suffix:".", d:["Spirit","fire","water","Word","Name"] },
        { r:"John 1:34", prefix:"And I saw, and bare record that this is the Son of", a:"God", suffix:".", d:["man","David","Israel","Abraham","Moses"] },
        { r:"John 1:35", prefix:"Again the next day after John stood, and two of his", a:"disciples", suffix:";", d:["brethren","servants","followers","sons","children"] },
        { r:"John 1:36", prefix:"And looking upon Jesus as he walked, he saith, Behold the Lamb of", a:"God", suffix:"!", d:["heaven","Israel","the Lord","Christ","Light"] },
        { r:"John 1:37", prefix:"And the two disciples heard him speak, and they followed", a:"Jesus", suffix:".", d:["John","him","after","Peter","Andrew"] },
        { r:"John 1:38", prefix:"Then Jesus turned, and saw them following, and saith unto them, What seek", a:"ye", suffix:"?", d:["thou","they","we","you","these"] },
        { r:"John 1:39", prefix:"He saith unto them, Come and see. They came and saw where he dwelt, and abode with him that day: for it was about the", a:"tenth", suffix:"hour.", d:["sixth","ninth","third","seventh","first"] },
        { r:"John 1:40", prefix:"One of the two which heard John speak, and followed him, was Andrew, Simon Peter's", a:"brother", suffix:".", d:["father","son","friend","wife","sister"] },
        { r:"John 1:41", prefix:"We have found the Messias, which is, being interpreted, the", a:"Christ", suffix:".", d:["King","Prophet","Saviour","Lord","Shepherd"] },
        { r:"John 1:42", prefix:"And he brought him to Jesus. And when Jesus beheld him, he said, Thou art Simon the son of Jona: thou shalt be called Cephas, which is by interpretation, A", a:"stone", suffix:".", d:["rock","disciple","Peter","tower","pillar"] },
        { r:"John 1:43", prefix:"The day following Jesus would go forth into Galilee, and findeth Philip, and saith unto him, Follow", a:"me", suffix:".", d:["him","Jesus","thee","myself","mine"] },
        { r:"John 1:44", prefix:"Now Philip was of Bethsaida, the city of Andrew and", a:"Peter", suffix:".", d:["John","Philip","Nathanael","James","Thomas"] },
        { r:"John 1:45", prefix:"We have found him, of whom Moses in the law, and the prophets, did write, Jesus of Nazareth, the son of", a:"Joseph", suffix:".", d:["David","Mary","God","Jacob","Jesse"] },
        { r:"John 1:46", prefix:"And Nathanael said unto him, Can there any good thing come out of Nazareth? Philip saith unto him, Come and", a:"see", suffix:".", d:["follow","believe","hear","wait","dwell"] },
        { r:"John 1:47", prefix:"Jesus saw Nathanael coming to him, and saith of him, Behold an Israelite indeed, in whom is no", a:"guile", suffix:"!", d:["sin","deceit","doubt","pride","fear"] },
        { r:"John 1:48", prefix:"Nathanael saith unto him, Whence knowest thou me? Jesus answered and said unto him, Before that Philip called thee, when thou wast under the fig tree, I saw", a:"thee", suffix:".", d:["him","me","it","you","thyself"] },
        { r:"John 1:49", prefix:"Nathanael answered and saith unto him, Rabbi, thou art the Son of God; thou art the King of", a:"Israel", suffix:".", d:["the Jews","heaven","men","Judah","Jacob"] },
        { r:"John 1:50", prefix:"Because I said unto thee, I saw thee under the fig tree, believest thou? thou shalt see greater things than", a:"these", suffix:".", d:["this","before","now","those","others"] },
        { r:"John 1:51", prefix:"Verily, verily, I say unto you, Hereafter ye shall see heaven open, and the angels of God ascending and descending upon the Son of", a:"man", suffix:".", d:["God","David","Joseph","Adam","Abraham"] }
      ]
    },
    {
      id:"prayer", name:"The Lord's Prayer", r:"Matthew 6:9-13", subtitle:"After this manner therefore pray ye", tutorial:true,
      blanks:[
        { r:"Matthew 6:9", prefix:"Our", a:"Father", suffix:"which art in heaven, Hallowed be thy name.", d:["Master","Maker","Lord","Shepherd","Judge"] },
        { r:"Matthew 6:9", prefix:"Our Father which art in heaven, Hallowed be thy", a:"name", suffix:".", d:["glory","word","throne","will","kingdom"] },
        { r:"Matthew 6:10", prefix:"Thy", a:"kingdom", suffix:"come. Thy will be done in earth, as it is in heaven.", d:["power","glory","spirit","throne","word"] },
        { r:"Matthew 6:10", prefix:"Thy kingdom come. Thy", a:"will", suffix:"be done in earth, as it is in heaven.", d:["word","law","peace","glory","power"] },
        { r:"Matthew 6:11", prefix:"Give us this day our daily", a:"bread", suffix:".", d:["portion","manna","food","water","wine"] },
        { r:"Matthew 6:12", prefix:"And forgive us our debts, as we forgive our", a:"debtors", suffix:".", d:["enemies","brothers","neighbors","sinners","servants"] },
        { r:"Matthew 6:13", prefix:"And lead us not into temptation, but deliver us from", a:"evil", suffix:":", d:["darkness","sin","trouble","death","famine"] },
        { r:"Matthew 6:13", prefix:"For thine is the kingdom, and the power, and the", a:"glory", suffix:", for ever. Amen.", d:["honor","praise","might","throne","wisdom"] }
      ]
    }
  ];
  function chapter(id){
    let i = 0;
    for(; i < chapters.length; i++) if(chapters[i].id === id) return chapters[i];
    return chapters[0];
  }
  function shuffle(list){
    const a = list.slice();
    let i = a.length;
    while(i > 1){
      const j = Math.floor(Math.random() * i);
      i--;
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function options(blank){
    if(!blank) return [];
    /* Six tablets per blank (decision 2026-11-03): the answer and five decoys. A three-decoy blank (NKJV, N1) still shows four. */
    return shuffle([blank.a].concat((blank.d || []).slice(0, 5)));
  }
  /* A Hold is a finished chapter with at least one lamp still lit. A miss
     spends a lamp; it no longer breaks the Hold on its own. */
  function held(run){
    if(!run) return false;
    /* P3: an Endless run that finished its first reading is Held, however it ends. */
    if(run.tabletEndlessHeld) return true;
    const total = run.tabletTotal || 0;
    const isFinished = total > 0 && run.tabletIdx >= total;
    const lampsLit = (run.tabletLives || 1) - (run.tabletMiss || 0);
    return isFinished && lampsLit >= 1;
  }
  /* P1: the library picks the mode and the run keeps it. Road runs and the tutorial are always a Hold. */
  const MODES = ["hold", "judgment", "endless"];
  function modeOf(save, tutorial, fromRoad){
    if(tutorial || fromRoad) return "hold";
    const saved = save && save.set && save.set.tabletMode;
    return MODES.indexOf(saved) >= 0 ? saved : "hold";
  }
  function editionKey(id){
    const ed = (typeof Edition !== "undefined" && Edition.getEdition) ? Edition.getEdition() : "kjv";
    return (ed === "nkjv") ? ("nkjv~" + id) : id;
  }
  function recordOf(save, id){
    const pack = (save && save.tablets) || {};
    const key = editionKey(id);
    return pack[key] || { best:0, held:false };
  }
  function missedBlanks(save, id){
    const ch = chapter(id);
    const raw = recordOf(save, id).missed;
    if(!ch || ch.id !== id || !Array.isArray(ch.blanks) || !Array.isArray(raw)) return [];
    const seen = {};
    const out = [];
    raw.forEach(function(i){
      if(typeof i === "number" && Number.isInteger(i) && i >= 0 && i < ch.blanks.length){
        const v = i || 0;
        if(!seen[v]){ seen[v] = true; out.push(v); }
      }
    });
    return out.sort(function(a, b){ return a - b; });
  }
  function missedCount(save, id){
    return missedBlanks(save, id).length;
  }
  function clampLevel(n){
    n = n|0;
    if(n < 1) return 1;
    if(n > 3) return 3;
    return n;
  }
  /* A chapter lives at one pace. The clock and the graduation ladder both
     read the chapter, not a replay level — II and III are other chapters. */
  function paceOf(ch){
    if(!ch || ch.tutorial) return 1;
    return clampLevel(ch.pace || 1);
  }
  function heldCountAtPace(save, pace){
    if(typeof save === "number" && (typeof pace === "object" || !pace)){
      const t = save; save = pace; pace = t;
    }
    let n = 0;
    chapters.forEach(function(ch){
      if(ch.tutorial || paceOf(ch) !== pace) return;
      if(recordOf(save, ch.id).held) n++;
    });
    return n;
  }
  function paceGateOpen(pace, save){
    if(typeof pace === "object" && (typeof save === "number" || typeof save === "undefined")){
      const t = pace; pace = save; save = t;
    }
    if(!pace || pace <= 1) return true;
    return heldCountAtPace(save, pace - 1) >= HOLDS_TO_OPEN;
  }
  function paceGateLabel(pace){
    return pace >= 3 ? "Hold 3 at Pace II to open" : "Hold 3 at Pace I to open";
  }
  /* S1: a blank's sand is the chosen speed's base seconds; an unknown id reads 1.0x. */
  function clockS(speedId){
    return Tablets.rules.speed(speedId).base;
  }
  function levelName(level){
    return LEVEL_NAME[clampLevel(level) - 1] || "I";
  }
  function unlocked(id, save){
    if(id === "prayer") return true;
    if(id === "psalm23") return true;
    if(id === "psalm91") return !!recordOf(save, "psalm23").held;
    if(id === "john1") return !!recordOf(save, "psalm91").held;
    const ch = chapter(id);
    if(!ch || ch.id !== id) return false;
    if(ch.tutorial) return true;
    if(ch.hall){
      /* Hall chapters climb the pace ladder: II needs 3 pace-I Holds. */
      if(!paceGateOpen(paceOf(ch), save)) return false;
      return !!recordOf(save, "john1").held;
    }
    /* Road chapters keep their site as the gate — a tablet stop must always
       be playable when the pilgrim walks onto it. */
    if(!ch.after) return false;
    if(recordOf(save, id).held) return true;
    const pilgrim = save && save.pilgrim;
    if(typeof Pilgrimage !== "undefined" && Pilgrimage.isCleared && Pilgrimage.isCleared(pilgrim, ch.after)) return true;
    if(typeof Pilgrimage !== "undefined" && Pilgrimage.currentSite){
      const cur = Pilgrimage.currentSite(pilgrim);
      if(cur && cur.id === id) return true;
    }
    return false;
  }
  function unlockLabel(id, save){
    if(id === "psalm91") return "Hold Psalm 23 to open";
    if(id === "john1") return "Hold Psalm 91 to open";
    const ch = chapter(id);
    if(!ch || ch.id !== id) return "Open";
    if(ch.tutorial) return "Open";
    if(ch.after) return "Clear " + (ch.afterName || ch.after) + " to open";
    if(ch.hall && save && !recordOf(save, "john1").held) return "Hold John 1 to open";
    return paceGateLabel(paceOf(ch));
  }
  /* A run always starts at the chapter's own pace; the ladder is across
     chapters, so there is no per-chapter replay level to pick. */
  function pickLevel(id){
    return paceOf(chapter(id));
  }
  function playableList(){
    const out = [];
    [1, 2, 3].forEach(function(p){
      chapters.forEach(function(ch){
        if(ch.tutorial) return;
        if(paceOf(ch) === p) out.push(ch);
      });
    });
    return out;
  }
  function nextPlayable(id, save){
    const list = playableList();
    let seen = false;
    let i = 0;
    for(; i < list.length; i++){
      if(list[i].id === id){ seen = true; continue; }
      if(seen && unlocked(list[i].id, save)) return list[i];
    }
    return null;
  }
  function holdKick(id, save){
    if(id === "psalm23") return "Pace I held. Psalm 91 is open.";
    if(id === "psalm91") return "Pace I held. John 1 is open.";
    if(id === "john1") return "Pace I held. The Hall is open.";
    const ch = chapter(id);
    const pace = paceOf(ch);
    if(pace === 1) return paceGateOpen(2, save) ? "Pace II is open." : "Pace I held. Pace II opens after 3 Holds.";
    if(pace === 2) return paceGateOpen(3, save) ? "Pace III is open." : "Pace II held. Pace III opens after 3 Holds.";
    return "The manuscript held";
  }
  /* Scribe-library backdrop for the play screen. One attempt, on first
     entry: skipped under Data Saver, preloaded off the render path, and
     only revealed once decoded so the gradient never shows a half-loaded image. */
  var BACKDROP_DIR = "assets/tablets/library-bg-";
  var backdropStarted = false;
  function ensureBackdrop(){
    if(backdropStarted) return;
    backdropStarted = true;
    try{
      var conn = typeof navigator !== "undefined" && navigator.connection;
      if(conn && conn.saveData) return;
      var view = document.getElementById("v-tablets");
      var stage = view && view.querySelector(".tablets-bg");
      if(!view || !stage) return;
      var wide = typeof matchMedia === "function" && matchMedia("(min-width: 700px)").matches;
      var src = BACKDROP_DIR + (wide ? "1400" : "800") + ".webp";
      var img = new Image();
      img.onload = function(){
        stage.style.backgroundImage = "url('" + src + "')";
        view.classList.add("has-library-bg");
      };
      img.src = src;
    }catch(e){}
  }
  return {
    BLANK_S: BLANK_S,
    HOLDS_TO_OPEN: HOLDS_TO_OPEN,
    chapters: chapters,
    canon: [],
    hall: [],
    more: [],
    chapter: chapter,
    options: options,
    held: held,
    modeOf: modeOf,
    unlocked: unlocked,
    unlockLabel: unlockLabel,
    recordOf: recordOf,
    missedBlanks: missedBlanks,
    missedCount: missedCount,
    editionKey: editionKey,
    paceOf: paceOf,
    heldCountAtPace: heldCountAtPace,
    paceGateOpen: paceGateOpen,
    paceGateLabel: paceGateLabel,
    clampLevel: clampLevel,
    clockS: clockS,
    levelName: levelName,
    pickLevel: pickLevel,
    nextPlayable: nextPlayable,
    holdKick: holdKick,
    ensureBackdrop: ensureBackdrop
  };
})();
Tablets.applyShared = function(data){
  if(!data || !data.chapters) return false;
  Tablets.chapters.length = 0;
  data.chapters.forEach(function(ch){ Tablets.chapters.push(ch); });
  function fill(list, ids){
    if(!list) return;
    list.length = 0;
    (ids || []).forEach(function(id){
      var ch = Tablets.chapter(id);
      if(ch) list.push(ch);
    });
  }
  fill(Tablets.canon, data.canonIds);
  fill(Tablets.hall, data.hallIds);
  fill(Tablets.more, data.moreIds);
  if(typeof data.blankS === "number") Tablets.BLANK_S = data.blankS;
  if(typeof data.holdsToOpen === "number") Tablets.HOLDS_TO_OPEN = data.holdsToOpen;
  return true;
};
/* Arcade rules, ported from the Sacred Word Tablets prototype. Numbers only:
   no copy, no DOM. Progress runs from 0 (fresh sand) to 1 (sand gone). Not
   wired into the run yet; later phases read from here. */
Tablets.rules = (function(){
  const GRADES = [
    { id:"divine", upTo:0.3, mult:1.5, fill:28 },
    { id:"sacred", upTo:0.65, mult:1.2, fill:20 },
    { id:"carved", upTo:0.82, mult:1, fill:14 },
    { id:"clutch", upTo:1, mult:1.75, fill:35 }
  ];
  const MILESTONES = [
    { streak:10, bonus:500, sec:6.5 },
    { streak:25, bonus:1500, sec:8 }
  ];
  const LATE_MILESTONE = { from:50, every:25, bonus:3500, sec:10 };
  const COMBO_STEP = 0.5, COMBO_CAP = 5;
  const BASE_POINTS = 100, TYPED_BONUS = 50, TYPED_FILL = 8, ROUND_TO = 5;
  const SURGE_MULT = 2, GOLDEN_MULT = 2, GLORY_MULT = 1.5;
  const RAMP_PER_BLANK = 0.014, RAMP_PER_STREAK = 0.011, RAMP_CAP = 0.3;
  const GOLDEN_PACE = 0.9, MIN_BLANK_S = 1.55;
  const PUSHBACK = 0.45, PUSHBACK_FLOOR = 0.12;
  const CHARGE_MAX = 3, WINNOW_EVERY = 5, ILLUM_EVERY = 10, SELAH_EVERY = 15;
  /* S1: the six speeds a player picks (the reference's speed tiers): base seconds per blank and the Favor multiplier. */
  const SPEEDS = [
    { id:"meditative", label:"0.5×", base:11.5, mult:0.75 },
    { id:"slow",       label:"0.75×", base:8.8, mult:0.9 },
    { id:"normal",     label:"1.0×", base:6.5, mult:1 },
    { id:"fast",       label:"1.5×", base:4.5, mult:1.35 },
    { id:"inferno",    label:"2.0×", base:3.2, mult:1.75 },
    { id:"seraphim",   label:"3.0×", base:2.3, mult:2.5 }
  ];
  function speed(id){
    for(let i = 0; i < SPEEDS.length; i++) if(SPEEDS[i].id === id) return SPEEDS[i];
    return SPEEDS[2];
  }

  function clamp01(n){ return Math.max(0, Math.min(1, n)); }
  function progressOf(left, max){
    if(!(max > 0)) return 1;
    return clamp01(1 - left / max);
  }
  function grade(progress){
    const p = clamp01(progress);
    for(let i = 0; i < GRADES.length; i++){
      if(p <= GRADES[i].upTo) return GRADES[i];
    }
    return GRADES[GRADES.length - 1];
  }
  function milestone(streak){
    for(let i = 0; i < MILESTONES.length; i++){
      if(MILESTONES[i].streak === streak) return MILESTONES[i];
    }
    const isLate = streak >= LATE_MILESTONE.from && streak % LATE_MILESTONE.every === 0;
    if(!isLate) return null;
    return { streak:streak, bonus:LATE_MILESTONE.bonus, sec:LATE_MILESTONE.sec };
  }
  /* The streak combo multiplies every carve; the tier names are only a label.
     Exported so the HUD shows the multiplier that is really paid. */
  function comboOf(streak){
    return Math.min(1 + Math.floor(Math.max(0, streak) / 2) * COMBO_STEP, COMBO_CAP);
  }
  function gradeOf(id){
    for(let i = 0; i < GRADES.length; i++) if(GRADES[i].id === id) return GRADES[i];
    return null;
  }
  function carve(input){
    const streak = (input.streak || 0) + 1;
    const combo = comboOf(streak);
    /* O4: a power may name the grade it carves at. */
    const g = (input.grade ? gradeOf(input.grade) : null) || grade(input.progress);
    const reached = milestone(streak);
    const skill = !!(input.typed || input.drag);
    const mult = combo * g.mult
      * (input.surge ? SURGE_MULT : 1)
      * (input.golden ? GOLDEN_MULT : 1)
      * (input.glory ? GLORY_MULT : 1)
      * (input.paceMult || 1);
    const raw = BASE_POINTS * mult + (skill ? TYPED_BONUS : 0) + (reached ? reached.bonus : 0);
    return {
      points: Math.round(raw / ROUND_TO) * ROUND_TO,
      streak: streak,
      grade: g.id,
      fill: g.fill + (skill ? TYPED_FILL : 0),
      milestone: reached
    };
  }
  function blankSeconds(base, blankIdx, streak, golden){
    const ramp = Math.min(RAMP_CAP, blankIdx * RAMP_PER_BLANK + streak * RAMP_PER_STREAK);
    return Math.max(MIN_BLANK_S, base * (1 - ramp) * (golden ? GOLDEN_PACE : 1));
  }
  /* P2: Judgment starts with one lamp; the other modes keep three. */
  const LAMPS = 3;
  function lampsFor(mode){
    return mode === "judgment" ? 1 : LAMPS;
  }
  /* O3: Winnow banishes min(3, decoys - 1), so it never clears the tray. */
  function winnowCount(decoys){
    return Math.max(0, Math.min(3, (decoys | 0) - 1));
  }
  /* A miss spends a lamp and pushes the sand back; judgment allows none. */
  function miss(lit, judgment, progress){
    const next = Math.max(0, lit - 1);
    if(judgment || next <= 0) return { lit:0, ended:true, progress:progress };
    return { lit:next, ended:false, progress:Math.max(PUSHBACK_FLOOR, progress - PUSHBACK) };
  }
  /* Counts misses rather than seals, so it holds for any number of lamps. */
  function rank(carved, total, misses, lit){
    if(total <= 0) return "C";
    if(carved < total) return carved / total >= 0.75 ? "B" : "C";
    if(lit < 1) return "B";
    if(misses === 0) return "S+";
    if(misses === 1) return "S";
    return "A";
  }
  /* D2: Winnow and Illuminate come back on streaks — Winnow every 5,
     Illuminate on every 10 and on a milestone — and never above the cap. */
  function recharge(charges, streak, reachedMilestone){
    const next = { winnow:charges.winnow || 0, illuminate:charges.illuminate || 0 };
    if(typeof charges.selah === "number") next.selah = charges.selah;
    const gained = [];
    if(streak > 0 && streak % WINNOW_EVERY === 0 && next.winnow < CHARGE_MAX){
      next.winnow++;
      gained.push("winnow");
    }
    const illumUp = !!reachedMilestone || (streak > 0 && streak % ILLUM_EVERY === 0);
    if(illumUp && next.illuminate < CHARGE_MAX){
      next.illuminate++;
      gained.push("illuminate");
    }
    if(typeof next.selah === "number" && streak > 0 && streak % SELAH_EVERY === 0 && next.selah < CHARGE_MAX){
      next.selah++;
      gained.push("selah");
    }
    return { charges:next, gained:gained };
  }
  return {
    GRADES: GRADES,
    SPEEDS: SPEEDS,
    speed: speed,
    comboOf: comboOf,
    progressOf: progressOf,
    grade: grade,
    milestone: milestone,
    carve: carve,
    blankSeconds: blankSeconds,
    lampsFor: lampsFor,
    winnowCount: winnowCount,
    miss: miss,
    rank: rank,
    recharge: recharge
  };
})();
if(typeof module !== "undefined") module.exports = { Tablets: Tablets };
