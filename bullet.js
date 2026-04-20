class Bullet {
    constructor(x, y, target, damage, speed, type, splashRadius = 0, slowEffect = 0, slowDuration = 0) {
        this.x = x;
        this.y = y;
        this.target = target;
        this.damage = damage;
        this.speed = speed;
        this.type = type;
        this.splashRadius = splashRadius;
        this.slowEffect = slowEffect;
        this.slowDuration = slowDuration;
        this.isDead = false;
        this.size = this.getSize();
        this.color = this.getColor();
        
        this.targetX = target ? target.x : x;
        this.targetY = target ? target.y : y;
        this.lastTargetPos = target ? { x: target.x, y: target.y } : null;
    }
    
    getSize() {
        const sizes = {
            arrow: 5,
            cannon: 8,
            ice: 6,
            laser: 0
        };
        return sizes[this.type] || 5;
    }
    
    getColor() {
        const colors = {
            arrow: '#2ecc71',
            cannon: '#e74c3c',
            ice: '#3498db',
            laser: '#9b59b6'
        };
        return colors[this.type] || '#fff';
    }
    
    update(deltaTime, enemies) {
        if (this.isDead) return;
        
        if (this.target && !this.target.isDead) {
            this.targetX = this.target.x;
            this.targetY = this.target.y;
            this.lastTargetPos = { x: this.target.x, y: this.target.y };
        }
        
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < this.speed * deltaTime + 5) {
            this.x = this.targetX;
            this.y = this.targetY;
            
            if (this.target && !this.target.isDead) {
                this.hit(enemies);
            } else {
                this.findNewTarget(enemies);
            }
            return;
        }
        
        const moveX = (dx / dist) * this.speed * deltaTime;
        const moveY = (dy / dist) * this.speed * deltaTime;
        this.x += moveX;
        this.y += moveY;
    }
    
    findNewTarget(enemies) {
        let closestEnemy = null;
        let closestDist = 100;
        
        for (const enemy of enemies) {
            if (enemy.isDead || enemy.reachedEnd) continue;
            
            const dist = Utils.distance(this.x, this.y, enemy.x, enemy.y);
            if (dist < closestDist) {
                closestDist = dist;
                closestEnemy = enemy;
            }
        }
        
        if (closestEnemy) {
            this.target = closestEnemy;
            this.targetX = closestEnemy.x;
            this.targetY = closestEnemy.y;
        } else {
            this.isDead = true;
        }
    }
    
    hit(enemies) {
        if (!this.target || this.target.isDead) {
            this.isDead = true;
            return;
        }
        
        if (this.splashRadius > 0) {
            this.splashDamage(enemies);
        } else {
            this.target.takeDamage(this.damage);
            
            if (this.slowEffect > 0 && this.target) {
                this.target.applySlow(this.slowEffect, this.slowDuration);
            }
        }
        
        this.isDead = true;
    }
    
    splashDamage(enemies) {
        const explosionX = this.x;
        const explosionY = this.y;
        
        for (const enemy of enemies) {
            if (enemy.isDead) continue;
            
            const dist = Utils.distance(explosionX, explosionY, enemy.x, enemy.y);
            
            if (dist <= this.splashRadius) {
                let damageMultiplier;
                if (dist < 5) {
                    damageMultiplier = 1;
                } else {
                    damageMultiplier = 1 - (dist / this.splashRadius) * 0.5;
                }
                enemy.takeDamage(this.damage * damageMultiplier);
                
                if (this.slowEffect > 0) {
                    enemy.applySlow(this.slowEffect, this.slowDuration);
                }
            }
        }
    }
    
    draw(ctx) {
        if (this.isDead) return;
        
        ctx.save();
        
        if (this.type === 'cannon') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(231, 76, 60, 0.3)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size + 3, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'ice') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y - this.size);
            ctx.lineTo(this.x + this.size, this.y);
            ctx.lineTo(this.x, this.y + this.size);
            ctx.lineTo(this.x - this.size, this.y);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}
