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

// ==================== CAMPAIGN LEVEL DEFINITIONS ====================
// ==================== 50 LEVEL CAMPAIGN ====================
// Worlds: 1-10 Basic, 11-20 Gravity, 21-30 Dark, 31-40 Speed, 41-50 Ultimate
// Boss Fights: Level 10, 20, 30, 40, 50

const CAMPAIGN_LEVELS = [
    // ===== WORLD 1: BASICS (1-10) =====
    { id: 1, name: "INITIATION", difficulty: 1, targetDistance: 400, startSpeed: 0.30, maxSpeed: 0.50, obstacleFrequency: 60, modes: ['cube'], description: "Learn to jump" },
    { id: 2, name: "MOMENTUM", difficulty: 1, targetDistance: 450, startSpeed: 0.32, maxSpeed: 0.55, obstacleFrequency: 55, modes: ['cube'], description: "Build speed" },
    { id: 3, name: "DODGE", difficulty: 2, targetDistance: 500, startSpeed: 0.35, maxSpeed: 0.60, obstacleFrequency: 50, modes: ['cube'], description: "Left and right" },
    { id: 4, name: "TAKEOFF", difficulty: 2, targetDistance: 550, startSpeed: 0.35, maxSpeed: 0.60, obstacleFrequency: 55, modes: ['jet'], description: "Learn to fly" },
    { id: 5, name: "ALTITUDE", difficulty: 2, targetDistance: 600, startSpeed: 0.38, maxSpeed: 0.65, obstacleFrequency: 50, modes: ['jet'], description: "Through the rings" },
    { id: 6, name: "HYBRID I", difficulty: 3, targetDistance: 650, startSpeed: 0.38, maxSpeed: 0.65, obstacleFrequency: 50, modes: ['cube', 'jet'], description: "Mode switching" },
    { id: 7, name: "ZIGZAG", difficulty: 3, targetDistance: 500, startSpeed: 0.40, maxSpeed: 0.70, obstacleFrequency: 30, modes: ['zigzag'], description: "Quick reflexes" },
    { id: 8, name: "FUSION", difficulty: 3, targetDistance: 700, startSpeed: 0.40, maxSpeed: 0.70, obstacleFrequency: 45, modes: ['cube', 'zigzag'], description: "Mix it up" },
    { id: 9, name: "TRINITY", difficulty: 4, targetDistance: 800, startSpeed: 0.42, maxSpeed: 0.75, obstacleFrequency: 45, modes: ['cube', 'jet', 'zigzag'], description: "All modes" },
    { id: 10, name: "NEON GUARDIAN", difficulty: 5, targetDistance: 1200, startSpeed: 0.40, maxSpeed: 0.80, obstacleFrequency: 40, modes: ['cube', 'jet', 'zigzag'], isBoss: true, bossName: "NEON GUARDIAN", bossColor: 0x00ffff, description: "First Boss!" },

    // ===== WORLD 2: GRAVITY (11-20) =====
    { id: 11, name: "WEIGHTLESS", difficulty: 2, targetDistance: 500, startSpeed: 0.35, maxSpeed: 0.60, obstacleFrequency: 55, modes: ['gravity'], description: "Low gravity" },
    { id: 12, name: "FLOAT", difficulty: 2, targetDistance: 550, startSpeed: 0.38, maxSpeed: 0.65, obstacleFrequency: 50, modes: ['gravity'], description: "Float higher" },
    { id: 13, name: "LUNAR", difficulty: 3, targetDistance: 600, startSpeed: 0.40, maxSpeed: 0.70, obstacleFrequency: 50, modes: ['gravity'], description: "Moon jump" },
    { id: 14, name: "GRAV-JET", difficulty: 3, targetDistance: 650, startSpeed: 0.38, maxSpeed: 0.68, obstacleFrequency: 50, modes: ['gravity', 'jet'], description: "Flying low-G" },
    { id: 15, name: "SPACE WALK", difficulty: 3, targetDistance: 700, startSpeed: 0.40, maxSpeed: 0.70, obstacleFrequency: 45, modes: ['gravity', 'zigzag'], description: "Weightless zigzag" },
    { id: 16, name: "ORBIT", difficulty: 4, targetDistance: 750, startSpeed: 0.42, maxSpeed: 0.75, obstacleFrequency: 45, modes: ['gravity', 'jet'], description: "Orbital flight" },
    { id: 17, name: "ASTEROID", difficulty: 4, targetDistance: 800, startSpeed: 0.42, maxSpeed: 0.78, obstacleFrequency: 40, modes: ['gravity', 'cube'], description: "Asteroid field" },
    { id: 18, name: "BLACK HOLE", difficulty: 4, targetDistance: 850, startSpeed: 0.45, maxSpeed: 0.80, obstacleFrequency: 40, modes: ['gravity', 'jet', 'zigzag'], description: "Pull of gravity" },
    { id: 19, name: "EVENT HORIZON", difficulty: 5, targetDistance: 900, startSpeed: 0.45, maxSpeed: 0.85, obstacleFrequency: 38, modes: ['gravity', 'cube', 'jet'], description: "No escape" },
    { id: 20, name: "VOID EMPEROR", difficulty: 5, targetDistance: 1400, startSpeed: 0.42, maxSpeed: 0.85, obstacleFrequency: 40, modes: ['gravity', 'jet', 'zigzag'], isBoss: true, bossName: "VOID EMPEROR", bossColor: 0x8800ff, description: "Gravity Boss!" },

    // ===== WORLD 3: DARKNESS (21-30) =====
    { id: 21, name: "TWILIGHT", difficulty: 3, targetDistance: 500, startSpeed: 0.38, maxSpeed: 0.65, obstacleFrequency: 55, modes: ['dark'], description: "Limited vision" },
    { id: 22, name: "SHADOW", difficulty: 3, targetDistance: 550, startSpeed: 0.40, maxSpeed: 0.68, obstacleFrequency: 50, modes: ['dark'], description: "Into darkness" },
    { id: 23, name: "BLIND RUN", difficulty: 3, targetDistance: 600, startSpeed: 0.40, maxSpeed: 0.70, obstacleFrequency: 50, modes: ['dark'], description: "Trust your instincts" },
    { id: 24, name: "DARK FLIGHT", difficulty: 4, targetDistance: 650, startSpeed: 0.40, maxSpeed: 0.72, obstacleFrequency: 50, modes: ['dark', 'jet'], description: "Fly blind" },
    { id: 25, name: "ABYSS", difficulty: 4, targetDistance: 700, startSpeed: 0.42, maxSpeed: 0.75, obstacleFrequency: 45, modes: ['dark', 'cube'], description: "Deep darkness" },
    { id: 26, name: "NIGHTMARE", difficulty: 4, targetDistance: 750, startSpeed: 0.42, maxSpeed: 0.78, obstacleFrequency: 45, modes: ['dark', 'zigzag'], description: "Bad dreams" },
    { id: 27, name: "ECLIPSE", difficulty: 4, targetDistance: 800, startSpeed: 0.45, maxSpeed: 0.80, obstacleFrequency: 42, modes: ['dark', 'gravity'], description: "Total darkness" },
    { id: 28, name: "VOID", difficulty: 5, targetDistance: 850, startSpeed: 0.45, maxSpeed: 0.82, obstacleFrequency: 40, modes: ['dark', 'jet', 'cube'], description: "Empty space" },
    { id: 29, name: "OBLIVION", difficulty: 5, targetDistance: 900, startSpeed: 0.48, maxSpeed: 0.85, obstacleFrequency: 38, modes: ['dark', 'gravity', 'zigzag'], description: "Forget the light" },
    { id: 30, name: "SHADOW LORD", difficulty: 5, targetDistance: 1500, startSpeed: 0.45, maxSpeed: 0.90, obstacleFrequency: 40, modes: ['dark', 'cube', 'jet', 'zigzag'], isBoss: true, bossName: "SHADOW LORD", bossColor: 0x330066, description: "Darkness Boss!" },

    // ===== WORLD 4: SPEED (31-40) =====
    { id: 31, name: "TURBO", difficulty: 3, targetDistance: 600, startSpeed: 0.50, maxSpeed: 0.85, obstacleFrequency: 55, modes: ['speed'], description: "Fast start" },
    { id: 32, name: "HYPERDRIVE", difficulty: 4, targetDistance: 650, startSpeed: 0.52, maxSpeed: 0.90, obstacleFrequency: 50, modes: ['speed'], description: "Warp speed" },
    { id: 33, name: "SONIC", difficulty: 4, targetDistance: 700, startSpeed: 0.55, maxSpeed: 0.95, obstacleFrequency: 50, modes: ['speed'], description: "Sound barrier" },
    { id: 34, name: "VELOCITY", difficulty: 4, targetDistance: 750, startSpeed: 0.55, maxSpeed: 0.95, obstacleFrequency: 48, modes: ['speed', 'cube'], description: "Maximum velocity" },
    { id: 35, name: "LIGHTSPEED", difficulty: 4, targetDistance: 800, startSpeed: 0.58, maxSpeed: 1.00, obstacleFrequency: 48, modes: ['speed', 'jet'], description: "Speed of light" },
    { id: 36, name: "OVERDRIVE", difficulty: 5, targetDistance: 850, startSpeed: 0.58, maxSpeed: 1.00, obstacleFrequency: 45, modes: ['speed', 'zigzag'], description: "Push the limit" },
    { id: 37, name: "MACH 10", difficulty: 5, targetDistance: 900, startSpeed: 0.60, maxSpeed: 1.05, obstacleFrequency: 45, modes: ['speed', 'gravity'], description: "Beyond fast" },
    { id: 38, name: "QUANTUM", difficulty: 5, targetDistance: 950, startSpeed: 0.60, maxSpeed: 1.08, obstacleFrequency: 42, modes: ['speed', 'dark'], description: "Quantum speed" },
    { id: 39, name: "SINGULARITY", difficulty: 5, targetDistance: 1000, startSpeed: 0.62, maxSpeed: 1.10, obstacleFrequency: 40, modes: ['speed', 'gravity', 'jet'], description: "Ultimate speed" },
    { id: 40, name: "CHRONO BEAST", difficulty: 5, targetDistance: 1600, startSpeed: 0.55, maxSpeed: 1.05, obstacleFrequency: 42, modes: ['speed', 'cube', 'jet', 'zigzag'], isBoss: true, bossName: "CHRONO BEAST", bossColor: 0xff6600, description: "Speed Boss!" },

    // ===== WORLD 5: ULTIMATE (41-50) =====
    { id: 41, name: "BOUNCE", difficulty: 4, targetDistance: 600, startSpeed: 0.45, maxSpeed: 0.80, obstacleFrequency: 50, modes: ['bounce'], description: "Auto-bounce" },
    { id: 42, name: "TRAMPOLINE", difficulty: 4, targetDistance: 650, startSpeed: 0.48, maxSpeed: 0.85, obstacleFrequency: 48, modes: ['bounce', 'cube'], description: "Bounce higher" },
    { id: 43, name: "SPRING", difficulty: 4, targetDistance: 700, startSpeed: 0.48, maxSpeed: 0.88, obstacleFrequency: 45, modes: ['bounce', 'gravity'], description: "Bouncy gravity" },
    { id: 44, name: "MAYHEM", difficulty: 5, targetDistance: 800, startSpeed: 0.50, maxSpeed: 0.90, obstacleFrequency: 45, modes: ['speed', 'dark'], description: "Fast and blind" },
    { id: 45, name: "CHAOS", difficulty: 5, targetDistance: 850, startSpeed: 0.52, maxSpeed: 0.92, obstacleFrequency: 42, modes: ['gravity', 'dark', 'speed'], description: "Total chaos" },
    { id: 46, name: "INSANITY", difficulty: 5, targetDistance: 900, startSpeed: 0.55, maxSpeed: 0.95, obstacleFrequency: 42, modes: ['bounce', 'speed', 'zigzag'], description: "Pure madness" },
    { id: 47, name: "EXTREME", difficulty: 5, targetDistance: 950, startSpeed: 0.55, maxSpeed: 0.98, obstacleFrequency: 40, modes: ['dark', 'gravity', 'bounce'], description: "Extreme mode" },
    { id: 48, name: "HARDCORE", difficulty: 5, targetDistance: 1000, startSpeed: 0.58, maxSpeed: 1.00, obstacleFrequency: 40, modes: ['speed', 'dark', 'jet'], description: "Hardcore only" },
    { id: 49, name: "LEGEND", difficulty: 5, targetDistance: 1100, startSpeed: 0.58, maxSpeed: 1.05, obstacleFrequency: 38, modes: ['speed', 'gravity', 'dark', 'bounce'], description: "Legendary run" },
    { id: 50, name: "OMEGA OVERLORD", difficulty: 5, targetDistance: 2000, startSpeed: 0.55, maxSpeed: 1.10, obstacleFrequency: 40, modes: ['cube', 'jet', 'zigzag', 'gravity', 'speed', 'dark', 'bounce'], isBoss: true, bossName: "OMEGA OVERLORD", bossColor: 0xff0055, description: "FINAL BOSS!" }
];

