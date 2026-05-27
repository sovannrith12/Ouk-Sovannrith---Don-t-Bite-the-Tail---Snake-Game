// ==========================================
// AUDIO CONFIGURATION & SETTINGS STATED VARIABLES
// ==========================================
const audio = {
    bgmMenu: new Audio('audio/bgm.mp3'),
    sfxBite: new Audio('audio/crunchy-bite.mp3')
};

// Configure the main menu music to loop endlessly
audio.bgmMenu.loop = true;

// Default setting volume states (Values range from 0.0 to 1.0)
let settings = {
    bgmVolume: 0.5,
    sfxVolume: 0.7,
    cheatsUnlocked: false // Secret toggle for your project showcase!
};

let activeSpeed = 150; // Tracks current loop interval speed globally
let wallMode = 'classic'; // Tracks if walls are classic solid or portal wrap
let isPaused = false;
let countdownInterval;

// ==========================================
// CUSTOM SKIN & FRUIT SPRITE REGISTRATION
// ==========================================
// Tracking states for active cosmetics
let activeCosmetics = {
    snakeSkin: 'classic',  // 'classic', 'ruby', 'cyber'
    fruitSkin: 'classic'   // 'classic' (Red Berry), 'raspberry', 'grape', 'watermelon'
};

// Fruit Image Sources Mapping
const fruitAssets = {
    classic:    { normal: 'image/Red Berry.png',       golden: 'image/Golden Berry.png' },
    raspberry:  { normal: 'image/Raspberry.png',       golden: 'image/Golden Raspberry.png' },
    grape:      { normal: 'image/Grape.png',           golden: 'image/Golden Grape.png' },
    watermelon: { normal: 'image/Watermelon.png',      golden: 'image/Golden Watermelon.png' }
};

// ==========================================
// HIGH SCORE SYSTEM REGISTRATION & LOADING
// ==========================================
let highScoresList = JSON.parse(localStorage.getItem('snake_high_scores_v2')) || [
    { name: "Aether", score: 350, difficulty: "hard" },
    { name: "Lumine", score: 200, difficulty: "medium" },
    { name: "Wanderer", score: 120, difficulty: "easy" },
    { name: "Xiao", score: 80, difficulty: "medium" },
    { name: "Gorou", score: 40, difficulty: "easy" }
];

if (!localStorage.getItem('snake_high_scores_v2')) {
    localStorage.setItem('snake_high_scores_v2', JSON.stringify(highScoresList));
}

// Initialize active image objects dynamically
const berryImg = new Image();
const goldenBerryImg = new Image();

// Helper function to update image paths instantly when a player swaps themes
function updateActiveFruitSprites() {
    const skin = activeCosmetics.fruitSkin;
    berryImg.src = fruitAssets[skin].normal;
    goldenBerryImg.src = fruitAssets[skin].golden;
    console.log(`🍓 Fruit sprites updated to theme: [${skin.toUpperCase()}]`);
}
// Run once on boot to load defaults
updateActiveFruitSprites();

// Vector Snake Skin Gradients Palette
const snakeSkinsConfig = {
    classic: { head: ['#86efac', '#166534'], bodyEven: '#22c55e', bodyOdd: '#4ade80', tail: ['#15803d', '#14532d'], eye: '#ffffff' },
    ruby:    { head: ['#ef4444', '#7f1d1d'], bodyEven: '#dc2626', bodyOdd: '#b91c1c', tail: ['#991b1b', '#450a0a'], eye: '#fbbf24' },
    cyber:   { head: ['#06b6d4', '#1e3a8a'], bodyEven: '#0ea5e9', bodyOdd: '#3b82f6', tail: ['#2563eb', '#1d4ed8'], eye: '#f43f5e' }
};

// ==========================================
// FRUIT, SCORE & TIMING SYSTEM RUNTIME STATES
// ==========================================
let score = 0;
let currentDifficultyMode = 'medium'; // Holds 'easy', 'medium', or 'hard'
let normalBerriesEaten = 0;

let berry = { x: 0, y: 0 };
let goldenBerry = { x: 0, y: 0, isActive: false };
let goldenTimerValue = 0;
let goldenTimerInterval = null;

