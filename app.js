// app.js — Quini Lab v10 (Top 3 + Aviso)
const BLOCK_SIZE = 1000;
const fmt = n => String(n).padStart(2, '0');

let BLOQUES = [];
let SORTEOS = [];
let ESTADISTICAS = {}; 
let MAX_PUNTOS_GLOBAL = 1;
let TOP_3_GLOBAL = [];

// ---------- 1. Cargar CSV ----------
function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const sep = lines[0].includes(';') ? ';' : ',';
  const header = lines[0].split(sep).map(h => h.trim().toLowerCase());
  
  return lines.slice(1).map(line => {
    const cols = line.split(sep);
    const obj = {};
    header.forEach((h, i) => obj[h] = cols[i]?.trim());
    const nums = [obj.n1, obj.n2, obj.n3, obj.n4, obj.n5, obj.n6].map(Number).filter(n => !isNaN(n));
    return { fecha: obj.fecha, nums: nums.sort((a,b)=>a-b) };
  }).filter(s => s.nums.length === 6);
}

// ---------- 2. Regla ----------
function cumpleRegla(nums) {
  const decadas = new Set(nums.map(n => Math.floor(n / 10)));
  return decadas.size === 5;
}

// ---------- 3. Cálculo Matemático ----------
async function calcularEstadisticas() {
  let todasLasCombinaciones = []; 

  for (let i = 0; i < BLOQUES.length; i++) {
    ESTADISTICAS[i] = { 
      puntosVerde: 0, puntosRojo: 0, 
      maxVerde: 0, maxRojo: 0,
      combosVerde: {}, combosRojo: {},
      fechaImpacto: "" 
    };
  }

  SORTEOS.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

  for (let s = 0; s < SORTEOS.length; s++) {
    const sorteo = SORTEOS[s];
    const esRegla = cumpleRegla(sorteo.nums);
    const setSorteo = new Set(sorteo.nums);

    for (let b = 0; b < BLOQUES.length; b++) {
      const bloque = BLOQUES[b];
      let maxAciertos = 0;
      let combosHit = [];

      for (let i = 0; i < bloque.length; i++) {
        const combo = bloque[i];
        let aciertos = 0;
        for (let j = 0; j < 5; j++) {
          if (setSorteo.has(combo[j])) aciertos++;
        }

        if (aciertos >= 3) {
          if (aciertos > maxAciertos) {
            maxAciertos = aciertos;
            combosHit = [combo];
          } else if (aciertos === maxAciertos) {
            combosHit.push(combo);
          }
        }
      }

      if (maxAciertos >= 3) {
        let pts = maxAciertos === 5 ? 25 : (maxAciertos === 4 ? 5 : 1);
        const detalle = { aciertos: maxAciertos, fecha: sorteo.fecha };

        if (maxAciertos >= 4) {
          combosHit.forEach(c => {
            todasLasCombinaciones.push({ combo: c, aciertos: maxAciertos, fecha: sorteo.fecha, idBloque: b + 1 });
          });
        }

        if (esRegla) {
          ESTADISTICAS[b].puntosVerde += pts;
          if (maxAciertos > ESTADISTICAS[b].maxVerde) ESTADISTICAS[b].maxVerde = maxAciertos;
          combosHit.forEach(c => ESTADISTICAS[b].combosVerde[c.join(',')] = detalle);
        } else {
          ESTADISTICAS[b].puntosRojo += pts;
          if (maxAciertos > ESTADISTICAS[b].maxRojo) ESTADISTICAS[b].maxRojo = maxAciertos;
          combosHit.forEach(c => ESTADISTICAS[b].combosRojo[c.join(',')] = detalle);
        }

        if (maxAciertos >= 4) {
          if (!ESTADISTICAS[b].fechaImpacto || new Date(sorteo.fecha) > new Date(ESTADISTICAS[b].fechaImpacto)) {
            ESTADISTICAS[b].fechaImpacto = sorteo.fecha;
          }
        }
      }
    }
    
    if (s % 20 === 0) await new Promise(r => setTimeout(r, 0));
  }

  const conteoGlobal = {};
  todasLasCombinaciones.forEach(item => {
    const key = item.combo.join(',');
    if (!conteoGlobal[key]) {
      conteoGlobal[key] = { combo: item.combo, veces: 0, maxAciertos: 0, fechaReciente: "1970-01-01", idBloque: item.idBloque };
    }
    conteoGlobal[key].veces += 1;
    if (item.aciertos > conteoGlobal[key].maxAciertos) conteoGlobal[key].maxAciertos = item.aciertos;
    if (new Date(item.fecha) > new Date(conteoGlobal[key].fechaReciente)) conteoGlobal[key].fechaReciente = item.fecha;
  });

  let arrayTop = Object.values(conteoGlobal);
  arrayTop.sort((a, b) => {
    if (b.veces !== a.veces) return b.veces - a.veces;
    if (b.maxAciertos !== a.maxAciertos) return b.maxAciertos - a.maxAciertos;
    return new Date(b.fechaReciente) - new Date(a.fechaReciente);
  });

  TOP_3_GLOBAL = arrayTop.slice(0, 3);
  renderTop3(TOP_3_GLOBAL);

  MAX_PUNTOS_GLOBAL = 1;
  Object.values(ESTADISTICAS).forEach(s => {
    const max = Math.max(s.puntosVerde, s.puntosRojo);
    if (max > MAX_PUNTOS_GLOBAL) MAX_PUNTOS_GLOBAL = max;
  });
}

