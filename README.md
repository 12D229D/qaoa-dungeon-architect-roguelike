# QAOA Dungeon Architect & Ising Spin-Glass Roguelike ⚛️🗡️

> **Categoría:** 🎮 Videojuego Táctico / Optimización Cuántica Híbrida  
> **Capa Arquitectónica:** Capa 4 de Computación Cuántica Híbrida  
> **Stack:** HTML5 Semántico + CSS3 HSL Dark Mode + Vanilla ES2024 Modules + Web Audio API + OpenQASM 3.0 / Google Cirq  

---

## 🌌 Lore del Juego: Los Arquitectos de Resonancia

En los confines del multiverso cuántico, las dimensiones están selladas por **Vidrios de Espín de Ising** y barreras de frustración magnética creadas por antiguos guardianes. Como un *Arquitecto de Resonancia*, portas un procesador cuántico variacional capaz de proyectar operadores unitarios sobre el tejido de la realidad.

Manipulando los ángulos variacionales $(\vec{\gamma}, \vec{\beta})$ del circuito **QAOA (*Quantum Approximate Optimization Algorithm*)**, alteras las fases cuánticas y la superposición de los espines del laberinto para encontrar el **estado fundamental de mínima energía**, disolver los escudos antiferromagnéticos y desbloquear el portal de ascenso dimensional.

---

## 🧮 Fundamentos Matemáticos y Físicos

### 1. Modelo de Vidrio de Espín de Ising (Hamiltoniano de Costo)
Cada piso del laberinto es un grafo no dirigido $G = (V, E)$ donde cada cámara de espín $i \in V$ tiene un estado de espín $s_i \in \{+1, -1\}$ (equivalente a $|0\rangle$ o $|1\rangle$ en la base computacional de Pauli-$Z$):

$$\hat{H}_C = \sum_{(i, j) \in E} J_{ij} \hat{Z}_i \hat{Z}_j + \sum_{i \in V} h_i \hat{Z}_i$$

- **$J_{ij} > 0$ (Acoplamiento Antiferromagnético):** Los espines adyacentes prefieren apuntar en direcciones opuestas ($+1$ y $-1$). Si ambos tienen el mismo signo, el enlace se encuentra **frustrado**, activando un haz láser defensivo.
- **$J_{ij} < 0$ (Acoplamiento Ferromagnético):** Los espines prefieren alinearse en la misma dirección.
- **$h_i$ (Campo Magnético Local):** Polariza individualmente cada qubit introduciendo un sesgo de energía potencial.

### 2. Algoritmo Cuántico QAOA (*Quantum Approximate Optimization Algorithm*)
El circuito variacional de profundidad $p$ se define como:

$$|\psi(\vec{\gamma}, \vec{\beta})\rangle = \prod_{l=1}^p \left( e^{-i \beta_l \hat{H}_M} e^{-i \gamma_l \hat{H}_C} \right) |+\rangle^{\otimes n}$$

1. **Estado Inicial:** Superposición uniforme $|+\rangle^{\otimes n} = \frac{1}{\sqrt{2^n}} \sum_{z \in \{0, 1\}^n} |z\rangle$, obtenido aplicando compuertas Hadamard $H$ a todos los qubits.
2. **Operador Unitario de Costo $\hat{U}_C(\gamma_l) = e^{-i \gamma_l \hat{H}_C}$:** Rota la fase de cada estado base computacional proporcionalmente a su energía clásica $E(z)$.
3. **Operador Unitario Mezclador Transversal $\hat{U}_M(\beta_l) = e^{-i \beta_l \sum_i \hat{X}_i}$:** Induce transiciones y mezcla amplitudes mediante rotaciones de Pauli-$X$.
4. **Valor Esperado:** El motor calcula $\langle \hat{H}_C \rangle = \langle \psi | \hat{H}_C | \psi \rangle$ y busca minimizarlo hacia la energía fundamental $E_{\min}$.
5. **Ratio de Aproximación:**
   $$r = \frac{E_{\max} - \langle \hat{H}_C \rangle}{E_{\max} - E_{\min}} \in [0, 1]$$
   Alcanzar un ratio superior al $85\%$ o la energía fundamental disuelve todas las frustraciones y abre el Portal Dimensional.

---

## 🎮 Mecánicas de Juego

1. **Exploración de Salas:** Haz clic en los nodos de la mazmorra conectados para mover a tu personaje.
2. **Calibración Cuántica:** Ajusta los sliders de $\gamma$ (ángulo de costo) y $\beta$ (ángulo mezclador) o haz clic en el radar de calor 2D para explorar el paisaje energético.
3. **Optimización Asistida:** Usa el botón `Auto-Optimizar (SPSA)` para que el optimizador clásico híbrido ejecute descenso de gradiente estocástico sobre los ángulos.
4. **Colapso Cuántico:** Presiona la barra espaciadora o el botón `Colapso Cuántico` para muestrear la distribución de probabilidad y colapsar la configuración de los espines.
5. **Combate Táctico por Turnos:**
   - **Pulso Pauli-X:** Ataque de inversión de espín.
   - **Golpe Hadamard:** Crea superposición con probabilidad de interferencia constructiva crítica o destructiva.
   - **Descarga QAOA:** Libera una onda de choque proporcional al ratio de aproximación $r$.
   - **Escudo de Fase:** Genera coherencia protectora contra ataques de decoherencia.
6. **Exportación de Circuitos:** Exporta los circuitos de tu partida a formato estándar **OpenQASM 3.0** o código Python ejecutable con **Google Cirq**.

---

## 🛠️ Estructura del Código

```text
qaoa-dungeon-architect-roguelike/
├── index.html              # Lienzo táctico SPA y controles variacionales
├── css/
│   └── style.css           # Paleta HSL Cyber-Fantasy Dark (sin Tailwind)
├── js/
│   ├── ising-dungeon.js    # Grafo de espín de Ising, cálculo de energía y estado fundamental
│   ├── qaoa-engine.js      # Simulador exacto de vector de estado para QAOA y SPSA
│   ├── combat-system.js    # Sistema de turnos cuánticos y reliquias
│   ├── dungeon-renderer.js # Renderizado procedural en Canvas 2D con partículas
│   ├── qasm-exporter.js    # Exportador a OpenQASM 3.0 y Google Cirq
│   └── app.js              # Controlador principal y Web Audio API
├── README.md               # Esta guía
└── plan.md                 # Bitácora de especificación y arquitectura
```
