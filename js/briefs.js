/* ==================================================================
   BRIEFS — profile, menu, briefs, pilgrimage wiring, tutorial, intro.

   Split out of game.js along its natural seams. Classic script:
   defines globals only, and references game.js bindings at RUNTIME
   exclusively (enforced by engine-modules.test.js).
   ================================================================== */

/* ------------------------- CHARACTERS / PROFILE ------------------------- */
function playerDisplayName(){
  const n = (SAVE.set.playerName || "").trim();
  return n || "Pilgrim";
}
function activeCharacter(){
  if(typeof Characters === "undefined") return null;
  return Characters.resolve(SAVE.set.scholarId || SAVE.set.character, SAVE.pilgrim);
}
function syncTravelerToken(){
  if(typeof Atlas === "undefined" || !Atlas.setTraveler) return;
  const spec = (typeof Characters !== "undefined" && Characters.walkerSpec)
    ? Characters.walkerSpec(SAVE.set.scholarId || SAVE.set.character, SAVE.pilgrim)
    : null;
  Atlas.setTraveler(spec);
}
function profileReady(){
  return !!(SAVE.set.profileDone && (SAVE.set.playerName || "").trim().length >= 2);
}
function openProfileSetup(force){
  const el = $("character-pick");
  if(!el) return;
  if(!force && profileReady()) return;
  el.dataset.mode = "setup";
  renderProfileSetup();
  el.classList.add("on");
}
function openSkinPicker(){
  const el = $("character-pick");
  if(!el) return;
  el.dataset.mode = "skins";
  renderSkinPicker();
  el.classList.add("on");
}
function closeCharacterPicker(){
  const el = $("character-pick");
  if(el) el.classList.remove("on");
}
function renderProfileSetup(){
  const title = $("char-title");
  const sub = $("char-sub");
  const host = $("char-grid");
  const nameRow = $("char-name-row");
  const confirm = $("char-confirm");
  if(title) title.textContent = "Who are you on the road?";
  if(sub) sub.textContent = "Choose a scholar, then give them your name. They walk the map.";
  if(nameRow) nameRow.classList.remove("gone");
  if(confirm){ confirm.classList.remove("gone"); confirm.disabled = true; confirm.textContent = "Enter the hall"; }
  const nameInput = $("char-name");
  if(nameInput){
    nameInput.value = SAVE.set.playerName || "";
    nameInput.oninput = ()=>{ syncProfileConfirm(); };
  }
  if(!host || typeof Characters === "undefined") return;
  const cur = SAVE.set.scholarId || Characters.defaultScholarId();
  host.innerHTML = Characters.scholars().map(ch => {
    const sel = ch.id === cur;
    return '<button type="button" class="char-card'+(sel?" sel":"")+'" data-scholar="'+esc(ch.id)+'">'+
      '<img class="char-portrait" src="'+esc(ch.portrait)+'" alt="" width="96" height="96" loading="lazy">'+
      '<b>'+esc(ch.short)+'</b>'+
      '<em class="char-nat">'+esc(ch.nationality)+'</em>'+
      '<span>'+esc(ch.blurb)+'</span>'+
      '</button>';
  }).join("");
  host.querySelectorAll("[data-scholar]").forEach(b=>{
    b.addEventListener("click", ()=>{
      SAVE.set.scholarId = b.dataset.scholar;
      SAVE.set.character = b.dataset.scholar;
      host.querySelectorAll(".char-card").forEach(x=>x.classList.toggle("sel", x===b));
      Snd.ui();
      syncTravelerToken();
      updatePlayerCard();
      syncProfileConfirm();
    });
  });
  if(confirm){
    confirm.onclick = ()=>{
      const name = (nameInput && nameInput.value || "").trim();
      if(name.length < 2){ toast("Choose a name of at least two letters"); return; }
      commitProfile(name, SAVE.set.scholarId || Characters.defaultScholarId());
    };
  }
  syncProfileConfirm();
  bindProfileGoogle($("char-google"), nameInput);
}
function bindProfileGoogle(btn, nameInput){
  if(!btn) return;
  const already = typeof Cloud !== "undefined" && Cloud.isSignedIn && Cloud.isSignedIn();
  btn.hidden = already;
  if(btn._bound) return;
  btn._bound = true;
  btn.addEventListener("click", function(){
    if(typeof Snd!=="undefined" && Snd.ui) Snd.ui();
    const name = (nameInput && nameInput.value || "").trim();
    if(name.length >= 2){
      SAVE.set.playerName = name.slice(0, 32);
      SAVE.set.scholarId = SAVE.set.scholarId || (typeof Characters !== "undefined" && Characters.defaultScholarId());
      SAVE.set.character = SAVE.set.scholarId;
      persist();
    }
    if(typeof Cloud==="undefined" || !Cloud.signInWithGoogle){
      if(typeof toast==="function") toast("Cloud is not available");
      return;
    }
    btn.disabled = true;
    const run = function(){ return Cloud.signInWithGoogle(); };
    const done = function(res){
      if(!res || !res.ok) btn.disabled = false;
      if(typeof toast==="function"){
        const reason = res && res.ok ? (res.reason || "google-redirect") : (res && res.reason);
        toast(Cloud.authNotice ? Cloud.authNotice(reason) : "Continue in the Google window.");
      }
    };
    const p = Cloud.whenReady ? Cloud.whenReady() : Promise.resolve();
    p.then(run).then(done).catch(function(){ done({ ok:false, reason:"unavailable" }); });
  });
}
function syncProfileConfirm(){
  const confirm = $("char-confirm");
  const nameInput = $("char-name");
  if(!confirm) return;
  const name = (nameInput && nameInput.value || "").trim();
  const scholar = SAVE.set.scholarId || (typeof Characters !== "undefined" && Characters.defaultScholarId());
  confirm.disabled = name.length < 2 || !scholar;
}
function commitProfile(name, scholarId){
  SAVE.set.playerName = name.slice(0, 32);
  SAVE.set.scholarId = scholarId;
  SAVE.set.character = scholarId;
  SAVE.set.profileDone = true;
  SAVE.set.characterDone = true;
  persist();
  Snd.level();
  syncTravelerToken();
  updatePlayerCard();
  closeCharacterPicker();
  if(typeof Cloud!=="undefined" && Cloud.configured() && Cloud.isSignedIn()){
    Cloud.setDisplayName(SAVE.set.playerName).then(res=>{
      if(res && res.ok) updateCloudChip();
    });
  }
  if(pendingPostTutorialAction){
    const act = pendingPostTutorialAction;
    pendingPostTutorialAction = null;
    runTutorialAction(act);
    return;
  }
  if(currentView === "settings") renderSettings();
  if(currentView === "menu") renderMenu();
  toast(playerDisplayName() + " · " + ((activeCharacter()&&activeCharacter().short)||"Scholar"));
}
function renderSkinPicker(){
  const title = $("char-title");
  const sub = $("char-sub");
  const host = $("char-grid");
  const nameRow = $("char-name-row");
  const confirm = $("char-confirm");
  const charGoogle = $("char-google");
  if(title) title.textContent = "Choose who walks the map";
  if(sub) sub.textContent = "Your scholar is the walker on the road.";
  if(nameRow) nameRow.classList.add("gone");
  if(confirm) confirm.classList.add("gone");
  if(charGoogle) charGoogle.hidden = true;
  if(!host || typeof Characters === "undefined") return;
  const cur = SAVE.set.scholarId || SAVE.set.character || Characters.defaultId();
  host.innerHTML = Characters.scholars().map(ch => {
    const sel = ch.id === cur;
    return '<button type="button" class="char-card'+(sel?" sel":"")+'" data-char="'+esc(ch.id)+'">'+
      '<img class="char-portrait" src="'+esc(ch.portrait)+'" alt="" width="96" height="96" loading="lazy">'+
      '<b>'+esc(ch.short)+'</b>'+
      '<em class="char-nat">'+esc(ch.nationality)+'</em>'+
      '<span>'+esc(ch.blurb)+'</span>'+
      '</button>';
  }).join("");
  host.querySelectorAll("[data-char]").forEach(b=>{
    b.addEventListener("click", ()=>{
      SAVE.set.character = b.dataset.char;
      SAVE.set.scholarId = b.dataset.char;
      persist();
      Snd.ui();
      syncTravelerToken();
      updatePlayerCard();
      closeCharacterPicker();
      if(currentView === "settings") renderSettings();
      if(currentView === "menu") renderMenu();
      toast("Avatar · " + ((activeCharacter()&&activeCharacter().short)||"Scholar"));
    });
  });
}
/* Back-compat name used by older call sites */
function openCharacterPicker(force){
  if(force && profileReady()) openSkinPicker();
  else openProfileSetup(force);
}