// Reusable function to set initial volumes
function applyVolumeSettings() {
    audio.bgmMenu.volume = settings.bgmVolume;
    audio.sfxBite.volume = settings.sfxVolume;
}
applyVolumeSettings();

// Helper function to fire a sound effect rapidly without audio clipping lag
function playSFX(audioInstance) {
    audioInstance.currentTime = 0; // Rewinds sound file to start if it's already playing
    audioInstance.play().catch(err => console.log("SFX playback delayed:", err));
}

// Check if a saved game exists right when the script files boot up
function checkSaveState() {
    const savedData = localStorage.getItem('snake_save_state');
    const continueBtn = document.getElementById('continue-btn');
    
    if (savedData && continueBtn) {
        continueBtn.removeAttribute('disabled');
        continueBtn.classList.remove('disabled-btn');
        console.log("💾 Active save state detected. CONTINUE enabled.");
    } else if (continueBtn) {
        continueBtn.setAttribute('disabled', 'true');
        continueBtn.classList.add('disabled-btn');
    }
}

// Reusable function to switch from Intro Screen to Main Menu
function proceedToMainMenu() {
    const intro = document.getElementById('intro-screen');
    const mainMenu = document.getElementById('main-menu');
    
    if (intro && !intro.classList.contains('hidden')) {
        intro.classList.add('hidden');
        mainMenu.classList.remove('hidden');
        console.log("Transitioned to Main Menu via Click");
        
        // Check for save files immediately when the main menu mounts
        checkSaveState();
        
        // Start your chill background loop now that interaction is registered!
        audio.bgmMenu.play().catch(error => {
            console.log("Autoplay block protection triggered: ", error);
        });
    }
}

// Listen ONLY for a mouse click on the intro screen container
document.getElementById('intro-screen').addEventListener('click', proceedToMainMenu);

// Pack up runtime parameters into browser localStorage memory mid-game
function saveGameState() {
    const stateSnapshot = {
        snake: snake,
        currentDirection: currentDirection,
        nextDirection: nextDirection,
        score: score,
        normalBerriesEaten: normalBerriesEaten,
        currentDifficultyMode: currentDifficultyMode,
        activeSpeed: activeSpeed,
        wallMode: wallMode,
        berry: berry,
        goldenBerry: goldenBerry,
        goldenTimerValue: goldenTimerValue
    };
    
    localStorage.setItem('snake_save_state', JSON.stringify(stateSnapshot));
    console.log("💾 Match progress cached successfully to browser storage.");
}

// Read raw storage strings and re-inject them into engine memory loops
function continueGame() {
    const rawData = localStorage.getItem('snake_save_state');
    if (!rawData) return;
    
    const loadedState = JSON.parse(rawData);
    console.log("💾 Resuming game from saved state data...", loadedState);
    
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // Re-hydrate all game states from the saved snapshot
    snake = loadedState.snake;
    currentDirection = loadedState.currentDirection;
    nextDirection = loadedState.nextDirection || loadedState.currentDirection;
    score = loadedState.score;
    normalBerriesEaten = loadedState.normalBerriesEaten;
    currentDifficultyMode = loadedState.currentDifficultyMode;
    activeSpeed = loadedState.activeSpeed;
    wallMode = loadedState.wallMode;
    berry = loadedState.berry;
    goldenBerry = loadedState.goldenBerry;
    
    // Sync the HTML text displays
    document.getElementById('score-display').innerText = `Score: ${score}`;
    
    const modeBtn = document.getElementById('mode-toggle-btn');
    if (modeBtn) {
        if (wallMode === 'portal') {
            modeBtn.innerHTML = "🌀 MODE: PORTAL WRAP";
            modeBtn.style.borderColor = "#60a5fa"; 
        } else {
            modeBtn.innerHTML = "🛑 MODE: CLASSIC WALLS";
            modeBtn.style.borderColor = "#4ade80"; 
        }
    }
    
    // If a golden berry timer was running, recover it safely
    if (goldenTimerInterval) clearInterval(goldenTimerInterval);
    if (loadedState.goldenBerry && loadedState.goldenBerry.isActive) {
        goldenTimerValue = loadedState.goldenTimerValue;
        goldenTimerInterval = setInterval(() => {
            if (!isPaused && gameActive) {
                goldenTimerValue--;
                if (goldenTimerValue <= 0) {
                    despawnGoldenBerry(false);
                }
            }
        }, 1000);
    }
    
    // Swap screen visibility
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    
    // Redraw the canvas background and characters once while frozen so it isn't black
    drawGameScene();
    
    // ✨ THE SMART SHORTCUT: Boot directly into the Pause Menu state!
    gameActive = true;
    isPaused = false; // Set to false first so pauseGame() passes its safety checks
    pauseGame();
}

