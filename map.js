class GameMap {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        this.cellSize = 40;
        this.cols = Math.floor(this.width / this.cellSize);
        this.rows = Math.floor(this.height / this.cellSize);
        
        this.grid = [];
        this.path = [];
        this.towerGrid = [];
        
        this.init();
    }
    
    init() {
        for (let row = 0; row < this.rows; row++) {
            this.grid[row] = [];
            this.towerGrid[row] = [];
            for (let col = 0; col < this.cols; col++) {
                this.grid[row][col] = 0;
                this.towerGrid[row][col] = null;
            }
        }
        
        this.generatePath();
    }
    
    generatePath() {
        const pathPoints = [
            {col: 0, row: 3},
            {col: 3, row: 3},
            {col: 3, row: 6},
            {col: 7, row: 6},
            {col: 7, row: 2},
            {col: 12, row: 2},
            {col: 12, row: 8},
            {col: 5, row: 8},
            {col: 5, row: 11},
            {col: 18, row: 11}
        ];
        
        for (let i = 0; i < pathPoints.length; i++) {
            const point = pathPoints[i];
            const pixelPos = this.getPixelFromCell(point.col, point.row);
            this.path.push({
                x: pixelPos.x,
                y: pixelPos.y,
                col: point.col,
                row: point.row
            });
            
            this.grid[point.row][point.col] = 1;
            
            if (i < pathPoints.length - 1) {
                const next = pathPoints[i + 1];
                
                if (next.col !== point.col) {
                    const startCol = Math.min(point.col, next.col);
                    const endCol = Math.max(point.col, next.col);
                    for (let col = startCol; col <= endCol; col++) {
                        this.grid[point.row][col] = 1;
                    }
                }
                
                if (next.row !== point.row) {
                    const startRow = Math.min(point.row, next.row);
                    const endRow = Math.max(point.row, next.row);
                    for (let row = startRow; row <= endRow; row++) {
                        this.grid[row][point.col] = 1;
                    }
                }
            }
        }
    }
    
    getPixelFromCell(col, row) {
        return {
            x: col * this.cellSize + this.cellSize / 2,
            y: row * this.cellSize + this.cellSize / 2
        };
    }
    
    getCellFromPixel(x, y) {
        return {
            col: Math.floor(x / this.cellSize),
            row: Math.floor(y / this.cellSize)
        };
    }
    
    canPlaceTower(col, row) {
        if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
            return false;
        }
        
        if (this.grid[row][col] === 1) {
            return false;
        }
        
        if (this.towerGrid[row][col] !== null) {
            return false;
        }
        
        return true;
    }
    
    placeTower(col, row, tower) {
        this.towerGrid[row][col] = tower;
    }
    
    removeTower(col, row) {
        this.towerGrid[row][col] = null;
    }
    
    draw() {
        this.drawBackground();
        this.drawGrid();
        this.drawPath();
    }
    
    drawBackground() {
        this.ctx.fillStyle = '#2c3e50';
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
    
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        for (let col = 0; col <= this.cols; col++) {
            this.ctx.beginPath();
            this.ctx.moveTo(col * this.cellSize, 0);
            this.ctx.lineTo(col * this.cellSize, this.height);
            this.ctx.stroke();
        }
        
        for (let row = 0; row <= this.rows; row++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, row * this.cellSize);
            this.ctx.lineTo(this.width, row * this.cellSize);
            this.ctx.stroke();
        }
    }
    
    drawPath() {
        this.ctx.strokeStyle = '#f39c12';
        this.ctx.lineWidth = this.cellSize * 0.8;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        this.ctx.beginPath();
        this.ctx.moveTo(this.path[0].x, this.path[0].y);
        
        for (let i = 1; i < this.path.length; i++) {
            this.ctx.lineTo(this.path[i].x, this.path[i].y);
        }
        
        this.ctx.stroke();
        
        this.ctx.strokeStyle = '#e67e22';
        this.ctx.lineWidth = this.cellSize * 0.6;
        this.ctx.stroke();
        
        this.drawPathPoints();
    }
    
    drawPathPoints() {
        for (const point of this.path) {
            this.ctx.fillStyle = '#fff';
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
    
    drawHoverCell(col, row, canPlace) {
        const x = col * this.cellSize;
        const y = row * this.cellSize;
        
        this.ctx.fillStyle = canPlace ? 'rgba(46, 204, 113, 0.3)' : 'rgba(231, 76, 60, 0.3)';
        this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
        
        this.ctx.strokeStyle = canPlace ? '#2ecc71' : '#e74c3c';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x, y, this.cellSize, this.cellSize);
    }
}