/* ------------------------- AUTH GATE ------------------------- */
function holdForSignIn(){
  if(typeof Cloud==="undefined") return false;
  if(typeof Cloud.sessionRequired==="function"){
    return !!Cloud.sessionRequired() && !(Cloud.isSignedIn && Cloud.isSignedIn());
  }
  return !!(Cloud.configured && Cloud.configured() && Cloud.isSignedIn && !Cloud.isSignedIn());
}
function openWithoutSession(view){
  return view==="intro" || view==="boot" || view==="signin";
}
function setSignInStatus(msg){
  const el = $("signin-status");
  if(el) el.textContent = msg || "";
}
function paintSignIn(){
  const google = $("signin-google");
  const send = $("signin-send");
  const verify = $("signin-verify");
  const offline = typeof navigator!=="undefined" && navigator.onLine===false;
  if(google) google.disabled = offline;
  if(send) send.disabled = offline;
  if(verify) verify.disabled = offline;
  if(offline){
    setSignInStatus("You need a network to sign in the first time. A saved session on this device still opens the hall.");
  } else if(!$("signin-status") || !$("signin-status").textContent){
    setSignInStatus("");
  }
}
function bindSignInView(){
  const google = $("signin-google");
  const form = $("signin-email-form");
  const verify = $("signin-verify");
  if(google && !google._bound){
    google._bound = true;
    google.addEventListener("click", function(){
      if(typeof Snd!=="undefined" && Snd.ui) Snd.ui();
      if(typeof Cloud==="undefined" || !Cloud.signInWithGoogle){
        setSignInStatus("Cloud is not available on this build.");
        return;
      }
      google.disabled = true;
      setSignInStatus("Opening Google…");
      const run = function(){ return Cloud.signInWithGoogle(); };
      const done = function(res){
        if(!res || !res.ok) google.disabled = false;
        const reason = res && res.ok ? (res.reason || "google-redirect") : (res && res.reason);
        setSignInStatus(Cloud.authNotice ? Cloud.authNotice(reason) : "Continue in the Google window.");
      };
      (Cloud.whenReady ? Cloud.whenReady() : Promise.resolve()).then(run).then(done).catch(function(){
        done({ ok:false, reason:"unavailable" });
      });
    });
  }
  if(form && !form._bound){
    form._bound = true;
    form.addEventListener("submit", function(e){
      if(e && e.preventDefault) e.preventDefault();
      const email = ($("signin-email") && $("signin-email").value || "").trim();
      const send = $("signin-send");
      if(!email){ setSignInStatus("Enter an email address"); return; }
      if(typeof Cloud==="undefined" || !Cloud.signInWithEmail){
        setSignInStatus("Cloud is not available on this build.");
        return;
      }
      if(send) send.disabled = true;
      const done = function(res){
        const holdsResend = !!res && (res.ok || res.reason === "rate-limited" || res.reason === "cooldown");
        if(send && holdsResend && typeof holdButton === "function") holdButton(send, Cloud.OTP_COOLDOWN_MS || 60000);
        else if(send) send.disabled = false;
        const reason = res && res.ok ? "sent" : (res && res.reason);
        setSignInStatus(Cloud.authNotice ? Cloud.authNotice(reason) : "Check your email for the 6-digit code.");
      };
      const run = function(){ return Cloud.signInWithEmail(email); };
      (Cloud.whenReady ? Cloud.whenReady() : Promise.resolve()).then(run).then(done).catch(function(){
        done({ ok:false, reason:"unavailable" });
      });
    });
  }
  if(verify && !verify._bound){
    verify._bound = true;
    verify.addEventListener("click", function(){
      if(typeof Snd!=="undefined" && Snd.ui) Snd.ui();
      const email = ($("signin-email") && $("signin-email").value || "").trim();
      const token = ($("signin-otp") && $("signin-otp").value || "").trim();
      if(!email){ setSignInStatus("Enter your email address above"); return; }
      if(!token){ setSignInStatus("Enter the 6-digit code from your email"); return; }
      if(typeof Cloud==="undefined" || !Cloud.verifyOtp){
        setSignInStatus("Cloud is not available on this build.");
        return;
      }
      verify.disabled = true;
      Cloud.verifyOtp(email, token).then(function(res){
        verify.disabled = false;
        if(res && res.ok){
          setSignInStatus("Signed in. Opening the hall…");
          if(currentView==="signin" && typeof enterCoffeePath==="function") enterCoffeePath();
        } else {
          setSignInStatus(Cloud.authNotice ? Cloud.authNotice(res && res.reason) : "Invalid code. Try again.");
        }
      }).catch(function(){
        verify.disabled = false;
        setSignInStatus("Could not confirm the code. Try again.");
      });
    });
  }
}

/* ------------------------- MENU ------------------------- */
function paintMenuSignin(){
  const googleBtn = $("menu-google-signin");
  const btn = $("menu-signin");
  const form = $("menu-signin-form");
  const available = typeof Cloud !== "undefined" && Cloud.configured && Cloud.configured();
  const signedIn = !!(available && Cloud.isSignedIn && Cloud.isSignedIn());
  const formOpen = !!(form && !form.hidden);
  if(googleBtn) googleBtn.hidden = !available || signedIn;
  if(btn) btn.hidden = !available || signedIn || formOpen;
  if(form && (!available || signedIn)) form.hidden = true;
}
function sendMenuSignIn(){
  const email = ($("menu-email") && $("menu-email").value || "").trim();
  if(!email){ if(typeof toast==="function") toast("Enter an email address"); return; }
  if(typeof Cloud==="undefined" || !Cloud.signInWithEmail){
    if(typeof toast==="function") toast("Cloud is not available");
    return;
  }
  const send = $("menu-send-link");
  if(send) send.disabled = true;
  const done = function(res){
    const holdsResend = !!res && (res.ok || res.reason === "rate-limited" || res.reason === "cooldown");
    if(send && holdsResend && typeof holdButton === "function") holdButton(send, Cloud.OTP_COOLDOWN_MS || 60000);
    else if(send) send.disabled = false;
    if(typeof toast!=="function") return;
    toast(Cloud.authNotice ? Cloud.authNotice(res && res.ok ? "sent" : (res && res.reason)) : (res && res.ok ? "Check your email for the sign-in link" : "Sign-in failed"));
  };
  const run = function(){ return Cloud.signInWithEmail(email).then(done); };
  if(Cloud.initLazy) Cloud.initLazy().then(run).catch(function(){ done({ ok:false, reason:"unavailable" }); });
  else run().catch(function(){ done({ ok:false, reason:"unavailable" }); });
}
function bindMenuGoogle(googleBtn){
  if(!googleBtn || googleBtn._bound) return;
  googleBtn._bound = true;
  googleBtn.addEventListener("click", function(){
    if(typeof Snd!=="undefined" && Snd.ui) Snd.ui();
    if(typeof Cloud==="undefined" || !Cloud.signInWithGoogle){
      if(typeof toast==="function") toast("Cloud is not available");
      return;
    }
    googleBtn.disabled = true;
    const run = function(){ return Cloud.signInWithGoogle(); };
    const done = function(res){
      if(!res || !res.ok) googleBtn.disabled = false;
      if(typeof toast==="function"){
        const reason = res && res.ok ? (res.reason || "google-redirect") : (res && res.reason);
        toast(Cloud.authNotice ? Cloud.authNotice(reason) : "Continue in the Google window.");
      }
    };
    const p = Cloud.whenReady ? Cloud.whenReady() : Promise.resolve();
    p.then(run).then(done).catch(function(){ done({ ok:false, reason:"unavailable" }); });
  });
}
function bindMenuSignin(){
  bindMenuGoogle($("menu-google-signin"));
  const btn = $("menu-signin");
  const form = $("menu-signin-form");
  if(btn && !btn._bound){
    btn._bound = true;
    btn.addEventListener("click", function(){
      if(typeof Snd!=="undefined" && Snd.ui) Snd.ui();
      if(!form) return;
      form.hidden = false;
      btn.hidden = true;
      const email = $("menu-email");
      if(email && email.focus) email.focus();
    });
  }
  if(form && !form._bound){
    form._bound = true;
    form.hidden = true;
    form.addEventListener("submit", function(e){
      if(e && e.preventDefault) e.preventDefault();
      sendMenuSignIn();
    });
  }
}
function updateCloudChip(){
  const el = $("cloud-chip");
  if(el){
    el.title = "";
    if(typeof Cloud==="undefined" || !Cloud.configured()){
      el.textContent = "Local only"; el.className = "cloud-chip dim";
    } else if(typeof navigator !== "undefined" && navigator.onLine === false){
      el.textContent = "Offline"; el.className = "cloud-chip warn";
    } else if(typeof Cloud.isSyncing === "function" && Cloud.isSyncing()){
      el.textContent = "Syncing…"; el.className = "cloud-chip syncing";
    } else if(typeof Cloud.lastError === "function" && Cloud.lastError()){
      el.textContent = "Sync error"; el.className = "cloud-chip warn";
      el.title = Cloud.lastError();
    } else if(Cloud.isSignedIn()){
      const who = (Cloud.profile() && Cloud.profile().display_name) || "Synced";
      const trust = (typeof Cloud.lastSubmitVia === "function" && Cloud.lastSubmitVia() === "direct") ? " (Honor system)" : "";
      el.textContent = "☁ "+who+trust; el.className = "cloud-chip on";
    } else {
      el.textContent = "Cloud ready"; el.className = "cloud-chip";
    }
  }
  paintMenuSignin();
}
function updateOfflineBanner(){
  const b = $("offline-banner");
  if(!b) return;
  b.classList.toggle("on", !navigator.onLine);
  b.textContent = navigator.onLine ? "" : "You are offline — progress stays on this device until you reconnect.";
}
const MENU_GROUPS = [
  { name: "The Road",    modes: ["pilgrimage"] },
  { name: "The Tablets", modes: ["tablets"] },
  { name: "The Valley",  more: true, modes: ["beat"] },
  { name: "Practice",    more: true, quiet: true, modes: ["practice", "recall", "team"] },
  { name: "Challenges",  more: true, quiet: true, modes: ["blitz", "trial", "endless"] }
];
const MENU_ORDER = ["daily", "pilgrimage", "beat", "tablets", "blitz", "trial", "endless", "practice", "team"];

function renderModeCard(k, due, dailyDone, road){
  const m = MODES[k];
  if(!m || m.hidden) return "";
  let pill = "";
  const curEd = (typeof Edition !== "undefined" && Edition.getEdition) ? Edition.getEdition() : "kjv";
  const activeDaily = (SAVE.dailyByEdition && SAVE.dailyByEdition[curEd]) ? SAVE.dailyByEdition[curEd] : (SAVE.daily || { date: "", score: 0 });
  if(m.incoming) pill = '<span class="pill">Incoming</span>';
  else if(k==="daily") pill = dailyDone
    ? '<span class="pill done">Done · '+fmt(activeDaily.score)+'</span>'
    : '<span class="pill">Today</span>';
  else if(k==="practice" && due) pill = '<span class="pill due">'+fmt(due)+' due</span>';
  else if(k==="pilgrimage") pill = road.complete
    ? '<span class="pill done">Road walked</span>'
    : '<span class="pill">'+road.cleared+' / '+road.total+'</span>';
  else if(SAVE.best[k]) pill = '<span class="pill">Best '+fmt(SAVE.best[k])+'</span>';
  const cls = m.incoming ? "mode incoming" : "mode";
  return '<button class="'+cls+'" data-mode="'+k+'"'+(m.incoming?' aria-disabled="true"':'')+'>'+pill+'<b>'+esc(m.name)+'</b><p>'+esc(m.desc)+'</p>'+
    '<span class="tagline">'+esc(m.incoming ? "Incoming" : m.tagline)+'</span></button>';
}