// ---------- 4. LocalStorage y Aviso ----------
function cargarSorteosLocales() {
  const guardados = localStorage.getItem('quini_sorteos_extra');
  if (guardados) {
    const extras = JSON.parse(guardados);
    if (extras.length > 0) window.ULTIMO_CARGADO = extras[extras.length - 1];
    SORTEOS = [...extras, ...SORTEOS];
  }
}

function analizarUltimoSorteo() {
  if (!window.ULTIMO_CARGADO) return;
  const sorteo = window.ULTIMO_CARGADO;
  let bloqueDestino = -1;
  let maxAciertosDestino = 0;
  
  BLOQUES.forEach((bloque, idx) => {
    let aciertosMax = 0;
    for (let i = 0; i < bloque.length; i++) {
      let aciertos = 0;
      for (let j = 0; j < 5; j++) {
        if (sorteo.nums.includes(bloque[i][j])) aciertos++;
      }
      if (aciertos > aciertosMax) aciertosMax = aciertos;
    }
    if (aciertosMax > maxAciertosDestino) {
      maxAciertosDestino = aciertosMax;
      bloqueDestino = idx;
    }
  });

  const el = document.getElementById('aviso-ultimo');
  if (el) {
    el.style.display = 'block';
    const statBloque = ESTADISTICAS[bloqueDestino];
    let categoria = "🌱 RANDOM";
    if (statBloque.puntosRojo === 0 && statBloque.puntosVerde === 0) categoria = "🕳️ VACÍA";
    else if (TOP_3_GLOBAL.some(t => t.idBloque === bloqueDestino + 1)) categoria = "🔥 RANKEADA (Top 3)";
    
    el.innerHTML = `
      <div style="font-size: 1.2rem; font-weight: bold; margin-bottom: 5px;">🔔 Último sorteo: ${sorteo.fecha}</div>
      <div style="font-size: 1rem; color: var(--accent);">Fue al Bloque <b>#${String(bloqueDestino + 1).padStart(2, '0')}</b> (${maxAciertosDestino} aciertos)</div>
      <div style="margin-top: 8px; font-size: 0.95rem;">Categoría: <span style="font-weight: bold; background: rgba(0,0,0,0.3); padding: 3px 8px; border-radius: 4px;">${categoria}</span></div>
    `;
  }
}

// ---------- 5. Render Top 3 ----------
function renderTop3(top3) {
  const container = document.getElementById('top3-container');
  if (!container) return;
  if (top3.length === 0) {
    container.innerHTML = '<p style="color: var(--muted); font-size: 0.9rem;">No hay combinaciones con 4 o 5 aciertos aún.</p>';
    return;
  }
  container.innerHTML = '';
  top3.forEach((item, index) => {
    const el = document.createElement('div');
    el.className = `top3-card ${item.maxAciertos === 5 ? 'hit-green' : 'hit-red'}`;
    let medal = index === 0 ? "🥇" : (index === 1 ? "🥈" : "🥉");
    el.innerHTML = `
      <div class="top3-medal">${medal}</div>
      <div class="top3-nums">${item.combo.map(fmt).join(' · ')}</div>
      <div class="top3-stats">
        <span class="pct-badge ${item.maxAciertos === 5 ? 'green' : 'red'}">${item.maxAciertos} Aciertos</span>
        <span style="font-size: 0.8rem; color: var(--muted);">se repitió <b>${item.veces}</b> veces</span>
      </div>
      <div style="font-size: 0.75rem; opacity: 0.8; margin-top: 4px;">Última vez: ${item.fechaReciente} · Bloque #${String(item.idBloque).padStart(2, '0')}</div>
    `;
    container.appendChild(el);
  });
}