// ==================== CAMPAIGN STATE ====================
const campaignState = {
    currentLevel: null,
    distanceTraveled: 0,
    levelComplete: false,
    exitPortalSpawned: false,
    levelProgress: {} // { levelId: { completed, bestScore } }
};

// Load saved progress
function loadProgress() {
    const saved = localStorage.getItem('neon_dash_campaign');
    if (saved) {
        campaignState.levelProgress = JSON.parse(saved);
    }
}

function saveProgress() {
    localStorage.setItem('neon_dash_campaign', JSON.stringify(campaignState.levelProgress));
}

function getLevelProgress(levelId) {
    return campaignState.levelProgress[levelId] || { completed: false, stars: 0, bestScore: 0 };
}

function isLevelUnlocked(levelId) {
    if (levelId === 1) return true;
    return getLevelProgress(levelId - 1).completed;
}

// ==================== CONFIG (same as main game) ====================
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
    // NEW MODE CONFIGS
    gravityMult: 0.4,        // Low gravity multiplier
    gravityJump: 0.65,       // Higher jumps in gravity mode
    speedMult: 1.5,          // Speed mode multiplier
    darkVisibility: 15,      // Fog distance in dark mode
    bounceForce: 0.35,       // Auto-bounce force
    bounceInterval: 0.8,     // Seconds between bounces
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
        shield: 0x0088ff,
        boss: 0xff0055,
        bossHP: 0xff0000
    },
    zigzagSpeedMult: 1.4,
    zigzagLateralSpeed: 0.3
};

// ==================== GAME STATE ====================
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
    modeIndex: 0,
    patternIndex: 0,
    dopamineLevel: 0,
    lastProgress: -1,
    // NEW MODE MODIFIERS
    isGravityMode: false,
    isDarkMode: false,
    isSpeedMode: false,
    isBounceMode: false,
    lastBounceTime: 0,
    // BOSS STATE
    isBossFight: false,
    bossHP: 100,
    bossMaxHP: 100,
    bossPhase: 1,
    bossAttackTimer: 0,
    bossEntity: null
};

// ==================== SEEDED RANDOM ====================
let levelSeed = 12345;
let seededRandom = mulberry32(levelSeed);

function mulberry32(a) {
    return function () {
        var t = a += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

function resetLevelSeed(levelId) {
    levelSeed = levelId * 31337 + 12345;
    seededRandom = mulberry32(levelSeed);
    state.patternIndex = 0;
}

// ==================== SCENE SETUP ====================
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colors.bg);
scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);

const camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 4, 8);

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('game-container').appendChild(renderer.domElement);

// ==================== AUDIO SYSTEM ====================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.4;
masterGain.connect(audioCtx.destination);

const Sound = {
    kick: (time) => { if (state.isDying) return; const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(150, time); osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5); gain.gain.setValueAtTime(1, time); gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5); osc.connect(gain); gain.connect(masterGain); osc.start(time); osc.stop(time + 0.5); },
    snare: (time) => { if (state.isDying) return; const noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.2, audioCtx.sampleRate); const output = noiseBuffer.getChannelData(0); for (let i = 0; i < noiseBuffer.length; i++) output[i] = Math.random() * 2 - 1; const noise = audioCtx.createBufferSource(); noise.buffer = noiseBuffer; const gain = audioCtx.createGain(); const filter = audioCtx.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = 1000; gain.gain.setValueAtTime(0.5, time); gain.gain.exponentialRampToValueAtTime(0.01, time + 0.2); noise.connect(filter); filter.connect(gain); gain.connect(masterGain); noise.start(time); },
    bass: (time, freq) => { if (state.isDying) return; const osc = audioCtx.createOscillator(); osc.type = 'sawtooth'; const gain = audioCtx.createGain(); const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; osc.frequency.setValueAtTime(freq, time); filter.frequency.setValueAtTime(800, time); filter.frequency.exponentialRampToValueAtTime(100, time + 0.2); gain.gain.setValueAtTime(0.3, time); gain.gain.exponentialRampToValueAtTime(0.01, time + 0.3); osc.connect(filter); filter.connect(gain); gain.connect(masterGain); osc.start(time); osc.stop(time + 0.3); },
    fxJump: () => { const osc = audioCtx.createOscillator(); osc.type = 'triangle'; const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(200, audioCtx.currentTime); osc.frequency.linearRampToValueAtTime(600, audioCtx.currentTime + 0.2); gain.gain.setValueAtTime(0.3, audioCtx.currentTime); gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 0.2); },
    fxSwoosh: () => { const osc = audioCtx.createOscillator(); osc.type = 'sine'; const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(800, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3); gain.gain.setValueAtTime(0.2, audioCtx.currentTime); gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 0.3); },
    fxPortal: () => { const osc = audioCtx.createOscillator(); osc.type = 'sawtooth'; const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(100, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 1.0); gain.gain.setValueAtTime(0.8, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1.0); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 1.0); },
    fxPass: () => { const osc = audioCtx.createOscillator(); osc.type = 'sine'; const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(880, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.1); gain.gain.setValueAtTime(0.3, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 0.3); },
    fxCollect: () => { const osc = audioCtx.createOscillator(); osc.type = 'sine'; const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(1200, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(2000, audioCtx.currentTime + 0.1); gain.gain.setValueAtTime(0.4, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 0.3); },
    fxShieldBreak: () => { const osc = audioCtx.createOscillator(); osc.type = 'sawtooth'; const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(800, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3); gain.gain.setValueAtTime(0.5, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 0.3); },
    fxDeath: () => { const osc = audioCtx.createOscillator(); osc.type = 'sawtooth'; const gain = audioCtx.createGain(); osc.frequency.setValueAtTime(100, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1, audioCtx.currentTime + 1.5); gain.gain.setValueAtTime(0.5, audioCtx.currentTime); gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.5); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 1.5); },
    fxVictory: () => { [0, 0.1, 0.2, 0.3].forEach((delay, i) => { setTimeout(() => { const osc = audioCtx.createOscillator(); osc.type = 'sine'; const gain = audioCtx.createGain(); osc.frequency.value = [523, 659, 784, 1047][i]; gain.gain.setValueAtTime(0.3, audioCtx.currentTime); gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3); osc.connect(gain); gain.connect(masterGain); osc.start(); osc.stop(audioCtx.currentTime + 0.3); }, delay * 1000); }); },
    // DOPAMINE SOUNDS
    fxCombo: (combo) => {
        const baseFreq = 400 + Math.min(combo * 50, 800);
        const osc = audioCtx.createOscillator(); osc.type = 'sine';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(baseFreq, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(baseFreq * 1.5, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.15);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 0.15);
    },
    fxPerfect: () => {
        [0, 0.05, 0.1].forEach((delay, i) => {
            setTimeout(() => {
                const osc = audioCtx.createOscillator(); osc.type = 'sine';
                const gain = audioCtx.createGain();
                osc.frequency.value = [1047, 1319, 1568][i];
                gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
                osc.connect(gain); gain.connect(masterGain);
                osc.start(); osc.stop(audioCtx.currentTime + 0.2);
            }, delay * 1000);
        });
    },
    fxSpeedUp: () => {
        const osc = audioCtx.createOscillator(); osc.type = 'sawtooth';
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(200, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
        osc.connect(gain); gain.connect(masterGain);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    }
};

