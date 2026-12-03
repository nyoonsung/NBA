import { PhysicsBody } from './physics';
import { COURT } from './constants';

export interface AIPlayerState {
  pos: PhysicsBody;
  hasBall: boolean;
  targetBasketX: number;
  targetBasketY: number;
}

export class AIController {
  // 간단한 3v3 AI 이동 및 패스/슛 판단 로직
  public static updateAI(
    player: AIPlayerState, 
    teammates: AIPlayerState[], 
    opponents: AIPlayerState[], 
    ballHolder: AIPlayerState | null
  ) {
    const { pos } = player;

    if (player.hasBall) {
      // 공을 가지고 있을 때: 상대 골대 방향으로 전진하며 슛 또는 드리블
      const distToBasket = Math.hypot(player.targetBasketX - pos.pos.x, player.targetBasketY - pos.pos.y);
      
      if (distToBasket > 300) {
        // 골대와 거리가 멀면 골대 방향으로 이동
        const angle = Math.atan2(player.targetBasketY - pos.pos.y, player.targetBasketX - pos.pos.x);
        pos.vel.x += Math.cos(angle) * 0.3;
        pos.vel.y += Math.sin(angle) * 0.3;
      } else {
        // 골대 근처면 슛 확률 계산 (여기서는 간단히 전진 유도)
        pos.vel.x *= 0.9;
        pos.vel.y *= 0.9;
      }
    } else {
      // 공이 없을 때: 수비 또는 공격 위치 선정
      if (ballHolder && ballHolder !== player) {
        // 공을 가진 아군 근처로 지원 이동 (스페이싱)
        const targetX = ballHolder.pos.pos.x - 60;
        const targetY = ballHolder.pos.pos.y + 40;
        
        pos.vel.x += (targetX - pos.pos.x) * 0.05;
        pos.vel.y += (targetY - pos.pos.y) * 0.05;
      } else {
        // 기본 대기 위치로 복귀
        pos.vel.x *= 0.95;
        pos.vel.y *= 0.95;
      }
    }
  }
}
