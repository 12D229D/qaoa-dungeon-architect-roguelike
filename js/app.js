// app.js - Bucle principal, control de eventos, audio sintético Web Audio API y lógica de juego

import { IsingDungeon } from './ising-dungeon.js';
import { QAOAEngine } from './qaoa-engine.js';
import { QuantumCombatSystem } from './combat-system.js';
import { DungeonRenderer } from './dungeon-renderer.js';
import { QASMExporter } from './qasm-exporter.js';

class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
  }

  playTone(freq, type = 'sine', duration = 0.2, gainVal = 0.1) {
    if (!this.enabled) return;
    this.init();
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio no disponible', e);
    }
  }

  playQuantumPulse() {
    this.playTone(320, 'sine', 0.15, 0.12);
    setTimeout(() => this.playTone(640, 'triangle', 0.25, 0.08), 80);
  }

  playLaserHum() {
    this.playTone(140, 'sawtooth', 0.3, 0.09);
  }

  playPortalSuccess() {
    [440, 554, 659, 880].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'sine', 0.4, 0.15), i * 90);
    });
  }

  playDamage() {
    this.playTone(90, 'square', 0.25, 0.2);
  }
}

class GameApp {
  constructor() {
    this.audio = new AudioManager();
    this.dungeon = null;
    this.qaoa = null;
    this.combat = null;
    this.renderer = null;

    this.player = {
      hp: 100,
      maxHp: 100,
      shield: 0,
      exp: 0,
      level: 1,
      phaseGems: 2,
      inventory: ['Gema de Fase', 'Inversor de Acoplamiento']
    };

    this.currentFloor = 1;
    this.playerNode = 0;
    this.selectedNode = null;
    this.qaoaLandscape = [];
    this.isOptimizing = false;

    this.initDOM();
    this.startNewFloor(1);
    this.setupListeners();
    this.startLoop();
  }

  initDOM() {
    this.mainCanvas = document.getElementById('dungeonCanvas');
    this.radarCanvas = document.getElementById('radarCanvas');
    this.renderer = new DungeonRenderer(this.mainCanvas);
    this.renderer.initParticles();

    this.sliderGamma = document.getElementById('sliderGamma');
    this.sliderBeta = document.getElementById('sliderBeta');
    this.valGamma = document.getElementById('valGamma');
    this.valBeta = document.getElementById('valBeta');

    this.valEnergy = document.getElementById('valEnergy');
    this.valGroundEnergy = document.getElementById('valGroundEnergy');
    this.valApproximation = document.getElementById('valApproximation');
    this.portalStatus = document.getElementById('portalStatus');

    this.playerHpEl = document.getElementById('playerHp');
    this.playerShieldEl = document.getElementById('playerShield');
    this.playerGemsEl = document.getElementById('playerGems');
    this.floorNumberEl = document.getElementById('floorNumber');

    this.logContainer = document.getElementById('logContainer');
    this.combatModal = document.getElementById('combatModal');
    this.qasmModal = document.getElementById('qasmModal');
    this.qasmCodeEl = document.getElementById('qasmCode');
  }

  startNewFloor(floor) {
    this.currentFloor = floor;
    const qubits = Math.min(8, 4 + Math.floor(floor / 2));
    this.dungeon = new IsingDungeon(floor, qubits);
    this.qaoa = new QAOAEngine(qubits);
    this.combat = new QuantumCombatSystem(this.player);

    this.playerNode = 0;
    this.selectedNode = null;
    this.dungeon.nodes[0].visited = true;

    // Calcular energía y paisaje de optimización
    this.updateQAOAState();
    this.computeLandscape();
    this.updateHUD();
    this.addLog(`🌌 Has ingresado al Sector Cuántico Piso ${floor}. Nodos de espín: ${qubits}.`);
    this.audio.playLaserHum();
  }

  computeLandscape() {
    this.qaoaLandscape = this.qaoa.computeEnergyLandscape(this.dungeon, 16);
  }

  updateQAOAState() {
    const gamma = parseFloat(this.sliderGamma.value);
    const beta = parseFloat(this.sliderBeta.value);
    this.qaoa.setParameters(1, [gamma], [beta]);

    const res = this.qaoa.calculateExpectedEnergy(this.dungeon);
    const expectedE = res.expectedEnergy;
    const minE = this.dungeon.groundState.energy;
    const ratio = this.dungeon.getApproximationRatio(expectedE);

    this.valGamma.textContent = gamma.toFixed(2);
    this.valBeta.textContent = beta.toFixed(2);
    this.valEnergy.textContent = expectedE.toFixed(2);
    this.valGroundEnergy.textContent = minE.toFixed(2);
    this.valApproximation.textContent = `${(ratio * 100).toFixed(1)}%`;

    // Comprobar apertura del portal
    const isUnlocked = this.dungeon.updateLasers();
    if (isUnlocked || ratio >= 0.85) {
      this.dungeon.portalOpen = true;
      this.portalStatus.innerHTML = '<span class="status-open">PORTAL DIMENSIONAL SINTONIZADO (DESBLOQUEADO)</span>';
    } else {
      this.portalStatus.innerHTML = '<span class="status-closed">BARRERAS ANTIFERROMAGNÉTICAS ACTIVAS (BLOQUEADO)</span>';
    }
  }

