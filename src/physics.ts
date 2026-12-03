import { COURT } from './constants';

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface PhysicsBody {
  pos: Vector3;
  vel: Vector3;
  radius: number;
}

export class PhysicsEngine {
  // 중력 가속도 및 마찰력 상수
  static GRAVITY = 0.6;
  static FRICTION = 0.85;

  // 3차원 위치 갱신 및 코트 경계 충돌 처리
  static updateBody(body: PhysicsBody) {
    body.pos.x += body.vel.x;
    body.pos.y += body.vel.y;
    body.pos.z += body.vel.z;

    // 지면(z = 0) 충돌 및 바운스
    if (body.pos.z <= 0) {
      body.pos.z = 0;
      body.vel.z = -body.vel.z * 0.4; // 지면 반발력
      if (Math.abs(body.vel.z) < 0.5) body.vel.z = 0;
    }

    // 코트 외곽선 제한
    if (body.pos.x < COURT.x + 20) { body.pos.x = COURT.x + 20; body.vel.x *= -0.5; }
    if (body.pos.x > COURT.x + COURT.width - 20) { body.pos.x = COURT.x + COURT.width - 20; body.vel.x *= -0.5; }
    if (body.pos.y < COURT.y + 20) { body.pos.y = COURT.y + 20; body.vel.y *= -0.5; }
    if (body.pos.y > COURT.y + COURT.height - 20) { body.pos.y = COURT.y + COURT.height - 20; body.vel.y *= -0.5; }

    // 지면 이동 시 마찰력 적용
    if (body.pos.z === 0) {
      body.vel.x *= PhysicsEngine.FRICTION;
      body.vel.y *= PhysicsEngine.FRICTION;
    }
  }

  // 슛 발사 시 포물선 초기 속도 계산 (타겟 림 위치 기준)
  static calculateShotVelocity(start: Vector3, targetX: number, targetY: number, targetZ: number, power: number): Vector3 {
    const dx = targetX - start.x;
    const dy = targetY - start.y;
    const dz = targetZ - start.z;
    
    // 비행 프레임 수 추정
    const distance = Math.sqrt(dx * dx + dy * dy);
    const time = Math.max(25, distance / (8 * power));

    const vx = dx / time;
    const vy = dy / time;
    const vz = (dz - 0.5 * (-PhysicsEngine.GRAVITY) * time * time) / time;

    return { x: vx, y: vy, z: vz };
  }
}
