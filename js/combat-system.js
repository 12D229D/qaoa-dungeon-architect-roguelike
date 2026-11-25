// combat-system.js - Sistema de combate táctico cuántico basado en superposición e interferencia

export class QuantumCombatSystem {
  constructor(player) {
    this.player = player;
    this.activeBattle = null;
    this.battleLog = [];
  }

  startBattle(guardian, isingDungeon) {
    this.activeBattle = {
      enemy: { ...guardian },
      turn: 'player', // 'player' | 'enemy'
      round: 1,
      quantumInterference: 0, // -1 a +1 (destructiva o constructiva)
      dungeon: isingDungeon,
      phaseAlignment: '|+>' // |0>, |1>, |+>, |->
    };
    this.addLog(`⚔️ ¡Ha surgido ${guardian.name}! Su espín dominante es ${guardian.spinAlignment > 0 ? '+1' : '-1'}.`);
    return this.activeBattle;
  }

  addLog(msg) {
    this.battleLog.unshift(msg);
    if (this.battleLog.length > 20) this.battleLog.pop();
  }

  // Acciones tácticas del jugador:
  // 1. Pulso Pauli-X: Invierte el espín objetivo o ataca en la base X
  executeAction(actionType, params = {}) {
    if (!this.activeBattle) return null;
    const battle = this.activeBattle;
    const enemy = battle.enemy;
    const player = this.player;

    let result = { action: actionType, damage: 0, playerDamage: 0, log: '' };

    if (battle.turn !== 'player') {
      return { error: 'No es el turno del jugador' };
    }

    switch (actionType) {
      case 'pauli_x': {
        // Ataque de inversión de bit (Bit-Flip). Eficaz si el enemigo es débil a 'X'
        const baseDmg = 12 + Math.floor(Math.random() * 8);
        const multiplier = enemy.weakness === 'X' ? 1.75 : 1.0;
        const totalDmg = Math.round(baseDmg * multiplier);
        enemy.hp = Math.max(0, enemy.hp - totalDmg);
        battle.quantumInterference = (battle.quantumInterference + 0.3) % 1.0;
        result.damage = totalDmg;
        result.log = `⚡ Pulso Pauli-X infligió ${totalDmg} de daño cuántico a ${enemy.name}!`;
        this.addLog(result.log);
        break;
      }

      case 'hadamard_strike': {
        // Crea superposición. Puede interferir constructivamente duplicando el daño o fallar
        const probSuccess = 0.5 + (player.phaseGems * 0.05);
        if (Math.random() < probSuccess) {
          const dmg = 24 + Math.floor(Math.random() * 12);
          enemy.hp = Math.max(0, enemy.hp - dmg);
          result.damage = dmg;
          result.log = `✨ ¡Interferencia Constructiva Hadamard! Impacto crítico de ${dmg} de daño dimensional!`;
        } else {
          const dmg = 5;
          enemy.hp = Math.max(0, enemy.hp - dmg);
          result.damage = dmg;
          result.log = `🌫️ Interferencia Destructiva Hadamard: El haz se dispersó (solo ${dmg} de daño).`;
        }
        this.addLog(result.log);
        break;
      }

      case 'qaoa_collapse': {
        // Descarga de resonancia variacional usando el ratio de aproximación r de la mazmorra
        const r = battle.dungeon.getApproximationRatio();
        const baseDmg = Math.round(35 * r) + 5;
        enemy.hp = Math.max(0, enemy.hp - baseDmg);
        result.damage = baseDmg;
        result.log = `🌀 Colapso Variacional QAOA (Ratio r=${r}): Onda de choque de ${baseDmg} de daño!`;
        this.addLog(result.log);
        break;
      }

      case 'phase_shield': {
        // Escudo de fase (entrelazamiento defensivo)
        const shieldVal = 15 + player.level * 4;
        player.shield = (player.shield || 0) + shieldVal;
        result.log = `🛡️ Escudo de fase activado (+${shieldVal} de protección de coherencia).`;
        this.addLog(result.log);
        break;
      }

      case 'use_relic': {
        const relic = params.relic;
        if (player.inventory.includes(relic)) {
          if (relic === 'Gema de Fase') {
            player.hp = Math.min(player.maxHp, player.hp + 30);
            result.log = `💎 Gema de Fase consumida: +30 HP restaurados.`;
          } else if (relic === 'Inversor de Acoplamiento') {
            // Invierte un enlace del laberinto para debilitar al guardián
            const e = battle.dungeon.edges[0];
            if (e) battle.dungeon.invertCoupling(e.u, e.v);
            enemy.shield = Math.max(0, enemy.shield - 15);
            result.log = `🧲 Inversor de Acoplamiento rompió las defensas magnéticas de ${enemy.name}!`;
          }
          const idx = player.inventory.indexOf(relic);
          player.inventory.splice(idx, 1);
          this.addLog(result.log);
        }
        break;
      }
    }

    // Verificar si el guardián ha sido derrotado
    if (enemy.hp <= 0) {
      battle.resolved = true;
      battle.won = true;
      player.exp += 25 + battle.dungeon.floor * 10;
      player.phaseGems += 1;
      this.addLog(`🏆 ¡${enemy.name} ha colapsado al vacío! Recompensa: +1 Gema de Fase.`);
      return { ...result, victory: true };
    }

    // Turno del enemigo
    battle.turn = 'enemy';
    const enemyResult = this.executeEnemyTurn();
    result.enemyAction = enemyResult;

    if (player.hp <= 0) {
      battle.resolved = true;
      battle.lost = true;
      this.addLog(`💀 Tu coherencia cuántica ha llegado a cero. Game Over.`);
      return { ...result, defeated: true };
    }

    battle.turn = 'player';
    battle.round++;
    return result;
  }

  executeEnemyTurn() {
    const battle = this.activeBattle;
    const enemy = battle.enemy;
    const player = this.player;

    const rawDmg = enemy.attack + Math.floor(Math.random() * 5);
    let finalDmg = rawDmg;

    // Reducir daño con escudo de coherencia
    if (player.shield > 0) {
      const absorbed = Math.min(player.shield, rawDmg);
      player.shield -= absorbed;
      finalDmg -= absorbed;
    }

    player.hp = Math.max(0, player.hp - finalDmg);
    const log = `👾 ${enemy.name} ejecutó Pulso de Decoherencia causando ${finalDmg} de daño directo.`;
    this.addLog(log);
    return { damage: finalDmg, log: log };
  }
}