// Menu Navigational Functions
function showSettings() {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('settings-screen').classList.remove('hidden');
}

// Close Settings Panel Window Mode layout UI components using settings-screen ID
function closeSettings() {
    document.getElementById('settings-screen').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
}

// Volume Controls Updates
function updateBGMVolume(val) {
    settings.bgmVolume = parseFloat(val);
    audio.bgmMenu.volume = settings.bgmVolume;
}

// Update runtime volume profiles on sliders instantly
function updateSFXVolume(val) {
    settings.sfxVolume = parseFloat(val);
    audio.sfxBite.volume = settings.sfxVolume;
}

function testBiteSound() {
    playSFX(audio.sfxBite);
}

// Secret Presentation Unlock Hack: Click version text 5 times!
let cheatClickCount = 0;
function triggerSecretCheat() {
    cheatClickCount++;
    if (cheatClickCount === 5) {
        settings.cheatsUnlocked = true;
        alert("✨ Presentation Hack Active: All Custom Snake Skins Unlocked! ✨");
    }
}

// Open/Close functions for our Difficulty Popup Screen
function openDifficultySelect() {
    document.getElementById('difficulty-modal').classList.remove('hidden');
}

function closeDifficultySelect() {
    // 1. Hide the difficulty choice box safely
    document.getElementById('difficulty-modal').classList.add('hidden');
    
    // 2. Bring back the main menu so the screen isn't blank!
    document.getElementById('main-menu').classList.remove('hidden');
}

// Function triggered when clicking an actual mode button
function selectDifficulty(mode) {
    console.log("Selected game difficulty mode:", mode);
    
    closeDifficultySelect();
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    
    initGameplay(mode);
}

// ==========================================
// GAMEPLAY ENGINE RENDERING SETUP
// ==========================================
let canvas, ctx;
let gameInterval; 

const gameBgImage = new Image();
gameBgImage.src = 'image/Background-Game.png';

let snake = [];
let currentDirection = 'RIGHT';
let nextDirection = 'RIGHT'; // ✨ Buffers inputs to prevent double-turning deaths
let gameActive = false;

const GRID = {
    rows: 17, 
    cols: 38, 
    size: 40  
};

function initGameplay(chosenMode) {
    console.log(`Initializing game engine under [${chosenMode.toUpperCase()}] rules.`);
    
    // Wipe any existing save files since a fresh new match is overwriting it
    localStorage.removeItem('snake_save_state');
    
    currentDifficultyMode = chosenMode;
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    if (chosenMode === 'easy') activeSpeed = 220;
    else if (chosenMode === 'hard') activeSpeed = 90;
    else activeSpeed = 150; // medium
    
    // Reset structural state variables
    score = 0;
    normalBerriesEaten = 0;
    document.getElementById('score-display').innerText = `Score: ${score}`;
    
    // Clear loose golden berry cycles
    goldenBerry.isActive = false;
    if (goldenTimerInterval) clearInterval(goldenTimerInterval);
    
    snake = [
        { x: 12, y: 8 }, 
        { x: 11, y: 8 }, 
        { x: 10, y: 8 }  
    ];
    currentDirection = 'RIGHT';
    nextDirection = 'RIGHT'; // Reset buffer
    gameActive = true;
    
    // Spawn the first target item layout on our map grid safely
    spawnBerry();
    
    if (gameInterval) clearInterval(gameInterval);
    gameInterval = setInterval(gameLoop, activeSpeed);
}

