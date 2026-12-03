import { CANVAS_WIDTH, CANVAS_HEIGHT, COURT } from './constants';
import { PlayerProfile, ROSTER } from './players';
import { PhysicsEngine, PhysicsBody, Vector3 } from './physics';
import { GameRenderer } from './renderer';
import { SoundEngine } from './audio';
import { AIController, AIPlayerState } from './ai';

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: GameRenderer;
  private sound: SoundEngine;

  private isRunning: boolean = false;
  private scoreHome: number = 0;
  private scoreAway: number = 0;
  private gameTimer: number = 90; // 90초 경기
  private shotClock: number = 24;

  private ball: PhysicsBody;
  private homeTeam: { player: PlayerProfile; body: PhysicsBody; isControlled: boolean }[] = [];
  private awayTeam: { player: PlayerProfile; body: PhysicsBody; isControlled: boolean }[] = [];
  private controlledIndex: number = 0;

  private keys: Record<string, boolean> = {};

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.renderer = new GameRenderer(this.ctx);
    this.sound = new SoundEngine();

    // 공 초기 위치 (코트 중앙)
    this.ball = {
      pos: { x: COURT.x + COURT.width / 2, y: COURT.y + COURT.height / 2, z: 0 },
      vel: { x: 0, y: 0, z: 0 },
      radius: 10,
    };

    this.initTeams();
    this.initInputListeners();
  }

  private initTeams() {
    // 홈팀 (3명) 및 어웨이팀 (3명) 로스터 배정
    const homePlayers = [ROSTER[0], ROSTER[1], ROSTER[4]]; // Curry, Doncic, Westbrook 등
    const awayPlayers = [ROSTER[20], ROSTER[21], ROSTER[24]]; // Booker, Mitchell, Edwards 등

    homePlayers.forEach((p, i) => {
      this.homeTeam.push({
        player: p,
        body: {
          pos: { x: COURT.basketLeftX + 60, y: COURT.y + 80 + i * 100, z: 0 },
          vel: { x: 0, y: 0, z: 0 },
          radius: 12,
        },
        isControlled: i === 0,
      });
    });

    awayPlayers.forEach((p, i) => {
      this.awayTeam.push({
        player: p,
        body: {
          pos: { x: COURT.basketRightX - 60, y: COURT.y + 80 + i * 100, z: 0 },
          vel: { x: 0, y: 0, z: 0 },
          radius: 12,
        },
        isControlled: false,
      });
    });
  }

  private initInputListeners() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;

      // 스페이스바: 슛 또는 패스
      if (e.code === 'Space') {
        this.shootBall();
      }
      // Tab 키: 조작 선수 변경
      if (e.code === 'Tab') {
        e.preventDefault();
        this.switchControlledPlayer();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
  }

  private switchControlledPlayer() {
    this.homeTeam[this.controlledIndex].isControlled = false;
    this.controlledIndex = (this.controlledIndex + 1) % this.homeTeam.length;
    this.homeTeam[this.controlledIndex].isControlled = true;
  }

  private shootBall() {
    this.sound.playShoot();
    // 공을 골대 방향으로 포물선 발사
    const targetBasketX = COURT.basketRightX;
    const targetBasketY = COURT.basketY;
    const targetZ = COURT.rimHeight;

    const shooter = this.homeTeam[this.controlledIndex].body;
    const vel = PhysicsEngine.calculateShotVelocity(shooter.pos, targetBasketX, targetBasketY, targetZ, 1.2);
    this.ball.vel = vel;
  }

  public start() {
    this.isRunning = true;
    this.loop();
  }

  private update() {
    // 1. 공 물리 연산 갱신
    PhysicsEngine.updateBody(this.ball);

    // 2. 홈팀 플레이어 업데이트 (유저 조작 및 AI)
    this.homeTeam.forEach((member, idx) => {
      if (member.isControlled) {
        let speed = 4;
        if (this.keys['arrowleft'] || this.keys['a']) member.body.pos.x -= speed;
        if (this.keys['arrowright'] || this.keys['d']) member.body.pos.x += speed;
        if (this.keys['arrowup'] || this.keys['w']) member.body.pos.y -= speed;
        if (this.keys['arrowdown'] || this.keys['s']) member.body.pos.y += speed;
      } else {
        // 비조작 홈팀원은 AI 보조
        AIController.updateAI(
          { pos: member.body, hasBall: false, targetBasketX: COURT.basketRightX, targetBasketY: COURT.basketY },
          [], [], null
        );
      }
      PhysicsEngine.updateBody(member.body);
    });

    // 3. 어웨이팀 (상대 AI) 업데이트
    this.awayTeam.forEach((member) => {
      AIController.updateAI(
        { pos: member.body, hasBall: false, targetBasketX: COURT.basketLeftX, targetBasketY: COURT.basketY },
        [], [], null
      );
      PhysicsEngine.updateBody(member.body);
    });

    // 4. 득점 판정 체크 (우측 골대 림 근처에 공이 도달했을 때)
    const distToRim = Math.hypot(this.ball.pos.x - COURT.basketRightX, this.ball.pos.y - COURT.basketY);
    if (distToRim < 20 && Math.abs(this.ball.pos.z - COURT.rimHeight) < 15 && this.ball.vel.z < 0) {
      this.scoreHome += 2;
      this.sound.playScore();
      this.renderer.triggerShake(15, 8);
      // 공 리셋
      this.ball.pos = { x: COURT.x + COURT.width / 2, y: COURT.y + COURT.height / 2, z: 0 };
      this.ball.vel = { x: 0, y: 0, z: 0 };
    }
  }

  private render() {
    this.renderer.clear();
    this.renderer.drawCourt();

    // Y-Sorting을 위해 모든 캐릭터와 공을 Y 좌표 기준으로 정렬하여 렌더링
    const renderEntities: { y: number; draw: () => void }[] = [];

    this.homeTeam.forEach((m) => {
      renderEntities.push({
        y: m.body.pos.y,
        draw: () => this.renderer.drawPlayer(m.player, m.body.pos, true, m.isControlled),
      });
    });

    this.awayTeam.forEach((m) => {
      renderEntities.push({
        y: m.body.pos.y,
        draw: () => this.renderer.drawPlayer(m.player, m.body.pos, false, false),
      });
    });

    renderEntities.push({
      y: this.ball.pos.y,
      draw: () => this.renderer.drawBall(this.ball),
    });

    // Y축 정렬 실행 (앞에 있는 캐릭터가 뒤에 있는 캐릭터를 가리도록 함)
    renderEntities.sort((a, b) => a.y - b.y);
    renderEntities.forEach((e) => e.draw());

    // 상단 스코어보드 UI 렌더링
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 20px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`HOME ${this.scoreHome} - ${this.scoreAway} AWAY`, CANVAS_WIDTH / 2, 40);

    this.renderer.restore();
  }

  private loop = () => {
    if (!this.isRunning) return;
    this.update();
    this.render();
    requestAnimationFrame(this.loop);
  };
}
