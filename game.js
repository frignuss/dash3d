import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// CHROMATIC ABERRATION SHADER
const RGBShiftShader = {
    uniforms: {
        'tDiffuse': { value: null },
        'amount': { value: 0.005 },
        'angle': { value: 0.0 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        }`,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float amount;
        uniform float angle;
        varying vec2 vUv;
        void main() {
            vec2 offset = amount * vec2( cos(angle), sin(angle));
            vec4 cr = texture2D(tDiffuse, vUv + offset);
            vec4 cga = texture2D(tDiffuse, vUv);
            vec4 cb = texture2D(tDiffuse, vUv - offset);
            gl_FragColor = vec4(cr.r, cga.g, cb.b, cga.a);
        }`
};

// --- INJECT CSS ---
const style = document.createElement('style');
style.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@900&display=swap');
    
    /* MAIN MENU OVERHAUL */
    #start-screen {
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(15px);
        border: 2px solid #00ffff;
        box-shadow: 0 0 50px rgba(0, 255, 255, 0.2);
        border-radius: 20px;
        padding: 40px;
        display: flex;
        flex-direction: row; /* Side by side */
        align-items: center;
        justify-content: center;
        gap: 50px;
        transition: opacity 0.5s;
    }
    #start-screen h1 {
        font-family: 'Orbitron', sans-serif;
        font-size: 60px;
        color: #fff;
        text-transform: uppercase;
        margin: 0 0 10px 0;
        text-shadow: 0 0 20px #00ffff, 0 0 40px #00ffff;
        letter-spacing: 5px;
        animation: titlePulse 2s infinite alternate;
    }
    .input-group {
        margin-bottom: 20px;
        text-align: center;
        width: 100%;
    }
    #nickname-input {
        background: rgba(0, 0, 0, 0.5);
        border: 2px solid #00ffff;
        color: #fff;
        font-family: 'Orbitron', sans-serif;
        font-size: 24px;
        padding: 10px 20px;
        text-align: center;
        width: 80%;
        outline: none;
        text-transform: uppercase;
        box-shadow: 0 0 10px rgba(0, 255, 255, 0.3);
    }
    #nickname-input::placeholder {
        color: rgba(0, 255, 255, 0.5);
    }
    
    /* LEADERBOARD */
    #leaderboard {
        width: 300px;
        height: 400px;
        background: rgba(0, 0, 0, 0.6);
        border: 1px solid #ff0055;
        padding: 15px;
        border-radius: 10px;
        overflow-y: auto;
    }
    
    .menu-right {
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    #leaderboard h3 {
        font-family: 'Orbitron', sans-serif;
        color: #ff0055;
        margin: 0 0 10px 0;
        text-align: center;
        text-shadow: 0 0 10px #ff0055;
    }
    .score-row {
        display: flex;
        justify-content: space-between;
        font-family: 'Orbitron', sans-serif;
        color: #fff;
        font-size: 14px;
        padding: 5px 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .score-row:last-child { border-bottom: none; }
    .score-rank { color: #ffdd00; width: 30px; }
    .score-name { flex-grow: 1; text-align: left; padding-left: 10px; }
    .score-val { color: #00ffff; }

    .start-btn {
        background: transparent;
        border: 2px solid #ff0055;
        color: #ff0055;
        padding: 15px 50px;
        font-family: 'Orbitron', sans-serif;
        font-size: 24px;
        cursor: pointer;
        text-transform: uppercase;
        transition: all 0.3s;
        box-shadow: 0 0 20px rgba(255, 0, 85, 0.2);
    }
    .start-btn:hover {
        background: #ff0055;
        color: #fff;
        box-shadow: 0 0 50px #ff0055;
        transform: scale(1.05);
    }
    .start-btn:disabled {
        border-color: #555;
        color: #555;
        cursor: not-allowed;
        box-shadow: none;
    }

    @keyframes titlePulse {
        from { text-shadow: 0 0 20px #00ffff, 0 0 40px #00ffff; }
        to { text-shadow: 0 0 40px #00ffff, 0 0 80px #00ffff, 0 0 120px #00ffff; }
    }

    /* EXISTING STYLES */
    #hype-container {
        position: absolute;
        top: 30%;
        left: 50%;
        transform: translate(-50%, -50%);
        text-align: center;
        pointer-events: none;
        z-index: 100;
        width: 100%;
    }
    .hype-text {
        font-family: 'Orbitron', sans-serif;
        font-size: 80px;
        color: #fff;
        text-transform: uppercase;
        text-shadow: 0 0 20px #00ffff, 0 0 40px #00ffff;
        opacity: 0;
        transform: scale(0.5);
        transition: all 0.1s;
    }
    .hype-sub {
        font-family: 'Orbitron', sans-serif;
        font-size: 40px;
        color: #ff0055;
        text-shadow: 0 0 10px #ff0055;
        opacity: 0;
        margin-top: 10px;
    }
    .animate-hype {
        animation: hypePop 2s forwards;
    }
    #gate-msg-container {
        position: absolute;
        top: 20%;
        right: 10%;
        text-align: right;
        pointer-events: none;
        z-index: 99;
    }
    .gate-msg {
        font-family: 'Orbitron', sans-serif;
        font-size: 36px;
        font-weight: bold;
        margin-bottom: 10px;
        opacity: 0;
        transform: translateX(100px);
        animation: slideIn 1s forwards;
    }
    .menu-btn {
        background: transparent;
        border: 2px solid #00ffff;
        color: #00ffff;
        padding: 15px 40px;
        font-family: 'Orbitron', sans-serif;
        font-size: 24px;
        cursor: pointer;
        margin-top: 20px;
        transition: all 0.3s;
        text-transform: uppercase;
        display: block;
        margin-left: auto;
        margin-right: auto;
    }
    .menu-btn:hover {
        background: #00ffff;
        color: #000;
        box-shadow: 0 0 20px #00ffff;
    }
    @keyframes hypePop {
        0% { opacity: 0; transform: scale(0.5) translateY(50px); }
        10% { opacity: 1; transform: scale(1.2) translateY(0); }
        20% { transform: scale(1); }
        80% { opacity: 1; transform: scale(1); filter: blur(0px); }
        100% { opacity: 0; transform: scale(1.5); filter: blur(10px); }
    }
    @keyframes slideIn {
        0% { opacity: 0; transform: translateX(100px) skewX(-20deg); }
        20% { opacity: 1; transform: translateX(0) skewX(-20deg); }
        80% { opacity: 1; transform: translateX(0) skewX(-20deg); }
        100% { opacity: 0; transform: translateX(-50px) skewX(-20deg); }
    }

    /* DUEL MODE STYLES */
    #duel-lobby {
        position: absolute;
        top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0,0,0,0.95);
        border: 2px solid #ff0055;
        padding: 40px;
        text-align: center;
        display: none;
        z-index: 200;
        border-radius: 15px;
        box-shadow: 0 0 50px rgba(255, 0, 85, 0.3);
        min-width: 400px;
    }
    #duel-lobby h2 {
        font-family: 'Orbitron', sans-serif;
        color: #ff0055;
        margin-top: 0;
    }
    .duel-link {
        background: #222;
        border: 1px solid #555;
        color: #00ffff;
        padding: 15px;
        font-family: monospace;
        font-size: 18px;
        margin: 20px 0;
        user-select: all;
        cursor: pointer;
    }
    #split-divider {
        position: absolute;
        top: 50%; left: 0; width: 100%; height: 4px;
        background: #ff0055;
        z-index: 50;
        display: none;
        box-shadow: 0 0 10px #ff0055;
    }
    .status-text {
        font-family: 'Orbitron', sans-serif;
        color: #aaa;
        margin-bottom: 20px;
    }
`;
document.head.appendChild(style);

// UPDATE START SCREEN CONTENT
const startScreen = document.getElementById('start-screen');
startScreen.innerHTML = `
    <div id="leaderboard">
        <h3>TOP PILOTS</h3>
        <div id="leaderboard-list">Loading...</div>
    </div>

    <div class="menu-right">
        <h1>NEON DASH</h1>
        <div class="input-group">
            <input type="text" id="nickname-input" placeholder="ENTER CALLSIGN" maxlength="10">
        </div>
        <button id="start-btn-main" class="start-btn" disabled>ENGAGE</button>
        <button id="campaign-btn" class="start-btn" style="margin-top: 15px; border-color: #ffdd00; color: #ffdd00;" onclick="window.location.href='campaign.html'">CAMPAIGN MODE</button>
    </div>
