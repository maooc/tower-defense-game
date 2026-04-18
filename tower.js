class Tower {
    constructor(x, y, type, gameMap) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.gameMap = gameMap;
        this.level = 1;
        this.kills = 0;
        this.totalDamage = 0;
        
        this.setStats();
        
        this.target = null;
        this.cooldown = 0;
        this.angle = 0;
        this.laserActive = false;
        this.laserTarget = null;
    }
    
    setStats() {
        const types = {
            arrow: {
                range: 150,
                damage: 25,
                fireRate: 0.8,
                cost: 50,
                color: '#2ecc71',
                bulletSpeed: 8,
                bulletType: 'arrow',
                splashRadius: 0
            },
            cannon: {
                range: 120,
                damage: 60,
                fireRate: 2,
                cost: 100,
                color: '#e74c3c',
                bulletSpeed: 5,
                bulletType: 'cannon',
                splashRadius: 50
            },
            ice: {
                range: 130,
                damage: 15,
                fireRate: 1,
                cost: 75,
                color: '#3498db',
                bulletSpeed: 6,
                bulletType: 'ice',
                slowEffect: 0.5,
                slowDuration: 2
            },
            laser: {
                range: 180,
                damage: 40,
                fireRate: 0.1,
                cost: 150,
                color: '#9b59b6',
                bulletSpeed: 0,
                bulletType: 'laser',
                pierce: true
            }
        };
        
        const stats = types[this.type] || types.arrow;
        Object.assign(this, stats);
    }
    
    findTarget(enemies) {
        let bestTarget = null;
        let bestScore = -Infinity;
        
        for (const enemy of enemies) {
            if (enemy.reachedEnd) continue;
            
            const dist = Utils.distance(this.x, this.y, enemy.x, enemy.y);
            
            if (dist > this.range) continue;
            
            const distToEnd = this.gameMap.path.length - enemy.pathIndex;
            const healthRatio = enemy.currentHealth / enemy.maxHealth;
            
            let score;
            if (enemy.isDead) {
                score = 1000 + distToEnd * 10;
            } else {
                score = distToEnd * 10 - dist * 0.5 + healthRatio * 50;
            }
            
            if (score > bestScore) {
                bestScore = score;
                bestTarget = enemy;
            }
        }
        
        this.target = bestTarget;
        return bestTarget;
    }
    
    update(deltaTime, enemies, bullets) {
        this.cooldown -= deltaTime;
        
        this.findTarget(enemies);
        
        if (this.target) {
            this.angle = Utils.angle(this.x, this.y, this.target.x, this.target.y);
            
            if (this.bulletType === 'laser') {
                this.laserActive = true;
                this.laserTarget = this.target;
                
                if (this.cooldown <= 0) {
                    this.fireLaser(enemies);
                    this.cooldown = this.fireRate;
                }
            } else {
                this.laserActive = false;
                
                if (this.cooldown <= 0) {
                    this.fire(bullets);
                    this.cooldown = this.fireRate;
                }
            }
        } else {
            this.laserActive = false;
            this.laserTarget = null;
        }
    }
    
    fire(bullets) {
        if (!this.target) return;
        
        const bullet = new Bullet(
            this.x,
            this.y,
            this.target,
            this.damage,
            this.bulletSpeed,
            this.bulletType,
            this.splashRadius,
            this.slowEffect,
            this.slowDuration
        );
        
        bullets.push(bullet);
    }
    
    fireLaser(enemies) {
        if (!this.target) return;
        
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const dirX = dx / dist;
        const dirY = dy / dist;
        
        for (const enemy of enemies) {
            if (enemy.isDead || enemy.reachedEnd) continue;
            
            const ex = enemy.x - this.x;
            const ey = enemy.y - this.y;
            
            const proj = ex * dirX + ey * dirY;
            
            if (proj < 0 || proj > this.range) continue;
            
            const closestX = this.x + dirX * proj;
            const closestY = this.y + dirY * proj;
            
            const distToLine = Utils.distance(enemy.x, enemy.y, closestX, closestY);
            
            if (distToLine < enemy.size + 5) {
                const wasDead = enemy.isDead;
                enemy.takeDamage(this.damage);
                this.totalDamage += this.damage;
                
                if (!wasDead && enemy.isDead) {
                    this.kills++;
                }
            }
        }
    }
    
    upgrade() {
        this.level++;
        this.damage *= 1.3;
        this.range *= 1.1;
        this.fireRate *= 0.9;
    }
    
    draw(ctx) {
        ctx.save();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, -3, 20, 6);
        
        ctx.restore();
        
        if (this.laserActive && this.laserTarget) {
            this.drawLaser(ctx);
        }
        
        this.drawLevel(ctx);
    }
    
    drawLaser(ctx) {
        ctx.save();
        
        const gradient = ctx.createLinearGradient(
            this.x, this.y, 
            this.laserTarget.x, this.laserTarget.y
        );
        gradient.addColorStop(0, this.color);
        gradient.addColorStop(1, 'rgba(155, 89, 182, 0)');
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.8;
        
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.laserTarget.x, this.laserTarget.y);
        ctx.stroke();
        
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5;
        ctx.stroke();
        
        ctx.restore();
    }
    
    drawLevel(ctx) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.level, this.x, this.y);
    }
    
    getUpgradeCost() {
        return Math.floor(this.cost * 0.6 * this.level);
    }
}
