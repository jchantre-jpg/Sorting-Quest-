
export function createStarfield(canvasId: string = 'starfield'): void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  const resizeCanvas = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  
  resizeCanvas();
  
  interface Star {
    x: number;
    y: number;
    radius: number;
    speed: number;
    opacity: number;
  }
  
  const stars: Star[] = [];
  const numStars = 200;
  
  // Create stars
  for (let i = 0; i < numStars; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 2,
      speed: Math.random() * 0.5 + 0.1,
      opacity: Math.random()
    });
  }
  
  function animate(): void {
    if (!ctx) return;
    ctx.fillStyle = 'rgba(10, 14, 39, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    stars.forEach(star => {
      star.y += star.speed;
      
      if (star.y > canvas.height) {
        star.y = 0;
        star.x = Math.random() * canvas.width;
      }
      
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
      ctx.fill();
    });
    
    requestAnimationFrame(animate);
  }
  
  animate();
  
  // Resize handler
  window.addEventListener('resize', resizeCanvas);
}

export function showFeedback(
  message: string, 
  type: 'success' | 'error' = 'success', 
  position: { x: number; y: number } = { x: 0, y: 0 }
): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  const color = type === 'success' ? '#10b981' : '#ef4444';
  
  ctx.fillStyle = color;
  ctx.font = 'bold 32px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(message, position.x || canvas.width / 2, position.y || canvas.height / 2);
  
  setTimeout(() => {
    // Clear feedback will be handled by next frame
  }, 1000);
}

export function animateNumberSwap(
  num1: { x: number },
  num2: { x: number }
): void {
  // Animation for number swapping
  const duration = 500;
  const startTime = Date.now();
  
  const startX1 = num1.x;
  const startX2 = num2.x;
  const deltaX1 = num2.x - num1.x;
  const deltaX2 = num1.x - num2.x;
  
  function animate(): void {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Easing function
    const ease = progress < 0.5 
      ? 2 * progress * progress 
      : -1 + (4 - 2 * progress) * progress;
    
    num1.x = startX1 + deltaX1 * ease;
    num2.x = startX2 + deltaX2 * ease;
    
    if (progress < 1) {
      requestAnimationFrame(animate);
    }
  }
  
  animate();
}