// --- RANDOM COORDINATE SPAWN HARNESS ENGINES ---
function spawnBerry() {
    const minX = 1;
    const maxX = GRID.cols - 2;
    const minY = 1;
    const maxY = GRID.rows - 2;
    
    let validSpawn = false;
    while (!validSpawn) {
        berry.x = Math.floor(Math.random() * (maxX - minX + 1)) + minX;
        berry.y = Math.floor(Math.random() * (maxY - minY + 1)) + minY;
        
        // Prevent berry from spawning on top of the snake body
        validSpawn = !snake.some(segment => segment.x === berry.x && segment.y === berry.y);
        
        // Prevent berry from spawning on top of active Golden Berries
        if (goldenBerry.isActive) {
            if (berry.x >= goldenBerry.x && berry.x <= goldenBerry.x + 1 &&
                berry.y >= goldenBerry.y && berry.y <= goldenBerry.y + 1) {
                validSpawn = false;
            }
        }
    }
}

function spawnGoldenBerry() {
    const minX = 1;
    const maxX = GRID.cols - 3; // Leaves 2x2 bounding safety space buffer limits
    const minY = 1;
    const maxY = GRID.rows - 3;
    
    let validSpawn = false;
    while (!validSpawn) {
        goldenBerry.x = Math.floor(Math.random() * (maxX - minX + 1)) + minX;
        goldenBerry.y = Math.floor(Math.random() * (maxY - minY + 1)) + minY;
        
        // Check all 4 cells of the 2x2 grid space against the entire snake length
        validSpawn = true;
        for (let dx = 0; dx < 2; dx++) {
            for (let dy = 0; dy < 2; dy++) {
                if (snake.some(seg => seg.x === goldenBerry.x + dx && seg.y === goldenBerry.y + dy)) {
                    validSpawn = false;
                }
                // Don't spawn directly over the normal item
                if (goldenBerry.x + dx === berry.x && goldenBerry.y + dy === berry.y) {
                    validSpawn = false;
                }
            }
        }
    }
    
    goldenBerry.isActive = true;
    
    // Bracket countdown values based on selected difficulty rules
    if (currentDifficultyMode === 'easy') goldenTimerValue = 15;
    else if (currentDifficultyMode === 'hard') goldenTimerValue = 5;
    else goldenTimerValue = 10; // medium
    
    console.log(`✨ A Golden Berry has spawned for ${goldenTimerValue}s!`);
    
    if (goldenTimerInterval) clearInterval(goldenTimerInterval);
    goldenTimerInterval = setInterval(() => {
        if (!isPaused && gameActive) {
            goldenTimerValue--;
            if (goldenTimerValue <= 0) {
                despawnGoldenBerry(false);
            }
        }
    }, 1000);
}

function despawnGoldenBerry(wasEaten) {
    goldenBerry.isActive = false;
    if (goldenTimerInterval) clearInterval(goldenTimerInterval);
    if (!wasEaten) console.log("⏳ Golden Berry vanished!");
}

function gameLoop() {
    if (!gameActive) return;
    updateSnakeMovement();
    if (gameActive) drawGameScene();
}