// ---------- 6. Init ----------
async function init() {
  try {
    const [combosRes, csvRes] = await Promise.all([
      fetch('combinaciones.json').then(r => r.json()),
      fetch('data/sorteos.csv').then(r => r.text())
    ]);

    SORTEOS = parseCSV(csvRes);
    cargarSorteosLocales();

    BLOQUES = [];
    for (let i = 0; i < combosRes.length; i += BLOCK_SIZE) {
      BLOQUES.push(combosRes.slice(i, i + BLOCK_SIZE));
    }

    const cumple = SORTEOS.filter(s => cumpleRegla(s.nums)).length;
    document.getElementById('stats').innerHTML =
      `<span><b>${combosRes.length.toLocaleString('es-AR')}</b> combinaciones</span>
       <span><b>${BLOQUES.length}</b> bloques</span>
       <span><b>${SORTEOS.length}</b> sorteos</span>
       <span style="color:#4ade80"><b>${cumple}</b> regla exacta</span>
       <span style="color:#f87171"><b>${SORTEOS.length - cumple}</b> otros</span>`;

    document.getElementById('stats').innerHTML += '<br><span class="hint" id="loadingMsg">⏳ Calculando Top 3 y Aciertos...</span>';
    
    setTimeout(async () => {
      await calcularEstadisticas();
      document.getElementById('loadingMsg').textContent = '✅ Listo';
      setTimeout(() => document.getElementById('loadingMsg').style.display = 'none', 2000);
      analizarUltimoSorteo();
      renderGrid();
    }, 50);

  } catch (e) {
    document.getElementById('stats').textContent = 'Error: ' + e.message;
    console.error(e);
  }
}

// ---------- 7. Render Grilla ----------
function renderGrid() {
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  
  let indices = Array.from({length: BLOQUES.length}, (_, i) => i);
  indices.sort((a, b) => {
    const statA = ESTADISTICAS[a];
    const statB = ESTADISTICAS[b];
    const maxPtsA = Math.max(statA.puntosVerde, statA.puntosRojo);
    const maxPtsB = Math.max(statB.puntosVerde, statB.puntosRojo);
    if (maxPtsB !== maxPtsA) return maxPtsB - maxPtsA;
    const fechaA = statA.fechaImpacto ? new Date(statA.fechaImpacto).getTime() : 0;
    const fechaB = statB.fechaImpacto ? new Date(statB.fechaImpacto).getTime() : 0;
    if (fechaA !== fechaB) return fechaB - fechaA;
    return a - b;
  });

  indices.forEach(idx => {
    const bloque = BLOQUES[idx];
    const desde = idx * BLOCK_SIZE + 1;
    const hasta = idx * BLOCK_SIZE + bloque.length;
    const stat = ESTADISTICAS[idx];

    const pctVerde = Math.round((stat.puntosVerde / MAX_PUNTOS_GLOBAL) * 100);
    const pctRojo = Math.round((stat.puntosRojo / MAX_PUNTOS_GLOBAL) * 100);
    
    const maxPct = Math.max(pctVerde, pctRojo);
    const bgColor = pctVerde > pctRojo ? 'rgba(74, 222, 128, 0.15)' : 'rgba(248, 113, 113, 0.15)';
    const borderCol = pctVerde > pctRojo ? 'var(--green)' : (pctRojo > 0 ? 'var(--red)' : 'var(--border)');
    const maxRecord = Math.max(stat.maxVerde, stat.maxRojo);
    const fechaMostrar = stat.fechaImpacto ? `🔥 ${stat.fechaImpacto}` : '';

    const card = document.createElement('button');
    card.className = 'block';
    card.style.borderColor = borderCol;
    
    card.innerHTML = `
      <div class="block-bg-fill" style="height: ${maxPct}%; background: ${bgColor};"></div>
      <div class="block-header">
        <span class="block-id">#${String(idx + 1).padStart(2, '0')}</span>
        <span class="block-range">${desde}–${hasta}</span>
      </div>
      <div class="block-date" style="color: var(--accent); font-weight: bold; font-size: 0.8rem;">${fechaMostrar}</div>
      <div class="pct-badges">
        ${pctVerde > 0 ? `<span class="pct-badge green">${pctVerde}% V</span>` : ''}
        ${pctRojo > 0 ? `<span class="pct-badge red">${pctRojo}% R</span>` : ''}
      </div>
      <div style="font-size: 0.75rem; color: var(--muted); margin-top: auto; padding-top: 5px;">🏆 Máx: ${maxRecord} aciertos</div>
    `;
    
    card.addEventListener('click', () => openBlock(idx));
    grid.appendChild(card);
  });
}