// ==================== DOPAMINE SYSTEM ====================
const DOPAMINE_MESSAGES = {
    orb: ["NICE!", "YEAH!", "SWEET!", "GOT IT!", "BOOM!", "LET'S GO!"],
    combo: ["COMBO!", "ON FIRE!", "UNSTOPPABLE!", "GODLIKE!", "INSANE!", "LEGENDARY!"],
    milestone: ["25% DONE!", "HALFWAY!", "75% THERE!", "ALMOST!"],
    speed: ["SPEEDING UP!", "FASTER!", "TURBO MODE!", "HYPERSPEED!"]
};

function triggerDopamine(type, value = 0) {
    state.dopamineLevel = Math.min(state.dopamineLevel + 1, 10);
    state.cameraShake = Math.min(state.cameraShake + 0.2, 1.0);
    state.beatPulse = 1.0;

    switch (type) {
        case 'orb':
            const orbMsg = DOPAMINE_MESSAGES.orb[Math.floor(Math.random() * DOPAMINE_MESSAGES.orb.length)];
            showGateEffect(orbMsg, "#ffdd00");
            spawnDopamineParticles(playerGroup.position, 0xffdd00);
            break;
        case 'combo':
            if (value >= 3) {
                Sound.fxCombo(value);
                const comboIdx = Math.min(Math.floor(value / 5), DOPAMINE_MESSAGES.combo.length - 1);
                showGateEffect(DOPAMINE_MESSAGES.combo[comboIdx] + " x" + value, getComboColor(value));
                spawnDopamineParticles(playerGroup.position, getComboColorHex(value));
            }
            break;
        case 'gate':
            Sound.fxPerfect();
            showGateEffect("PERFECT!", "#00ff00");
            spawnDopamineParticles(playerGroup.position, 0x00ff00);
            break;
        case 'finish':
            Sound.fxPerfect();
            spawnDopamineParticles(playerGroup.position, 0x00ff00);
            spawnDopamineParticles(playerGroup.position, 0xffdd00);
            break;
        case 'speed':
            Sound.fxSpeedUp();
            showHype("SPEED UP!", "HOLD ON TIGHT!");
            break;
    }
}

function getComboColor(combo) {
    if (combo >= 20) return "#ffdd00";
    if (combo >= 10) return "#ff00ff";
    if (combo >= 5) return "#00ffff";
    return "#00ff00";
}

function getComboColorHex(combo) {
    if (combo >= 20) return 0xffdd00;
    if (combo >= 10) return 0xff00ff;
    if (combo >= 5) return 0x00ffff;
    return 0x00ff00;
}

// Pre-created geometry for dopamine particles
const dopamineGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
const dopamineMaterials = {
    0xffdd00: new THREE.MeshBasicMaterial({ color: 0xffdd00 }),
    0x00ff00: new THREE.MeshBasicMaterial({ color: 0x00ff00 }),
    0x00ffff: new THREE.MeshBasicMaterial({ color: 0x00ffff }),
    0xff00ff: new THREE.MeshBasicMaterial({ color: 0xff00ff }),
    0x0088ff: new THREE.MeshBasicMaterial({ color: 0x0088ff })
};

function spawnDopamineParticles(pos, color) {
    // Limit total particles to avoid lag
    if (explosionParts.length > 100) return;

    const count = 8; // Reduced from 15
    const mat = dopamineMaterials[color] || new THREE.MeshBasicMaterial({ color: color });

    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(dopamineGeo, mat);
        mesh.position.copy(pos);

        const angle = (i / count) * Math.PI * 2;
        const speed = 0.3 + Math.random() * 0.2;
        const vel = new THREE.Vector3(
            Math.cos(angle) * speed,
            Math.random() * 0.5 + 0.2,
            Math.sin(angle) * speed * 0.5
        );

        scene.add(mesh);
        explosionParts.push({ mesh, vel, life: 0.6 }); // Shorter life
    }
}

// ==================== ASSET CREATION (same as main game) ====================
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
    mesh.userData.animate = () => { mesh.rotation.y += 0.05; mesh.rotation.x += 0.02; };
    return mesh;
}

function createNeonShieldItem() {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshBasicMaterial({ color: CONFIG.colors.shield, wireframe: true, transparent: true, opacity: 0.8 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.isShieldItem = true;
    mesh.userData.hitbox = { w: 1, h: 1, d: 1 };
    mesh.userData.animate = () => { mesh.rotation.y -= 0.05; mesh.scale.setScalar(1 + Math.sin(Date.now() * 0.005) * 0.1); };
    return mesh;
}

function createNeonShip() {
    const group = new THREE.Group();
    const bodyGeo = new THREE.ConeGeometry(0.4, 2, 4);
    const bodyMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, wireframe: false });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    body.rotation.y = Math.PI / 4;
    group.add(body);
    const cockpitGeo = new THREE.BoxGeometry(0.3, 0.3, 0.6);
    const cockpitMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
    const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
    cockpit.position.set(0, 0.2, -0.2);
    group.add(cockpit);
    const wingGeo = new THREE.BufferGeometry();
    const wingVertices = new Float32Array([0, 0, 0.5, 1.2, 0, 1.0, 0, 0, -0.5, 0, 0, 0.5, -1.2, 0, 1.0, 0, 0, -0.5]);
    wingGeo.setAttribute('position', new THREE.BufferAttribute(wingVertices, 3));
    const wingMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, side: THREE.DoubleSide, wireframe: true });
    const wings = new THREE.Mesh(wingGeo, wingMat);
    group.add(wings);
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
    group.userData.hitbox = { w: 1.0, h: 0.5, d: 1.5 };
    return group;
}

function createNeonRing(radius, yPos) {
    const group = new THREE.Group();
    const geometry = new THREE.TorusGeometry(radius, 0.3, 16, 50);
    const material = new THREE.MeshBasicMaterial({ color: CONFIG.colors.ring });
    const ring = new THREE.Mesh(geometry, material);
    group.add(ring);
    const innerGeo = new THREE.TorusGeometry(radius - 0.5, 0.1, 8, 30);
    const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, wireframe: true });
    const innerRing = new THREE.Mesh(innerGeo, innerMat);
    group.add(innerRing);
    const pGeo = new THREE.BufferGeometry();
    const pCount = 12;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) { const angle = (i / pCount) * Math.PI * 2; pPos[i * 3] = Math.cos(angle) * radius; pPos[i * 3 + 1] = Math.sin(angle) * radius; pPos[i * 3 + 2] = 0; }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: CONFIG.colors.ring, size: 0.4 });
    const particles = new THREE.Points(pGeo, pMat);
    group.add(particles);
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -radius, 0), new THREE.Vector3(0, -yPos, 0)]);
    const lineMat = new THREE.LineBasicMaterial({ color: CONFIG.colors.ring, transparent: true, opacity: 0.3 });
    const tether = new THREE.Line(lineGeo, lineMat);
    group.add(tether);
    group.userData.isGate = true;
    group.userData.innerRadius = radius - 0.5;
    group.userData.passed = false;
    group.userData.animate = () => { innerRing.rotation.z -= 0.05; particles.rotation.z += 0.02; ring.scale.setScalar(1 + Math.sin(Date.now() * 0.005) * 0.05); };
    return group;
}

