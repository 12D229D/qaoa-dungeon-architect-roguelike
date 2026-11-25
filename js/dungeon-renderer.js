// dungeon-renderer.js - Renderizado en Canvas 2D de la mazmorra de Ising, líneas de resonancia y efectos cuánticos

export class DungeonRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.time = 0;
  }

  // Inicializa partículas de fluctuación de vacío cuántico
  initParticles(count = 45) {
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        radius: Math.random() * 2 + 1,
        color: Math.random() > 0.5 ? 'hsla(180, 100%, 60%, ' : 'hsla(280, 95%, 65%, ',
        alpha: Math.random() * 0.6 + 0.2
      });
    }
  }

  render(dungeon, playerPos = 0, selectedNode = null) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.time += 0.03;

    // Fondo Cyber-Fantasy Dark con degradado radial
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w / 1.5);
    bgGrad.addColorStop(0, 'hsl(255, 35%, 12%)');
    bgGrad.addColorStop(1, 'hsl(260, 45%, 6%)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Malla sutil cuántica de fondo
    this.drawGrid();

    // Dibujar y actualizar partículas
    this.renderParticles();

    // Dibujar enlaces magnéticos de acoplamiento J_ij
    this.renderCouplings(dungeon);

    // Dibujar cámaras / nodos de espín s_i
    this.renderNodes(dungeon, playerPos, selectedNode);
  }

  drawGrid() {
    const ctx = this.ctx;
    ctx.strokeStyle = 'hsla(260, 40%, 25%, 0.15)';
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x < this.canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.canvas.width, y);
      ctx.stroke();
    }
  }

  renderParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = this.canvas.width;
      if (p.x > this.canvas.width) p.x = 0;
      if (p.y < 0) p.y = this.canvas.height;
      if (p.y > this.canvas.height) p.y = 0;

      ctx.fillStyle = `${p.color}${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderCouplings(dungeon) {
    const ctx = this.ctx;
    for (const edge of dungeon.edges) {
      const uNode = dungeon.nodes[edge.u];
      const vNode = dungeon.nodes[edge.v];
      if (!uNode || !vNode) continue;

      ctx.save();
      const s_u = dungeon.spins[edge.u];
      const s_v = dungeon.spins[edge.v];
      const linkEnergy = edge.J * s_u * s_v;
      const isFrustrated = linkEnergy > 0;

      ctx.beginPath();
      ctx.moveTo(uNode.x, uNode.y);
      ctx.lineTo(vNode.x, vNode.y);

      if (isFrustrated) {
        // Enlace frustrado / Barrera láser activa (Rojo Carmesí / Naranja eléctrico)
        ctx.strokeStyle = `hsla(10, 90%, 55%, ${0.6 + Math.sin(this.time * 5) * 0.3})`;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        
        // Brillo de advertencia
        ctx.strokeStyle = 'hsla(30, 100%, 60%, 0.3)';
        ctx.lineWidth = 7;
        ctx.stroke();
      } else {
        // Enlace satisfecho / Conexión resonante estable (Cian / Verde Neón)
        ctx.strokeStyle = edge.isAntiferro ? 'hsla(185, 95%, 55%, 0.7)' : 'hsla(150, 90%, 50%, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([]);
        ctx.stroke();
      }
      ctx.restore();

      // Etiqueta del valor J_ij en el punto medio del enlace
      const midX = (uNode.x + vNode.x) / 2;
      const midY = (uNode.y + vNode.y) / 2;
      ctx.save();
      ctx.fillStyle = 'hsla(260, 30%, 15%, 0.85)';
      ctx.fillRect(midX - 18, midY - 10, 36, 18);
      ctx.strokeStyle = isFrustrated ? 'hsl(10, 80%, 60%)' : 'hsl(185, 80%, 50%)';
      ctx.strokeRect(midX - 18, midY - 10, 36, 18);
      ctx.fillStyle = isFrustrated ? 'hsl(20, 100%, 75%)' : 'hsl(185, 100%, 85%)';
      ctx.font = '10px "Orbitron", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`J:${edge.J}`, midX, midY);
      ctx.restore();
    }
  }

  renderNodes(dungeon, playerPos, selectedNode) {
    const ctx = this.ctx;
    for (let i = 0; i < dungeon.nodes.length; i++) {
      const node = dungeon.nodes[i];
      const isPlayerHere = playerPos === i;
      const isSelected = selectedNode === i;
      const spin = dungeon.spins[i]; // +1 o -1

      ctx.save();
      // Aura de energía dependiente del espín
      const auraColor = spin > 0 ? 'hsla(190, 100%, 55%, 0.3)' : 'hsla(280, 100%, 60%, 0.3)';
      const nodeRadius = 26;

      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeRadius + 6 + Math.sin(this.time * 2 + i) * 3, 0, Math.PI * 2);
      ctx.fillStyle = auraColor;
      ctx.fill();

      // Cuerpo del nodo / Cámara de espín
      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = spin > 0 ? 'hsl(215, 60%, 18%)' : 'hsl(285, 60%, 18%)';
      ctx.strokeStyle = spin > 0 ? 'hsl(185, 100%, 55%)' : 'hsl(285, 100%, 65%)';
      ctx.lineWidth = isSelected ? 4 : 2.5;
      ctx.fill();
      ctx.stroke();

      // Indicador de espín (|0> / +1: Flecha arriba, |1> / -1: Flecha abajo)
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "Orbitron", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const arrow = spin > 0 ? '↑ (+1)' : '↓ (-1)';
      ctx.fillText(arrow, node.x, node.y - 2);

      // Etiqueta del nodo
      ctx.fillStyle = 'hsl(210, 40%, 90%)';
      ctx.font = '11px "Inter", sans-serif';
      ctx.fillText(node.name, node.x, node.y + nodeRadius + 14);

      // Icono de guardián si existe
      if (node.guardian && node.guardian.hp > 0) {
        ctx.fillStyle = 'hsl(350, 90%, 65%)';
        ctx.font = '12px sans-serif';
        ctx.fillText('👾', node.x + 18, node.y - 18);
      }

      // Icono de Portal Cuántico en el último nodo
      if (i === dungeon.nodes.length - 1) {
        ctx.fillStyle = dungeon.portalOpen ? 'hsl(140, 100%, 65%)' : 'hsl(0, 80%, 60%)';
        ctx.font = '14px sans-serif';
        ctx.fillText(dungeon.portalOpen ? '🌀 PORTAL ABIERTO' : '🔒 PORTAL BLOQUEADO', node.x, node.y - nodeRadius - 12);
      }

      // Marcador del Jugador (Arquitecto de Resonancia)
      if (isPlayerHere) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, nodeRadius + 10, 0, Math.PI * 2);
        ctx.strokeStyle = 'hsl(45, 100%, 60%)'; // Dorado espectral
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 4]);
        ctx.stroke();

        ctx.fillStyle = 'hsl(45, 100%, 65%)';
        ctx.font = 'bold 12px "Orbitron", monospace';
        ctx.fillText('★ JUGADOR', node.x, node.y - nodeRadius - 16);
      }

      ctx.restore();
    }
  }

  // Renderiza el radar holográfico del paisaje variacional (gamma vs beta) en un canvas secundario
  renderLandscape(landscapeCanvas, landscapeMatrix, currentGamma, currentBeta) {
    if (!landscapeCanvas || !landscapeMatrix || landscapeMatrix.length === 0) return;
    const ctx = landscapeCanvas.getContext('2d');
    const w = landscapeCanvas.width;
    const h = landscapeCanvas.height;

    const rows = landscapeMatrix.length;
    const cols = landscapeMatrix[0].length;
    const cellW = w / cols;
    const cellH = h / rows;

    // Encontrar min y max para normalizar colores del mapa de calor
    let minE = Infinity;
    let maxE = -Infinity;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const e = landscapeMatrix[r][c].energy;
        if (e < minE) minE = e;
        if (e > maxE) maxE = e;
      }
    }
    const range = (maxE - minE) || 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = landscapeMatrix[r][c].energy;
        const norm = (val - minE) / range; // 0 (min) a 1 (max)
        // Mapear: mínimo = cian/verde (hue 180-140), intermedio = morado (hue 280), máximo = rojo/amarillo (hue 0-40)
        const hue = (1 - norm) * 200 + 40; // 40 a 240
        ctx.fillStyle = `hsl(${hue}, 80%, ${30 + (1 - norm) * 35}%)`;
        ctx.fillRect(c * cellW, r * cellH, cellW + 1, cellH + 1);
      }
    }

    // Dibujar la cruz del punto operativo actual del jugador (gamma, beta)
    const normG = currentGamma / Math.PI;
    const normB = currentBeta / (Math.PI / 2);
    const cursorX = Math.max(0, Math.min(w, normG * w));
    const cursorY = Math.max(0, Math.min(h, normB * h));

    ctx.save();
    ctx.strokeStyle = 'hsl(45, 100%, 70%)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cursorX - 10, cursorY);
    ctx.lineTo(cursorX + 10, cursorY);
    ctx.moveTo(cursorX, cursorY - 10);
    ctx.lineTo(cursorX, cursorY + 10);
    ctx.stroke();
    ctx.restore();
  }
}
