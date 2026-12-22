// Voice-type — Unlimited Voice Dictation + Before/After + Watch in Action + Context/Vocabulary + Today's Dashboard
// Privacy-first: zero own servers, optional Zero-Data Ephemeral Mode, Groq default + OpenAI-compatible + local models.

const VoiceTypeApp = {
  state: {
    dailyStats: {},
    sessions: [],
    letters: [],
    vocab: ["Voice-type", "Groq", "FastAPI", "LangGraph"],
    settings: {
      lang: "en-US",
      autoClean: true,
      appContext: "general",
      shortcutMode: "toggle",
      holdKey: "Alt",
      toggleShortcut: "Ctrl+Shift+Space",
      lockShortcut: "Ctrl+Alt+Space",
      sttProvider: "groq",
      sttModel: "whisper-large-v3",
      sttEndpoint: "https://api.groq.com/openai/v1/audio/transcriptions",
      cleanupProvider: "groq",
      cleanupModel: "openai/gpt-oss-20b",
      apiEndpoint: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: "",
      ephemeralMode: false
    }
  },

  beforeAfterSamples: {
    whatsapp: {
      context: "whatsapp",
      before: "“Hey Rohan uh wait actually tell him I am stuck in traffic for like uh 15 minutes so basically start the call without me and I'll ping on WhatsApp once I reach.”",
      after: "“Hey Rohan, I’m stuck in traffic for about 15 minutes. Please start the call without me — I’ll ping you on WhatsApp as soon as I arrive.”"
    },
    email: {
      context: "email",
      before: "“Hi Priya uh just following up on the Q3 launch timeline um could we move the QA check to Thursday morning so everyone has time to test before Friday?”",
      after: "“Hi Priya, following up on the Q3 launch timeline — could we move the QA check to Thursday morning so the team has time to test before Friday?”"
    },
    code: {
      context: "code",
      before: "“Pushed a fix for the Voice-type websocket timeout um basically added retry backoff in FastAPI and updated the LangGraph state handler.”",
      after: "“Fix: resolve Voice-type WebSocket timeout by adding exponential retry backoff in FastAPI and updating the LangGraph state handler.”"
    },
    notes: {
      context: "general",
      before: "“Okay reminders for today first ship the updated Windows setup script second test Voice-type mobile PWA on Android third share the link with Nitish.”",
      after: "• Ship updated Windows setup script\n• Test Voice-type mobile PWA on Android\n• Share the live link with Nitish"
    }
  },

  watchAppPresets: {
    whatsapp: {
      label: "WhatsApp",
      s1: "Rohan", m1: "Hey, are we still meeting at 11 a.m.?",
      s2: "Meera", m2: "Let us know once you are on your way!",
      ph: "Hold fn & speak to reply on WhatsApp…",
      lines: [
        "Stuck in traffic for 15 minutes — please start without me, I’ll ping on WhatsApp as soon as I reach!",
        "Heading out now! I’ll send the deck on WhatsApp right before we join."
      ]
    },
    slack: {
      label: "Slack #launch",
      s1: "Meera", m1: "Can someone send the final timeline for Friday? 🙏",
      s2: "Aarav", m2: "Design is polishing the onboarding steps.",
      ph: "Message #launch-crew",
      lines: [
        "Here's the plan: design wraps Wednesday, QA runs Thursday, and we ship Friday at 10 a.m. 🚀",
        "Pushed the fix for Voice-type shortcuts. Unlimited voice words synced cleanly!"
      ]
    },
    gmail: {
      label: "Gmail Compose",
      s1: "Nitish", m1: "Subject: Q3 Launch Readiness Review",
      s2: "Team", m2: "Ready for your final sign-off note.",
      ph: "Hold fn to compose your email…",
      lines: [
        "Hi Team — thanks for the push this week. We are green for Friday's release with zero server storage enabled.",
        "Could we confirm the QA checklist by 4 p.m. today? Appreciate everyone’s help!"
      ]
    }
  },

  activeBeforeAfter: "whatsapp",
  activeWatchApp: "whatsapp",
  recognition: null,
  isRecording: false,
  isLocked: false,
  holdActive: false,
  editCommandListening: false,
  manualStop: false,
  sessionStartTs: 0,
  currentSessionWords: 0,
  lastSavedText: "",
  deferredPrompt: null,
  watchLoopToken: 0,

  init() {
    this.loadState();
    this.setupSpeech();
    this.renderVocab();
    this.renderDashboard();
    this.renderLetters();
    this.updateModePills();
    this.updatePrivacyUI();
    this.updateEditScope();
    this.bindShortcuts();
    this.initLandingShowcase();
    this.initPWA();
  },

  initPWA() {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      const note = document.getElementById("dl-pwa-note");
      if (note) note.textContent = "Ready to install! Tap 'Install Mobile App' above.";
    });
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    const winCmd = document.getElementById("dl-win-cmd");
    if (winCmd && location.protocol.startsWith("http")) {
      winCmd.textContent = `irm ${location.origin}/downloads/Voice-type-Windows-Setup.ps1 | iex\n# Or double-click desktop\\Start-VoiceType.bat in your cloned folder`;
    }
  },

  async installAndroidPWA() {
    if (this.deferredPrompt) {
      this.deferredPrompt.prompt();
      try { await this.deferredPrompt.userChoice; } catch {}
      this.deferredPrompt = null;
      return;
    }
    const note = document.getElementById("dl-pwa-note");
    if (note) {
      note.innerHTML = "To install on Android/iOS: tap browser menu <strong>⋮ → Install app / Add to Home screen</strong>, or click <strong>Download Mobile HTML</strong>.";
    }
  },

  switchDownloadTab(osName) {
    const target = osName || "Android";
    document.querySelectorAll(".dl-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === target));
    ["Android", "Windows", "Mac"].forEach((k) => {
      const p = document.getElementById("dl-panel-" + k);
      if (p) p.hidden = k !== target;
    });
    const dlOs = document.getElementById("dl-os");
    if (dlOs) {
      dlOs.hidden = false;
      dlOs.textContent = `Voice-type for ${target}`;
    }
  },

  setBeforeAfter(key, btnEl) {
    const sample = this.beforeAfterSamples[key];
    if (!sample) return;
    this.activeBeforeAfter = key;
    document.querySelectorAll(".ba-tab").forEach((t) => t.classList.toggle("active", t === btnEl));
    const bEl = document.getElementById("ba-before-text");
    const aEl = document.getElementById("ba-after-text");
    if (bEl) bEl.textContent = sample.before;
    if (aEl) aEl.textContent = sample.after;
  },

  testBeforeAfterInStudio() {
    const sample = this.beforeAfterSamples[this.activeBeforeAfter] || this.beforeAfterSamples.whatsapp;
    const ctxEl = document.getElementById("vt-app-context");
    if (ctxEl) ctxEl.value = sample.context;
    this.state.settings.appContext = sample.context;
    const cleanText = sample.after.replace(/^[“"]|[”"]$/g, "");
    this.jumpTile(cleanText);
  },

  setWatchApp(appKey, btnEl) {
    if (!this.watchAppPresets[appKey]) return;
    this.activeWatchApp = appKey;
    document.querySelectorAll(".watch-tab").forEach((t) => t.classList.toggle("active", t === btnEl));
    this.watchLoopToken++;
    this.startWatchDemo(this.watchLoopToken);
  },

  openArticleModal() {
    const m = document.getElementById("vt-article-modal");
    if (m) m.classList.add("open");
  },

  closeArticleModal() {
    const m = document.getElementById("vt-article-modal");
    if (m) m.classList.remove("open");
  },

  async startWatchDemo(token) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const $ = (s) => document.querySelector(s);
    const notch = $("#notch"), fn = $("#fnkey"), hint = $("#hint"), out = $("#out"), ph = $("#ph"), composer = $("#composer");
    if (!notch || !fn || !hint || !out || !ph || !composer) return;

    const preset = this.watchAppPresets[this.activeWatchApp] || this.watchAppPresets.whatsapp;
    const lbl = $("#watch-app-label"), s1 = $("#watch-sender-1"), m1 = $("#watch-msg-1"), s2 = $("#watch-sender-2"), m2 = $("#watch-msg-2");
    if (lbl) lbl.textContent = preset.label;
    if (s1) s1.textContent = preset.s1;
    if (m1) m1.textContent = preset.m1;
    if (s2) s2.textContent = preset.s2;
    if (m2) m2.textContent = preset.m2;

    let li = 0;
    while (token === this.watchLoopToken) {
      out.textContent = "";
      ph.textContent = preset.ph;
      ph.style.display = "";
      composer.classList.add("focus");
      fn.classList.add("down");
      hint.textContent = "Listening…";
      notch.classList.add("live");
      await sleep(1600);
      if (token !== this.watchLoopToken) return;

      fn.classList.remove("down");
      hint.textContent = "Polishing…";
      notch.classList.remove("live");
      await sleep(320);
      if (token !== this.watchLoopToken) return;

      ph.style.display = "none";
      const line = preset.lines[li % preset.lines.length];
      for (let i = 1; i <= line.length; i++) {
        if (token !== this.watchLoopToken) return;
        out.textContent = line.slice(0, i);
        if (!reduce) await sleep(12 + Math.random() * 10);
      }
      const caret = document.createElement("span");
      caret.className = "caret";
      out.after(caret);
      hint.textContent = "Pasted & ready ✓";
      await sleep(2600);
      caret.remove();
      composer.classList.remove("focus");
      hint.textContent = "Hold to talk";
      li++;
      await sleep(700);
    }
  },

  initLandingShowcase() {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const $ = (s) => document.querySelector(s);

    const burger = $("#burger");
    if (burger) burger.addEventListener("click", () => $("#nav").classList.toggle("open"));
    document.querySelectorAll(".ftog").forEach((b) =>
      b.addEventListener("click", () => b.closest(".fcol").classList.toggle("open"))
    );

    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    document.querySelectorAll(".reveal, #campaign").forEach((el) => io.observe(el));

    const stage = $("#stage");
    if (stage) setTimeout(() => stage.classList.add("live"), 500);

    const camp = $("#campaign");
    if (camp) {
      let demoStarted = false;
      new IntersectionObserver((es, o) => {
        if (es[0].isIntersecting && !demoStarted) {
          demoStarted = true;
          o.disconnect();
          this.startWatchDemo(++this.watchLoopToken);
        }
      }, { threshold: 0.25 }).observe(camp);
    }

    const dial = $("#dial"), steps = [...document.querySelectorAll("#steps li")], assembleBtn = $("#assemble");
    if (dial && steps.length && assembleBtn) {
      let running = false;
      async function assemble() {
        if (running) return;
        running = true;
        dial.classList.remove("on");
        steps.forEach((s) => s.classList.remove("on"));
        await sleep(250);
        dial.classList.add("on");
        for (const s of steps) {
          s.classList.add("on");
          await sleep(450);
        }
        assembleBtn.textContent = "Run it again";
        running = false;
      }
      assembleBtn.addEventListener("click", assemble);
      new IntersectionObserver((es, o) => {
        if (es[0].isIntersecting) {
          o.disconnect();
          setTimeout(assemble, 350);
        }
      }, { threshold: 0.4 }).observe(dial);
    }

    const rewrites = {
      short: "Launch moves to Friday so QA has time.",
      friendly: "Hey all! We're nudging launch to Friday so QA has room to breathe. Thanks for the patience! 💛",
      formal: "Following careful deliberation, we have rescheduled the launch from Thursday to Friday to allow sufficient time for quality assurance.",
      bullets: "• Launch moves: Thursday → Friday\n• Reason: more time for QA\n• Decision is final",
      emoji: "📅 Launch is moving from Thursday to Friday so QA has enough time ✅🚀",
      spanish: "Después de mucho debate, movemos el lanzamiento del jueves al viernes para que QA tenga tiempo suficiente.",
      tweet: "Small change, big reason: we're shipping Friday, not Thursday. QA gets one more day to make it perfect. 🛠️",
      hype: "Big news! 🚀 Launch day is now FRIDAY. One extra day of QA means an even better release. Get ready!"
    };
    const outp = $("#outp"), tiles = [...document.querySelectorAll(".ftile")];
    if (outp && tiles.length) {
      let current = null, token = 0;
      async function showTile(k) {
        const my = ++token;
        current = k;
        outp.style.opacity = 0.4;
        await sleep(140);
        if (my !== token) return;
        outp.style.opacity = 1;
        const text = rewrites[k] || "";
        for (let i = 1; i <= text.length; i++) {
          if (my !== token) return;
          outp.textContent = text.slice(0, i);
          if (!reduce) await sleep(10 + Math.random() * 10);
        }
      }
      tiles.forEach((t) =>
        t.addEventListener("click", () => {
          tiles.forEach((o) => o.setAttribute("aria-pressed", o === t ? "true" : "false"));
          showTile(t.dataset.k);
        })
      );
      const replay = $("#replay");
      if (replay) {
        replay.addEventListener("click", () => {
          const k = current || "short";
          tiles.forEach((o) => o.setAttribute("aria-pressed", o.dataset.k === k ? "true" : "false"));
          showTile(k);
        });
      }
      const keep = $("#keep");
      if (keep) {
        keep.addEventListener("click", () => {
          token++;
          current = null;
          tiles.forEach((o) => o.setAttribute("aria-pressed", "false"));
          outp.textContent = "We have decided after a lot of discussion to move the launch from Thursday to Friday so that QA has enough time.";
        });
      }
    }

    const dlModal = document.getElementById("dl-modal");
    if (dlModal) {
      let lastFocus = null;
      const openDl = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        lastFocus = e.currentTarget;
        const osName = lastFocus && lastFocus.dataset && lastFocus.dataset.os ? lastFocus.dataset.os : "Android";
        this.switchDownloadTab(osName);
        dlModal.hidden = false;
        requestAnimationFrame(() => dlModal.classList.add("open"));
      };
      const closeDl = () => {
        dlModal.classList.remove("open");
        setTimeout(() => { dlModal.hidden = true; }, 300);
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      };
      document.querySelectorAll("[data-dl]").forEach((a) => a.addEventListener("click", openDl));
      const dlX = document.getElementById("dl-x");
      const dlGo = document.getElementById("dl-studio-go");
      if (dlX) dlX.addEventListener("click", closeDl);
      if (dlGo) dlGo.addEventListener("click", closeDl);
      dlModal.addEventListener("click", (e) => { if (e.target === dlModal) closeDl(); });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (!dlModal.hidden) closeDl();
          this.closeArticleModal();
        }
      });
    }
  },

  jumpTile(text) {
    const cleaned = this.state.settings.autoClean ? this.cleanTranscript(text) : text;
    this.appendVoiceText(cleaned);
    const key = this.todayKey();
    if (!this.state.dailyStats[key]) this.state.dailyStats[key] = { words: 0, sessions: 0, seconds: 0 };
    this.state.dailyStats[key].sessions += 1;
    this.state.dailyStats[key].seconds += 8;
    this.state.sessions.unshift({
      id: Date.now(),
      date: key,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      lang: `${this.state.settings.lang} • ${this.state.settings.appContext}`,
      words: this.countWords(cleaned),
      text: cleaned
    });
    this.saveState();
    this.showInterim("Inserted sample & updated Today's Words Dashboard ✓");
    const el = document.getElementById("studio");
    if (el) window.scrollTo({ top: el.offsetTop - 90, behavior: "smooth" });
  },

  todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  },

  loadState() {
    try {
      const raw = localStorage.getItem("voice_type_state_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        this.state = {
          dailyStats: parsed.dailyStats || {},
          sessions: parsed.sessions || [],
          letters: parsed.letters || [],
          vocab: Array.isArray(parsed.vocab) && parsed.vocab.length ? parsed.vocab : this.state.vocab,
          settings: { ...this.state.settings, ...(parsed.settings || {}) }
        };
      }
    } catch {}

    const langEl = document.getElementById("vt-lang");
    if (langEl) langEl.value = this.state.settings.lang;
    const cleanEl = document.getElementById("vt-autoclean");
    if (cleanEl) cleanEl.checked = !!this.state.settings.autoClean;
    const ctxEl = document.getElementById("vt-app-context");
    if (ctxEl) ctxEl.value = this.state.settings.appContext || "general";
  },

  saveState() {
    if (this.state.settings.ephemeralMode) {
      try { localStorage.removeItem("voice_type_state_v1"); } catch {}
    } else {
      try { localStorage.setItem("voice_type_state_v1", JSON.stringify(this.state)); } catch {}
    }
    this.renderDashboard();
  },

  setupSpeech() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      this.showInterim("Speech API unavailable here — use Chrome/Edge or Test Voice Demo & local Edit Mode!");
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalChunk += transcript + " ";
        else interim += transcript;
      }

      if (this.editCommandListening) {
        const cmdEl = document.getElementById("vt-edit-cmd");
        if (cmdEl && (interim || finalChunk)) cmdEl.value = (finalChunk || interim).trim();
        if (finalChunk.trim()) {
          this.editCommandListening = false;
          this.stopVoice();
          this.runEditCommand();
        }
        return;
      }

      this.showInterim(
        interim
          ? `Listening: "${interim}"`
          : (this.isLocked ? "Lock Mode active (unlimited hands-free)…" : "Listening continuously (unlimited mode)…")
      );

      if (finalChunk.trim()) {
        const cleaned = this.state.settings.autoClean ? this.cleanTranscript(finalChunk) : finalChunk.trim();
        this.appendVoiceText(cleaned);
      }
    };

    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        this.manualStop = true;
        this.isRecording = false;
        this.isLocked = false;
        this.editCommandListening = false;
        this.updateMicUI();
        this.showInterim("Microphone permission denied. Allow mic access in browser settings.");
      }
    };

    rec.onend = () => {
      if (this.isRecording && !this.manualStop) {
        try {
          rec.lang = this.state.settings.lang;
          rec.start();
        } catch {}
      } else {
        this.isRecording = false;
        this.updateMicUI();
      }
    };

    this.recognition = rec;
  },

  applyCustomVocabulary(text) {
    let out = text;
    for (const term of this.state.vocab) {
      if (!term) continue;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "gi");
      out = out.replace(re, term);
    }
    return out;
  },

  cleanTranscript(raw) {
    let text = raw
      .replace(/\b(um+|uh+|er+|ah+|like,?\s+you know|basically,?\s+)\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (!text) return "";

    text = this.applyCustomVocabulary(text);

    const ctx = this.state.settings.appContext || "general";
    if (ctx === "code") {
      text = text
        .replace(/\bdot\b/gi, ".")
        .replace(/\bslash\b/gi, "/")
        .replace(/\bunderscore\b/gi, "_");
    } else {
      text = text.charAt(0).toUpperCase() + text.slice(1);
      if (!/[.!?]$/.test(text)) text += ".";
    }
    return text;
  },

  appendVoiceText(chunk) {
    if (!chunk) return;
    const pad = document.getElementById("vt-pad");
    const prefix = pad.value && !/\s$/.test(pad.value) ? " " : "";
    pad.value += prefix + chunk;

    const wordsAdded = this.countWords(chunk);
    this.currentSessionWords += wordsAdded;

    const key = this.todayKey();
    if (!this.state.dailyStats[key]) {
      this.state.dailyStats[key] = { words: 0, sessions: 0, seconds: 0 };
    }
    this.state.dailyStats[key].words += wordsAdded;
    this.saveState();
    this.updatePadCounter();
  },

  countWords(str) {
    return (str || "").trim().split(/\s+/).filter(Boolean).length;
  },

  setShortcutMode(mode) {
    this.state.settings.shortcutMode = mode;
    if (mode !== "lock") this.isLocked = false;
    this.saveState();
    this.updateModePills();
    const msgMap = {
      hold: `Hold-to-Talk active — hold ${this.state.settings.holdKey} key or Hold button while speaking.`,
      toggle: `Toggle mode active — tap ${this.state.settings.toggleShortcut} to start/stop dictation.`,
      lock: `Lock mode selected — press ${this.state.settings.lockShortcut} or Lock button for long continuous recording.`
    };
    this.showInterim(msgMap[mode] || "Mode updated.");
  },

  updateModePills() {
    const cur = this.state.settings.shortcutMode || "toggle";
    document.querySelectorAll(".mode-pill").forEach((el) => {
      el.classList.toggle("active", el.dataset.mode === cur);
    });
    const noteEl = document.getElementById("d-shortcut-note");
    if (noteEl) {
      noteEl.textContent =
        cur === "hold"
          ? `Hold: ${this.state.settings.holdKey}`
          : cur === "lock"
          ? `Lock: ${this.state.settings.lockShortcut}`
          : `Toggle: ${this.state.settings.toggleShortcut}`;
    }
  },

  holdStart() {
    if (this.holdActive || this.isRecording) return;
    this.holdActive = true;
    this.setShortcutMode("hold");
    this.startVoice();
  },

  holdEnd() {
    if (!this.holdActive) return;
    this.holdActive = false;
    if (this.isRecording) this.stopVoice();
  },

  toggleLockMode() {
    if (this.isLocked && this.isRecording) {
      this.isLocked = false;
      this.stopVoice();
    } else {
      this.isLocked = true;
      this.setShortcutMode("lock");
      this.startVoice();
    }
  },

  toggleVoice() {
    if (this.isRecording) {
      this.isLocked = false;
      this.stopVoice();
    } else {
      this.startVoice();
    }
  },

  startVoice() {
    if (!this.recognition) {
      this.showInterim("SpeechRecognition API unavailable here. Try Chrome/Edge or click ⚡ Test Voice Demo!");
      return;
    }
    this.manualStop = false;
    this.isRecording = true;
    this.sessionStartTs = Date.now();
    this.currentSessionWords = 0;
    this.recognition.lang = this.state.settings.lang;
    try {
      this.recognition.start();
      this.updateMicUI();
      this.showInterim(
        this.isLocked
          ? "🔒 Lock Mode recording (unlimited) — speak long-form, tap Stop/Unlock when done."
          : "Listening continuously (unlimited mode)… Speak naturally!"
      );
    } catch {
      this.isRecording = false;
      this.updateMicUI();
    }
  },

  stopVoice() {
    this.manualStop = true;
    this.isRecording = false;
    this.isLocked = false;
    if (this.recognition) {
      try { this.recognition.stop(); } catch {}
    }
    this.updateMicUI();
    this.showInterim("Dictation paused. Click Start Speaking or Hold/Lock anytime.");

    const padText = document.getElementById("vt-pad").value.trim();
    const totalWords = this.currentSessionWords || this.countWords(padText);
    if (totalWords > 0 && padText && padText !== this.lastSavedText && !this.editCommandListening) {
      this.finalizeSession(padText, this.currentSessionWords);
      this.lastSavedText = padText;
    }
  },

  finalizeSession(text, spokenWords) {
    const words = spokenWords > 0 ? spokenWords : this.countWords(text);
    const secs = Math.max(1, Math.round((Date.now() - (this.sessionStartTs || Date.now())) / 1000));
    const key = this.todayKey();
    if (!this.state.dailyStats[key]) {
      this.state.dailyStats[key] = { words: 0, sessions: 0, seconds: 0 };
    }
    if (spokenWords === 0) {
      this.state.dailyStats[key].words += words;
    }
    this.state.dailyStats[key].sessions += 1;
    this.state.dailyStats[key].seconds += secs;

    this.state.sessions.unshift({
      id: Date.now(),
      date: key,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      lang: `${this.state.settings.lang} • ${this.state.settings.appContext}`,
      words,
      text
    });
    this.state.sessions = this.state.sessions.slice(0, 50);
    this.saveState();
  },

  logCurrentPadAsVoice() {
    const pad = document.getElementById("vt-pad");
    const txt = pad.value.trim();
    if (!txt) return;
    this.finalizeSession(txt, 0);
    this.showInterim(`Logged ${this.countWords(txt)} words to Today's Dashboard ✓`);
  },

  simulateVoiceSample() {
    const samples = [
      "Hey team, um quick update on Voice-type with Groq — unlimited voice typing works across WhatsApp, Mac, Windows, and Android today!",
      "So basically, let's ship Voice-type with FastAPI and LangGraph vocabulary support. Zero server storage keeps every message private!"
    ];
    const pickRaw = samples[Math.floor(Math.random() * samples.length)];
    const cleaned = this.state.settings.autoClean ? this.cleanTranscript(pickRaw) : pickRaw;
    this.appendVoiceText(cleaned);
    const key = this.todayKey();
    this.state.dailyStats[key].sessions += 1;
    this.state.dailyStats[key].seconds += 12;
    this.state.sessions.unshift({
      id: Date.now(),
      date: key,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      lang: `${this.state.settings.lang} • ${this.state.settings.appContext}`,
      words: this.countWords(cleaned),
      text: cleaned
    });
    this.saveState();
    this.showInterim(`Cleaned with context (${this.state.settings.appContext}) & custom vocabulary ✓`);
  },

  updateMicUI() {
    const pill = document.getElementById("vt-mic-pill");
    const btn = document.getElementById("vt-toggle-btn");
    const mobBtn = document.getElementById("vt-mobile-toggle");
    const lockBtn = document.getElementById("vt-lock-btn");
    const label = document.getElementById("vt-mic-text");
    if (pill) pill.classList.toggle("recording", this.isRecording);
    if (label) {
      label.textContent = this.isRecording
        ? (this.isLocked ? "LOCK MODE RECORDING (∞)" : "RECORDING LIVE (UNLIMITED)")
        : "READY TO DICTATE";
    }
    if (btn) {
      btn.textContent = this.isRecording ? "⏹ Stop Voice Typing" : "🎙️ Start Unlimited Voice Typing";
      btn.className = this.isRecording ? "btn btn-coral" : "btn btn-green";
    }
    if (mobBtn) {
      mobBtn.textContent = this.isRecording ? "⏹ Stop" : "🎙️ Speak";
      mobBtn.className = this.isRecording ? "btn btn-coral" : "btn btn-lilac";
    }
    if (lockBtn) {
      lockBtn.textContent = this.isLocked && this.isRecording ? "🔓 Unlock & Stop" : "🔒 Lock Mode";
    }
  },

  showInterim(msg) {
    const el = document.getElementById("vt-interim");
    if (el) el.textContent = msg;
  },

  updatePadCounter() {
    const pad = document.getElementById("vt-pad");
    const countEl = document.getElementById("vt-pad-words");
    if (pad && countEl) {
      countEl.textContent = `${this.countWords(pad.value)} words in pad`;
    }
    this.updateEditScope();
  },

  updateEditScope() {
    const pad = document.getElementById("vt-pad");
    const scopeEl = document.getElementById("vt-edit-scope");
    if (!pad || !scopeEl) return;
    const hasSel = pad.selectionEnd > pad.selectionStart;
    scopeEl.textContent = hasSel ? `Selected (${pad.selectionEnd - pad.selectionStart} chars)` : "Full Pad";
  },

  transformText(txt, modeOrCommand) {
    const cmd = (modeOrCommand || "").toLowerCase().trim();
    if (cmd === "short" || cmd.includes("short") || cmd.includes("concise") || cmd.includes("brief")) {
      const sentences = txt.split(/(?<=[.!?])\s+/).filter(Boolean);
      if (sentences.length > 1) return sentences[0];
      const words = txt.split(/\s+/);
      return words.length > 12 ? words.slice(0, Math.ceil(words.length / 2)).join(" ") + "…" : txt;
    }
    if (cmd === "bullets" || cmd.includes("bullet") || cmd.includes("list")) {
      const parts = txt
        .split(/(?<=[.!?])\s+|,\s+(?=we |and |also )/i)
        .map((s) => s.replace(/^•\s*/, "").trim())
        .filter(Boolean);
      return parts.map((p) => "• " + p).join("\n");
    }
    if (cmd === "formal" || cmd.includes("formal") || cmd.includes("professional")) {
      return this.applyCustomVocabulary(
        txt
          .replace(/\bHey\b/gi, "Hello")
          .replace(/\bquick update\b/gi, "brief status update")
          .replace(/!/g, ".")
      );
    }
    if (cmd === "friendly" || cmd.includes("friend") || cmd.includes("warm") || cmd.includes("casual")) {
      return txt.startsWith("Hey!") ? txt : "Hey! " + txt + " 😊";
    }
    return this.cleanTranscript(txt);
  },

  async applyRemoteCleanupIfConfigured(text, instruction) {
    const { cleanupProvider, apiEndpoint, apiKey, cleanupModel } = this.state.settings;
    if (cleanupProvider === "local-rules") return null;
    if (cleanupProvider !== "ollama" && !apiKey) return null;
    if (!apiEndpoint) return null;

    try {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
      const res = await fetch(apiEndpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: cleanupModel || "openai/gpt-oss-20b",
          messages: [
            {
              role: "system",
              content: `You edit voice dictation. App context: ${this.state.settings.appContext}. Custom vocabulary: ${this.state.vocab.join(", ")}. Return ONLY the rewritten text.`
            },
            { role: "user", content: `Instruction: ${instruction}\n\nText:\n${text}` }
          ],
          temperature: 0.2
        })
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.choices?.[0]?.message?.content?.trim() || null;
    } catch {
      return null;
    }
  },

  async applyEditToSelectionOrPad(modeOrCommand, btnEl) {
    const pad = document.getElementById("vt-pad");
    if (!pad) return;
    const start = pad.selectionStart || 0;
    const end = pad.selectionEnd || 0;
    const hasSel = end > start;
    const target = hasSel ? pad.value.slice(start, end) : pad.value.trim();
    if (!target.trim()) return;

    document.querySelectorAll(".tone-chip").forEach((c) => c.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");

    let rewritten = await this.applyRemoteCleanupIfConfigured(target, modeOrCommand);
    if (!rewritten) {
      rewritten = this.transformText(target, modeOrCommand);
    }

    if (hasSel) {
      pad.value = pad.value.slice(0, start) + rewritten + pad.value.slice(end);
      pad.setSelectionRange(start, start + rewritten.length);
    } else {
      pad.value = rewritten;
    }

    this.updatePadCounter();
    this.showInterim(`Applied Edit Mode (${hasSel ? "selection" : "full pad"}): ${modeOrCommand} ✓`);
  },

  rewriteTone(mode, btnEl) {
    this.applyEditToSelectionOrPad(mode, btnEl);
  },

  runEditCommand() {
    const cmdInput = document.getElementById("vt-edit-cmd");
    if (!cmdInput) return;
    const cmd = cmdInput.value.trim();
    if (!cmd) return;
    this.applyEditToSelectionOrPad(cmd, null);
  },

  speakEditCommand() {
    if (!this.recognition) {
      this.showInterim("Speech API unavailable here — type your command (e.g. 'make this shorter') and click Apply Edit!");
      return;
    }
    this.editCommandListening = true;
    this.showInterim("🎙️ Speak your Edit Mode command (e.g. 'make this shorter' or 'turn this into bullets')…");
    this.startVoice();
  },

  addVocabTerm() {
    const inp = document.getElementById("vt-vocab-input");
    if (!inp) return;
    const raw = inp.value.trim();
    if (!raw) return;
    const terms = raw.split(",").map((s) => s.trim()).filter(Boolean);
    for (const t of terms) {
      if (!this.state.vocab.some((v) => v.toLowerCase() === t.toLowerCase())) {
        this.state.vocab.push(t);
      }
    }
    inp.value = "";
    this.saveState();
    this.renderVocab();
    this.showInterim(`Added custom vocabulary: ${terms.join(", ")} ✓`);
  },

  removeVocabTerm(idx) {
    this.state.vocab.splice(idx, 1);
    this.saveState();
    this.renderVocab();
  },

  renderVocab() {
    const wrap = document.getElementById("vt-vocab-list");
    if (!wrap) return;
    wrap.innerHTML = this.state.vocab
      .map(
        (term, i) =>
          `<span class="vocab-tag">${term}<button type="button" aria-label="Remove ${term}" onclick="VoiceTypeApp.removeVocabTerm(${i})">×</button></span>`
      )
      .join("");
  },

  changeContext(val) {
    this.state.settings.appContext = val;
    this.saveState();
    this.showInterim(`Nearby App Context set to: ${val}`);
  },

  copyPad() {
    const pad = document.getElementById("vt-pad");
    if (!pad || !pad.value) return;
    if (navigator.clipboard) navigator.clipboard.writeText(pad.value).catch(() => {});
    this.showInterim("Copied transcript to clipboard ✓");
  },

  clearPad() {
    document.getElementById("vt-pad").value = "";
    this.updatePadCounter();
  },

  saveAsLetter() {
    const txt = document.getElementById("vt-pad").value.trim();
    if (!txt) return;
    this.state.letters.unshift({
      id: Date.now(),
      title: txt.split(/\s+/).slice(0, 5).join(" ") + "…",
      date: new Date().toLocaleDateString(),
      text: txt
    });
    this.saveState();
    this.renderLetters();
    this.showInterim("Saved to Paper Letters Desk ✓");
  },

  renderLetters() {
    const grid = document.getElementById("vt-letters-grid");
    if (!grid) return;
    if (this.state.letters.length === 0) {
      grid.innerHTML = `<div class="letter-sheet"><div style="font-size:12.5px; color:var(--muted);">No saved letters yet. Dictate above and click "Save Letter".</div></div>`;
      return;
    }
    grid.innerHTML = this.state.letters
      .map(
        (l) => `
      <div class="letter-sheet">
        <div style="font-size:11px; color:var(--muted); margin-bottom:4px;">${l.date} • ${this.countWords(l.text)} words</div>
        <strong style="font-family:var(--serif); font-size:18px; display:block; margin-bottom:6px;">${l.title}</strong>
        <p style="font-size:13.5px; color:var(--ink); margin:0 0 10px; white-space:pre-line;">${l.text.slice(0, 140)}${l.text.length > 140 ? "…" : ""}</p>
        <button class="tone-chip" type="button" onclick="VoiceTypeApp.loadLetter(${l.id})">Open in Pad</button>
      </div>
    `
      )
      .join("");
  },

  loadLetter(id) {
    const found = this.state.letters.find((l) => l.id === id);
    if (!found) return;
    document.getElementById("vt-pad").value = found.text;
    this.updatePadCounter();
    window.scrollTo({ top: document.getElementById("studio").offsetTop - 90, behavior: "smooth" });
  },

  renderDashboard() {
    const key = this.todayKey();
    const today = this.state.dailyStats[key] || { words: 0, sessions: 0, seconds: 0 };
    const totalAll = Object.values(this.state.dailyStats).reduce((s, d) => s + (d.words || 0), 0);
    const minsSaved = Math.max(0, Math.round(today.words / 40 - today.seconds / 60));

    const setEl = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    setEl("d-today-words", today.words.toLocaleString());
    setEl("vt-mobile-words", today.words.toLocaleString());
    setEl("d-today-sessions", `${today.sessions}`);
    setEl("d-all-words", totalAll.toLocaleString());
    setEl("d-time-saved", `${minsSaved} min`);

    const chart = document.getElementById("vt-week-chart");
    if (chart) {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        const w = (this.state.dailyStats[k] || {}).words || 0;
        days.push({
          lbl: i === 0 ? "Today" : dt.toLocaleDateString([], { weekday: "short" }).slice(0, 2),
          words: w,
          isToday: i === 0
        });
      }
      const maxW = Math.max(50, ...days.map((d) => d.words));
      chart.innerHTML = days
        .map((d) => {
          const pct = Math.max(4, Math.round((d.words / maxW) * 100));
          return `
          <div class="bar-col ${d.isToday ? "is-today" : ""}">
            <span class="bar-num">${d.words}</span>
            <div class="bar-fill" style="height:${pct}%;"></div>
            <span class="bar-lbl">${d.lbl}</span>
          </div>
        `;
        })
        .join("");
    }

    const logEl = document.getElementById("vt-session-log");
    if (logEl) {
      const todayLogs = this.state.sessions.filter((s) => s.date === key);
      if (todayLogs.length === 0) {
        logEl.innerHTML = `<div style="font-size:12.5px; color:var(--muted);">No voice sessions logged today yet. Start speaking to track your words!</div>`;
      } else {
        logEl.innerHTML = todayLogs
          .map(
            (s) => `
          <div class="log-item">
            <div class="log-item-head">
              <span>${s.time} • ${s.lang}</span>
              <strong>${s.words} words</strong>
            </div>
            <div>${s.text.slice(0, 110)}${s.text.length > 110 ? "…" : ""}</div>
          </div>
        `
          )
          .join("");
      }
    }
  },

  changeLang(val) {
    this.state.settings.lang = val;
    this.saveState();
  },

  toggleAutoClean(checked) {
    this.state.settings.autoClean = checked;
    this.saveState();
  },

  applyProviderPreset(kind, val) {
    if (kind === "stt") {
      const modelEl = document.getElementById("set-stt-model");
      const epEl = document.getElementById("set-stt-endpoint");
      if (val === "groq") {
        modelEl.value = "whisper-large-v3";
        epEl.value = "https://api.groq.com/openai/v1/audio/transcriptions";
      } else if (val === "openai") {
        modelEl.value = "gpt-4o-mini-transcribe";
        epEl.value = "https://api.openai.com/v1/audio/transcriptions";
      } else if (val === "local-whisper") {
        modelEl.value = "faster-whisper-large-v3";
        epEl.value = "http://localhost:8000/v1/audio/transcriptions";
      } else {
        modelEl.value = "Web Speech API (Local Browser)";
        epEl.value = "";
      }
    } else {
      const modelEl = document.getElementById("set-cleanup-model");
      const epEl = document.getElementById("set-endpoint");
      if (val === "groq") {
        modelEl.value = "openai/gpt-oss-20b";
        epEl.value = "https://api.groq.com/openai/v1/chat/completions";
      } else if (val === "openai") {
        modelEl.value = "gpt-4o-mini";
        epEl.value = "https://api.openai.com/v1/chat/completions";
      } else if (val === "ollama") {
        modelEl.value = "llama3.2";
        epEl.value = "http://localhost:11434/v1/chat/completions";
      } else {
        modelEl.value = "Built-in Rule Cleanup";
        epEl.value = "";
      }
    }
  },

  openSettings() {
    const s = this.state.settings;
    document.getElementById("vt-settings-modal").classList.add("open");
    document.getElementById("set-stt-provider").value = s.sttProvider || "groq";
    document.getElementById("set-stt-model").value = s.sttModel || "whisper-large-v3";
    document.getElementById("set-stt-endpoint").value = s.sttEndpoint || "";
    document.getElementById("set-cleanup-provider").value = s.cleanupProvider || "groq";
    document.getElementById("set-cleanup-model").value = s.cleanupModel || "openai/gpt-oss-20b";
    document.getElementById("set-endpoint").value = s.apiEndpoint || "";
    document.getElementById("set-key").value = s.apiKey || "";
    document.getElementById("set-hold-key").value = s.holdKey || "Alt";
    document.getElementById("set-toggle-shortcut").value = s.toggleShortcut || "Ctrl+Shift+Space";
    document.getElementById("set-lock-shortcut").value = s.lockShortcut || "Ctrl+Alt+Space";
    document.getElementById("set-ephemeral").checked = !!s.ephemeralMode;
  },

  closeSettings() {
    document.getElementById("vt-settings-modal").classList.remove("open");
  },

  saveSettings(e) {
    e.preventDefault();
    const s = this.state.settings;
    s.sttProvider = document.getElementById("set-stt-provider").value;
    s.sttModel = document.getElementById("set-stt-model").value.trim();
    s.sttEndpoint = document.getElementById("set-stt-endpoint").value.trim();
    s.cleanupProvider = document.getElementById("set-cleanup-provider").value;
    s.cleanupModel = document.getElementById("set-cleanup-model").value.trim();
    s.apiEndpoint = document.getElementById("set-endpoint").value.trim();
    s.apiKey = document.getElementById("set-key").value.trim();
    s.holdKey = document.getElementById("set-hold-key").value;
    s.toggleShortcut = document.getElementById("set-toggle-shortcut").value;
    s.lockShortcut = document.getElementById("set-lock-shortcut").value;
    s.ephemeralMode = document.getElementById("set-ephemeral").checked;

    this.saveState();
    this.updateModePills();
    this.updatePrivacyUI();
    this.closeSettings();
    this.showInterim(`Settings updated (${s.sttProvider} / ${s.cleanupProvider}) ✓`);
  },

  updatePrivacyUI() {
    const badge = document.getElementById("vt-privacy-indicator");
    const note = document.getElementById("d-storage-note");
    const isEph = !!this.state.settings.ephemeralMode;
    if (badge) {
      badge.textContent = isEph
        ? "🫧 Zero-Data Ephemeral Mode ON (Nothing stored after closing)"
        : "💾 Local-Only Tracking Active (Zero Server — Toggle Ephemeral in Settings)";
    }
    if (note) {
      note.textContent = isEph ? "Ephemeral RAM only (wipes on close)" : "Zero external server — local only";
    }
  },

  eraseAllData() {
    try { localStorage.removeItem("voice_type_state_v1"); } catch {}
    this.state.dailyStats = {};
    this.state.sessions = [];
    this.state.letters = [];
    document.getElementById("vt-pad").value = "";
    this.renderDashboard();
    this.renderLetters();
    this.updatePadCounter();
    this.closeSettings();
    this.showInterim("All local data erased cleanly ✓");
  },

  bindShortcuts() {
    document.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) && e.key !== "Escape") {
        if (!(e.ctrlKey && e.code === "Space")) return;
      }

      const toggleCfg = this.state.settings.toggleShortcut || "Ctrl+Shift+Space";
      const lockCfg = this.state.settings.lockShortcut || "Ctrl+Alt+Space";

      if (
        (toggleCfg === "Ctrl+Shift+Space" && e.ctrlKey && e.shiftKey && e.code === "Space") ||
        (toggleCfg === "Alt+Space" && e.altKey && !e.ctrlKey && e.code === "Space")
      ) {
        e.preventDefault();
        this.setShortcutMode("toggle");
        this.toggleVoice();
        return;
      }

      if (
        (lockCfg === "Ctrl+Alt+Space" && e.ctrlKey && e.altKey && e.code === "Space") ||
        (lockCfg === "Ctrl+Shift+L" && e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "l")
      ) {
        e.preventDefault();
        this.toggleLockMode();
        return;
      }

      const holdKey = this.state.settings.holdKey || "Alt";
      if (!e.repeat && ((holdKey === "Alt" && e.key === "Alt" && !e.ctrlKey) || e.code === holdKey)) {
        if (this.state.settings.shortcutMode === "hold") {
          e.preventDefault();
          this.holdStart();
        }
      }
    });

    document.addEventListener("keyup", (e) => {
      const holdKey = this.state.settings.holdKey || "Alt";
      if (this.holdActive && ((holdKey === "Alt" && e.key === "Alt") || e.code === holdKey)) {
        this.holdEnd();
      }
    });
  }
};

window.addEventListener("DOMContentLoaded", () => VoiceTypeApp.init());
