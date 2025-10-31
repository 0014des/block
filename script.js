// DOM要素の取得
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
// ... (他のDOM要素取得は変更なし) ...
const soundToggleBtn = document.getElementById('soundToggleBtn');
const startMenu = document.getElementById('startMenu');
const gameInfo = document.getElementById('gameInfo');
const gameContainer = document.getElementById('gameContainer');
const startButton = document.getElementById('startButton');
const playerScoreEl = document.getElementById('playerScore');
const aiScoreEl = document.getElementById('aiScore');
const playerLivesEl = document.getElementById('playerLives');
const aiLivesEl = document.getElementById('aiLives');
const gameOverEl = document.getElementById('gameOver');
const winnerEl = document.getElementById('winner');
const restartButton = document.getElementById('restartButton');
const optionButtons = document.querySelectorAll('.option-btn[data-setting]');


// --- 効果音の準備 ---
const sounds = {
    hit: new Audio('sounds/hit.mp3'),
    break: new Audio('sounds/break.mp3'),
    miss: new Audio('sounds/miss.mp3'),
    win: new Audio('sounds/win.mp3'),
    lose: new Audio('sounds/lose.mp3')
};
let isSoundOn = true;

function playSound(sound) {
    if (isSoundOn) {
        const soundClone = sound.cloneNode();
        soundClone.play().catch(e => console.error("Sound playback failed:", e));
    }
}

// ゲーム設定の初期値
const gameSettings = {
    difficulty: 'normal',
    gameMode: 'breakout',
    theme: 'theme-neon',
    ballSpeed: 'normal'
};

// ... (ゲームの状態管理、オブジェクト定義は変更なし) ...
let animationFrameId; let gameRunning = false; let rightPressed = false; let leftPressed = false; const LIVES = 2; const ball = { x: 0, y: 0, radius: 10, speed: 6, dx: 5, dy: 5 }; const player = { x: 0, y: 0, width: 120, height: 15, score: 0, lives: LIVES, speed: 8 }; const ai = { x: 0, y: 0, width: 120, height: 15, score: 0, lives: LIVES, speed: 5 }; const brickInfo = { rowCount: 4, columnCount: 8, width: 0, height: 20, padding: 10, offsetTop: 0, offsetLeft: 0 }; let playerBricks = []; let aiBricks = [];

// --- メニュー画面の処理 (変更なし) ---
optionButtons.forEach(button => { button.addEventListener('click', () => { const setting = button.dataset.setting; const value = button.dataset.value; gameSettings[setting] = value; document.querySelectorAll(`.option-btn[data-setting="${setting}"]`).forEach(btn => btn.classList.remove('active')); button.classList.add('active'); if (setting === 'theme') { document.body.className = value; } }); });
soundToggleBtn.addEventListener('click', () => { isSoundOn = !isSoundOn; soundToggleBtn.textContent = isSoundOn ? 'SOUND ON' : 'SOUND OFF'; soundToggleBtn.classList.toggle('active', isSoundOn); });
startButton.addEventListener('click', () => { startMenu.classList.add('hidden'); gameInfo.classList.add('hidden'); gameContainer.classList.remove('hidden'); startGame(); });
restartButton.addEventListener('click', () => { gameOverEl.classList.add('hidden'); startMenu.classList.remove('hidden'); gameInfo.classList.remove('hidden'); gameContainer.classList.add('hidden'); });


// --- ゲーム本体の処理 ---
function applySettings() {
    // AIの強さ
    const difficultyMap = { easy: 4, normal: 6, hard: 9, impossible: 15, hacker: 30 };
    ai.speed = difficultyMap[gameSettings.difficulty];

    // ボールの速度
    const ballSpeedMap = { slow: 5, normal: 7, fast: 9, insane: 12, hacker: 24 };
    ball.speed = ballSpeedMap[gameSettings.ballSpeed];
}

