(() => {
  "use strict";

  const WIDTH = 1280;
  const HEIGHT = 720;
  const canvas = document.getElementById("battlefield");
  const ctx = canvas.getContext("2d");
  const announcement = document.getElementById("unit-announcement");
  const sparkColor = getComputedStyle(document.documentElement).getPropertyValue("--spark-color").trim() || "#3B82F6";
  const units = [
    { name: "VANGUARD", role: "ASSAULT // FRONTLINE", ability: "BREACH CHARGE", movement: "BALANCED", speed: 3.2, x: 222, y: 334, startX: 222, startY: 334, color: "#b9d479", number: "01", shape: "heavy", hp: 120, maxHp: 120, energy: 100, maxEnergy: 100, energyCost: 35, abilityCooldown: 0, attackRange: 225, damage: 24, fireRate: .7, attackTimer: 0, moveX: 222, moveY: 334, shield: 0, shieldUntil: 0, dead: false },
    { name: "SPARK", role: "SCOUT // RECON", ability: "PULSE SCAN", movement: "HOVER", speed: 5.4, x: 320, y: 492, startX: 320, startY: 492, color: sparkColor, number: "02", shape: "scout", hp: 75, maxHp: 75, energy: 100, maxEnergy: 100, energyCost: 30, abilityCooldown: 0, attackRange: 205, damage: 13, fireRate: .46, attackTimer: 0, moveX: 320, moveY: 492, shield: 0, shieldUntil: 0, dead: false },
    { name: "BULWARK", role: "DEFENDER // SUPPORT", ability: "AEGIS SHIELD", movement: "TREADS", speed: 2.1, x: 242, y: 550, startX: 242, startY: 550, color: "#c5a873", number: "03", shape: "tank", hp: 180, maxHp: 180, energy: 100, maxEnergy: 100, energyCost: 40, abilityCooldown: 0, attackRange: 185, damage: 22, fireRate: .9, attackTimer: 0, moveX: 242, moveY: 550, shield: 0, shieldUntil: 0, dead: false }
  ];
  const initialRobotPositions = units.map((unit) => ({ x: unit.x, y: unit.y }));
  const levels = [
    {
      name: "TRAINING ROOM",
      description: "TRAINING · Select and position your squad to clear the room",
      enemyMultiplier: .62,
      timeLimit: 0,
      geometryShift: 0,
      movingObstacles: [],
      waves: [
        ["raider", "raider"],
        ["raider", "raider", "raider"],
        ["raider", "raider", "gunner"]
      ]
    },
    {
      name: "SHIFTING FRONT",
      description: "SHIFTING FRONT · Moving cover and a strict countdown",
      enemyMultiplier: .96,
      timeLimit: 110,
      geometryShift: 16,
      movingObstacles: [
        { x: 610, y: 325, width: 108, height: 18, axis: "x", travel: 55, speed: .85 },
        { x: 850, y: 435, width: 92, height: 18, axis: "y", travel: 55, speed: .72 }
      ],
      waves: [
        ["raider", "raider", "gunner"],
        ["raider", "gunner", "brute", "raider"],
        ["gunner", "brute", "raider", "gunner", "brute"]
      ]
    },
    {
      name: "FOUNDRY RUN",
      description: "FOUNDRY · Hold shifting lanes against medium resistance",
      enemyMultiplier: .96,
      timeLimit: 110,
      geometryShift: -18,
      movingObstacles: [
        { x: 600, y: 300, width: 96, height: 18, axis: "x", travel: 60, speed: 1.05 },
        { x: 910, y: 430, width: 82, height: 18, axis: "x", travel: 52, speed: .9 }
      ],
      waves: [
        ["raider", "raider", "gunner"],
        ["raider", "gunner", "brute", "raider"],
        ["gunner", "brute", "raider", "gunner", "brute"]
      ]
    },
    {
      name: "STORMFRONT",
      description: "STORMFRONT · Fast raiders and moving barricades",
      enemyMultiplier: 1.28,
      timeLimit: 110,
      geometryShift: 24,
      movingObstacles: [
        { x: 600, y: 300, width: 104, height: 18, axis: "x", travel: 60, speed: 1.15 },
        { x: 820, y: 370, width: 100, height: 18, axis: "x", travel: 66, speed: 1.05 },
        { x: 950, y: 430, width: 80, height: 18, axis: "x", travel: 50, speed: .95 }
      ],
      waves: [
        ["raider", "raider", "gunner", "raider"],
        ["brute", "raider", "gunner", "raider", "brute"],
        ["raider", "gunner", "brute", "raider", "gunner", "brute"]
      ]
    },
    {
      name: "COMMANDER SIEGE",
      description: "SIEGE · Coordinate all abilities to defeat the commander",
      enemyMultiplier: 1.42,
      timeLimit: 120,
      geometryShift: -26,
      movingObstacles: [
        { x: 610, y: 300, width: 110, height: 18, axis: "x", travel: 60, speed: 1.1 },
        { x: 820, y: 380, width: 98, height: 18, axis: "x", travel: 50, speed: 1.2 },
        { x: 1030, y: 380, width: 80, height: 18, axis: "y", travel: 45, speed: 1 }
      ],
      waves: [
        ["raider", "gunner", "brute", "raider"],
        ["commander", "gunner", "raider", "brute"],
        ["commander", "brute", "gunner", "raider", "gunner"]
      ]
    }
  ];
  const gameDescription = document.querySelector(".game-description");

  let selectedUnit = 0;
  let hoveredUnit = -1;
  let draggingUnit = -1;
  let dragStart = null;
  let dragMoved = false;
  let gameState = "deployment";
  let gameMessage = "DRAG YOUR ROBOTS INTO POSITION";
  let currentLevel = 1;
  let currentWave = 0;
  let waveTimer = 0;
  let levelTimeLeft = 0;
  let levelStartScore = 0;
  let waveQueue = [];
  let totalSpawned = 0;
  let score = 0;
  let kills = 0;
  let enemies = [];
  let projectiles = [];
  let effects = [];
  let lastPointer = { x: 600, y: 360 };
  let pointerDownPoint = null;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dpr = 1;
  let lastTime = 0;
  let elapsed = 0;
  let nextEnemyId = 1;
  let audioContext = null;
  let soundMuted = false;
  const abilityButton = { x: 40, y: 317, width: 152, height: 34 };
  const startButton = { x: 40, y: 317, width: 152, height: 34 };
  const robotSelectionButtons = units.map((_, index) => ({ x: 506 + index * 106, y: 65, width: 100, height: 24 }));
  const deploymentZone = { x: 82, y: 145, width: 383, height: 482 };
  const baseObstacles = [
    { x: 549, y: 188, width: 130, height: 102 },
    { x: 782, y: 508, width: 116, height: 87 },
    { x: 482, y: 369, width: 86, height: 20 },
    { x: 702, y: 343, width: 92, height: 19 },
    { x: 936, y: 309, width: 86, height: 20 },
    { x: 1020, y: 465, width: 80, height: 19 },
    { x: 506, y: 520, width: 94, height: 41 },
    { x: 1005, y: 226, width: 95, height: 43 },
    { x: 653, y: 455, width: 51, height: 40 },
    { x: 827, y: 285, width: 58, height: 42 },
    { x: 906, y: 548, width: 47, height: 36 },
    { x: 722, y: 224, width: 34, height: 28 }
  ];
  let obstacles = baseObstacles.map((obstacle) => ({ ...obstacle }));
  let movingObstacles = [];
  let geometryShift = 0;
  const particles = Array.from({ length: 34 }, (_, index) => ({
    x: (index * 197 + 39) % WIDTH,
    y: (index * 113 + 27) % HEIGHT,
    radius: 1 + (index % 3) * .45,
    phase: index * .71
  }));

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * dpr);
    canvas.height = Math.round(bounds.height * dpr);
    scale = Math.min(bounds.width / WIDTH, bounds.height / HEIGHT);
    offsetX = (bounds.width - WIDTH * scale) / 2;
    offsetY = (bounds.height - HEIGHT * scale) / 2;
  }

  function roundedRect(x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function text(value, x, y, size, color, weight = 500, align = "left", spacing = 0) {
    ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = spacing ? "left" : align;
    ctx.textBaseline = "middle";
    if (spacing) {
      const characters = Array.from(value);
      const width = characters.reduce((total, character) => total + ctx.measureText(character).width, 0) + (characters.length - 1) * spacing;
      let cursor = align === "center" ? x - width / 2 : align === "right" ? x - width : x;
      for (const character of characters) {
        ctx.fillText(character, cursor, y);
        cursor += ctx.measureText(character).width + spacing;
      }
    } else {
      ctx.fillText(value, x, y);
    }
  }

  function line(x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function initializeAudio() {
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return;
    if (!audioContext) audioContext = new AudioContextType();
    if (audioContext.state === "suspended") audioContext.resume();
  }

  function playTone(frequency, duration, type = "sine", volume = .025) {
    if (soundMuted || !audioContext || audioContext.state !== "running") return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function drawGround(time) {
    const ground = ctx.createLinearGradient(0, 92, 0, HEIGHT);
    ground.addColorStop(0, "#394238");
    ground.addColorStop(.48, "#343b32");
    ground.addColorStop(1, "#292f2b");
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 92, WIDTH, HEIGHT - 92);
    ctx.clip();

    ctx.fillStyle = "rgba(161, 154, 111, .055)";
    ctx.beginPath();
    ctx.ellipse(734, 399, 500, 177, -.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(15, 23, 21, .12)";
    ctx.beginPath();
    ctx.ellipse(701, 420, 290, 109, -.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(222, 216, 179, .075)";
    ctx.lineWidth = 1;
    for (let x = 28; x < WIDTH; x += 40) {
      line(x, 92, x, HEIGHT, "rgba(222, 216, 179, .075)");
    }
    for (let y = 108; y < HEIGHT; y += 40) {
      line(0, y, WIDTH, y, "rgba(222, 216, 179, .075)");
    }

    particles.forEach((particle) => {
      const drift = Math.sin(time / 1800 + particle.phase) * 2;
      ctx.beginPath();
      ctx.arc(particle.x + drift, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(223, 215, 179, .2)";
      ctx.fill();
    });

    ctx.restore();
    ctx.strokeStyle = "rgba(11, 18, 17, .45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(13, 105, WIDTH - 26, HEIGHT - 119);
  }

  function drawZone(x, y, width, height, color, label) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = color.replace("0.12", "0.68");
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 7]);
    ctx.strokeRect(x, y, width, height);
    ctx.setLineDash([]);
    const labelOnRight = x < WIDTH / 2;
    text(label, labelOnRight ? x + width - 16 : x + 17, y + 20, 10, "rgba(224, 232, 209, .55)", 700, labelOnRight ? "right" : "left", 1.5);
  }

  function drawCover(x, y, width, height, kind = "crate") {
    ctx.save();
    ctx.translate(x, y);
    if (kind === "barrier") {
      roundedRect(0, 5, width, height - 5, 3, "#5e6252", "#777865");
      line(4, 9, width - 4, 9, "rgba(230, 222, 184, .24)", 2);
      line(7, height - 4, 7, height + 3, "#252a26", 3);
      line(width - 7, height - 4, width - 7, height + 3, "#252a26", 3);
    } else if (kind === "rock") {
      ctx.beginPath();
      ctx.moveTo(0, height * .8);
      ctx.lineTo(width * .08, height * .34);
      ctx.lineTo(width * .34, 0);
      ctx.lineTo(width * .78, height * .12);
      ctx.lineTo(width, height * .69);
      ctx.lineTo(width * .79, height);
      ctx.lineTo(width * .19, height);
      ctx.closePath();
      ctx.fillStyle = "#555c4d";
      ctx.fill();
      ctx.strokeStyle = "#707462";
      ctx.stroke();
      line(width * .29, height * .38, width * .62, height * .2, "rgba(221, 218, 188, .18)", 2);
    } else {
      roundedRect(0, 0, width, height, 3, "#625541", "#8a7651");
      line(4, 4, width - 4, height - 4, "rgba(222, 194, 139, .3)");
      line(width - 4, 4, 4, height - 4, "rgba(22, 27, 24, .26)");
      roundedRect(4, 4, width - 8, height - 8, 2, null, "rgba(31, 35, 29, .45)");
    }
    ctx.restore();
  }

  function drawRuin(x, y, width, height) {
    ctx.fillStyle = "rgba(17, 22, 20, .28)";
    ctx.fillRect(x + 5, y + 7, width, height);
    ctx.fillStyle = "#51564d";
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = "#777765";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    ctx.fillStyle = "#353b35";
    ctx.fillRect(x + 10, y + 10, width - 20, height - 20);
    ctx.fillStyle = "#606354";
    ctx.fillRect(x + width * .47, y, 13, 16);
    ctx.fillRect(x, y + height * .57, 14, 12);
    line(x + 15, y + 18, x + width - 14, y + 18, "rgba(201, 195, 164, .16)");
  }

  function getCurrentLevel() {
    return levels[currentLevel - 1];
  }

  function configureLevel(levelNumber) {
    currentLevel = Math.max(1, Math.min(levels.length, levelNumber));
    const level = getCurrentLevel();
    geometryShift = level.geometryShift;
    obstacles = baseObstacles.map((obstacle) => ({ ...obstacle, x: obstacle.x + geometryShift }));
    movingObstacles = level.movingObstacles.map((template, index) => {
      const obstacle = {
        ...template,
        startX: template.x,
        startY: template.y,
        phase: index * 1.7,
        kind: "barrier"
      };
      obstacles.push(obstacle);
      return obstacle;
    });
    levelTimeLeft = level.timeLimit;
    gameDescription.textContent = level.description;
  }

  function drawTerrain() {
    drawZone(82, 145, 383, 482, "rgba(137, 171, 100, 0.12)", "ALPHA DEPLOYMENT");
    drawZone(866, 145, 332, 482, "rgba(190, 113, 81, 0.09)", "HOSTILE TERRITORY");

    ctx.save();
    ctx.translate(geometryShift, 0);
    drawRuin(549, 188, 130, 102);
    drawRuin(782, 508, 116, 87);
    drawCover(482, 369, 86, 20, "barrier");
    drawCover(702, 343, 92, 19, "barrier");
    drawCover(936, 309, 86, 20, "barrier");
    drawCover(1020, 465, 80, 19, "barrier");
    drawCover(506, 520, 47, 39, "crate");
    drawCover(561, 528, 39, 33, "crate");
    drawCover(1005, 226, 42, 38, "crate");
    drawCover(1060, 234, 40, 35, "crate");
    drawCover(653, 455, 51, 40, "rock");
    drawCover(827, 285, 58, 42, "rock");
    drawCover(906, 548, 47, 36, "rock");
    drawCover(722, 224, 34, 28, "rock");

    ctx.strokeStyle = "rgba(190, 179, 137, .2)";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(470, 409);
    ctx.bezierCurveTo(580, 394, 634, 436, 730, 406);
    ctx.bezierCurveTo(811, 380, 831, 353, 880, 364);
    ctx.stroke();
    ctx.setLineDash([]);
    text("NO-MAN'S LAND", 688, 416, 9, "rgba(223, 215, 179, .38)", 700, "center", 1.7);

    ctx.beginPath();
    ctx.arc(1067, 385, 40, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(185, 115, 77, .12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(211, 145, 103, .57)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1067, 385, 26, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(211, 145, 103, .35)";
    ctx.stroke();
    text("OBJECTIVE", 1067, 382, 8, "#e0ae83", 700, "center", 1.1);
    text("OUTPOST 7", 1067, 394, 8, "#e0ae83", 600, "center", .8);

    ctx.beginPath();
    ctx.moveTo(626, 350);
    ctx.lineTo(637, 361);
    ctx.lineTo(626, 372);
    ctx.lineTo(615, 361);
    ctx.closePath();
    ctx.fillStyle = "#d0b77d";
    ctx.fill();
    text("RALLY POINT", 626, 338, 8, "rgba(228, 213, 171, .72)", 700, "center", 1);
    ctx.restore();

    movingObstacles.forEach((obstacle) => {
      const trackStart = obstacle.axis === "x"
        ? { x: obstacle.startX - obstacle.travel, y: obstacle.startY + obstacle.height / 2 }
        : { x: obstacle.startX + obstacle.width / 2, y: obstacle.startY - obstacle.travel };
      const trackEnd = obstacle.axis === "x"
        ? { x: obstacle.startX + obstacle.travel + obstacle.width, y: obstacle.startY + obstacle.height / 2 }
        : { x: obstacle.startX + obstacle.width / 2, y: obstacle.startY + obstacle.travel + obstacle.height };
      line(trackStart.x, trackStart.y, trackEnd.x, trackEnd.y, "rgba(204, 188, 133, .2)", 2);
      drawCover(obstacle.x, obstacle.y, obstacle.width, obstacle.height, obstacle.kind);
    });
  }

  function drawRobot(unit, index, time) {
    const isSelected = selectedUnit === index;
    const isHovered = hoveredUnit === index;
    const bob = Math.sin(time / 460 + index * 1.7) * 1.4;
    const x = unit.x;
    const y = unit.y + bob;
    const accent = unit.color;

    if (isSelected || isHovered) {
      ctx.beginPath();
      ctx.ellipse(x, y + 23, 31, 12, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? "rgba(214, 231, 160, .9)" : "rgba(230, 239, 212, .55)";
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.setLineDash(isSelected ? [] : [4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(12, 17, 15, .4)";
    ctx.beginPath();
    ctx.ellipse(0, 20, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const isTank = unit.shape === "tank";
    const legWidth = isTank ? 16 : 14;
    const legLeft = isTank ? -22 : -19;
    const legRight = isTank ? 6 : 5;
    roundedRect(legLeft, 7, legWidth, 17, 5, "#252c28", "#78806b");
    roundedRect(legRight, 7, legWidth, 17, 5, "#252c28", "#78806b");
    line(legLeft + 4, 12, legLeft + 4, 20, accent, 2);
    line(legRight + legWidth - 4, 12, legRight + legWidth - 4, 20, accent, 2);
    const bodyWidth = isTank ? 42 : 34;
    roundedRect(-bodyWidth / 2, -10, bodyWidth, 23, 7, "#626b5b", "#9aa087");
    roundedRect(-bodyWidth / 2 + 4, -7, bodyWidth - 8, 15, 4, "#454e46", "#7d8674");
    roundedRect(isTank ? -14 : -12, -26, isTank ? 28 : 24, 21, 6, "#737c68", "#b1b59a");
    roundedRect(-8, -20, 16, 7, 2, "#202b2a", "#44534a");
    roundedRect(-5, -18, 10, 3, 1, accent, null);
    ctx.beginPath();
    ctx.arc(0, -14.5, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#eff0d0";
    ctx.fill();
    roundedRect(isTank ? -27 : -23, -4, 8, isTank ? 16 : 13, 3, "#525b50", "#848a74");
    roundedRect(isTank ? 19 : 15, -4, 8, isTank ? 16 : 13, 3, "#525b50", "#848a74");
    if (unit.shape === "heavy") {
      roundedRect(17, -12, 14, 5, 2, "#3d453e", "#8a927a");
      line(28, -10, 35, -10, "#adb397", 2);
      roundedRect(-7, 13, 14, 4, 2, accent, null);
    } else if (isTank) {
      roundedRect(-12, -4, 24, 10, 3, "#4e584c", "#929780");
      roundedRect(-8, -2, 16, 4, 2, accent, null);
      line(0, -26, 0, -31, "#a9aa91", 2);
    } else {
      ctx.beginPath();
      ctx.arc(0, -28, 4, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.globalAlpha = .35;
      ctx.beginPath();
      ctx.arc(0, -28, 8, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.stroke();
    }
    ctx.restore();

    roundedRect(x - 15, y + 30, 30, 16, 5, "rgba(20, 27, 24, .86)", isSelected ? "rgba(213, 231, 160, .58)" : "rgba(220, 225, 203, .15)");
    text(unit.number, x, y + 38, 9, accent, 700, "center", 1);
    if (isSelected || isHovered) {
      text(unit.name, x, y - 40, 9, "#e9eddf", 700, "center", 1.1);
    }
  }

  const enemyTypes = {
    raider: { name: "RAIDER", hp: 40, speed: 82, damage: 6, range: 24, fireRate: 1.2, color: "#e27f6c", reward: 80, radius: 11 },
    gunner: { name: "GUNNER", hp: 50, speed: 48, damage: 7, range: 190, fireRate: 1.8, color: "#dfa96e", reward: 110, radius: 12 },
    brute: { name: "BRUTE", hp: 110, speed: 32, damage: 14, range: 29, fireRate: 1.9, color: "#c96b62", reward: 170, radius: 17 },
    commander: { name: "COMMANDER", hp: 230, speed: 38, damage: 18, range: 205, fireRate: 1.35, color: "#bd7dd1", reward: 350, radius: 19 }
  };

  function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function isAlive(entity) {
    return !entity.dead && entity.hp > 0;
  }

  function circleHitsRect(x, y, radius, rect) {
    const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.width));
    const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.height));
    return distance(x, y, nearestX, nearestY) < radius;
  }

  function canOccupy(entity, x, y, deploymentOnly = false) {
    const radius = entity.radius || (entity.shape === "tank" ? 17 : 14);
    if (x < 31 + radius || x > WIDTH - 31 - radius || y < 112 + radius || y > HEIGHT - 54 - radius) return false;
    if (deploymentOnly && (x < deploymentZone.x + radius || x > deploymentZone.x + deploymentZone.width - radius || y < deploymentZone.y + radius || y > deploymentZone.y + deploymentZone.height - radius)) return false;
    if (obstacles.some((obstacle) => circleHitsRect(x, y, radius, obstacle))) return false;

    const others = entity.id
      ? units.filter((unit) => isAlive(unit))
      : [...units.filter((unit) => unit !== entity && isAlive(unit)), ...enemies.filter((enemy) => enemy !== entity && isAlive(enemy))];
    return !others.some((other) => distance(x, y, other.x, other.y) < radius + (other.radius || (other.shape === "tank" ? 17 : 14)));
  }

  function moveEntity(entity, targetX, targetY, speed, dt) {
    const dx = targetX - entity.x;
    const dy = targetY - entity.y;
    const length = Math.hypot(dx, dy);
    if (length < 2) return 0;
    const step = Math.min(length, speed * dt);
    const nextX = entity.x + dx / length * step;
    const nextY = entity.y + dy / length * step;
    let moved = 0;

    if (canOccupy(entity, nextX, entity.y)) {
      moved += Math.abs(nextX - entity.x);
      entity.x = nextX;
    }
    if (canOccupy(entity, entity.x, nextY)) {
      moved += Math.abs(nextY - entity.y);
      entity.y = nextY;
    }
    if (moved === 0) {
      const angle = Math.atan2(dy, dx);
      let bestPoint = null;
      let bestDistance = length;
      [-1.25, 1.25, -0.75, 0.75, -1.7, 1.7].forEach((offset) => {
        const candidateX = entity.x + Math.cos(angle + offset) * step;
        const candidateY = entity.y + Math.sin(angle + offset) * step;
        const remaining = distance(candidateX, candidateY, targetX, targetY);
        if (remaining < bestDistance + step * .7 && canOccupy(entity, candidateX, candidateY)) {
          if (!bestPoint || remaining < bestDistance) {
            bestPoint = { x: candidateX, y: candidateY };
            bestDistance = remaining;
          }
        }
      });
      if (bestPoint) {
        entity.x = bestPoint.x;
        entity.y = bestPoint.y;
        moved = step;
      }
    }
    return moved;
  }

  function addEffect(x, y, color, radius, duration = .55) {
    effects.push({ x, y, color, radius, duration, remaining: duration });
  }

  function findNearestEnemy(unit, maxDistance = Infinity) {
    let nearest = null;
    let nearestDistance = maxDistance;
    enemies.forEach((enemy) => {
      if (!isAlive(enemy)) return;
      const currentDistance = distance(unit.x, unit.y, enemy.x, enemy.y);
      if (currentDistance < nearestDistance) {
        nearest = enemy;
        nearestDistance = currentDistance;
      }
    });
    return nearest;
  }

  function findNearestRobot(enemy) {
    let nearest = null;
    let nearestDistance = Infinity;
    units.forEach((unit) => {
      if (!isAlive(unit)) return;
      const currentDistance = distance(enemy.x, enemy.y, unit.x, unit.y);
      if (currentDistance < nearestDistance) {
        nearest = unit;
        nearestDistance = currentDistance;
      }
    });
    return nearest;
  }

  function createProjectile(source, target, team, damage, color, speed) {
    if (!target || !isAlive(target)) return;
    const angle = Math.atan2(target.y - source.y, target.x - source.x);
    projectiles.push({
      x: source.x,
      y: source.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      target,
      team,
      damage,
      color,
      life: 2.2
    });
  }

  function damageRobot(unit, amount) {
    if (!isAlive(unit)) return;
    let damage = amount;
    if (unit.shield > 0 && unit.shieldUntil > elapsed) {
      const absorbed = Math.min(unit.shield, damage);
      unit.shield -= absorbed;
      damage -= absorbed;
    }
    unit.hp = Math.max(0, unit.hp - damage);
    if (unit.hp === 0) {
      unit.dead = true;
      gameMessage = `${unit.name} DESTROYED`;
      addEffect(unit.x, unit.y, "#e27f6c", 52, .8);
      playTone(105, .28, "sawtooth", .035);
    }
  }

  function damageEnemy(enemy, amount, sourceColor) {
    if (!isAlive(enemy)) return;
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hitFlash = .12;
    if (enemy.hp === 0) {
      enemy.dead = true;
      kills += 1;
      score += enemy.reward;
      addEffect(enemy.x, enemy.y, sourceColor || enemy.color, 34, .48);
      playTone(520, .11, "triangle", .025);
    }
  }

  function spawnEnemy(type) {
    const profile = enemyTypes[type];
    const multiplier = getCurrentLevel().enemyMultiplier * (1 + (currentWave - 1) * .16);
    const enemy = {
      id: nextEnemyId++,
      type,
      name: profile.name,
      hp: Math.round(profile.hp * multiplier),
      maxHp: Math.round(profile.hp * multiplier),
      speed: profile.speed,
      damage: Math.round(profile.damage * multiplier),
      range: profile.range,
      ranged: type === "gunner" || type === "commander",
      fireRate: profile.fireRate,
      color: profile.color,
      reward: profile.reward,
      radius: profile.radius,
      attackTimer: .6 + Math.random() * .5,
      x: 0,
      y: 0,
      path: [],
      pathTimer: 0,
      pathGoalX: 0,
      pathGoalY: 0,
      dead: false,
      hitFlash: 0,
      markedUntil: 0
    };
    const spawnYs = [160, 340, 590, 445, 255];
    for (let attempt = 0; attempt < spawnYs.length; attempt += 1) {
      const candidateY = spawnYs[(attempt + currentWave) % spawnYs.length] + (Math.random() * 18 - 9);
      if (canOccupy(enemy, 1160, candidateY)) {
        enemy.x = 1160;
        enemy.y = candidateY;
        break;
      }
    }
    if (!enemy.x) {
      enemy.x = 1160;
      enemy.y = 640;
    }
    enemies.push(enemy);
    totalSpawned += 1;
  }

  function findEnemyPath(enemy, targetX, targetY) {
    const cellSize = 32;
    const minX = 40;
    const minY = 124;
    const columns = 38;
    const rows = 17;
    const total = columns * rows;
    const toCell = (x, y) => ({
      column: Math.max(0, Math.min(columns - 1, Math.round((x - minX) / cellSize))),
      row: Math.max(0, Math.min(rows - 1, Math.round((y - minY) / cellSize)))
    });
    const pointAt = (column, row) => ({ x: minX + column * cellSize, y: minY + row * cellSize });
    const indexAt = (column, row) => row * columns + column;
    const isWalkable = (column, row) => {
      if (column < 0 || column >= columns || row < 0 || row >= rows) return false;
      const point = pointAt(column, row);
      if (point.x < 32 + enemy.radius || point.x > WIDTH - 32 - enemy.radius || point.y < 112 + enemy.radius || point.y > HEIGHT - 55 - enemy.radius) return false;
      return !obstacles.some((obstacle) => circleHitsRect(point.x, point.y, enemy.radius, obstacle));
    };
    const start = toCell(enemy.x, enemy.y);
    const startIndex = indexAt(start.column, start.row);
    const parents = new Int32Array(total);
    parents.fill(-2);
    parents[startIndex] = -1;
    const queue = new Int32Array(total);
    let queueStart = 0;
    let queueEnd = 0;
    queue[queueEnd++] = startIndex;
    const destination = toCell(targetX, targetY);
    const destinationIndex = indexAt(destination.column, destination.row);
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    let bestIndex = startIndex;
    let bestDistance = distance(enemy.x, enemy.y, targetX, targetY);

    while (queueStart < queueEnd) {
      const currentIndex = queue[queueStart++];
      const row = Math.floor(currentIndex / columns);
      const column = currentIndex % columns;
      const currentPoint = pointAt(column, row);
      const currentDistance = distance(currentPoint.x, currentPoint.y, targetX, targetY);
      if (currentDistance < bestDistance) {
        bestDistance = currentDistance;
        bestIndex = currentIndex;
      }
      if (currentIndex === destinationIndex && isWalkable(destination.column, destination.row)) {
        bestIndex = currentIndex;
        break;
      }

      directions.forEach(([deltaColumn, deltaRow]) => {
        const nextColumn = column + deltaColumn;
        const nextRow = row + deltaRow;
        if (!isWalkable(nextColumn, nextRow)) return;
        if (deltaColumn !== 0 && deltaRow !== 0 &&
            (!isWalkable(column + deltaColumn, row) || !isWalkable(column, row + deltaRow))) return;
        const nextIndex = indexAt(nextColumn, nextRow);
        if (parents[nextIndex] !== -2) return;
        parents[nextIndex] = currentIndex;
        queue[queueEnd++] = nextIndex;
      });
    }

    const path = [];
    for (let index = bestIndex; index >= 0 && index !== startIndex; index = parents[index]) {
      path.push(pointAt(index % columns, Math.floor(index / columns)));
    }
    path.reverse();
    return path;
  }

  function startWave(wave) {
    currentWave = wave;
    waveQueue = getCurrentLevel().waves[wave - 1].slice();
    waveTimer = .65;
    gameState = "battle";
    gameMessage = `WAVE ${wave} INCOMING`;
    playTone(360 + wave * 70, .2, "triangle", .035);
  }

  function startOperation() {
    if (gameState !== "deployment") return;
    initializeAudio();
    units.forEach((unit) => {
      unit.startX = unit.x;
      unit.startY = unit.y;
      unit.moveX = unit.x;
      unit.moveY = unit.y;
    });
    kills = 0;
    totalSpawned = 0;
    elapsed = 0;
    levelTimeLeft = getCurrentLevel().timeLimit;
    enemies = [];
    projectiles = [];
    effects = [];
    units.forEach((unit) => {
      unit.hp = unit.maxHp;
      unit.energy = unit.maxEnergy;
      unit.dead = false;
      unit.shield = 0;
      unit.abilityCooldown = 0;
      unit.attackTimer = .3;
      unit.manualTarget = null;
      unit.dashTarget = null;
      unit.dashUntil = 0;
      unit.dashHit = false;
    });
    startWave(1);
    playTone(520, .22, "sine", .035);
    announcement.textContent = "Operation started. Move selected robot by clicking the battlefield. Press Q to activate its ability.";
  }

  function restartOperation() {
    enemies = [];
    projectiles = [];
    effects = [];
    score = levelStartScore;
    kills = 0;
    totalSpawned = 0;
    currentWave = 0;
    waveQueue = [];
    configureLevel(currentLevel);
    elapsed = 0;
    units.forEach((unit) => {
      unit.x = unit.startX;
      unit.y = unit.startY;
      unit.moveX = unit.x;
      unit.moveY = unit.y;
      unit.hp = unit.maxHp;
      unit.energy = unit.maxEnergy;
      unit.dead = false;
      unit.shield = 0;
      unit.abilityCooldown = 0;
      unit.attackTimer = .3;
      unit.manualTarget = null;
      unit.dashTarget = null;
      unit.dashUntil = 0;
      unit.dashHit = false;
    });
    selectedUnit = 0;
    gameState = "deployment";
    gameMessage = currentLevel === 1 ? "DRAG YOUR ROBOTS INTO POSITION" : `DEPLOY FOR LEVEL ${currentLevel}`;
    announcement.textContent = `Level ${currentLevel}: ${getCurrentLevel().name}. Drag your robots into position.`;
  }

  function advanceLevel() {
    if (gameState !== "victory" || currentLevel >= levels.length) return;
    configureLevel(currentLevel + 1);
    levelStartScore = score;
    enemies = [];
    projectiles = [];
    effects = [];
    kills = 0;
    totalSpawned = 0;
    currentWave = 0;
    waveQueue = [];
    elapsed = 0;
    units.forEach((unit) => {
      unit.x = unit.startX;
      unit.y = unit.startY;
      unit.moveX = unit.x;
      unit.moveY = unit.y;
      unit.hp = unit.maxHp;
      unit.energy = unit.maxEnergy;
      unit.dead = false;
      unit.shield = 0;
      unit.abilityCooldown = 0;
      unit.attackTimer = .3;
      unit.manualTarget = null;
      unit.dashTarget = null;
      unit.dashUntil = 0;
      unit.dashHit = false;
    });
    selectedUnit = 0;
    gameState = "deployment";
    gameMessage = `DEPLOY FOR LEVEL ${currentLevel}`;
    announcement.textContent = `Level ${currentLevel}: ${getCurrentLevel().name}. ${getCurrentLevel().description}`;
  }

  function restartCampaign() {
    configureLevel(1);
    enemies = [];
    projectiles = [];
    effects = [];
    score = 0;
    levelStartScore = 0;
    kills = 0;
    totalSpawned = 0;
    currentWave = 0;
    waveQueue = [];
    units.forEach((unit, index) => {
      unit.x = initialRobotPositions[index].x;
      unit.y = initialRobotPositions[index].y;
      unit.startX = unit.x;
      unit.startY = unit.y;
      unit.moveX = unit.x;
      unit.moveY = unit.y;
      unit.hp = unit.maxHp;
      unit.energy = unit.maxEnergy;
      unit.dead = false;
      unit.shield = 0;
      unit.abilityCooldown = 0;
      unit.attackTimer = .3;
      unit.manualTarget = null;
      unit.dashTarget = null;
      unit.dashUntil = 0;
      unit.dashHit = false;
    });
    selectedUnit = 0;
    elapsed = 0;
    gameState = "deployment";
    gameMessage = "DRAG YOUR ROBOTS INTO POSITION";
    announcement.textContent = "Campaign restarted. Drag each robot to position your squad.";
  }

  function castAbility(unit = units[selectedUnit]) {
    if (gameState !== "battle" || !unit || !isAlive(unit)) return;
    if (unit.energy < unit.energyCost || unit.abilityCooldown > 0) {
      gameMessage = unit.abilityCooldown > 0 ? `${unit.name} ABILITY RECHARGING` : "NOT ENOUGH ENERGY";
      return;
    }
    unit.energy -= unit.energyCost;
    unit.abilityCooldown = unit.shape === "heavy" ? 8 : unit.shape === "scout" ? 7 : 10;
    playTone(unit.shape === "heavy" ? 180 : unit.shape === "scout" ? 690 : 250, .24, unit.shape === "tank" ? "triangle" : "sine", .04);

    if (unit.shape === "heavy") {
      const target = findNearestEnemy(unit, 400);
      const dx = target ? target.x - unit.x : lastPointer.x - unit.x;
      const dy = target ? target.y - unit.y : lastPointer.y - unit.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const chargeDistance = target ? Math.min(185, Math.max(0, length - 52)) : 185;
      unit.dashTarget = {
        x: Math.max(40, Math.min(WIDTH - 40, unit.x + dx / length * chargeDistance)),
        y: Math.max(125, Math.min(HEIGHT - 65, unit.y + dy / length * chargeDistance))
      };
      unit.dashHit = false;
      unit.dashUntil = elapsed + .8;
      gameMessage = "BREACH CHARGE";
    } else if (unit.shape === "scout") {
      enemies.forEach((enemy) => {
        if (isAlive(enemy) && distance(unit.x, unit.y, enemy.x, enemy.y) <= 235) {
          enemy.markedUntil = elapsed + 5;
          damageEnemy(enemy, 25, unit.color);
        }
      });
      addEffect(unit.x, unit.y, unit.color, 235, .8);
      gameMessage = "PULSE SCAN — HOSTILES MARKED";
    } else {
      units.forEach((ally) => {
        if (isAlive(ally) && distance(unit.x, unit.y, ally.x, ally.y) <= 280) {
          ally.shield = Math.max(ally.shield, 55);
          ally.shieldUntil = elapsed + 8.5;
        }
      });
      addEffect(unit.x, unit.y, unit.color, 280, .75);
      gameMessage = "AEGIS SHIELD — SQUAD PROTECTED";
    }
    announcement.textContent = `${unit.ability} activated. ${Math.round(unit.energy)} energy remaining.`;
  }

  function updateProjectiles(dt) {
    projectiles.forEach((projectile) => {
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      projectile.life -= dt;
      const target = projectile.target;
      const hitTarget = target && isAlive(target) && distance(projectile.x, projectile.y, target.x, target.y) <= (target.radius || 14) + 5;
      const hitCover = obstacles.some((obstacle) => projectile.x >= obstacle.x && projectile.x <= obstacle.x + obstacle.width && projectile.y >= obstacle.y && projectile.y <= obstacle.y + obstacle.height);
      if (hitTarget) {
        if (projectile.team === "player") damageEnemy(target, projectile.damage, projectile.color);
        else damageRobot(target, projectile.damage);
        projectile.life = 0;
        addEffect(projectile.x, projectile.y, projectile.color, 10, .2);
      } else if (hitCover || projectile.x < 20 || projectile.x > WIDTH - 20 || projectile.y < 100 || projectile.y > HEIGHT - 20) {
        projectile.life = 0;
      }
    });
    projectiles = projectiles.filter((projectile) => projectile.life > 0);
  }

  function updateMovingObstacles() {
    movingObstacles.forEach((obstacle) => {
      const offset = Math.sin(elapsed * obstacle.speed + obstacle.phase) * obstacle.travel;
      const nextX = obstacle.startX + (obstacle.axis === "x" ? offset : 0);
      const nextY = obstacle.startY + (obstacle.axis === "y" ? offset : 0);
      const nextRect = { ...obstacle, x: nextX, y: nextY };
      const occupied = [...units, ...enemies].some((entity) => {
        if (!isAlive(entity)) return false;
        const radius = entity.radius || (entity.shape === "tank" ? 17 : 14);
        return circleHitsRect(entity.x, entity.y, radius, nextRect);
      });
      if (!occupied) {
        obstacle.x = nextX;
        obstacle.y = nextY;
      }
    });
  }

  function updateLevelClock(dt) {
    if (getCurrentLevel().timeLimit === 0) return false;
    levelTimeLeft = Math.max(0, levelTimeLeft - dt);
    if (levelTimeLeft > 0) return false;
    gameState = "defeat";
    gameMessage = "TIME EXPIRED";
    playTone(80, .8, "sawtooth", .04);
    announcement.textContent = `Time expired on Level ${currentLevel}. Redeploy to try again.`;
    return true;
  }

  function updateGame(dt) {
    if (gameState === "intermission") {
      elapsed += dt;
      updateMovingObstacles();
      if (updateLevelClock(dt)) return;
      units.forEach((unit) => {
        if (!isAlive(unit)) return;
        unit.energy = Math.min(unit.maxEnergy, unit.energy + 7 * dt);
        unit.hp = Math.min(unit.maxHp, unit.hp + 8 * dt);
        unit.abilityCooldown = Math.max(0, unit.abilityCooldown - dt);
        moveEntity(unit, unit.moveX, unit.moveY, unit.speed * 38, dt);
      });
      waveTimer -= dt;
      if (waveTimer <= 0) startWave(currentWave + 1);
      return;
    }
    if (gameState !== "battle") return;

    elapsed += dt;
    updateMovingObstacles();
    if (updateLevelClock(dt)) return;
    const livingRobots = units.filter(isAlive);
    if (livingRobots.length === 0) {
      gameState = "defeat";
      gameMessage = "SQUAD ELIMINATED";
      playTone(80, .8, "sawtooth", .04);
      announcement.textContent = "Mission failed. All robots have been destroyed. Press R to redeploy.";
      return;
    }

    if (waveQueue.length > 0) {
      waveTimer -= dt;
      if (waveTimer <= 0) {
        spawnEnemy(waveQueue.shift());
        waveTimer = .95;
      }
    }

    units.forEach((unit) => {
      if (!isAlive(unit)) return;
      unit.energy = Math.min(unit.maxEnergy, unit.energy + 5 * dt);
      unit.abilityCooldown = Math.max(0, unit.abilityCooldown - dt);
      unit.attackTimer -= dt;
      unit.shield = unit.shieldUntil > elapsed ? unit.shield : 0;
      const dashing = unit.dashTarget && elapsed < unit.dashUntil;
      const manualTarget = unit.manualTarget && isAlive(unit.manualTarget) ? unit.manualTarget : null;
      if (!manualTarget) unit.manualTarget = null;
      const targetX = dashing ? unit.dashTarget.x : manualTarget ? manualTarget.x : unit.moveX;
      const targetY = dashing ? unit.dashTarget.y : manualTarget ? manualTarget.y : unit.moveY;
      let moveTargetX = targetX;
      let moveTargetY = targetY;
      if (manualTarget && !dashing) {
        const dx = manualTarget.x - unit.x;
        const dy = manualTarget.y - unit.y;
        const length = Math.max(1, Math.hypot(dx, dy));
        moveTargetX -= dx / length * unit.attackRange * .72;
        moveTargetY -= dy / length * unit.attackRange * .72;
      }
      moveEntity(unit, moveTargetX, moveTargetY, unit.speed * (dashing ? 105 : 38), dt);
      if (dashing && distance(unit.x, unit.y, targetX, targetY) < 9 && !unit.dashHit) {
        enemies.forEach((enemy) => {
          if (isAlive(enemy) && distance(unit.x, unit.y, enemy.x, enemy.y) < 78) {
            damageEnemy(enemy, 42, unit.color);
            const pushDistance = distance(unit.x, unit.y, enemy.x, enemy.y) || 1;
            const pushX = enemy.x + (enemy.x - unit.x) / pushDistance * 42;
            const pushY = enemy.y + (enemy.y - unit.y) / pushDistance * 42;
            if (canOccupy(enemy, pushX, pushY)) {
              enemy.x = pushX;
              enemy.y = pushY;
            }
          }
        });
        addEffect(unit.x, unit.y, unit.color, 78, .45);
        unit.dashHit = true;
      }
      if (!dashing && unit.dashTarget) unit.dashTarget = null;

      const manualEnemy = manualTarget && distance(unit.x, unit.y, manualTarget.x, manualTarget.y) <= unit.attackRange ? manualTarget : null;
      const target = manualEnemy || findNearestEnemy(unit, unit.attackRange);
      if (target && unit.attackTimer <= 0) {
        createProjectile(unit, target, "player", unit.damage, unit.color, 390);
        unit.attackTimer = unit.fireRate;
      }
    });

    enemies.forEach((enemy) => {
      if (!isAlive(enemy)) return;
      enemy.attackTimer -= dt;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      const target = findNearestRobot(enemy);
      if (!target) return;
      const range = enemy.range + (enemy.ranged ? 0 : target.shape === "tank" ? 17 : 14);
      const currentDistance = distance(enemy.x, enemy.y, target.x, target.y);
      if (currentDistance > range) {
        const dx = target.x - enemy.x;
        const dy = target.y - enemy.y;
        const length = Math.max(1, Math.hypot(dx, dy));
        const stopDistance = enemy.ranged ? enemy.range * .68 : enemy.range + enemy.radius - 3;
        const goalX = target.x - dx / length * stopDistance;
        const goalY = target.y - dy / length * stopDistance;
        enemy.pathTimer -= dt;
        if (enemy.pathTimer <= 0 || distance(enemy.pathGoalX, enemy.pathGoalY, goalX, goalY) > 60) {
          enemy.path = findEnemyPath(enemy, goalX, goalY);
          enemy.pathGoalX = goalX;
          enemy.pathGoalY = goalY;
          enemy.pathTimer = .55;
        }
        while (enemy.path.length > 0 && distance(enemy.x, enemy.y, enemy.path[0].x, enemy.path[0].y) < 14) {
          enemy.path.shift();
        }
        const waypoint = enemy.path[0] || { x: goalX, y: goalY };
        moveEntity(enemy, waypoint.x, waypoint.y, enemy.speed, dt);
      } else if (enemy.attackTimer <= 0) {
        if (enemy.ranged) createProjectile(enemy, target, "enemy", enemy.damage, enemy.color, enemy.type === "commander" ? 260 : 230);
        else damageRobot(target, enemy.damage);
        enemy.attackTimer = enemy.fireRate;
      }
    });

    updateProjectiles(dt);
    effects.forEach((effect) => { effect.remaining -= dt; });
    effects = effects.filter((effect) => effect.remaining > 0);
    enemies = enemies.filter((enemy) => !enemy.dead);

    if (waveQueue.length === 0 && enemies.length === 0) {
      if (currentWave >= getCurrentLevel().waves.length) {
        gameState = "victory";
        score += currentLevel * 500;
        gameMessage = currentLevel === levels.length ? "CAMPAIGN COMPLETE" : `LEVEL ${currentLevel} COMPLETE`;
        playTone(660, .18, "triangle", .04);
        playTone(880, .28, "sine", .035);
        announcement.textContent = currentLevel === levels.length
          ? `Campaign complete. You scored ${score} points.`
          : `Level ${currentLevel} complete. Prepare for Level ${currentLevel + 1}.`;
      } else {
        gameState = "intermission";
        waveTimer = 3;
        gameMessage = `WAVE ${currentWave} CLEAR — NEXT WAVE INCOMING`;
      }
    }
  }

  function drawEnemy(enemy) {
    if (!isAlive(enemy)) return;
    const bob = Math.sin(elapsed * 5 + enemy.id) * 1.3;
    ctx.save();
    ctx.translate(enemy.x, enemy.y + bob);
    if (enemy.markedUntil > elapsed) {
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius + 9, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(119, 201, 176, .8)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(12, 17, 15, .4)";
    ctx.beginPath();
    ctx.ellipse(0, enemy.radius + 4, enemy.radius + 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.hitFlash > 0 ? "#fff0d9" : "#4b403c";
    ctx.strokeStyle = enemy.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (enemy.type === "commander") {
      ctx.roundRect(-20, -17, 40, 34, 7);
    } else if (enemy.type === "brute") {
      ctx.roundRect(-17, -15, 34, 30, 7);
    } else if (enemy.type === "gunner") {
      ctx.roundRect(-12, -14, 24, 27, 6);
    } else {
      ctx.moveTo(0, -14);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-13, 0);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = enemy.color;
    ctx.fillRect(-6, -3, 12, 3);
    if (enemy.type === "commander") {
      ctx.fillRect(-18, -23, 8, 8);
      ctx.fillRect(-4, -26, 8, 11);
      ctx.fillRect(10, -23, 8, 8);
      ctx.fillRect(12, -5, 15, 5);
    } else if (enemy.type === "brute") {
      ctx.fillRect(-23, -8, 8, 17);
      ctx.fillRect(15, -8, 8, 17);
    } else if (enemy.type === "gunner") {
      ctx.fillRect(8, -5, 15, 4);
    }
    ctx.restore();

    roundedRect(enemy.x - 16, enemy.y - 24, 32, 3, 2, "rgba(12, 17, 15, .7)", null);
    roundedRect(enemy.x - 16, enemy.y - 24, 32 * enemy.hp / enemy.maxHp, 3, 2, enemy.color, null);
  }

  function drawCombatEffects() {
    units.forEach((unit) => {
      if (isAlive(unit) && unit.shield > 0 && unit.shieldUntil > elapsed) {
        ctx.beginPath();
        ctx.arc(unit.x, unit.y, 27, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(126, 179, 216, .72)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });
    projectiles.forEach((projectile) => {
      ctx.beginPath();
      ctx.arc(projectile.x, projectile.y, projectile.team === "player" ? 3.2 : 3.7, 0, Math.PI * 2);
      ctx.fillStyle = projectile.color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(projectile.x, projectile.y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = `${projectile.color}55`;
      ctx.stroke();
    });
    effects.forEach((effect) => {
      const progress = 1 - effect.remaining / effect.duration;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, Math.max(3, effect.radius * progress), 0, Math.PI * 2);
      ctx.strokeStyle = effect.color;
      ctx.globalAlpha = Math.max(0, effect.remaining / effect.duration);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }

  function drawMoveMarker() {
    if (gameState !== "battle" && gameState !== "intermission") return;
    const unit = units[selectedUnit];
    if (!isAlive(unit) || distance(unit.x, unit.y, unit.moveX, unit.moveY) < 12) return;
    ctx.beginPath();
    ctx.arc(unit.moveX, unit.moveY, 8, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(201, 221, 152, .72)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    line(unit.moveX - 12, unit.moveY, unit.moveX + 12, unit.moveY, "rgba(201, 221, 152, .55)");
    line(unit.moveX, unit.moveY - 12, unit.moveX, unit.moveY + 12, "rgba(201, 221, 152, .55)");
  }

  function drawHeader() {
    const level = getCurrentLevel();
    const header = ctx.createLinearGradient(0, 0, 0, 94);
    header.addColorStop(0, "#151d1d");
    header.addColorStop(1, "#1c2523");
    ctx.fillStyle = header;
    ctx.fillRect(0, 0, WIDTH, 94);
    line(0, 93, WIDTH, 93, "rgba(198, 208, 178, .18)");

    roundedRect(28, 23, 38, 38, 9, "#b7cf77", null);
    text("R", 47, 42, 20, "#20291f", 800, "center");
    text("ROBOT SQUAD", 79, 31, 16, "#edf0e3", 800, "left", 1.5);
    text("TACTICAL STRATEGY", 80, 51, 9, "#89958a", 600, "left", 1.5);

    roundedRect(365, 24, 124, 37, 7, "rgba(235, 239, 218, .055)", "rgba(235, 239, 218, .1)");
    ctx.beginPath();
    ctx.arc(382, 42, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#b9d479";
    ctx.fill();
    text(`LEVEL ${currentLevel} / ${levels.length}`, 395, 42, 10, "#dce3d2", 700, "left", .8);

    text(getCurrentLevel().name, 661, 33, 11, "#e6e9dc", 700, "center", 1.4);

    text("SQUAD FEATURES", 506, 57, 7, "#89958a", 700, "left", .8);
    robotSelectionButtons.forEach((button, index) => {
      const unit = units[index];
      roundedRect(
        button.x, button.y, button.width, button.height, 5,
        selectedUnit === index ? "rgba(183, 207, 119, .16)" : "rgba(235, 239, 218, .045)",
        selectedUnit === index ? "rgba(183, 207, 119, .42)" : "rgba(235, 239, 218, .12)"
      );
      ctx.beginPath();
      ctx.arc(button.x + 10, button.y + 9, 3, 0, Math.PI * 2);
      ctx.fillStyle = unit.color;
      ctx.fill();
      text(unit.name, button.x + 18, button.y + 9, 8, selectedUnit === index ? "#e5ebd9" : "#a0aa9a", selectedUnit === index ? 700 : 500, "left", .35);
      const role = unit.role.split(" // ")[0];
      text(`${role} · ${unit.movement} · ${unit.speed.toFixed(1)}`, button.x + 8, button.y + 19, 5.5, "#9da99e", 500, "left", .15);
      text(unit.ability, button.x + 8, button.y + 27, 5.5, unit.color, 600, "left", .15);
      if (gameState === "deployment") {
        text(`KEY ${index + 1}`, button.x + button.width - 6, button.y + 9, 6, "#68746c", 500, "right", .2);
      } else {
        roundedRect(button.x + 8, button.y + 18, button.width - 16, 2, 1, "rgba(226, 232, 213, .12)", null);
        roundedRect(button.x + 8, button.y + 18, (button.width - 16) * unit.hp / unit.maxHp, 2, 1, unit.dead ? "#57423e" : unit.color, null);
      }
    });

    roundedRect(824, 23, 96, 39, 7, "rgba(235, 239, 218, .055)", "rgba(235, 239, 218, .1)");
    text("WAVE", 838, 35, 8, "#849184", 700, "left", 1);
    text(`${Math.min(currentWave || 1, level.waves.length)} / ${level.waves.length}`, 906, 47, 12, "#dfe7d2", 700, "right", .4);

    roundedRect(932, 23, 105, 39, 7, "rgba(235, 239, 218, .055)", "rgba(235, 239, 218, .1)");
    text("HOSTILES", 944, 35, 8, "#849184", 700, "left", .7);
    text(`${enemies.length + waveQueue.length}`, 1024, 47, 12, "#e4a08c", 700, "right", .3);

    roundedRect(1048, 23, 96, 39, 7, "rgba(235, 239, 218, .055)", "rgba(235, 239, 218, .1)");
    text("SCORE", 1060, 35, 8, "#849184", 700, "left", .8);
    text(`${score}`, 1132, 47, 12, "#dfe7d2", 700, "right", .4);

    roundedRect(1154, 23, 98, 39, 7, "rgba(183, 207, 119, .13)", "rgba(183, 207, 119, .32)");
    ctx.beginPath();
    ctx.arc(1169, 42, 4, 0, Math.PI * 2);
    ctx.fillStyle = gameState === "battle" ? "#e4a08c" : "#b9d479";
    ctx.fill();
    const status = gameState === "battle" ? "LIVE" : gameState === "victory" ? "WON" : gameState === "defeat" ? "LOST" : "READY";
    text(status, 1182, 42, 9, "#c8d99a", 800, "left", 1);
    const timerLabel = level.timeLimit
      ? gameState === "battle" || gameState === "intermission"
        ? `TIME ${Math.ceil(levelTimeLeft)}s`
        : `TIME LIMIT ${level.timeLimit}s`
      : "NO TIME LIMIT";
    text(timerLabel, 988, 78, 8, level.timeLimit && levelTimeLeft < 20 ? "#e4a08c" : "#89958a", 700, "center", .5);
  }

  function drawSidebar() {
    roundedRect(24, 116, 184, 84, 9, "rgba(22, 29, 27, .88)", "rgba(221, 226, 204, .13)");
    text("MISSION STATUS", 40, 136, 8, "#899487", 700, "left", 1);
    text(gameMessage, 40, 158, 9, gameState === "victory" ? "#b9d479" : "#cbd4c3", 600);
    const progress = totalSpawned ? `${kills} / ${totalSpawned} HOSTILES CLEARED` : "ENEMY WAVES APPROACHING";
    text(gameState === "deployment" ? "RAIDERS · GUNNERS · BRUTES" : progress, 40, 179, 7, "#7c897f", 500, "left", .3);
  }

  function drawSelectionCard() {
    const unit = units[selectedUnit];
    roundedRect(1002, 485, 234, 173, 9, "rgba(21, 28, 26, .92)", "rgba(221, 226, 204, .16)");
    roundedRect(1018, 499, 35, 35, 8, "rgba(183, 207, 119, .14)", "rgba(183, 207, 119, .35)");
    text(unit.number, 1035, 517, 12, unit.color, 800, "center", 1);
    text(unit.name, 1065, 507, 12, "#e8ecdf", 800, "left", 1.1);
    text(unit.role, 1065, 524, 8, "#899589", 600, "left", .7);
    line(1018, 543, 1220, 543, "rgba(220, 225, 203, .12)");
    text("ABILITY", 1018, 556, 8, "#899487", 700, "left", .9);
    text(unit.ability, 1018, 570, 9, unit.color, 700, "left", .6);
    const abilityStatus = gameState !== "battle" ? "Q TO CAST" : unit.abilityCooldown > 0 ? `COOLDOWN ${unit.abilityCooldown.toFixed(1)}s` : unit.energy < unit.energyCost ? "LOW ENERGY" : "READY · Q";
    text(abilityStatus, 1219, 570, 7, "#c5cfbd", 600, "right", .2);
    text("MOBILITY", 1018, 589, 8, "#899487", 700, "left", .9);
    text(`${unit.movement}  ·  ${unit.speed.toFixed(1)} m/s`, 1219, 589, 8, "#dce3d2", 600, "right", .2);
    text("HEALTH", 1018, 606, 8, "#899487", 700, "left", .8);
    text(`${Math.ceil(unit.hp)} / ${unit.maxHp}`, 1219, 606, 9, "#dce3d2", 700, "right");
    roundedRect(1018, 616, 202, 4, 2, "rgba(226, 232, 213, .13)", null);
    roundedRect(1018, 616, 202 * unit.hp / unit.maxHp, 4, 2, unit.color, null);
    text("ENERGY", 1018, 631, 8, "#899487", 700, "left", .8);
    text(`${Math.floor(unit.energy)} / ${unit.maxEnergy}`, 1219, 631, 9, "#dce3d2", 700, "right");
    roundedRect(1018, 641, 202, 4, 2, "rgba(226, 232, 213, .13)", null);
    roundedRect(1018, 641, 202 * unit.energy / unit.maxEnergy, 4, 2, "#79b8c2", null);
  }

  function drawCommandPanel() {
    roundedRect(24, 214, 184, 158, 9, "rgba(22, 29, 27, .9)", "rgba(221, 226, 204, .13)");
    if (gameState === "deployment") {
      text("DEPLOYMENT", 40, 234, 8, "#899487", 700, "left", 1);
      text("Place your squad", 40, 256, 10, "#dce2d2", 600);
      text("Drag robots inside the", 40, 275, 8, "#899589", 500);
      text("green zone, then launch.", 40, 288, 8, "#899589", 500);
      roundedRect(startButton.x, startButton.y, startButton.width, startButton.height, 6, "rgba(183, 207, 119, .17)", "rgba(183, 207, 119, .48)");
      text("START OPERATION", startButton.x + startButton.width / 2, startButton.y + startButton.height / 2, 9, "#d7e5b3", 800, "center", .8);
    } else if (gameState === "victory") {
      text(currentLevel === levels.length ? "CAMPAIGN COMPLETE" : "LEVEL CLEARED", 40, 234, 8, "#899487", 700, "left", 1);
      text(currentLevel === levels.length ? "All five levels complete" : `Next: ${levels[currentLevel].name}`, 40, 256, 9, "#b9d479", 600);
      text(`${score} points  ·  ${kills} kills`, 40, 278, 8, "#899589", 500);
      roundedRect(startButton.x, startButton.y, startButton.width, startButton.height, 6, "rgba(183, 207, 119, .17)", "rgba(183, 207, 119, .48)");
      text(currentLevel === levels.length ? "PLAY AGAIN" : "NEXT LEVEL", startButton.x + startButton.width / 2, startButton.y + startButton.height / 2, 9, "#d7e5b3", 800, "center", .8);
    } else if (gameState === "defeat") {
      text(gameMessage === "TIME EXPIRED" ? "TIME EXPIRED" : "MISSION FAILED", 40, 234, 8, "#899487", 700, "left", 1);
      text("Reposition and try again", 40, 256, 10, "#e27f6c", 600);
      text(`LEVEL ${currentLevel} / ${levels.length}`, 40, 278, 8, "#899589", 500);
      roundedRect(startButton.x, startButton.y, startButton.width, startButton.height, 6, "rgba(183, 207, 119, .17)", "rgba(183, 207, 119, .48)");
      text("RETRY LEVEL", startButton.x + startButton.width / 2, startButton.y + startButton.height / 2, 9, "#d7e5b3", 800, "center", .8);
    } else {
      text("COMMAND", 40, 234, 8, "#899487", 700, "left", 1);
      text(gameState === "intermission" ? "Next wave incoming" : "Click map to move", 40, 256, 10, "#dce2d2", 600);
      text("Select a robot · Q ability", 40, 277, 8, "#899589", 500);
      text("1 2 3 to switch units", 40, 291, 8, "#899589", 500);
      const unit = units[selectedUnit];
      abilityButton.disabled = !isAlive(unit) || gameState !== "battle" || unit.energy < unit.energyCost || unit.abilityCooldown > 0;
      roundedRect(abilityButton.x, abilityButton.y, abilityButton.width, abilityButton.height, 6, abilityButton.disabled ? "rgba(226, 232, 213, .05)" : "rgba(121, 184, 194, .15)", abilityButton.disabled ? "rgba(226, 232, 213, .1)" : "rgba(121, 184, 194, .4)");
      text(`Q  ${unit.ability}`, abilityButton.x + abilityButton.width / 2, abilityButton.y + abilityButton.height / 2, 8, abilityButton.disabled ? "#7a867d" : "#c4e0df", 700, "center", .5);
    }
  }

  function drawFooter() {
    ctx.fillStyle = "rgba(17, 23, 22, .95)";
    ctx.fillRect(0, 672, WIDTH, 48);
    line(0, 672, WIDTH, 672, "rgba(198, 208, 178, .14)");
    ctx.beginPath();
    ctx.arc(31, 696, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#b9d479";
    ctx.fill();
    const phase = gameState === "deployment" ? "DEPLOY YOUR SQUAD" : gameState === "battle" ? "OPERATION IN PROGRESS" : gameState === "intermission" ? "REPOSITION · RESTORE ENERGY" : gameState === "victory" ? "MISSION VICTORY" : "MISSION FAILED";
    text(phase, 43, 696, 9, "#aeb9a8", 700, "left", 1);
    text(gameState === "deployment" ? "DRAG TO PLACE  ·  CLICK START WHEN READY" : "CLICK TO MOVE  ·  Q USES SELECTED ROBOT ABILITY", 640, 696, 8, "#718076", 600, "center", .75);
    const footerHint = gameState === "deployment"
      ? `M  SFX ${soundMuted ? "OFF" : "ON"}`
      : gameState === "victory" || gameState === "defeat"
        ? `R REDEPLOY  ·  M SFX ${soundMuted ? "OFF" : "ON"}`
        : `1-3 SELECT  ·  M SFX ${soundMuted ? "OFF" : "ON"}`;
    text(footerHint, 1220, 696, 8, "#8e9b8b", 600, "right", .4);
  }

  function render(time) {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, .05) : 0;
    lastTime = time;
    updateGame(delta);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawGround(time);
    drawTerrain();
    drawMoveMarker();
    enemies.forEach(drawEnemy);
    units.forEach((unit, index) => {
      if (isAlive(unit)) drawRobot(unit, index, time);
    });
    drawCombatEffects();
    drawHeader();
    drawSidebar();
    drawSelectionCard();
    drawCommandPanel();
    drawFooter();
    if (gameState === "victory" || gameState === "defeat") {
      roundedRect(425, 280, 430, 122, 12, "rgba(17, 23, 22, .94)", "rgba(221, 226, 204, .22)");
      const resultTitle = gameState === "victory"
        ? currentLevel === levels.length ? "CAMPAIGN COMPLETE" : `LEVEL ${currentLevel} COMPLETE`
        : gameMessage === "TIME EXPIRED" ? "TIME EXPIRED" : "SQUAD ELIMINATED";
      text(resultTitle, 640, 318, 18, gameState === "victory" ? "#c7dc91" : "#e28f7e", 800, "center", 1.4);
      text(`${kills} HOSTILES CLEARED  ·  SCORE ${score}`, 640, 352, 10, "#d4ddcc", 600, "center", 1);
      text(gameState === "victory" && currentLevel < levels.length
        ? `Next mission: ${levels[currentLevel].name}`
        : gameState === "victory" ? "All five levels conquered" : "Choose retry level to redeploy", 640, 378, 9, "#8d9a8d", 500, "center");
    }
    requestAnimationFrame(render);
  }

  function canvasPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left - offsetX) / scale,
      y: (event.clientY - bounds.top - offsetY) / scale
    };
  }

  function unitAt(point) {
    for (let index = units.length - 1; index >= 0; index -= 1) {
      const unit = units[index];
      if (isAlive(unit) && Math.hypot(point.x - unit.x, point.y - unit.y) < 34) return index;
    }
    return -1;
  }

  function enemyAt(point) {
    return enemies.find((enemy) => isAlive(enemy) && distance(point.x, point.y, enemy.x, enemy.y) < enemy.radius + 10) || null;
  }

  function insideRect(point, rect) {
    return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
  }

  function isBattlefieldPoint(point) {
    return point.x > 215 && point.x < WIDTH - 24 && point.y > 105 && point.y < HEIGHT - 52;
  }

  function selectUnit(index) {
    if (index < 0 || index >= units.length || !isAlive(units[index])) return;
    selectedUnit = index;
    const unit = units[index];
    announcement.textContent = `${unit.name}, ${unit.role}. Ability: ${unit.ability}. Health: ${Math.ceil(unit.hp)} of ${unit.maxHp}. Mobility: ${unit.movement}, ${unit.speed} meters per second.`;
  }

  canvas.addEventListener("pointermove", (event) => {
    const point = canvasPoint(event);
    if (point.x > 215 && point.x < WIDTH - 24 && point.y > 105 && point.y < HEIGHT - 52) {
      lastPointer = point;
    }
    if (draggingUnit >= 0 && gameState === "deployment" && pointerDownPoint) {
      if (distance(point.x, point.y, pointerDownPoint.x, pointerDownPoint.y) > 5) dragMoved = true;
      if (dragMoved) {
        const unit = units[draggingUnit];
        const radius = unit.shape === "tank" ? 17 : 14;
        const x = Math.max(220, Math.min(deploymentZone.x + deploymentZone.width - radius, point.x));
        const y = Math.max(deploymentZone.y + radius, Math.min(deploymentZone.y + deploymentZone.height - radius, point.y));
        if (canOccupy(unit, x, y, true)) {
          unit.x = x;
          unit.y = y;
          unit.moveX = x;
          unit.moveY = y;
        }
      }
    }
    hoveredUnit = unitAt(point);
    const onButton = (gameState === "deployment" && insideRect(point, startButton)) ||
      ((gameState === "victory" || gameState === "defeat") && insideRect(point, startButton)) ||
      (gameState === "battle" && insideRect(point, abilityButton)) ||
      robotSelectionButtons.some((button) => insideRect(point, button));
    canvas.style.cursor = hoveredUnit >= 0 || onButton ? "pointer" : gameState === "battle" ? "crosshair" : "default";
  });

  canvas.addEventListener("pointerleave", () => {
    if (draggingUnit < 0) hoveredUnit = -1;
  });

  canvas.addEventListener("pointerdown", (event) => {
    const point = canvasPoint(event);
    pointerDownPoint = point;
    dragMoved = false;
    const selectedButton = robotSelectionButtons.findIndex((button) => insideRect(point, button));
    if (selectedButton >= 0) {
      selectUnit(selectedButton);
      pointerDownPoint = null;
      canvas.focus();
      return;
    }
    const index = unitAt(point);
    if (index >= 0) {
      selectUnit(index);
      if (gameState === "deployment") {
        draggingUnit = index;
        canvas.setPointerCapture(event.pointerId);
      }
    }
    canvas.focus();
  });

  canvas.addEventListener("pointerup", (event) => {
    const point = canvasPoint(event);
    if (draggingUnit >= 0) {
      draggingUnit = -1;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      pointerDownPoint = null;
      return;
    }
    pointerDownPoint = null;

    if (gameState === "deployment" && insideRect(point, startButton)) {
      startOperation();
      return;
    }
    if (gameState === "victory" && insideRect(point, startButton)) {
      if (currentLevel === levels.length) restartCampaign();
      else advanceLevel();
      return;
    }
    if (gameState === "defeat" && insideRect(point, startButton)) {
      restartOperation();
      return;
    }
    if (gameState === "battle" && insideRect(point, abilityButton)) {
      castAbility();
      return;
    }
    if (gameState !== "battle" && gameState !== "intermission") return;
    if (unitAt(point) >= 0) return;
    const enemy = enemyAt(point);
    if (enemy) {
      units[selectedUnit].manualTarget = enemy;
      gameMessage = `${units[selectedUnit].name} TARGETING ${enemy.name}`;
    } else if (isBattlefieldPoint(point) && isAlive(units[selectedUnit])) {
      units[selectedUnit].manualTarget = null;
      units[selectedUnit].moveX = point.x;
      units[selectedUnit].moveY = point.y;
      gameMessage = `${units[selectedUnit].name} MOVING`;
    }
  });

  canvas.addEventListener("pointercancel", () => {
    draggingUnit = -1;
    pointerDownPoint = null;
  });

  canvas.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    const index = Number(key) - 1;
    if (index >= 0 && index < units.length) {
      selectUnit(index);
      event.preventDefault();
    } else if (key === "q") {
      castAbility();
      event.preventDefault();
    } else if ((key === "enter" || key === " ") && gameState === "deployment") {
      startOperation();
      event.preventDefault();
    } else if (key === "r" && (gameState === "victory" || gameState === "defeat")) {
      if (gameState === "victory" && currentLevel === levels.length) restartCampaign();
      else restartOperation();
      event.preventDefault();
    } else if (key === "m") {
      soundMuted = !soundMuted;
      if (!soundMuted) initializeAudio();
      announcement.textContent = `Sound effects ${soundMuted ? "muted" : "enabled"}.`;
      event.preventDefault();
    }
  });

  configureLevel(currentLevel);
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(render);
})();
