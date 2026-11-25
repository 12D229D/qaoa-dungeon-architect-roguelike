// ising-dungeon.js - Generador procedural de mazmorras basadas en grafos de vidrio de espín de Ising
// H_C = sum_{i<j} J_{ij} s_i s_j + sum_i h_i s_i, donde s_i in {-1, +1}

export class IsingDungeon {
  constructor(floor = 1, numNodes = 6) {
    this.floor = floor;
    this.numNodes = Math.min(10, Math.max(4, numNodes)); // Nodos de espín (qubits)
    this.nodes = [];
    this.edges = [];
    this.matrixJ = Array.from({ length: this.numNodes }, () => Array(this.numNodes).fill(0));
    this.h = Array(this.numNodes).fill(0); // Campos locales h_i
    this.spins = Array(this.numNodes).fill(1); // Configuración actual de espín (+1 o -1)
    this.groundState = null;
    this.minEnergy = 0;
    this.maxEnergy = 0;
    this.portalOpen = false;
    this.generateDungeon();
  }

  generateDungeon() {
    this.nodes = [];
    this.edges = [];
    this.matrixJ = Array.from({ length: this.numNodes }, () => Array(this.numNodes).fill(0));
    this.h = Array(this.numNodes).fill(0);

    // Tipos de salas basados en el rol cuántico
    const roomTypes = ['Entrada Resonante', 'Cámara de Flujo', 'Altar Antiferro', 'Núcleo de Frustración', 'Portal Cuántico', 'Santuario de Ising'];

    // Posicionamiento en layout plano / grafo espacial con dispersión
    const centerX = 400;
    const centerY = 250;
    const radius = 160 + (this.numNodes > 6 ? 40 : 0);

    for (let i = 0; i < this.numNodes; i++) {
      const angle = (i / this.numNodes) * Math.PI * 2 + (Math.random() * 0.2 - 0.1);
      const r = radius * (0.8 + Math.random() * 0.4);
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;
      const initialSpin = Math.random() > 0.5 ? 1 : -1;
      
      // Campo magnético local h_i (-1.0 a +1.0)
      const hi = Math.round((Math.random() * 2 - 1) * 10) / 10;
      this.h[i] = hi;

      let type = roomTypes[i % roomTypes.length];
      if (i === 0) type = 'Cámara de Entrada';
      if (i === this.numNodes - 1) type = 'Portal Dimensional';

      this.nodes.push({
        id: i,
        name: `Espín Q${i}`,
        type: type,
        x: Math.round(x),
        y: Math.round(y),
        spin: initialSpin,
        fieldH: hi,
        hasRelic: Math.random() > 0.6,
        visited: i === 0,
        guardian: i > 0 && Math.random() > 0.5 ? this.generateGuardian(i) : null
      });
      this.spins[i] = initialSpin;
    }

    // Generar aristas de acoplamiento magnético J_ij con frustración geométrica
    // En vidrios de espín, la frustración (triángulos antiferromagnéticos J > 0) genera múltiples mínimos locales
    for (let i = 0; i < this.numNodes; i++) {
      // Conectar con el siguiente en anillo
      const next = (i + 1) % this.numNodes;
      this.addEdge(i, next);

      // Conexiones transversales / diagonales para frustración geométrica
      if (Math.random() > 0.4 && this.numNodes > 3) {
        const target = (i + 2) % this.numNodes;
        this.addEdge(i, target);
      }
      if (Math.random() > 0.7 && this.numNodes > 5) {
        const target = (i + 3) % this.numNodes;
        this.addEdge(i, target);
      }
    }

    // Calcular analíticamente el espectro y estado fundamental (fuerza bruta clásica 2^N para validación)
    this.solveExactGroundState();
  }

  addEdge(u, v) {
    if (u === v) return;
    const min = Math.min(u, v);
    const max = Math.max(u, v);
    
    // Comprobar si ya existe
    if (this.edges.some(e => e.u === min && e.v === max)) return;

    // J_ij > 0: Antiferromagnético (los espines opuestos minimizan energía: (+1, -1) => J*(+1)*(-1) = -J < 0)
    // J_ij < 0: Ferromagnético (los espines paralelos minimizan energía: (+1, +1) => J*(+1)*(+1) = -|J| < 0)
    // J = 0: Sin interacción directa
    const isAnti = Math.random() > 0.45;
    const weight = isAnti ? (Math.random() * 1.5 + 0.5) : -(Math.random() * 1.5 + 0.5);
    const J_val = Math.round(weight * 10) / 10;

    this.matrixJ[min][max] = J_val;
    this.matrixJ[max][min] = J_val;

    this.edges.push({
      u: min,
      v: max,
      J: J_val,
      isAntiferro: J_val > 0,
      activeLaser: J_val > 0 // Los enlaces antiferro tienen barreras energéticas activas si están frustrados
    });
  }

