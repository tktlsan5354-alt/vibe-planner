const STORAGE_KEY = "summerStudyPlannerData";

const DEFAULT_DATA = {
  goal: "",
  timerLogs: [],
  codeNotes: [],
  markdownNotes: [],
  galleryImages: []
};

const TIMER_MODES = {
  focus: { label: "집중", minutes: 25, logType: "pomodoro" },
  shortBreak: { label: "짧은 휴식", minutes: 5, logType: "shortBreak" },
  longBreak: { label: "긴 휴식", minutes: 15, logType: "longBreak" },
  custom: { label: "일반", minutes: 30, logType: "custom" }
};

let data = loadData();
let currentMode = "focus";
let remainingSeconds = TIMER_MODES.focus.minutes * 60;
let timerId = null;
let isRunning = false;
let selectedImageData = "";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const elements = {
  todayText: $("#todayText"),
  goalInput: $("#goalInput"),
  saveGoalBtn: $("#saveGoalBtn"),
  timerDisplay: $("#timerDisplay"),
  timerModeBadge: $("#timerModeBadge"),
  modeButtons: $$(".mode-btn"),
  customTimeBox: $("#customTimeBox"),
  customMinutes: $("#customMinutes"),
  startPauseBtn: $("#startPauseBtn"),
  resetTimerBtn: $("#resetTimerBtn"),
  pomodoroCount: $("#pomodoroCount"),
  todayMinutes: $("#todayMinutes"),
  timerLogList: $("#timerLogList"),
  clearLogsBtn: $("#clearLogsBtn"),
  tabButtons: $$(".tab-btn"),
  codePanel: $("#codePanel"),
  markdownPanel: $("#markdownPanel"),
  codeTitle: $("#codeTitle"),
  codeLanguage: $("#codeLanguage"),
  codeEditor: $("#codeEditor"),
  saveCodeBtn: $("#saveCodeBtn"),
  copyCodeBtn: $("#copyCodeBtn"),
  clearCodeBtn: $("#clearCodeBtn"),
  deleteAllCodeBtn: $("#deleteAllCodeBtn"),
  codeNoteList: $("#codeNoteList"),
  markdownTitle: $("#markdownTitle"),
  markdownEditor: $("#markdownEditor"),
  markdownPreview: $("#markdownPreview"),
  saveMarkdownBtn: $("#saveMarkdownBtn"),
  clearMarkdownBtn: $("#clearMarkdownBtn"),
  deleteAllMarkdownBtn: $("#deleteAllMarkdownBtn"),
  markdownNoteList: $("#markdownNoteList"),
  imageTitle: $("#imageTitle"),
  imageInput: $("#imageInput"),
  imagePreviewBox: $("#imagePreviewBox"),
  addImageBtn: $("#addImageBtn"),
  deleteAllImagesBtn: $("#deleteAllImagesBtn"),
  galleryGrid: $("#galleryGrid"),
  toast: $("#toast")
};

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...DEFAULT_DATA, ...JSON.parse(saved) } : { ...DEFAULT_DATA };
  } catch (error) {
    console.error("데이터를 불러오지 못했습니다.", error);
    return { ...DEFAULT_DATA };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getKoreanDateTime() {
  return new Date().toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 1800);
}

function formatSeconds(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = Math.floor(totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function getModeMinutes(mode) {
  if (mode === "custom") {
    const minutes = Number(elements.customMinutes.value);
    return Number.isFinite(minutes) && minutes > 0 ? Math.min(minutes, 180) : 30;
  }
  return TIMER_MODES[mode].minutes;
}

function setTimerMode(mode) {
  stopTimer();
  currentMode = mode;
  remainingSeconds = getModeMinutes(mode) * 60;

  elements.modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });

  elements.customTimeBox.classList.toggle("show", mode === "custom");
  elements.timerModeBadge.textContent = TIMER_MODES[mode].label;
  renderTimer();
}

function renderTimer() {
  elements.timerDisplay.textContent = formatSeconds(remainingSeconds);
  elements.startPauseBtn.textContent = isRunning ? "일시정지" : "시작";
}

