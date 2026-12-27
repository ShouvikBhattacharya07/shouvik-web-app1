// ==================== SHARED 15 OLQs & CONFIG ====================
const ALL_15_OLQS = [
  "Effective Intelligence",
  "Reasoning Ability",
  "Organizing Ability",
  "Power of Expression",
  "Social Adaptability",
  "Cooperation",
  "Sense of Responsibility",
  "Initiative",
  "Self-Confidence",
  "Speed of Decision",
  "Ability to Influence the Group",
  "Liveliness",
  "Determination",
  "Courage",
  "Stamina"
];

const API_KEY_STORAGE = "ssb_gemini_api_key_v1";
const SESSION_HISTORY_KEY = "ssb_session_history_v1";
const MAX_SAVED_SESSIONS = 30;

const apiKeyInput = document.getElementById("api-key-input");
apiKeyInput.value = localStorage.getItem(API_KEY_STORAGE) || "";
apiKeyInput.addEventListener("change", () => {
  localStorage.setItem(API_KEY_STORAGE, apiKeyInput.value.trim());
});

// ==================== SESSION HISTORY STORAGE ====================
function getSessionHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SESSION_HISTORY_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessionToHistory(moduleCode, moduleName, evalData) {
  const history = getSessionHistory();
  const record = {
    id: `${moduleCode}_${Date.now()}`,
    module: moduleCode,
    moduleName,
    timestamp: new Date().toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }),
    ratingOutOf10: Number(evalData.ratingOutOf10) || 0,
    summary: evalData.summary || "",
    improvementTip: evalData.improvementTip || "",
    scoresByOlq: Array.isArray(evalData.scoresByOlq) ? evalData.scoresByOlq : [],
    notesByOlq: evalData.notesByOlq || {}
  };

  const updated = [record, ...history].slice(0, MAX_SAVED_SESSIONS);
  localStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(updated));
}

// ==================== AUDIO, FORMAT & STORAGE HELPERS ====================
function playBeep(frequency = 750, durationMs = 180) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.14;

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();
    setTimeout(() => {
      oscillator.stop();
      ctx.close();
    }, durationMs);
  } catch {
    // Ignore audio errors
  }
}

function formatMMSS(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function countWords(text) {
  return (text || "").trim().split(/\s+/).filter(Boolean).length;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function detectTextOlqs(seedOlqs, text, isBlank) {
  const matched = new Set(seedOlqs);
  if (isBlank || !text || text === "(Written on notebook)") {
    return Array.from(matched).slice(0, 4);
  }

  const lower = text.toLowerCase();
  const keywordRules = [
    { olq: "Cooperation", keys: ["team", "together", "group", "help", "support", "partner", "colleague", "others", "society", "villagers", "crew"] },
    { olq: "Initiative", keys: ["start", "step up", "lead", "first", "initiate", "proactive", "immediately", "take charge", "organized"] },
    { olq: "Effective Intelligence", keys: ["plan", "solve", "practical", "solution", "analyze", "organize", "assess", "alternative"] },
    { olq: "Reasoning Ability", keys: ["because", "therefore", "reason", "logic", "cause", "since", "figure out", "impact", "due to"] },
    { olq: "Organizing Ability", keys: ["schedule", "assign", "coordinate", "manage", "system", "divide", "arrange", "structure", "assigned"] },
    { olq: "Power of Expression", keys: ["communicate", "explain", "clear", "express", "discuss", "inform", "brief", "conclusion", "convinced"] },
    { olq: "Social Adaptability", keys: ["adjust", "adapt", "environment", "diverse", "calm", "listen", "local", "inclusive"] },
    { olq: "Sense of Responsibility", keys: ["duty", "own", "accountable", "responsible", "commit", "honest", "report", "citizen"] },
    { olq: "Self-Confidence", keys: ["confident", "capable", "believe", "sure", "stand", "trust myself", "steadily"] },
    { olq: "Speed of Decision", keys: ["decide", "quickly", "prompt", "timely", "immediate", "at once", "fast"] },
    { olq: "Ability to Influence the Group", keys: ["guide", "motivate", "inspire", "convince", "lead", "encourage", "calm them", "united"] },
    { olq: "Liveliness", keys: ["cheerful", "positive", "energetic", "enthusiasm", "smile", "optimistic", "morale"] },
    { olq: "Determination", keys: ["determined", "persist", "never give up", "resolve", "focused", "commit", "continue", "completed"] },
    { olq: "Courage", keys: ["brave", "courage", "fearless", "risk", "face", "stand up", "danger"] },
    { olq: "Stamina", keys: ["endure", "long", "steady", "pressure", "fatigue", "patient", "calm"] }
  ];

  keywordRules.forEach((rule) => {
    if (rule.keys.some((k) => lower.includes(k))) {
      matched.add(rule.olq);
    }
  });

  return Array.from(matched).slice(0, 4);
}

function buildRadarChart(canvasId, existingChart, data, labelText, onPointSelect = null) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof Chart === "undefined") return null;

  if (existingChart) {
    existingChart.destroy();
  }

  return new Chart(canvas.getContext("2d"), {
    type: "radar",
    data: {
      labels: ALL_15_OLQS,
      datasets: [
        {
          label: labelText,
          data: data.scoresByOlq,
          fill: true,
          backgroundColor: "rgba(138, 184, 104, 0.24)",
          borderColor: "#96c772",
          borderWidth: 2,
          pointBackgroundColor: "#facc15",
          pointBorderColor: "#111815",
          pointRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_event, elements) => {
        if (onPointSelect && elements && elements.length > 0) {
          const idx = elements[0].index;
          onPointSelect(ALL_15_OLQS[idx], idx);
        }
      },
      scales: {
        r: {
          min: 0,
          max: 10,
          ticks: {
            stepSize: 2,
            color: "#9db0a5",
            backdropColor: "transparent"
          },
          grid: {
            color: "rgba(169, 184, 175, 0.18)"
          },
          angleLines: {
            color: "rgba(169, 184, 175, 0.22)"
          },
          pointLabels: {
            color: "#e2ece6",
            font: {
              size: 11,
              weight: "600"
            }
          }
        }
      },
      plugins: {
        legend: {
          labels: {
            color: "#dce7e0"
          }
        },
        tooltip: {
          callbacks: {
            afterLabel: (ctx) => {
              const olqName = ALL_15_OLQS[ctx.dataIndex];
              return data.notesByOlq?.[olqName] || "";
            }
          }
        }
      }
    }
  });
}

function applyInteractiveHighlights({
  evalData,
  selectedResponseIndex,
  activeOlqFilter,
  chipBarSelector,
  cardSelector,
  chartInstance
}) {
  if (!evalData) return;

  const focusedOlqs =
    selectedResponseIndex !== null
      ? evalData.mappedResponses[selectedResponseIndex]?.relatedOlqs || []
      : activeOlqFilter
      ? [activeOlqFilter]
      : [];

  document.querySelectorAll(`${chipBarSelector} .olq-chip`).forEach((chip) => {
    const olq = chip.dataset.olq;
    chip.classList.remove("active", "related-highlight");
    if (activeOlqFilter === olq) {
      chip.classList.add("active");
    } else if (selectedResponseIndex !== null && focusedOlqs.includes(olq)) {
      chip.classList.add("related-highlight");
    }
  });

  document.querySelectorAll(`${cardSelector} .result-item`).forEach((card) => {
    const idx = Number(card.dataset.index);
    const item = evalData.mappedResponses[idx];
    card.classList.remove("selected", "dimmed");

    if (selectedResponseIndex !== null) {
      if (selectedResponseIndex === idx) card.classList.add("selected");
      else card.classList.add("dimmed");
    } else if (activeOlqFilter) {
      if (item.relatedOlqs.includes(activeOlqFilter)) card.classList.add("selected");
      else card.classList.add("dimmed");
    }

    card.querySelectorAll(".mini-tag").forEach((tag) => {
      tag.classList.toggle("focused-tag", focusedOlqs.includes(tag.dataset.tagOlq));
    });
  });

  if (chartInstance) {
    const dataset = chartInstance.data.datasets[0];
    dataset.pointRadius = ALL_15_OLQS.map((olq) => (focusedOlqs.includes(olq) ? 7 : 4));
    dataset.pointBackgroundColor = ALL_15_OLQS.map((olq) =>
      focusedOlqs.includes(olq) ? "#fb7185" : "#facc15"
    );
    chartInstance.update();
  }
}

function toggleOlqSelection(stateObj, olq, idx, inspectorHintEl, chipBarSelector, cardSelector) {
  stateObj.selectedResponseIndex = null;
  if (stateObj.activeOlqFilter === olq) {
    stateObj.activeOlqFilter = null;
    inspectorHintEl.textContent =
      "Click any card below, radar point, or OLQ filter to inspect links";
  } else {
    stateObj.activeOlqFilter = olq;
    const note = stateObj.evalData.notesByOlq?.[olq] || "";
    inspectorHintEl.textContent = `${olq} (${stateObj.evalData.scoresByOlq[idx]}/10) — ${note}`;
  }
  applyInteractiveHighlights({
    evalData: stateObj.evalData,
    selectedResponseIndex: stateObj.selectedResponseIndex,
    activeOlqFilter: stateObj.activeOlqFilter,
    chipBarSelector,
    cardSelector,
    chartInstance: stateObj.radarChart
  });
}

function renderInteractiveModuleResults({
  stateObj,
  kind,
  ratingEl,
  summaryEl,
  tipsEl,
  chipBarEl,
  resultsListEl,
  inspectorHintEl,
  canvasId,
  chipBarSelector,
  cardSelector,
  chartLabel
}) {
  const data = stateObj.evalData;
  const badgePrefix =
    kind === "srt"
      ? "Action Rating"
      : kind === "lec"
      ? "Speaking Rating"
      : kind === "ppdt"
      ? "Story Rating"
      : "Thinking Rating";

  ratingEl.textContent = `${badgePrefix}: ${Number(data.ratingOutOf10).toFixed(1)} / 10`;
  summaryEl.textContent = data.summary;
  tipsEl.innerHTML = `<strong>Next Step:</strong> ${data.improvementTip}`;

  chipBarEl.innerHTML = "";
  ALL_15_OLQS.forEach((olq, idx) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "olq-chip";
    chip.dataset.olq = olq;
    chip.textContent = `${olq} (${data.scoresByOlq[idx]}/10)`;

    chip.addEventListener("click", () => {
      toggleOlqSelection(stateObj, olq, idx, inspectorHintEl, chipBarSelector, cardSelector);
    });

    chipBarEl.appendChild(chip);
  });

  stateObj.radarChart = buildRadarChart(canvasId, stateObj.radarChart, data, chartLabel, (olq, idx) => {
    toggleOlqSelection(stateObj, olq, idx, inspectorHintEl, chipBarSelector, cardSelector);
  });

  resultsListEl.innerHTML = "";
  data.mappedResponses.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "result-item";
    card.dataset.index = String(idx);

    const tagsHtml = item.relatedOlqs
      .map((olq) => `<span class="mini-tag" data-tag-olq="${olq}">${olq}</span>`)
      .join("");

    let headingText = `W${idx + 1}. Word: "${item.prompt}"`;
    let answerLabel = "Response";
    if (kind === "srt") {
      headingText = `S${idx + 1}. Situation: ${item.prompt}`;
      answerLabel = "Your Reaction";
    } else if (kind === "lec") {
      headingText = `Topic: ${item.prompt}`;
      answerLabel = "Spoken Transcript / Notes";
    } else if (kind === "ppdt") {
      headingText = `Scene: ${item.prompt}`;
      answerLabel = "Story & Narration";
    }

    card.innerHTML = `
      <div class="result-top">
        <span class="result-word">${headingText}</span>
      </div>
      <div class="result-answer">${answerLabel}: ${item.answer}</div>
      <div class="related-tags">${tagsHtml}</div>
    `;

    card.addEventListener("click", () => {
      stateObj.activeOlqFilter = null;
      if (stateObj.selectedResponseIndex === idx) {
        stateObj.selectedResponseIndex = null;
        inspectorHintEl.textContent =
          "Click any card below, radar point, or OLQ filter to inspect links";
      } else {
        stateObj.selectedResponseIndex = idx;
        inspectorHintEl.textContent = `Linked OLQs: ${item.relatedOlqs.join(", ")}`;
      }
      applyInteractiveHighlights({
        evalData: stateObj.evalData,
        selectedResponseIndex: stateObj.selectedResponseIndex,
        activeOlqFilter: stateObj.activeOlqFilter,
        chipBarSelector,
        cardSelector,
        chartInstance: stateObj.radarChart
      });
    });

    resultsListEl.appendChild(card);
  });

  applyInteractiveHighlights({
    evalData: stateObj.evalData,
    selectedResponseIndex: stateObj.selectedResponseIndex,
    activeOlqFilter: stateObj.activeOlqFilter,
    chipBarSelector,
    cardSelector,
    chartInstance: stateObj.radarChart
  });
}