  updateHUD() {
    this.playerHpEl.textContent = `${this.player.hp}/${this.player.maxHp}`;
    this.playerShieldEl.textContent = this.player.shield;
    this.playerGemsEl.textContent = this.player.phaseGems;
    this.floorNumberEl.textContent = this.currentFloor;
  }

  addLog(msg) {
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `<span class="log-time">[${new Date().toLocaleTimeString()}]</span> ${msg}`;
    this.logContainer.prepend(entry);
    if (this.logContainer.children.length > 30) {
      this.logContainer.lastChild.remove();
    }
  }

  setupListeners() {
    // Sliders QAOA
    this.sliderGamma.addEventListener('input', () => {
      this.updateQAOAState();
      this.audio.playQuantumPulse();
    });

    this.sliderBeta.addEventListener('input', () => {
      this.updateQAOAState();
      this.audio.playQuantumPulse();
    });

    // Botón de auto-optimización híbrida COBYLA/SPSA
    document.getElementById('btnOptimize').addEventListener('click', () => {
      this.autoOptimize();
    });

    // Botón de pulso colapso cuántico
    document.getElementById('btnCollapse').addEventListener('click', () => {
      this.collapseWavefunction();
    });

    // Botones de exportación QASM / Cirq
    document.getElementById('btnExportQASM').addEventListener('click', () => {
      this.openQASMModal('qasm');
    });
    document.getElementById('btnExportCirq').addEventListener('click', () => {
      this.openQASMModal('cirq');
    });
    document.getElementById('btnCloseQasmModal').addEventListener('click', () => {
      this.qasmModal.classList.add('hidden');
    });

    // Interacción sobre el canvas de la mazmorra (clic para mover/seleccionar)
    this.mainCanvas.addEventListener('click', (e) => {
      const rect = this.mainCanvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (this.mainCanvas.width / rect.width);
      const y = (e.clientY - rect.top) * (this.mainCanvas.height / rect.height);
      this.handleCanvasClick(x, y);
    });

    // Radar táctico de energía (clic para fijar gamma/beta directamente)
    this.radarCanvas.addEventListener('click', (e) => {
      const rect = this.radarCanvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const g = x * Math.PI;
      const b = y * (Math.PI / 2);
      this.sliderGamma.value = g.toFixed(2);
      this.sliderBeta.value = b.toFixed(2);
      this.updateQAOAState();
      this.audio.playQuantumPulse();
    });

    // Acciones de combate
    document.querySelectorAll('.combat-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = e.target.getAttribute('data-action');
        this.handleCombatAction(action);
      });
    });

    // Controles de teclado
    window.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Spacebar') {
        this.collapseWavefunction();
      }
    });
  }

  handleCanvasClick(x, y) {
    const nodes = this.dungeon.nodes;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const dist = Math.hypot(n.x - x, n.y - y);
      if (dist < 32) {
        this.selectNode(i);
        break;
      }
    }
  }

  selectNode(nodeIdx) {
    this.selectedNode = nodeIdx;
    const targetNode = this.dungeon.nodes[nodeIdx];
    this.addLog(`🔍 Has seleccionado ${targetNode.name} (${targetNode.type}). Campo local h = ${targetNode.fieldH}.`);

    // Comprobar si es adyacente para mover al jugador
    const isConnected = this.dungeon.edges.some(e => 
      (e.u === this.playerNode && e.v === nodeIdx) || (e.v === this.playerNode && e.u === nodeIdx)
    );

    if (isConnected || nodeIdx === this.playerNode) {
      this.moveToNode(nodeIdx);
    } else {
      this.addLog(`⚠️ No hay acoplamiento directo entre el nodo Q${this.playerNode} y Q${nodeIdx}.`);
    }
  }

  moveToNode(nodeIdx) {
    const target = this.dungeon.nodes[nodeIdx];
    this.playerNode = nodeIdx;
    target.visited = true;
    this.audio.playLaserHum();

    // Comprobar si hay guardián activo
    if (target.guardian && target.guardian.hp > 0) {
      this.openCombat(target.guardian);
      return;
    }

    // Comprobar si es el portal final
    if (nodeIdx === this.dungeon.nodes.length - 1) {
      if (this.dungeon.portalOpen) {
        this.audio.playPortalSuccess();
        this.addLog(`🌀 ¡Has atravesado el Portal Dimensional! Ascendiendo al Piso ${this.currentFloor + 1}...`);
        setTimeout(() => this.startNewFloor(this.currentFloor + 1), 1200);
      } else {
        this.addLog(`🔒 El Portal requiere calibrar el circuito QAOA para desactivar la frustración magnética.`);
      }
    }
  }

  openCombat(guardian) {
    this.combat.startBattle(guardian, this.dungeon);
    document.getElementById('enemyName').textContent = guardian.name;
    document.getElementById('enemyHp').textContent = `${guardian.hp}/${guardian.maxHp}`;
    document.getElementById('enemyWeakness').textContent = guardian.weakness;
    this.combatModal.classList.remove('hidden');
    this.audio.playLaserHum();
  }

  handleCombatAction(action) {
    if (!this.combat.activeBattle) return;
    const res = this.combat.executeAction(action);
    const battle = this.combat.activeBattle;

    if (action === 'hadamard_strike') this.audio.playQuantumPulse();
    else if (action === 'pauli_x') this.audio.playQuantumPulse();
    else this.audio.playLaserHum();

    if (res.defeated) {
      this.audio.playDamage();
      alert('💀 Tu coherencia cuántica ha colapsado. Reintentando sector...');
      this.combatModal.classList.add('hidden');
      this.player.hp = this.player.maxHp;
      this.startNewFloor(1);
      return;
    }

    if (res.victory) {
      this.audio.playPortalSuccess();
      const node = this.dungeon.nodes[this.playerNode];
      if (node.guardian) node.guardian.hp = 0;
      setTimeout(() => {
        this.combatModal.classList.add('hidden');
      }, 900);
    } else {
      document.getElementById('enemyHp').textContent = `${battle.enemy.hp}/${battle.enemy.maxHp}`;
    }

    this.updateHUD();
  }

  autoOptimize() {
    this.addLog('⚙️ Optimizador Híbrido SPSA ejecutando descenso de gradiente en el espacio (γ, β)...');
    const opt = this.qaoa.optimizeParameters(this.dungeon, 20);
    this.sliderGamma.value = opt.optimalGamma[0].toFixed(2);
    this.sliderBeta.value = opt.optimalBeta[0].toFixed(2);
    this.updateQAOAState();
    this.audio.playPortalSuccess();
    this.addLog(`✨ Resonancia alcanzada: Ratio r = ${(opt.approximationRatio * 100).toFixed(1)}%, Energía = ${opt.minExpectedEnergy}`);
  }

  collapseWavefunction() {
    const res = this.qaoa.calculateExpectedEnergy(this.dungeon);
    const counts = this.qaoa.sampleShots(res.probabilities, 128);
    // Tomar la cadena más frecuente
    const topBitstring = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];

    // Aplicar los bits colapsados a los espines
    for (let i = 0; i < this.dungeon.numNodes; i++) {
      this.dungeon.spins[i] = topBitstring[i] === '1' ? -1 : 1;
      this.dungeon.nodes[i].spin = this.dungeon.spins[i];
    }

    this.dungeon.updateLasers();
    this.audio.playQuantumPulse();
    this.addLog(`⚛️ Colapso Cuántico ejecutado: Estado Medido |${topBitstring}⟩. Energía evaluada = ${this.dungeon.calculateEnergy()}`);
    this.updateQAOAState();
  }

  openQASMModal(format) {
    const gamma = [parseFloat(this.sliderGamma.value)];
    const beta = [parseFloat(this.sliderBeta.value)];
    let code = '';
    if (format === 'qasm') {
      code = QASMExporter.toOpenQASM3(this.dungeon.numNodes, 1, gamma, beta, this.dungeon);
    } else {
      code = QASMExporter.toCirqPython(this.dungeon.numNodes, 1, gamma, beta, this.dungeon);
    }
    this.qasmCodeEl.textContent = code;
    this.qasmModal.classList.remove('hidden');
  }

  startLoop() {
    const loop = () => {
      this.renderer.render(this.dungeon, this.playerNode, this.selectedNode);
      this.renderer.renderLandscape(
        this.radarCanvas,
        this.qaoaLandscape,
        parseFloat(this.sliderGamma.value),
        parseFloat(this.sliderBeta.value)
      );
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// Iniciar aplicación al cargar el DOM
window.addEventListener('DOMContentLoaded', () => {
  window.gameApp = new GameApp();
});