// Master Drawing Pipeline
function drawGameScene() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(gameBgImage, 0, 0, canvas.width, canvas.height);
    
    const paddingX = GRID.size; 
    const paddingY = GRID.size; 
    const playableWidth = canvas.width - (paddingX * 2);  
    const playableHeight = canvas.height - (paddingY * 2); 
    
    ctx.fillStyle = "rgba(20, 35, 20, 0.45)"; 
    ctx.fillRect(paddingX, paddingY, playableWidth, playableHeight);
    
    // Checkered grass tile matrices
    for (let col = 1; col < GRID.cols - 1; col++) {
        for (let row = 1; row < GRID.rows - 1; row++) {
            if ((col + row) % 2 === 0) {
                ctx.fillStyle = "rgba(255, 255, 255, 0.04)"; 
            } else {
                ctx.fillStyle = "rgba(0, 0, 0, 0.06)"; 
            }
            let renderX = col * GRID.size;
            let renderY = row * GRID.size;
            ctx.fillRect(renderX, renderY, GRID.size, GRID.size);
        }
    }
    
    // Save full graphics state pipeline configuration before applying bloom shadows
    ctx.save();
    
    // --- DRAW NORMAL RED BERRY FRUIT ASSET ---
    let bPixelX = berry.x * GRID.size;
    let bPixelY = berry.y * GRID.size;
    
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ef4444"; // Soft crimson aura bloom
    ctx.drawImage(berryImg, bPixelX, bPixelY, GRID.size, GRID.size);
    
    // --- DRAW 2x2 GOLDEN BONUS BERRY ASSET ---
    if (goldenBerry.isActive) {
        let gPixelX = goldenBerry.x * GRID.size;
        let gPixelY = goldenBerry.y * GRID.size;
        let totalSize = GRID.size * 2;
        
        ctx.shadowBlur = 25;
        ctx.shadowColor = "#fbbf24"; // Radiant golden sun aura bloom
        ctx.drawImage(goldenBerryImg, gPixelX, gPixelY, totalSize, totalSize);
        
        // Draw the dynamic countdown value hovering directly over the custom graphic
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px 'Lucida Handwriting', cursive";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(goldenTimerValue, gPixelX + totalSize / 2, gPixelY + totalSize / 2);
    }
    
    // Restore pipe canvas values so snake elements don't get messy shadows
    ctx.restore();
    
    // --- HIGH-FIDELITY VECTOR SNAKE SKIN DRAWER ---
    const activeSkin = snakeSkinsConfig[activeCosmetics.snakeSkin] || snakeSkinsConfig.classic;

    snake.forEach((segment, index) => {
        let segX = segment.x * GRID.size;
        let segY = segment.y * GRID.size;
        
        if (index === 0) {
            // 1. DRAWING THE HEAD (Dynamic Gradients)
            let headGrad = ctx.createRadialGradient(
                segX + 15, segY + 15, 2, 
                segX + 20, segY + 20, 20
            );
            headGrad.addColorStop(0, activeSkin.head[0]); 
            headGrad.addColorStop(1, activeSkin.head[1]); 
            
            ctx.fillStyle = headGrad;
            ctx.beginPath();
            ctx.arc(segX + GRID.size/2, segY + GRID.size/2, GRID.size/2 - 2, 0, 2 * Math.PI);
            ctx.fill();
            
            // Eyes
            ctx.fillStyle = activeSkin.eye;
            ctx.beginPath();
            ctx.arc(segX + 15, segY + 15, 4, 0, 2 * Math.PI); 
            ctx.arc(segX + 25, segY + 15, 4, 0, 2 * Math.PI); 
            ctx.fill();
            
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(segX + 15, segY + 15, 2, 0, 2 * Math.PI); 
            ctx.arc(segX + 25, segY + 15, 2, 0, 2 * Math.PI);
            ctx.fill();
            
        } else if (index === snake.length - 1) {
            // 2. DRAWING THE UNIQUE TAIL TIP 
            let tailGrad = ctx.createLinearGradient(segX, segY, segX + GRID.size, segY + GRID.size);
            tailGrad.addColorStop(0, activeSkin.tail[0]);
            tailGrad.addColorStop(1, activeSkin.tail[1]); 
            
            ctx.fillStyle = tailGrad;
            ctx.beginPath();
            ctx.roundRect(segX + 8, segY + 8, GRID.size - 16, GRID.size - 16, 16);
            ctx.fill();

        } else {
            // 3. DRAWING THE STANDARD BODY SEGMENTS
            let bodyGrad = ctx.createLinearGradient(segX, segY, segX + GRID.size, segY + GRID.size);
            if (index % 2 === 0) {
                bodyGrad.addColorStop(0, activeSkin.bodyEven); 
                bodyGrad.addColorStop(1, activeSkin.tail[0]);
            } else {
                bodyGrad.addColorStop(0, activeSkin.bodyOdd); 
                bodyGrad.addColorStop(1, activeSkin.bodyEven);
            }
            
            ctx.fillStyle = bodyGrad;
            ctx.beginPath();
            ctx.roundRect(segX + 3, segY + 3, GRID.size - 6, GRID.size - 6, 8);
            ctx.fill();
        }
    });
}

// Global keyboard listeners
window.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (gameActive && !isPaused) {
            pauseGame();
            return;
        }
    }

    if (!gameActive || isPaused) return; 
    
    switch(e.key) {
        case 'ArrowUp': case 'w': case 'W':
            if (currentDirection !== 'DOWN') nextDirection = 'UP'; break;
        case 'ArrowDown': case 's': case 'S':
            if (currentDirection !== 'UP') nextDirection = 'DOWN'; break;
        case 'ArrowLeft': case 'a': case 'A':
            if (currentDirection !== 'RIGHT') nextDirection = 'LEFT'; break;
        case 'ArrowRight': case 'd': case 'D':
            if (currentDirection !== 'LEFT') nextDirection = 'RIGHT'; break;
    }
});