// ==================== SHARED EVALUATION ENGINE ====================
function evaluateHeuristicGeneric(responses, kind) {
  const olqScores = {};
  const olqNotes = {};
  ALL_15_OLQS.forEach((olq) => {
    olqScores[olq] = 5.5;
    olqNotes[olq] = "Baseline score; build stronger action/OLQ signals in upcoming sets.";
  });

  const negativeWords = [
    "fear", "afraid", "cant", "can't", "fail", "failure", "quit", "give up",
    "angry", "hate", "blame", "impossible", "worried", "panic", "cry", "run away"
  ];

  let positiveCount = 0;
  let negativeCount = 0;
  let answeredCount = 0;

  const mappedResponses = responses.map((item) => {
    const seedOlqs = item.seedOlqs || ["Effective Intelligence", "Initiative"];
    const relatedOlqs = detectTextOlqs(seedOlqs, item.answer, item.blank);
    const lower = item.answer.toLowerCase();
    const minWords = kind === "ppdt" ? 25 : kind === "srt" ? 5 : kind === "lec" ? 15 : 3;
    const wordCount = countWords(item.answer);

    let delta = 0;
    if (item.answer === "(Written on notebook)") {
      answeredCount++;
      delta += 0.6;
    } else if (!item.blank) {
      answeredCount++;
      delta += wordCount >= minWords ? 1.3 : 0.35;
      if (negativeWords.some((n) => lower.includes(n))) {
        delta -= 1.5;
        negativeCount++;
      } else {
        delta += 0.75;
        positiveCount++;
      }
    } else {
      delta -= 1.2;
      negativeCount++;
    }

    relatedOlqs.forEach((olq) => {
      olqScores[olq] = Math.max(2.0, Math.min(9.5, Number((olqScores[olq] + delta).toFixed(1))));
      olqNotes[olq] = `Linked to #${item.number}: "${item.answer.slice(0, 75)}"`;
    });

    return { ...item, relatedOlqs };
  });

  const completionFactor = (answeredCount / responses.length) * 3.0;
  const rating = Math.max(
    1.0,
    Math.min(
      9.5,
      Number((4.5 + completionFactor + positiveCount * 0.25 - negativeCount * 0.65).toFixed(1))
    )
  );

  const summary =
    rating >= 7.5
      ? kind === "ppdt"
        ? "Grounded, purposeful story with clear protagonist action and realistic outcome."
        : kind === "lec"
        ? "Clear, structured speech with constructive framing and strong OLQ expression."
        : kind === "srt"
        ? "Decisive, practical action pattern with calm handling of situations and clear OLQ linkage."
        : "Constructive, action-oriented response pattern across most prompts with solid OLQ alignment."
      : rating >= 5.5
      ? "Moderate baseline—click any card below to see how your content maps to the 15 OLQs."
      : "Response was brief, blank, or contained negative/reactive phrasing. Aim for clear, structured, positive points.";

  const tip =
    negativeCount > 0
      ? "Replace negative or reactive phrasing with calm, constructive, and practical points."
      : kind === "ppdt"
      ? "State the background briefly, highlight the protagonist's practical action with others, and end with a realistic outcome."
      : kind === "lec"
      ? "Structure your 3-minute talk into a crisp opening, 2–3 logical points with real examples, and a positive conclusion."
      : kind === "srt"
      ? "Keep SRT reactions grounded and complete in one or two crisp lines—avoid dramatic or unrealistic heroics."
      : "Write your first natural, positive thought quickly before the 15-second bell.";

  return {
    ratingOutOf10: rating,
    summary,
    improvementTip: tip,
    scoresByOlq: ALL_15_OLQS.map((name) => olqScores[name]),
    notesByOlq: olqNotes,
    mappedResponses
  };
}