/* The Daily leads the hall: a smaller, animated, highlighted button that
   sits above every other mode, with the Daily Board beside it. It carries
   the day's state — the streak earned so far, and whether the score
   already stands. */
function renderDailyHero(dailyDone){
  const ds = SAVE.dailyStreak || {};
  const streak = ds.count || 0;
  return '<div class="daily-hero-row">' +
    '<div class="daily-hero-wrap">' +
    '<button class="daily-hero' + (dailyDone ? ' recorded' : '') + '" data-mode="daily" type="button" ' +
    'aria-label="Daily Trial' + (dailyDone ? " — today's score stands" : " — one recorded run a day") + '">' +
    '<span class="dh-ring" aria-hidden="true"></span>' +
    '<span class="dh-kick">One shot a day · 20 verses</span>' +
    '<b>Daily Trial</b>' +
    '<span class="dh-meta">' +
    (dailyDone
      ? 'Today\u2019s score stands · <i class="dh-score">' + fmt(SAVE.daily.score) + '</i>'
      : 'The reading is open') +
    (streak > 0 ? ' · <i class="dh-streak">' + streak + '-day streak</i>' : '') +
    '</span></button></div>' +
    '<button class="daily-board-btn" id="daily-board-btn" type="button" ' +
    'aria-label="Open the Daily leaderboard">' +
    '<b>Daily Board</b><span>Who walked today</span></button>' +
    '</div>';
}

function renderMenuRoad(road){
  const prog = $("menu-road-progress");
  if(!prog) return;
  const pass = (typeof Pilgrimage !== "undefined" && Pilgrimage.spiralPass)
    ? Pilgrimage.spiralPass(SAVE.pilgrim) : 1;
  const std = (pass > 1 && typeof Pilgrimage.passStandard === "function")
    ? Pilgrimage.passStandard(pass) : null;
  const next = road.current ? road.current.name : "Ur";
  if(std){
    prog.textContent = std.title + " · " + (road.complete
      ? "Ur to Patmos again"
      : (road.cleared+" of "+road.total+" · next: "+next));
  } else {
    prog.textContent = road.complete
      ? "Road complete · Ur to Patmos"
      : (road.cleared+" of "+road.total+" sites · next: "+next);
  }
}
function renderMenuReview(due){
  const reviewBtn = $("menu-review-due");
  const reviewBar = $("menu-review-bar");
  if(!reviewBtn) return;
  if(due > 0){
    if(reviewBar) reviewBar.style.display = "";
    reviewBtn.style.display = "";
    reviewBtn.textContent = "Review " + due + " due";
    reviewBtn.onclick = ()=>{ Snd.unlock(); startRun("practice", SAVE.set.diff); };
  } else {
    if(reviewBar) reviewBar.style.display = "none";
    reviewBtn.style.display = "none";
  }
}
function renderMenuGroups(due, dailyDone, road){
  const rendered = new Set(["daily"]);
  function groupHtml(g){
    const visibleModes = g.modes.filter(k => MODES[k] && !MODES[k].hidden);
    if(!visibleModes.length) return "";
    visibleModes.forEach(k => rendered.add(k));
    const cards = '<div class="mode-group-cards">' +
      visibleModes.map(k => renderModeCard(k, due, dailyDone, road)).join("") +
      '</div>';
    const cls = "mode-group" + (g.quiet ? " quiet" : "");
    return '<div class="'+cls+'">' +
      '<div class="mode-group-head">' + esc(g.name) + '</div>' + cards + '</div>';
  }
  let groupsHtml = renderDailyHero(dailyDone);
  /* Only the Road and the Tablets stand open; everything else folds
     into the More drawer below. */
  groupsHtml += MENU_GROUPS.filter(g => !g.more).map(groupHtml).join("");
  groupsHtml += '<div class="more-wrap">' +
    '<button class="more-toggle" id="more-toggle" type="button" aria-expanded="false" aria-controls="more-modes">' +
    'More <i class="more-caret" aria-hidden="true">▾</i></button>' +
    '<div class="more-modes" id="more-modes" hidden>' +
    MENU_GROUPS.filter(g => g.more).map(groupHtml).join("") +
    '</div></div>';

  const orphans = Object.keys(MODES).filter(k => !rendered.has(k) && !MODES[k].hidden);
  if(orphans.length){
    groupsHtml += '<div class="mode-group"><div class="mode-group-cards">' +
      orphans.map(k => renderModeCard(k, due, dailyDone, road)).join("") +
      '</div></div>';
  }
  $("modes").innerHTML = groupsHtml;
  $("modes").querySelectorAll("[data-mode]").forEach(b=>{
    b.addEventListener("click",()=>{
      if(MODES[b.dataset.mode].incoming){
        Snd.lock();
        toast(MODES[b.dataset.mode].name+" is incoming.");
        return;
      }
      Snd.unlock(); Snd.ui();
      if(MODES[b.dataset.mode].atlas) go("atlas"); else openBrief(b.dataset.mode);
    });
  });
}
function renderMenu(){
  const today = todayKey();
  const menuEd = (typeof Edition !== "undefined" && Edition.getEdition) ? Edition.getEdition() : "kjv";
  const menuDaily = (SAVE.dailyByEdition && SAVE.dailyByEdition[menuEd]) ? SAVE.dailyByEdition[menuEd] : (SAVE.daily || { date: "", score: 0 });
  const dailyDone = menuDaily.date === today;
  const due = dueToday();
  const road = pilgrimOverview();
  updateCloudChip();
  updateOfflineBanner();
  renderMenuRoad(road);
  renderMenuReview(due);
  renderMenuGroups(due, dailyDone, road);
  if(typeof refreshMessagesBadge === "function") refreshMessagesBadge();
  bindStartOver();
  const moreToggle = $("more-toggle"), moreModes = $("more-modes");
  if(moreToggle && moreModes){
    moreToggle.addEventListener("click", ()=>{
      const open = moreModes.hidden;
      moreModes.hidden = !open;
      moreToggle.classList.toggle("open", open);
      moreToggle.setAttribute("aria-expanded", String(open));
      Snd.ui();
    });
  }
  const boardBtn = $("daily-board-btn");
  if(boardBtn){
    boardBtn.addEventListener("click", ()=>{
      Snd.ui();
      if(typeof openRecordsTab === "function") openRecordsTab("daily");
    });
  }
  /* A word from the hall: unseen announcements slide in from the left. */
  if(typeof Messages !== "undefined" && Messages.show) Messages.show();
  const done = SAVE.seals.length, tot = SEALS.length;
  $("menu-hint").textContent = SAVE.runs
    ? fmt(SAVE.runs)+" runs · "+fmt(SAVE.life.correct)+" verses kept · "+done+"/"+tot+" seals"
      + (due ? " · "+fmt(due)+" due for review" : " · nothing due")
    : VERSES.length+" verses · all 66 books · " + ((typeof translationName === "function") ? translationName() : "King James Version");
  if(typeof mountPlayerReviewsPanel === "function") mountPlayerReviewsPanel("menu-player-reviews");
}

