class WaveManager {
    constructor() {
        this.currentWave = 0;
        this.enemies = [];
        this.spawnQueue = [];
        this.spawnTimer = 0;
        this.spawnInterval = 0.8;
        this.waveInProgress = false;
        this.enemiesSpawned = 0;
        this.totalEnemiesInWave = 0;
        this.enemiesDefeated = 0;
        this.enemiesReachedEndCount = 0;
        
        this.waveConfigs = this.generateWaveConfigs();
    }
    
    generateWaveConfigs() {
        const configs = [];
        
        for (let i = 1; i <= 50; i++) {
            const config = {
                wave: i,
                enemies: []
            };
            
            const baseCount = 5 + Math.floor(i * 1.5);
            const healthMultiplier = 1 + (i - 1) * 0.15;
            
            if (i % 10 === 0) {
                config.enemies.push({type: 'boss', count: 1, healthMult: healthMultiplier});
                config.enemies.push({type: 'tank', count: 3, healthMult: healthMultiplier});
                config.enemies.push({type: 'normal', count: baseCount, healthMult: healthMultiplier});
            } else if (i % 5 === 0) {
                config.enemies.push({type: 'tank', count: 2, healthMult: healthMultiplier});
                config.enemies.push({type: 'fast', count: Math.floor(baseCount / 2), healthMult: healthMultiplier});
                config.enemies.push({type: 'normal', count: baseCount, healthMult: healthMultiplier});
            } else {
                config.enemies.push({type: 'normal', count: baseCount, healthMult: healthMultiplier});
                
                if (i > 3) {
                    config.enemies.push({type: 'fast', count: Math.floor(i / 3), healthMult: healthMultiplier});
                }
                
                if (i > 7) {
                    config.enemies.push({type: 'tank', count: Math.floor(i / 7), healthMult: healthMultiplier});
                }
                
                if (i > 5) {
                    config.enemies.push({type: 'swarm', count: Math.floor(i / 2), healthMult: healthMultiplier});
                }
            }
            
            configs.push(config);
        }
        
        return configs;
    }
    
    startWave(path) {
        if (this.waveInProgress) return false;
        
        this.currentWave++;
        this.waveInProgress = true;
        this.enemiesSpawned = 0;
        this.enemiesDefeated = 0;
        this.enemiesReachedEndCount = 0;
        this.spawnQueue = [];
        
        const config = this.waveConfigs[Math.min(this.currentWave - 1, this.waveConfigs.length - 1)];
        
        for (const enemyConfig of config.enemies) {
            for (let i = 0; i < enemyConfig.count; i++) {
                this.spawnQueue.push({
                    type: enemyConfig.type,
                    healthMult: enemyConfig.healthMult,
                    path: path
                });
            }
        }
        
        this.totalEnemiesInWave = this.spawnQueue.length;
        this.spawnTimer = 0;
        
        return true;
    }
    
    update(deltaTime) {
        if (!this.waveInProgress) return;
        
        this.spawnTimer += deltaTime;
        
        if (this.spawnTimer >= this.spawnInterval && this.spawnQueue.length > 0) {
            const spawnData = this.spawnQueue.shift();
            const enemy = new Enemy(spawnData.path, spawnData.type);
            enemy.maxHealth *= spawnData.healthMult;
            enemy.currentHealth = enemy.maxHealth;
            enemy.reward = Math.floor(enemy.reward * spawnData.healthMult);
            
            this.enemies.push(enemy);
            this.enemiesSpawned++;
            this.spawnTimer = 0;
        }
        
        if (this.spawnQueue.length === 0 && this.enemies.every(e => e.isDead || e.reachedEnd)) {
            this.waveInProgress = false;
        }
    }
    
    getActiveEnemies() {
        return this.enemies.filter(e => !e.isDead && !e.reachedEnd);
    }
    
    removeDeadEnemies() {
        const deadEnemies = this.enemies.filter(e => e.isDead);
        this.enemiesDefeated += deadEnemies.length;
        this.enemies = this.enemies.filter(e => !e.isDead);
        return deadEnemies;
    }

    getEnemiesReachedEnd() {
        const reachedEnemies = this.enemies.filter(e => e.reachedEnd && !e.counted);
        this.enemiesReachedEndCount += reachedEnemies.length;
        return reachedEnemies;
    }
    
    markEnemiesCounted() {
        this.enemies.forEach(e => {
            if (e.reachedEnd) e.counted = true;
        });
    }
    
    isWaveComplete() {
        return !this.waveInProgress && this.currentWave > 0;
    }
    
    getWaveProgress() {
        if (this.totalEnemiesInWave === 0) return 0;
        const currentReachedEnd = this.enemies.filter(e => e.reachedEnd && !e.counted).length;
        const defeated = this.enemiesDefeated + this.enemiesReachedEndCount + currentReachedEnd;
        return Math.min(defeated / this.totalEnemiesInWave, 1);
    }
    
    reset() {
        this.currentWave = 0;
        this.enemies = [];
        this.spawnQueue = [];
        this.spawnTimer = 0;
        this.waveInProgress = false;
        this.enemiesSpawned = 0;
        this.totalEnemiesInWave = 0;
        this.enemiesDefeated = 0;
        this.enemiesReachedEndCount = 0;
    }
}