function startTimer() {
  if (isRunning) return;
  isRunning = true;
  renderTimer();

  timerId = window.setInterval(() => {
    remainingSeconds -= 1;
    renderTimer();

    if (remainingSeconds <= 0) {
      completeTimer();
    }
  }, 1000);
}

function stopTimer() {
  isRunning = false;
  window.clearInterval(timerId);
  timerId = null;
  renderTimer();
}

function resetTimer() {
  stopTimer();
  remainingSeconds = getModeMinutes(currentMode) * 60;
  renderTimer();
}

function completeTimer() {
  stopTimer();
  const minutes = getModeMinutes(currentMode);
  const modeInfo = TIMER_MODES[currentMode];

  data.timerLogs.unshift({
    id: createId(),
    date: getTodayKey(),
    createdAt: getKoreanDateTime(),
    minutes,
    type: modeInfo.logType,
    label: modeInfo.label
  });

  data.timerLogs = data.timerLogs.slice(0, 100);
  saveData();
  renderTimerStats();
  renderTimerLogs();
  showToast(`${modeInfo.label} 타이머가 완료되었습니다!`);

  if (currentMode === "focus") {
    const focusCount = data.timerLogs.filter((log) => log.date === getTodayKey() && log.type === "pomodoro").length;
    setTimerMode(focusCount % 4 === 0 ? "longBreak" : "shortBreak");
  } else {
    resetTimer();
  }
}

function renderTimerStats() {
  const today = getTodayKey();
  const todayLogs = data.timerLogs.filter((log) => log.date === today);
  const focusLogs = todayLogs.filter((log) => log.type === "pomodoro");
  const totalMinutes = focusLogs.reduce((sum, log) => sum + Number(log.minutes || 0), 0);

  elements.pomodoroCount.textContent = `${focusLogs.length}회`;
  elements.todayMinutes.textContent = `${totalMinutes}분`;
}

function renderTimerLogs() {
  elements.timerLogList.innerHTML = data.timerLogs.slice(0, 8).map((log) => `
    <li>
      <strong>${escapeHTML(log.label)} ${Number(log.minutes || 0)}분</strong><br />
      <span>${escapeHTML(log.createdAt)}</span>
    </li>
  `).join("");
}

function switchTab(tabName) {
  elements.tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabName);
  });
  elements.codePanel.classList.toggle("active", tabName === "code");
  elements.markdownPanel.classList.toggle("active", tabName === "markdown");
}

function saveCodeNote() {
  const title = elements.codeTitle.value.trim();
  const code = elements.codeEditor.value.trim();
  const language = elements.codeLanguage.value;

  if (!title || !code) {
    showToast("코드 제목과 내용을 입력해주세요.");
    return;
  }

  data.codeNotes.unshift({
    id: createId(),
    title,
    language,
    code,
    createdAt: getKoreanDateTime()
  });
  saveData();
  renderCodeNotes();
  elements.codeTitle.value = "";
  elements.codeEditor.value = "";
  showToast("코드 노트를 저장했습니다.");
}

async function copyCode() {
  const code = elements.codeEditor.value;
  if (!code.trim()) {
    showToast("복사할 코드가 없습니다.");
    return;
  }

  try {
    await navigator.clipboard.writeText(code);
    showToast("코드를 복사했습니다.");
  } catch {
    elements.codeEditor.select();
    document.execCommand("copy");
    showToast("코드를 복사했습니다.");
  }
}

function renderCodeNotes() {
  elements.codeNoteList.innerHTML = data.codeNotes.map((note) => `
    <article class="note-item">
      <header>
        <div>
          <strong>${escapeHTML(note.title)}</strong>
          <small>${escapeHTML(note.language)} · ${escapeHTML(note.createdAt)}</small>
        </div>
      </header>
      <div class="note-actions">
        <button data-action="load-code" data-id="${note.id}">불러오기</button>
        <button class="delete-btn" data-action="delete-code" data-id="${note.id}">삭제</button>
      </div>
    </article>
  `).join("");
}