/* ------------------------- BRIEF ------------------------- */
let briefMode = "trial";
const tabletsLibFilter = { q:"", testament:"all", status:"all" };
const TABLET_NT_BOOKS = /^(matthew|mark|luke|john|acts|romans|corinthians|galatians|ephesians|philippians|colossians|thessalonians|timothy|titus|philemon|hebrews|james|peter|jude|revelation)/i;
function tabletsChapterTestament(ch){
  if(!ch) return "ot";
  if(ch.testament === "ot" || ch.testament === "nt") return ch.testament;
  return TABLET_NT_BOOKS.test(ch.id || ch.name || ch.r || "") ? "nt" : "ot";
}
function tabletsHoldProgress(){
  let held = 0, total = 0;
  if(typeof Tablets === "undefined" || !Tablets.chapters) return { held: 0, total: 0 };
  Tablets.chapters.forEach(function(ch){
    if(ch.tutorial) return;
    total++;
    if(Tablets.recordOf(SAVE, ch.id).held) held++;
  });
  return { held: held, total: total };
}
function tabletsContinueTarget(){
  if(typeof Tablets === "undefined" || !Tablets.chapters) return null;
  const open = function(ch){
    return !ch.tutorial && Tablets.unlocked(ch.id, SAVE) && !Tablets.recordOf(SAVE, ch.id).held;
  };
  for(let pace = 1; pace <= 3; pace++){
    const hit = Tablets.chapters.filter(function(ch){
      return open(ch) && (Tablets.paceOf ? Tablets.paceOf(ch) : (ch.pace || 1)) === pace;
    })[0];
    if(hit) return hit;
  }
  return null;
}
function tabletsChapterStatus(ch){
  if(typeof Tablets === "undefined" || !Tablets.unlocked(ch.id, SAVE)) return "locked";
  return Tablets.recordOf(SAVE, ch.id).held ? "held" : "open";
}
function tabletsChapterMatches(ch){
  const q = tabletsLibFilter.q.trim().toLowerCase();
  const plain = !q && tabletsLibFilter.testament === "all" && tabletsLibFilter.status === "all";
  if(plain) return true;
  if(!ch || ch.tutorial) return false;
  if(q && (ch.name + " " + (ch.subtitle || "") + " " + (ch.r || "")).toLowerCase().indexOf(q) < 0) return false;
  if(tabletsLibFilter.testament !== "all" && tabletsChapterTestament(ch) !== tabletsLibFilter.testament) return false;
  return tabletsLibFilter.status === "all" || tabletsChapterStatus(ch) === tabletsLibFilter.status;
}
function tabletsMissedOf(ch){
  if(!ch || ch.tutorial || typeof Tablets === "undefined" || typeof Tablets.missedCount !== "function" || !Tablets.unlocked(ch.id, SAVE)) return 0;
  return Tablets.missedCount(SAVE, ch.id);
}
function tabletsBriefChapter(ch){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tablets-ch-btn";
  b.dataset.chapter = ch.id;
  const name = document.createElement("b");
  name.textContent = ch.name;
  const sub = document.createElement("span");
  b.appendChild(name);
  b.appendChild(sub);
  if(ch.tutorial){
    b.dataset.tutorial = "1";
    sub.textContent = "Slow sand · learn the Hold";
    return b;
  }
  const locked = !Tablets.unlocked(ch.id, SAVE);
  const rec = Tablets.recordOf(SAVE, ch.id);
  sub.textContent = locked
    ? (Tablets.unlockLabel ? Tablets.unlockLabel(ch.id, SAVE) : "Locked")
    : (ch.blanks.length + " blanks · Pace " + (Tablets.levelName ? Tablets.levelName(ch.pace || 1) : ch.pace || 1) + " · " + tabletsBriefPaceText());
  const best = document.createElement("i");
  best.className = "tablets-ch-best";
  best.textContent = locked ? "·" : (rec.best || 0) + "%";
  /* P2/P3: the library keeps the Judgment mark and the Endless record. */
  if(!locked && rec.judgment) sub.textContent += " · Judgment kept";
  if(!locked && rec.endlessBest) sub.textContent += " · Endless best " + rec.endlessBest;
  const missedN = tabletsMissedOf(ch);
  if(missedN > 0) sub.textContent += " · " + missedN + " missed";
  b.appendChild(best);
  b.disabled = locked;
  return b;
}
/* P1: Hold, Judgment and Endless above the chapter list. The note says what the picked mode asks. */
const TABLET_MODES = [
  { id:"hold", name:"Hold", note:"Three lamps · finish with one still lit to Hold" },
  { id:"judgment", name:"Judgment", note:"One lamp · the first wrong word ends the Hold" },
  { id:"endless", name:"Endless", note:"The chapter reads again and the sand runs shorter · the first reading Holds" }
];
function tabletsBriefModes(){
  const current = (typeof Tablets !== "undefined" && Tablets.modeOf) ? Tablets.modeOf(SAVE, false, false) : "hold";
  const row = document.createElement("div");
  row.className = "tablets-mode-row";
  let picked = TABLET_MODES[0];
  TABLET_MODES.forEach(function(m){
    const on = m.id === current;
    if(on) picked = m;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tablets-mode-btn" + (on ? " on" : "");
    b.dataset.tabletMode = m.id;
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.textContent = m.name;
    row.appendChild(b);
  });
  const note = document.createElement("p");
  note.className = "tablets-mode-note";
  note.textContent = picked.note;
  row.appendChild(note);
  return row;
}
/* P7: the run sets the pace (0.75x, quickening to 1.0x for the last third); the library line says which pace the
   next run gets. Gentle lives in Settings (Word Tablets pace). */
function tabletsBriefPaceText(){
  return (typeof window !== "undefined" && typeof window.tabletsPaceSummary === "function") ? window.tabletsPaceSummary() : "0.75× → 1.0×";
}
function paintTabletsBriefModes(on){
  const modes = $("brief-tablets-modes");
  if(!modes) return;
  modes.hidden = !on;
  modes.innerHTML = "";
  if(!on) return;
  modes.appendChild(tabletsBriefModes());
}
function tabletsLibChip(label, key, value, current){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tablets-lib-chip" + (value === current ? " on" : "");
  b.dataset[key] = value;
  b.setAttribute("aria-pressed", value === current ? "true" : "false");
  b.textContent = label;
  return b;
}
function tabletsLibTop(){
  const top = document.createElement("div");
  top.className = "tablets-lib-top";
  const prog = tabletsHoldProgress();
  const pill = document.createElement("span");
  pill.className = "tablets-lib-pill";
  pill.textContent = "Hold " + prog.held + " / " + prog.total;
  top.appendChild(pill);
  const target = tabletsContinueTarget();
  if(target){
    const go = document.createElement("button");
    go.type = "button";
    go.className = "tablets-lib-continue";
    go.dataset.tabletContinue = target.id;
    go.textContent = "Continue · " + target.name;
    top.appendChild(go);
  }
  return top;
}
function tabletsOnSearchInput(e, fallbackEl){
  if(e && e._ctvSearch) return;
  if(e) e._ctvSearch = true;
  const el = (e && e.target && typeof e.target.value === "string") ? e.target : (fallbackEl || $("brief-tablets-search"));
  if(!el) return;
  tabletsLibFilter.q = el.value || "";
  paintTabletsBriefList(true);
}
function tabletsLibSearch(){
  const input = document.createElement("input");
  input.id = "brief-tablets-search";
  input.type = "search";
  input.className = "tablets-lib-search";
  input.placeholder = "Search chapter or verse";
  input.value = tabletsLibFilter.q;
  input.addEventListener("input", function(e){
    tabletsOnSearchInput(e, input);
  });
  return input;
}
function tabletsLibFilters(){
  const row = document.createElement("div");
  row.className = "tablets-lib-filters";
  [["All", "all"], ["OT", "ot"], ["NT", "nt"]].forEach(function(p){
    row.appendChild(tabletsLibChip(p[0], "tabletTestament", p[1], tabletsLibFilter.testament));
  });
  [["All", "all"], ["Open", "open"], ["Held", "held"], ["Locked", "locked"]].forEach(function(p){
    row.appendChild(tabletsLibChip(p[0], "tabletStatus", p[1], tabletsLibFilter.status));
  });
  return row;
}
function paintTabletsBriefBar(on){
  const bar = $("brief-tablets-bar");
  if(!bar) return;
  bindTabletsBriefBar(bar);
  bar.hidden = !on;
  bar.innerHTML = "";
  if(!on) return;
  bar.appendChild(tabletsLibTop());
  bar.appendChild(tabletsLibSearch());
  bar.appendChild(tabletsLibFilters());
}
function tabletsDrillBtn(ch, n){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tablets-drill-btn";
  b.dataset.tabletDrill = ch.id;
  b.textContent = "Drill Missed (" + n + ")";
  return b;
}
function paintTabletsBriefList(on){
  const host = $("brief-tablets-pick");
  if(!host) return;
  host.hidden = !on;
  host.innerHTML = "";
  if(!on) return;
  const prayer = [];
  const paces = [[], [], []];
  Tablets.chapters.forEach(function(ch){
    if(!tabletsChapterMatches(ch)) return;
    if(ch.tutorial) prayer.push(ch);
    else paces[(Tablets.paceOf ? Tablets.paceOf(ch) : (ch.pace || 1)) - 1].push(ch);
  });
  const names = ["Pace I", "Pace II", "Pace III"];
  function group(label, list, note){
    if(!list.length) return;
    const box = document.createElement("div");
    box.className = "tablets-ch-group";
    const lab = document.createElement("p");
    lab.className = "tablets-ch-lab";
    lab.textContent = note || label;
    box.appendChild(lab);
    list.forEach(function(ch){
      box.appendChild(tabletsBriefChapter(ch));
      const n = tabletsMissedOf(ch);
      if(n > 0) box.appendChild(tabletsDrillBtn(ch, n));
    });
    host.appendChild(box);
  }
  group("The prayer", prayer);
  group(names[0], paces[0]);
  group(names[1], paces[1], Tablets.paceGateOpen && Tablets.paceGateOpen(2, SAVE) ? names[1] : "Pace II · Hold 3 at Pace I to open");
  group(names[2], paces[2], Tablets.paceGateOpen && Tablets.paceGateOpen(3, SAVE) ? names[2] : "Pace III · Hold 3 at Pace II to open");
  if(!host.children.length){
    const none = document.createElement("p");
    none.className = "tablets-ch-lab";
    none.textContent = "No chapter matches";
    host.appendChild(none);
  }
}
function paintTabletsBrief(on){
  if(!on){
    tabletsLibFilter.q = "";
    tabletsLibFilter.testament = "all";
    tabletsLibFilter.status = "all";
  }
  paintTabletsBriefModes(on);
  paintTabletsBriefBar(on);
  paintTabletsBriefList(on);
}
function paintBriefModeChrome(mode){
  const hide = mode==="team" || mode==="tablets";
  const start = $("brief-start");
  const pick = $("brief-team-pick");
  const diffs = $("diffs");
  const diffLab = $("brief-difflabel");
  if(start) start.style.display = hide ? "none" : "";
  if(pick) pick.hidden = mode!=="team";
  if(diffs) diffs.style.display = hide ? "none" : "";
  if(diffLab) diffLab.style.display = hide ? "none" : "";
  if(!hide) renderDiffs();
  paintTabletsBrief(mode==="tablets");
}
function waitForTabletsPack(then){
  if(typeof Defer === "undefined" || !Defer.forTablets || Defer.readyFor("tablets")) return false;
  Defer.forTablets().then(then);
  return true;
}
/* The Daily's instruction card: how the twenty verses go, what the board
   measures, and the day's state. Shows expanded until the player ticks
   "I have seen this"; the tick persists and the card never repeats. */
