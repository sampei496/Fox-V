const gameContainer = document.getElementById('game-container');
const player = document.getElementById('player');
const scoreElement = document.getElementById('score');
const gameOverScreen = document.getElementById('game-over-screen');
const gameMessage = document.getElementById('game-message');
const restartButton = document.getElementById('restart-button');

// ゲーム設定定数
const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const PLAYER_WIDTH = 50;
const PLAYER_HEIGHT = 50;
const PLAYER_SPEED = 15;
const BULLET_WIDTH = 10;
const BULLET_HEIGHT = 20;
const BULLET_SPEED = 10;
const ENEMY_WIDTH = 40;
const ENEMY_HEIGHT = 40;
const ENEMY_SPEED = 2;
const ENEMY_DROP_DISTANCE = 30;
const ENEMY_ROWS = 3;
const ENEMY_COLS = 10;
const ENEMY_HORIZONTAL_SPACING = 60;
const ENEMY_VERTICAL_SPACING = 60;
const ENEMY_INITIAL_OFFSET_X = 50;
const ENEMY_INITIAL_OFFSET_Y = 50;
const SCORE_PER_ENEMY = 10;

let playerScore = 0;
let playerPosition = (GAME_WIDTH - PLAYER_WIDTH) / 2; // プレイヤー初期位置を中央に
let enemies = [];
let enemyDirection = 1; // 1: 右, -1: 左
let gameLoopId; // requestAnimationFrame のIDを保持
let bulletIntervals = []; // 弾のsetInterval IDを保持

// プレイヤー初期位置設定
player.style.left = playerPosition + 'px';
player.style.width = PLAYER_WIDTH + 'px';
player.style.height = PLAYER_HEIGHT + 'px';
player.style.bottom = '10px';

// プレイヤーの移動
document.addEventListener('keydown', (e) => {
    if (gameOverScreen.style.display === 'flex') return; // ゲームオーバー中は操作不可

    if (e.key === 'ArrowLeft') {
        playerPosition = Math.max(0, playerPosition - PLAYER_SPEED);
    } else if (e.key === 'ArrowRight') {
        playerPosition = Math.min(GAME_WIDTH - PLAYER_WIDTH, playerPosition + PLAYER_SPEED);
    }
    player.style.left = playerPosition + 'px';
});

// 弾の発射
document.addEventListener('keydown', (e) => {
    if (gameOverScreen.style.display === 'flex') return; // ゲームオーバー中は操作不可
    if (e.key === ' ') { // スペースキー
        createBullet();
    }
});

function createBullet() {
    const bullet = document.createElement('div');
    bullet.className = 'bullet';
    bullet.style.width = BULLET_WIDTH + 'px';
    bullet.style.height = BULLET_HEIGHT + 'px';
    bullet.style.left = (playerPosition + (PLAYER_WIDTH / 2) - (BULLET_WIDTH / 2)) + 'px';
    bullet.style.bottom = (PLAYER_HEIGHT + 10) + 'px'; // プレイヤーの少し上から発射
    gameContainer.appendChild(bullet);

    moveBullet(bullet);
}

function moveBullet(bullet) {
    let bulletInterval = setInterval(() => {
        let bulletBottom = parseInt(bullet.style.bottom);
        if (bulletBottom > GAME_HEIGHT) {
            bullet.remove();
            clearInterval(bulletInterval);
            bulletIntervals = bulletIntervals.filter(id => id !== bulletInterval);
        } else {
            bullet.style.bottom = (bulletBottom + BULLET_SPEED) + 'px';
            checkCollision(bullet, bulletInterval);
        }
    }, 20);
    bulletIntervals.push(bulletInterval);
}

// 敵の生成
function createEnemies() {
    for (let i = 0; i < ENEMY_ROWS; i++) {
        for (let j = 0; j < ENEMY_COLS; j++) {
            const enemy = document.createElement('div');
            enemy.className = 'enemy';
            enemy.style.width = ENEMY_WIDTH + 'px';
            enemy.style.height = ENEMY_HEIGHT + 'px';
            enemy.style.left = (j * ENEMY_HORIZONTAL_SPACING + ENEMY_INITIAL_OFFSET_X) + 'px';
            enemy.style.top = (i * ENEMY_VERTICAL_SPACING + ENEMY_INITIAL_OFFSET_Y) + 'px';
            gameContainer.appendChild(enemy);
            enemies.push(enemy);
        }
    }
}