function updateBrickLayout() { brickInfo.offsetLeft = canvas.width * 0.04; brickInfo.padding = canvas.width * 0.012; brickInfo.width = (canvas.width - (brickInfo.offsetLeft * 2) - (brickInfo.padding * (brickInfo.columnCount - 1))) / brickInfo.columnCount; brickInfo.height = canvas.height * 0.035; brickInfo.offsetTop = canvas.height * 0.1; }
function createBricks(brickArray, isPlayerSide) { brickArray.length = 0; for (let c = 0; c < brickInfo.columnCount; c++) { brickArray[c] = []; for (let r = 0; r < brickInfo.rowCount; r++) { const brickX = c * (brickInfo.width + brickInfo.padding) + brickInfo.offsetLeft; const brickY = isPlayerSide ? (canvas.height / 2 + canvas.height * 0.05) + r * (brickInfo.height + brickInfo.padding) : brickInfo.offsetTop + r * (brickInfo.height + brickInfo.padding); brickArray[c][r] = { x: brickX, y: brickY, status: 1 }; } } }
function drawScene() { ctx.clearRect(0, 0, canvas.width, canvas.height); const styles = getComputedStyle(document.body); const primaryColor = styles.getPropertyValue('--primary-color').trim(); const secondaryColor = styles.getPropertyValue('--secondary-color').trim(); const shadowPrimary = styles.getPropertyValue('--shadow-color-primary').trim(); drawBall(primaryColor, shadowPrimary); drawPaddle(player, primaryColor, shadowPrimary); drawPaddle(ai, secondaryColor, shadowPrimary); if (gameSettings.gameMode === 'breakout') { drawBricks(playerBricks, secondaryColor, shadowPrimary); drawBricks(aiBricks, primaryColor, shadowPrimary); } }
function drawBall(color, shadowColor) { ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fillStyle = color; ctx.shadowColor = shadowColor; ctx.shadowBlur = 15; ctx.fill(); ctx.closePath(); ctx.shadowBlur = 0; }
function drawPaddle(p, color, shadowColor) { ctx.beginPath(); ctx.rect(p.x, p.y, p.width, p.height); ctx.fillStyle = color; ctx.shadowColor = shadowColor; ctx.shadowBlur = 15; ctx.fill(); ctx.closePath(); ctx.shadowBlur = 0; }
function drawBricks(brickArray, color, shadowColor) { for (let c = 0; c < brickInfo.columnCount; c++) { for (let r = 0; r < brickInfo.rowCount; r++) { if (brickArray[c][r].status === 1) { const b = brickArray[c][r]; ctx.beginPath(); ctx.rect(b.x, b.y, brickInfo.width, brickInfo.height); ctx.fillStyle = color; ctx.shadowColor = shadowColor; ctx.shadowBlur = 10; ctx.fill(); ctx.closePath(); ctx.shadowBlur = 0; } } } }

function updateGame() { movePaddle(); moveBall(); moveAI(); collisionDetection(); }
function movePaddle() { if (rightPressed) { player.x += player.speed; if (player.x + player.width > canvas.width) player.x = canvas.width - player.width; } if (leftPressed) { player.x -= player.speed; if (player.x < 0) player.x = 0; } }
function moveBall() { ball.x += ball.dx; ball.y += ball.dy; if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) { ball.dx *= -1; playSound(sounds.hit); } if (ball.y + ball.radius > player.y && ball.x + ball.radius > player.x && ball.x - ball.radius < player.x + player.width && ball.dy > 0) { ball.dy *= -1; let deltaX = ball.x - (player.x + player.width / 2); ball.dx = deltaX * 0.35; playSound(sounds.hit); } if (ball.y - ball.radius < ai.y + ai.height && ball.x + ball.radius > ai.x && ball.x - ball.radius < ai.x + ai.width && ball.dy < 0) { ball.dy *= -1; playSound(sounds.hit); } if (ball.y + ball.radius > canvas.height) { player.lives--; playSound(sounds.miss); updateUI(); if (player.lives <= 0) endGame('AIの勝利！'); else resetBall(); } else if (ball.y - ball.radius < 0) { ai.lives--; playSound(sounds.miss); updateUI(); if (ai.lives <= 0) endGame('プレイヤーの勝利！'); else resetBall(true); } }
function moveAI() { const paddleCenter = ai.x + ai.width / 2; if (paddleCenter < ball.x - 35) ai.x += ai.speed; else if (paddleCenter > ball.x + 35) ai.x -= ai.speed; if (ai.x < 0) ai.x = 0; if (ai.x + ai.width > canvas.width) ai.x = canvas.width - ai.width; }