function createPortal(targetMode) {
    const group = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(4, 0.2, 16, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.portal });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);
    const swirlGeo = new THREE.CircleGeometry(3.8, 32);
    const swirlMat = new THREE.MeshBasicMaterial({ color: targetMode === 'jet' ? 0x00ffff : 0xff00ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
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
    const animatePortal = () => { if (!group.parent) return; ring.rotation.z -= 0.05; swirl.rotation.z += 0.1; requestAnimationFrame(animatePortal); };
    animatePortal();
    return group;
}

function createExitPortal() {
    const group = new THREE.Group();

    // Outer ring - Gold
    const ringGeo = new THREE.TorusGeometry(4, 0.3, 16, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffdd00 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);

    // Second ring - Green
    const ring2Geo = new THREE.TorusGeometry(3.5, 0.2, 16, 32);
    const ring2Mat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    group.add(ring2);

    // Swirl center - Green glow
    const swirlGeo = new THREE.CircleGeometry(3.2, 32);
    const swirlMat = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    const swirl = new THREE.Mesh(swirlGeo, swirlMat);
    group.add(swirl);

    // Particles
    const pGeo = new THREE.BufferGeometry();
    const pCount = 30;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount * 3; i++) pPos[i] = (Math.random() - 0.5) * 8;
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xffdd00, size: 0.3 });
    const particles = new THREE.Points(pGeo, pMat);
    group.add(particles);

    group.userData.isExitPortal = true;

    const animatePortal = () => {
        if (!group.parent) return;
        ring.rotation.z -= 0.03;
        ring2.rotation.z += 0.05;
        swirl.rotation.z += 0.08;
        particles.rotation.z -= 0.02;
        ring.scale.setScalar(1 + Math.sin(Date.now() * 0.003) * 0.05);
        requestAnimationFrame(animatePortal);
    };
    animatePortal();

    return group;
}

// ==================== BOSS SYSTEM ====================
let bossGroup = null;
let bossHPBar = null;

function createBoss(bossName, bossColor) {
    const group = new THREE.Group();

    // Main boss body - rotating octahedron
    const bodyGeo = new THREE.OctahedronGeometry(3, 0);
    const bodyMat = new THREE.MeshBasicMaterial({ color: bossColor, wireframe: true });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);

    // Inner core
    const coreGeo = new THREE.IcosahedronGeometry(1.5, 0);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    // Outer rings
    for (let i = 0; i < 3; i++) {
        const ringGeo = new THREE.TorusGeometry(4 + i, 0.15, 8, 32);
        const ringMat = new THREE.MeshBasicMaterial({ color: bossColor, transparent: true, opacity: 0.6 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2 + i * 0.5;
        ring.userData.ringIndex = i;
        group.add(ring);
    }

    // Eye/weak point
    const eyeGeo = new THREE.SphereGeometry(0.8, 16, 16);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.z = 2;
    group.add(eye);

    group.userData.isBoss = true;
    group.userData.bossName = bossName;
    group.userData.bossColor = bossColor;
    group.userData.body = body;
    group.userData.core = core;
    group.userData.eye = eye;

    return group;
}

function createBossHPBar() {
    const container = document.createElement('div');
    container.id = 'boss-hp-container';
    container.style.cssText = `
        position: fixed;
        top: 80px;
        left: 50%;
        transform: translateX(-50%);
        width: 400px;
        z-index: 200;
        display: none;
        font-family: 'Orbitron', sans-serif;
    `;

    container.innerHTML = `
        <div id="boss-name" style="color: #ff0055; text-align: center; font-size: 20px; text-shadow: 0 0 10px #ff0055; margin-bottom: 5px;">BOSS NAME</div>
        <div style="background: rgba(0,0,0,0.8); border: 2px solid #ff0055; border-radius: 10px; padding: 3px;">
            <div id="boss-hp-fill" style="height: 20px; background: linear-gradient(90deg, #ff0000, #ff6600); border-radius: 8px; width: 100%; transition: width 0.3s;"></div>
        </div>
        <div id="boss-phase" style="color: #fff; text-align: center; font-size: 12px; margin-top: 5px;">PHASE 1</div>
    `;

    document.body.appendChild(container);
    return container;
}

function spawnBoss(level) {
    if (!level.isBoss) return;

    state.isBossFight = true;
    state.bossHP = 100;
    state.bossMaxHP = 100;
    state.bossPhase = 1;

    // Create boss entity
    bossGroup = createBoss(level.bossName || "BOSS", level.bossColor || 0xff0055);
    bossGroup.position.set(0, 5, playerGroup.position.z - 50);
    scene.add(bossGroup);
    state.bossEntity = bossGroup;

    // Create HP bar if not exists
    if (!bossHPBar) {
        bossHPBar = createBossHPBar();
    }

    // Show boss name and HP
    document.getElementById('boss-name').innerText = level.bossName || "BOSS";
    document.getElementById('boss-hp-container').style.display = 'block';

    // Boss warning animation
    const warning = document.getElementById('boss-warning');
    warning.style.display = 'block';
    warning.innerText = `⚠️ ${level.bossName || "BOSS"} ⚠️`;
    setTimeout(() => { warning.style.display = 'none'; }, 3000);

    // Play boss music (faster tempo)
    Sound.fxVictory();
}

function updateBoss() {
    if (!state.isBossFight || !bossGroup) return;

    // Boss follows player on X axis
    bossGroup.position.x += (playerGroup.position.x - bossGroup.position.x) * 0.02;

    // Boss stays ahead of player
    const targetZ = playerGroup.position.z - 40;
    bossGroup.position.z += (targetZ - bossGroup.position.z) * 0.05;

    // Boss Y oscillation
    bossGroup.position.y = 5 + Math.sin(Date.now() * 0.002) * 1.5;

    // Rotate boss parts
    bossGroup.userData.body.rotation.x += 0.02;
    bossGroup.userData.body.rotation.y += 0.01;
    bossGroup.userData.core.rotation.y -= 0.03;

    // Rotate rings
    bossGroup.children.forEach(child => {
        if (child.userData.ringIndex !== undefined) {
            child.rotation.z += 0.02 * (child.userData.ringIndex + 1);
        }
    });

    // Update HP based on progress
    const progress = campaignState.distanceTraveled / campaignState.currentLevel.targetDistance;
    state.bossHP = Math.max(0, 100 - progress * 100);

    // Update HP bar
    document.getElementById('boss-hp-fill').style.width = state.bossHP + '%';

    // Phase changes
    if (state.bossHP < 66 && state.bossPhase === 1) {
        state.bossPhase = 2;
        document.getElementById('boss-phase').innerText = 'PHASE 2 - ENRAGED';
        bossGroup.userData.body.material.color.setHex(0xff6600);
        showHype("PHASE 2!", "BOSS ENRAGED!");
        Sound.fxSpeedUp();
    }
    if (state.bossHP < 33 && state.bossPhase === 2) {
        state.bossPhase = 3;
        document.getElementById('boss-phase').innerText = 'PHASE 3 - DESPERATE';
        bossGroup.userData.body.material.color.setHex(0xff0000);
        showHype("PHASE 3!", "FINISH HIM!");
        Sound.fxSpeedUp();
    }

    // Boss pulse effect based on phase
    const pulseSpeed = 0.003 + state.bossPhase * 0.002;
    const pulseScale = 1 + Math.sin(Date.now() * pulseSpeed) * 0.1 * state.bossPhase;
    bossGroup.userData.body.scale.setScalar(pulseScale);
}

function removeBoss() {
    if (bossGroup) {
        scene.remove(bossGroup);
        bossGroup = null;
    }
    if (bossHPBar) {
        bossHPBar.style.display = 'none';
    }
    state.isBossFight = false;
    state.bossEntity = null;
}

// ==================== PLAYER SETUP ====================
const playerGroup = new THREE.Group();
const cubeMesh = createNeonBox(1, 1, 1, CONFIG.colors.player);
const jetMesh = createNeonShip();
jetMesh.visible = false;
const shieldGeo = new THREE.SphereGeometry(1.2, 16, 16);
const shieldMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.shield, transparent: true, opacity: 0.3, wireframe: true });
const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
shieldMesh.visible = false;
playerGroup.add(cubeMesh);
playerGroup.add(jetMesh);
playerGroup.add(shieldMesh);
playerGroup.position.y = 0.5;
scene.add(playerGroup);

// ==================== PARTICLES & EFFECTS ====================
const particles = [];
const particleGeo = new THREE.BoxGeometry(0.1, 0.1, 0.5);
const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });

function spawnSpeedParticles() {
    if (particles.length < 50) {
        const p = new THREE.Mesh(particleGeo, particleMat);
        p.position.set((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 20 + 5, playerGroup.position.z - 60 - Math.random() * 40);
        scene.add(p);
        particles.push(p);
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.position.z += state.speed * 0.5 * state.timeScale;
        if (p.position.z > playerGroup.position.z + 10) { scene.remove(p); particles.splice(i, 1); }
    }
    spawnSpeedParticles();
}

const trailParts = [];
// Pre-create trail geometries and materials to avoid garbage collection
const trailGeoCube = new THREE.BoxGeometry(1, 1, 0.1);
const trailGeoJet = new THREE.BoxGeometry(0.5, 0.5, 0.1);
const trailMatTemplate = new THREE.MeshBasicMaterial({ color: CONFIG.colors.trail, transparent: true, opacity: 0.4 });

let trailSpawnCounter = 0;
function spawnTrail() {
    if (state.gameMode === 'cube' && !state.isPlaying && !state.isDying) return;
    const mesh = state.gameMode === 'cube' ? cubeMesh : jetMesh;
    if (!mesh.visible) return;

    // Throttle trail spawning
    trailSpawnCounter++;
    if (trailSpawnCounter % 2 !== 0) return;

    // Limit trail count
    if (trailParts.length >= 30) return;

    const geo = state.gameMode === 'cube' ? trailGeoCube : trailGeoJet;
    const mat = trailMatTemplate.clone();
    const t = new THREE.Mesh(geo, mat);
    t.position.copy(playerGroup.position);
    if (state.gameMode === 'jet') t.rotation.z = jetMesh.rotation.z;
    scene.add(t);
    trailParts.push({ mesh: t, life: 1.0 });
}

function updateTrail() {
    for (let i = trailParts.length - 1; i >= 0; i--) {
        const t = trailParts[i];
        t.life -= 0.08 * state.timeScale;
        t.mesh.material.opacity = t.life * 0.4;
        t.mesh.scale.multiplyScalar(0.92);
        if (t.life <= 0) {
            scene.remove(t.mesh);
            t.mesh.material.dispose();
            trailParts.splice(i, 1);
        }
    }
    if (state.isPlaying) spawnTrail();
}

const explosionParts = [];
function explodePlayer() {
    const count = 50;
    const geo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const mat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, wireframe: true });
    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(playerGroup.position);
        mesh.position.x += (Math.random() - 0.5) * 0.5;
        mesh.position.y += (Math.random() - 0.5) * 0.5;
        mesh.position.z += (Math.random() - 0.5) * 0.5;
        const vel = new THREE.Vector3((Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5);
        scene.add(mesh);
        explosionParts.push({ mesh, vel, life: 1.5 });
    }
    playerGroup.visible = false;
    const ringGeo = new THREE.RingGeometry(0.5, 0.6, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.player, side: THREE.DoubleSide, transparent: true });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(playerGroup.position);
    ring.lookAt(playerGroup.position.x, playerGroup.position.y, playerGroup.position.z + 1);
    scene.add(ring);
    const expandRing = () => { ring.scale.multiplyScalar(1.1); ring.material.opacity -= 0.05; if (ring.material.opacity > 0) requestAnimationFrame(expandRing); else scene.remove(ring); };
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
        const vel = new THREE.Vector3(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, (Math.random() - 0.5) * 0.5);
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
        if (p.life <= 0) { scene.remove(p.mesh); explosionParts.splice(i, 1); }
    }
}

