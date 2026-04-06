/* Smart Crop Advisory Bot — Pro (Free APIs)
   Features implemented:
   - Multi-language UI (12 languages) (i18n strings for core texts)
   - 3D animated robot (three.js simple floating cube)
   - AI crop advisory (local rule-based + weather via Open-Meteo)
   - GPS auto location (navigator.geolocation) + reverse geocode via Nominatim
   - Chat history saved to localStorage (persists images as dataURL)
   - Export chat to PDF (jsPDF)
   - Plant disease detection: local heuristic (color spot detection) + option to call a free model endpoint
   - Voice reply autoplay toggle (speechSynthesis)
   - Quick suggestion buttons
   - Theme presets (Light/Dark/Neon)
   - Farmer Mode Beginner/Expert (adjust verbosity)
   - Multi-image upload
   - Download ZIP (simple client-side assembled zip of current three files — simulated by preparing text blob)
*/

/* ========== DOM refs ========== */
const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const attachBtn = document.getElementById('attach-btn');
const fileInput = document.getElementById('file-input');
const langSelect = document.getElementById('lang-select');
const voiceAuto = document.getElementById('voice-autoplay');
const themeBtn = document.getElementById('theme-btn');
const locBtn = document.getElementById('loc-btn');
const exportPdfBtn = document.getElementById('export-pdf');
const quickButtons = document.querySelectorAll('.quick-btn');
const modeBegin = document.getElementById('mode-beginner');
const modeExpert = document.getElementById('mode-expert');
const themePresets = document.querySelectorAll('.theme-preset');
const clearChatBtn = document.getElementById('clear-chat');
const locationLabel = document.getElementById('location-label');
const typingIndicator = document.getElementById('typing-indicator');
const customModelUrl = document.getElementById('custom-model-url');
const analyzeRemoteBtn = document.getElementById('analyze-remote');
const downloadZipBtn = document.getElementById('download-zip');

/* ========== State ========== */
let state = {
  lang: 'en',
  mode: 'beginner', // beginner | expert
  theme: 'light', // light | dark | neon
  lat: null, lon: null, place: null,
  history: [] // {who:'user'|'bot'|'system', content:html, time:iso}
};