function renderDailyBriefCard(){
  const host = $("daily-brief-card");
  if(!host) return;
  const ds = SAVE.dailyStreak || {};
  const recorded = SAVE.daily.date === todayKey();
  const seen = SAVE.set.dailyBriefSeen;
  /* Once the tick is given the full card never repeats; a recorded day
     keeps only the small practice banner so the state stays honest. */
  if(seen){
    if(!recorded){ host.innerHTML = ""; host.style.display = "none"; return; }
    host.style.display = "";
    host.innerHTML = '<div class="dbrief collapsed"><div class="dbrief-banner">Today\'s score stands · <b>' +
      fmt(SAVE.daily.score) + '</b> — this run is practice.</div></div>';
    return;
  }
  host.style.display = "";
  const items = [
    ["How today goes", "Twenty verses drawn by today's date — every player faces the same twenty in the same order. Answer before the clock closes; wrong answers simply cost you part of the score."],
    ["What the board measures", "Points, not raw answers: a speed bonus per verse, a streak multiplier up to ×5, and harder beats weigh more (typed ×1.5, Fade ×2). The run then adds bonuses for your best streak, accuracy, and verses kept."],
    ["One score stands", "The first time today's run ends — finished, lamps gone, or left once through the pause menu — the score you have earned stands and cannot be replaced. Leaving early takes a small -15% penalty. Afterwards you may practise; practice never touches the board."]
  ];
  host.innerHTML =
    '<div class="dbrief">' +
    '<div class="dbrief-head"><span class="lbd-orn" aria-hidden="true">✦</span> Before you begin</div>' +
    (recorded ? '<div class="dbrief-banner">Today\'s score stands · <b>' + fmt(SAVE.daily.score) + '</b> — this run is practice.</div>' : '') +
    items.map(i => '<div class="dbrief-item"><b>' + esc(i[0]) + '</b><span>' + esc(i[1]) + '</span></div>').join("") +
    ((ds.count || ds.best)
      ? '<div class="dbrief-streak">Current streak · <b>' + (ds.count || 0) + (ds.count === 1 ? ' day' : ' days') + '</b>' +
        (ds.best ? ' · best ' + ds.best : '') + '</div>'
      : '') +
    '<label class="dbrief-check"><input type="checkbox" id="daily-seen-check">' +
    '<i aria-hidden="true"></i><span>I have seen this</span></label>' +
    '</div>';
  const check = $("daily-seen-check");
  if(check) check.addEventListener("change", function(){
    if(!check.checked) return;
    SAVE.set.dailyBriefSeen = true;
    if(typeof persist === "function") persist();
    Snd.ui();
    const card = host.querySelector(".dbrief");
    if(card) card.classList.add("dismissed");
    setTimeout(function(){ renderDailyBriefCard(); }, 360);
  });
}

/* The Daily's brief chrome: the instruction card plus the once-per-
   milestone streak celebration when the Daily opens. Other modes clear
   the card. Kept out of openBrief for the complexity gate. */
function paintDailyBriefChrome(mode){
  if(mode!=="daily"){
    const host = $("daily-brief-card");
    if(host){ host.innerHTML = ""; host.style.display = "none"; }
    return;
  }
  renderDailyBriefCard();
  const ds = SAVE.dailyStreak || {};
  if(ds.count && ds.count > (ds.celebrated || 0) &&
     typeof Polish!=="undefined" && Polish.dailyStreakMilestone && Polish.dailyStreakMilestone(ds.count) &&
     typeof Celebration!=="undefined" && Celebration.celebrateStreak){
    Celebration.celebrateStreak(ds.count);
    ds.celebrated = ds.count;
    if(typeof persist === "function") persist();
  }
}

function openBrief(mode){
  const m = MODES[mode];
  if(!m || m.incoming){
    if(m && m.incoming && typeof toast==="function") toast(m.name+" is incoming.");
    return;
  }
  if(mode==="tablets" && waitForTabletsPack(function(){ openBrief(mode); })) return;
  if(mode==="tablets" && SAVE.set && !SAVE.set.tabletsTutorialDone){
    startRun("tablets", SAVE.set.diff, { tabletChapter: "prayer", tabletTutorial: true });
    return;
  }
  briefMode = mode;
  $("brief-kick").textContent = m.kick;
  $("brief-title").textContent = m.name;
  $("brief-desc").textContent = m.desc;
  $("brief-info").innerHTML = m.info.map(i=>'<div class="bi"><b>'+esc(i[0])+'</b><span>'+esc(i[1])+'</span></div>').join("");
  paintBriefModeChrome(mode);
  paintDailyBriefChrome(mode);
  go("brief");
}
function renderDiffs(){
  const d = resolveDiff(SAVE.set.diff);
  const label = $("brief-difflabel");
  if(label) label.textContent = "The ordeal";
  const host = $("diffs");
  if(!host) return;
  host.innerHTML = '<div class="diff sel locked"><b>'+esc(d.name)+'</b><span>'+esc(d.desc)+'</span>'+
    '<span class="stats">'+d.lives+' lamps · clock ×'+d.time.toFixed(2)+'</span></div>';
}
$("brief-start").addEventListener("click", ()=>{ Snd.unlock(); startRun(briefMode, SAVE.set.diff); });
bindMenuSignin();
bindSignInView();
const teamPick = $("brief-team-pick");
if(teamPick) teamPick.addEventListener("click", function(e){
  const btn = e.target.closest("[data-team]");
  if(!btn) return;
  Snd.unlock();
  startRun("team", SAVE.set.diff, { teamSide: btn.dataset.team });
});
const tabletsPickHost = $("brief-tablets-pick");
/* R5: after a repaint the picked mode keeps keyboard focus. */
function tabletsFocusModeBtn(id){
  const host = $("brief-tablets-modes");
  const row = host && host.children[0];
  /* children is an HTMLCollection in a browser, so copy it before filtering. */
  const kids = row ? Array.prototype.slice.call(row.children) : [];
  const pick = kids.filter(function(c){ return c.dataset && c.dataset.tabletMode === id; })[0];
  if(pick && pick.focus) pick.focus();
}
const tabletsModesHost = $("brief-tablets-modes");
if(tabletsModesHost) tabletsModesHost.addEventListener("click", function(e){
  const modeBtn = e.target.closest("[data-tablet-mode]");
  if(!modeBtn) return;
  /* P1: the picked mode is saved; the next run reads it and keeps it. */
  SAVE.set.tabletMode = modeBtn.dataset.tabletMode;
  if(typeof persist === "function") persist();
  if(typeof Snd !== "undefined" && Snd.ui) Snd.ui();
  paintTabletsBrief(true);
  tabletsFocusModeBtn(modeBtn.dataset.tabletMode);
});
function tabletsTargetAttr(e, sel, key){
  const t = e && e.target;
  if(!t) return null;
  const hit = typeof t.closest === "function" ? t.closest(sel) : null;
  if(hit) return hit;
  return (t.dataset && t.dataset[key]) ? t : null;
}
function tabletsBarClick(e){
  const go = tabletsTargetAttr(e, "[data-tablet-continue]", "tabletContinue");
  if(go){
    Snd.unlock();
    startRun("tablets", SAVE.set.diff, { tabletChapter: go.dataset.tabletContinue });
    return;
  }
  const testBtn = tabletsTargetAttr(e, "[data-tablet-testament]", "tabletTestament");
  const statBtn = testBtn ? null : tabletsTargetAttr(e, "[data-tablet-status]", "tabletStatus");
  if(!testBtn && !statBtn) return;
  if(testBtn) tabletsLibFilter.testament = testBtn.dataset.tabletTestament;
  else tabletsLibFilter.status = statBtn.dataset.tabletStatus;
  if(typeof Snd !== "undefined" && Snd.ui) Snd.ui();
  paintTabletsBriefBar(true);
  paintTabletsBriefList(true);
}
function bindTabletsBriefBar(bar){
  if(!bar || bar._bound) return;
  bar._bound = true;
  bar.addEventListener("click", tabletsBarClick);
  bar.addEventListener("input", function(e){
    if(e && e.target && e.target.id && e.target.id !== "brief-tablets-search") return;
    tabletsOnSearchInput(e, $("brief-tablets-search"));
  });
}
bindTabletsBriefBar($("brief-tablets-bar"));
if(tabletsPickHost) tabletsPickHost.addEventListener("click", function(e){
  const drill = tabletsTargetAttr(e, "[data-tablet-drill]", "tabletDrill");
  if(drill){
    Snd.unlock();
    startRun("tablets", SAVE.set.diff, { tabletChapter: drill.dataset.tabletDrill, tabletDrill: true });
    return;
  }
  const btn = e.target.closest("[data-chapter]");
  if(!btn || btn.disabled) return;
  Snd.unlock();
  const id = btn.dataset.chapter;
  if(btn.dataset.tutorial){
    startRun("tablets", SAVE.set.diff, { tabletChapter: id, tabletTutorial: true });
    return;
  }
  /* The chapter's pace is baked in; the run starts there. */
  startRun("tablets", SAVE.set.diff, { tabletChapter: id });
});

/* ------------------------- THE PILGRIMAGE -------------------------
   The campaign rules live in pilgrimage.js and the map lives in
   atlas.js. What follows is only the wiring between them and the run
   machinery below: which site was picked, what happens when it is
   cleared, and where the player is sent afterwards. */

function pilgrimOverview(){ return Pilgrimage.overview(SAVE.pilgrim); }
function savePilgrim(p){ SAVE.pilgrim = p; persist(); }

let pendingSiteId = null;
let pendingArcKey = null;
let pendingUnlockId = null; /* site that just unlocked — celebrate on atlas */
let atlasWired = false;

function wireAtlas(){
  if(atlasWired) return;
  atlasWired = true;

  Atlas.on("begin",  id => openSiteBrief(id, "pilgrimage"));
  Atlas.on("recall", id => openSiteBrief(id, "pilgrim-recall"));
  Atlas.on("relay",  key => openRelayBrief(key));
  Atlas.on("tablet", function(id){
    startRun("tablets", SAVE.set.diff, { tabletChapter: id, fromRoad: true });
  });

  const rail = $("atlas-rail"), toggle = $("atlas-rail-toggle");
  if(toggle && rail) toggle.addEventListener("click", ()=>{ Snd.ui(); rail.classList.toggle("hidden"); });

  const zin = $("atlas-zin"), zout = $("atlas-zout"), zfit = $("atlas-zfit");
  if(zin)  zin.addEventListener("click",  ()=>{ Snd.ui(); if(Atlas.zoomIn) Atlas.zoomIn(); });
  if(zout) zout.addEventListener("click", ()=>{ Snd.ui(); if(Atlas.zoomOut) Atlas.zoomOut(); });
  if(zfit) zfit.addEventListener("click", ()=>{ Snd.ui(); Atlas.fitAll(); });

  // On a phone the rail covers the map, so it starts out of the way.
  if(rail && window.innerWidth < 720) rail.classList.add("hidden");
}