function collisionDetection() {
    if (gameSettings.gameMode === 'breakout') {
        detectBrickCollision(aiBricks, player);
        detectBrickCollision(playerBricks, ai);
    }
}

function detectBrickCollision(brickArray, scorer) {
    for (let c = 0; c < brickInfo.columnCount; c++) {
        for (let r = 0; r < brickInfo.rowCount; r++) {
            const b = brickArray[c][r];
            if (b.status === 1) {
                if (ball.x > b.x && ball.x < b.x + brickInfo.width && ball.y > b.y && ball.y < b.y + brickInfo.height) {
                    ball.dy *= -1;
                    b.status = 0;
                    playSound(sounds.break);
                    scorer.score++;
                    updateUI();
                    checkWinByBricks();
                }
            }
        }
    }
}

function checkWinByBricks() {
    if (!gameRunning) return;
    const totalBricks = brickInfo.rowCount * brickInfo.columnCount;
    if (player.score >= totalBricks) {
        endGame('プレイヤーの勝利！');
    } else if (ai.score >= totalBricks) {
        endGame('AIの勝利！');
    }
}

function updateUI() { playerScoreEl.textContent = player.score; aiScoreEl.textContent = ai.score; playerLivesEl.textContent = player.lives > 0 ? '❤'.repeat(player.lives) : ''; aiLivesEl.textContent = ai.lives > 0 ? '❤'.repeat(ai.lives) : ''; }
function resetBall(aiServe = false) { ball.x = canvas.width / 2; ball.y = canvas.height / 2; const minAngleRad = Math.PI / 6; const maxAngleRad = Math.PI / 2; let angle = Math.random() * (maxAngleRad - minAngleRad) + minAngleRad; if (Math.random() < 0.5) { angle = -angle; } if (!aiServe) { angle += Math.PI; } ball.dx = Math.cos(angle) * ball.speed; ball.dy = Math.sin(angle) * ball.speed; }
function endGame(winnerMessage) { if (!gameRunning) return; gameRunning = false; cancelAnimationFrame(animationFrameId); gameOverEl.classList.remove('hidden'); winnerEl.textContent = winnerMessage; if (winnerMessage.includes('プレイヤー')) { playSound(sounds.win); } else { playSound(sounds.lose); } }
document.addEventListener('mousemove', e => { let relativeX = e.clientX - canvas.getBoundingClientRect().left; if (relativeX > player.width / 2 && relativeX < canvas.width - player.width / 2) { player.x = relativeX - player.width / 2; }});
document.addEventListener('keydown', e => { if (e.key === 'Right' || e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { rightPressed = true; } else if (e.key === 'Left' || e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { leftPressed = true; }});
document.addEventListener('keyup', e => { if (e.key === 'Right' || e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { rightPressed = false; } else if (e.key === 'Left' || e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { leftPressed = false; }});

function init() {
    canvas.width = 960; canvas.height = 720;
    player.width = canvas.width * 0.15; player.height = canvas.height * 0.025; ai.width = player.width; ai.height = player.height; ball.radius = canvas.width * 0.01;
    player.score = 0; ai.score = 0;
    player.lives = LIVES; ai.lives = LIVES;
    player.x = (canvas.width - player.width) / 2; player.y = canvas.height - player.height - 20; ai.x = (canvas.width - ai.width) / 2; ai.y = 20;
    
    applySettings();
    
    if (gameSettings.gameMode === 'breakout') {
        updateBrickLayout();
        createBricks(playerBricks, true);
        createBricks(aiBricks, false);
    } else {
        playerBricks = [];
        aiBricks = [];
    }

    resetBall();
    updateUI();
}
function gameLoop() { if (!gameRunning) return; updateGame(); drawScene(); animationFrameId = requestAnimationFrame(gameLoop); }
function startGame() { init(); gameRunning = true; gameLoop(); }