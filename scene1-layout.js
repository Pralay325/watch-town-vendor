(function () {
  const canvas = document.getElementById("scene-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;
  const FLOOR_Y = H - 86;

  // Soft cotton-like clouds
  const clouds = [
    { x: 90, y: 74, scale: 1.0, speed: 0.16 },
    { x: 340, y: 56, scale: 1.22, speed: 0.12 },
    { x: 640, y: 86, scale: 0.92, speed: 0.19 },
    { x: 880, y: 62, scale: 1.12, speed: 0.14 }
  ];

  // Vendor with turban & two large shoulder bags
  const vendor = {
    x: 220,
    y: FLOOR_Y,
    dir: 1,
    speed: 2.2,
    stepPhase: 0,
    movingLeft: false,
    movingRight: false
  };

  // 4 active customers (walking or pausing near the stall)
  const customers = [
    { x: 430, y: FLOOR_Y, minX: 370, maxX: 520, dir: -1, speed: 0.55, coat: "#c96a4b", phase: 0.4 },
    { x: 610, y: FLOOR_Y, minX: 540, maxX: 700, dir: 1, speed: 0.45, coat: "#4d8a7a", phase: 1.7 },
    { x: 760, y: FLOOR_Y, minX: 710, maxX: 850, dir: -1, speed: 0.6, coat: "#8c6bb1", phase: 2.9 },
    { x: 910, y: FLOOR_Y, minX: 850, maxX: 960, dir: 1, speed: 0.4, coat: "#b58938", phase: 4.1 }
  ];

  // Colorful paper leaves drifting in front of huts
  const leafColors = ["#f25f5c", "#ffe066", "#70c1b3", "#ff9f1c", "#f78fb3"];
  const leaves = Array.from({ length: 18 }, (_, i) => ({
    x: (i * 63) % W,
    y: 190 + ((i * 37) % 180),
    vx: 0.55 + (i % 4) * 0.18,
    vy: 0.25 + (i % 3) * 0.12,
    rot: i * 0.5,
    vRot: (i % 2 === 0 ? 1 : -1) * 0.03,
    color: leafColors[i % leafColors.length]
  }));

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    grad.addColorStop(0, "#5c94c8");
    grad.addColorStop(0.65, "#a8cde6");
    grad.addColorStop(1, "#e8dec8");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, FLOOR_Y);
  }

  function drawCloud(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(24, -8, 32, 0, Math.PI * 2);
    ctx.arc(54, 0, 25, 0, Math.PI * 2);
    ctx.arc(26, 12, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTree(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#6e472b";
    ctx.fillRect(-7, -56, 14, 56);
    ctx.fillStyle = "#3f7d4b";
    ctx.beginPath();
    ctx.arc(0, -72, 34, 0, Math.PI * 2);
    ctx.arc(-24, -58, 24, 0, Math.PI * 2);
    ctx.arc(24, -58, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHouse(x, y, w, h, wallColor, roofColor, isHut) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, -h, w, h);

    ctx.fillStyle = roofColor;
    ctx.beginPath();
    if (isHut) {
      ctx.moveTo(-12, -h);
      ctx.lineTo(w / 2, -h - 34);
      ctx.lineTo(w + 12, -h);
    } else {
      ctx.moveTo(-8, -h);
      ctx.lineTo(w / 2, -h - 26);
      ctx.lineTo(w + 8, -h);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#4b3222";
    ctx.fillRect(w * 0.42, -h * 0.48, w * 0.18, h * 0.48);
    ctx.fillStyle = "#fff1b8";
    ctx.fillRect(w * 0.14, -h * 0.65, 16, 16);
    ctx.restore();
  }

  function drawFloor() {
    ctx.fillStyle = "#7a6855";
    ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
    ctx.fillStyle = "#5a4b3c";
    ctx.fillRect(0, FLOOR_Y, W, 6);
  }

  function drawVendor() {
    const swing = Math.sin(vendor.stepPhase) * 6;
    ctx.save();
    ctx.translate(vendor.x, vendor.y);

    ctx.strokeStyle = "#2b2f3a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-7, -36);
    ctx.lineTo(-7 - swing, 0);
    ctx.moveTo(7, -36);
    ctx.lineTo(7 + swing, 0);
    ctx.stroke();

    ctx.fillStyle = "#d99b38";
    ctx.fillRect(-16, -78, 32, 44);

    ctx.strokeStyle = "#4a2c18";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -76);
    ctx.lineTo(-32, -46);
    ctx.moveTo(12, -76);
    ctx.lineTo(32, -46);
    ctx.stroke();

    ctx.fillStyle = "#7c4924";
    ctx.fillRect(-44, -48, 24, 32);
    ctx.fillRect(20, -48, 24, 32);
    ctx.fillStyle = "#e8c266";
    ctx.fillRect(-36, -40, 8, 5);
    ctx.fillRect(28, -40, 8, 5);

    ctx.fillStyle = "#f1c29b";
    ctx.beginPath();
    ctx.arc(0, -92, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b8332a";
    ctx.beginPath();
    ctx.ellipse(0, -102, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f3d06b";
    ctx.fillRect(-15, -104, 30, 4);

    ctx.restore();
  }

  function drawCustomer(c) {
    const legSwing = Math.sin(c.phase) * 5;
    ctx.save();
    ctx.translate(c.x, c.y);

    ctx.strokeStyle = "#242933";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-5, -32);
    ctx.lineTo(-5 - legSwing, 0);
    ctx.moveTo(5, -32);
    ctx.lineTo(5 + legSwing, 0);
    ctx.stroke();

    ctx.fillStyle = c.coat;
    ctx.fillRect(-12, -68, 24, 38);

    ctx.fillStyle = "#f0c39d";
    ctx.beginPath();
    ctx.arc(0, -80, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPaperLeaves() {
    for (const lf of leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot);
      ctx.fillStyle = lf.color;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.quadraticCurveTo(0, -7, 9, 0);
      ctx.quadraticCurveTo(0, 7, -8, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  function update() {
    for (const c of clouds) {
      c.x += c.speed;
      if (c.x > W + 90) c.x = -90;
    }

    let moved = false;
    if (vendor.movingLeft) {
      vendor.x = Math.max(48, vendor.x - vendor.speed);
      vendor.dir = -1;
      moved = true;
    }
    if (vendor.movingRight) {
      vendor.x = Math.min(W - 48, vendor.x + vendor.speed);
      vendor.dir = 1;
      moved = true;
    }
    if (moved) vendor.stepPhase += 0.25;
    else vendor.stepPhase = 0;

    for (const c of customers) {
      c.x += c.dir * c.speed;
      if (c.x < c.minX) c.dir = 1;
      if (c.x > c.maxX) c.dir = -1;
      c.phase += 0.14;
    }

    for (const lf of leaves) {
      lf.x += lf.vx;
      lf.y += lf.vy + Math.sin(lf.rot * 2) * 0.25;
      lf.rot += lf.vRot;
      if (lf.x > W + 20) lf.x = -20;
      if (lf.y > FLOOR_Y - 12) lf.y = 180;
    }
  }

  function render() {
    drawSky();
    clouds.forEach(drawCloud);

    drawTree(75, FLOOR_Y, 0.9);
    drawHouse(115, FLOOR_Y, 92, 68, "#d9c2a3", "#8c3b2b", false);
    drawHouse(235, FLOOR_Y, 78, 54, "#cbb58d", "#9c7a3c", true);
    drawTree(348, FLOOR_Y, 0.78);
    drawHouse(520, FLOOR_Y, 84, 56, "#d4be96", "#8a6d3b", true);
    drawHouse(660, FLOOR_Y, 98, 74, "#c8d1d9", "#3f5d7a", false);
    drawTree(835, FLOOR_Y, 0.95);
    drawHouse(880, FLOOR_Y, 82, 55, "#d6c09a", "#8d6f3d", true);

    drawFloor();
    customers.forEach(drawCustomer);
    drawVendor();
    drawPaperLeaves();
  }

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  const leftBtn = document.getElementById("move-left");
  const rightBtn = document.getElementById("move-right");

  const bindHold = (el, prop) => {
    if (!el) return;
    const on = () => (vendor[prop] = true);
    const off = () => (vendor[prop] = false);
    el.addEventListener("mousedown", on);
    el.addEventListener("touchstart", (e) => { e.preventDefault(); on(); });
    window.addEventListener("mouseup", off);
    window.addEventListener("touchend", off);
  };

  bindHold(leftBtn, "movingLeft");
  bindHold(rightBtn, "movingRight");

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") vendor.movingLeft = true;
    if (e.key === "ArrowRight" || e.key === "d") vendor.movingRight = true;
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") vendor.movingLeft = false;
    if (e.key === "ArrowRight" || e.key === "d") vendor.movingRight = false;
  });

  loop();
})();