/* ========== i18n (core phrases only) ========== */
const I18N = {
  en: { greeting: 'Hello — ask about crop tips, watering, pests, weather or use your location.', analyzing: 'Analyzing...', locationDenied:'Location denied or unavailable.', pdfPreparing:'Preparing PDF...' },
  hi: { greeting: 'नमस्ते — फसल सलाह, सिंचाई, कीट, मौसम के बारे में पूछें या स्थान साझा करें।', analyzing:'विश्लेषण हो रहा है...', locationDenied:'स्थान नाकार दिया गया या उपलब्ध नहीं है।', pdfPreparing:'PDF तैयार किया जा रहा है...' },
  bn: { greeting: 'নমস্কার — ফসল, জলপ্রপাত, পোকামাকড়, আবহাওয়া সম্পর্কে জিজ্ঞাসা করুন।', analyzing:'বিশ্লেষণ চলছে...', locationDenied:'অবস্থান অস্বীকৃত বা উপলব্ধ নয়।', pdfPreparing:'PDF তৈরি হচ্ছে...' },
  mr: { greeting: 'नमस्कार — पिक, पाणी, कीटक, हवामान बद्दल विचारा किंवा स्थान शेअर करा.', analyzing:'विश्लेषित करीत आहे...', locationDenied:'स्थान नाकारले गेले किंवा उपलब्ध नाही.', pdfPreparing:'PDF तयार करत आहे...' },
  te: { greeting: 'హలో — పంటల సలహా, నీరు, పెస్ట్లు, వాతావరణాన్ని అడగండి లేదా మీ స్థానం పంచుకోండి.', analyzing:'విశ్లేషణ జరుగుతోంది...', locationDenied:'స్థానం నిరాకరించబడింది లేదా అందుబాటులో లేదు.', pdfPreparing:'PDF సిద్ధం చేస్తున్నారు...' },
  ta: { greeting: 'வணக்கம் — பயிர் ஆலோசனை, நீர்ப்பாசன, பூச்சிகள், வானிலை பற்றி கேளுங்கள் அல்லது இடத்தை பகிரவும்.', analyzing:'பரிசோதனை நடைபெற்று வருகிறது...', locationDenied:'இடம் மறுக்கப்பட்டது அல்லது கிடைக்கவில்லை.', pdfPreparing:'PDF தயாரிப்பு...' },
  gu: { greeting: 'નમસ્તે — પાક સલાહ, પાણી, કીટકો, હવામાન વિશે પૂછો અથવા સ્થાન શેર કરો.', analyzing:'વિશ્લેષણ ચાલુ છે...', locationDenied:'સ્થાન નકારવામાં આવ્યું અથવા ઉપલબ્ધ નથી.', pdfPreparing:'PDF તૈયાર કરવામાં આવી રહ્યું છે...' },
  kn: { greeting: 'ನಮಸ್ಕಾರ — ಬೆಳೆ ಸಲಹೆ, ನೀರು, ಪೆಸ್ಟ್, ಹವಾಮಾನ ಕುರಿತು ಕೇಳಿ ಅಥವಾ ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ.', analyzing:'ವಿಶ್ಲೇಷಣೆ ನಡೆಯುತ್ತಿದೆ...', locationDenied:'ಸ್ಥಳ ನಿರಾಕರಿಸಲ್ಪಟ್ಟಿದೆ ಅಥವಾ ಲಭ್ಯವಿಲ್ಲ.', pdfPreparing:'PDF ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...' },
  ml: { greeting: 'നമസ്കാരം — വിള, വെള്ളം, പടുങ്ങള്‍, കാലാവസ്ഥയെ കുറിച്ച് ചോദിക്കൂ അല്ലെങ്കില്‍ സ്ഥലം പങ്കുവെക്കൂ.', analyzing:'വിശകലനം നടക്കുന്നു...', locationDenied:'സംസ്ഥാനത്തെ നിരസിച്ചു അല്ലെങ്കില്‍ ലഭ്യമല്ല.', pdfPreparing:'PDF ഒരുക്കുന്നു...' },
  ur: { greeting: 'سلام — فصل کے مشورے، پانی، کیڑے، موسم کے بارے میں پوچھیں یا مقام شئیر کریں۔', analyzing:'تجزیہ جاری ہے...', locationDenied:'مقام مسترد یا دستیاب نہیں ہے۔', pdfPreparing:'PDF تیار کیا جا رہا ہے...' },
  es: { greeting: 'Hola — pregunta sobre cultivo, riego, plagas o clima, o comparte tu ubicación.', analyzing:'Analizando...', locationDenied:'Ubicación denegada o no disponible.', pdfPreparing:'Preparando PDF...' },
  fr: { greeting: 'Bonjour — demandez des conseils sur la culture, l\'irrigation, les ravageurs ou la météo, ou partagez votre position.', analyzing:'Analyse en cours...', locationDenied:'Localisation refusée ou indisponible.', pdfPreparing:'Préparation du PDF...' }
};

/* ========== Persistence ========== */
function save() { localStorage.setItem('cropbot_state', JSON.stringify(state)); }
function load() {
  const s = JSON.parse(localStorage.getItem('cropbot_state') || 'null');
  if (s) state = Object.assign(state, s);
}
load();

/* ========== UI init ========== */
langSelect.value = state.lang;
if (state.theme === 'dark') document.documentElement.classList.add('dark');
if (state.mode === 'expert') modeExpert.classList.add('active'); else modeBegin.classList.add('active');
updateLocationLabel();

/* Load saved history */
if (state.history && state.history.length) {
  state.history.forEach(h => appendMessage(h.who, h.content, false));
} else {
  botSpeak(I18N[state.lang].greeting);
  appendMessage('bot', escapeHtml(I18N[state.lang].greeting), true);
}

