// qaoa-engine.js - Simulador exacto de QAOA (Quantum Approximate Optimization Algorithm)
// Circuito variacional: |psi(gamma, beta)> = prod_{l=1}^p [ e^{-i beta_l H_M} e^{-i gamma_l H_C} ] |+>^n
// H_C = sum_{i<j} J_{ij} Z_i Z_j + sum_i h_i Z_i (Hamiltoniano de Costo)
// H_M = sum_i X_i (Hamiltoniano Mezclador Transversal)

export class QAOAEngine {
  constructor(numQubits) {
    this.numQubits = numQubits;
    this.dim = 1 << numQubits; // 2^n dimensiones del espacio de Hilbert
    this.p = 1; // Número de capas variacionales (profundidad p)
    this.gamma = [0.8]; // Parámetros de costo [gamma_1, ..., gamma_p]
    this.beta = [0.5];  // Parámetros de mezcla [beta_1, ..., beta_p]
  }

  setParameters(p, gamma, beta) {
    this.p = p;
    this.gamma = [...gamma];
    this.beta = [...beta];
  }

  // Inicializa el estado en superposición uniforme |+>^{\otimes n} = 1 / sqrt(2^n) sum |z>
  initUniformSuperposition() {
    const norm = 1.0 / Math.sqrt(this.dim);
    // Representamos el vector de estado como números complejos: real e imag
    const stateReal = new Float64Array(this.dim).fill(norm);
    const stateImag = new Float64Array(this.dim).fill(0.0);
    return { real: stateReal, imag: stateImag };
  }

  // Aplica el operador unitario de costo U_C(gamma) = exp(-i * gamma * H_C)
  // Dado que H_C es diagonal en la base computacional {|z>}, U_C simplemente introduce una fase:
  // U_C(gamma) |z> = exp(-i * gamma * E(z)) |z> = [cos(-gamma * E(z)) + i sin(-gamma * E(z))] |z>
  applyCostUnitary(state, gamma_l, isingDungeon) {
    const n = this.numQubits;
    const dim = this.dim;
    const real = state.real;
    const imag = state.imag;

    for (let z = 0; z < dim; z++) {
      // Reconstruir configuración de espines s_i correspondiente a la base computacional |z>
      // En computación cuántica: bit 0 -> autovalor +1 (Z|0> = |0>), bit 1 -> autovalor -1 (Z|1> = -|1|)
      let energy_z = 0;
      for (let i = 0; i < n; i++) {
        const s_i = (z & (1 << i)) ? -1 : 1;
        for (let j = i + 1; j < n; j++) {
          const J_ij = isingDungeon.matrixJ[i][j];
          if (J_ij !== 0) {
            const s_j = (z & (1 << j)) ? -1 : 1;
            energy_z += J_ij * s_i * s_j;
          }
        }
        if (isingDungeon.h[i] !== 0) {
          energy_z += isingDungeon.h[i] * s_i;
        }
      }

      const phase = -gamma_l * energy_z;
      const cosP = Math.cos(phase);
      const sinP = Math.sin(phase);

      const r = real[z];
      const im = imag[z];

      // Multiplicación compleja: (r + i*im) * (cosP + i*sinP)
      real[z] = r * cosP - im * sinP;
      imag[z] = r * sinP + im * cosP;
    }
  }

  // Aplica el operador unitario mezclador U_M(beta) = exp(-i * beta * sum X_i) = prod_i exp(-i * beta * X_i)
  // exp(-i * beta * X) = cos(beta) * I - i * sin(beta) * X
  applyMixerUnitary(state, beta_l) {
    const n = this.numQubits;
    const dim = this.dim;
    const cosB = Math.cos(beta_l);
    const sinB = Math.sin(beta_l);

    // Aplicamos la rotación de 1 qubit exp(-i beta X) secuencialmente a cada qubit
    for (let qubit = 0; qubit < n; qubit++) {
      const bitMask = 1 << qubit;
      for (let z = 0; z < dim; z++) {
        if ((z & bitMask) === 0) {
          const z_flipped = z | bitMask;

          const r0 = state.real[z];
          const i0 = state.imag[z];
          const r1 = state.real[z_flipped];
          const i1 = state.imag[z_flipped];

          // |0> -> cos(beta)|0> - i*sin(beta)|1>
          // |1> -> -i*sin(beta)|0> + cos(beta)|1>
          state.real[z] = cosB * r0 + sinB * i1;
          state.imag[z] = cosB * i0 - sinB * r1;

          state.real[z_flipped] = cosB * r1 + sinB * i0;
          state.imag[z_flipped] = cosB * i1 - sinB * r0;
        }
      }
    }
  }

  // Simula el circuito completo QAOA de profundidad p
  simulateCircuit(isingDungeon, gamma = this.gamma, beta = this.beta, p = this.p) {
    const state = this.initUniformSuperposition();

    for (let l = 0; l < p; l++) {
      this.applyCostUnitary(state, gamma[l], isingDungeon);
      this.applyMixerUnitary(state, beta[l]);
    }

    return state;
  }

  // Calcula la distribución de probabilidad P(z) = |<z|psi>|^2
  getProbabilities(state) {
    const dim = this.dim;
    const probs = new Float64Array(dim);
    for (let z = 0; z < dim; z++) {
      probs[z] = state.real[z] * state.real[z] + state.imag[z] * state.imag[z];
    }
    return probs;
  }