function openAtlas(){
  wireAtlas();
  const unlockId = pendingUnlockId;
  /* Unlock ceremony owns the entrance — skip cold open so it is not buried. */
  if(unlockId) Atlas.seenColdOpen(true);
  else Atlas.seenColdOpen(!!SAVE.set.coldOpenDone);
  syncTravelerToken();
  Atlas.mount(SAVE.pilgrim);
  if(!SAVE.set.coldOpenDone){ SAVE.set.coldOpenDone = true; persist(); }
  if(SAVE.set.liveWeather) Atlas.loadWeather();
  if(unlockId){
    pendingUnlockId = null;
    /* Let Leaflet measure the container, then fly + burst. */
    requestAnimationFrame(function(){
      setTimeout(function(){
        if(typeof Atlas.celebrateUnlock==="function") Atlas.celebrateUnlock(unlockId);
      }, 120);
    });
  }
}

/* ---- the real sky over the real place ----
   The atlas already knows the true solar altitude and the live weather
   at every site. Until now that only graded the map, which made the
   most distinctive thing about this campaign purely decorative. This
   carries it into the play view: answering at Nineveh after dark
   actually happens in the dark, and a dust storm over Ur puts dust on
   the screen.

   Strictly cosmetic. Real weather must never touch the clock or the
   difficulty — a player cannot plan around the wind in Iraq, and losing
   a run to it would be unfair in a way no amount of atmosphere pays
   for. */
let plateTimer = 0;
function applySitePlate(siteId){
  const b = document.body;
  const next = siteId || "";
  const prev = b.getAttribute("data-site") || "";
  const motif = $("site-motif");
  if(plateTimer){ clearTimeout(plateTimer); plateTimer = 0; }
  function stamp(){
    if(next) b.setAttribute("data-site", next);
    else b.removeAttribute("data-site");
    if(motif) motif.style.opacity = "";
  }
  if(!motif || next === prev || b.classList.contains("reduced")){
    stamp();
    return;
  }
  motif.style.opacity = "0";
  plateTimer = setTimeout(stamp, 280);
}

function applySiteSky(siteId){
  const b = document.body;
  ["sky-night","sky-twilight","sky-golden","sky-day",
   "wx-dust","wx-rain","wx-storm","wx-haze","wx-snow",
   "motif-sand","motif-smoke","motif-river","motif-sea",
   "motif-ash","motif-olive","motif-dust","motif-stars","motif-hall"]
    .forEach(c=>b.classList.remove(c));
  if(!siteId){
    applySitePlate("");
    return;
  }
  const site = Pilgrimage.site(siteId);
  if(!site){
    applySitePlate("");
    return;
  }

  const now = new Date();
  const sun = Geo.sunPosition(now, site.coords[0], site.coords[1]);
  b.classList.add("sky-" + Geo.lightPhase(sun.altitude));

  // readingFor never returns null — live if we have it, authored climate
  // if we do not — so there is no offline branch to write here.
  const r = Live.readingFor(site);
  const key = r && r.sky ? r.sky.key : "clear";
  if(key !== "clear" && key !== "cloud") b.classList.add("wx-" + key);
  applySitePlate(siteId);
}

/* ---- the briefing card for one site ---- */
let sbSiteId = null, sbMode = "pilgrimage";

function siteClockMs(siteId, mode){
  // Typed recall needs a clock sized for typing, not for picking — the
  // same reasoning the standard Recall mode uses.
  if(mode === "pilgrim-recall") return 32000;
  return Pilgrimage.clockFor(Pilgrimage.indexOf(siteId));
}

function siteBriefClockLabel(mode){
  if(mode === "pilgrim-recall") return "45s";
  return "30s · 45s assemble · 60s fade";
}

function fillSiteBriefHero(siteId, vig){
  const heroWrap = $("sb-hero-media");
  const heroImg = $("sb-hero-img");
  if(heroWrap && heroImg && vig && vig.image){
    heroImg.onerror = function(){
      heroImg.onerror = null;
      if(vig.fallback && vig.fallback !== vig.image){
        heroImg.onerror = function(){
          heroImg.onerror = null;
          heroWrap.style.display = "none";
        };
        heroImg.src = vig.fallback;
      } else {
        heroWrap.style.display = "none";
      }
    };
    heroImg.src = vig.image;
    heroWrap.style.display = "block";
  } else if(heroWrap){
    heroWrap.style.display = "none";
  }
}

function openSiteBrief(siteId, mode){
  const b = Pilgrimage.brief(siteId, SAVE.pilgrim);
  if(!b) return;
  if(!b.unlocked){ Atlas.note("That place is still sealed."); Director.speak("That place is still sealed.",true); return; }

  sbSiteId = siteId; sbMode = mode || "pilgrimage"; pendingSiteId = siteId;
  const s = b.site, arc = b.arc, D = resolveDiff(SAVE.set.diff);
  const secsLabel = siteBriefClockLabel(sbMode);

  $("sb-arc").textContent = arc ? arc.n + " · " + arc.name : s.tag;
  $("sb-name").textContent = s.name;
  $("sb-quote").textContent = s.quote;
  $("sb-ref").textContent = s.quoteRef;
  const vig = (typeof Pilgrimage !== "undefined" && Pilgrimage.vignette) ? Pilgrimage.vignette(siteId) : null;
  fillSiteBriefHero(siteId, vig);

  $("sb-info").innerHTML = [
    [b.ordinal + " / " + b.total, "Site on the road"],
    [String(b.verses), sbMode === "pilgrim-recall" ? "Verses, assembled" : "Verses"],
    [TIER_NAMES[b.tier] || "Foundation", "Difficulty"],
    [secsLabel, "Per verse"],
    [String(D.lives), "Lives"]
  ].map(i=>'<div class="bi"><b>'+esc(i[0])+'</b><span>'+esc(i[1])+'</span></div>').join("");

  // Conditions at the real place, right now.
  const r = Live.readingFor(s);
  const now = new Date();
  $("sb-live").innerHTML = [
    [r.tempC + "°C", r.live ? "Temperature now" : "Typical temperature"],
    [r.sky ? r.sky.label : "—", "Sky"],
    [Geo.solarClock(now, s.coords[1]), "Local solar time"],
    [s.elevation + " m", "Elevation"]
  ].map(i=>'<div class="bl"><b>'+esc(i[0])+'</b><span>'+esc(i[1])+'</span></div>').join("");

  $("sb-start").textContent = sbMode === "pilgrim-recall" ? "Assemble it from memory" : (b.cleared ? "Walk it again" : "Begin");

  /* Named up front, not a spoiler: the player should know this stop ends
     with an extra sequence and exactly how many verses it adds. */
  const fin = sbMode === "pilgrimage" ? SetPieces.siteFinale(siteId) : null;
  const finale = fin
    ? " · closes with " + fin.title + " — " + fin.count + " more verses" : "";
  $("sb-hint").textContent = (sbMode === "pilgrim-recall"
    ? "Type the missing phrase · Keyboard if you want the board · Enter to lock · Esc pauses"
    : "A–D or 1–4 or tap to answer · last beat is typed · Tablets is the other prove-it · S Selah · I Illuminate · Esc pauses") + finale;
  $("sb-hint").classList.add("kb-hint");

  renderSiteDiffs();
  go("sitebrief");
}

/* The road deserves the same difficulty choice the brief always had —
   before this, a site started on whatever the global setting held, with
   no way to see or change it at the point of play. */
function renderSiteDiffs(){
  const host = $("sb-diffs");
  if(!host) return;
  host.innerHTML = (typeof selectableDiffs === "function" ? selectableDiffs() : Object.keys(DIFFS)).map(function(k, di){
    const d = DIFFS[k];
    const on = (SAVE.set.diff || "disciple") === k;
    return '<button type="button" class="diff'+(on?" sel":"")+'" data-diff="'+esc(k)+'" title="Shortcut: '+(di+1)+'"><b>'+esc(d.name)+'</b><span>'+esc(d.desc)+'</span></button>';
  }).join("");
  host.querySelectorAll("[data-diff]").forEach(function(b){
    b.addEventListener("click", function(){
      SAVE.set.diff = b.dataset.diff;
      persist();
      Snd.ui();
      if(sbMode === "relay" && pendingArcKey) openRelayBrief(pendingArcKey);
      else if(sbSiteId) openSiteBrief(sbSiteId, sbMode);
    });
  });
}

/* ---- the briefing for a whole arc walked in one run ----
   Deliberately blunt about the cost. The relay is the optional hard way
   through ground the campaign already lets you take one site at a time,
   so the card should read as a warning rather than an invitation. */
