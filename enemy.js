class Enemy {
    constructor(path, type = 'normal') {
        this.path = path;
        this.pathIndex = 0;
        this.x = path[0].x;
        this.y = path[0].y;
        this.type = type;
        
        this.setStats();
        
        this.currentHealth = this.maxHealth;
        this.speed = this.baseSpeed;
        this.slowEffect = 0;
        this.slowDuration = 0;
        this.isDead = false;
        this.reachedEnd = false;
        this.reward = this.calculateReward();
        this.counted = false;
        this.stuckTimer = 0;
        this.lastX = this.x;
        this.lastY = this.y;
    }
    
    setStats() {
        const types = {
            normal: {
                maxHealth: 100,
                baseSpeed: 1.5,
                size: 15,
                color: '#e74c3c',
                baseReward: 10
            },
            fast: {
                maxHealth: 60,
                baseSpeed: 3,
                size: 12,
                color: '#f39c12',
                baseReward: 15
            },
            tank: {
                maxHealth: 300,
                baseSpeed: 0.8,
                size: 20,
                color: '#9b59b6',
                baseReward: 25
            },
            boss: {
                maxHealth: 1000,
                baseSpeed: 0.5,
                size: 30,
                color: '#c0392b',
                baseReward: 100
            },
            swarm: {
                maxHealth: 30,
                baseSpeed: 2.5,
                size: 10,
                color: '#1abc9c',
                baseReward: 5
            }
        };
        
        const stats = types[this.type] || types.normal;
        Object.assign(this, stats);
    }
    
    calculateReward() {
        return Math.floor(this.baseReward * (this.maxHealth / 100));
    }
    
    update(deltaTime) {
        if (this.isDead || this.reachedEnd) return;
        
        if (this.slowDuration > 0) {
            this.slowDuration -= deltaTime;
            if (this.slowDuration <= 0) {
                this.slowEffect = 0;
                this.speed = this.baseSpeed;
            }
        }
        
        if (this.pathIndex < this.path.length - 1) {
            const target = this.path[this.pathIndex + 1];
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            const moveDistance = this.speed * deltaTime;
            
            if (dist <= moveDistance) {
                this.x = target.x;
                this.y = target.y;
                this.pathIndex++;
                
                if (this.pathIndex >= this.path.length - 1) {
                    this.reachedEnd = true;
                }
            } else {
                const ratio = moveDistance / dist;
                this.x += dx * ratio;
                this.y += dy * ratio;
            }
        } else {
            this.reachedEnd = true;
        }
        
        const moveThreshold = 0.1;
        const actualMoveDist = Utils.distance(this.x, this.y, this.lastX, this.lastY);
        
        if (actualMoveDist > moveThreshold) {
            this.stuckTimer = 0;
            this.lastX = this.x;
            this.lastY = this.y;
        } else {
            this.stuckTimer += deltaTime;
        }
        
        if (this.stuckTimer > 2) {
            this.pathIndex++;
            if (this.pathIndex < this.path.length) {
                this.x = this.path[this.pathIndex].x;
                this.y = this.path[this.pathIndex].y;
                this.lastX = this.x;
                this.lastY = this.y;
            }
            this.stuckTimer = 0;
        }
    }
    
    takeDamage(damage) {
        this.currentHealth -= damage;
        
        if (this.currentHealth <= 0) {
            this.isDead = true;
            return true;
        }
        return false;
    }
    
    applySlow(effect, duration) {
        const maxSlow = 0.7;
        const effectiveSlow = Math.min(effect, maxSlow);
        
        if (effectiveSlow > this.slowEffect) {
            this.slowEffect = effectiveSlow;
            this.slowDuration = duration;
            this.speed = this.baseSpeed * (1 - effectiveSlow);
        }
    }
    
    draw(ctx) {
        if (this.isDead) return;
        
        ctx.save();
        
        if (this.slowDuration > 0) {
            ctx.fillStyle = 'rgba(52, 152, 219, 0.3)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size + 5, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        if (this.type === 'boss') {
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('👑', this.x, this.y);
        }
        
        const barWidth = this.size * 2;
        const barHeight = 4;
        const barX = this.x - barWidth / 2;
        const barY = this.y - this.size - 10;
        
        Utils.drawHealthBar(ctx, barX, barY, barWidth, barHeight, 
            this.currentHealth, this.maxHealth);
        
        ctx.restore();
    }
}
