import { COURT, COLORS, CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';
import { PlayerProfile } from './players';
import { Vector3, PhysicsBody } from './physics';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private shakeTimer: number = 0;
  private shakeIntensity: number = 0;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false; // 도트 그래픽 선명도 유지
  }

  // 카메라 셰이크 트리거
  public triggerShake(duration: number = 10, intensity: number = 5) {
    this.shakeTimer = duration;
    this.shakeIntensity = intensity;
  }

  public clear() {
    this.ctx.save();
    if (this.shakeTimer > 0) {
      const offsetX = (Math.random() - 0.5) * this.shakeIntensity;
      const offsetY = (Math.random() - 0.5) * this.shakeIntensity;
      this.ctx.translate(offsetX, offsetY);
      this.shakeTimer--;
    }

    this.ctx.fillStyle = COLORS.bgNavy;
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  public restore() {
    this.ctx.restore();
  }

  // 코트 및 백보드/림 렌더링
  public drawCourt() {
    // 코트 바닥
    this.ctx.fillStyle = COLORS.courtWood;
    this.ctx.fillRect(COURT.x, COURT.y, COURT.width, COURT.height);

    // 코트 테두리 및 라인
    this.ctx.strokeStyle = COLORS.lineWhite;
    this.ctx.lineWidth = 4;
    this.ctx.strokeRect(COURT.x, COURT.y, COURT.width, COURT.height);

    // 하프라인
    this.ctx.beginPath();
    this.ctx.moveTo(COURT.x + COURT.width / 2, COURT.y);
    this.ctx.lineTo(COURT.x + COURT.width / 2, COURT.y + COURT.height);
    this.ctx.stroke();

    // 센터 원
    this.ctx.beginPath();
    this.ctx.arc(COURT.x + COURT.width / 2, COURT.y + COURT.height / 2, 60, 0, Math.PI * 2);
    this.ctx.stroke();

    // 림 (좌우 골대)
    this.drawBasket(COURT.basketLeftX, COURT.basketY);
    this.drawBasket(COURT.basketRightX, COURT.basketY);
  }

  private drawBasket(x: number, y: number) {
    // 백보드
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(x - 5, y - 40, 10, 80);

    // 림
    this.ctx.strokeStyle = '#ff4500';
    this.ctx.lineWidth = 6;
    this.ctx.beginPath();
    this.ctx.arc(x + (x < COURT.x + COURT.width / 2 ? 15 : -15), y, 18, 0, Math.PI * 2);
    this.ctx.stroke();
  }

  // 지면 그림자 렌더링
  public drawShadow(x: number, y: number, radius: number) {
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    this.ctx.beginPath();
    this.ctx.ellipse(x, y + 10, radius, radius * 0.4, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  // 공 렌더링 (Z축 높이 반영)
  public drawBall(ball: PhysicsBody) {
    const screenX = ball.pos.x;
    const screenY = ball.pos.y - ball.pos.z;

    // 그림자
    this.drawShadow(ball.pos.x, ball.pos.y, ball.radius);

    // 공 본체 (오렌지색 주황 공 + 검은 줄무늬)
    this.ctx.fillStyle = '#ff6b00';
    this.ctx.beginPath();
    this.ctx.arc(screenX, screenY, ball.radius, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  // 선수 모듈형 픽셀 스프라이트 렌더링
  public drawPlayer(player: PlayerProfile, pos: Vector3, isHome: boolean, isSelected: boolean) {
    const screenX = pos.x;
    const screenY = pos.y - pos.z;
    const { skinTone, heightScale, bodyWidth, hairStyle } = player.appearance;

    // 피부색 맵핑
    const skinColors: Record<string, string> = {
      light: COLORS.skinLight,
      tan: COLORS.skinTan,
      medium: COLORS.skinMedium,
      brown: COLORS.skinBrown,
      dark: COLORS.skinDark,
    };
    const skinHex = skinColors[skinTone] || COLORS.skinTan;
    const uniformHex = isHome ? COLORS.homeRed : COLORS.awayBlue;

    // 그림자
    this.drawShadow(pos.x, pos.y, 16 * bodyWidth);

    this.ctx.save();
    this.ctx.translate(screenX, screenY);

    // 키와 체격 비율 적용
    this.ctx.scale(bodyWidth, heightScale);

    // 1. 바디 및 유니폼
    this.ctx.fillStyle = uniformHex;
    this.ctx.fillRect(-12, -35, 24, 30);

    // 2. 머리 (피부)
    this.ctx.fillStyle = skinHex;
    this.ctx.fillRect(-8, -50, 16, 16);

    // 3. 헤어스타일
    this.ctx.fillStyle = '#222222';
    if (hairStyle === 'short' || hairStyle === 'fade') {
      this.ctx.fillRect(-9, -54, 18, 6);
    } else if (hairStyle === 'afro' || hairStyle === 'dreads' || hairStyle === 'braids') {
      this.ctx.fillRect(-12, -58, 24, 12);
    } else if (hairStyle === 'long') {
      this.ctx.fillRect(-11, -54, 22, 18);
    }

    this.ctx.restore();

    // 조작 중인 선수 마커 (발밑 노란색 삼각형)
    if (isSelected) {
      this.ctx.fillStyle = '#ffcc00';
      this.ctx.beginPath();
      this.ctx.moveTo(screenX, screenY - 80);
      this.ctx.lineTo(screenX - 8, screenY - 95);
      this.ctx.lineTo(screenX + 8, screenY - 95);
      this.ctx.closePath();
      this.ctx.fill();
    }

    // 머리 위 선수 이름 및 등번호 표시
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = '10px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`${player.name} #${player.number}`, screenX, screenY - 70);
  }
}