  // Calcula el valor esperado de energía del Hamiltoniano de costo:
  // <H_C> = <psi | H_C | psi> = sum_{z} P(z) * E(z)
  calculateExpectedEnergy(isingDungeon, gamma = this.gamma, beta = this.beta, p = this.p) {
    const state = this.simulateCircuit(isingDungeon, gamma, beta, p);
    const probs = this.getProbabilities(state);
    const n = this.numQubits;
    const dim = this.dim;

    let expectedEnergy = 0;
    for (let z = 0; z < dim; z++) {
      let energy_z = 0;
      for (let i = 0; i < n; i++) {
        const s_i = (z & (1 << i)) ? -1 : 1;
        for (let j = i + 1; j < n; j++) {
          const J_ij = isingDungeon.matrixJ[i][j];
          if (J_ij !== 0) {
            const s_j = (z & (1 << j)) ? -1 : 1;
            energy_z += J_ij * s_i * s_j;
          }
        }
        if (isingDungeon.h[i] !== 0) {
          energy_z += isingDungeon.h[i] * s_i;
        }
      }
      expectedEnergy += probs[z] * energy_z;
    }

    return {
      expectedEnergy: Math.round(expectedEnergy * 1000) / 1000,
      state: state,
      probabilities: probs
    };
  }

  // Muestrea disparos (shots) del circuito cuántico simulando colapso de función de onda
  sampleShots(probabilities, numShots = 256) {
    const dim = this.dim;
    const counts = {};
    for (let s = 0; s < numShots; s++) {
      const rand = Math.random();
      let cumProb = 0;
      let sampled_z = 0;
      for (let z = 0; z < dim; z++) {
        cumProb += probabilities[z];
        if (rand <= cumProb || z === dim - 1) {
          sampled_z = z;
          break;
        }
      }
      const bitstring = sampled_z.toString(2).padStart(this.numQubits, '0');
      counts[bitstring] = (counts[bitstring] || 0) + 1;
    }
    return counts;
  }

  // Genera una cuadrícula del paisaje energético (gamma vs beta) para el radar holográfico del juego
  computeEnergyLandscape(isingDungeon, steps = 16) {
    const landscape = [];
    const gammaRange = [0, Math.PI];
    const betaRange = [0, Math.PI / 2];

    for (let g = 0; g < steps; g++) {
      const row = [];
      const currentGamma = (g / (steps - 1)) * (gammaRange[1] - gammaRange[0]) + gammaRange[0];
      for (let b = 0; b < steps; b++) {
        const currentBeta = (b / (steps - 1)) * (betaRange[1] - betaRange[0]) + betaRange[0];
        const res = this.calculateExpectedEnergy(isingDungeon, [currentGamma], [currentBeta], 1);
        row.push({
          gamma: currentGamma,
          beta: currentBeta,
          energy: res.expectedEnergy
        });
      }
      landscape.push(row);
    }
    return landscape;
  }

  // Optimizador clásico híbrido (SPSA / Gradient Descent local simplificado)
  // Ayuda al jugador a encontrar los ángulos óptimos para desbloquear el ratio de resonancia
  optimizeParameters(isingDungeon, maxIters = 25) {
    let bestGamma = [...this.gamma];
    let bestBeta = [...this.beta];
    let bestRes = this.calculateExpectedEnergy(isingDungeon, bestGamma, bestBeta, this.p);
    let currentEnergy = bestRes.expectedEnergy;

    const lr = 0.08;
    const delta = 0.04;

    for (let iter = 0; iter < maxIters; iter++) {
      for (let l = 0; l < this.p; l++) {
        // Gradiente numérico para gamma_l
        const gPlus = [...bestGamma]; gPlus[l] += delta;
        const gMinus = [...bestGamma]; gMinus[l] -= delta;
        const eGPlus = this.calculateExpectedEnergy(isingDungeon, gPlus, bestBeta, this.p).expectedEnergy;
        const eGMinus = this.calculateExpectedEnergy(isingDungeon, gMinus, bestBeta, this.p).expectedEnergy;
        const gradG = (eGPlus - eGMinus) / (2 * delta);
        bestGamma[l] = Math.max(0, Math.min(Math.PI, bestGamma[l] - lr * gradG));

        // Gradiente numérico para beta_l
        const bPlus = [...bestBeta]; bPlus[l] += delta;
        const bMinus = [...bestBeta]; bMinus[l] -= delta;
        const eBPlus = this.calculateExpectedEnergy(isingDungeon, bestGamma, bPlus, this.p).expectedEnergy;
        const eBMinus = this.calculateExpectedEnergy(isingDungeon, bestGamma, bMinus, this.p).expectedEnergy;
        const gradB = (eBPlus - eBMinus) / (2 * delta);
        bestBeta[l] = Math.max(0, Math.min(Math.PI / 2, bestBeta[l] - lr * gradB));
      }
    }

    const finalRes = this.calculateExpectedEnergy(isingDungeon, bestGamma, bestBeta, this.p);
    this.gamma = bestGamma;
    this.beta = bestBeta;

    return {
      optimalGamma: bestGamma,
      optimalBeta: bestBeta,
      minExpectedEnergy: finalRes.expectedEnergy,
      approximationRatio: isingDungeon.getApproximationRatio(finalRes.expectedEnergy)
    };
  }
}