  generateGuardian(nodeId) {
    const names = ['Guardián de Decoherencia', 'Centinela de Ising', 'Espectro de Frustración', 'Autómata de Cuadrante', 'Gólem de Pauli'];
    const name = names[Math.floor(Math.random() * names.length)];
    const hp = 30 + this.floor * 15;
    return {
      id: `g_${nodeId}`,
      name: `${name} Q${nodeId}`,
      hp: hp,
      maxHp: hp,
      attack: 8 + this.floor * 3,
      shield: 10,
      spinAlignment: Math.random() > 0.5 ? 1 : -1,
      weakness: Math.random() > 0.5 ? 'X' : 'Z' // Vulnerabilidad a operadores cuánticos
    };
  }

  // Evalúa la energía clásica H_C(s) para una configuración de espines s_i in {-1, +1}
  // E(s) = sum_{i<j} J_ij * s_i * s_j + sum_i h_i * s_i
  calculateEnergy(spinConfig = this.spins) {
    let energy = 0;
    const n = this.numNodes;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (this.matrixJ[i][j] !== 0) {
          energy += this.matrixJ[i][j] * spinConfig[i] * spinConfig[j];
        }
      }
      energy += this.h[i] * spinConfig[i];
    }
    return Math.round(energy * 1000) / 1000;
  }

  // Resuelve exactamente el estado fundamental examinando los 2^N microestados
  solveExactGroundState() {
    const n = this.numNodes;
    const totalStates = 1 << n; // 2^n
    let minE = Infinity;
    let maxE = -Infinity;
    let bestSpins = [];
    let bestBitstrings = [];

    for (let mask = 0; mask < totalStates; mask++) {
      const config = [];
      for (let bit = 0; bit < n; bit++) {
        // bit 0 -> s_i = +1, bit 1 -> s_i = -1
        config.push((mask & (1 << bit)) ? -1 : 1);
      }
      const E = this.calculateEnergy(config);
      if (E < minE) {
        minE = E;
        bestSpins = [config];
        bestBitstrings = [mask.toString(2).padStart(n, '0')];
      } else if (Math.abs(E - minE) < 1e-5) {
        bestSpins.push(config);
        bestBitstrings.push(mask.toString(2).padStart(n, '0'));
      }
      if (E > maxE) maxE = E;
    }

    this.minEnergy = minE;
    this.maxEnergy = maxE;
    this.groundState = {
      energy: minE,
      maxEnergy: maxE,
      bestSpins: bestSpins[0],
      bestBitstring: bestBitstrings[0],
      degeneracy: bestSpins.length
    };
  }

  // Invierte el espín de un nodo manualmente (operador Pauli-X local)
  flipSpin(nodeIndex) {
    if (nodeIndex >= 0 && nodeIndex < this.numNodes) {
      this.spins[nodeIndex] *= -1;
      this.nodes[nodeIndex].spin = this.spins[nodeIndex];
      this.updateLasers();
      return this.calculateEnergy();
    }
    return null;
  }

  // Invierte el acoplamiento J_ij mediante una reliquia cuántica
  invertCoupling(u, v) {
    const edge = this.edges.find(e => (e.u === u && e.v === v) || (e.u === v && e.v === u));
    if (edge) {
      edge.J = -edge.J;
      edge.isAntiferro = edge.J > 0;
      this.matrixJ[edge.u][edge.v] = edge.J;
      this.matrixJ[edge.v][edge.u] = edge.J;
      this.solveExactGroundState();
      this.updateLasers();
      return true;
    }
    return false;
  }

  // Comprueba qué aristas están frustradas
  updateLasers() {
    for (const edge of this.edges) {
      const s_u = this.spins[edge.u];
      const s_v = this.spins[edge.v];
      // Contribución de energía del enlace: J * s_u * s_v
      // Si J > 0 (antiferro) y s_u === s_v => J * (+1) = +J > 0 (frustrado/desfavorable)
      // Si J < 0 (ferro) y s_u !== s_v => J * (-1) = +|J| > 0 (frustrado/desfavorable)
      const linkEnergy = edge.J * s_u * s_v;
      edge.isFrustrated = linkEnergy > 0;
      edge.activeLaser = edge.isFrustrated;
    }

    // El portal se abre si la energía del laberinto está dentro de una tolerancia respecto al estado fundamental
    const currentEnergy = this.calculateEnergy();
    const energyGap = Math.abs(currentEnergy - this.minEnergy);
    this.portalOpen = energyGap < 0.2;
    return this.portalOpen;
  }

  // Ratio de aproximación clásica r = (E_max - E) / (E_max - E_min)
  getApproximationRatio(energy = this.calculateEnergy()) {
    if (Math.abs(this.maxEnergy - this.minEnergy) < 1e-5) return 1.0;
    const ratio = (this.maxEnergy - energy) / (this.maxEnergy - this.minEnergy);
    return Math.max(0, Math.min(1, Math.round(ratio * 1000) / 1000));
  }
}