function updateSnakeMovement() {
    // Lock the buffered direction for this specific frame tick calculation step
    currentDirection = nextDirection;

    let headX = snake[0].x;
    let headY = snake[0].y;
    
    if (currentDirection === 'RIGHT') headX++;
    if (currentDirection === 'LEFT')  headX--;
    if (currentDirection === 'UP')    headY--;
    if (currentDirection === 'DOWN')  headY++;
    
    const minX = 1;
    const maxX = GRID.cols - 2;
    const minY = 1;
    const maxY = GRID.rows - 2;

    // --- 1. BOUNDARY WALL CHECKS ---
    if (headX < minX || headX > maxX || headY < minY || headY > maxY) {
        if (wallMode === 'classic') {
            handleGameOver("Whack! You crashed into the tree border!");
            return;
        } else {
            if (headX < minX) headX = maxX;
            else if (headX > maxX) headX = minX;
            
            if (headY < minY) headY = maxY;
            else if (headY > maxY) headY = minY;
        }
    }
    
    // --- 2. CRITICAL TAIL SELF-BITE CHECK ---
    const bitItself = snake.some(segment => segment.x === headX && segment.y === headY);
    if (bitItself) {
        handleGameOver("Ouch! You bit your own tail!");
        return;
    }
    
    const newHead = { x: headX, y: headY };
    snake.unshift(newHead);
    
    // --- 3. COLLISION MATRIX INTERSECTION CHECKS ---
    let ateNormalFruit = (headX === berry.x && headY === berry.y);
    
    let ateGoldenFruit = false;
    if (goldenBerry.isActive) {
        // Snake head crosses into ANY of the 2x2 block grid squares
        if (headX >= goldenBerry.x && headX <= goldenBerry.x + 1 &&
            headY >= goldenBerry.y && headY <= goldenBerry.y + 1) {
            ateGoldenFruit = true;
        }
    }
    
    // Core Score Modifier (Halved when portal wraps are turned on!)
    let scoreModifier = (wallMode === 'portal') ? 0.5 : 1.0;

    if (ateNormalFruit) {
        score += Math.round(10 * scoreModifier);
        normalBerriesEaten++;
        document.getElementById('score-display').innerText = `Score: ${score}`;
        
        playSFX(audio.sfxBite);
        
        if (normalBerriesEaten % 10 === 0) {
            spawnGoldenBerry();
        }
        
        spawnBerry();
        
    } else if (ateGoldenFruit) {
        let maxDifficultyValue = 10;
        if (currentDifficultyMode === 'easy') maxDifficultyValue = 15;
        if (currentDifficultyMode === 'hard') maxDifficultyValue = 5;
        
        let timeSlice = maxDifficultyValue / 5;
        let sectionMultiplier = Math.ceil(goldenTimerValue / timeSlice);
        if (sectionMultiplier < 1) sectionMultiplier = 1;
        if (sectionMultiplier > 5) sectionMultiplier = 5;
        
        let baseMaxPoints = 200; // medium
        if (currentDifficultyMode === 'easy') baseMaxPoints = 100;
        if (currentDifficultyMode === 'hard') baseMaxPoints = 300;
        
        let calculatedPoints = (baseMaxPoints / 5) * sectionMultiplier;
        
        score += Math.round(calculatedPoints * scoreModifier);
        document.getElementById('score-display').innerText = `Score: ${score}`;
        
        playSFX(audio.sfxBite);
        despawnGoldenBerry(true);
        
    } else {
        snake.pop();
    }
}

function toggleWallMode() {
    const btn = document.getElementById('mode-toggle-btn');
    if (wallMode === 'classic') {
        wallMode = 'portal';
        btn.innerHTML = "🌀 MODE: PORTAL WRAP";
        btn.style.borderColor = "#60a5fa"; 
    } else {
        wallMode = 'classic';
        btn.innerHTML = "🛑 MODE: CLASSIC WALLS";
        btn.style.borderColor = "#4ade80"; 
    }
}