// ==================== ENVIRONMENT ====================
const gridGeo = new THREE.PlaneGeometry(200, 400, 40, 80);
const gridMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.ground, wireframe: true, transparent: true, opacity: 0.4 });
const floor = new THREE.Mesh(gridGeo, gridMat);
floor.rotation.x = -Math.PI / 2;
floor.position.z = -100;
scene.add(floor);

// ==================== POST PROCESSING ====================
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.strength = 3.0; bloomPass.radius = 0.8;
const rgbShiftPass = new ShaderPass(RGBShiftShader);
rgbShiftPass.uniforms['amount'].value = 0.002;
const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);
composer.addPass(rgbShiftPass);

// ==================== SPEED LINES ====================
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
    speedLineMat.opacity = Math.min((state.speed - CONFIG.startSpeed) * 2, 0.8);
    for (let i = 2; i < positions.length; i += 3) {
        positions[i] += speed;
        if (positions[i] > playerGroup.position.z + 10) {
            positions[i] = playerGroup.position.z - 100;
            positions[i - 2] = (Math.random() - 0.5) * 50;
            positions[i - 1] = (Math.random() - 0.5) * 30;
        }
    }
    speedLines.geometry.attributes.position.needsUpdate = true;
}

// ==================== HYPE TEXT SYSTEM ====================
const hypeContainer = document.createElement('div');
hypeContainer.id = 'hype-container';
hypeContainer.innerHTML = `<div id="hype-main" class="hype-text"></div><div id="hype-sub" class="hype-sub"></div>`;
hypeContainer.style.cssText = 'position:absolute;top:30%;left:50%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;z-index:100;width:100%;';
document.body.appendChild(hypeContainer);

const gateMsgContainer = document.createElement('div');
gateMsgContainer.id = 'gate-msg-container';
gateMsgContainer.style.cssText = 'position:absolute;top:20%;right:10%;text-align:right;pointer-events:none;z-index:99;';
document.body.appendChild(gateMsgContainer);