function moveEnemies() {
    let furthestLeft = GAME_WIDTH;
    let furthestRight = 0;
    let dropDown = false;

    enemies.forEach(enemy => {
        let enemyLeft = parseInt(enemy.style.left);
        if(enemyLeft < furthestLeft) furthestLeft = enemyLeft;
        if(enemyLeft + ENEMY_WIDTH > furthestRight) furthestRight = enemyLeft + ENEMY_WIDTH;
    });

    if (furthestRight > GAME_WIDTH || furthestLeft < 0) {
        enemyDirection *= -1;
        dropDown = true;
    }

    enemies.forEach(enemy => {
        enemy.style.left = (parseInt(enemy.style.left) + ENEMY_SPEED * enemyDirection) + 'px';
        if(dropDown) {
            enemy.style.top = (parseInt(enemy.style.top) + ENEMY_DROP_DISTANCE) + 'px';
        }
        // ゲームオーバー判定 (敵がプレイヤーラインに到達)
        if (parseInt(enemy.style.top) + ENEMY_HEIGHT > GAME_HEIGHT - PLAYER_HEIGHT - 10) {
            gameOver();
        }
    });
}

// 当たり判定
function checkCollision(bullet, bulletInterval) {
    let newEnemies = [];
    let hit = false;

    enemies.forEach(enemy => {
        if (enemy.parentNode) { // 敵がDOMに存在するか確認
            const bulletRect = bullet.getBoundingClientRect();
            const enemyRect = enemy.getBoundingClientRect();

            if (
                bulletRect.left < enemyRect.right &&
                bulletRect.right > enemyRect.left &&
                bulletRect.top < enemyRect.bottom &&
                bulletRect.bottom > enemyRect.top
            ) {
                enemy.remove();
                bullet.remove();
                clearInterval(bulletInterval);
                bulletIntervals = bulletIntervals.filter(id => id !== bulletInterval);
                playerScore += SCORE_PER_ENEMY;
                scoreElement.textContent = playerScore;
                hit = true;
            } else {
                newEnemies.push(enemy);
            }
        } else {
            // 既にDOMから削除されている敵は新しい配列に含めない
            // ただし、enemies配列には残っているので、ここでは何もしない
            // newEnemiesにpushしないことで、結果的に削除される
        }
    });

    enemies = newEnemies; // 生き残った敵で配列を更新

    if (enemies.length === 0 && hit) {
        gameClear();
    }
}

function endGame(message) {
    cancelAnimationFrame(gameLoopId);
    bulletIntervals.forEach(clearInterval);
    bulletIntervals = [];
    gameMessage.textContent = message;
    gameOverScreen.style.display = 'flex';
}

function gameOver() {
    endGame('ゲームオーバー！ スコア: ' + playerScore);
}

function gameClear() {
    endGame('ゲームクリア！おめでとう！ スコア: ' + playerScore);
}

// ゲームのリセット
function resetGame() {
    // スコアのリセット
    playerScore = 0;
    scoreElement.textContent = playerScore;

    // プレイヤー位置のリセット
    playerPosition = (GAME_WIDTH - PLAYER_WIDTH) / 2;
    player.style.left = playerPosition + 'px';

    // 既存の敵と弾をすべて削除
    enemies.forEach(enemy => enemy.remove());
    enemies = [];
    document.querySelectorAll('.bullet').forEach(bullet => bullet.remove());

    // ゲームオーバー画面を非表示
    gameOverScreen.style.display = 'none';

    // 敵の再生成
    createEnemies();

    // ゲームを再開
    gameLoop();
}

// 再スタートボタンのイベントリスナー
restartButton.addEventListener('click', resetGame);

// ゲームループ
function gameLoop() {
    moveEnemies();
    // 敵が全ていなくなったらゲームクリア
    if (enemies.length === 0) {
        gameClear();
        return; // ゲームクリアしたらループを停止
    }
    gameLoopId = requestAnimationFrame(gameLoop);
}

// ゲーム開始
createEnemies();
gameLoop();