/* ========== 3D robot (simple float cube with three.js) ========== */
(function init3DRobot(){
  try {
    const canvas = document.getElementById('robot-canvas');
    const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
    camera.position.z = 3;

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5,5,5);
    scene.add(light);
    const ambient = new THREE.AmbientLight(0x404040, 1.2);
    scene.add(ambient);

    const geom = new THREE.BoxGeometry(1,1,1);
    const mat = new THREE.MeshStandardMaterial({color:0x0ea5e9, metalness:0.3, roughness:0.35});
    const cube = new THREE.Mesh(geom, mat);
    scene.add(cube);

    // add "eye" inset
    const eyeGeom = new THREE.PlaneGeometry(0.6,0.2);
    const eyeMat = new THREE.MeshBasicMaterial({color:0x0b1220});
    const eye = new THREE.Mesh(eyeGeom, eyeMat);
    eye.position.set(0,0.1,0.51);
    scene.add(eye);

    function resize() {
      const w = canvas.clientWidth; const h = canvas.clientHeight;
      renderer.setSize(w,h,false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);

    let t0 = performance.now();
    function animate(t) {
      const dt = (t - t0) / 1000;
      cube.rotation.x = 0.2 * Math.sin(dt*1.2);
      cube.rotation.y = 0.4 * Math.sin(dt*0.9);
      cube.position.y = 0.08 * Math.sin(dt*2);
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  } catch(e){ console.warn('3D robot failed to init', e); }
})();

/* ========== Helpers: messages, speech, encode ========= */
function appendMessage(who, contentHtml, saveHistory = true) {
  const el = document.createElement('div');
  el.className = 'message ' + (who === 'user' ? 'user' : who === 'bot' ? 'bot' : 'system');
  el.innerHTML = contentHtml;
  chatBox.appendChild(el);
  chatBox.scrollTop = chatBox.scrollHeight;
  if (saveHistory) { state.history.push({who, content:contentHtml, time:new Date().toISOString()}); save(); }
}

function escapeHtml(s){ const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

function botSpeak(text) {
  const shouldSpeak = voiceAuto.checked;
  if (!shouldSpeak) return;
  try {
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    // pick voice by language if available
    const langTag = (state.lang === 'hi') ? 'hi-IN' : (state.lang === 'es' ? 'es-ES' : 'en-US');
    utter.lang = langTag;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find(vo => vo.lang && vo.lang.toLowerCase().startsWith(langTag.split('-')[0]));
    if (v) utter.voice = v;
    utter.rate = 1; utter.pitch = 1;
    utter.onend = ()=>{};
    window.speechSynthesis.speak(utter);
  } catch(e){ console.warn('speech error', e); }
}

/* ========== Typing indicator ========== */
function showTyping(){ typingIndicator.classList.remove('hidden'); }
function hideTyping(){ typingIndicator.classList.add('hidden'); }

/* ========== Quick Buttons ========== */
quickButtons.forEach(btn => {
  btn.addEventListener('click', ()=> {
    userInput.value = btn.innerText;
    handleUserSend();
  });
});

/* ========== Send handler ========== */
sendBtn.addEventListener('click', handleUserSend);
userInput.addEventListener('keypress', e => { if (e.key === 'Enter') handleUserSend(); });

function handleUserSend() {
  const text = userInput.value.trim();
  if (!text) return;
  appendMessage('user', `<div>${escapeHtml(text)}</div>`);
  userInput.value = '';
  // process
  processUserMessage(text);
}

/* ========== Process user message ========== */
async function processUserMessage(text) {
  showTyping();
  // simple natural keywords
  const t = text.toLowerCase();
  // weather request
  if (t.includes('weather') || t.includes('forecast') || t.includes('मौसम') || t.includes('वर्षा')) {
    if (state.lat && state.lon) {
      const w = await getWeather(state.lat, state.lon);
      const advice = formatWeatherAdvice(w);
      appendMessage('bot', `<div>${escapeHtml(advice).replace(/\n/g,'<br/>')}</div>`);
      botSpeak(advice);
    } else {
      appendMessage('bot', `<div>${escapeHtml(I18N[state.lang].locationDenied)}</div>`);
      botSpeak(I18N[state.lang].locationDenied);
    }
    hideTyping();
    return;
  }

  // crop suggestion
  if (t.includes('crop') || t.includes('कौन') || t.includes('किस')) {
    const suggestion = suggestCrop(state.lat);
    appendMessage('bot', `<div>${escapeHtml(suggestion)}</div>`);
    botSpeak(suggestion);
    hideTyping();
    return;
  }

  // watering
  if (t.includes('water') || t.includes('sindh') || t.includes('सिंचाई') || t.includes('पानी')) {
    const resp = (state.mode === 'beginner') ? 'Use drip irrigation where possible; water early morning or late evening. Avoid overwatering.' : 'Monitor soil moisture; target field capacity for crops. Use tensiometers/soil sensors if available.';
    appendMessage('bot', `<div>${escapeHtml(resp)}</div>`);
    botSpeak(resp);
    hideTyping();
    return;
  }

  // pest
  if (t.includes('pest') || t.includes('कीट')) {
    const resp = (state.mode === 'beginner') ? 'Inspect leaves and stems; use neem or biological controls first. Contact extension for pesticides.' : 'Scout weekly; use pheromone traps and targeted pesticides only after thresholds. Rotate modes of action to delay resistance.';
    appendMessage('bot', `<div>${escapeHtml(resp)}</div>`);
    botSpeak(resp);
    hideTyping();
    return;
  }

  // default: fallback helpful answer using available data (weather / location)
  const fallback = await composeFallbackAdvice(text);
  appendMessage('bot', `<div>${escapeHtml(fallback)}</div>`);
  botSpeak(fallback);
  hideTyping();
}

/* ========== Fallback advisory (rule-based + weather) ========== */
async function composeFallbackAdvice(userText) {
  // try to include weather-based hint if we have location
  if (state.lat && state.lon) {
    const data = await getWeather(state.lat, state.lon);
    if (data && data.daily) {
      const max = data.daily.temperature_2m_max[0];
      const precip = data.daily.precipitation_sum[0];
      if (precip > 5) return `Looks like rain today (${precip} mm). Avoid irrigation and check seedbed drainage.`;
      if (max > 35) return `High temperature forecast (${Math.round(max)}°C). Provide shade or adjust irrigation schedule.`;
    }
  }
  // generic fallback
  return (state.lang === 'hi') ? 'माफ़ करें, कृपया फसल/पानी/कीट/स्थान के बारे में स्पष्ट पूछें।' : "Sorry, I'm missing details — try asking about crop, water, pests, or share your location.";
}

/* ========== Weather via Open-Meteo (free, no key) ========== */
async function getWeather(lat, lon) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
    const r = await fetch(url);
    return await r.json();
  } catch(e){ console.warn('weather error', e); return null; }
}