function simpleMarkdownToHTML(markdown) {
  const escaped = escapeHTML(markdown);
  const lines = escaped.split("\n");
  let html = "";
  let inList = false;
  let inCode = false;

  lines.forEach((line) => {
    if (line.trim().startsWith("```")) {
      html += inCode ? "</code></pre>" : "<pre><code>";
      inCode = !inCode;
      return;
    }

    if (inCode) {
      html += `${line}\n`;
      return;
    }

    const formattedLine = line
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.*?)`/g, "<code>$1</code>");

    if (formattedLine.startsWith("### ")) {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<h3>${formattedLine.slice(4)}</h3>`;
    } else if (formattedLine.startsWith("## ")) {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<h2>${formattedLine.slice(3)}</h2>`;
    } else if (formattedLine.startsWith("# ")) {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<h1>${formattedLine.slice(2)}</h1>`;
    } else if (formattedLine.startsWith("- ")) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${formattedLine.slice(2)}</li>`;
    } else if (formattedLine.trim() === "") {
      if (inList) { html += "</ul>"; inList = false; }
      html += "<br />";
    } else {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<p>${formattedLine}</p>`;
    }
  });

  if (inList) html += "</ul>";
  if (inCode) html += "</code></pre>";
  return html;
}

function renderMarkdownPreview() {
  const markdown = elements.markdownEditor.value.trim();
  elements.markdownPreview.innerHTML = markdown
    ? simpleMarkdownToHTML(markdown)
    : "<p>마크다운을 입력하면 이곳에 미리보기가 표시됩니다.</p>";
}

function saveMarkdownNote() {
  const title = elements.markdownTitle.value.trim();
  const content = elements.markdownEditor.value.trim();

  if (!title || !content) {
    showToast("마크다운 제목과 내용을 입력해주세요.");
    return;
  }

  data.markdownNotes.unshift({
    id: createId(),
    title,
    content,
    createdAt: getKoreanDateTime()
  });
  saveData();
  renderMarkdownNotes();
  elements.markdownTitle.value = "";
  elements.markdownEditor.value = "";
  renderMarkdownPreview();
  showToast("마크다운 노트를 저장했습니다.");
}

function renderMarkdownNotes() {
  elements.markdownNoteList.innerHTML = data.markdownNotes.map((note) => `
    <article class="note-item">
      <header>
        <div>
          <strong>${escapeHTML(note.title)}</strong>
          <small>${escapeHTML(note.createdAt)}</small>
        </div>
      </header>
      <div class="note-actions">
        <button data-action="load-markdown" data-id="${note.id}">불러오기</button>
        <button class="delete-btn" data-action="delete-markdown" data-id="${note.id}">삭제</button>
      </div>
    </article>
  `).join("");
}

function handleImageSelect(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showToast("이미지 파일만 선택할 수 있습니다.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    selectedImageData = reader.result;
    elements.imagePreviewBox.innerHTML = `<img src="${selectedImageData}" alt="선택한 이미지 미리보기" />`;
  };
  reader.readAsDataURL(file);
}

function addGalleryImage() {
  const title = elements.imageTitle.value.trim();
  if (!title || !selectedImageData) {
    showToast("이미지 제목과 파일을 선택해주세요.");
    return;
  }

  data.galleryImages.unshift({
    id: createId(),
    title,
    imageData: selectedImageData,
    createdAt: getKoreanDateTime()
  });

  saveData();
  renderGallery();
  elements.imageTitle.value = "";
  elements.imageInput.value = "";
  selectedImageData = "";
  elements.imagePreviewBox.textContent = "선택한 이미지 미리보기";
  showToast("이미지를 갤러리에 추가했습니다.");
}

function renderGallery() {
  elements.galleryGrid.innerHTML = data.galleryImages.map((image) => `
    <article class="gallery-item">
      <img src="${image.imageData}" alt="${escapeHTML(image.title)}" />
      <header>
        <div>
          <strong>${escapeHTML(image.title)}</strong>
          <small>${escapeHTML(image.createdAt)}</small>
        </div>
        <button class="delete-btn" data-action="delete-image" data-id="${image.id}">삭제</button>
      </header>
    </article>
  `).join("");
}