// Inject hype styles
const hypeStyle = document.createElement('style');
hypeStyle.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@900&display=swap');
    .hype-text { font-family: 'Orbitron', sans-serif; font-size: 80px; color: #fff; text-transform: uppercase; text-shadow: 0 0 20px #00ffff, 0 0 40px #00ffff; opacity: 0; transform: scale(0.5); }
    .hype-sub { font-family: 'Orbitron', sans-serif; font-size: 40px; color: #ff0055; text-shadow: 0 0 10px #ff0055; opacity: 0; margin-top: 10px; }
    .animate-hype { animation: hypePop 2s forwards; }
    .gate-msg { font-family: 'Orbitron', sans-serif; font-size: 36px; font-weight: bold; margin-bottom: 10px; opacity: 0; transform: translateX(100px); animation: slideIn 1s forwards; }
    @keyframes hypePop { 0% { opacity: 0; transform: scale(0.5) translateY(50px); } 10% { opacity: 1; transform: scale(1.2) translateY(0); } 20% { transform: scale(1); } 80% { opacity: 1; transform: scale(1); filter: blur(0px); } 100% { opacity: 0; transform: scale(1.5); filter: blur(10px); } }
    @keyframes slideIn { 0% { opacity: 0; transform: translateX(100px) skewX(-20deg); } 20% { opacity: 1; transform: translateX(0) skewX(-20deg); } 80% { opacity: 1; transform: translateX(0) skewX(-20deg); } 100% { opacity: 0; transform: translateX(-50px) skewX(-20deg); } }
`;
document.head.appendChild(hypeStyle);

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

// ==================== INPUT ====================
document.addEventListener('keydown', (e) => {
    if (!state.isPlaying && (e.code === 'Space' || e.code === 'Enter')) return;
    if (!state.isPlaying) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (state.gameMode === 'cube') jump();
        else state.isThrusting = true;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') changeLane(-1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') changeLane(1);
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') state.isThrusting = false;
});

// ===== SIMPLE MOBILE TOUCH CONTROLS =====
let touchStartX = 0;
let touchStartY = 0;
let touchStartTime = 0;

document.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
    touchStartTime = Date.now();

    if (state.isPlaying && state.gameMode === 'jet') {
        state.isThrusting = true;
    }

    try { if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); } catch (err) { }
}, { passive: true });

document.addEventListener('touchmove', (e) => {
    if (!state.isPlaying) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
        changeLane(deltaX > 0 ? 1 : -1);
        touchStartX = touch.clientX;
    }
}, { passive: true });

document.addEventListener('touchend', (e) => {
    state.isThrusting = false;

    if (!state.isPlaying) return;

    const duration = Date.now() - touchStartTime;
    const endX = e.changedTouches[0]?.clientX || touchStartX;
    const endY = e.changedTouches[0]?.clientY || touchStartY;
    const deltaX = Math.abs(endX - touchStartX);
    const deltaY = Math.abs(endY - touchStartY);

    // Quick tap = jump
    if (duration < 200 && deltaX < 20 && deltaY < 20) {
        if (state.gameMode === 'cube' || state.gameMode === 'zigzag' || state.gameMode === 'gravity' || state.gameMode === 'bounce') {
            jump();
        }
    }
}, { passive: true });

function changeLane(dir) {
    if (state.isDying) return;
    const newLane = state.currentLane + dir;
    if (newLane >= -1 && newLane <= 1) {
        state.currentLane = newLane;
        state.targetX = state.currentLane * CONFIG.laneWidth;
        const mesh = state.gameMode === 'cube' ? cubeMesh : jetMesh;
        mesh.rotation.z = -dir * 0.4;
        setTimeout(() => { if (state.gameMode === 'cube') mesh.rotation.z = 0; }, 300);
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
        Sound.fxJump();
    }
}


// ==================== PATTERNS ====================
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
        obs = createNeonSpike(CONFIG.colors.obstacle);
        obs.position.set(x * CONFIG.laneWidth, y + 0.5, z);
    } else if (type === 'portal') {
        obs = createPortal(size);
        obs.position.set(0, 3, z);
    } else if (type === 'exit_portal') {
        obs = createExitPortal();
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
    // Pattern 1: Central spikes with good spacing (jump all)
    (z) => { addObs(0, 0, z, 'spike'); addObs(0, 0, z - 8, 'spike'); addObs(0, 0, z - 16, 'spike'); },
    // Pattern 2: Side blocks with room to dodge
    (z) => { addObs(-1, 0, z, 'block'); addObs(1, 0, z - 15, 'block'); },
    // Pattern 3: Alternating sides with good spacing
    (z) => { addObs(-1, 0, z, 'box'); addObs(1, 0, z - 12, 'box'); addObs(0, 0, z - 24, 'spike'); },
    // Pattern 4: Two sides blocked, center clear
    (z) => { addObs(-1, 0, z, 'box'); addObs(1, 0, z, 'box'); addObs(0, 0, z - 15, 'spike'); },
    // Pattern 5: Orb reward path
    (z) => { addObs(0, 0, z, 'orb'); addObs(-1, 0, z - 10, 'spike'); addObs(1, 0, z - 10, 'spike'); }
];

const JET_PATTERNS = [
    // Pattern 1: Gates moving left to right - WIDE SPACING
    (z) => { addObs(-1, 4, z, 'gate'); addObs(0, 4, z - 70, 'gate'); addObs(1, 4, z - 140, 'gate'); },
    // Pattern 2: Center then sides with height change
    (z) => { addObs(0, 4, z, 'gate'); addObs(-1, 3, z - 80, 'gate'); addObs(1, 5, z - 160, 'gate'); },
    // Pattern 3: Right side focus
    (z) => { addObs(1, 4, z, 'gate'); addObs(0, 4, z - 75, 'gate'); },
    // Pattern 4: Left side focus  
    (z) => { addObs(-1, 4, z, 'gate'); addObs(0, 4, z - 75, 'gate'); },
    // Pattern 5: Zigzag pattern - left, center, right
    (z) => { addObs(-1, 4, z, 'gate'); addObs(0, 4, z - 80, 'gate'); addObs(1, 4, z - 160, 'gate'); },
    // Pattern 6: Single gate with orb bonus
    (z) => { addObs(0, 3, z, 'orb'); addObs(0, 5, z - 30, 'orb'); addObs(0, 4, z - 70, 'gate'); },
    // Pattern 7: Easy breather - single gate
    (z) => { addObs(0, 4, z, 'gate'); },
    // Pattern 8: Two gates same height, different sides
    (z) => { addObs(-1, 4, z, 'gate'); addObs(1, 4, z - 80, 'gate'); }
];

// Track last positions for fair spawning
let lastSafeLane = 0;
let lastGateHeight = 4;

function spawnPattern() {
    const level = campaignState.currentLevel;
    if (!level) return;

    const z = playerGroup.position.z - 80;
    const interval = level.obstacleFrequency;
    const distanceProgress = campaignState.distanceTraveled / level.targetDistance;

    // Spawn EXIT PORTAL at 90% progress
    if (distanceProgress >= 0.90 && !campaignState.exitPortalSpawned && !state.portalSpawned) {
        campaignState.exitPortalSpawned = true;
        addObs(0, 0, z, 'exit_portal', 'finish');
        showHype("FINISH LINE", "ENTER THE PORTAL!");
        triggerDopamine('finish');
        state.lastPatternZ = z;
        return;
    }

    // Handle mode switching for levels with multiple modes
    if (level.modes.length > 1 && !state.portalSpawned && !campaignState.exitPortalSpawned) {
        const modeChangePoints = level.modes.length > 2 ? [0.33, 0.66] : [0.5];

        for (let i = 0; i < modeChangePoints.length; i++) {
            if (distanceProgress > modeChangePoints[i] && state.modeIndex <= i) {
                const nextMode = level.modes[(state.modeIndex + 1) % level.modes.length];
                if (nextMode !== state.gameMode) {
                    state.nextGameMode = nextMode;
                    state.portalSpawned = true;
                    addObs(0, 0, z, 'portal', nextMode);
                    state.lastPatternZ = z;
                    return;
                }
            }
        }
    }

    // Don't spawn obstacles after exit portal
    if (campaignState.exitPortalSpawned) return;

    // Use SEEDED random for consistent level patterns
    if (!state.portalSpawned && state.lastPatternZ - z > interval) {
        state.patternIndex++;

        if (state.gameMode === 'zigzag') {
            // FAIR Zigzag: Safe lane must be adjacent to last safe lane (no impossible jumps)
            let possibleLanes;
            if (lastSafeLane === -1) possibleLanes = [-1, 0]; // Can go to -1 or 0
            else if (lastSafeLane === 1) possibleLanes = [0, 1]; // Can go to 0 or 1
            else possibleLanes = [-1, 0, 1]; // From center, can go anywhere

            const safeLane = possibleLanes[Math.floor(seededRandom() * possibleLanes.length)];
            lastSafeLane = safeLane;

            [-1, 0, 1].forEach(lane => { if (lane !== safeLane) addObs(lane, 0, z, 'spike'); });
        } else {
            const patterns = state.gameMode === 'jet' ? JET_PATTERNS : CUBE_PATTERNS;
            // Use seeded random for pattern selection
            const patternIdx = Math.floor(seededRandom() * patterns.length);
            const patternFunc = patterns[patternIdx];
            patternFunc(z);

            // Shield spawn also uses seeded random
            if (!state.hasShield && seededRandom() < 0.02) {
                const lane = Math.floor(seededRandom() * 3) - 1;
                const y = state.gameMode === 'jet' ? 4 : 0;
                addObs(lane, y, z + 15, 'shield_item');
            }

            // Add orbs for dopamine at certain intervals
            if (state.patternIndex % 5 === 0) {
                const orbLane = Math.floor(seededRandom() * 3) - 1;
                const orbY = state.gameMode === 'jet' ? 4 : 0;
                addObs(orbLane, orbY, z + 20, 'orb');
            }
        }
        state.lastPatternZ = z;
    }
}

function switchGameMode(mode) {
    state.gameMode = mode;
    state.invincibleUntil = Date.now() + 2000;
    state.portalSpawned = false;
    state.nextGameMode = null;
    state.modeIndex++;
    Sound.fxPortal();
    state.cameraShake = 1.0;

    // Reset mode modifiers
    state.isGravityMode = false;
    state.isDarkMode = false;
    state.isSpeedMode = false;
    state.isBounceMode = false;

    // Clear nearby obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        if (o.position.z < playerGroup.position.z && o.position.z > playerGroup.position.z - 80) {
            scene.remove(o); obstacles.splice(i, 1);
        }
    }

    if (mode === 'jet') {
        showHype("JET MODE", "FLY THROUGH RINGS");
        cubeMesh.visible = false;
        jetMesh.visible = true;
        playerGroup.position.y = 4;
        state.verticalVelocity = 0;
        state.currentLane = 0;
        state.targetX = 0;
        scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);
    } else if (mode === 'zigzag') {
        showHype("ZIGZAG ZONE", "QUICK REFLEXES");
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = 0;
        state.currentLane = 0;
        state.targetX = 0;
        scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);
    } else if (mode === 'gravity') {
        showHype("LOW GRAVITY", "FLOAT HIGHER");
        state.isGravityMode = true;
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = 0;
        scene.fog = new THREE.FogExp2(0x110033, 0.012); // Purple fog
        scene.background = new THREE.Color(0x110033);
    } else if (mode === 'dark') {
        showHype("DARKNESS", "TRUST YOUR INSTINCTS");
        state.isDarkMode = true;
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = 0;
        scene.fog = new THREE.FogExp2(0x000000, 0.08); // Very dense fog
        scene.background = new THREE.Color(0x000000);
    } else if (mode === 'speed') {
        showHype("TURBO MODE", "HOLD ON TIGHT");
        state.isSpeedMode = true;
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = 0;
        scene.fog = new THREE.FogExp2(0x001133, 0.010); // Blue fog
        scene.background = new THREE.Color(0x001133);
    } else if (mode === 'bounce') {
        showHype("BOUNCE MODE", "AUTO JUMPING");
        state.isBounceMode = true;
        state.lastBounceTime = Date.now();
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = CONFIG.bounceForce;
        scene.fog = new THREE.FogExp2(0x003300, 0.012); // Green fog
        scene.background = new THREE.Color(0x001100);
    } else {
        // Cube mode (default)
        showHype("CUBE MODE", "DODGE OBSTACLES");
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.y = 0.5;
        state.verticalVelocity = 0;
        scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);
        scene.background = new THREE.Color(CONFIG.colors.bg);
    }

    state.lastPatternZ = playerGroup.position.z - 80;
}

// ==================== PHYSICS ====================
function updatePhysics() {
    if (state.isDying) return;
    const level = campaignState.currentLevel;
    if (!level) return;

    if (state.speed < level.maxSpeed) state.speed += CONFIG.acceleration;

    let currentSpeed = state.speed;
    if (state.gameMode === 'jet') currentSpeed *= CONFIG.jetSpeedMult;
    else if (state.gameMode === 'zigzag') currentSpeed *= CONFIG.zigzagSpeedMult;

    // Apply speed mode multiplier
    if (state.isSpeedMode) currentSpeed *= CONFIG.speedMult;

    playerGroup.position.z -= currentSpeed;
    campaignState.distanceTraveled += currentSpeed;

    // Update boss if in boss fight
    if (state.isBossFight) updateBoss();

    // Update HUD (throttled to reduce DOM writes)
    const progress = Math.min((campaignState.distanceTraveled / level.targetDistance) * 100, 100);
    const currentProgress = Math.floor(progress);
    if (currentProgress !== state.lastProgress) {
        state.lastProgress = currentProgress;
        document.getElementById('distance-fill').style.width = currentProgress + '%';
        document.getElementById('distance-text').innerText = currentProgress + '%';
    }

    // Milestone celebrations
    const prevProgress = Math.min(((campaignState.distanceTraveled - currentSpeed) / level.targetDistance) * 100, 100);
    if (prevProgress < 25 && progress >= 25) { showHype("25%", "QUARTER WAY!"); Sound.fxPerfect(); spawnDopamineParticles(playerGroup.position, 0x00ffff); }
    if (prevProgress < 50 && progress >= 50) { showHype("50%", "HALFWAY THERE!"); Sound.fxPerfect(); spawnDopamineParticles(playerGroup.position, 0xff00ff); }
    if (prevProgress < 75 && progress >= 75) { showHype("75%", "ALMOST THERE!"); Sound.fxPerfect(); spawnDopamineParticles(playerGroup.position, 0xffdd00); }

    // Level is completed when entering exit portal (handled in collision)

    let latSpeed = 0.1;
    if (state.gameMode === 'zigzag') latSpeed = CONFIG.zigzagLateralSpeed;
    playerGroup.position.x += (state.targetX - playerGroup.position.x) * latSpeed;

    const isInvincible = Date.now() < state.invincibleUntil;

    if (state.gameMode === 'cube') {
        playerGroup.position.y += state.verticalVelocity;

        // Apply gravity (reduced in gravity mode)
        let gravityForce = CONFIG.cubeGravity;
        if (state.isGravityMode) gravityForce *= CONFIG.gravityMult;
        state.verticalVelocity -= gravityForce;

        // Handle bounce mode
        if (state.isBounceMode && playerGroup.position.y <= 0.5 && state.verticalVelocity < 0) {
            state.verticalVelocity = CONFIG.bounceForce;
            Sound.fxJump();
        }

        if (playerGroup.position.y <= 0.5) {
            if (state.isJumping && !state.isBounceMode) { cubeMesh.scale.set(1.3, 0.7, 1.3); setTimeout(() => cubeMesh.scale.set(1, 1, 1), 100); }
            playerGroup.position.y = 0.5;
            if (!state.isBounceMode) {
                state.verticalVelocity = 0;
                state.isJumping = false;
            }
        }
    } else if (state.gameMode === 'jet') {
        if (state.isThrusting) state.verticalVelocity += CONFIG.jetThrust;
        else state.verticalVelocity -= CONFIG.jetGravity;
        if (state.verticalVelocity > CONFIG.jetMaxUpSpeed) state.verticalVelocity = CONFIG.jetMaxUpSpeed;
        if (state.verticalVelocity < CONFIG.jetMaxDownSpeed) state.verticalVelocity = CONFIG.jetMaxDownSpeed;
        playerGroup.position.y += state.verticalVelocity;
        const targetRotZ = (state.targetX - playerGroup.position.x) * -0.1;
        jetMesh.rotation.z += (targetRotZ - jetMesh.rotation.z) * 0.1;
        const targetRotX = state.verticalVelocity * 2.0;
        jetMesh.rotation.x += (targetRotX - jetMesh.rotation.x) * 0.1;
        if (playerGroup.position.y < CONFIG.jetFloor) { playerGroup.position.y = CONFIG.jetFloor; state.verticalVelocity = 0; }
        if (playerGroup.position.y > CONFIG.jetCeiling) { playerGroup.position.y = CONFIG.jetCeiling; state.verticalVelocity = 0; }
    } else if (state.gameMode === 'zigzag') {
        playerGroup.position.y = 0.5;
        cubeMesh.rotation.z = (playerGroup.position.x - state.targetX) * 0.5;
        cubeMesh.rotation.y += 0.1;
    } else if (state.gameMode === 'gravity' || state.gameMode === 'dark' || state.gameMode === 'speed' || state.gameMode === 'bounce') {
        // These modes use cube-like physics but may have modifiers already applied
        playerGroup.position.y += state.verticalVelocity;
        let gravityForce = CONFIG.cubeGravity;
        if (state.isGravityMode) gravityForce *= CONFIG.gravityMult;
        state.verticalVelocity -= gravityForce;

        if (state.isBounceMode && playerGroup.position.y <= 0.5 && state.verticalVelocity < 0) {
            state.verticalVelocity = CONFIG.bounceForce;
            Sound.fxJump();
        }

        if (playerGroup.position.y <= 0.5) {
            playerGroup.position.y = 0.5;
            if (!state.isBounceMode) {
                state.verticalVelocity = 0;
                state.isJumping = false;
            }
        }
    }

    shieldMesh.visible = state.hasShield;
    if (state.hasShield) shieldMesh.rotation.y += 0.05;

    // Collision
    if (!isInvincible) {
        for (const obs of obstacles) {
            const dx = Math.abs(playerGroup.position.x - obs.position.x);
            const dz = Math.abs(playerGroup.position.z - obs.position.z);
            const dy = Math.abs(playerGroup.position.y - obs.position.y);

            if (obs.userData.isOrb) {
                if (dx < 1.0 && dz < 1.0 && dy < 1.0) {
                    Sound.fxCollect();
                    state.score += 100;
                    state.combo++;
                    triggerDopamine('orb');
                    scene.remove(obs);
                    obstacles.splice(obstacles.indexOf(obs), 1);
                    return;
                }
            } else if (obs.userData.isShieldItem) {
                if (dx < 1.0 && dz < 1.0 && dy < 1.0) {
                    Sound.fxCollect();
                    state.hasShield = true;
                    showGateEffect("SHIELD UP!", "#0088ff");
                    spawnDopamineParticles(playerGroup.position, 0x0088ff);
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
            } else if (obs.userData.isExitPortal) {
                if (playerGroup.position.z < obs.position.z && playerGroup.position.z > obs.position.z - 5) {
                    // Level complete!
                    if (!campaignState.levelComplete) {
                        campaignState.levelComplete = true;
                        Sound.fxPortal();
                        scene.remove(obs);
                        obstacles.splice(obstacles.indexOf(obs), 1);
                        levelComplete();
                    }
                    return;
                }
            } else if (obs.userData.isGate) {
                if (dz < 0.5) {
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const innerR = obs.userData.innerRadius || 2.5;
                    if (dist > innerR) handleCollision();
                    else if (!obs.userData.passed) {
                        obs.userData.passed = true;
                        Sound.fxPass();
                        state.combo++;
                        if (state.combo > state.maxCombo) state.maxCombo = state.combo;

                        // Enhanced dopamine feedback based on combo
                        triggerDopamine('combo', state.combo);

                        state.score += 50 + (state.combo * 10);
                        state.cameraShake = 0.3 + Math.min(state.combo * 0.05, 0.5);
                        state.chromaticAmount = 0.02 + Math.min(state.combo * 0.005, 0.05);

                        // Milestone celebrations
                        if (state.combo === 10) showHype("10 COMBO!", "KEEP IT UP!");
                        if (state.combo === 20) showHype("20 COMBO!", "ON FIRE!");
                        if (state.combo === 50) showHype("50 COMBO!", "LEGENDARY!");
                    }
                }
            } else {
                const hitbox = obs.userData.hitbox || { w: 1, h: 1, d: 1 };
                if (dx < hitbox.w && dz < hitbox.d && dy < hitbox.h) handleCollision();
            }
        }
    } else {
        playerGroup.visible = Math.floor(Date.now() / 100) % 2 === 0;
    }
    if (!isInvincible) playerGroup.visible = true;
}

function handleCollision() {
    if (state.hasShield) {
        state.hasShield = false;
        Sound.fxShieldBreak();
        explodeShield();
        state.invincibleUntil = Date.now() + 1000;
        state.cameraShake = 1.0;
        state.chromaticAmount = 0.05;
        showGateEffect("SHIELD BROKEN!", "#ff0000");
        state.combo = 0;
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
    setTimeout(() => gameOver(), 2000);
}

// ==================== GAME LOOP ====================
function updateGame() {
    updatePhysics();
    if (!state.isDying) spawnPattern();
    updateParticles();
    updateTrail();
    updateExplosions();

    obstacles.forEach(o => { if (o.userData.animate) o.userData.animate(); });

    if (state.cameraShake > 0) {
        camera.position.x += (Math.random() - 0.5) * state.cameraShake;
        camera.position.y += (Math.random() - 0.5) * state.cameraShake;
        state.cameraShake *= 0.9;
    }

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

        const time = Date.now() * 0.0005;
        const speedFactor = (state.speed - CONFIG.startSpeed) * 50;
        const hue = (time + speedFactor) % 1.0;
        const color = new THREE.Color().setHSL(hue, 0.6, 0.1);
        const floorColor = new THREE.Color().setHSL(hue, 0.8, 0.2);
        scene.background.lerp(color, 0.05);
        scene.fog.color.lerp(color, 0.05);
        floor.material.color.lerp(floorColor, 0.05);

        const targetFOV = 80 + (state.speed - CONFIG.startSpeed) * 40;
        camera.fov += (targetFOV - camera.fov) * 0.05;
        camera.updateProjectionMatrix();

        let targetY = 4;
        if (state.gameMode === 'jet') targetY = playerGroup.position.y + 3;
        else if (state.gameMode === 'zigzag') targetY = 6;

        const targetZ = playerGroup.position.z + 10;
        camera.position.z = targetZ;
        camera.position.y += (targetY - camera.position.y) * 0.1;
        camera.position.x += (playerGroup.position.x * 0.5 - camera.position.x) * 0.1;
        camera.lookAt(0, playerGroup.position.y * 0.5, playerGroup.position.z - 15);

        state.score += state.speed * 0.5;
        document.getElementById('score').innerText = Math.floor(state.score);
    }
}

// ==================== AUDIO SEQUENCER ====================
let nextNoteTime = 0;
let beatCount = 0;

function scheduler() {
    if (state.isDying) { setTimeout(scheduler, 100); return; }
    while (nextNoteTime < audioCtx.currentTime + 0.1) {
        const beatTime = nextNoteTime;
        if (beatCount % 4 === 0) { Sound.kick(beatTime); state.beatPulse = 1.0; }
        if (beatCount % 8 === 4) { Sound.snare(beatTime); }
        if (beatCount % 4 === 2) { const root = state.gameMode === 'jet' ? 220 : 110; Sound.bass(beatTime, root); }
        const currentTempo = 130 + (state.speed - CONFIG.startSpeed) * 300;
        nextNoteTime += 60.0 / (currentTempo * 4);
        beatCount++;
    }
    if (state.isPlaying) setTimeout(scheduler, 25);
}

// ==================== START GAME ====================
function startLevel(levelId) {
    const level = CAMPAIGN_LEVELS.find(l => l.id === levelId);
    if (!level || !isLevelUnlocked(levelId)) return;

    try { if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { }

    campaignState.currentLevel = level;
    campaignState.distanceTraveled = 0;
    campaignState.levelComplete = false;
    campaignState.exitPortalSpawned = false;

    // Reset seeded random for consistent level patterns
    resetLevelSeed(levelId);

    // Reset fair spawning trackers
    lastSafeLane = 0;
    lastGateHeight = 4;

    state.isPlaying = true;
    state.isDying = false;
    state.timeScale = 1.0;
    state.score = 0;
    state.speed = level.startSpeed;
    state.verticalVelocity = 0;
    state.isJumping = false;
    state.isThrusting = false;
    state.currentLane = 0;
    state.targetX = 0;
    state.portalSpawned = false;
    state.cameraShake = 0;
    state.hasShield = false;
    state.combo = 0;
    state.modeIndex = 0;

    particles.forEach(p => scene.remove(p)); particles.length = 0;
    explosionParts.forEach(p => scene.remove(p.mesh)); explosionParts.length = 0;
    trailParts.forEach(t => scene.remove(t.mesh)); trailParts.length = 0;
    obstacles.forEach(o => scene.remove(o)); obstacles.length = 0;

    playerGroup.visible = true;
    playerGroup.rotation.set(0, 0, 0);
    cubeMesh.rotation.set(0, 0, 0);
    cubeMesh.scale.set(1, 1, 1);

    // Set initial game mode based on level
    state.gameMode = level.modes[0];
    if (state.gameMode === 'jet') {
        cubeMesh.visible = false;
        jetMesh.visible = true;
        playerGroup.position.set(0, 4, 0);
    } else {
        cubeMesh.visible = true;
        jetMesh.visible = false;
        playerGroup.position.set(0, 0.5, 0);
    }

    state.lastPatternZ = -50;
    state.invincibleUntil = Date.now() + 2000;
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

    // Hide menu, show HUD
    document.getElementById('campaign-menu').style.display = 'none';
    document.getElementById('campaign-hud').style.display = 'flex';
    document.getElementById('game-over-screen').classList.add('hidden');
    document.getElementById('level-complete-overlay').style.display = 'none';
    document.getElementById('level-indicator').innerText = `STAGE ${level.id}: ${level.name}`;
    document.getElementById('distance-fill').style.width = '0%';
    document.getElementById('distance-text').innerText = '0%';

    // Reset mode modifiers
    state.isGravityMode = false;
    state.isDarkMode = false;
    state.isSpeedMode = false;
    state.isBounceMode = false;
    state.isBossFight = false;

    // Reset scene visuals
    scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);
    scene.background = new THREE.Color(CONFIG.colors.bg);

    // Remove any existing boss
    removeBoss();

    // Apply initial mode modifiers
    const firstMode = level.modes[0];
    if (firstMode === 'gravity') {
        state.isGravityMode = true;
        scene.fog = new THREE.FogExp2(0x110033, 0.012);
        scene.background = new THREE.Color(0x110033);
    } else if (firstMode === 'dark') {
        state.isDarkMode = true;
        scene.fog = new THREE.FogExp2(0x000000, 0.08);
        scene.background = new THREE.Color(0x000000);
    } else if (firstMode === 'speed') {
        state.isSpeedMode = true;
        scene.fog = new THREE.FogExp2(0x001133, 0.010);
        scene.background = new THREE.Color(0x001133);
    } else if (firstMode === 'bounce') {
        state.isBounceMode = true;
        state.verticalVelocity = CONFIG.bounceForce;
        scene.fog = new THREE.FogExp2(0x003300, 0.012);
        scene.background = new THREE.Color(0x001100);
    }

    // Boss warning and spawn
    if (level.isBoss) {
        const warning = document.getElementById('boss-warning');
        warning.innerText = `⚠️ ${level.bossName || 'BOSS'} ⚠️`;
        warning.style.display = 'block';
        setTimeout(() => {
            warning.style.display = 'none';
            spawnBoss(level);
        }, 2500);
    }

    showHype(`STAGE ${level.id}`, level.name);

    nextNoteTime = audioCtx.currentTime + 0.1;
    beatCount = 0;
    scheduler();
}

// ==================== GAME OVER ====================
function gameOver() {
    state.isPlaying = false;
    removeBoss(); // Clean up boss

    const level = campaignState.currentLevel;
    const progress = Math.floor((campaignState.distanceTraveled / level.targetDistance) * 100);
    document.getElementById('final-distance').innerText = progress;
    document.getElementById('game-over-screen').classList.remove('hidden');
    document.getElementById('campaign-hud').style.display = 'none';

    // Reset scene visuals
    scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);
    scene.background = new THREE.Color(CONFIG.colors.bg);
}

// ==================== LEVEL COMPLETE ====================
function levelComplete() {
    state.isPlaying = false;
    removeBoss(); // Clean up boss
    Sound.fxVictory();

    const level = campaignState.currentLevel;

    // Epic boss defeat effect
    if (level.isBoss) {
        // Screen flash
        state.cameraShake = 2.0;
        spawnDopamineParticles(playerGroup.position, 0xffdd00);
        spawnDopamineParticles(playerGroup.position, 0x00ff00);
        spawnDopamineParticles(playerGroup.position, 0xff00ff);
    }

    // Save progress
    const prev = getLevelProgress(level.id);
    campaignState.levelProgress[level.id] = {
        completed: true,
        bestScore: Math.max(prev.bestScore, Math.floor(state.score))
    };
    saveProgress();

    // Update UI
    document.getElementById('campaign-hud').style.display = 'none';
    const overlay = document.getElementById('level-complete-overlay');
    overlay.style.display = 'flex';

    document.getElementById('complete-title').innerText = level.isBoss ? `${level.bossName} DEFEATED!` : 'STAGE COMPLETE!';
    document.getElementById('complete-score').innerText = `SCORE: ${Math.floor(state.score)}`;

    // Hide stars container
    const starsContainer = document.getElementById('complete-stars');
    starsContainer.style.display = 'none';

    // Next level button visibility (50 levels now)
    const nextBtn = document.getElementById('next-level-btn');
    if (level.id < 50) {
        nextBtn.style.display = 'inline-block';
    } else {
        nextBtn.style.display = 'none';
        document.getElementById('complete-title').innerText = '🏆 CAMPAIGN COMPLETE! 🏆';
    }

    // Reset scene visuals
    scene.fog = new THREE.FogExp2(CONFIG.colors.bg, 0.015);
    scene.background = new THREE.Color(CONFIG.colors.bg);
}

// ==================== UI RENDERING ====================
function renderLevelSelect() {
    loadProgress();
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    let completedCount = 0;

    CAMPAIGN_LEVELS.forEach(level => {
        const progress = getLevelProgress(level.id);
        const unlocked = isLevelUnlocked(level.id);
        if (progress.completed) completedCount++;

        const card = document.createElement('div');
        card.className = `level-card ${level.isBoss ? 'boss' : ''} ${progress.completed ? 'completed' : ''} ${!unlocked ? 'locked' : ''}`;

        if (unlocked) {
            card.innerHTML = `
                <div class="level-number">${level.id}</div>
                <div class="level-name">${level.name}</div>
                <div class="level-difficulty">
                    ${[1, 2, 3, 4, 5].map(i => `<div class="diff-star ${i <= level.difficulty ? '' : 'empty'}"></div>`).join('')}
                </div>
                ${progress.bestScore > 0 ? `<div class="level-best">BEST: ${progress.bestScore}</div>` : ''}
            `;
            card.addEventListener('click', () => startLevel(level.id));
        } else {
            card.innerHTML = `
                <div class="lock-icon">🔒</div>
                <div class="level-name">${level.name}</div>
                <div class="level-difficulty">
                    ${[1, 2, 3, 4, 5].map(i => `<div class="diff-star ${i <= level.difficulty ? '' : 'empty'}"></div>`).join('')}
                </div>
            `;
        }

        grid.appendChild(card);
    });

    // Update progress bar
    const progressPercent = (completedCount / CAMPAIGN_LEVELS.length) * 100;
    document.getElementById('total-progress').style.width = progressPercent + '%';
    document.getElementById('progress-text').innerText = `${completedCount} / ${CAMPAIGN_LEVELS.length} Completed`;
}

// ==================== EVENT LISTENERS ====================
document.getElementById('restart-btn').addEventListener('click', () => {
    if (campaignState.currentLevel) startLevel(campaignState.currentLevel.id);
});

document.getElementById('menu-btn').addEventListener('click', () => {
    document.getElementById('game-over-screen').classList.add('hidden');
    document.getElementById('campaign-menu').style.display = 'flex';
    renderLevelSelect();
});

document.getElementById('complete-retry').addEventListener('click', () => {
    if (campaignState.currentLevel) startLevel(campaignState.currentLevel.id);
});

document.getElementById('next-level-btn').addEventListener('click', () => {
    if (campaignState.currentLevel && campaignState.currentLevel.id < 50) {
        startLevel(campaignState.currentLevel.id + 1);
    }
});

document.getElementById('complete-menu').addEventListener('click', () => {
    document.getElementById('level-complete-overlay').style.display = 'none';
    document.getElementById('campaign-menu').style.display = 'flex';
    renderLevelSelect();
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// ==================== INIT ====================
// Use clock for smooth delta time
const clock = new THREE.Clock();
let lastScoreUpdate = 0;

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.1); // Cap delta to prevent huge jumps
    const deltaScale = delta * 60; // Normalize to 60fps

    if (state.isPlaying) {
        state.timeScale = deltaScale;
        updateGame();
        updateSpeedLines();
    } else if (state.isDying) {
        state.timeScale = deltaScale * 0.1;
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

renderLevelSelect();
animate();
