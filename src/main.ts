import { Game } from './game';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

window.addEventListener('DOMContentLoaded', () => {
  // 1. HTML Canvas 요소 생성 및 설정
  const appContainer = document.getElementById('app') || document.body;
  
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  canvas.style.display = 'block';
  canvas.style.margin = '20px auto';
  canvas.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5)';
  canvas.style.borderRadius = '8px';
  appContainer.appendChild(canvas);

  // 조작법 안내 텍스트 추가
  const instructions = document.createElement('div');
  instructions.style.textAlign = 'center';
  instructions.style.color = '#ffffff';
  instructions.style.fontFamily = 'monospace';
  instructions.style.fontSize = '14px';
  instructions.style.marginBottom = '20px';
  instructions.innerHTML = `
    <p>🎮 <strong>조작법</strong>: WASD 또는 방향키 (이동) | SPACE (슛) | TAB (선수 변경)</p>
  `;
  appContainer.insertBefore(instructions, canvas);

  // 2. 게임 인스턴스 생성 및 시작
  const game = new Game(canvas);
  game.start();
});