// ---------- 8. Modal ----------
function openBlock(idx) {
  const bloque = BLOQUES[idx];
  const stat = ESTADISTICAS[idx];
  document.getElementById('modalTitle').textContent = `Bloque #${String(idx + 1).padStart(2, '0')} · Récord: ${Math.max(stat.maxVerde, stat.maxRojo)} aciertos`;
  const list = document.getElementById('modalList');
  list.innerHTML = '';
  
  const combosConDetalle = bloque.map(c => {
    const key = c.join(',');
    let hit = null;
    if (stat.combosVerde[key]) hit = { ...stat.combosVerde[key], tipo: 'verde' };
    else if (stat.combosRojo[key]) hit = { ...stat.combosRojo[key], tipo: 'rojo' };
    return { combo: c, hit };
  });

  combosConDetalle.sort((a, b) => {
    if (a.hit && !b.hit) return -1;
    if (!a.hit && b.hit) return 1;
    if (a.hit && b.hit) {
      if (b.hit.aciertos !== a.hit.aciertos) return b.hit.aciertos - a.hit.aciertos; 
      return new Date(b.hit.fecha) - new Date(a.hit.fecha); 
    }
    return a.combo[0] - b.combo[0]; 
  });

  combosConDetalle.forEach(item => {
    const chip = document.createElement('div');
    chip.className = 'combo';
    const numStr = item.combo.map(fmt).join(' · ');
    
    if (item.hit) {
      const claseColor = item.hit.tipo === 'verde' ? 'hit-green' : 'hit-red';
      chip.classList.add(claseColor);
      chip.innerHTML = `
        <div style="font-size: 1rem; margin-bottom: 4px;">${numStr}</div>
        <div style="font-size: 0.7rem; opacity: 0.9; background: rgba(0,0,0,0.3); padding: 2px 4px; border-radius: 4px; display: inline-block;">
          🎯 ${item.hit.aciertos} aciertos · ${item.hit.fecha}
        </div>
      `;
      chip.style.display = 'flex';
      chip.style.flexDirection = 'column';
      chip.style.alignItems = 'center';
      chip.style.padding = '8px';
    } else {
      chip.textContent = numStr;
    }
    list.appendChild(chip);
  });

  document.getElementById('modal').classList.remove('hidden');
}

// ---------- 9. Eventos ----------
document.getElementById('closeModal').addEventListener('click', () => document.getElementById('modal').classList.add('hidden'));
document.getElementById('modal').addEventListener('click', e => { if (e.target.id === 'modal') e.currentTarget.classList.add('hidden'); });
document.getElementById('btnAddSorteo').addEventListener('click', () => document.getElementById('modalAdd').classList.remove('hidden'));
document.getElementById('closeModalAdd').addEventListener('click', () => document.getElementById('modalAdd').classList.add('hidden'));

document.getElementById('formAddSorteo').addEventListener('submit', (e) => {
  e.preventDefault();
  const fecha = document.getElementById('inputFecha').value;
  const numStr = document.getElementById('inputNumeros').value;
  const nums = numStr.split(/[\s,]+/).map(Number).filter(n => !isNaN(n) && n >= 0 && n <= 45);
  
  if (nums.length !== 6) {
    alert("Ingresá 6 números válidos.");
    return;
  }
  
  nums.sort((a,b)=>a-b);
  const guardados = localStorage.getItem('quini_sorteos_extra');
  const extras = guardados ? JSON.parse(guardados) : [];
  extras.push({ fecha, nums });
  localStorage.setItem('quini_sorteos_extra', JSON.stringify(extras));
  window.location.reload();
});

init();