function openRelayBrief(arcKey){
  const arc = Pilgrimage.arc(arcKey);
  if(!arc) return;
  const st = Pilgrimage.arcStatus(SAVE.pilgrim, arcKey);
  if(!st.open){ Atlas.note("That stretch of road is not open yet."); return; }

  pendingArcKey = arcKey; sbSiteId = null; sbMode = "relay";
  const sites = Pilgrimage.sitesInArc(arcKey);
  const D = resolveDiff(SAVE.set.diff);
  const first = Pilgrimage.indexOf(sites[0].id);
  const last  = Pilgrimage.indexOf(sites[sites.length-1].id);
  const secs  = i => (pacedClockMs(Pilgrimage.clockFor(i), D.time, Pilgrimage.PICK_PAD_MS || 1500) / 1000).toFixed(1);

  $("sb-arc").textContent = arc.n + " · " + arc.name;
  $("sb-name").textContent = "The Long Road";
  $("sb-quote").textContent = arc.sub;
  $("sb-ref").textContent = sites[0].name + "  →  " + sites[sites.length-1].name;

  $("sb-info").innerHTML = [
    [String(sites.length), "Sites, unbroken"],
    [String(sites.length * Pilgrimage.VERSES_PER_SITE), "Verses"],
    [String(D.lives), "Lives, shared"],
    [secs(first) + "s → " + secs(last) + "s", "Clock tightens"],
    [st.cleared + " / " + st.total, "Already cleared"]
  ].map(i=>'<div class="bi"><b>'+esc(i[0])+'</b><span>'+esc(i[1])+'</span></div>').join("");

  $("sb-live").innerHTML = "";
  $("sb-start").textContent = "Walk it";
  $("sb-hint").textContent = "Lives do not come back · every site you pass stays cleared, even if the road ends you";
  $("sb-hint").classList.remove("kb-hint");
  renderSiteDiffs();
  go("sitebrief");
}

$("sb-start").addEventListener("click", ()=>{ Snd.unlock(); startRun(sbMode, SAVE.set.diff); });
$("sb-back").addEventListener("click", ()=>{ Snd.ui(); go("atlas"); });

/* ---- the relay banks each site as it is passed ----
   Sites are recorded the moment the road leaves them, so ending at the
   fifth site of an arc still keeps the four behind it. The score is
   deliberately left at zero: the relay proves you can walk the stretch
   without rest, and the site's best score stays something you earn by
   walking it properly. Accuracy is real, so an arc can still be
   perfected this way. */
function bankRelaySite(siteId){
  const rl = R.relay;
  if(!rl || !siteId || rl.banked.indexOf(siteId) >= 0) return;
  const c = R.correct  - (rl.markCorrect  || 0);
  const a = R.attempts - (rl.markAttempts || 0);
  rl.banked.push(siteId);
  rl.markCorrect = R.correct; rl.markAttempts = R.attempts;

  const wasCleared = Pilgrimage.isCleared(SAVE.pilgrim, siteId);
  SAVE.pilgrim = Pilgrimage.record(SAVE.pilgrim, siteId, {
    cleared:true, score:0, accuracy: a ? Math.round(c/a*100) : 100, at:Date.now()
  });
  if(!wasCleared){
    SAVE.life.sitesCleared++;
    if(typeof Artifacts !== "undefined"){
      const u = Artifacts.unlockForSite(SAVE.artifacts, siteId, Date.now());
      SAVE.artifacts = u.store;
      if(u.firstUnlock && u.artifact) queueArtifactReveal(u.artifact);
    }
  }
  persist();
  const s = Pilgrimage.site(siteId);
  if(s) Director.callout(s.name + " — behind you");
}

/* ---- what a finished site does to the journey ---- */
function recordSiteResult(cleared, total, acc){
  if(!R.siteId) return null;
  const before = Pilgrimage.overview(SAVE.pilgrim);
  const wasCleared = Pilgrimage.isCleared(SAVE.pilgrim, R.siteId);

  const next = Pilgrimage.record(SAVE.pilgrim, R.siteId, {
    cleared: cleared, score: total, accuracy: Math.round(acc*100),
    livesLeft: R.lives, at: Date.now()
  });
  SAVE.pilgrim = next;

  const after = Pilgrimage.overview(next);
  if(cleared && !wasCleared){
    SAVE.life.sitesCleared++;
    const arcsBefore = before.arcs.filter(a=>a.complete).length;
    const arcsAfter  = after.arcs.filter(a=>a.complete).length;
    if(arcsAfter > arcsBefore) SAVE.life.arcsCleared++;
    if(typeof markFunnel === "function") markFunnel("site");
  }
  return {before, after, firstClear: cleared && !wasCleared};
}


/* ------------------------- FIRST-RUN TUTORIAL ------------------------- */
let pendingPostTutorialAction = null;
function showTutorialIfNeeded(fromSignIn){
  if(SAVE.set.tutorialSeen){
    if(!profileReady()) openProfileSetup(true);
    return;
  }
  if(typeof startTutorialRun === "function"){
    startTutorialRun(fromSignIn ? { stagger: true } : null);
    return;
  }
  const el=$("tutorial"); if(!el) return;
  el.classList.add("on");
}
function runTutorialAction(action){
  if(action === "pilgrimage" || action === "ur" || action === true){
    Snd.unlock();
    go("atlas");
  } else if(action === "practice" || action === "drill"){
    Snd.unlock();
    openBrief("practice");
  }
}
function finishTutorial(action){
  SAVE.set.tutorialDone = true;
  SAVE.set.tutorialSeen = true;
  persist();
  const el=$("tutorial"); if(el) el.classList.remove("on");
  if(!profileReady()){
    pendingPostTutorialAction = action;
    openProfileSetup(true);
    return;
  }
  runTutorialAction(action);
}
function bindTutorial(){
  const skip=$("tut-skip"), goBtn=$("tut-go"), drillBtn=$("tut-drill");
  if(skip) skip.addEventListener("click", ()=>{ Snd.ui(); finishTutorial(false); });
  if(drillBtn) drillBtn.addEventListener("click", ()=>{ Snd.ui(); finishTutorial("practice"); });
  if(goBtn) goBtn.addEventListener("click", ()=>{ Snd.ui(); finishTutorial("pilgrimage"); });
}


/* ------------------------- INTRO ------------------------- */
let introStarted=false, introDone=false, introReady=false, introTapPending=false;
function dataSaverOn(){
  return !!(navigator.connection && navigator.connection.saveData);
}
/* Cellular network (or slower) as reported by the Network Information API.
   Absent API or an unknown type counts as Wi-Fi — the optimistic default. */
function cellularConnection(){
  try{
    const c = navigator.connection;
    if(!c) return false;
    const t = String(c.type || "").toLowerCase();
    if(t === "cellular") return true;
    const et = String(c.effectiveType || "").toLowerCase();
    return et === "slow-2g" || et === "2g" || et === "3g";
  }catch(e){ return false; }
}
function introAllowed(){
  const v=$("intro-video");
  if(!v || typeof v.play!=="function") return false;
  if(document.body.classList.contains("reduced")) return false;
  const q = (typeof window !== "undefined" && typeof window.effectiveQuality === "function")
    ? window.effectiveQuality()
    : ((typeof SAVE !== "undefined" && SAVE && SAVE.set && SAVE.set.quality) || "high");
  if(q==="low") return false;
  /* An explicit data-saver preference skips the 2 MB video entirely. */
  if(dataSaverOn()) return false;
  return true;
}
function setIntroHint(text){
  const hint=document.querySelector("#intro-start .intro-hint");
  if(hint) hint.textContent=text;
}
function beginIntroPlayback(){
  if(introStarted || introDone || currentView!=="intro") return;
  const v=$("intro-video");
  /* The video is no longer fetched at boot (preload="none"): the first
     tap starts the download and playback begins the moment enough is
     buffered. A slow network waits on the poster instead of spending
     its bytes unprompted — the menu never pays for the intro. */
  if(v && !introReady && v.readyState<3){
    if(!introTapPending){
      introTapPending=true;
      setIntroHint("Preparing the record…");
      try{ v.load(); }catch(e){}
    }
    return;
  }
  introStarted=true;
  const card=$("intro-start"), skip=$("intro-skip"), stage=$("v-intro");
  if(card) card.setAttribute("hidden","");
  if(stage) stage.classList.add("playing");
  if(skip) skip.hidden=false;
  Snd.unlock();
  Snd.ambience("menu");
  if(typeof Director!=="undefined" && Director.caption){
    Director.caption("The word of God is quick, and powerful, and sharper than any twoedged sword.");
  }
  Snd.playVoice("audio/voice/intro-word.mp3", 13000);
  if(v){
    try{ v.currentTime=0; }catch(e){}
    const p=v.play();
    if(p&&p.catch) p.catch(function(){});
  }
}
function finishIntro(skipped){
  if(introDone) return;
  introDone=true;
  if(SAVE.set){ SAVE.set.introPlayed = true; persist(); }
  const v=$("intro-video"), stage=$("v-intro");
  if(skipped && typeof Snd!=="undefined" && Snd.stopVoice) Snd.stopVoice();
  if(stage) stage.classList.add("leaving");
  setTimeout(()=>{
    if(v){ try{ v.pause(); }catch(e){} }
    go("boot");
    playBootSequence({fast:!!skipped});
  }, skipped?280:900);
}
function presentSaveCorrupt(then){
  if(typeof showState !== "function"){ if(then) then(); return; }
  showState("save-corrupt", {
    onPrimary: function(){ if(then) then(); },
    onSecondary: function(){
      if(typeof navigator !== "undefined" && navigator.clipboard && typeof Diag !== "undefined"){
        navigator.clipboard.writeText(Diag.dump());
        if(typeof toast === "function") toast("Diagnostics copied");
      }
      if(then) then();
    }
  });
}
/* A first-time visitor has used no mode yet, so nothing is fetched for them here: the packs come with the first
   mode they open (Defer.forRun). A returning player keeps the idle prefetch, so an offline session has every bank. */