`;

const hypeContainer = document.createElement('div');
hypeContainer.id = 'hype-container';
hypeContainer.innerHTML = `<div id="hype-main" class="hype-text"></div><div id="hype-sub" class="hype-sub"></div>`;
document.body.appendChild(hypeContainer);

const gateMsgContainer = document.createElement('div');
gateMsgContainer.id = 'gate-msg-container';
document.body.appendChild(gateMsgContainer);

// DUEL UI ELEMENTS - Get reference to existing HTML element
const duelLobby = document.getElementById('duel-lobby');

const splitDivider = document.createElement('div');
splitDivider.id = 'split-divider';
document.body.appendChild(splitDivider);

// Add Main Menu button to Game Over screen dynamically
const gameOverScreen = document.getElementById('game-over-screen');
if (!document.getElementById('menu-btn')) {
    const menuBtn = document.createElement('button');
    menuBtn.id = 'menu-btn';
    menuBtn.className = 'menu-btn';
    menuBtn.innerText = 'MAIN MENU';
    menuBtn.onclick = () => location.reload();
    const restartBtn = document.getElementById('restart-btn');
    restartBtn.parentNode.insertBefore(menuBtn, restartBtn.nextSibling);
}

function showHype(mainText, subText) {
    const main = document.getElementById('hype-main');
    const sub = document.getElementById('hype-sub');
    main.innerText = mainText;
    sub.innerText = subText;
    main.classList.remove('animate-hype');
    sub.classList.remove('animate-hype');
    void main.offsetWidth;
    main.classList.add('animate-hype');
    setTimeout(() => sub.classList.add('animate-hype'), 200);
}

function showGateEffect(text, color) {
    const el = document.createElement('div');
    el.className = 'gate-msg';
    el.innerText = text;
    el.style.color = color;
    el.style.textShadow = `0 0 10px ${color}`;
    gateMsgContainer.appendChild(el);
    setTimeout(() => el.remove(), 1000);
}

// --- LEADERBOARD LOGIC ---
async function fetchLeaderboard() {
    try {
        const res = await fetch('api.php?action=get_leaderboard');
        const data = await res.json();
        const list = document.getElementById('leaderboard-list');
        list.innerHTML = '';

        if (data.length === 0) {
            list.innerHTML = '<div style="text-align:center; color:#aaa;">No records yet</div>';
            return;
        }

        data.forEach((entry, index) => {
            const row = document.createElement('div');
            row.className = 'score-row';
            row.innerHTML = `
                <span class="score-rank">#${index + 1}</span>
                <span class="score-name">${entry.nickname}</span>
                <span class="score-val">${entry.score}</span>
            `;
            list.appendChild(row);
        });
    } catch (e) {
        console.error("Leaderboard error:", e);
        document.getElementById('leaderboard-list').innerHTML = "Offline Mode";
    }
}

async function submitScore(score) {
    const nick = localStorage.getItem('dash3d_nick') || 'PILOT';
    try {
        await fetch('api.php?action=submit_score', {
            method: 'POST',
            body: JSON.stringify({ nickname: nick, score: score })
        });
    } catch (e) {
        console.error("Score submit error:", e);
    }
}

// Nickname Input Logic
const nickInput = document.getElementById('nickname-input');
const startBtn = document.getElementById('start-btn-main');

// Load saved nick
if (localStorage.getItem('dash3d_nick')) {
    nickInput.value = localStorage.getItem('dash3d_nick');
    startBtn.disabled = false;
}

nickInput.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (val.length > 0) {
        startBtn.disabled = false;
        localStorage.setItem('dash3d_nick', val);
    } else {
        startBtn.disabled = true;
    }
});

// Load Leaderboard on Init
fetchLeaderboard();

// Check if joining via duel link on page load
window.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const lobbyId = urlParams.get('duel');

    if (lobbyId) {
        // Auto-join lobby if link contains duel parameter
        setTimeout(() => {
            // Set a default nickname if none exists
            if (!localStorage.getItem('dash3d_nick')) {
                localStorage.setItem('dash3d_nick', 'GUEST');
                nickInput.value = 'GUEST';
                startBtn.disabled = false;
            }
            Duel.showLobby();
        }, 500); // Small delay to ensure everything is loaded
    }
});


// --- CONFIGURATION ---
const CONFIG = {
    laneWidth: 3.0,
    startSpeed: 0.35,
    maxSpeed: 1.2,
    acceleration: 0.00002,

    cubeGravity: 0.022,
    cubeJump: 0.45,

    jetSpeedMult: 0.6,
    jetGravity: 0.010,
    jetThrust: 0.018,
    jetMaxUpSpeed: 0.25,
    jetMaxDownSpeed: -0.25,
    jetCeiling: 8.0,
    jetFloor: 1.0,

    colors: {
        bg: 0x050510,
        player: 0x00ffff,
        obstacle: 0xff0055,
        ground: 0x1a1a2e,
        ring: 0x00ff00,
        beam: 0xffaa00,
        safeZone: 0x00ff00,
        trail: 0x00ffff,
        portal: 0x00ffff,
        exp: 0xffdd00,
        shield: 0x0088ff
    },

    // ZIGZAG SETTINGS
    zigzagSpeedMult: 1.4, // Very fast
    zigzagLateralSpeed: 0.3 // Snappy movement
};

// --- STATE ---
const state = {
    isPlaying: false,
    isDying: false,
    score: 0,
    gameMode: 'cube',
    nextGameMode: null,
    portalSpawned: false,
    currentLane: 0,
    targetX: 0,
    isJumping: false,
    isThrusting: false,
    verticalVelocity: 0,
    lastPatternZ: 0,
    speed: CONFIG.startSpeed,
    invincibleUntil: 0,
    cameraShake: 0,
    beatPulse: 0,
    timeScale: 1.0,
    hasShield: false,
    combo: 0,
    maxCombo: 0,
    chromaticAmount: 0,
    // DUEL STATE
    duel: {
        active: false,
        lobbyId: null,
        playerId: null,
        role: null,
        seed: null,
        opponentPos: { x: 0, y: 0, z: 0 },
        opponentStatus: 'offline',
        lastSync: 0,
        waiting: false
    }
};

// --- SCENE ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colors.bg);
scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);

const camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 4, 8);

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('game-container').appendChild(renderer.domElement);

// --- AUDIO SYSTEM ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.4;
masterGain.connect(audioCtx.destination);

const Sound = {
    kick: (time) => {
        if (state.isDying) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
        gain.gain.setValueAtTime(1, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(time); osc.stop(time + 0.5);
    },
    snare: (time) => {
        if (state.isDying) return;
        const noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.2, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseBuffer.length; i++) output[i] = Math.random() * 2 - 1;
        const noise = audioCtx.createBufferSource();
        noise.buffer = noiseBuffer;
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'highpass'; filter.frequency.value = 1000;
        gain.gain.setValueAtTime(0.5, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
        noise.connect(filter); filter.connect(gain); gain.connect(masterGain);
        noise.start(time);
    },
    bass: (time, freq) => {
        if (state.isDying) return;
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        osc.frequency.setValueAtTime(freq, time);
        filter.frequency.setValueAtTime(800, time);
        filter.frequency.exponentialRampToValueAtTime(100, time + 0.2);
        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);
        osc.connect(filter); filter.connect(gain); gain.connect(masterGain);
        osc.start(time); osc.stop(time + 0.3);
    },
    fxJump: () => {
        const osc = audioCtx.createOscillator();
        osc.type = 'triangle';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(200, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(600, audioCtx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 0.2);
    },
    fxSwoosh: () => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    },
    fxPortal: () => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(100, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 1.0);
        gain.gain.setValueAtTime(0.8, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.0);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 1.0);
    },
    fxPass: () => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    },
    fxCollect: () => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(2000, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    },
    fxShieldBreak: () => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    },
    fxDeath: () => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(100, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1, audioCtx.currentTime + 1.5);
        gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.5);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 1.5);
    }
};

// --- ASSETS ---
function createNeonBox(w, h, d, color) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const edges = new THREE.EdgesGeometry(geometry);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: color }));
    const inner = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.9, d * 0.9), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    const group = new THREE.Group();
    group.add(line); group.add(inner);
    group.userData.hitbox = { w: w * 0.6, h: h * 0.6, d: d * 0.6 };
    return group;
}

function createNeonSpike(color) {
    const geometry = new THREE.ConeGeometry(0.5, 1, 4);
    const edges = new THREE.EdgesGeometry(geometry);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: color }));
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 4), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    const group = new THREE.Group();
    group.add(line); group.add(inner);
    group.userData.hitbox = { w: 0.4, h: 0.6, d: 0.4 };
    group.userData.isSpike = true;
    return group;
}

function createNeonOrb() {
    const geometry = new THREE.IcosahedronGeometry(0.4, 0);
    const material = new THREE.MeshBasicMaterial({ color: CONFIG.colors.exp, wireframe: true });
    const mesh = new THREE.Mesh(geometry, material);

    const glowGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const glowMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.exp });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    mesh.add(glow);

    mesh.userData.isOrb = true;
    mesh.userData.hitbox = { w: 0.8, h: 0.8, d: 0.8 };

    mesh.userData.animate = () => {
        mesh.rotation.y += 0.05;
        mesh.rotation.x += 0.02;
    };

    return mesh;
}

function createNeonShieldItem() {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshBasicMaterial({ color: CONFIG.colors.shield, wireframe: true, transparent: true, opacity: 0.8 });
    const mesh = new THREE.Mesh(geometry, material);

    mesh.userData.isShieldItem = true;
    mesh.userData.hitbox = { w: 1, h: 1, d: 1 };

    mesh.userData.animate = () => {
        mesh.rotation.y -= 0.05;
        mesh.scale.setScalar(1 + Math.sin(Date.now() * 0.005) * 0.1);
    };

    return mesh;
}

function createNeonShip() {
    const group = new THREE.Group();

    // Main Body (Sleek, elongated)
    const bodyGeo = new THREE.ConeGeometry(0.4, 2, 4);
    const bodyMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, wireframe: false });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    body.rotation.y = Math.PI / 4; // Diamond shape profile
    group.add(body);

    // Cockpit (Glowing)
    const cockpitGeo = new THREE.BoxGeometry(0.3, 0.3, 0.6);
    const cockpitMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
    const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
    cockpit.position.set(0, 0.2, -0.2);
    group.add(cockpit);

    // Wings (Swept back)
    const wingGeo = new THREE.BufferGeometry();
    const wingVertices = new Float32Array([
        0, 0, 0.5, 1.2, 0, 1.0, 0, 0, -0.5, // Left Wing
        0, 0, 0.5, -1.2, 0, 1.0, 0, 0, -0.5  // Right Wing
    ]);
    wingGeo.setAttribute('position', new THREE.BufferAttribute(wingVertices, 3));
    const wingMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, side: THREE.DoubleSide, wireframe: true });
    const wings = new THREE.Mesh(wingGeo, wingMat);
    group.add(wings);

    // Engine Glows (Rear)
    const engineGeo = new THREE.CylinderGeometry(0.1, 0.0, 0.5, 8);
    const engineMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });

    const engineL = new THREE.Mesh(engineGeo, engineMat);
    engineL.rotation.x = Math.PI / 2;
    engineL.position.set(0.4, 0, 0.8);
    group.add(engineL);

    const engineR = new THREE.Mesh(engineGeo, engineMat);
    engineR.rotation.x = Math.PI / 2;
    engineR.position.set(-0.4, 0, 0.8);
    group.add(engineR);

    // Hitbox dimensions for collision logic
    group.userData.hitbox = { w: 1.0, h: 0.5, d: 1.5 };

    return group;
}

function createNeonRing(radius, yPos) {
    const group = new THREE.Group();

    // Main Torus Ring
    const geometry = new THREE.TorusGeometry(radius, 0.3, 16, 50);
    const material = new THREE.MeshBasicMaterial({ color: CONFIG.colors.ring });
    const ring = new THREE.Mesh(geometry, material);
    group.add(ring);

    // Inner Energy Field (Spinning)
    const innerGeo = new THREE.TorusGeometry(radius - 0.5, 0.1, 8, 30);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, wireframe: true });
    const innerRing = new THREE.Mesh(innerGeo, innerMat);
    group.add(innerRing);

    // Particles around ring
    const pGeo = new THREE.BufferGeometry();
    const pCount = 12;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
        const angle = (i / pCount) * Math.PI * 2;
        pPos[i * 3] = Math.cos(angle) * radius;
        pPos[i * 3 + 1] = Math.sin(angle) * radius;
        pPos[i * 3 + 2] = 0;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: CONFIG.colors.ring, size: 0.4 });
    const particles = new THREE.Points(pGeo, pMat);
    group.add(particles);

    // Tether to ground
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -radius, 0),
        new THREE.Vector3(0, -yPos, 0)
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: CONFIG.colors.ring, transparent: true, opacity: 0.3 });
    const tether = new THREE.Line(lineGeo, lineMat);
    group.add(tether);

    group.userData.isGate = true;
    group.userData.innerRadius = radius - 0.5; // Hitbox radius
    group.userData.passed = false;

    // Animation
    group.userData.animate = () => {
        innerRing.rotation.z -= 0.05;
        particles.rotation.z += 0.02;
        ring.scale.setScalar(1 + Math.sin(Date.now() * 0.005) * 0.05); // Pulse
    };

    return group;
}

function createGate(width, height, yPos) {
    // Legacy Gate kept for compatibility if needed, but unused now
    return createNeonRing(3.5, yPos);
}

function createPortal(targetMode) {
    const group = new THREE.Group();

    const ringGeo = new THREE.TorusGeometry(4, 0.2, 16, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.portal });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);

    const swirlGeo = new THREE.CircleGeometry(3.8, 32);
    const swirlMat = new THREE.MeshBasicMaterial({
        color: targetMode === 'jet' ? 0x00ffff : 0xff00ff,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide
    });
    const swirl = new THREE.Mesh(swirlGeo, swirlMat);
    group.add(swirl);

    const pGeo = new THREE.BufferGeometry();
    const pCount = 20;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount * 3; i++) pPos[i] = (Math.random() - 0.5) * 6;
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2 });
    const particles = new THREE.Points(pGeo, pMat);
    group.add(particles);

    group.userData.isPortal = true;
    group.userData.targetMode = targetMode;

    const animatePortal = () => {
        if (!group.parent) return;
        ring.rotation.z -= 0.05;
        swirl.rotation.z += 0.1;
        requestAnimationFrame(animatePortal);
    };
    animatePortal();

    return group;
}

// --- PLAYER ---
const playerGroup = new THREE.Group();
const cubeMesh = createNeonBox(1, 1, 1, CONFIG.colors.player);
const jetMesh = createNeonShip();
jetMesh.visible = false;

// Shield Visual
const shieldGeo = new THREE.SphereGeometry(1.2, 16, 16);
const shieldMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.shield, transparent: true, opacity: 0.3, wireframe: true });
const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
shieldMesh.visible = false;

playerGroup.add(cubeMesh);
playerGroup.add(jetMesh);
playerGroup.add(shieldMesh);
playerGroup.position.y = 0.5;
scene.add(playerGroup);

// --- GHOST PLAYER (OPPONENT) ---
const ghostGroup = new THREE.Group();
// Transparent Ghost Cube
const ghostCubeGeo = new THREE.BoxGeometry(1, 1, 1);
const ghostCubeMat = new THREE.MeshBasicMaterial({
    color: CONFIG.colors.ghost,
    wireframe: true,
    transparent: true,
    opacity: 0.3
});
const ghostCube = new THREE.Mesh(ghostCubeGeo, ghostCubeMat);

const ghostJet = createNeonShip();
// Tint ghost jet red and make transparent
ghostJet.children.forEach(c => {
    if (c.material) {
        c.material = c.material.clone(); // Clone to avoid affecting player
        c.material.color.setHex(CONFIG.colors.ghost);
        c.material.transparent = true;
        c.material.opacity = 0.3;
    }
});
ghostJet.visible = false;
ghostGroup.add(ghostCube);
ghostGroup.add(ghostJet);
ghostGroup.visible = false; // Hidden by default
scene.add(ghostGroup);

// --- SEEDED RANDOM ---
let random = Math.random;
function mulberry32(a) {
    return function () {
        var t = a += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

// --- DUEL LOGIC ---
const Duel = {
    async createLobby() {
        const nick = localStorage.getItem('dash3d_nick') || 'PILOT';
        try {
            const res = await fetch('api.php?action=create_lobby', {
                method: 'POST',
                body: JSON.stringify({ nickname: nick })
            });
            const data = await res.json();

            if (data.lobby_id) {
                state.duel.lobbyId = data.lobby_id;
                state.duel.playerId = data.player_id;
                state.duel.role = 'host';
                state.duel.seed = data.seed;

                const link = `${window.location.origin}${window.location.pathname}?duel=${data.lobby_id}`;
                document.getElementById('duel-link-box').innerText = link;
                document.getElementById('duel-status').innerText = 'WAITING FOR OPPONENT...';

                // Start polling for opponent
                this.pollLobby();
            }
        } catch (e) {
            console.error('Duel create error:', e);
            document.getElementById('duel-status').innerText = 'ERROR: Could not create lobby';
        }
    },

    async joinLobby(lobbyId) {
        const nick = localStorage.getItem('dash3d_nick') || 'PILOT';
        try {
            const res = await fetch('api.php?action=join_lobby', {
                method: 'POST',
                body: JSON.stringify({ lobby_id: lobbyId, nickname: nick })
            });
            const data = await res.json();

            if (data.success) {
                state.duel.lobbyId = lobbyId;
                state.duel.playerId = data.player_id;
                state.duel.role = 'guest';
                state.duel.seed = data.seed;

                const link = `${window.location.origin}${window.location.pathname}?duel=${lobbyId}`;
                document.getElementById('duel-link-box').innerText = link;
                document.getElementById('duel-status').innerText = 'JOINED! WAITING FOR HOST...';

                this.pollLobby();
            } else {
                document.getElementById('duel-status').innerText = 'ERROR: Could not join lobby';
            }
        } catch (e) {
            console.error('Duel join error:', e);
            document.getElementById('duel-status').innerText = 'ERROR: Could not join lobby';
        }
    },

    async pollLobby() {
        if (!state.duel.lobbyId) return;

        try {
            const res = await fetch(`api.php?action=get_lobby_status&lobby_id=${state.duel.lobbyId}`);
            const data = await res.json();

            // Update player status boxes
            const p1Box = document.getElementById('player-1-box');
            const p2Box = document.getElementById('player-2-box');
            const p1Status = document.getElementById('p1-status');
            const p2Status = document.getElementById('p2-status');

            // Update P1 status
            if (data.p1_status === 'ready') {
                if (p1Status) p1Status.innerText = 'READY!';
                if (p1Box) p1Box.classList.add('ready');
            } else {
                if (p1Status) p1Status.innerText = 'WAITING';
                if (p1Box) p1Box.classList.remove('ready');
            }

            // Update P2 status
            if (data.player_count === 2) {
                if (data.p2_status === 'ready') {
                    if (p2Status) p2Status.innerText = 'READY!';
                    if (p2Box) p2Box.classList.add('ready');
                } else {
                    if (p2Status) p2Status.innerText = 'WAITING';
                    if (p2Box) p2Box.classList.remove('ready');
                }
            } else {
                if (p2Status) p2Status.innerText = 'SEARCHING...';
                if (p2Box) p2Box.classList.remove('ready');
            }

            if (data.status === 'ready' && data.both_ready) {
                // Both players ready - start countdown
                this.startCountdown();
                return; // Stop polling
            } else if (data.player_count === 2) {
                // Both players in lobby
                if (data.p1_status === 'ready' || data.p2_status === 'ready') {
                    document.getElementById('duel-status').innerText = 'Waiting for other player to ready...';
                } else {
                    document.getElementById('duel-status').innerText = 'OPPONENT FOUND! Click READY';
                }
            } else {
                // Still waiting for opponent
                document.getElementById('duel-status').innerText = 'WAITING FOR OPPONENT...';
            }

            // Keep polling
            setTimeout(() => this.pollLobby(), 1000);
        } catch (e) {
            console.error('Poll error:', e);
            setTimeout(() => this.pollLobby(), 1000);
        }
    },

    async setReady() {
        if (!state.duel.lobbyId) return;

        try {
            await fetch('api.php?action=set_ready', {
                method: 'POST',
                body: JSON.stringify({
                    lobby_id: state.duel.lobbyId,
                    player_id: state.duel.playerId
                })
            });

            document.getElementById('duel-status').innerText = 'READY! Waiting for opponent...';
            this.pollLobby();
        } catch (e) {
            console.error('Ready error:', e);
        }
    },

    async startCountdown() {
        const overlay = document.getElementById('countdown-overlay');
        const text = document.getElementById('countdown-text');

        overlay.classList.remove('hidden');
        duelLobby.style.display = 'none';

        // Poll for start_time from server
        const checkStartTime = async () => {
            try {
                const res = await fetch(`api.php?action=get_lobby_status&lobby_id=${state.duel.lobbyId}`);
                const data = await res.json();

                if (data.start_time && data.start_time > 0) {
                    // Server has set start time
                    const serverStartTime = data.start_time;
                    const now = Date.now();
                    const timeUntilStart = serverStartTime - now;

                    if (timeUntilStart > 0) {
                        // Calculate countdown
                        let count = Math.ceil(timeUntilStart / 1000);

                        const countdownInterval = setInterval(() => {
                            const remaining = Math.ceil((serverStartTime - Date.now()) / 1000);

                            if (remaining > 0) {
                                text.innerText = remaining;
                                if (remaining !== count) {
                                    Sound.fxJump();
                                    count = remaining;
                                }
                            } else {
                                text.innerText = 'GO!';
                                Sound.fxPortal();
                                clearInterval(countdownInterval);

                                setTimeout(() => {
                                    overlay.classList.add('hidden');
                                    startGame(true);
                                }, 500);
                            }
                        }, 100); // Check every 100ms for accuracy
                    } else {
                        // Start immediately
                        text.innerText = 'GO!';
                        Sound.fxPortal();
                        setTimeout(() => {
                            overlay.classList.add('hidden');
                            startGame(true);
                        }, 500);
                    }
                } else {
                    // Keep polling
                    setTimeout(checkStartTime, 200);
                }
            } catch (e) {
                console.error('Start time check error:', e);
                setTimeout(checkStartTime, 200);
            }
        };

        checkStartTime();
    },

    async sync() {
        if (!state.duel.lobbyId || !state.isPlaying) return;

        try {
            await fetch('api.php?action=sync_position', {
                method: 'POST',
                body: JSON.stringify({
                    lobby_id: state.duel.lobbyId,
                    player_id: state.duel.playerId,
                    x: playerGroup.position.x,
                    y: playerGroup.position.y,
                    z: playerGroup.position.z
                })
            });

            // Get opponent position
            const res = await fetch(`api.php?action=get_opponent_pos&lobby_id=${state.duel.lobbyId}&player_id=${state.duel.playerId}`);
            const data = await res.json();

            if (data.x !== undefined) {
                // Update target position for interpolation
                state.duel.opponentPos = { x: data.x, y: data.y, z: data.z };
            }

            // Check if opponent died - I win!
            if (data.opponent_status === 'dead' && !state.isDying) {
                state.isPlaying = false;
                gameOver(); // Trigger victory
            }
        } catch (e) {
            console.error('Sync error:', e);
        }
    },

    showLobby() {
        document.getElementById('start-screen').classList.add('hidden');
        duelLobby.style.display = 'block';

        // Check if joining via URL
        const urlParams = new URLSearchParams(window.location.search);
        const lobbyId = urlParams.get('duel');

        if (lobbyId) {
            this.joinLobby(lobbyId);
        } else {
            this.createLobby();
        }
    },

    cancel() {
        state.duel.lobbyId = null;
        state.duel.playerId = null;
        state.duel.role = null;
        duelLobby.style.display = 'none';
        document.getElementById('start-screen').classList.remove('hidden');

        // Clear URL parameter
        window.history.replaceState({}, document.title, window.location.pathname);
    }
};


// --- DUEL EVENT LISTENERS ---

document.getElementById('cancel-duel-btn').addEventListener('click', () => {
    Duel.cancel();
});

document.getElementById('duel-link-box').addEventListener('click', function () {
    navigator.clipboard.writeText(this.innerText);
    const original = this.innerText;
    this.innerText = 'COPIED!';
    setTimeout(() => this.innerText = original, 1000);
});

document.getElementById('duel-ready-btn').addEventListener('click', () => {
    Duel.setReady();
});


// --- PARTICLES & EFFECTS ---
const particles = [];
const particleGeo = new THREE.BoxGeometry(0.1, 0.1, 0.5);
const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });

function spawnSpeedParticles() {
    if (particles.length < 50) {
        const p = new THREE.Mesh(particleGeo, particleMat);
        p.position.set(
            (Math.random() - 0.5) * 40,
            (Math.random() - 0.5) * 20 + 5,
            playerGroup.position.z - 60 - Math.random() * 40
        );
        scene.add(p);
        particles.push(p);
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.position.z += state.speed * 0.5 * state.timeScale;
        if (p.position.z > playerGroup.position.z + 10) {
            scene.remove(p);
            particles.splice(i, 1);
        }
    }
    spawnSpeedParticles();
}

const trailParts = [];
function spawnTrail() {
    if (state.gameMode === 'cube' && !state.isPlaying && !state.isDying) return;

    const mesh = state.gameMode === 'cube' ? cubeMesh : jetMesh;
    if (!mesh.visible) return;

    const tGeo = new THREE.BoxGeometry(state.gameMode === 'cube' ? 1 : 0.5, state.gameMode === 'cube' ? 1 : 0.5, 0.1);
    const tMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.trail, transparent: true, opacity: 0.4 });
    const t = new THREE.Mesh(tGeo, tMat);

    t.position.copy(playerGroup.position);
    t.position.y = playerGroup.position.y;
    if (state.gameMode === 'jet') t.rotation.z = jetMesh.rotation.z;

    scene.add(t);
    trailParts.push({ mesh: t, life: 1.0 });
}

function updateTrail() {
    for (let i = trailParts.length - 1; i >= 0; i--) {
        const t = trailParts[i];
        t.life -= 0.05 * state.timeScale;
        t.mesh.material.opacity = t.life * 0.4;
        t.mesh.scale.multiplyScalar(0.9);

        if (t.life <= 0) {
            scene.remove(t.mesh);
            trailParts.splice(i, 1);
        }
    }
    if (state.isPlaying && Math.random() > 0.5) spawnTrail();
}

const explosionParts = [];
function explodePlayer() {
    const count = 50; // Increased particle count
    const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3); // Slightly larger chunks
    const mat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, wireframe: true });

    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(playerGroup.position);
        mesh.position.x += (Math.random() - 0.5) * 0.5;
        mesh.position.y += (Math.random() - 0.5) * 0.5;
        mesh.position.z += (Math.random() - 0.5) * 0.5;

        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 1.5, // Faster explosion
            (Math.random() - 0.5) * 1.5,
            (Math.random() - 0.5) * 1.5
        );

        scene.add(mesh);
        explosionParts.push({ mesh, vel, life: 1.5 }); // Longer life
    }
    playerGroup.visible = false;

    // Extra "Impact" Ring
    const ringGeo = new THREE.RingGeometry(0.5, 0.6, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, side: THREE.DoubleSide, transparent: true });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(playerGroup.position);
    ring.lookAt(playerGroup.position.x, playerGroup.position.y, playerGroup.position.z + 1);
    scene.add(ring);

    // Animate Ring
    const expandRing = () => {
        ring.scale.multiplyScalar(1.1);
        ring.material.opacity -= 0.05;
        if (ring.material.opacity > 0) requestAnimationFrame(expandRing);
        else scene.remove(ring);
    };
    expandRing();
}

function explodeShield() {
    const count = 20;
    const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const mat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.shield });

    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(playerGroup.position);
        const angle = Math.random() * Math.PI * 2;
        const r = 1.2;
        mesh.position.x += Math.cos(angle) * r;
        mesh.position.y += Math.sin(angle) * r;

        const vel = new THREE.Vector3(
            Math.cos(angle) * 0.5,
            Math.sin(angle) * 0.5,
            (Math.random() - 0.5) * 0.5
        );

        scene.add(mesh);
        explosionParts.push({ mesh, vel, life: 0.8 });
    }
}

function updateExplosions() {
    for (let i = explosionParts.length - 1; i >= 0; i--) {
        const p = explosionParts[i];
        p.mesh.position.x += p.vel.x * state.timeScale;
        p.mesh.position.y += p.vel.y * state.timeScale;
        p.mesh.position.z += p.vel.z * state.timeScale;

        p.life -= 0.01 * state.timeScale;
        p.mesh.rotation.x += 0.1 * state.timeScale;
        p.mesh.rotation.y += 0.1 * state.timeScale;
        p.mesh.scale.multiplyScalar(0.98);

        if (p.life <= 0) {
            scene.remove(p.mesh);
            explosionParts.splice(i, 1);
        }
    }
}

// --- ENVIRONMENT ---
const gridGeo = new THREE.PlaneGeometry(200, 400, 40, 80);
const gridMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.ground, wireframe: true, transparent: true, opacity: 0.4 });
const floor = new THREE.Mesh(gridGeo, gridMat);
floor.rotation.x = -Math.PI / 2;
floor.position.z = -100;
scene.add(floor);

// --- POST PROCESSING ---
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.strength = 3.0; bloomPass.radius = 0.8; // More Glow!

const rgbShiftPass = new ShaderPass(RGBShiftShader);
rgbShiftPass.uniforms['amount'].value = 0.002;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);
composer.addPass(rgbShiftPass);

// --- SPEED LINES ---
const speedLineGeo = new THREE.BufferGeometry();
const speedLineCount = 100;
const speedLinePos = new Float32Array(speedLineCount * 3);
for (let i = 0; i < speedLineCount * 3; i += 3) {
    speedLinePos[i] = (Math.random() - 0.5) * 50;
    speedLinePos[i + 1] = (Math.random() - 0.5) * 30;
    speedLinePos[i + 2] = (Math.random() - 0.5) * 100;
}
speedLineGeo.setAttribute('position', new THREE.BufferAttribute(speedLinePos, 3));
const speedLineMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, transparent: true, opacity: 0.0 });
const speedLines = new THREE.Points(speedLineGeo, speedLineMat);
scene.add(speedLines);

function updateSpeedLines() {
    const positions = speedLines.geometry.attributes.position.array;
    const speed = state.speed * 2;
    speedLineMat.opacity = Math.min((state.speed - CONFIG.startSpeed) * 2, 0.8); // Visible only at high speed

    for (let i = 2; i < positions.length; i += 3) {
        positions[i] += speed;
        if (positions[i] > playerGroup.position.z + 10) {
            positions[i] = playerGroup.position.z - 100;
            positions[i - 2] = (Math.random() - 0.5) * 50; // New X
            positions[i - 1] = (Math.random() - 0.5) * 30; // New Y
        }
    }
    speedLines.geometry.attributes.position.needsUpdate = true;
}

// --- INPUT ---
document.addEventListener('keydown', (e) => {
    if (!state.isPlaying && (e.code === 'Space' || e.code === 'Enter')) { startGame(); return; }
    if (!state.isPlaying) return;

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (state.gameMode === 'cube') {
            jump();
        } else {
            state.isThrusting = true;
        }
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') changeLane(-1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') changeLane(1);
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        state.isThrusting = false;
    }
});
// ===== MOBILE TOUCH CONTROLS (SIMPLIFIED) =====
const MobileControls = {
    isMobile: false,
    touchStartX: 0,
    touchStartY: 0,
    touchStartTime: 0,
    lastSwipeTime: 0,
    swipeCooldown: 150,
    swipeThreshold: 40,

    init() {
        this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
            ('ontouchstart' in window) ||
            (navigator.maxTouchPoints > 0);

        if (this.isMobile) {
            this.setupTouchListeners();
            this.setupOrientationCheck();
            this.optimizeForMobile();
            console.log('[Mobile] Controls initialized');
        }
    },

    optimizeForMobile() {
        // Reduce bloom for better mobile performance
        if (typeof bloomPass !== 'undefined') {
            bloomPass.strength = 1.5;
            bloomPass.radius = 0.5;
        }
    },

    setupOrientationCheck() {
        const check = () => {
            const overlay = document.getElementById('orientation-overlay');
            if (overlay) {
                overlay.style.display = (window.innerWidth < window.innerHeight) ? 'flex' : 'none';
            }
        };
        window.addEventListener('resize', check);
        window.addEventListener('orientationchange', () => setTimeout(check, 200));
        check();
    },

    setupTouchListeners() {
        // Use game container for touch events to not block UI
        const gameContainer = document.getElementById('game-container');
        if (!gameContainer) {
            // Fallback to document if game container not found
            document.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: true });
            document.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: true });
            document.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: true });
            return;
        }

        gameContainer.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: true });
        gameContainer.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: true });
        gameContainer.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: true });
    },

    onTouchStart(e) {
        if (!state.isPlaying) return;

        const touch = e.touches[0];
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
        this.touchStartTime = Date.now();

        // Jet mode: start thrusting on touch
        if (state.gameMode === 'jet') {
            state.isThrusting = true;
        }

        // Resume audio if suspended
        try { if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { }
    },

    onTouchMove(e) {
        if (!state.isPlaying) return;

        const touch = e.touches[0];
        const deltaX = touch.clientX - this.touchStartX;
        const deltaY = touch.clientY - this.touchStartY;
        const now = Date.now();

        // Horizontal swipe for lane change
        if (Math.abs(deltaX) > this.swipeThreshold && Math.abs(deltaX) > Math.abs(deltaY)) {
            if (now - this.lastSwipeTime > this.swipeCooldown) {
                changeLane(deltaX > 0 ? 1 : -1);
                this.touchStartX = touch.clientX;
                this.lastSwipeTime = now;

                // Haptic feedback
                if (navigator.vibrate) navigator.vibrate(15);
            }
        }
    },

    onTouchEnd(e) {
        if (!state.isPlaying) return;

        const duration = Date.now() - this.touchStartTime;
        const deltaX = Math.abs((e.changedTouches[0]?.clientX || this.touchStartX) - this.touchStartX);
        const deltaY = Math.abs((e.changedTouches[0]?.clientY || this.touchStartY) - this.touchStartY);

        // Stop jet thrust
        state.isThrusting = false;

        // Quick tap = jump (if didn't swipe)
        if (duration < 200 && deltaX < 20 && deltaY < 20) {
            if (state.gameMode === 'cube' || state.gameMode === 'zigzag') {
                jump();
                if (navigator.vibrate) navigator.vibrate(20);
            }
        }
    }
};

// Initialize after a short delay to ensure DOM is ready
setTimeout(() => MobileControls.init(), 100);


function changeLane(dir) {
    if (state.isDying) return;
    const newLane = state.currentLane + dir;
    if (newLane >= -1 && newLane <= 1) {
        state.currentLane = newLane;
        state.targetX = state.currentLane * CONFIG.laneWidth;

        const mesh = state.gameMode === 'cube' ? cubeMesh : jetMesh;
        mesh.rotation.z = -dir * 0.4;
        setTimeout(() => {
            if (state.gameMode === 'cube') mesh.rotation.z = 0;
        }, 300);

        // FX
        Sound.fxSwoosh();
        state.cameraShake = 0.2;
    }
}

function jump() {
    if (state.isDying) return;
    if (!state.isJumping) {
        state.isJumping = true;
        state.verticalVelocity = CONFIG.cubeJump;

        cubeMesh.scale.set(1.2, 0.8, 1.2);
        setTimeout(() => cubeMesh.scale.set(1, 1, 1), 100);

        const spinInterval = setInterval(() => {
            cubeMesh.rotation.x -= 0.2;
            if (!state.isJumping) { clearInterval(spinInterval); cubeMesh.rotation.x = 0; }
        }, 16);

        // FX
        Sound.fxJump();
    }
}



// --- PATTERNS ---
const obstacles = [];
function addObs(x, y, z, type, size = 1) {
    let obs;
    if (type === 'gate') {
        obs = createNeonRing(3.5, y);
        obs.position.set(x * CONFIG.laneWidth, y, z);
    } else if (type === 'block') {
        obs = createNeonBox(2, 2, 2, CONFIG.colors.obstacle);
        obs.position.set(x * CONFIG.laneWidth, y, z);
    } else if (type === 'spike') {
        obs = createNeonSpike(CONFIG.colors.spike);
        obs.position.set(x * CONFIG.laneWidth, y + 0.5, z);
    } else if (type === 'portal') {
        obs = createPortal(size);
        obs.position.set(0, 3, z);
    } else if (type === 'orb') {
        obs = createNeonOrb();
        obs.position.set(x * CONFIG.laneWidth, y + 0.5, z);
    } else if (type === 'shield_item') {
        obs = createNeonShieldItem();
        obs.position.set(x * CONFIG.laneWidth, y + 0.5, z);
    } else {
        obs = createNeonBox(1, 1, 1, CONFIG.colors.obstacle);
        obs.position.set(x * CONFIG.laneWidth, 0.5, z);
    }
    scene.add(obs);
    obstacles.push(obs);
}

const CUBE_PATTERNS = [
    (z) => { addObs(0, 0, z, 'spike'); addObs(0, 0, z + 3, 'spike'); addObs(0, 0, z + 6, 'spike'); },
    (z) => { addObs(0, 0, z, 'block'); addObs(0, 0, z + 10, 'block'); },
    (z) => { addObs(-1, 0, z, 'box'); addObs(1, 0, z + 8, 'box'); addObs(-1, 0, z + 16, 'box'); },
    (z) => {
        addObs(-1, 0, z, 'box'); addObs(1, 0, z, 'box');
        addObs(-1, 0, z + 5, 'box'); addObs(1, 0, z + 5, 'box');
        addObs(0, 0, z + 10, 'spike');
    },
    // Pattern with ORBS
    (z) => {
        addObs(-1, 0, z, 'orb');
        addObs(0, 0, z + 5, 'orb');
        addObs(1, 0, z + 10, 'orb');
        addObs(0, 0, z + 15, 'spike');
    }
];

const JET_PATTERNS = [
    (z) => {
        addObs(0, 4, z, 'gate');
        addObs(-1, 3, z + 25, 'gate');
        addObs(1, 5, z + 50, 'gate');
    },
    (z) => {
        addObs(0, 4, z, 'block');
        addObs(-1, 2, z + 20, 'block');
        addObs(1, 6, z + 40, 'block');
    },
    (z) => {
        addObs(0, 3, z, 'gate');
        addObs(0, 6, z + 30, 'gate');
    },
    // Pattern with ORBS
    (z) => {
        addObs(0, 4, z, 'orb');
        addObs(-1, 3, z + 10, 'orb');
        addObs(1, 5, z + 20, 'orb');
        addObs(0, 4, z + 30, 'gate');
    }
];

function spawnPattern() {
    const z = playerGroup.position.z - 80;

    let targetMode = state.gameMode;
    if (state.score > 1000 && state.score < 4000) targetMode = 'jet';
    else if (state.score > 4000) targetMode = 'zigzag';
    else targetMode = 'cube';

    // Prevent mode switching back to cube if score > 4000 (stay in zigzag)
    if (state.score > 4000) targetMode = 'zigzag';

    if (targetMode !== state.gameMode && !state.portalSpawned && !state.duel.active) {
        state.nextGameMode = targetMode;
        state.portalSpawned = true;
        addObs(0, 0, z, 'portal', targetMode);
        state.lastPatternZ = z;
        return;
    }

    if (!state.portalSpawned) {
        let patterns = state.gameMode === 'jet' ? JET_PATTERNS : CUBE_PATTERNS;
        const interval = state.gameMode === 'jet' ? 60 : 30;

        if (state.gameMode === 'zigzag') {
            // ZIGZAG PATTERN: Spikes forcing Left/Right
            if (state.lastPatternZ - z > 15) { // Tighter spacing
                // Randomly choose a safe lane, block others with spikes
                const safeLane = Math.floor(Math.random() * 3) - 1; // -1, 0, 1

                [-1, 0, 1].forEach(lane => {
                    if (lane !== safeLane) {
                        addObs(lane, 0, z, 'spike');
                    }
                });
                state.lastPatternZ = z;
            }
        } else {
            if (state.lastPatternZ - z > interval) {
                const patternFunc = patterns[Math.floor(Math.random() * patterns.length)];
                patternFunc(z);

                // RANDOM SHIELD SPAWN (1.5% chance, only if no shield)
                if (!state.hasShield && Math.random() < 0.015) {
                    const lane = Math.floor(Math.random() * 3) - 1;
                    const y = state.gameMode === 'jet' ? 4 : 0;
                    addObs(lane, y, z + 15, 'shield_item');
                }
                state.lastPatternZ = z;
            }
        }
    }
}

function switchGameMode(mode) {
    state.gameMode = mode;
    state.invincibleUntil = Date.now() + 2000;
    state.portalSpawned = false;
    state.nextGameMode = null;

    // FX
    Sound.fxPortal();
    state.cameraShake = 1.0;

    if (mode === 'jet') {
        showHype("JET MODE: ENGAGED", "FLY THROUGH RINGS");
        cubeMesh.visible = false;
        jetMesh.visible = true;
        playerGroup.position.y = 4;
        state.verticalVelocity = 0;
        state.currentLane = 0;
        state.targetX = 0;

        for (let i = obstacles.length - 1; i >= 0; i--) {
            const o = obstacles[i];
            if (o.position.z < playerGroup.position.z && o.position.z > playerGroup.position.z - 100) {
                scene.remove(o);
                obstacles.splice(i, 1);
            }
        }
        state.lastPatternZ = playerGroup.position.z - 100;
    } else if (mode === 'zigzag') {
        showHype("WARNING", "ZIG ZAG ZONE");
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = 0;
        state.currentLane = 0;
        state.targetX = 0;

        // Clear obstacles ahead
        for (let i = obstacles.length - 1; i >= 0; i--) {
            const o = obstacles[i];
            if (o.position.z < playerGroup.position.z && o.position.z > playerGroup.position.z - 80) {
                scene.remove(o);
                obstacles.splice(i, 1);
            }
        }
        state.lastPatternZ = playerGroup.position.z - 80;
    } else {
        showHype("SYSTEM REBOOT", "DODGE OBSTACLES");
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = 0;

        for (let i = obstacles.length - 1; i >= 0; i--) {
            const o = obstacles[i];
            if (o.position.z < playerGroup.position.z && o.position.z > playerGroup.position.z - 60) {
                scene.remove(o);
                obstacles.splice(i, 1);
            }
        }
        state.lastPatternZ = playerGroup.position.z - 60;
    }
}

function updatePhysics() {
    if (state.isDying) return;

    if (state.speed < CONFIG.maxSpeed) {
        state.speed += CONFIG.acceleration;
    }

    let currentSpeed = state.speed;
    if (state.gameMode === 'jet') {
        currentSpeed *= CONFIG.jetSpeedMult;
    } else if (state.gameMode === 'zigzag') {
        currentSpeed *= CONFIG.zigzagSpeedMult;
    }

    playerGroup.position.z -= currentSpeed;

    // Lateral Movement Logic
    let latSpeed = 0.1; // Default smooth
    if (state.gameMode === 'zigzag') latSpeed = CONFIG.zigzagLateralSpeed; // Snappy

    playerGroup.position.x += (state.targetX - playerGroup.position.x) * latSpeed;

    const isInvincible = Date.now() < state.invincibleUntil;

    if (state.gameMode === 'cube') {
        playerGroup.position.y += state.verticalVelocity;
        state.verticalVelocity -= CONFIG.cubeGravity;

        if (playerGroup.position.y <= 0.5) {
            if (state.isJumping) {
                cubeMesh.scale.set(1.3, 0.7, 1.3);
                setTimeout(() => cubeMesh.scale.set(1, 1, 1), 100);
            }
            playerGroup.position.y = 0.5;
            state.verticalVelocity = 0;
            state.isJumping = false;
        }
    } else if (state.gameMode === 'jet') {
        if (state.isThrusting) {
            state.verticalVelocity += CONFIG.jetThrust;
        } else {
            state.verticalVelocity -= CONFIG.jetGravity;
        }

        if (state.verticalVelocity > CONFIG.jetMaxUpSpeed) state.verticalVelocity = CONFIG.jetMaxUpSpeed;
        if (state.verticalVelocity < CONFIG.jetMaxDownSpeed) state.verticalVelocity = CONFIG.jetMaxDownSpeed;

        playerGroup.position.y += state.verticalVelocity;

        const targetRotZ = (state.targetX - playerGroup.position.x) * -0.1;
        jetMesh.rotation.z += (targetRotZ - jetMesh.rotation.z) * 0.1;
        const targetRotX = state.verticalVelocity * 2.0;
        jetMesh.rotation.x += (targetRotX - jetMesh.rotation.x) * 0.1;

        if (playerGroup.position.y < CONFIG.jetFloor) {
            playerGroup.position.y = CONFIG.jetFloor;
            state.verticalVelocity = 0;
        }
        if (playerGroup.position.y > CONFIG.jetCeiling) {
            playerGroup.position.y = CONFIG.jetCeiling;
            state.verticalVelocity = 0;
        }
    } else if (state.gameMode === 'zigzag') {
        // ZigZag Physics (Grounded but fast)
        playerGroup.position.y = 0.5;
        // Tilt effect
        cubeMesh.rotation.z = (playerGroup.position.x - state.targetX) * 0.5;
        cubeMesh.rotation.y += 0.1; // Spin while moving
    }

    // Update Shield Visual
    shieldMesh.visible = state.hasShield;
    if (state.hasShield) {
        shieldMesh.rotation.y += 0.05;
    }

    // Collision
    if (!isInvincible) {
        for (const obs of obstacles) {
            const dx = Math.abs(playerGroup.position.x - obs.position.x);
            const dz = Math.abs(playerGroup.position.z - obs.position.z);
            const dy = Math.abs(playerGroup.position.y - obs.position.y);

            if (obs.userData.isOrb) {
                // Collect Orb
                if (dx < 1.0 && dz < 1.0 && dy < 1.0) {
                    Sound.fxCollect();
                    state.score += 100;
                    showGateEffect("+100", "#ffdd00");
                    scene.remove(obs);
                    obstacles.splice(obstacles.indexOf(obs), 1);
                    return;
                }
            } else if (obs.userData.isShieldItem) {
                // Collect Shield
                if (dx < 1.0 && dz < 1.0 && dy < 1.0) {
                    Sound.fxCollect();
                    state.hasShield = true;
                    showGateEffect("SHIELD UP!", "#0088ff");
                    scene.remove(obs);
                    obstacles.splice(obstacles.indexOf(obs), 1);
                    return;
                }
            } else if (obs.userData.isPortal) {
                if (playerGroup.position.z < obs.position.z && playerGroup.position.z > obs.position.z - 5) {
                    switchGameMode(obs.userData.targetMode);
                    scene.remove(obs);
                    obstacles.splice(obstacles.indexOf(obs), 1);
                    return;
                }
            } else if (obs.userData.isGate) {
                if (dz < 0.5) {
                    // Ring Collision Logic
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const innerR = obs.userData.innerRadius || 2.5; // Default fallback

                    if (dist > innerR) {
                        handleCollision();
                    } else if (!obs.userData.passed) {
                        obs.userData.passed = true;
                        Sound.fxPass();

                        // COMBO SYSTEM
                        state.combo++;
                        if (state.combo > state.maxCombo) state.maxCombo = state.combo;

                        let msg = "GOOD!";
                        let color = "#00ff00";
                        if (state.combo > 5) { msg = "AWESOME!"; color = "#00ffff"; }
                        if (state.combo > 10) { msg = "UNSTOPPABLE!"; color = "#ff00ff"; }
                        if (state.combo > 20) { msg = "GODLIKE!"; color = "#ffdd00"; }

                        showGateEffect(`${msg} x${state.combo}`, color);
                        state.score += 50 + (state.combo * 10); // Bonus Score

                        // Screen Shake & Flash
                        state.cameraShake = 0.3;
                        state.chromaticAmount = 0.02; // RGB Split Impact
                    }
                }
            } else {
                const hitbox = obs.userData.hitbox || { w: 1, h: 1, d: 1 };
                if (dx < hitbox.w && dz < hitbox.d && dy < hitbox.h) {
                    handleCollision();
                }
            }
        }
    } else {
        playerGroup.visible = Math.floor(Date.now() / 100) % 2 === 0;
    }

    if (!isInvincible) playerGroup.visible = true;
}

function handleCollision() {
    if (state.hasShield) {
        // Break Shield
        state.hasShield = false;
        Sound.fxShieldBreak();
        explodeShield();
        state.invincibleUntil = Date.now() + 1000;
        state.cameraShake = 1.0; // Harder shake
        state.chromaticAmount = 0.05; // Big Glitch
        showGateEffect("SHIELD BROKEN!", "#ff0000");
        state.combo = 0; // Reset Combo
    } else {
        triggerDeath();
    }
}

function triggerDeath() {
    if (state.isDying) return;
    state.isDying = true;
    state.timeScale = 0.1;
    state.cameraShake = 2.0;
    Sound.fxDeath();
    explodePlayer();

    // Notify server if in duel mode
    if (state.duel.active) {
        fetch('api.php?action=player_died', {
            method: 'POST',
            body: JSON.stringify({
                lobby_id: state.duel.lobbyId,
                player_id: state.duel.playerId
            })
        });
    } else {
        // Submit Score only in single player
        submitScore(Math.floor(state.score));
    }

    setTimeout(() => {
        gameOver();
    }, 2000);
}

function updateGame() {
    updatePhysics();
    if (!state.isDying) spawnPattern();

    updateParticles();
    updateTrail();
    updateExplosions();

    // Animate Orbs and Shields
    obstacles.forEach(o => {
        if (o.userData.animate) o.userData.animate();
    });

    // Camera Shake
    if (state.cameraShake > 0) {
        camera.position.x += (Math.random() - 0.5) * state.cameraShake;
        camera.position.y += (Math.random() - 0.5) * state.cameraShake;
        state.cameraShake *= 0.9;
    }

    // Beat Pulse (Visual)
    if (state.beatPulse > 0) {
        bloomPass.strength = 2.5 + state.beatPulse * 1.5;
        state.beatPulse *= 0.9;
    } else {
        bloomPass.strength = 2.5;
    }

    if (!state.isDying) {
        for (let i = obstacles.length - 1; i >= 0; i--) {
            if (obstacles[i].position.z > playerGroup.position.z + 10) {
                scene.remove(obstacles[i]);
                obstacles.splice(i, 1);
            }
        }

        if (playerGroup.position.z < floor.position.z - 10) {
            floor.position.z = playerGroup.position.z - 50;
        }

        // DYNAMIC COLOR SHIFT
        const time = Date.now() * 0.0005;
        const speedFactor = (state.speed - CONFIG.startSpeed) * 50; // 0 to ~1
        const hue = (time + speedFactor) % 1.0;
        const color = new THREE.Color().setHSL(hue, 0.6, 0.1); // Dark neon background
        const floorColor = new THREE.Color().setHSL(hue, 0.8, 0.2); // Slightly brighter floor

        scene.background.lerp(color, 0.05);
        scene.fog.color.lerp(color, 0.05);
        floor.material.color.lerp(floorColor, 0.05);

        // Dynamic FOV based on speed
        const targetFOV = 80 + (state.speed - CONFIG.startSpeed) * 40;
        camera.fov += (targetFOV - camera.fov) * 0.05;
        camera.updateProjectionMatrix();

        let targetY = 4;
        if (state.gameMode === 'jet') targetY = playerGroup.position.y + 3;
        else if (state.gameMode === 'zigzag') targetY = 6; // Higher view for ZigZag

        const targetZ = playerGroup.position.z + 10;

        camera.position.z = targetZ;
        camera.position.y += (targetY - camera.position.y) * 0.1;
        camera.position.x += (playerGroup.position.x * 0.5 - camera.position.x) * 0.1;

        camera.lookAt(0, playerGroup.position.y * 0.5, playerGroup.position.z - 15);

        // Score only in Single Player
        if (!state.duel.active) {
            state.score += state.speed * 0.5;
            document.getElementById('score').innerText = Math.floor(state.score);
        } else {
            document.getElementById('score').innerText = "DUEL";
        }
    }
}

// --- AUDIO SEQUENCER ---
let nextNoteTime = 0;
let beatCount = 0;

function scheduler() {
    if (state.isDying) {
        setTimeout(scheduler, 100);
        return;
    }

    while (nextNoteTime < audioCtx.currentTime + 0.1) {
        const beatTime = nextNoteTime;

        if (beatCount % 4 === 0) {
            Sound.kick(beatTime);
            state.beatPulse = 1.0;
        }
        if (beatCount % 8 === 4) {
            Sound.snare(beatTime);
        }
        if (beatCount % 4 === 2) {
            const root = state.gameMode === 'jet' ? 220 : 110;
            Sound.bass(beatTime, root);
        }

        const currentTempo = 130 + (state.speed - CONFIG.startSpeed) * 300;
        nextNoteTime += 60.0 / (currentTempo * 4);
        beatCount++;
    }
    if (state.isPlaying) setTimeout(scheduler, 25);
}


// --- MAIN ---
function startGame(isDuel = false) {
    try { if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { }

    state.isPlaying = true;
    state.isDying = false;
    state.timeScale = 1.0;
    state.score = 0;
    state.speed = CONFIG.startSpeed;
    state.verticalVelocity = 0;
    state.isJumping = false;
    state.isThrusting = false;
    state.currentLane = 0;
    state.targetX = 0;
    state.portalSpawned = false;
    state.cameraShake = 0;
    state.hasShield = false;

    // DUEL SETUP
    if (isDuel) {
        state.duel.active = true;
        random = mulberry32(state.duel.seed); // Sync RNG
        ghostGroup.visible = true; // SHOW GHOST!
        console.log('DUEL MODE: Ghost player enabled');
        ghostGroup.visible = true;
    } else {
        state.duel.active = false;
        random = Math.random;
        ghostGroup.visible = false;
    }

    particles.forEach(p => scene.remove(p)); particles.length = 0;
    explosionParts.forEach(p => scene.remove(p.mesh)); explosionParts.length = 0;
    trailParts.forEach(t => scene.remove(t.mesh)); trailParts.length = 0;

    playerGroup.visible = true;
    playerGroup.rotation.set(0, 0, 0);
    cubeMesh.rotation.set(0, 0, 0);
    cubeMesh.scale.set(1, 1, 1);

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('mode') === 'jet') {
        state.score = 1100;
        state.gameMode = 'jet';
        cubeMesh.visible = false;
        jetMesh.visible = true;
        playerGroup.position.set(0, 4, 0);
        state.lastPatternZ = -100;
    } else {
        state.score = 0;
        state.gameMode = 'cube';
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.set(0, 0.5, 0);
        state.lastPatternZ = -50;
    }

    obstacles.forEach(o => scene.remove(o));
    obstacles.length = 0;

    state.invincibleUntil = Date.now() + 2000;

    // RESET ENVIRONMENT
    floor.position.z = -100;

    // Reset Speed Lines
    const sp = speedLines.geometry.attributes.position.array;
    for (let i = 0; i < speedLineCount * 3; i += 3) {
        sp[i] = (Math.random() - 0.5) * 50;
        sp[i + 1] = (Math.random() - 0.5) * 30;
        sp[i + 2] = (Math.random() - 0.5) * 100;
    }
    speedLines.geometry.attributes.position.needsUpdate = true;
    speedLineMat.opacity = 0;

    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');

    nextNoteTime = audioCtx.currentTime + 0.1;
    beatCount = 0;
    scheduler();
}

function gameOver() {
    state.isPlaying = false;

    if (state.duel.active) {
        // Check opponent status to determine winner
        checkDuelResult();
    } else {
        document.getElementById('final-score').innerText = Math.floor(state.score);
        document.getElementById('game-over-screen').classList.remove('hidden');
    }
}

async function checkDuelResult() {
    try {
        const res = await fetch(`api.php?action=get_opponent_pos&lobby_id=${state.duel.lobbyId}&player_id=${state.duel.playerId}`);
        const data = await res.json();

        const iWon = !state.isDying; // If I'm not dying, I won
        const opponentDied = data.opponent_status === 'dead';

        // Show result
        const resultDiv = document.createElement('div');
        resultDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0,0,0,0.95);
            border: 3px solid ${iWon ? '#00ff00' : '#ff0055'};
            padding: 40px;
            text-align: center;
            z-index: 1000;
            border-radius: 15px;
            font-family: 'Orbitron', sans-serif;
        `;
        resultDiv.innerHTML = `
            <h1 style="color: ${iWon ? '#00ff00' : '#ff0055'}; font-size: 60px; margin: 0;">
                ${iWon ? 'VICTORY!' : 'DEFEATED!'}
            </h1>
            <p style="color: #fff; font-size: 24px; margin-top: 20px;">
                ${iWon ? 'You survived!' : 'Better luck next time!'}
            </p>
        `;
        document.body.appendChild(resultDiv);

        // Return to main menu after 3 seconds
        setTimeout(() => {
            location.reload(); // Reload to main menu
        }, 3000);
    } catch (e) {
        console.error('Duel result check error:', e);
        // Fallback: reload
        setTimeout(() => location.reload(), 3000);
    }
}