function handleGameOver(deathMessage) {
    gameActive = false;
    clearInterval(gameInterval);
    if (goldenTimerInterval) clearInterval(goldenTimerInterval);
    
    // Clear the save file completely—no continuation after death!
    localStorage.removeItem('snake_save_state');
    
    // Set text parameters dynamically on our overlay template
    document.getElementById('death-reason-display').innerText = deathMessage;
    document.getElementById('gameover-score-display').innerText = `Final Score: ${score}`;
    
    // ✨ NEW: Check if the user managed to secure a spot on the leaderboard!
    checkAndRecordHighScore(score, currentDifficultyMode);

    // Reveal the gorgeous layout block cleanly
    document.getElementById('gameover-modal').classList.remove('hidden');
}

// Custom Navigation Route Redirect Helpers from Game Over Screen
function openDifficultySelectFromGameOver() {
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('difficulty-modal').classList.remove('hidden');
}

function exitToMenuFromGameOver() {
    document.getElementById('gameover-modal').classList.add('hidden');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
    
    // Sync menu buttons layout interface view
    checkSaveState();
}

// ==========================================
// PAUSE, RESUME, AND COUNTDOWN ENGINE
// ==========================================
function pauseGame() {
    if (!gameActive || isPaused) return;
    
    isPaused = true;
    clearInterval(gameInterval); 
    
    document.getElementById('pause-title').innerText = "GAME PAUSED";
    document.getElementById('pause-menu-buttons').classList.remove('hidden');
    document.getElementById('countdown-display').classList.add('hidden');
    document.getElementById('pause-modal').classList.remove('hidden');
}

function resumeGame() {
    if (!isPaused) return;

    document.getElementById('pause-menu-buttons').classList.add('hidden');
    document.getElementById('pause-title').innerText = "READY?";
    
    const countdownEl = document.getElementById('countdown-display');
    countdownEl.classList.remove('hidden');
    
    let count = 3;
    countdownEl.innerText = count;

    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
        count--;
        
        if (count > 0) {
            countdownEl.innerText = count;
        } else {
            clearInterval(countdownInterval);
            document.getElementById('pause-modal').classList.add('hidden');
            isPaused = false;
            gameInterval = setInterval(gameLoop, activeSpeed);
        }
    }, 1000);
}

// Restart Handler Button Action
function restartGame() {
    document.getElementById('gameover-modal').classList.add('hidden');
    
    clearInterval(countdownInterval);
    if (goldenTimerInterval) clearInterval(goldenTimerInterval);
    document.getElementById('pause-modal').classList.add('hidden');
    isPaused = false;
    
    let currentMode = 'medium';
    if (activeSpeed === 220) currentMode = 'easy';
    if (activeSpeed === 90) currentMode = 'hard';
    
    initGameplay(currentMode); 
}

// Clean Safe Exit Route Trigger back to Main Menu
function exitToMenu() {
    clearInterval(gameInterval);
    clearInterval(countdownInterval);
    if (goldenTimerInterval) clearInterval(goldenTimerInterval);
    
    // Trigger the snapshot capture file sequence before returning!
    saveGameState();
    
    gameActive = false;
    isPaused = false;
    
    document.getElementById('pause-modal').classList.add('hidden');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
    
    // Refresh the Main Menu Continue button visibility state check!
    checkSaveState();
}

// ==========================================
// SKIN SHOP OVERLAY NAVIGATION CONTROLLERS
// ==========================================
function showSkins() {
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('skins-screen').classList.remove('hidden');
}

function closeSkins() {
    document.getElementById('skins-screen').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
}

function selectSnakeSkin(skinName) {
    activeCosmetics.snakeSkin = skinName;
    console.log(`🐍 Snake skin swapped to: [${skinName.toUpperCase()}]`);
    
    // Find all skin cards inside the first section (Snake Design) and clear highlights
    const cards = document.querySelectorAll('#skins-screen .cosmetic-section:nth-of-type(1) .skin-card');
    cards.forEach(card => card.classList.remove('active'));
    
    // Add the active highlight border to the card that triggered this click event
    if (window.event && window.event.currentTarget) {
        window.event.currentTarget.classList.add('active');
    }
}