function scheduleDeferredPrefetch(){
  if(typeof Defer === "undefined" || !Defer.prefetchWhenIdle) return;
  if(dataSaverOn() || cellularConnection()) return;
  if(!(typeof SAVE !== "undefined" && SAVE && SAVE.runs > 0)) return;
  Defer.prefetchWhenIdle();
}
let signinLeavePending = null;
let signinLeaveTimer = 0;
function leaveSignInThen(next){
  if(typeof currentView !== "undefined" && currentView !== "signin"){
    if(next) next();
    return;
  }
  if(signinLeavePending){
    signinLeavePending = next || signinLeavePending;
    return;
  }
  signinLeavePending = next;
  const stage = $("v-signin");
  setSignInStatus("Signed in. Opening the hall…");
  if(stage) stage.classList.add("leaving");
  document.body.classList.add("signin-exit");
  if(typeof Snd !== "undefined"){
    Snd.unlock();
    if(Snd.ui) Snd.ui();
  }
  if(!SAVE.set.tutorialSeen && typeof Snd !== "undefined" && Snd.ambience) Snd.ambience("indigo");
  const ms = document.body.classList.contains("reduced") ? 160 : 720;
  signinLeaveTimer = setTimeout(function(){
    signinLeaveTimer = 0;
    const fn = signinLeavePending;
    signinLeavePending = null;
    if(stage) stage.classList.remove("leaving");
    document.body.classList.remove("signin-exit");
    if(fn) fn();
  }, ms);
}
function showEditionGate(){
  if(typeof currentView !== "undefined" && currentView !== "menu") return;
  if(typeof R !== "undefined" && R.running && !R.ended) return;
  bindEditionPicker();
  const el = $("v-edition");
  if(!el) return;
  el.hidden = false;
  el.classList.add("on");
  el.setAttribute("aria-hidden", "false");
  document.body.classList.add("edition-gate-open");
  const first = $("edition-btn-kjv");
  if(first && first.focus) first.focus();
}
function hideEditionGate(){
  const el = $("v-edition");
  if(!el) return;
  el.classList.remove("on");
  el.hidden = true;
  el.setAttribute("aria-hidden", "true");
  document.body.classList.remove("edition-gate-open");
}
function bindStartOver(){
  const btn = $("menu-start-over");
  if(!btn || btn._bound) return;
  btn._bound = true;
  btn.addEventListener("click", function(){
    if(typeof R !== "undefined" && R.running && !R.ended){
      if(typeof toast === "function") toast("Leave the run before choosing again");
      return;
    }
    if(typeof Snd !== "undefined" && Snd.ui) Snd.ui();
    if(currentView !== "menu" && typeof go === "function") go("menu");
    showEditionGate();
  });
}
function bindEditionPicker(){
  const kjvBtn = $("edition-btn-kjv");
  const nkjvBtn = $("edition-btn-nkjv");
  if(kjvBtn && !kjvBtn._bound){
    kjvBtn._bound = true;
    kjvBtn.addEventListener("click", function(){
      if(typeof Snd !== "undefined" && Snd.ui) Snd.ui();
      if(typeof Edition !== "undefined" && Edition.selectEdition) Edition.selectEdition("kjv");
      else {
        SAVE.set.translation = "kjv";
        SAVE.set.translationChosen = true;
        persist();
        if(!SAVE.set.tutorialSeen) showTutorialIfNeeded(false);
        else go("menu");
      }
    });
  }
  if(nkjvBtn && !nkjvBtn._bound){
    nkjvBtn._bound = true;
    nkjvBtn.addEventListener("click", function(){
      if(typeof Snd !== "undefined" && Snd.ui) Snd.ui();
      if(typeof Edition !== "undefined" && Edition.selectEdition){
        /* Perf: the NKJV pack is only parsed when a player first needs it —
           fetch it, then swap the edition. */
        if(typeof Edition.ensureNkjvData === "function" && typeof NKJV_VERSES === "undefined"){
          if(typeof toast === "function") toast("Opening the New King James…");
          Edition.ensureNkjvData(function(){ Edition.selectEdition("nkjv"); });
        } else Edition.selectEdition("nkjv");
      }
      else {
        SAVE.set.translation = "nkjv";
        SAVE.set.translationChosen = true;
        persist();
        if(!SAVE.set.tutorialSeen) showTutorialIfNeeded(false);
        else go("menu");
      }
    });
  }
}
function enterHallAfterAuth(fromSignIn){
  scheduleDeferredPrefetch();
  if(typeof SAVE !== "undefined" && SAVE.set && !SAVE.set.translationChosen){
    go("menu");
    showEditionGate();
    return;
  }
  if(!SAVE.set.tutorialSeen){
    showTutorialIfNeeded(fromSignIn);
    return;
  }
  const cleared = !!(SAVE.life && SAVE.life.sitesCleared);
  const walked = !!(SAVE.pilgrim && SAVE.pilgrim.lastPlayed);
  go("menu");
  if(cleared || walked) return;
  if(typeof profileReady === "function" && !profileReady()) openProfileSetup(true);
}
/* site-notice.js is an optional script: the hall must still open when it is
   absent, the same way an unconfigured Cloud hands straight through. */
function withSiteNotice(next){
  if(typeof ensureSiteNoticeAck === "function") ensureSiteNoticeAck(next);
  else next();
}
function enterCoffeePath(){
  function continuePath(){
    if(typeof window !== "undefined" && window._saveCorruptPending){
      window._saveCorruptPending = false;
      presentSaveCorrupt(enterCoffeePath);
      return;
    }
    if(typeof markFunnel === "function") markFunnel("boot");
    if(typeof Cloud !== "undefined" && Cloud.configured && Cloud.configured() && Cloud.isReady && !Cloud.isReady() && Cloud.whenReady){
      Cloud.whenReady().then(function(){
        if(currentView === "boot" || currentView === "signin" || currentView === "intro"){
          enterCoffeePath();
        }
      });
      return;
    }
    if(holdForSignIn()){
      go("signin");
      paintSignIn();
      return;
    }
    if(currentView === "signin"){
      leaveSignInThen(function(){ withSiteNotice(function(){ enterHallAfterAuth(true); }); });
      return;
    }
    withSiteNotice(function(){ enterHallAfterAuth(false); });
  }
  /* Nothing re-applied a saved translation after a reload, so KJV text came
     back wearing an NKJV label. activateEdition is idempotent; first-time
     players (no translation chosen) never get here before the picker. */
  if(typeof Edition !== "undefined" && typeof SAVE !== "undefined" && SAVE.set && SAVE.set.translation === "nkjv"){
    /* The page writes the NKJV pack only when the save said nkjv at boot. A
       cloud save that switched this device to nkjv after boot finds the pack
       missing, and activating an empty store left KJV text under an NKJV
       label — fetch the pack first, then continue entering the hall. */
    if(typeof NKJV_VERSES === "undefined" && typeof Edition.ensureNkjvData === "function"){
      Edition.ensureNkjvData(function(){
        if(SAVE && SAVE.set && SAVE.set.translation === "nkjv") Edition.activateEdition("nkjv");
        continuePath();
      });
      return;
    }
    Edition.activateEdition("nkjv");
  }
  continuePath();
}
function openAfterBoot(){
  const goOn = function(){
    if(currentView==="boot") enterCoffeePath();
  };
  if(typeof Cloud!=="undefined" && Cloud.whenReady){
    Cloud.whenReady().then(goOn).catch(goOn);
  } else goOn();
}
function playBootSequence(opts){
  if(typeof VERSES==="undefined" || !VERSES.length){
    if(typeof showState==="function") showState("load-fail", {
      onPrimary: function(){ location.reload(); }
    });
    return;
  }
  const fast=!!(opts&&opts.fast);
  const msgs=["Opening the sacred record…","Gathering the witnesses…","Preparing the trial…",
    "Lighting the final lamp…"];
  const marks=[22,48,76,100];
  const step=fast?320:620;
  let i=0;
  const fill=$("boot-fill"), msg=$("boot-msg"), bar=$("boot-bar");
  if(fill) fill.style.width="8%";
  if(msg) msg.textContent=msgs[0];
  if(bar) bar.setAttribute("aria-valuenow","8");
  const tick=setInterval(()=>{
    i++;
    if(fill) fill.style.width=marks[Math.min(i,marks.length-1)]+"%";
    if(bar) bar.setAttribute("aria-valuenow",String(marks[Math.min(i,marks.length-1)]));
    if(i<msgs.length && msg) msg.textContent=msgs[i];
    if(i>=marks.length){
      clearInterval(tick);
      if(msg) msg.textContent="The record is open.";
      setTimeout(()=>{
        if(currentView==="boot") openAfterBoot();
      }, fast?220:480);
    }
  }, step);
}
function armIntro(){
  const start=$("intro-start"), skip=$("intro-skip"), v=$("intro-video");
  if(start) start.addEventListener("click", ()=>{ Snd.ui(); beginIntroPlayback(); });
  if(skip) skip.addEventListener("click", e=>{ e.stopPropagation(); Snd.ui(); finishIntro(true); });
  if(!v) return;
  v.addEventListener("ended", ()=>finishIntro(false));
  v.addEventListener("error", ()=>{
    setIntroHint("Tap to enter the hall");
    /* A failed fetch must never strand the player on the poster — the
       pending tap path finishes straight into the hall. */
    if(introTapPending || introStarted) finishIntro(true);
  });
  function markReady(){
    if(introReady) return;
    introReady=true;
    if(introTapPending){ setIntroHint(""); beginIntroPlayback(); }
    else setIntroHint("Tap to begin");
  }
  v.addEventListener("canplaythrough", markReady, {once:true});
  v.addEventListener("canplay", markReady, {once:true});
  /* Nothing is fetched here. The poster carries the screen; the video
     loads on the first tap (see beginIntroPlayback). */
  setIntroHint("Tap to begin");
  if(v.readyState>=3) markReady();
}

if (typeof window !== "undefined") {
  window.openCharacterPicker = openCharacterPicker;
  window.openWithoutSession = openWithoutSession;
  window.MENU_ORDER = MENU_ORDER;
  window.savePilgrim = savePilgrim;
  window.openAtlas = openAtlas;
  window.applySiteSky = applySiteSky;
  window.siteClockMs = siteClockMs;
  window.bankRelaySite = bankRelaySite;
  window.recordSiteResult = recordSiteResult;
  window.bindTutorial = bindTutorial;
  window.introAllowed = introAllowed;
  window.hideEditionGate = hideEditionGate;
  window.armIntro = armIntro;
  window.cellularConnection = cellularConnection;
  window.pendingSiteId = pendingSiteId;
  window.signinLeaveTimer = signinLeaveTimer;
}