function formatWeatherAdvice(data) {
  if (!data || !data.daily) return (state.lang === 'hi') ? 'मौसम डेटा उपलब्ध नहीं है।' : 'Weather data not available.';
  const max = data.daily.temperature_2m_max[0];
  const min = data.daily.temperature_2m_min[0];
  const precip = data.daily.precipitation_sum[0];
  let out = `Today — max ${Math.round(max)}°C, min ${Math.round(min)}°C, rain ${precip} mm.\n`;
  if (precip > 5) out += 'Rain expected — delay irrigation.'; else if (max > 35) out += 'Hot day — avoid midday watering.'; else out += 'Normal conditions.';
  return out;
}

/* ========== Crop suggestion by latitude (heuristic) ========== */
function suggestCrop(lat) {
  if (!lat) return (state.lang === 'hi') ? 'कृपया लोकेशन शेयर करें ताकि स्थानीय सुझाव दिया जा सके।' : 'Please share your location for local crop suggestions.';
  const abs = Math.abs(lat);
  if (abs < 15) return (state.lang === 'hi') ? 'ऊष्णकटिबंधीय क्षेत्र — चावल, मिलेट, कपास अच्छे विकल्प हैं।' : 'Tropical: rice, millet, cotton are suitable.';
  if (abs < 35) return (state.lang === 'hi') ? 'उप-क्षेत्र — गेहूं, बाजरा, ज्वार उपयुक्त हो सकते हैं।' : 'Subtropical: wheat, sorghum, millet are common.';
  return (state.lang === 'hi') ? 'समशीतोष्ण — गेहूं व सब्जियाँ बेहतर।' : 'Temperate: wheat and many vegetables.';
}