function selectFruitSkin(fruitName) {
    activeCosmetics.fruitSkin = fruitName;
    updateActiveFruitSprites(); // Live updates the image sources for the canvas
    
    // Find all fruit cards inside the second section (Fruit Variety) and clear highlights
    const cards = document.querySelectorAll('#skins-screen .cosmetic-section:nth-of-type(2) .skin-card');
    cards.forEach(card => card.classList.remove('active'));
    
    // Add the active highlight border to the card that triggered this click event
    if (window.event && window.event.currentTarget) {
        window.event.currentTarget.classList.add('active');
    }
}

// ==========================================
// HIGH SCORE MANAGEMENT LOGIC ENGINES
// ==========================================
let pendingHighScore = 0; // We store the score here until the user types their name

function checkAndRecordHighScore(currentScore, mode) {
    if (currentScore <= 0) return;

    const lowestScore = highScoresList.length >= 5 ? highScoresList[highScoresList.length - 1].score : 0;
    
    if (highScoresList.length < 5 || currentScore > lowestScore) {
        pendingHighScore = currentScore; // Save the score for later
        
        // Show our custom HTML modal instead of the browser prompt
        document.getElementById('name-input-modal').classList.remove('hidden');
    }
}

// This function is called when the user clicks the "SUBMIT" button in your new modal
function submitCustomName() {
    let playerName = document.getElementById('player-name-input').value.trim();
    playerName = playerName.substring(0, 12) || "Anonymous";
    
    // Add to list
    highScoresList.push({ name: playerName, score: pendingHighScore, difficulty: currentDifficultyMode });
    
    // Sort and trim
    highScoresList.sort((a, b) => b.score - a.score);
    highScoresList = highScoresList.slice(0, 5);
    
    // Save to browser memory
    localStorage.setItem('snake_high_scores_v2', JSON.stringify(highScoresList));
    
    // Hide modal and clear input
    document.getElementById('name-input-modal').classList.add('hidden');
    document.getElementById('player-name-input').value = "";
    
    console.log("🏆 Leaderboard updated with custom modal!");
}

// Open/Close handlers for the High Scores visual list modal screen
function showHighScores() {
    document.getElementById('main-menu').classList.add('hidden');
    
    // Build the scoreboard HTML data rows dynamically on launch!
    const listContainer = document.getElementById('highscores-list');
    if (listContainer) {
        listContainer.innerHTML = highScoresList.map((entry, index) => {
            // Give cool dynamic icons for the absolute podium ranks
            let medal = "⚪";
            if (index === 0) medal = "🥇";
            else if (index === 1) medal = "🥈";
            else if (index === 2) medal = "🥉";
            
            return `
                <div class="score-row">
                    <span class="score-rank">${medal} #${index + 1}</span>
                    <span class="score-name">${entry.name}</span>
                    <span class="score-difficulty">[${entry.difficulty.toUpperCase()}]</span>
                    <span class="score-val">${entry.score} pts</span>
                </div>
            `;
        }).join('');
    }
    
    document.getElementById('highscores-screen').classList.remove('hidden');
}

function closeHighScores() {
    document.getElementById('highscores-screen').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
}

// ==========================================
// HIGH SCORE LEADERBOARD SYSTEM HARD RESET
// ==========================================
function resetLeaderboardData() {
    document.getElementById('reset-confirm-modal').classList.remove('hidden');
}

// 2. Hide the modal if the user chickens out
function hideResetModal() {
    document.getElementById('reset-confirm-modal').classList.add('hidden');
}

// 3. The logic for the "YES" button
function executeReset() {
    localStorage.removeItem('snake_high_scores_v2');
    highScoresList = [
        { name: "Aether", score: 350, difficulty: "hard" },
        { name: "Lumine", score: 200, difficulty: "medium" },
        { name: "Wanderer", score: 120, difficulty: "easy" },
        { name: "Xiao", score: 80, difficulty: "medium" },
        { name: "Gorou", score: 40, difficulty: "easy" }
    ];
    localStorage.setItem('snake_high_scores_v2', JSON.stringify(highScoresList));
    
    hideResetModal();
    
    // Replace the old alert() with the custom toast:
    showSuccessMessage("🏆 Leaderboard records reset!");
}

function showSuccessMessage(message) {
    const toast = document.getElementById('success-toast');
    document.getElementById('success-msg').innerText = message;
    
    toast.classList.remove('hidden');
    
    // Automatically hide after 2 seconds
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 2000);
}