document.getElementById('start-btn-main').addEventListener('click', () => startGame(false));
document.getElementById('restart-btn').addEventListener('click', () => {
    if (state.duel.active) location.reload();
    else startGame(false);
});
document.getElementById('menu-btn').addEventListener('click', () => location.reload()); // Main Menu Button Fix

function animate() {
    requestAnimationFrame(animate);

    // DUEL SYNC - Faster updates (50ms instead of 100ms)
    if (state.duel.active && state.isPlaying) {
        if (Date.now() - state.duel.lastSync > 50) {
            Duel.sync();
            state.duel.lastSync = Date.now();
        }

        // Smooth interpolation for ghost position
        if (state.duel.opponentPos) {
            const lerpFactor = 0.2; // Smooth interpolation
            ghostGroup.position.x += (state.duel.opponentPos.x - ghostGroup.position.x) * lerpFactor;
            ghostGroup.position.y += (state.duel.opponentPos.y - ghostGroup.position.y) * lerpFactor;
            ghostGroup.position.z += (state.duel.opponentPos.z - ghostGroup.position.z) * lerpFactor;
        }
    }

    if (state.isPlaying) {
        updateGame();
        updateSpeedLines();
    } else if (state.isDying) {
        updateExplosions();
        updateParticles();
        if (state.cameraShake > 0) {
            camera.position.x += (Math.random() - 0.5) * state.cameraShake;
            camera.position.y += (Math.random() - 0.5) * state.cameraShake;
            state.cameraShake *= 0.9;
        }
    }
    composer.render();
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

animate();