/* ========== Geolocation + reverse geocode (Nominatim free) ========== */
locBtn.addEventListener('click', ()=> {
  if (!navigator.geolocation) {
    appendMessage('bot', `<div>${escapeHtml(I18N[state.lang].locationDenied)}</div>`);
    botSpeak(I18N[state.lang].locationDenied);
    return;
  }
  appendMessage('system', `<div>Requesting location…</div>`);
  navigator.geolocation.getCurrentPosition(async pos => {
    state.lat = pos.coords.latitude; state.lon = pos.coords.longitude;
    saveState();
    // reverse geocode
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${state.lat}&lon=${state.lon}`);
      const j = await r.json();
      state.place = j.address && (j.address.city || j.address.town || j.address.village) || j.display_name;
    } catch(e) {
      state.place = `${state.lat.toFixed(2)}, ${state.lon.toFixed(2)}`;
    }
    updateLocationLabel();
    appendMessage('bot', `<div>${escapeHtml((state.lang==='hi'?'स्थान सेट: ':'Location set: ') + (state.place||''))}</div>`);
    botSpeak((state.lang==='hi'?'स्थान सेट':'Location set') + ': ' + (state.place||''));
    // fetch weather and show summary
    const w = await getWeather(state.lat, state.lon);
    if (w) {
      const adv = formatWeatherAdvice(w);
      appendMessage('bot', `<div>${escapeHtml(adv).replace(/\n/g,'<br/>')}</div>`);
      botSpeak(adv);
    }
  }, err => {
    appendMessage('bot', `<div>${escapeHtml(I18N[state.lang].locationDenied)}</div>`);
    botSpeak(I18N[state.lang].locationDenied);
  }, {maximumAge:600000});
});

function updateLocationLabel() {
  locationLabel.innerText = state.place ? `Location: ${state.place} (${state.lat.toFixed(2)}, ${state.lon.toFixed(2)})` : 'Not set';
  saveState();
}

/* ========== File attachments (multi-image) + local heuristic analysis ========== */
attachBtn.addEventListener('click', ()=> fileInput.click());
fileInput.addEventListener('change', async e => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  for (const f of files) {
    const data = await readFileAsDataURL(f);
    appendMessage('user', `<div><strong>Image:</strong><br/><img class="chat-img" src="${data}" alt="${escapeHtml(f.name)}"/></div>`);
    // run local heuristic analysis
    appendMessage('bot', `<div>${escapeHtml(I18N[state.lang].analyzing)}</div>`);
    const analysis = await simulatedImageAnalysis(data);
    appendMessage('bot', `<div>${escapeHtml(analysis)}</div>`);
    botSpeak(analysis);
  }
  fileInput.value = '';
});

/* lightweight heuristic: detect dominant green vs yellow/brown pixels */
async function simulatedImageAnalysis(dataUrl) {
  try {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(300, img.width);
    canvas.height = Math.min(300, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const d = ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let green=0,yellow=0,brown=0, total=0;
    for (let i=0;i<d.length;i+=4){
      const r=d[i], g=d[i+1], b=d[i+2];
      total++;
      if (g>r && g>b && g>100) green++;
      if (r>180 && g>150 && b<120) yellow++;
      if (r>100 && g<90 && b<70) brown++;
    }
    const pctGreen = Math.round(100*green/total);
    const pctYellow = Math.round(100*yellow/total);
    const pctBrown = Math.round(100*brown/total);
    if (pctBrown+pctYellow > pctGreen) return (state.lang==='hi') ? `संकेत: पत्तियों में पीलापन/भूरापन दिख रहा है (दिखाया ${pctYellow+pctBrown}%). सुझाव: नमी और पोषक जाँच करवाएँ।` : `Signs: yellow/brown spots detected (${pctYellow+pctBrown}%). Suggest: check moisture, nutrient deficiency, or early disease and consult extension.`;
    return (state.lang==='hi') ? `पत्तियाँ ज्यादातर हरी दिख रही हैं (${pctGreen}%). कोई तेज़ संकेत नहीं मिला।` : `Leaves mostly green (${pctGreen}%). No acute signs detected.`;
  } catch(e){ console.warn('analysis err',e); return (state.lang==='hi')? 'चित्र विश्लेषण संभव नहीं।' : 'Image analysis failed.'; }
}

/* helper: read file */
function readFileAsDataURL(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }

/* ========== Remote model endpoint analyze (user-provided free endpoint) ========== */
analyzeRemoteBtn.addEventListener('click', async ()=> {
  const url = customModelUrl.value.trim();
  if (!url) { appendMessage('bot', `<div>Paste a public model endpoint URL first.</div>`); return; }
  // For safety, we only send the most recent image from history (dataURL).
  const lastImage = state.history.slice().reverse().find(h => h.content && h.content.includes('img'));
  if (!lastImage) { appendMessage('bot', `<div>No uploaded image found in chat.</div>`); return; }
  // extract src
  const m = lastImage.content.match(/src="([^"]+)"/);
  if (!m) { appendMessage('bot', `<div>No image data found.</div>`); return; }
  const dataUrl = m[1];
  appendMessage('system', `<div>Calling remote endpoint (public) — please ensure this endpoint is free & public...</div>`);
  showTyping();
  try {
    // A typical model endpoint expects base64 or multipart. We'll POST JSON with dataUrl to the endpoint and show whatever text response.
    const payload = {image: dataUrl};
    const r = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)});
    const j = await r.json();
    const msg = typeof j === 'string' ? j : (j.result || j.prediction || JSON.stringify(j));
    appendMessage('bot', `<div>Remote analysis: <pre style="white-space:pre-wrap">${escapeHtml(String(msg))}</pre></div>`);
    botSpeak(String(msg));
  } catch(e){ appendMessage('bot', `<div>Remote call failed: ${escapeHtml(String(e))}</div>`); }
  hideTyping();
});

/* ========== Export to PDF (jsPDF) ========== */
exportPdfBtn.addEventListener('click', ()=> {
  appendMessage('bot', `<div>${escapeHtml(I18N[state.lang].pdfPreparing)}</div>`);
  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({unit:'pt', format:'a4'});
    let y = 40;
    doc.setFontSize(14);
    doc.text('Smart Crop Advisory Chat', 40, y);
    y += 24;
    doc.setFontSize(10);
    // include each history item as text (strip HTML)
    const lines = state.history.map(h => {
      const who = h.who === 'user' ? 'You' : h.who === 'bot' ? 'Bot' : 'Sys';
      return `${new Date(h.time).toLocaleString()} — ${who}: ${stripHtml(h.content)}`;
    });
    const pageLines = doc.splitTextToSize(lines.join('\n\n'), 520);
    doc.text(pageLines, 40, y);
    doc.save('crop_advisory_chat.pdf');
    appendMessage('bot', `<div>PDF download started.</div>`);
  } catch(e){ appendMessage('bot', `<div>PDF export failed.</div>`); console.error(e); }
});

/* ========== Language and theme behavior ========== */
langSelect.addEventListener('change', ()=> {
  state.lang = langSelect.value;
  saveState();
  appendMessage('bot', `<div>${escapeHtml(I18N[state.lang].greeting)}</div>`);
  botSpeak(I18N[state.lang].greeting);
});

themeBtn.addEventListener('click', ()=> {
  // cycle themes: light -> dark -> neon -> light
  if (state.theme === 'light') applyTheme('dark');
  else if (state.theme === 'dark') applyTheme('neon');
  else applyTheme('light');
});

themePresets.forEach(btn => btn.addEventListener('click', ()=> applyTheme(btn.innerText.toLowerCase())));

function applyTheme(name) {
  state.theme = name;
  document.documentElement.classList.remove('dark');
  document.body.style.background = '';
  if (name === 'dark') { document.documentElement.classList.add('dark'); }
  if (name === 'neon') {
    document.body.style.background = 'radial-gradient(circle at 10% 10%, #0f172a, #2b0f3a 40%, #041024 100%)';
  }
  saveState();
}

/* ========== Farmer Mode ========== */
modeBegin.addEventListener('click', ()=> { state.mode='beginner'; modeBegin.classList.add('active'); modeExpert.classList.remove('active'); saveState(); appendMessage('bot','<div>Mode: Beginner</div>'); });
modeExpert.addEventListener('click', ()=> { state.mode='expert'; modeExpert.classList.add('active'); modeBegin.classList.remove('active'); saveState(); appendMessage('bot','<div>Mode: Expert</div>'); });

/* ========== Clear chat & download zip ========== */
clearChatBtn.addEventListener('click', ()=> {
  if (!confirm('Clear chat history? This cannot be undone.')) return;
  state.history = [];
  saveState();
  chatBox.innerHTML = '';
  appendMessage('bot', escapeHtml(I18N[state.lang].greeting));
});

downloadZipBtn.addEventListener('click', ()=> {
  // Create a simple zip-like bundle as a single .txt containing file contents (since browser zipping requires libs).
  const index = document.documentElement.outerHTML;
  const css = '/* style.css — paste your CSS here */';
  const js = '/* script.js — paste your JS here */';
  const bundle = `-- index.html --\n${index}\n\n-- style.css --\n${css}\n\n-- script.js --\n${js}`;
  const blob = new Blob([bundle], {type:'text/plain'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'smart-crop-bot-code-bundle.txt'; a.click();
  URL.revokeObjectURL(url);
});

/* ========== Utilities: stripHtml, saveState ========== */
function stripHtml(html) {
  const tmp = document.createElement('div'); tmp.innerHTML = html; return tmp.textContent || tmp.innerText || '';
}
function saveState(){ save(); }
function save() { localStorage.setItem('cropbot_state', JSON.stringify(state)); }

/* ========== Small safety / ready note ========= */
// The app uses only free public APIs by default (Open-Meteo & Nominatim). Remote model endpoints must be public and you are responsible for the API you paste into the "custom model endpoint" field.

/* ========== End of file ========= */
