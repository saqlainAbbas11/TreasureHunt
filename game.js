$(document).ready(function() {
    // Game state
    const gameState = {
        score: 0,
        highScore: localStorage.getItem('highScore') || 0,
        health: 100,
        level: 1,
        multiplier: 1,
        treasuresCollected: 0,
        gameActive: false,
        paused: false,
        powerups: {
            shield: 0,
            magnet: 0,
            bomb: 0
        },
        activeEffects: {
            shield: false,
            magnet: false
        },
        elements: {
            treasures: [],
            asteroids: [],
            enemies: [],
            powerups: []
        },
        settings: {
            treasureSpawnRate: 2000,
            asteroidSpawnRate: 1500,
            enemySpawnRate: 3000,
            powerupSpawnRate: 10000,
            magnetRadius: 150,
            magnetStrength: 5
        }
    };
    
    // DOM elements
    const $gameContainer = $('.game-container');
    const $playerShip = $('.player-ship');
    const $scoreDisplay = $('.score-display .score');
    const $multiplierDisplay = $('.score-display .multiplier');
    const $healthFill = $('.health-fill');
    const $startMenu = $('.start-menu');
    const $pauseMenu = $('.pause-menu');
    const $gameOverMenu = $('.game-over-menu');
    const $finalScore = $('.final-score');
    const $highScore = $('.high-score');
    const $levelUpAnimation = $('.level-up-animation');
    const $shieldPowerup = $('.powerup-icon.shield');
    const $magnetPowerup = $('.powerup-icon.magnet');
    const $bombPowerup = $('.powerup-icon.bomb');
    
    // Game variables
    let gameWidth, gameHeight;
    let playerX, playerY;
    let playerWidth = 50, playerHeight = 50;
    let animationFrame;
    let spawnIntervals = [];
    
    // Initialize game
    function initGame() {
        // Set game dimensions
        gameWidth = $gameContainer.width();
        gameHeight = $gameContainer.height();
        
        // Position player at center
        playerX = gameWidth / 2 - playerWidth / 2;
        playerY = gameHeight / 2 - playerHeight / 2;
        $playerShip.css({
            left: playerX + 'px',
            top: playerY + 'px'
        });
        
        // Reset game state
        gameState.score = 0;
        gameState.health = 100;
        gameState.level = 1;
        gameState.multiplier = 1;
        gameState.treasuresCollected = 0;
        gameState.powerups = { shield: 0, magnet: 0, bomb: 0 };
        gameState.activeEffects = { shield: false, magnet: false };
        
        // Clear all game elements
        clearGameElements();
        
        // Update UI
        updateScore();
        updateHealth();
        updatePowerupDisplay();
        
        // Hide menus
        $startMenu.addClass('hidden');
        $pauseMenu.addClass('hidden');
        $gameOverMenu.addClass('hidden');
        
        // Start game loop
        gameState.gameActive = true;
        gameState.paused = false;
        gameLoop();
        
        // Start spawners
        startSpawners();
    }
    
    // Clear all game elements
    function clearGameElements() {
        // Remove all elements from DOM
        $('.treasure, .asteroid, .enemy, .powerup').remove();
        
        // Clear arrays
        gameState.elements = {
            treasures: [],
            asteroids: [],
            enemies: [],
            powerups: []
        };
        
        // Clear all intervals
        spawnIntervals.forEach(interval => clearInterval(interval));
        spawnIntervals = [];
    }
    
    // Start spawners for game elements
    function startSpawners() {
        // Treasure spawner
        spawnIntervals.push(setInterval(spawnTreasure, gameState.settings.treasureSpawnRate));
        
        // Asteroid spawner
        spawnIntervals.push(setInterval(spawnAsteroid, gameState.settings.asteroidSpawnRate));
        
        // Enemy spawner
        spawnIntervals.push(setInterval(spawnEnemy, gameState.settings.enemySpawnRate));
        
        // Powerup spawner
        spawnIntervals.push(setInterval(spawnPowerup, gameState.settings.powerupSpawnRate));
    }
    
    // Game loop
    function gameLoop() {
        if (!gameState.gameActive || gameState.paused) return;
        
        // Move all game elements
        moveElements();
        
        // Check collisions
        checkCollisions();
        
        // Apply magnet effect if active
        if (gameState.activeEffects.magnet) {
            applyMagnetEffect();
        }
        
        // Request next frame
        animationFrame = requestAnimationFrame(gameLoop);
    }
    
    // Move all game elements
    function moveElements() {
        // Move treasures
        gameState.elements.treasures.forEach(treasure => {
            const $treasure = $(treasure.element);
            let y = parseInt($treasure.css('top'));
            y += 2 + gameState.level * 0.5;
            $treasure.css('top', y + 'px');
            
            // Remove if out of bounds
            if (y > gameHeight) {
                $treasure.remove();
                gameState.elements.treasures = gameState.elements.treasures.filter(t => t.element !== treasure.element);
            }
        });
        
        // Move asteroids
        gameState.elements.asteroids.forEach(asteroid => {
            const $asteroid = $(asteroid.element);
            let x = parseInt($asteroid.css('left'));
            let y = parseInt($asteroid.css('top'));
            
            x += asteroid.speedX;
            y += asteroid.speedY;
            
            $asteroid.css({
                left: x + 'px',
                top: y + 'px'
            });
            
            // Bounce off walls
            if (x <= 0 || x >= gameWidth - asteroid.size) {
                asteroid.speedX *= -1;
            }
            
            // Remove if out of bounds vertically
            if (y > gameHeight) {
                $asteroid.remove();
                gameState.elements.asteroids = gameState.elements.asteroids.filter(a => a.element !== asteroid.element);
            }
        });
        
        // Move enemies
        gameState.elements.enemies.forEach(enemy => {
            const $enemy = $(enemy.element);
            let x = parseInt($enemy.css('left'));
            let y = parseInt($enemy.css('top'));
            
            // Simple AI: move toward player
            const dx = playerX - x;
            const dy = playerY - y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 0) {
                x += (dx / distance) * enemy.speed;
                y += (dy / distance) * enemy.speed;
            }
            
            $enemy.css({
                left: x + 'px',
                top: y + 'px'
            });
            
            // Rotate enemy toward player
            const angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
            $enemy.css('transform', `rotate(${angle}deg)`);
        });
        
        // Move powerups
        gameState.elements.powerups.forEach(powerup => {
            const $powerup = $(powerup.element);
            let y = parseInt($powerup.css('top'));
            y += 2;
            $powerup.css('top', y + 'px');
            
            // Remove if out of bounds
            if (y > gameHeight) {
                $powerup.remove();
                gameState.elements.powerups = gameState.elements.powerups.filter(p => p.element !== powerup.element);
            }
        });
    }
    
    // Check collisions between player and other elements
    function checkCollisions() {
        const playerRect = {
            x: playerX,
            y: playerY,
            width: playerWidth,
            height: playerHeight
        };
        
        // Check treasure collisions
        gameState.elements.treasures.forEach(treasure => {
            const $treasure = $(treasure.element);
            const treasureRect = {
                x: parseInt($treasure.css('left')),
                y: parseInt($treasure.css('top')),
                width: 30,
                height: 30
            };
            
            if (checkCollision(playerRect, treasureRect)) {
                // Collect treasure
                collectTreasure(treasure);
            }
        });
        
        // Check asteroid collisions (if shield not active)
        if (!gameState.activeEffects.shield) {
            gameState.elements.asteroids.forEach(asteroid => {
                const $asteroid = $(asteroid.element);
                const asteroidSize = asteroid.size;
                const asteroidRect = {
                    x: parseInt($asteroid.css('left')),
                    y: parseInt($asteroid.css('top')),
                    width: asteroidSize,
                    height: asteroidSize
                };
                
                if (checkCollision(playerRect, asteroidRect)) {
                    // Hit by asteroid
                    takeDamage(10 + gameState.level * 2);
                    $asteroid.remove();
                    gameState.elements.asteroids = gameState.elements.asteroids.filter(a => a.element !== asteroid.element);
                    
                    // Create explosion effect
                    createExplosion(asteroidRect.x + asteroidSize/2, asteroidRect.y + asteroidSize/2, asteroidSize);
                }
            });
        }
        
        // Check enemy collisions (if shield not active)
        if (!gameState.activeEffects.shield) {
            gameState.elements.enemies.forEach(enemy => {
                const $enemy = $(enemy.element);
                const enemyRect = {
                    x: parseInt($enemy.css('left')),
                    y: parseInt($enemy.css('top')),
                    width: 40,
                    height: 40
                };
                
                if (checkCollision(playerRect, enemyRect)) {
                    // Hit by enemy
                    takeDamage(15 + gameState.level * 3);
                    $enemy.remove();
                    gameState.elements.enemies = gameState.elements.enemies.filter(e => e.element !== enemy.element);
                    
                    // Create explosion effect
                    createExplosion(enemyRect.x + 20, enemyRect.y + 20, 40);
                }
            });
        }
        
        // Check powerup collisions
        gameState.elements.powerups.forEach(powerup => {
            const $powerup = $(powerup.element);
            const powerupRect = {
                x: parseInt($powerup.css('left')),
                y: parseInt($powerup.css('top')),
                width: 25,
                height: 25
            };
            
            if (checkCollision(playerRect, powerupRect)) {
                // Collect powerup
                collectPowerup(powerup);
            }
        });
    }
    
    // Check collision between two rectangles
    function checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    // Collect treasure
    function collectTreasure(treasure) {
        const $treasure = $(treasure.element);
        $treasure.remove();
        gameState.elements.treasures = gameState.elements.treasures.filter(t => t.element !== treasure.element);
        
        // Add to score
        gameState.score += 10 * gameState.multiplier;
        gameState.treasuresCollected++;
        updateScore();
        
        // Check for level up
        if (gameState.treasuresCollected >= 10 * gameState.level) {
            levelUp();
        }
        
        // Create collection effect
        createCollectionEffect($treasure);
    }
    
    // Take damage
    function takeDamage(amount) {
        gameState.health -= amount;
        updateHealth();
        
        // Shake screen
        $gameContainer.css('transform', 'translateX(5px)');
        setTimeout(() => {
            $gameContainer.css('transform', 'translateX(-5px)');
            setTimeout(() => {
                $gameContainer.css('transform', 'translateX(0)');
            }, 50);
        }, 50);
        
        // Flash player ship
        $playerShip.css('filter', 'drop-shadow(0 0 10px red)');
        setTimeout(() => {
            $playerShip.css('filter', 'drop-shadow(0 0 5px var(--secondary-color))');
        }, 200);
        
        // Check for game over
        if (gameState.health <= 0) {
            gameOver();
        }
    }
    
    // Collect powerup
    function collectPowerup(powerup) {
        const $powerup = $(powerup.element);
        $powerup.remove();
        gameState.elements.powerups = gameState.elements.powerups.filter(p => p.element !== powerup.element);
        
        // Add to powerup count
        gameState.powerups[powerup.type]++;
        updatePowerupDisplay();
        
        // Create collection effect
        createCollectionEffect($powerup);
    }
    
    // Use powerup
    function usePowerup(type) {
        if (gameState.powerups[type] <= 0) return;
        
        gameState.powerups[type]--;
        updatePowerupDisplay();
        
        switch (type) {
            case 'shield':
                activateShield();
                break;
            case 'magnet':
                activateMagnet();
                break;
            case 'bomb':
                activateBomb();
                break;
        }
    }
    
    // Activate shield
    function activateShield() {
        if (gameState.activeEffects.shield) return;
        
        gameState.activeEffects.shield = true;
        $playerShip.addClass('shield-active');
        
        // Shield lasts for 5 seconds
        setTimeout(() => {
            gameState.activeEffects.shield = false;
            $playerShip.removeClass('shield-active');
        }, 5000);
    }
    
    // Activate magnet
    function activateMagnet() {
        if (gameState.activeEffects.magnet) return;
        
        gameState.activeEffects.magnet = true;
        
        // Magnet lasts for 7 seconds
        setTimeout(() => {
            gameState.activeEffects.magnet = false;
        }, 7000);
    }
    
    // Apply magnet effect to treasures
    function applyMagnetEffect() {
        const playerCenter = {
            x: playerX + playerWidth / 2,
            y: playerY + playerHeight / 2
        };
        
        gameState.elements.treasures.forEach(treasure => {
            const $treasure = $(treasure.element);
            const treasureX = parseInt($treasure.css('left')) + 15;
            const treasureY = parseInt($treasure.css('top')) + 15;
            
            const dx = playerCenter.x - treasureX;
            const dy = playerCenter.y - treasureY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < gameState.settings.magnetRadius) {
                const strength = gameState.settings.magnetStrength * (1 - distance / gameState.settings.magnetRadius);
                const newX = parseInt($treasure.css('left')) + dx * strength / distance;
                const newY = parseInt($treasure.css('top')) + dy * strength / distance;
                
                $treasure.css({
                    left: newX + 'px',
                    top: newY + 'px'
                });
            }
        });
    }
    
    // Activate bomb
    function activateBomb() {
        // Destroy all enemies and asteroids on screen
        gameState.elements.enemies.forEach(enemy => {
            $(enemy.element).remove();
            createExplosion(
                parseInt($(enemy.element).css('left')) + 20,
                parseInt($(enemy.element).css('top')) + 20,
                60
            );
        });
        
        gameState.elements.asteroids.forEach(asteroid => {
            $(asteroid.element).remove();
            createExplosion(
                parseInt($(asteroid.element).css('left')) + asteroid.size/2,
                parseInt($(asteroid.element).css('top')) + asteroid.size/2,
                asteroid.size * 1.5
            );
        });
        
        gameState.elements.enemies = [];
        gameState.elements.asteroids = [];
        
        // Screen shake for bomb effect
        $gameContainer.css('transform', 'scale(1.1)');
        setTimeout(() => {
            $gameContainer.css('transform', 'scale(1)');
        }, 200);
    }
    
    // Level up
    function levelUp() {
        gameState.level++;
        gameState.multiplier = Math.floor(gameState.level / 2) + 1;
        gameState.treasuresCollected = 0;
        
        // Show level up animation
        $levelUpAnimation.removeClass('hidden');
        $levelUpAnimation.find('.level-up-text').text(`LEVEL ${gameState.level}!`);
        
        // Reset animation
        $levelUpAnimation.find('.level-up-text').css('animation', 'none');
        setTimeout(() => {
            $levelUpAnimation.find('.level-up-text').css('animation', 'levelUp 1.5s ease-out');
        }, 10);
        
        // Hide after animation
        setTimeout(() => {
            $levelUpAnimation.addClass('hidden');
        }, 1500);
        
        // Update UI
        updateScore();
    }
    
    // Game over
    function gameOver() {
        gameState.gameActive = false;
        
        // Cancel animation frame
        cancelAnimationFrame(animationFrame);
        
        // Clear spawn intervals
        spawnIntervals.forEach(interval => clearInterval(interval));
        spawnIntervals = [];
        
        // Update high score
        if (gameState.score > gameState.highScore) {
            gameState.highScore = gameState.score;
            localStorage.setItem('highScore', gameState.highScore);
        }
        
        // Show game over menu
        $finalScore.text(`Your Score: ${gameState.score}`);
        $highScore.text(`High Score: ${gameState.highScore}`);
        $gameOverMenu.removeClass('hidden');
    }
    
    // Pause game
    function pauseGame() {
        if (!gameState.gameActive) return;
        
        gameState.paused = true;
        $pauseMenu.removeClass('hidden');
        
        // Clear spawn intervals
        spawnIntervals.forEach(interval => clearInterval(interval));
        spawnIntervals = [];
    }
    
    // Resume game
    function resumeGame() {
        if (!gameState.gameActive) return;
        
        gameState.paused = false;
        $pauseMenu.addClass('hidden');
        
        // Restart spawners
        startSpawners();
        
        // Restart game loop
        gameLoop();
    }
    
    // Spawn treasure
    function spawnTreasure() {
        if (!gameState.gameActive || gameState.paused) return;
        
        const x = Math.random() * (gameWidth - 30);
        const $treasure = $('<div class="treasure"></div>');
        $gameContainer.append($treasure);
        $treasure.css({
            left: x + 'px',
            top: '-30px'
        });
        
        // Add to treasures array
        gameState.elements.treasures.push({
            element: $treasure[0]
        });
    }
    
    // Spawn asteroid
    function spawnAsteroid() {
        if (!gameState.gameActive || gameState.paused) return;
        
        const size = 30 + Math.random() * 30;
        const x = Math.random() * (gameWidth - size);
        const speedX = (Math.random() - 0.5) * 4;
        const speedY = 1 + Math.random() * 2 + gameState.level * 0.3;
        
        const $asteroid = $('<div class="asteroid"></div>');
        $gameContainer.append($asteroid);
        $asteroid.css({
            left: x + 'px',
            top: '-' + size + 'px',
            width: size + 'px',
            height: size + 'px',
            background: `linear-gradient(45deg, #${Math.floor(Math.random() * 0x999999).toString(16)}, #${Math.floor(Math.random() * 0x999999).toString(16)})`
        });
        
        // Add to asteroids array
        gameState.elements.asteroids.push({
            element: $asteroid[0],
            size: size,
            speedX: speedX,
            speedY: speedY
        });
    }
    
    // Spawn enemy
    function spawnEnemy() {
        if (!gameState.gameActive || gameState.paused) return;
        
        // Spawn from edges
        let x, y;
        if (Math.random() > 0.5) {
            // From top or bottom
            x = Math.random() * gameWidth;
            y = Math.random() > 0.5 ? -40 : gameHeight;
        } else {
            // From left or right
            x = Math.random() > 0.5 ? -40 : gameWidth;
            y = Math.random() * gameHeight;
        }
        
        const speed = 1 + Math.random() * 1 + gameState.level * 0.2;
        
        const $enemy = $('<div class="enemy"></div>');
        $gameContainer.append($enemy);
        $enemy.css({
            left: x + 'px',
            top: y + 'px'
        });
        
        // Add to enemies array
        gameState.elements.enemies.push({
            element: $enemy[0],
            speed: speed
        });
    }
    
    // Spawn powerup
    function spawnPowerup() {
        if (!gameState.gameActive || gameState.paused) return;
        if (Math.random() > 0.3) return; // 30% chance to spawn
        
        const types = ['shield', 'magnet', 'bomb'];
        const type = types[Math.floor(Math.random() * types.length)];
        const x = Math.random() * (gameWidth - 25);
        
        const $powerup = $(`<div class="powerup ${type}"></div>`);
        $gameContainer.append($powerup);
        $powerup.css({
            left: x + 'px',
            top: '-25px'
        });
        
        // Add to powerups array
        gameState.elements.powerups.push({
            element: $powerup[0],
            type: type
        });
    }
    
    // Create explosion effect
    function createExplosion(x, y, size) {
        const $explosion = $('<div class="explosion"></div>');
        $gameContainer.append($explosion);
        $explosion.css({
            left: x - size/2 + 'px',
            top: y - size/2 + 'px',
            width: size + 'px',
            height: size + 'px',
            background: `radial-gradient(circle, rgba(255,100,0,0.8) 0%, rgba(255,200,0,0.6) 50%, transparent 100%)`,
            borderRadius: '50%',
            position: 'absolute',
            zIndex: 10,
            animation: 'explosion 0.5s ease-out forwards'
        });
        
        setTimeout(() => {
            $explosion.remove();
        }, 500);
    }
    
    // Create collection effect
    function createCollectionEffect($element) {
        const $effect = $('<div class="collection-effect"></div>');
        $gameContainer.append($effect);
        
        const pos = $element.position();
        $effect.css({
            left: pos.left + 'px',
            top: pos.top + 'px',
            width: $element.width() + 'px',
            height: $element.height() + 'px',
            background: $element.css('background-color') || $element.css('background'),
            borderRadius: '50%',
            position: 'absolute',
            zIndex: 10,
            animation: 'collection 0.8s ease-out forwards'
        });
        
        setTimeout(() => {
            $effect.remove();
        }, 800);
    }
    
    // Update score display
    function updateScore() {
        $scoreDisplay.text(gameState.score);
        $multiplierDisplay.text(`x${gameState.multiplier}`);
    }
    
    // Update health display
    function updateHealth() {
        $healthFill.css('width', gameState.health + '%');
        
        // Change color based on health
        if (gameState.health < 30) {
            $healthFill.css('background', 'linear-gradient(to right, var(--danger-color), #ff0000)');
        } else if (gameState.health < 60) {
            $healthFill.css('background', 'linear-gradient(to right, var(--danger-color), #ff9900)');
        } else {
            $healthFill.css('background', 'linear-gradient(to right, var(--danger-color), #ffcc00)');
        }
    }
    
    // Update powerup display
    function updatePowerupDisplay() {
        $shieldPowerup.text(gameState.powerups.shield);
        $magnetPowerup.text(gameState.powerups.magnet);
        $bombPowerup.text(gameState.powerups.bomb);
    }
    
    // Event listeners
    $(document).on('mousemove touchmove', function(e) {
        if (!gameState.gameActive || gameState.paused) return;
        
        let clientX, clientY;
        
        if (e.type === 'touchmove') {
            e.preventDefault();
            clientX = e.originalEvent.touches[0].clientX;
            clientY = e.originalEvent.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }
        
        const containerOffset = $gameContainer.offset();
        playerX = clientX - containerOffset.left - playerWidth / 2;
        playerY = clientY - containerOffset.top - playerHeight / 2;
        
        // Constrain to game area
        playerX = Math.max(0, Math.min(gameWidth - playerWidth, playerX));
        playerY = Math.max(0, Math.min(gameHeight - playerHeight, playerY));
        
        $playerShip.css({
            left: playerX + 'px',
            top: playerY + 'px'
        });
    });
    
    // Powerup click handlers
    $shieldPowerup.on('click touchstart', function() {
        usePowerup('shield');
    });
    
    $magnetPowerup.on('click touchstart', function() {
        usePowerup('magnet');
    });
    
    $bombPowerup.on('click touchstart', function() {
        usePowerup('bomb');
    });
    
    // Menu button handlers
    $('.start-btn').on('click', function() {
        initGame();
    });
    
    $('.resume-btn').on('click', function() {
        resumeGame();
    });
    
    $('.restart-btn').on('click', function() {
        initGame();
    });
    
    // Pause game on ESC
    $(document).on('keydown', function(e) {
        if (e.key === 'Escape' && gameState.gameActive) {
            if (gameState.paused) {
                resumeGame();
            } else {
                pauseGame();
            }
        }
    });
    
    // Initialize game menu
    $highScore.text(`High Score: ${gameState.highScore}`);
});