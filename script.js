// ============================================
//   HCI LAB 2 — Fitts' Law Script
// ============================================

let lives = 3;
let trial = 0;
let sumTime = 0;
let startTime = 0;
let dataLog = [];
let isActive = false;

const player   = document.getElementById('player');
const target   = document.getElementById('target');
const obstacle = document.getElementById('obstacle');
const gameArea = document.getElementById('gameArea');

// ---- Sync labels and ID when dropdowns change ----
function syncLabels() {
    const W = parseInt(document.getElementById('sizeSelect').value);
    const D = parseInt(document.getElementById('distanceSelect').value);

    document.getElementById('widthLabel').textContent = W;
    document.getElementById('distanceLabel').textContent = D;

    const ID = Math.log2(D / W + 1);
    document.getElementById('idValue').textContent = ID.toFixed(2);
}

// ---- Set status indicator ----
function setStatus(state, text) {
    const dot  = document.getElementById('statusDot');
    const label = document.getElementById('statusText');
    dot.className = 'status-dot ' + state;
    label.textContent = text;
}

// ---- Start Task ----
function startTask() {
    if (isActive) return;

    const W = parseInt(document.getElementById('sizeSelect').value);
    const D = parseInt(document.getElementById('distanceSelect').value);
    const hasObstacle = document.getElementById('obstacleSelect').value === 'on';

    syncLabels();

    const playerRect = player.getBoundingClientRect();
    const gameRect   = gameArea.getBoundingClientRect();

    const angle  = Math.PI / 4; // 45°
    const targetX = (playerRect.left - gameRect.left) + D * Math.cos(angle);
    const targetY = (playerRect.top  - gameRect.top)  - D * Math.sin(angle);

    target.style.width  = W + 'px';
    target.style.height = W + 'px';
    target.style.left   = targetX + 'px';
    target.style.top    = targetY + 'px';
    target.style.display = 'flex';
    target.classList.remove('hit-flash');

    // Obstacle
    if (hasObstacle) {
        obstacle.style.width  = D + 'px';
        obstacle.style.height = '8px';
        obstacle.style.left   = (playerRect.left - gameRect.left + 40) + 'px';
        obstacle.style.top    = (targetY + W / 2) + 'px';
        obstacle.style.transform = 'rotate(-45deg)';
        obstacle.style.transformOrigin = 'left center';
        obstacle.style.display = 'block';
    } else {
        obstacle.style.display = 'none';
    }

    // Hide arena hint
    document.getElementById('arenaHint').style.display = 'none';

    isActive = true;
    startTime = performance.now();
    setStatus('active', 'RUNNING');
}

// ---- Hit ----
target.addEventListener('click', function (e) {
    if (!isActive) return;
    e.stopPropagation();

    const mt = Math.round(performance.now() - startTime);

    trial++;
    sumTime += mt;
    const avgTime = Math.round(sumTime / trial);

    const W  = parseInt(document.getElementById('sizeSelect').value);
    const D  = parseInt(document.getElementById('distanceSelect').value);
    const ID = Math.log2(D / W + 1);

    dataLog.push({
        trial, condition: `D${D}_W${W}`,
        D_px: D, W_px: W,
        ID_bits: ID.toFixed(3),
        MT_ms: mt, hit: true,
        timestamp: new Date().toISOString()
    });

    // Update stats
    document.getElementById('trial').textContent   = trial;
    document.getElementById('avgTime').textContent  = avgTime + ' ms';
    document.getElementById('lastTime').textContent = mt + ' ms';

    // Flash hit
    target.classList.add('hit-flash');
    setTimeout(() => { target.style.display = 'none'; }, 200);

    // Add log entry
    addLogEntry(trial, mt);

    isActive = false;
    setStatus('idle', 'IDLE');
});

// ---- Miss ----
gameArea.addEventListener('click', function (e) {
    if (!isActive) return;
    if (e.target === target || target.contains(e.target)) return;

    lives--;
    updateLives();

    dataLog.push({
        trial: trial + 1, condition: `D${document.getElementById('distanceSelect').value}_W${document.getElementById('sizeSelect').value}`,
        D_px: document.getElementById('distanceSelect').value,
        W_px: document.getElementById('sizeSelect').value,
        ID_bits: Math.log2(parseInt(document.getElementById('distanceSelect').value) / parseInt(document.getElementById('sizeSelect').value) + 1).toFixed(3),
        MT_ms: Math.round(performance.now() - startTime),
        hit: false,
        timestamp: new Date().toISOString()
    });

    if (lives === 0) {
        target.style.display = 'none';
        isActive = false;
        setStatus('idle', 'GAME OVER');
        showGameOver();
    } else {
        target.style.display = 'none';
        isActive = false;
        setStatus('idle', 'MISS');
    }
});

// ---- Update lives UI ----
function updateLives() {
    const lifeEls = document.querySelectorAll('.life');
    lifeEls.forEach((el, i) => {
        el.classList.toggle('lost', i >= lives);
    });
}

// ---- Add trial log entry ----
function addLogEntry(trialNum, mt) {
    const log = document.getElementById('trialLog');
    const empty = log.querySelector('.log-empty');
    if (empty) empty.remove();

    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `<span class="log-trial">#${trialNum}</span><span class="log-mt">${mt} ms</span>`;
    log.prepend(entry);
}

// ---- Game Over ----
function showGameOver() {
    const hint = document.getElementById('arenaHint');
    hint.textContent = 'GAME OVER — Export your data';
    hint.style.display = 'flex';
}

// ---- Reset ----
function resetTask() {
    lives = 3;
    trial = 0;
    sumTime = 0;
    dataLog = [];
    isActive = false;

    updateLives();
    document.getElementById('trial').textContent    = '0';
    document.getElementById('avgTime').textContent  = '—';
    document.getElementById('lastTime').textContent = '—';
    target.style.display   = 'none';
    obstacle.style.display = 'none';

    const hint = document.getElementById('arenaHint');
    hint.textContent = 'Configure & press START';
    hint.style.display = 'flex';

    const log = document.getElementById('trialLog');
    log.innerHTML = '<span class="log-empty">No trials yet</span>';

    setStatus('idle', 'IDLE');
    syncLabels();
}

// ---- Export CSV ----
function downloadData() {
    if (dataLog.length === 0) {
        alert('No data to export yet.');
        return;
    }

    let csv = 'trial_index,condition_id,D_px,W_px,ID_bits,MT_ms,hit,timestamp_iso\n';

    dataLog.forEach(row => {
        csv += `${row.trial},${row.condition},${row.D_px},${row.W_px},${row.ID_bits},${row.MT_ms},${row.hit},${row.timestamp}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = window.URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `fitts-law-${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

// ---- Init ----
syncLabels();
setStatus('idle', 'IDLE');
