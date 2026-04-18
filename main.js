class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.gameMap = new GameMap(this.canvas);
        this.waveManager = new WaveManager();
        this.towers = [];
        this.bullets = [];
        
        this.gold = 100;
        this.lives = 20;
        this.score = 0;
        this.selectedTower = null;
        this.hoveredCell = null;
        this.isGameOver = false;
        this.isPaused = false;
        
        this.lastTime = 0;
        this.deltaTime = 0;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updateUI();
        this.gameLoop(0);
    }
    
    setupEventListeners() {
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            this.hoveredCell = this.gameMap.getCellFromPixel(x, y);
        });
        
        this.canvas.addEventListener('click', (e) => {
            if (this.isGameOver || !this.selectedTower) return;
            
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const cell = this.gameMap.getCellFromPixel(x, y);
            this.placeTower(cell.col, cell.row);
        });
        
        document.querySelectorAll('.tower-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const type = e.currentTarget.dataset.tower;
                this.selectTower(type);
            });
        });
        
        document.getElementById('startWave').addEventListener('click', () => {
            this.startWave();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restart();
        });
    }
    
    selectTower(type) {
        const costs = {
            arrow: 50,
            cannon: 100,
            ice: 75,
            laser: 150
        };
        
        if (this.gold >= costs[type]) {
            document.querySelectorAll('.tower-btn').forEach(btn => {
                btn.classList.remove('selected');
            });
            
            document.querySelector(`[data-tower="${type}"]`).classList.add('selected');
            this.selectedTower = type;
        }
    }
    
    placeTower(col, row) {
        if (!this.selectedTower) return;
        
        const costs = {
            arrow: 50,
            cannon: 100,
            ice: 75,
            laser: 150
        };
        
        const cost = costs[this.selectedTower];
        
        if (this.gold < cost) {
            return;
        }
        
        if (!this.gameMap.canPlaceTower(col, row)) {
            return;
        }
        
        const pos = this.gameMap.getPixelFromCell(col, row);
        const tower = new Tower(pos.x, pos.y, this.selectedTower, this.gameMap);
        
        this.towers.push(tower);
        this.gameMap.placeTower(col, row, tower);
        
        this.gold -= cost;
        this.updateUI();
    }
    
    startWave() {
        if (this.waveManager.waveInProgress) return;
        
        this.waveManager.startWave(this.gameMap.path);
        document.getElementById('startWave').disabled = true;
    }
    
    update(deltaTime) {
        if (this.isGameOver || this.isPaused) return;
        
        this.waveManager.update(deltaTime);
        
        for (const enemy of this.waveManager.enemies) {
            enemy.update(deltaTime);
        }
        
        const activeEnemies = this.waveManager.getActiveEnemies();
        
        for (const tower of this.towers) {
            tower.update(deltaTime, activeEnemies, this.bullets);
        }
        
        for (const bullet of this.bullets) {
            bullet.update(deltaTime, activeEnemies);
        }
        
        this.bullets = this.bullets.filter(b => !b.isDead);
        
        const deadEnemies = this.waveManager.removeDeadEnemies();
        for (const enemy of deadEnemies) {
            this.gold += enemy.reward;
            this.score += enemy.reward * 10;
        }
        
        const reachedEnemies = this.waveManager.getEnemiesReachedEnd();
        for (const enemy of reachedEnemies) {
            this.lives -= 1;
            enemy.counted = true;
        }
        this.waveManager.markEnemiesCounted();
        
        if (this.waveManager.isWaveComplete()) {
            const waveBonus = this.waveManager.currentWave * 50;
            this.gold += waveBonus;
            document.getElementById('startWave').disabled = false;
        }
        
        if (this.lives <= 0) {
            this.gameOver();
        }
        
        this.updateUI();
    }
    
    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.gameMap.draw();
        
        if (this.hoveredCell && this.selectedTower) {
            const canPlace = this.gameMap.canPlaceTower(
                this.hoveredCell.col, 
                this.hoveredCell.row
            );
            this.gameMap.drawHoverCell(
                this.hoveredCell.col, 
                this.hoveredCell.row, 
                canPlace
            );
            
            if (canPlace) {
                const pos = this.gameMap.getPixelFromCell(
                    this.hoveredCell.col, 
                    this.hoveredCell.row
                );
                this.drawTowerPreview(pos.x, pos.y);
            }
        }
        
        for (const tower of this.towers) {
            tower.draw(this.ctx);
        }
        
        for (const enemy of this.waveManager.enemies) {
            enemy.draw(this.ctx);
        }
        
        for (const bullet of this.bullets) {
            bullet.draw(this.ctx);
        }
        
        this.drawWaveProgress();
    }
    
    drawTowerPreview(x, y) {
        const ranges = {
            arrow: 150,
            cannon: 120,
            ice: 130,
            laser: 180
        };
        
        const colors = {
            arrow: '#2ecc71',
            cannon: '#e74c3c',
            ice: '#3498db',
            laser: '#9b59b6'
        };
        
        const range = ranges[this.selectedTower];
        const color = colors[this.selectedTower];
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.beginPath();
        this.ctx.arc(x, y, range, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = color;
        this.ctx.globalAlpha = 0.5;
        this.ctx.beginPath();
        this.ctx.arc(x, y, 18, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.globalAlpha = 1;
    }
    
    drawWaveProgress() {
        if (!this.waveManager.waveInProgress) return;
        
        const progress = this.waveManager.getWaveProgress();
        const barWidth = 200;
        const barHeight = 10;
        const x = this.canvas.width / 2 - barWidth / 2;
        const y = 10;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(x, y, barWidth, barHeight);
        
        this.ctx.fillStyle = '#f39c12';
        this.ctx.fillRect(x, y, barWidth * progress, barHeight);
        
        this.ctx.strokeStyle = '#fff';
        this.ctx.strokeRect(x, y, barWidth, barHeight);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(
            `波次 ${this.waveManager.currentWave} 进度: ${Math.floor(progress * 100)}%`,
            this.canvas.width / 2,
            y + barHeight + 15
        );
    }
    
    updateUI() {
        document.getElementById('gold').textContent = this.gold;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('wave').textContent = this.waveManager.currentWave;
        document.getElementById('score').textContent = this.score;
        
        const costs = {
            arrow: 50,
            cannon: 100,
            ice: 75,
            laser: 150
        };
        
        document.querySelectorAll('.tower-btn').forEach(btn => {
            const type = btn.dataset.tower;
            btn.disabled = this.gold < costs[type];
        });
    }
    
    gameOver() {
        this.isGameOver = true;
        
        document.getElementById('finalWave').textContent = this.waveManager.currentWave;
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOver').style.display = 'flex';
    }
    
    restart() {
        this.gold = 100;
        this.lives = 20;
        this.score = 0;
        this.isGameOver = false;
        this.towers = [];
        this.bullets = [];
        this.waveManager = new WaveManager();
        this.selectedTower = null;
        
        document.getElementById('gameOver').style.display = 'none';
        document.getElementById('startWave').disabled = false;
        document.querySelectorAll('.tower-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        this.updateUI();
    }
    
    gameLoop(currentTime) {
        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        if (this.deltaTime > 0.1) {
            this.deltaTime = 0.1;
        }
        
        this.update(this.deltaTime);
        this.draw();
        
        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

window.onload = () => {
    new Game();
};