async function evaluateWithGeminiGeneric(apiKey, responses, kind, extraContext = "") {
  const label =
    kind === "srt"
      ? "Situation Reaction Test (SRT)"
      : kind === "lec"
      ? "SSB Lecturette (3-minute speech)"
      : kind === "ppdt"
      ? "Picture Perception & Discussion Test (PPDT story)"
      : "Word Association Test (WAT)";

  const ppdtSchemaAddition =
    kind === "ppdt"
      ? `
  Also include for PPDT:
  "flaws": ["specific flaw 1 in the story", "specific flaw 2"],
  "improvements": ["how to fix flaw 1", "how to fix flaw 2"],
  "improvedStory": "a realistic, well-structured 4-5 sentence story grounded in the scene and character details"
`
      : "";

  const prompt = `
You are an SSB Psychologist & GTO assessor evaluating ${label} responses across all 15 Officer Like Qualities (OLQs).
${extraContext ? `Additional Context: ${extraContext}` : ""}

The 15 OLQs in exact order are:
${ALL_15_OLQS.map((o, idx) => `${idx + 1}. ${o}`).join("\n")}

Return STRICT JSON (no markdown) matching this schema:
{
  "ratingOutOf10": number,
  "summary": "concise 2-3 sentence evaluation covering clarity, realism, action, and OLQs",
  "improvementTip": "one concrete actionable tip",
  "scoresByOlq": [15 numbers from 1 to 10 in exact 15-OLQ order],
  "notesByOlq": { "Effective Intelligence": "short note", ... for all 15 OLQs },
  "perResponseOlqs": [
    ["OLQ Name 1", "OLQ Name 2", "OLQ Name 3"]
  ]${ppdtSchemaAddition ? `,${ppdtSchemaAddition}` : ""}
}

Items:
${responses
  .map((r, i) => `${i + 1}. Prompt: ${r.prompt} -> Response: ${r.answer}`)
  .join("\n")}
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!res.ok) throw new Error(`API error ${res.status}`);
  const data = await res.json();
  const parsed = JSON.parse(data.candidates[0].content.parts[0].text);

  const scores = ALL_15_OLQS.map((_, idx) => {
    const val = Number(parsed.scoresByOlq?.[idx]);
    return Number.isFinite(val) ? Math.max(1, Math.min(10, val)) : 6;
  });

  const mappedResponses = responses.map((item, idx) => {
    const aiOlqs = Array.isArray(parsed.perResponseOlqs?.[idx])
      ? parsed.perResponseOlqs[idx].filter((o) => ALL_15_OLQS.includes(o))
      : [];
    return {
      ...item,
      relatedOlqs:
        aiOlqs.length > 0 ? aiOlqs : detectTextOlqs(item.seedOlqs || [], item.answer, item.blank)
    };
  });

  return {
    ratingOutOf10: Number(parsed.ratingOutOf10) || 7.0,
    summary: parsed.summary || "AI evaluation completed.",
    improvementTip: parsed.improvementTip || "Keep your story realistic, action-driven, and clear.",
    scoresByOlq: scores,
    notesByOlq: parsed.notesByOlq || {},
    mappedResponses,
    flaws: Array.isArray(parsed.flaws) ? parsed.flaws : null,
    improvements: Array.isArray(parsed.improvements) ? parsed.improvements : null,
    improvedStory: typeof parsed.improvedStory === "string" ? parsed.improvedStory : null
  };
}

// ==================== WAT MODULE DATA & LOGIC (60 WORDS) ====================
const WORD_OLQ_MAP = {
  COURAGE: ["Courage", "Determination", "Self-Confidence"],
  TEAM: ["Cooperation", "Social Adaptability", "Ability to Influence the Group"],
  OBSTACLE: ["Effective Intelligence", "Determination", "Speed of Decision"],
  INITIATIVE: ["Initiative", "Self-Confidence", "Organizing Ability"],
  FAILURE: ["Stamina", "Reasoning Ability", "Self-Confidence"],
  DISCIPLINE: ["Sense of Responsibility", "Determination", "Organizing Ability"],
  RISK: ["Courage", "Speed of Decision", "Reasoning Ability"],
  LEADER: ["Ability to Influence the Group", "Initiative", "Self-Confidence"],
  CRISIS: ["Speed of Decision", "Effective Intelligence", "Stamina"],
  CONFIDENCE: ["Self-Confidence", "Power of Expression", "Liveliness"],
  RESPONSIBILITY: ["Sense of Responsibility", "Initiative", "Determination"],
  DECISION: ["Speed of Decision", "Reasoning Ability", "Effective Intelligence"],
  ADAPT: ["Social Adaptability", "Effective Intelligence", "Liveliness"],
  PLAN: ["Organizing Ability", "Effective Intelligence", "Reasoning Ability"],
  HONESTY: ["Sense of Responsibility", "Courage", "Social Adaptability"],
  DETERMINATION: ["Determination", "Stamina", "Initiative"],
  CONFLICT: ["Social Adaptability", "Ability to Influence the Group", "Reasoning Ability"],
  RESOURCE: ["Organizing Ability", "Effective Intelligence", "Cooperation"],
  SACRIFICE: ["Courage", "Sense of Responsibility", "Cooperation"],
  FOCUS: ["Determination", "Stamina", "Effective Intelligence"],
  CHALLENGE: ["Initiative", "Courage", "Determination"],
  TRUST: ["Cooperation", "Social Adaptability", "Sense of Responsibility"],
  CALM: ["Stamina", "Speed of Decision", "Self-Confidence"],
  DUTY: ["Sense of Responsibility", "Determination", "Courage"],
  STRATEGY: ["Organizing Ability", "Reasoning Ability", "Effective Intelligence"],
  MISTAKE: ["Reasoning Ability", "Self-Confidence", "Sense of Responsibility"],
  SUPPORT: ["Cooperation", "Liveliness", "Social Adaptability"],
  PRESSURE: ["Stamina", "Speed of Decision", "Courage"],
  GOAL: ["Determination", "Organizing Ability", "Self-Confidence"],
  ACTION: ["Initiative", "Speed of Decision", "Power of Expression"],
  LOYALTY: ["Sense of Responsibility", "Cooperation", "Courage"],
  PATIENCE: ["Stamina", "Social Adaptability", "Reasoning Ability"],
  SOLUTION: ["Effective Intelligence", "Reasoning Ability", "Initiative"],
  INDEPENDENT: ["Self-Confidence", "Initiative", "Speed of Decision"],
  VICTORY: ["Determination", "Cooperation", "Ability to Influence the Group"],
  FEAR: ["Courage", "Self-Confidence", "Stamina"],
  EMPATHY: ["Social Adaptability", "Cooperation", "Liveliness"],
  CONSISTENCY: ["Stamina", "Sense of Responsibility", "Determination"],
  PERSEVERANCE: ["Determination", "Stamina", "Initiative"],
  MORALE: ["Liveliness", "Ability to Influence the Group", "Cooperation"],
  ADVERSITY: ["Stamina", "Determination", "Effective Intelligence"],
  AUTHORITY: ["Ability to Influence the Group", "Sense of Responsibility", "Self-Confidence"],
  BALANCE: ["Effective Intelligence", "Organizing Ability", "Social Adaptability"],
  BOUNDARY: ["Sense of Responsibility", "Reasoning Ability", "Speed of Decision"],
  COMMITMENT: ["Determination", "Sense of Responsibility", "Stamina"],
  COMPROMISE: ["Social Adaptability", "Cooperation", "Reasoning Ability"],
  COORDINATION: ["Organizing Ability", "Cooperation", "Power of Expression"],
  CRITICISM: ["Self-Confidence", "Reasoning Ability", "Social Adaptability"],
  ENDURANCE: ["Stamina", "Determination", "Courage"],
  FAIRNESS: ["Sense of Responsibility", "Social Adaptability", "Cooperation"],
  FLEXIBILITY: ["Social Adaptability", "Effective Intelligence", "Liveliness"],
  GUIDANCE: ["Ability to Influence the Group", "Power of Expression", "Cooperation"],
  HARMONY: ["Cooperation", "Social Adaptability", "Liveliness"],
  INTEGRITY: ["Sense of Responsibility", "Courage", "Self-Confidence"],
  OPPORTUNITY: ["Initiative", "Effective Intelligence", "Liveliness"],
  PERSISTENCE: ["Determination", "Stamina", "Self-Confidence"],
  PREPARATION: ["Organizing Ability", "Effective Intelligence", "Determination"],
  PRIORITY: ["Speed of Decision", "Organizing Ability", "Reasoning Ability"],
  RESILIENCE: ["Stamina", "Self-Confidence", "Determination"],
  VISION: ["Effective Intelligence", "Ability to Influence the Group", "Initiative"]
};

const allWatWords = Object.keys(WORD_OLQ_MAP);
const WAT_WORDS_PER_SESSION = 10;
const WAT_SECONDS = 15;
const WAT_USED_KEY = "ssb_used_wat_words_v1";

const watState = {
  sessionWords: [],
  currentIndex: 0,
  timeLeft: WAT_SECONDS,
  timerInterval: null,
  selectedMode: "typing",
  userResponses: [],
  radarChart: null,
  activeOlqFilter: null,
  selectedResponseIndex: null,
  evalData: null
};

const watStartScreen = document.getElementById("wat-start-screen");
const watTestScreen = document.getElementById("wat-test-screen");
const watResultScreen = document.getElementById("wat-result-screen");
const watStartBtn = document.getElementById("wat-start-btn");
const watRestartBtn = document.getElementById("wat-restart-btn");
const watResetHistoryBtn = document.getElementById("wat-reset-history-btn");
const watPoolStatus = document.getElementById("wat-pool-status");
const watCounter = document.getElementById("wat-counter");
const watTimer = document.getElementById("wat-timer");
const watWordBox = document.getElementById("wat-word-box");
const watResponseInput = document.getElementById("wat-response-input");
const watLiveStats = document.getElementById("wat-live-stats");
const watNextBtn = document.getElementById("wat-next-btn");
const watResultsList = document.getElementById("wat-results-list");
const watRatingEl = document.getElementById("wat-rating");
const watSummaryEl = document.getElementById("wat-summary");
const watInspectorHintEl = document.getElementById("wat-inspector-hint");
const watOlqFilterBarEl = document.getElementById("wat-olq-filter-bar");
const watTipsEl = document.getElementById("wat-tips");

function updateWatLiveStats() {
  const text = watResponseInput.value;
  watLiveStats.textContent = `${countWords(text)} words • ${text.length} chars`;
}
watResponseInput.addEventListener("input", updateWatLiveStats);

function getWatUsed() {
  try {
    return JSON.parse(localStorage.getItem(WAT_USED_KEY)) || [];
  } catch {
    return [];
  }
}

function updateWatPoolStatus() {
  const used = new Set(getWatUsed());
  const remaining = allWatWords.filter((w) => !used.has(w)).length;
  watPoolStatus.textContent = `Unused words available: ${remaining} of ${allWatWords.length}`;
}

function pickNonRepeatingWatWords(count) {
  let used = getWatUsed();
  let available = allWatWords.filter((w) => !used.includes(w));
  if (available.length < count) {
    used = [];
    available = [...allWatWords];
  }
  const chosen = shuffleArray(available).slice(0, count);
  localStorage.setItem(WAT_USED_KEY, JSON.stringify([...new Set([...used, ...chosen])]));
  updateWatPoolStatus();
  return chosen;
}

watResetHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(WAT_USED_KEY);
  updateWatPoolStatus();
});

function startWatSession() {
  const checked = document.querySelector('input[name="wat-mode"]:checked');
  watState.selectedMode = checked ? checked.value : "typing";
  watState.sessionWords = pickNonRepeatingWatWords(WAT_WORDS_PER_SESSION);
  watState.currentIndex = 0;
  watState.userResponses = [];
  watState.activeOlqFilter = null;
  watState.selectedResponseIndex = null;

  watStartScreen.classList.add("hidden");
  watResultScreen.classList.add("hidden");
  watTestScreen.classList.remove("hidden");

  const isPaper = watState.selectedMode === "paper";
  watResponseInput.classList.toggle("hidden", isPaper);
  watLiveStats.classList.toggle("hidden", isPaper);
  loadWatWord(0);
}

function submitCurrentWatWordAndAdvance() {
  clearInterval(watState.timerInterval);
  const raw = watResponseInput.value.trim();
  const answer =
    watState.selectedMode === "paper" ? "(Written on notebook)" : raw || "(No response entered)";
  watState.userResponses.push({
    word: watState.sessionWords[watState.currentIndex],
    answer,
    blank: watState.selectedMode === "typing" && !raw
  });

  if (watState.currentIndex + 1 < watState.sessionWords.length) {
    loadWatWord(watState.currentIndex + 1);
  } else {
    finishWatSession();
  }
}

function loadWatWord(index) {
  watState.currentIndex = index;
  watState.timeLeft = WAT_SECONDS;

  watCounter.textContent = `Word ${index + 1} of ${watState.sessionWords.length}`;
  watWordBox.textContent = watState.sessionWords[index];
  watTimer.textContent = `${watState.timeLeft}s`;
  watTimer.classList.remove("urgent");

  watResponseInput.value = "";
  updateWatLiveStats();
  if (watState.selectedMode === "typing") watResponseInput.focus();

  playBeep(680, 140);
  clearInterval(watState.timerInterval);

  watState.timerInterval = setInterval(() => {
    watState.timeLeft--;
    watTimer.textContent = `${watState.timeLeft}s`;
    if (watState.timeLeft <= 3 && watState.timeLeft > 0) watTimer.classList.add("urgent");

    if (watState.timeLeft <= 0) {
      submitCurrentWatWordAndAdvance();
    }
  }, 1000);
}

watNextBtn.addEventListener("click", () => {
  if (!watTestScreen.classList.contains("hidden")) {
    submitCurrentWatWordAndAdvance();
  }
});

watResponseInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !watTestScreen.classList.contains("hidden")) {
    e.preventDefault();
    submitCurrentWatWordAndAdvance();
  }
});

async function finishWatSession() {
  clearInterval(watState.timerInterval);
  playBeep(920, 260);

  watTestScreen.classList.add("hidden");
  watResultScreen.classList.remove("hidden");

  watRatingEl.textContent = "Rating: Analyzing...";
  watSummaryEl.textContent = "Building your interactive 15-OLQ radar graph...";
  watTipsEl.textContent = "";
  watResultsList.innerHTML = "";
  watOlqFilterBarEl.innerHTML = "";

  const normalized = watState.userResponses.map((r, i) => ({
    number: i + 1,
    prompt: r.word,
    answer: r.answer,
    blank: r.blank,
    seedOlqs: WORD_OLQ_MAP[r.word] || ["Effective Intelligence", "Initiative"]
  }));

  const apiKey = apiKeyInput.value.trim();
  if (apiKey && watState.selectedMode === "typing") {
    try {
      watState.evalData = await evaluateWithGeminiGeneric(apiKey, normalized, "wat");
    } catch {
      watState.evalData = evaluateHeuristicGeneric(normalized, "wat");
    }
  } else {
    watState.evalData = evaluateHeuristicGeneric(normalized, "wat");
  }

  saveSessionToHistory("WAT", "WAT Practice Set", watState.evalData);

  renderInteractiveModuleResults({
    stateObj: watState,
    kind: "wat",
    ratingEl: watRatingEl,
    summaryEl: watSummaryEl,
    tipsEl: watTipsEl,
    chipBarEl: watOlqFilterBarEl,
    resultsListEl: watResultsList,
    inspectorHintEl: watInspectorHintEl,
    canvasId: "watRadarChart",
    chipBarSelector: "#wat-olq-filter-bar",
    cardSelector: "#wat-results-list",
    chartLabel: "WAT OLQ Score (/10)"
  });
}

watStartBtn.addEventListener("click", startWatSession);
watRestartBtn.addEventListener("click", () => {
  clearInterval(watState.timerInterval);
  updateWatPoolStatus();
  watResultScreen.classList.add("hidden");
  watStartScreen.classList.remove("hidden");
});
updateWatPoolStatus();

// ==================== SRT MODULE DATA & LOGIC ====================
const SRT_BANK = [
  { id: "SRT01", situation: "While trekking in hilly terrain with your group, heavy rain starts and the trail becomes slippery with a teammate twisting an ankle.", olqs: ["Initiative", "Speed of Decision", "Cooperation", "Effective Intelligence"] },
  { id: "SRT02", situation: "You are leading a college event team and your main speaker cancels two hours before the program begins.", olqs: ["Speed of Decision", "Organizing Ability", "Ability to Influence the Group", "Liveliness"] },
  { id: "SRT03", situation: "During a group task, two teammates start arguing over whose plan is better and time is running out.", olqs: ["Social Adaptability", "Ability to Influence the Group", "Cooperation", "Effective Intelligence"] },
  { id: "SRT04", situation: "You notice a junior member quietly taking blame for a mistake that happened due to unclear instructions from the group.", olqs: ["Sense of Responsibility", "Courage", "Cooperation", "Effective Intelligence"] },
  { id: "SRT05", situation: "Your bus breaks down late at night on a highway and several co-passengers begin panicking.", olqs: ["Stamina", "Speed of Decision", "Self-Confidence", "Ability to Influence the Group"] },
  { id: "SRT06", situation: "You have an important exam or selection test tomorrow morning, and a close friend calls needing urgent help with a family issue.", olqs: ["Sense of Responsibility", "Social Adaptability", "Effective Intelligence", "Determination"] },
  { id: "SRT07", situation: "During a long physical endurance run, you develop a side stitch and fall behind your target pace.", olqs: ["Stamina", "Determination", "Self-Confidence", "Reasoning Ability"] },
  { id: "SRT08", situation: "You are assigned a project with unfamiliar tools and a tight deadline, and teammates look unsure where to begin.", olqs: ["Initiative", "Organizing Ability", "Effective Intelligence", "Self-Confidence"] },
  { id: "SRT09", situation: "While traveling by train, you spot an unattended bag near a crowded compartment door.", olqs: ["Sense of Responsibility", "Speed of Decision", "Courage", "Effective Intelligence"] },
  { id: "SRT10", situation: "Your team loses a competition narrowly after months of preparation, and morale in the group is very low.", olqs: ["Liveliness", "Stamina", "Ability to Influence the Group", "Reasoning Ability"] },
  { id: "SRT11", situation: "You are given scarce resources to set up a camp before dusk in windy weather.", olqs: ["Organizing Ability", "Effective Intelligence", "Speed of Decision", "Determination"] },
  { id: "SRT12", situation: "A senior asks you to sign off on a report with figures you haven't verified yet.", olqs: ["Courage", "Sense of Responsibility", "Power of Expression", "Self-Confidence"] },
  { id: "SRT13", situation: "During an outdoor exercise, your planned route is blocked by a fallen tree and waterlogged ditch.", olqs: ["Effective Intelligence", "Reasoning Ability", "Speed of Decision", "Initiative"] },
  { id: "SRT14", situation: "You arrive in a new city for an interview/test and realize your reservation has a mix-up.", olqs: ["Social Adaptability", "Speed of Decision", "Self-Confidence", "Effective Intelligence"] },
  { id: "SRT15", situation: "A teammate consistently arrives late to practice sessions, slowing down the whole squad.", olqs: ["Ability to Influence the Group", "Power of Expression", "Sense of Responsibility", "Social Adaptability"] },
  { id: "SRT16", situation: "You witness a minor road accident in your neighborhood and onlookers are crowding around without calling help.", olqs: ["Initiative", "Speed of Decision", "Courage", "Organizing Ability"] },
  { id: "SRT17", situation: "Halfway through a task, you realize your initial assumption was wrong.", olqs: ["Reasoning Ability", "Self-Confidence", "Social Adaptability", "Effective Intelligence"] },
  { id: "SRT18", situation: "You have two overlapping commitments on the same afternoon with high stakes in both.", olqs: ["Organizing Ability", "Speed of Decision", "Power of Expression", "Sense of Responsibility"] },
  { id: "SRT19", situation: "During a night watch or duty shift, extreme drowsiness sets in.", olqs: ["Stamina", "Sense of Responsibility", "Determination", "Self-Confidence"] },
  { id: "SRT20", situation: "A quiet, capable member of your team has good ideas but hesitates to speak up in meetings.", olqs: ["Cooperation", "Ability to Influence the Group", "Social Adaptability", "Liveliness"] },
  { id: "SRT21", situation: "Power goes out suddenly while you are coordinating a live group presentation.", olqs: ["Speed of Decision", "Liveliness", "Effective Intelligence", "Self-Confidence"] },
  { id: "SRT22", situation: "You are asked to explain a technical or tactical plan quickly to people from non-technical backgrounds.", olqs: ["Power of Expression", "Social Adaptability", "Effective Intelligence", "Cooperation"] },
  { id: "SRT23", situation: "A batchmate tries to copy from your answer sheet or test work during an assessment.", olqs: ["Courage", "Sense of Responsibility", "Determination", "Self-Confidence"] },
  { id: "SRT24", situation: "Equipment needed for a joint drill goes missing right before inspection.", olqs: ["Effective Intelligence", "Organizing Ability", "Speed of Decision", "Sense of Responsibility"] },
  { id: "SRT25", situation: "You are placed in a team where nobody speaks your primary language fluently.", olqs: ["Social Adaptability", "Power of Expression", "Cooperation", "Liveliness"] },
  { id: "SRT26", situation: "Your first two attempts at solving a practical problem fail completely.", olqs: ["Determination", "Reasoning Ability", "Stamina", "Self-Confidence"] },
  { id: "SRT27", situation: "A younger sibling or junior is demotivated after failing a competitive test.", olqs: ["Ability to Influence the Group", "Liveliness", "Reasoning Ability", "Cooperation"] },
  { id: "SRT28", situation: "You notice a small safety hazard in a shared workspace or training area.", olqs: ["Initiative", "Sense of Responsibility", "Effective Intelligence", "Speed of Decision"] },
  { id: "SRT29", situation: "Time is cut short by 20% for a group assignment you are coordinating.", olqs: ["Organizing Ability", "Speed of Decision", "Effective Intelligence", "Ability to Influence the Group"] },
  { id: "SRT30", situation: "You receive harsh, blunt criticism in front of others after a task goes wrong.", olqs: ["Stamina", "Self-Confidence", "Reasoning Ability", "Social Adaptability"] }
];

const SRT_SECONDS = 30;
const SRT_USED_KEY = "ssb_used_srt_ids_v1";

const srtState = {
  sessionSituations: [],
  currentIndex: 0,
  timeLeft: SRT_SECONDS,
  timerInterval: null,
  selectedMode: "typing",
  userResponses: [],
  radarChart: null,
  activeOlqFilter: null,
  selectedResponseIndex: null,
  evalData: null
};

const srtStartScreen = document.getElementById("srt-start-screen");
const srtTestScreen = document.getElementById("srt-test-screen");
const srtResultScreen = document.getElementById("srt-result-screen");
const srtStartBtn = document.getElementById("srt-start-btn");
const srtRestartBtn = document.getElementById("srt-restart-btn");
const srtResetHistoryBtn = document.getElementById("srt-reset-history-btn");
const srtNextBtn = document.getElementById("srt-next-btn");
const srtPoolStatus = document.getElementById("srt-pool-status");
const srtCounter = document.getElementById("srt-counter");
const srtTimer = document.getElementById("srt-timer");
const srtSituationBox = document.getElementById("srt-situation-box");
const srtResponseInput = document.getElementById("srt-response-input");
const srtLiveStats = document.getElementById("srt-live-stats");
const srtResultsList = document.getElementById("srt-results-list");
const srtRatingEl = document.getElementById("srt-rating");
const srtSummaryEl = document.getElementById("srt-summary");
const srtInspectorHintEl = document.getElementById("srt-inspector-hint");
const srtOlqFilterBarEl = document.getElementById("srt-olq-filter-bar");
const srtTipsEl = document.getElementById("srt-tips");

function updateSrtLiveStats() {
  const text = srtResponseInput.value;
  srtLiveStats.textContent = `${countWords(text)} words • ${text.length} chars`;
}
srtResponseInput.addEventListener("input", updateSrtLiveStats);

function getSrtUsed() {
  try {
    return JSON.parse(localStorage.getItem(SRT_USED_KEY)) || [];
  } catch {
    return [];
  }
}

function updateSrtPoolStatus() {
  const used = new Set(getSrtUsed());
  const remaining = SRT_BANK.filter((s) => !used.has(s.id)).length;
  srtPoolStatus.textContent = `Unused situations available: ${remaining} of ${SRT_BANK.length}`;
}

function pickNonRepeatingSrt(count) {
  let used = getSrtUsed();
  let available = SRT_BANK.filter((s) => !used.includes(s.id));
  if (available.length < count) {
    used = [];
    available = [...SRT_BANK];
  }
  const chosen = shuffleArray(available).slice(0, count);
  localStorage.setItem(SRT_USED_KEY, JSON.stringify([...new Set([...used, ...chosen.map((c) => c.id)])]));
  updateSrtPoolStatus();
  return chosen;
}

srtResetHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(SRT_USED_KEY);
  updateSrtPoolStatus();
});

function startSrtSession() {
  const modeRadio = document.querySelector('input[name="srt-mode"]:checked');
  const countRadio = document.querySelector('input[name="srt-count"]:checked');
  srtState.selectedMode = modeRadio ? modeRadio.value : "typing";
  const count = countRadio ? Number(countRadio.value) : 10;

  srtState.sessionSituations = pickNonRepeatingSrt(count);
  srtState.currentIndex = 0;
  srtState.userResponses = [];
  srtState.activeOlqFilter = null;
  srtState.selectedResponseIndex = null;

  srtStartScreen.classList.add("hidden");
  srtResultScreen.classList.add("hidden");
  srtTestScreen.classList.remove("hidden");

  const isPaper = srtState.selectedMode === "paper";
  srtResponseInput.classList.toggle("hidden", isPaper);
  srtLiveStats.classList.toggle("hidden", isPaper);
  loadSrtSituation(0);
}

function recordCurrentSrtAndAdvance() {
  clearInterval(srtState.timerInterval);
  const currentItem = srtState.sessionSituations[srtState.currentIndex];
  const raw = srtResponseInput.value.trim();
  const answer =
    srtState.selectedMode === "paper" ? "(Written on notebook)" : raw || "(No reaction entered)";

  srtState.userResponses.push({
    number: srtState.currentIndex + 1,
    id: currentItem.id,
    prompt: currentItem.situation,
    seedOlqs: currentItem.olqs,
    answer,
    blank: srtState.selectedMode === "typing" && !raw
  });

  if (srtState.currentIndex + 1 < srtState.sessionSituations.length) {
    loadSrtSituation(srtState.currentIndex + 1);
  } else {
    finishSrtSession();
  }
}

function loadSrtSituation(index) {
  srtState.currentIndex = index;
  srtState.timeLeft = SRT_SECONDS;

  srtCounter.textContent = `Situation ${index + 1} of ${srtState.sessionSituations.length}`;
  srtSituationBox.textContent = srtState.sessionSituations[index].situation;
  srtTimer.textContent = `${srtState.timeLeft}s`;
  srtTimer.classList.remove("urgent");

  srtResponseInput.value = "";
  updateSrtLiveStats();
  if (srtState.selectedMode === "typing") srtResponseInput.focus();

  playBeep(680, 140);
  clearInterval(srtState.timerInterval);

  srtState.timerInterval = setInterval(() => {
    srtState.timeLeft--;
    srtTimer.textContent = `${srtState.timeLeft}s`;
    if (srtState.timeLeft <= 5 && srtState.timeLeft > 0) srtTimer.classList.add("urgent");

    if (srtState.timeLeft <= 0) {
      recordCurrentSrtAndAdvance();
    }
  }, 1000);
}

srtNextBtn.addEventListener("click", () => {
  if (!srtTestScreen.classList.contains("hidden")) {
    recordCurrentSrtAndAdvance();
  }
});

srtResponseInput.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key === "Enter" && !srtTestScreen.classList.contains("hidden")) {
    e.preventDefault();
    recordCurrentSrtAndAdvance();
  }
});

async function finishSrtSession() {
  clearInterval(srtState.timerInterval);
  playBeep(920, 260);

  srtTestScreen.classList.add("hidden");
  srtResultScreen.classList.remove("hidden");

  srtRatingEl.textContent = "Rating: Analyzing...";
  srtSummaryEl.textContent = "Building your interactive 15-OLQ situation profile...";
  srtTipsEl.textContent = "";
  srtResultsList.innerHTML = "";
  srtOlqFilterBarEl.innerHTML = "";

  const apiKey = apiKeyInput.value.trim();
  if (apiKey && srtState.selectedMode === "typing") {
    try {
      srtState.evalData = await evaluateWithGeminiGeneric(apiKey, srtState.userResponses, "srt");
    } catch {
      srtState.evalData = evaluateHeuristicGeneric(srtState.userResponses, "srt");
    }
  } else {
    srtState.evalData = evaluateHeuristicGeneric(srtState.userResponses, "srt");
  }

  saveSessionToHistory(
    "SRT",
    `SRT Set (${srtState.userResponses.length} Situations)`,
    srtState.evalData
  );

  renderInteractiveModuleResults({
    stateObj: srtState,
    kind: "srt",
    ratingEl: srtRatingEl,
    summaryEl: srtSummaryEl,
    tipsEl: srtTipsEl,
    chipBarEl: srtOlqFilterBarEl,
    resultsListEl: srtResultsList,
    inspectorHintEl: srtInspectorHintEl,
    canvasId: "srtRadarChart",
    chipBarSelector: "#srt-olq-filter-bar",
    cardSelector: "#srt-results-list",
    chartLabel: "SRT OLQ Score (/10)"
  });
}

srtStartBtn.addEventListener("click", startSrtSession);
srtRestartBtn.addEventListener("click", () => {
  clearInterval(srtState.timerInterval);
  updateSrtPoolStatus();
  srtResultScreen.classList.add("hidden");
  srtStartScreen.classList.remove("hidden");
});
updateSrtPoolStatus();

// ==================== LECTURETTE MODULE DATA & LOGIC ====================
const LECTURETTE_BANK = [
  { id: "LEC01", category: "National & Defence", title: "Role of Youth in Nation Building", olqs: ["Sense of Responsibility", "Initiative", "Power of Expression", "Ability to Influence the Group"] },
  { id: "LEC02", category: "Society & Youth", title: "Social Media: Boon or Bane for Young Minds?", olqs: ["Reasoning Ability", "Power of Expression", "Self-Confidence", "Effective Intelligence"] },
  { id: "LEC03", category: "Leadership & Teams", title: "Leadership by Example vs. Authority", olqs: ["Ability to Influence the Group", "Initiative", "Social Adaptability", "Cooperation"] },
  { id: "LEC04", category: "Environment & Sustainability", title: "Climate Change and Individual Responsibility", olqs: ["Sense of Responsibility", "Reasoning Ability", "Determination", "Effective Intelligence"] },
  { id: "LEC05", category: "Technology & Future", title: "Artificial Intelligence in Everyday Life", olqs: ["Effective Intelligence", "Reasoning Ability", "Power of Expression", "Social Adaptability"] },
  { id: "LEC06", category: "Character & Grit", title: "Handling Failure as a Stepping Stone", olqs: ["Stamina", "Determination", "Self-Confidence", "Liveliness"] },
  { id: "LEC07", category: "Education & Skills", title: "Skill Development vs. Degrees Alone", olqs: ["Effective Intelligence", "Organizing Ability", "Initiative", "Reasoning Ability"] },
  { id: "LEC08", category: "Civic & Social", title: "Women Empowerment in Modern India", olqs: ["Social Adaptability", "Cooperation", "Power of Expression", "Sense of Responsibility"] },
  { id: "LEC09", category: "Health & Fitness", title: "Physical Fitness and Mental Resilience", olqs: ["Stamina", "Determination", "Liveliness", "Self-Confidence"] },
  { id: "LEC10", category: "Crisis & Adaptability", title: "Staying Calm Under Pressure", olqs: ["Stamina", "Speed of Decision", "Self-Confidence", "Ability to Influence the Group"] },
  { id: "LEC11", category: "Economy & Self-Reliance", title: "Atmanirbhar Bharat: Opportunities and Challenges", olqs: ["Reasoning Ability", "Effective Intelligence", "Initiative", "Power of Expression"] },
  { id: "LEC12", category: "Ethics & Integrity", title: "Ethics and Honesty in Public Life", olqs: ["Sense of Responsibility", "Courage", "Power of Expression", "Social Adaptability"] },
  { id: "LEC13", category: "Sports & Teamwork", title: "Lessons Learned From Team Sports", olqs: ["Cooperation", "Ability to Influence the Group", "Liveliness", "Stamina"] },
  { id: "LEC14", category: "Rural & Urban", title: "Bridging the Rural-Urban Divide", olqs: ["Social Adaptability", "Effective Intelligence", "Cooperation", "Reasoning Ability"] },
  { id: "LEC15", category: "Decision Making", title: "Timely Decisions vs. Overthinking", olqs: ["Speed of Decision", "Effective Intelligence", "Self-Confidence", "Initiative"] },
  { id: "LEC16", category: "Cyber & Security", title: "Digital Literacy and Cyber Awareness", olqs: ["Sense of Responsibility", "Effective Intelligence", "Power of Expression", "Reasoning Ability"] },
  { id: "LEC17", category: "Culture & Heritage", title: "Preserving Cultural Roots in a Global World", olqs: ["Social Adaptability", "Power of Expression", "Liveliness", "Cooperation"] },
  { id: "LEC18", category: "Innovation", title: "Frugal Innovation and Problem Solving", olqs: ["Effective Intelligence", "Organizing Ability", "Initiative", "Determination"] },
  { id: "LEC19", category: "Civic Duty", title: "Road Safety and Civic Discipline", olqs: ["Sense of Responsibility", "Courage", "Ability to Influence the Group", "Effective Intelligence"] },
  { id: "LEC20", category: "Global Affairs", title: "Importance of Energy and Resource Security", olqs: ["Reasoning Ability", "Organizing Ability", "Effective Intelligence", "Power of Expression"] },
  { id: "LEC21", category: "Mindset", title: "Optimism vs. Blind Optimism", olqs: ["Reasoning Ability", "Liveliness", "Effective Intelligence", "Self-Confidence"] },
  { id: "LEC22", category: "Youth & Action", title: "Volunteerism and Community Service", olqs: ["Cooperation", "Initiative", "Social Adaptability", "Liveliness"] },
  { id: "LEC23", category: "Communication", title: "Active Listening as a Leadership Skill", olqs: ["Social Adaptability", "Power of Expression", "Cooperation", "Ability to Influence the Group"] },
  { id: "LEC24", category: "Adaptability", title: "Adapting to Rapid Change", olqs: ["Social Adaptability", "Stamina", "Initiative", "Effective Intelligence"] }
];

const LEC_PREP_SECONDS = 180;
const LEC_SPEAK_SECONDS = 180;
const LEC_WARN_REMAINING = 30;
const LEC_USED_KEY = "ssb_used_lec_ids_v1";

const lecState = {
  drawnTopics: [],
  selectedTopic: null,
  prepTimeLeft: LEC_PREP_SECONDS,
  speakTimeLeft: LEC_SPEAK_SECONDS,
  prepInterval: null,
  speakInterval: null,
  warningPlayed: false,
  speechStartMs: 0,
  spokenSeconds: 0,
  radarChart: null,
  activeOlqFilter: null,
  selectedResponseIndex: null,
  evalData: null,
  recognition: null,
  isRecognizing: false,
  mediaRecorder: null,
  audioChunks: [],
  audioUrl: null
};

const lecTopicScreen = document.getElementById("lec-topic-screen");
const lecPrepScreen = document.getElementById("lec-prep-screen");
const lecSpeakScreen = document.getElementById("lec-speak-screen");
const lecResultScreen = document.getElementById("lec-result-screen");

const lecPoolStatus = document.getElementById("lec-pool-status");
const lecResetHistoryBtn = document.getElementById("lec-reset-history-btn");
const lecTopicChoices = document.getElementById("lec-topic-choices");
const lecDrawNewBtn = document.getElementById("lec-draw-new-btn");

const lecPrepTimer = document.getElementById("lec-prep-timer");
const lecPrepTopicBox = document.getElementById("lec-prep-topic-box");
const lecNotesInput = document.getElementById("lec-notes-input");
const lecNotesStats = document.getElementById("lec-notes-stats");
const lecStartSpeakBtn = document.getElementById("lec-start-speak-btn");

const lecSpeakStatus = document.getElementById("lec-speak-status");
const lecSpeakTimer = document.getElementById("lec-speak-timer");
const lecSpeakTopicBox = document.getElementById("lec-speak-topic-box");
const lecTranscriptInput = document.getElementById("lec-transcript-input");
const lecLiveStats = document.getElementById("lec-live-stats");
const lecMicBadge = document.getElementById("lec-mic-badge");
const lecFinishBtn = document.getElementById("lec-finish-btn");

const lecRatingEl = document.getElementById("lec-rating");
const lecSummaryEl = document.getElementById("lec-summary");
const lecMetricsBar = document.getElementById("lec-metrics-bar");
const lecAudioBox = document.getElementById("lec-audio-box");
const lecAudioPlayer = document.getElementById("lec-audio-player");
const lecInspectorHintEl = document.getElementById("lec-inspector-hint");
const lecOlqFilterBarEl = document.getElementById("lec-olq-filter-bar");
const lecTipsEl = document.getElementById("lec-tips");
const lecResultsList = document.getElementById("lec-results-list");
const lecRestartBtn = document.getElementById("lec-restart-btn");

lecNotesInput.addEventListener("input", () => {
  lecNotesStats.textContent = `${countWords(lecNotesInput.value)} words`;
});
lecTranscriptInput.addEventListener("input", () => {
  lecLiveStats.textContent = `${countWords(lecTranscriptInput.value)} words spoken`;
});

function getLecUsed() {
  try {
    return JSON.parse(localStorage.getItem(LEC_USED_KEY)) || [];
  } catch {
    return [];
  }
}

function updateLecPoolStatus() {
  const used = new Set(getLecUsed());
  const remaining = LECTURETTE_BANK.filter((t) => !used.has(t.id)).length;
  lecPoolStatus.textContent = `Unused topics available: ${remaining} of ${LECTURETTE_BANK.length}`;
}

function pickNonRepeatingLecTopics(count) {
  let used = getLecUsed();
  let available = LECTURETTE_BANK.filter((t) => !used.includes(t.id));
  if (available.length < count) {
    used = [];
    available = [...LECTURETTE_BANK];
  }
  const chosen = shuffleArray(available).slice(0, count);
  localStorage.setItem(LEC_USED_KEY, JSON.stringify([...new Set([...used, ...chosen.map((c) => c.id)])]));
  updateLecPoolStatus();
  return chosen;
}

lecResetHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(LEC_USED_KEY);
  updateLecPoolStatus();
  drawFourLecturetteTopics();
});

function stopLecturetteTimersAndMedia() {
  clearInterval(lecState.prepInterval);
  clearInterval(lecState.speakInterval);

  if (lecState.recognition && lecState.isRecognizing) {
    try {
      lecState.recognition.stop();
    } catch {
      // Ignore
    }
  }
  lecState.isRecognizing = false;
  lecMicBadge.textContent = "Mic: Standby";
  lecMicBadge.classList.remove("listening");

  if (lecState.mediaRecorder && lecState.mediaRecorder.state !== "inactive") {
    try {
      lecState.mediaRecorder.stop();
      lecState.mediaRecorder.stream.getTracks().forEach((track) => track.stop());
    } catch {
      // Ignore
    }
  }
}

function drawFourLecturetteTopics() {
  lecState.drawnTopics = pickNonRepeatingLecTopics(4);
  lecTopicChoices.innerHTML = "";

  lecState.drawnTopics.forEach((topic) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "topic-card";
    btn.innerHTML = `
      <span class="topic-category">${topic.category}</span>
      <div class="topic-title">${topic.title}</div>
    `;
    btn.addEventListener("click", () => enterPrepPhase(topic));
    lecTopicChoices.appendChild(btn);
  });
}

lecDrawNewBtn.addEventListener("click", drawFourLecturetteTopics);

function enterPrepPhase(topic) {
  stopLecturetteTimersAndMedia();
  lecState.selectedTopic = topic;
  lecState.prepTimeLeft = LEC_PREP_SECONDS;
  lecNotesInput.value = "";
  lecNotesStats.textContent = "0 words";

  lecTopicScreen.classList.add("hidden");
  lecResultScreen.classList.add("hidden");
  lecSpeakScreen.classList.add("hidden");
  lecPrepScreen.classList.remove("hidden");

  lecPrepTopicBox.textContent = `${topic.title} (${topic.category})`;
  lecPrepTimer.textContent = formatMMSS(lecState.prepTimeLeft);
  lecPrepTimer.classList.remove("urgent");

  playBeep(680, 150);

  lecState.prepInterval = setInterval(() => {
    lecState.prepTimeLeft--;
    lecPrepTimer.textContent = formatMMSS(lecState.prepTimeLeft);
    if (lecState.prepTimeLeft <= 15 && lecState.prepTimeLeft > 0) {
      lecPrepTimer.classList.add("urgent");
    }
    if (lecState.prepTimeLeft <= 0) {
      clearInterval(lecState.prepInterval);
      enterSpeakPhase();
    }
  }, 1000);
}

async function startSpeechCapture() {
  lecTranscriptInput.value = "";
  lecLiveStats.textContent = "0 words spoken";
  lecState.audioChunks = [];
  if (lecState.audioUrl) {
    URL.revokeObjectURL(lecState.audioUrl);
    lecState.audioUrl = null;
  }

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRec) {
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-IN";

      let finalTranscript = "";
      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += piece + " ";
          } else {
            interim += piece;
          }
        }
        const merged = (finalTranscript + interim).trim();
        lecTranscriptInput.value = merged;
        lecLiveStats.textContent = `${countWords(merged)} words spoken`;
      };

      rec.onstart = () => {
        lecState.isRecognizing = true;
        lecMicBadge.textContent = "Mic: Listening (Live)";
        lecMicBadge.classList.add("listening");
      };

      rec.onerror = () => {
        lecMicBadge.textContent = "Mic: Type or speak";
        lecMicBadge.classList.remove("listening");
      };

      rec.onend = () => {
        lecState.isRecognizing = false;
        if (!lecSpeakScreen.classList.contains("hidden")) {
          lecMicBadge.textContent = "Mic: Stopped (Editable)";
          lecMicBadge.classList.remove("listening");
        }
      };

      rec.start();
      lecState.recognition = rec;
    } catch {
      lecMicBadge.textContent = "Mic: Manual text enabled";
    }
  } else {
    lecMicBadge.textContent = "Speech-to-text unsupported — type/paste speech";
  }

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) lecState.audioChunks.push(e.data);
      };
      recorder.onstop = () => {
        if (lecState.audioChunks.length > 0) {
          const blob = new Blob(lecState.audioChunks, { type: recorder.mimeType || "audio/webm" });
          lecState.audioUrl = URL.createObjectURL(blob);
        }
      };
      recorder.start();
      lecState.mediaRecorder = recorder;
    } catch {
      // Microphone permission denied or unavailable
    }
  }
}

function enterSpeakPhase() {
  clearInterval(lecState.prepInterval);
  lecState.speakTimeLeft = LEC_SPEAK_SECONDS;
  lecState.warningPlayed = false;
  lecState.speechStartMs = Date.now();
  lecState.spokenSeconds = 0;

  lecPrepScreen.classList.add("hidden");
  lecSpeakScreen.classList.remove("hidden");

  lecSpeakTopicBox.textContent = lecState.selectedTopic.title;
  lecSpeakStatus.textContent = "PHASE 2: SPEAKING (Warning bell at 00:30 remaining)";
  lecSpeakTimer.textContent = formatMMSS(lecState.speakTimeLeft);
  lecSpeakTimer.classList.remove("urgent");

  playBeep(820, 220);
  startSpeechCapture();

  clearInterval(lecState.speakInterval);
  lecState.speakInterval = setInterval(() => {
    lecState.speakTimeLeft--;
    lecSpeakTimer.textContent = formatMMSS(lecState.speakTimeLeft);

    if (lecState.speakTimeLeft === LEC_WARN_REMAINING && !lecState.warningPlayed) {
      lecState.warningPlayed = true;
      lecSpeakTimer.classList.add("urgent");
      lecSpeakStatus.textContent = "WARNING: 30 SECONDS REMAINING — CONCLUDE YOUR POINTS";
      playBeep(980, 180);
      setTimeout(() => playBeep(980, 180), 260);
    }

    if (lecState.speakTimeLeft <= 0) {
      finishLecturetteSession();
    }
  }, 1000);
}

lecStartSpeakBtn.addEventListener("click", enterSpeakPhase);
lecFinishBtn.addEventListener("click", finishLecturetteSession);

function countFillerWords(text) {
  const fillers = ["um", "uh", "like", "basically", "actually", "you know", "sort of", "kind of"];
  const lower = text.toLowerCase();
  let count = 0;
  fillers.forEach((f) => {
    const escaped = f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = lower.match(new RegExp(`\\b${escaped}\\b`, "g"));
    if (matches) count += matches.length;
  });
  return count;
}

async function finishLecturetteSession() {
  if (lecSpeakScreen.classList.contains("hidden")) return;

  lecState.spokenSeconds = Math.max(
    1,
    Math.min(LEC_SPEAK_SECONDS, Math.round((Date.now() - lecState.speechStartMs) / 1000))
  );
  stopLecturetteTimersAndMedia();
  playBeep(620, 320);

  lecSpeakScreen.classList.add("hidden");
  lecResultScreen.classList.remove("hidden");

  lecState.activeOlqFilter = null;
  lecState.selectedResponseIndex = null;

  const transcript = lecTranscriptInput.value.trim();
  const notes = lecNotesInput.value.trim();
  const combinedText = transcript || notes || "(No transcript or notes entered)";
  const wordsSpoken =
    combinedText === "(No transcript or notes entered)" ? 0 : countWords(combinedText);
  const fillerCount = wordsSpoken > 0 ? countFillerWords(combinedText) : 0;
  const wpm = wordsSpoken > 0 ? Math.round((wordsSpoken / lecState.spokenSeconds) * 60) : 0;

  lecMetricsBar.innerHTML = `
    <span class="metric-pill">⏱️ Duration: ${formatMMSS(lecState.spokenSeconds)} / 03:00</span>
    <span class="metric-pill">🗣️ Words: ${wordsSpoken} (${wpm} WPM)</span>
    <span class="metric-pill">⚠️ Filler Words: ${fillerCount}</span>
  `;

  setTimeout(() => {
    if (lecState.audioUrl) {
      lecAudioBox.classList.remove("hidden");
      lecAudioPlayer.src = lecState.audioUrl;
    } else {
      lecAudioBox.classList.add("hidden");
    }
  }, 200);

  lecRatingEl.textContent = "Rating: Analyzing...";
  lecSummaryEl.textContent = "Evaluating your Lecturette content, structure, and OLQs...";
  lecTipsEl.textContent = "";
  lecResultsList.innerHTML = "";
  lecOlqFilterBarEl.innerHTML = "";

  const normalized = [
    {
      number: 1,
      prompt: `${lecState.selectedTopic.title} [${lecState.selectedTopic.category}]`,
      answer: transcript
        ? `${transcript}${notes ? ` | Prep Notes: ${notes}` : ""}`
        : notes
        ? `Prep Notes: ${notes}`
        : "(No speech text recorded)",
      blank: wordsSpoken === 0,
      seedOlqs: lecState.selectedTopic.olqs
    }
  ];

  const extraContext = `Spoken duration: ${lecState.spokenSeconds}s out of 180s; Word count: ${wordsSpoken}; Approx WPM: ${wpm}; Filler words detected: ${fillerCount}.`;

  const apiKey = apiKeyInput.value.trim();
  if (apiKey && wordsSpoken > 0) {
    try {
      lecState.evalData = await evaluateWithGeminiGeneric(apiKey, normalized, "lec", extraContext);
    } catch {
      lecState.evalData = evaluateHeuristicGeneric(normalized, "lec");
    }
  } else {
    lecState.evalData = evaluateHeuristicGeneric(normalized, "lec");
  }

  saveSessionToHistory(
    "LEC",
    `Lecturette: ${lecState.selectedTopic.title}`,
    lecState.evalData
  );

  renderInteractiveModuleResults({
    stateObj: lecState,
    kind: "lec",
    ratingEl: lecRatingEl,
    summaryEl: lecSummaryEl,
    tipsEl: lecTipsEl,
    chipBarEl: lecOlqFilterBarEl,
    resultsListEl: lecResultsList,
    inspectorHintEl: lecInspectorHintEl,
    canvasId: "lecRadarChart",
    chipBarSelector: "#lec-olq-filter-bar",
    cardSelector: "#lec-results-list",
    chartLabel: "Lecturette OLQ Score (/10)"
  });
}

lecRestartBtn.addEventListener("click", () => {
  stopLecturetteTimersAndMedia();
  lecResultScreen.classList.add("hidden");
  lecTopicScreen.classList.remove("hidden");
  drawFourLecturetteTopics();
});

updateLecPoolStatus();
drawFourLecturetteTopics();

// ==================== PPDT MODULE DATA & LOGIC ====================
const PPDT_BANK = [
  {
    id: "PPDT01",
    theme: "Flood Relief & Local Coordination",
    sceneText: "Waterlogged village lane after heavy rain; three figures near a raised embankment and small boat.",
    olqs: ["Initiative", "Cooperation", "Effective Intelligence", "Sense of Responsibility"]
  },
  {
    id: "PPDT02",
    theme: "Hill Trail & Route Planning",
    sceneText: "Rocky mountain trail with mist and a map/compass check by two trekkers at a fork.",
    olqs: ["Effective Intelligence", "Reasoning Ability", "Organizing Ability", "Determination"]
  },
  {
    id: "PPDT03",
    theme: "Community Health / First Aid Camp",
    sceneText: "Outdoor camp setup under shade with two volunteers assisting a seated person and a medical kit.",
    olqs: ["Sense of Responsibility", "Cooperation", "Social Adaptability", "Ability to Influence the Group"]
  },
  {
    id: "PPDT04",
    theme: "Power Outage / Night Duty Check",
    sceneText: "Dimly lit control/study room at night with a flashlight beam on a notebook and wall chart.",
    olqs: ["Stamina", "Sense of Responsibility", "Speed of Decision", "Self-Confidence"]
  },
  {
    id: "PPDT05",
    theme: "Team Briefing Before Field Task",
    sceneText: "Small group gathered around a sketch board outdoors pointing toward a marked route.",
    olqs: ["Ability to Influence the Group", "Power of Expression", "Organizing Ability", "Cooperation"]
  },
  {
    id: "PPDT06",
    theme: "Water Conservation & Check Dam",
    sceneText: "Dry riverbed with stone bund/check-dam work and two people inspecting water flow.",
    olqs: ["Initiative", "Effective Intelligence", "Determination", "Sense of Responsibility"]
  },
  {
    id: "PPDT07",
    theme: "Delayed Transit / Alternative Plan",
    sceneText: "Railway platform or bus stand at dusk with luggage and two travelers checking a timetable.",
    olqs: ["Social Adaptability", "Speed of Decision", "Reasoning Ability", "Self-Confidence"]
  },
  {
    id: "PPDT08",
    theme: "Sports / Drill Recovery",
    sceneText: "Running track at dawn with one runner stretching/hydrating while a teammate checks in.",
    olqs: ["Stamina", "Cooperation", "Liveliness", "Determination"]
  }
];

const PPDT_OBSERVE_SECONDS = 30;
const PPDT_WRITE_SECONDS = 240;
const PPDT_USED_KEY = "ssb_used_ppdt_ids_v1";

const ppdtState = {
  currentScene: null,
  observeTimeLeft: PPDT_OBSERVE_SECONDS,
  writeTimeLeft: PPDT_WRITE_SECONDS,
  observeInterval: null,
  writeInterval: null,
  radarChart: null,
  activeOlqFilter: null,
  selectedResponseIndex: null,
  evalData: null
};

const ppdtStartScreen = document.getElementById("ppdt-start-screen");
const ppdtObserveScreen = document.getElementById("ppdt-observe-screen");
const ppdtWriteScreen = document.getElementById("ppdt-write-screen");
const ppdtResultScreen = document.getElementById("ppdt-result-screen");

const ppdtPoolStatus = document.getElementById("ppdt-pool-status");
const ppdtResetHistoryBtn = document.getElementById("ppdt-reset-history-btn");
const ppdtStartBtn = document.getElementById("ppdt-start-btn");
const ppdtObserveTimer = document.getElementById("ppdt-observe-timer");
const ppdtSceneCanvas = document.getElementById("ppdtSceneCanvas");
const ppdtSkipObserveBtn = document.getElementById("ppdt-skip-observe-btn");

const ppdtWriteTimer = document.getElementById("ppdt-write-timer");
const ppdtCharInput = document.getElementById("ppdt-char-input");
const ppdtActionInput = document.getElementById("ppdt-action-input");
const ppdtStoryInput = document.getElementById("ppdt-story-input");
const ppdtNarrationInput = document.getElementById("ppdt-narration-input");
const ppdtLiveStats = document.getElementById("ppdt-live-stats");
const ppdtFinishBtn = document.getElementById("ppdt-finish-btn");

const ppdtRatingEl = document.getElementById("ppdt-rating");
const ppdtSummaryEl = document.getElementById("ppdt-summary");
const ppdtInspectorHintEl = document.getElementById("ppdt-inspector-hint");
const ppdtOlqFilterBarEl = document.getElementById("ppdt-olq-filter-bar");
const ppdtTipsEl = document.getElementById("ppdt-tips");
const ppdtCritiqueBoxEl = document.getElementById("ppdt-critique-box");
const ppdtResultsList = document.getElementById("ppdt-results-list");
const ppdtRetrySameBtn = document.getElementById("ppdt-retry-same-btn");
const ppdtRestartBtn = document.getElementById("ppdt-restart-btn");

function updatePpdtLiveStats() {
  ppdtLiveStats.textContent = `Story: ${countWords(ppdtStoryInput.value)} words • Narration: ${countWords(
    ppdtNarrationInput.value
  )} words`;
}
ppdtStoryInput.addEventListener("input", updatePpdtLiveStats);
ppdtNarrationInput.addEventListener("input", updatePpdtLiveStats);

function getPpdtUsed() {
  try {
    return JSON.parse(localStorage.getItem(PPDT_USED_KEY)) || [];
  } catch {
    return [];
  }
}

function updatePpdtPoolStatus() {
  const used = new Set(getPpdtUsed());
  const remaining = PPDT_BANK.filter((p) => !used.has(p.id)).length;
  ppdtPoolStatus.textContent = `Unused pictures available: ${remaining} of ${PPDT_BANK.length}`;
}

function pickNonRepeatingPpdtScene() {
  let used = getPpdtUsed();
  let available = PPDT_BANK.filter((p) => !used.includes(p.id));
  if (available.length < 1) {
    used = [];
    available = [...PPDT_BANK];
  }
  const chosen = shuffleArray(available)[0];
  localStorage.setItem(PPDT_USED_KEY, JSON.stringify([...new Set([...used, chosen.id])]));
  updatePpdtPoolStatus();
  return chosen;
}

ppdtResetHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(PPDT_USED_KEY);
  updatePpdtPoolStatus();
});

function stopPpdtTimers() {
  clearInterval(ppdtState.observeInterval);
  clearInterval(ppdtState.writeInterval);
}

function drawPpdtSceneIllustration(scene) {
  if (!ppdtSceneCanvas) return;
  const ctx = ppdtSceneCanvas.getContext("2d");
  const w = ppdtSceneCanvas.width;
  const h = ppdtSceneCanvas.height;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, "#24302b");
  skyGrad.addColorStop(0.6, "#3a4942");
  skyGrad.addColorStop(1, "#1b2420");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#2c3933";
  ctx.beginPath();
  ctx.moveTo(0, 195);
  ctx.quadraticCurveTo(180, 130, 380, 185);
  ctx.quadraticCurveTo(560, 225, w, 165);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#17201c";
  ctx.fillRect(0, 225, w, h - 225);

  ctx.strokeStyle = "rgba(220, 232, 224, 0.08)";
  ctx.lineWidth = 1;
  for (let y = 24; y < h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const figures = [
    { x: 240, y: 175, scale: 1.0 },
    { x: 355, y: 185, scale: 0.92 },
    { x: 470, y: 170, scale: 1.04 }
  ];

  figures.forEach((fig) => {
    ctx.save();
    ctx.translate(fig.x, fig.y);
    ctx.scale(fig.scale, fig.scale);

    ctx.fillStyle = "#cbd5cf";
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#9fb0a6";
    ctx.beginPath();
    ctx.roundRect(-14, 16, 28, 46, 8);
    ctx.fill();

    ctx.strokeStyle = "#9fb0a6";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 62);
    ctx.lineTo(-10, 102);
    ctx.moveTo(6, 62);
    ctx.lineTo(12, 102);
    ctx.stroke();

    ctx.restore();
  });

  ctx.fillStyle = "rgba(17, 24, 21, 0.82)";
  ctx.fillRect(16, h - 46, w - 32, 32);
  ctx.fillStyle = "#d9e5dd";
  ctx.font = "600 13px 'Segoe UI', sans-serif";
  ctx.fillText(`Visual Cue: ${scene.sceneText}`, 28, h - 25);
}

function buildHeuristicPpdtCritique({ scene, chars, action, story, narration, evalData }) {
  const flaws = [];
  const improvements = [];
  const combined = `${story} ${narration} ${action}`.trim();
  const lower = combined.toLowerCase();
  const wordCount = countWords(story);

  if (!story) {
    flaws.push("No main story text was written during the writing phase.");
    improvements.push("Write a clear 4–6 sentence story covering what led up to the scene, what the protagonist does, and how it resolves.");
  } else if (wordCount < 25) {
    flaws.push(`Story is fairly short (${wordCount} words), which can leave gaps in context or action steps.`);
    improvements.push("Expand slightly (around 40–75 words) so the background, practical steps, and outcome all read naturally.");
  }

  if (!chars) {
    flaws.push("Main character details (age, role, mood) were not marked clearly.");
    improvements.push("Specify a realistic age, mood, and role for your central character (e.g., 'Arjun, 23, calm and focused').");
  }

  if (!action) {
    flaws.push("Core action / central theme is not stated in a crisp line.");
    improvements.push("Define one clear, practical action the protagonist takes to move the situation forward.");
  }

  const hasActionVerb = /\b(plan|planned|organize|organized|coordinate|coordinated|guide|guided|assess|assessed|help|helped|check|checked|decide|decided|lead|led|arrange|arranged|inform|informed|resolve|resolved)\b/i.test(
    combined
  );
  if (story && !hasActionVerb) {
    flaws.push("The narrative leans more toward description or observation than concrete action.");
    improvements.push("Show what the protagonist actively does next—such as assessing the situation, dividing tasks, or coordinating help.");
  }

  const negMatches = ["fear", "afraid", "can't", "cant", "fail", "failure", "panic", "worried", "give up", "impossible"].filter(
    (w) => lower.includes(w)
  );
  if (negMatches.length > 0) {
    flaws.push(`Negative or anxious wording detected (${negMatches.join(", ")}), which can pull down emotional balance/positivity.`);
    improvements.push("Frame challenges calmly and constructively—acknowledge the problem briefly, then focus on practical steps and resolution.");
  }

  if (story && wordCount >= 12 && !/\b(result|outcome|resolved|completed|safely|successfully|improved|settled|back on track|evening|next day)\b/i.test(lower)) {
    flaws.push("The ending/outcome feels open-ended rather than showing a realistic conclusion.");
    improvements.push("Close with a grounded, realistic outcome showing how the situation ends constructively.");
  }

  if (flaws.length === 0) {
    flaws.push("Minor polish opportunity: tightening sentence transitions can make the narration even sharper in a group discussion.");
    improvements.push("Keep each sentence crisp so your 1-minute narration hits background, action, and outcome smoothly.");
  }

  const heroLabel = chars ? chars.split(",")[0].trim() : "Kabir (23, calm and practical)";
  const actionLabel = action
    ? action.toLowerCase()
    : `assessed the situation around "${scene.theme.toLowerCase()}" and coordinated practical steps with the group`;

  const improvedStory =
    evalData.improvedStory ||
    `${heroLabel} observed the situation during "${scene.theme}" and quickly took stock of what needed immediate attention. ${heroLabel.split("(")[0].trim()} ${actionLabel}, dividing tasks clearly so everyone could contribute safely. By working steadily with the others, the immediate issue was brought under control with a practical, realistic outcome.`;

  return { flaws, improvements, improvedStory };
}

function renderPpdtCritique(critique) {
  if (!ppdtCritiqueBoxEl) return;

  const flawsHtml = (critique.flaws || []).map((f) => `<li>${f}</li>`).join("");
  const fixesHtml = (critique.improvements || []).map((imp) => `<li>${imp}</li>`).join("");

  ppdtCritiqueBoxEl.innerHTML = `
    <div class="critique-block">
      <div class="critique-heading flaws">⚠️ Flaws Identified in Your Story</div>
      <ul class="critique-list">${flawsHtml}</ul>
    </div>
    <div class="critique-block">
      <div class="critique-heading fixes">🛠️ How to Improve It</div>
      <ul class="critique-list">${fixesHtml}</ul>
    </div>
    <div class="critique-block">
      <div class="critique-heading sample">✍️ Stronger Sample Story Reference</div>
      <div class="sample-story-box">${critique.improvedStory}</div>
    </div>
  `;
  ppdtCritiqueBoxEl.classList.remove("hidden");
}

function beginPpdtWithScene(scene) {
  stopPpdtTimers();
  ppdtState.currentScene = scene;
  ppdtState.observeTimeLeft = PPDT_OBSERVE_SECONDS;
  ppdtState.writeTimeLeft = PPDT_WRITE_SECONDS;
  ppdtState.activeOlqFilter = null;
  ppdtState.selectedResponseIndex = null;

  ppdtCharInput.value = "";
  ppdtActionInput.value = "";
  ppdtStoryInput.value = "";
  ppdtNarrationInput.value = "";
  updatePpdtLiveStats();

  ppdtStartScreen.classList.add("hidden");
  ppdtWriteScreen.classList.add("hidden");
  ppdtResultScreen.classList.add("hidden");
  ppdtObserveScreen.classList.remove("hidden");

  drawPpdtSceneIllustration(ppdtState.currentScene);
  ppdtObserveTimer.textContent = formatMMSS(ppdtState.observeTimeLeft);
  ppdtObserveTimer.classList.remove("urgent");

  playBeep(680, 150);

  ppdtState.observeInterval = setInterval(() => {
    ppdtState.observeTimeLeft--;
    ppdtObserveTimer.textContent = formatMMSS(ppdtState.observeTimeLeft);
    if (ppdtState.observeTimeLeft <= 5 && ppdtState.observeTimeLeft > 0) {
      ppdtObserveTimer.classList.add("urgent");
    }
    if (ppdtState.observeTimeLeft <= 0) {
      enterPpdtWritePhase();
    }
  }, 1000);
}

function startPpdtSession() {
  beginPpdtWithScene(pickNonRepeatingPpdtScene());
}

function enterPpdtWritePhase() {
  clearInterval(ppdtState.observeInterval);
  ppdtState.writeTimeLeft = PPDT_WRITE_SECONDS;

  ppdtObserveScreen.classList.add("hidden");
  ppdtWriteScreen.classList.remove("hidden");

  ppdtWriteTimer.textContent = formatMMSS(ppdtState.writeTimeLeft);
  ppdtWriteTimer.classList.remove("urgent");
  ppdtStoryInput.focus();

  playBeep(820, 220);

  clearInterval(ppdtState.writeInterval);
  ppdtState.writeInterval = setInterval(() => {
    ppdtState.writeTimeLeft--;
    ppdtWriteTimer.textContent = formatMMSS(ppdtState.writeTimeLeft);
    if (ppdtState.writeTimeLeft <= 20 && ppdtState.writeTimeLeft > 0) {
      ppdtWriteTimer.classList.add("urgent");
    }
    if (ppdtState.writeTimeLeft <= 0) {
      finishPpdtSession();
    }
  }, 1000);
}

ppdtSkipObserveBtn.addEventListener("click", enterPpdtWritePhase);
ppdtFinishBtn.addEventListener("click", finishPpdtSession);

ppdtStoryInput.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key === "Enter" && !ppdtWriteScreen.classList.contains("hidden")) {
    e.preventDefault();
    finishPpdtSession();
  }
});

async function finishPpdtSession() {
  if (ppdtWriteScreen.classList.contains("hidden")) return;
  stopPpdtTimers();
  playBeep(920, 260);

  ppdtWriteScreen.classList.add("hidden");
  ppdtResultScreen.classList.remove("hidden");

  ppdtRatingEl.textContent = "Rating: Analyzing...";
  ppdtSummaryEl.textContent = "Evaluating your PPDT story, flaws, and 15-OLQ profile...";
  ppdtTipsEl.textContent = "";
  ppdtCritiqueBoxEl.classList.add("hidden");
  ppdtCritiqueBoxEl.innerHTML = "";
  ppdtResultsList.innerHTML = "";
  ppdtOlqFilterBarEl.innerHTML = "";

  const chars = ppdtCharInput.value.trim();
  const action = ppdtActionInput.value.trim();
  const story = ppdtStoryInput.value.trim();
  const narration = ppdtNarrationInput.value.trim();

  const fullText = [
    chars ? `Characters: ${chars}` : "",
    action ? `Core Action: ${action}` : "",
    story ? `Story: ${story}` : "",
    narration ? `Narration Summary: ${narration}` : ""
  ]
    .filter(Boolean)
    .join(" | ");

  const wordCount = countWords(story || narration || action);

  const normalized = [
    {
      number: 1,
      prompt: `${ppdtState.currentScene.theme} — ${ppdtState.currentScene.sceneText}`,
      answer: fullText || "(No story entered)",
      blank: wordCount === 0,
      seedOlqs: ppdtState.currentScene.olqs
    }
  ];

  const apiKey = apiKeyInput.value.trim();
  if (apiKey && wordCount > 0) {
    try {
      ppdtState.evalData = await evaluateWithGeminiGeneric(apiKey, normalized, "ppdt");
    } catch {
      ppdtState.evalData = evaluateHeuristicGeneric(normalized, "ppdt");
    }
  } else {
    ppdtState.evalData = evaluateHeuristicGeneric(normalized, "ppdt");
  }

  const fallbackCritique = buildHeuristicPpdtCritique({
    scene: ppdtState.currentScene,
    chars,
    action,
    story,
    narration,
    evalData: ppdtState.evalData
  });

  const finalCritique = {
    flaws:
      ppdtState.evalData.flaws && ppdtState.evalData.flaws.length > 0
        ? ppdtState.evalData.flaws
        : fallbackCritique.flaws,
    improvements:
      ppdtState.evalData.improvements && ppdtState.evalData.improvements.length > 0
        ? ppdtState.evalData.improvements
        : fallbackCritique.improvements,
    improvedStory: ppdtState.evalData.improvedStory || fallbackCritique.improvedStory
  };

  saveSessionToHistory(
    "PPDT",
    `PPDT: ${ppdtState.currentScene.theme}`,
    ppdtState.evalData
  );

  renderInteractiveModuleResults({
    stateObj: ppdtState,
    kind: "ppdt",
    ratingEl: ppdtRatingEl,
    summaryEl: ppdtSummaryEl,
    tipsEl: ppdtTipsEl,
    chipBarEl: ppdtOlqFilterBarEl,
    resultsListEl: ppdtResultsList,
    inspectorHintEl: ppdtInspectorHintEl,
    canvasId: "ppdtRadarChart",
    chipBarSelector: "#ppdt-olq-filter-bar",
    cardSelector: "#ppdt-results-list",
    chartLabel: "PPDT OLQ Score (/10)"
  });

  renderPpdtCritique(finalCritique);
}

ppdtRetrySameBtn.addEventListener("click", () => {
  if (ppdtState.currentScene) {
    beginPpdtWithScene(ppdtState.currentScene);
  }
});

ppdtStartBtn.addEventListener("click", startPpdtSession);
ppdtRestartBtn.addEventListener("click", () => {
  stopPpdtTimers();
  updatePpdtPoolStatus();
  ppdtResultScreen.classList.add("hidden");
  ppdtStartScreen.classList.remove("hidden");
});
updatePpdtPoolStatus();

// ==================== SESSION HISTORY MODULE LOGIC ====================
const histState = {
  filter: "ALL",
  selectedId: null,
  radarChart: null
};

const histStatsBar = document.getElementById("hist-stats-bar");
const histChartPanel = document.getElementById("hist-chart-panel");
const histSelectedTitle = document.getElementById("hist-selected-title");
const histSelectedMeta = document.getElementById("hist-selected-meta");
const histSelectedSummary = document.getElementById("hist-selected-summary");
const histListEl = document.getElementById("hist-list");
const histClearBtn = document.getElementById("hist-clear-btn");

document.querySelectorAll("[data-hist-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    histState.filter = btn.dataset.histFilter;
    document.querySelectorAll("[data-hist-filter]").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    renderSessionHistory();
  });
});

histClearBtn.addEventListener("click", () => {
  localStorage.removeItem(SESSION_HISTORY_KEY);
  histState.selectedId = null;
  if (histState.radarChart) {
    histState.radarChart.destroy();
    histState.radarChart = null;
  }
  histChartPanel.classList.add("hidden");
  renderSessionHistory();
});

function renderSessionHistory() {
  const allRecords = getSessionHistory();
  const filtered =
    histState.filter === "ALL"
      ? allRecords
      : allRecords.filter((item) => item.module === histState.filter);

  const avgRating =
    filtered.length > 0
      ? (
          filtered.reduce((sum, r) => sum + (Number(r.ratingOutOf10) || 0), 0) / filtered.length
        ).toFixed(1)
      : "--";

  histStatsBar.innerHTML = `
    <span class="metric-pill">📊 Sessions Shown: ${filtered.length}</span>
    <span class="metric-pill">⭐ Average Rating: ${avgRating} / 10</span>
    <span class="metric-pill">💾 Total Saved: ${allRecords.length}</span>
  `;

  histListEl.innerHTML = "";

  if (filtered.length === 0) {
    histChartPanel.classList.add("hidden");
    histListEl.innerHTML = `<p class="ai-summary">No completed sessions in this view yet. Finish a WAT, SRT, Lecturette, or PPDT run to log it here.</p>`;
    return;
  }

  const activeRecord =
    filtered.find((r) => r.id === histState.selectedId) || filtered[0];
  histState.selectedId = activeRecord.id;

  histChartPanel.classList.remove("hidden");
  histSelectedTitle.textContent = `${activeRecord.moduleName} — 15-OLQ Profile`;
  histSelectedMeta.textContent = `${activeRecord.timestamp} • Rating: ${Number(
    activeRecord.ratingOutOf10
  ).toFixed(1)}/10`;
  histSelectedSummary.textContent = activeRecord.summary;

  histState.radarChart = buildRadarChart(
    "histRadarChart",
    histState.radarChart,
    activeRecord,
    `${activeRecord.module} OLQ Score (/10)`
  );

  filtered.forEach((rec) => {
    const card = document.createElement("div");
    card.className = `history-card ${rec.id === activeRecord.id ? "selected" : ""}`;
    card.innerHTML = `
      <div class="result-top">
        <span class="result-word">[${rec.module}] ${rec.moduleName}</span>
        <span class="mini-tag">${rec.timestamp} • ${Number(rec.ratingOutOf10).toFixed(1)}/10</span>
      </div>
      <div class="result-answer">${rec.summary}</div>
    `;

    card.addEventListener("click", () => {
      histState.selectedId = rec.id;
      renderSessionHistory();
    });

    histListEl.appendChild(card);
  });
}

// ==================== TAB NAVIGATION (WIRED AT END) ====================
const tabWatBtn = document.getElementById("tab-wat-btn");
const tabSrtBtn = document.getElementById("tab-srt-btn");
const tabLecBtn = document.getElementById("tab-lec-btn");
const tabPpdtBtn = document.getElementById("tab-ppdt-btn");
const tabHistBtn = document.getElementById("tab-hist-btn");

const watSection = document.getElementById("wat-section");
const srtSection = document.getElementById("srt-section");
const lecSection = document.getElementById("lec-section");
const ppdtSection = document.getElementById("ppdt-section");
const histSection = document.getElementById("hist-section");

function switchTab(target) {
  clearInterval(watState.timerInterval);
  clearInterval(srtState.timerInterval);
  stopLecturetteTimersAndMedia();
  stopPpdtTimers();

  tabWatBtn.classList.toggle("active", target === "wat");
  tabSrtBtn.classList.toggle("active", target === "srt");
  tabLecBtn.classList.toggle("active", target === "lec");
  tabPpdtBtn.classList.toggle("active", target === "ppdt");
  tabHistBtn.classList.toggle("active", target === "hist");

  watSection.classList.toggle("hidden", target !== "wat");
  srtSection.classList.toggle("hidden", target !== "srt");
  lecSection.classList.toggle("hidden", target !== "lec");
  ppdtSection.classList.toggle("hidden", target !== "ppdt");
  histSection.classList.toggle("hidden", target !== "hist");

  if (target === "wat") updateWatPoolStatus();
  if (target === "srt") updateSrtPoolStatus();
  if (target === "lec") {
    updateLecPoolStatus();
    if (lecState.drawnTopics.length === 0) {
      drawFourLecturetteTopics();
    }
  }
  if (target === "ppdt") updatePpdtPoolStatus();
  if (target === "hist") renderSessionHistory();
}

tabWatBtn.addEventListener("click", () => switchTab("wat"));
tabSrtBtn.addEventListener("click", () => switchTab("srt"));
tabLecBtn.addEventListener("click", () => switchTab("lec"));
tabPpdtBtn.addEventListener("click", () => switchTab("ppdt"));
tabHistBtn.addEventListener("click", () => switchTab("hist"));