function deleteItem(collectionName, id) {
  data[collectionName] = data[collectionName].filter((item) => item.id !== id);
  saveData();
}

function bindEvents() {
  elements.saveGoalBtn.addEventListener("click", () => {
    data.goal = elements.goalInput.value.trim();
    saveData();
    showToast("오늘의 목표를 저장했습니다.");
  });

  elements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => setTimerMode(button.dataset.mode));
  });

  elements.customMinutes.addEventListener("change", () => {
    if (currentMode === "custom") resetTimer();
  });

  elements.startPauseBtn.addEventListener("click", () => {
    isRunning ? stopTimer() : startTimer();
  });

  elements.resetTimerBtn.addEventListener("click", resetTimer);

  elements.clearLogsBtn.addEventListener("click", () => {
    if (!confirm("타이머 기록을 모두 삭제할까요?")) return;
    data.timerLogs = [];
    saveData();
    renderTimerStats();
    renderTimerLogs();
    showToast("타이머 기록을 삭제했습니다.");
  });

  elements.tabButtons.forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  elements.saveCodeBtn.addEventListener("click", saveCodeNote);
  elements.copyCodeBtn.addEventListener("click", copyCode);
  elements.clearCodeBtn.addEventListener("click", () => {
    elements.codeTitle.value = "";
    elements.codeEditor.value = "";
  });

  elements.deleteAllCodeBtn.addEventListener("click", () => {
    if (!confirm("저장된 코드 노트를 모두 삭제할까요?")) return;
    data.codeNotes = [];
    saveData();
    renderCodeNotes();
  });

  elements.codeNoteList.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "load-code") {
      const note = data.codeNotes.find((item) => item.id === id);
      if (!note) return;
      elements.codeTitle.value = note.title;
      elements.codeLanguage.value = note.language;
      elements.codeEditor.value = note.code;
      showToast("코드 노트를 불러왔습니다.");
    }

    if (action === "delete-code") {
      deleteItem("codeNotes", id);
      renderCodeNotes();
    }
  });

  elements.markdownEditor.addEventListener("input", renderMarkdownPreview);
  elements.saveMarkdownBtn.addEventListener("click", saveMarkdownNote);
  elements.clearMarkdownBtn.addEventListener("click", () => {
    elements.markdownTitle.value = "";
    elements.markdownEditor.value = "";
    renderMarkdownPreview();
  });

  elements.deleteAllMarkdownBtn.addEventListener("click", () => {
    if (!confirm("저장된 마크다운 노트를 모두 삭제할까요?")) return;
    data.markdownNotes = [];
    saveData();
    renderMarkdownNotes();
  });

  elements.markdownNoteList.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "load-markdown") {
      const note = data.markdownNotes.find((item) => item.id === id);
      if (!note) return;
      elements.markdownTitle.value = note.title;
      elements.markdownEditor.value = note.content;
      renderMarkdownPreview();
      showToast("마크다운 노트를 불러왔습니다.");
    }

    if (action === "delete-markdown") {
      deleteItem("markdownNotes", id);
      renderMarkdownNotes();
    }
  });

  elements.imageInput.addEventListener("change", handleImageSelect);
  elements.addImageBtn.addEventListener("click", addGalleryImage);

  elements.deleteAllImagesBtn.addEventListener("click", () => {
    if (!confirm("갤러리 이미지를 모두 삭제할까요?")) return;
    data.galleryImages = [];
    saveData();
    renderGallery();
  });

  elements.galleryGrid.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.dataset.action !== "delete-image") return;
    deleteItem("galleryImages", button.dataset.id);
    renderGallery();
  });
}

function init() {
  elements.todayText.textContent = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  });
  elements.goalInput.value = data.goal || "";
  bindEvents();
  renderTimer();
  renderTimerStats();
  renderTimerLogs();
  renderCodeNotes();
  renderMarkdownNotes();
  renderMarkdownPreview();
  renderGallery();
}

init();
