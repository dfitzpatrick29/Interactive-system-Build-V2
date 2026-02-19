// CURSOR FIELDS v2
// Single input: cursor movement creates vector field that particles flow through

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: false });

// Setup
let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    
    ctx.scale(dpr, dpr);
}

resize();
window.addEventListener('resize', resize);

// Mouse tracking
let mouseX = width / 2;
let mouseY = height / 2;
let prevMouseX = mouseX;
let prevMouseY = mouseY;
let mouseVelocityX = 0;
let mouseVelocityY = 0;

// Custom cursor
const cursorEl = document.createElement('div');
cursorEl.className = 'cursor';
document.body.appendChild(cursorEl);

document.addEventListener('mousemove', (e) => {
    // Update custom cursor
    cursorEl.style.left = e.clientX + 'px';
    cursorEl.style.top = e.clientY + 'px';
    
    // Track velocity
    prevMouseX = mouseX;
    prevMouseY = mouseY;
    mouseX = e.clientX;
    mouseY = e.clientY;
    
    mouseVelocityX = mouseX - prevMouseX;
    mouseVelocityY = mouseY - prevMouseY;
});

// Info panel toggle
const infoToggle = document.getElementById('info-toggle');
const infoPanel = document.getElementById('info-panel');
const closeBtn = document.getElementById('close-btn');

infoToggle.addEventListener('click', () => {
    infoPanel.classList.remove('hidden');
    infoToggle.classList.add('open');
});

closeBtn.addEventListener('click', () => {
    infoPanel.classList.add('hidden');
    infoToggle.classList.remove('open');
});

// Close panel when clicking outside content
infoPanel.addEventListener('click', (e) => {
    if (e.target === infoPanel) {
        infoPanel.classList.add('hidden');
        infoToggle.classList.remove('open');
    }
});

// Particle system
class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.life = 1;
        this.maxLife = 1;
        this.size = 2;
        this.trail = [];
        this.trailLength = 8;
    }
    
    update() {
        // Calculate vector field influence from cursor
        const dx = this.x - mouseX;
        const dy = this.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Field strength decays with distance
        const fieldStrength = Math.max(0, 1 - dist / 300);
        
        // Perpendicular flow (creates swirling motion)
        const perpX = -dy / dist;
        const perpY = dx / dist;
        
        // Radial component (push away from cursor)
        const radialX = dx / dist;
        const radialY = dy / dist;
        
        // Combine forces
        const flowX = perpX * fieldStrength * 2 + radialX * fieldStrength * 0.5;
        const flowY = perpY * fieldStrength * 2 + radialY * fieldStrength * 0.5;
        
        // Add cursor velocity influence
        const velocityInfluence = Math.sqrt(mouseVelocityX ** 2 + mouseVelocityY ** 2) / 10;
        this.vx += flowX + mouseVelocityX * 0.1 * fieldStrength;
        this.vy += flowY + mouseVelocityY * 0.1 * fieldStrength;
        
        // Friction
        this.vx *= 0.95;
        this.vy *= 0.95;
        
        // Apply velocity
        this.x += this.vx;
        this.y += this.vy;
        
        // Store trail
        this.trail.unshift({ x: this.x, y: this.y });
        if (this.trail.length > this.trailLength + Math.floor(velocityInfluence)) {
            this.trail.pop();
        }
        
        // Wrap around screen edges
        if (this.x < 0) this.x = width;
        if (this.x > width) this.x = 0;
        if (this.y < 0) this.y = height;
        if (this.y > height) this.y = 0;
        
        // Life decay
        this.life *= 0.998;
        if (this.life < 0.1) {
            this.life = 1;
            // Respawn in random position
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.vx = 0;
            this.vy = 0;
            this.trail = [];
        }
    }
    
    draw() {
        // Draw trail
        if (this.trail.length > 1) {
            ctx.strokeStyle = '#ff3300';
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.3 * this.life;
            
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                const alpha = (1 - i / this.trail.length) * 0.5;
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
        
        // Draw particle
        ctx.fillStyle = '#ff3300';
        ctx.globalAlpha = this.life;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// Field visualization (optional grid showing vector field)
class FieldGrid {
    constructor() {
        this.gridSize = 40;
        this.showGrid = false; // Toggle this to see the field
    }
    
    draw() {
        if (!this.showGrid) return;
        
        ctx.strokeStyle = 'rgba(255, 51, 0, 0.1)';
        ctx.lineWidth = 1;
        
        for (let x = 0; x < width; x += this.gridSize) {
            for (let y = 0; y < height; y += this.gridSize) {
                const dx = x - mouseX;
                const dy = y - mouseY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const fieldStrength = Math.max(0, 1 - dist / 300);
                
                if (fieldStrength > 0.1) {
                    const perpX = -dy / dist;
                    const perpY = dx / dist;
                    
                    const length = fieldStrength * 15;
                    const endX = x + perpX * length;
                    const endY = y + perpY * length;
                    
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(endX, endY);
                    ctx.stroke();
                }
            }
        }
    }
}

// Initialize particles
const particles = [];
const particleCount = 150;

for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle(
        Math.random() * width,
        Math.random() * height
    ));
}

const fieldGrid = new FieldGrid();

// Decay cursor velocity
function decayVelocity() {
    mouseVelocityX *= 0.9;
    mouseVelocityY *= 0.9;
}

// Animation loop
let lastTime = Date.now();

function animate() {
    const now = Date.now();
    const delta = now - lastTime;
    lastTime = now;
    
    // Clear with trails
    ctx.fillStyle = 'rgba(10, 10, 10, 0.15)';
    ctx.fillRect(0, 0, width, height);
    
    // Decay velocity
    decayVelocity();
    
    // Optional: draw field grid
    // fieldGrid.draw();
    
    // Update and draw particles
    particles.forEach(p => {
        p.update();
        p.draw();
    });
    
    // Draw cursor influence ring
    const velocityMag = Math.sqrt(mouseVelocityX ** 2 + mouseVelocityY ** 2);
    if (velocityMag > 0.5) {
        ctx.strokeStyle = 'rgba(255, 51, 0, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mouseX, mouseY, 300, 0, Math.PI * 2);
        ctx.stroke();
    }
    
    requestAnimationFrame(animate);
}

animate();

// Keyboard shortcut: G to toggle grid visualization (hidden feature)
document.addEventListener('keydown', (e) => {
    if (e.key === 'g' || e.key === 'G') {
        fieldGrid.showGrid = !fieldGrid.showGrid;
        console.log('Field grid:', fieldGrid.showGrid ? 'ON' : 'OFF');
    }
});

// Touch support for mobile (less interesting but functional)
let touchActive = false;

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    touchActive = true;
    const touch = e.touches[0];
    mouseX = touch.clientX;
    mouseY = touch.clientY;
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (touchActive) {
        const touch = e.touches[0];
        prevMouseX = mouseX;
        prevMouseY = mouseY;
        mouseX = touch.clientX;
        mouseY = touch.clientY;
        mouseVelocityX = mouseX - prevMouseX;
        mouseVelocityY = mouseY - prevMouseY;
    }
});

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    touchActive = false;
});