(function () {
  const canvas = document.getElementById("scene-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;
  const FLOOR_Y = H - 8;

  const clouds = [
    { x: 90, y: 64, scale: 1.0, speed: 0.16 },
    { x: 340, y: 48, scale: 1.22, speed: 0.12 },
    { x: 640, y: 74, scale: 0.92, speed: 0.19 },
    { x: 880, y: 54, scale: 1.12, speed: 0.14 }
  ];

  const birdColors = ["#e63946", "#ffb703", "#2a9d8f", "#fb8500", "#8338ec", "#ff006e"];
  const birds = Array.from({ length: 7 }, (_, i) => ({
    x: (i * 155) % W,
    y: 88 + (i % 3) * 34,
    speed: 0.85 + (i % 3) * 0.28,
    flap: i * 1.1,
    color: birdColors[i % birdColors.length],
    scale: 0.82 + (i % 3) * 0.14
  }));

  // yaw: -1 = strong full left turn, +1 = strong full right turn
  const vendor = {
    x: 200,
    y: FLOOR_Y,
    dir: 1,
    yaw: 1,
    targetYaw: 1,
    speed: 2.3,
    stepPhase: 0,
    movingLeft: false,
    movingRight: false
  };

  const huts = [
    { x: 225, w: 96, h: 64, wall: "#d7be92", roof: "#8f6734", hasBalloons: true },
    { x: 505, w: 102, h: 68, wall: "#dfc69b", roof: "#7c572b", hasBalloons: false },
    { x: 865, w: 94, h: 62, wall: "#d3ba8f", roof: "#946c38", hasBalloons: false }
  ];

  const houses = [
    { x: 112, w: 96, h: 78, wall: "#d9c2a3", roof: "#8c3b2b" },
    { x: 655, w: 106, h: 86, wall: "#c8d1d9", roof: "#3f5d7a" }
  ];

  const leafColors = ["#f25f5c", "#ffe066", "#70c1b3", "#ff9f1c", "#f78fb3", "#ff6b9d"];

  const customers = [
    {
      x: 380, y: FLOOR_Y, minX: 250, maxX: 590,
      dir: 1, yaw: 1, speed: 0.72, coat: "#c96a4b", hair: "#2b1d14", hairStyle: "short",
      phase: 0.4, state: "walk", timer: 110, lookTilt: 1
    },
    {
      x: 560, y: FLOOR_Y, minX: 340, maxX: 740,
      dir: -1, yaw: -1, speed: 0.62, coat: "#4d8a7a", hair: "#1f1f24", hairStyle: "bun",
      phase: 1.7, state: "pause", timer: 70, lookTilt: -1
    },
    {
      x: 730, y: FLOOR_Y, minX: 480, maxX: 900,
      dir: -1, yaw: -1, speed: 0.8, coat: "#8c6bb1", hair: "#4a3222", hairStyle: "long",
      phase: 2.9, state: "walk", timer: 95, lookTilt: -1
    },
    {
      x: 890, y: FLOOR_Y, minX: 600, maxX: 955,
      dir: -1, yaw: -1, speed: 0.58, coat: "#b58938", hair: "#3d3d42", hairStyle: "short",
      phase: 4.1, state: "pause", timer: 85, lookTilt: -1
    }
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // When crowd arrives: vendor holds BOTH bags in one hand (left),
  // and pulls watches alternately from Bag 1 and Bag 2 with the right hand.
  function getShowcasePose() {
    const demo = window.__vendorDemo;
    const isCrowd = !!(demo && demo.active);

    if (!isCrowd) {
      return {
        holdingBothBags: false,
        showWatch: false,
        activeBagIdx: 0,
        itemX: 0,
        itemY: 0,
        leftHand: { x: -18, y: -48, open: 0.2 },
        rightHand: { x: 20, y: -46, open: 0.2 }
      };
    }

    // Both bags held together by the vendor's left hand on the front side
    const leftHoldPos = { x: 14, y: -46, open: 0.15 };
    const bag1Mouth = { x: 8, y: -40 };   // dark brown bag
    const bag2Mouth = { x: 26, y: -38 };  // light brown bag

    const activeBagIdx = (demo.index || 0) % 2;
    const srcBag = activeBagIdx === 0 ? bag1Mouth : bag2Mouth;
    const cycle = (demo.timer || 0) % 275;

    if (demo.stage === "idle" || demo.stage === "anticipation") {
      return {
        holdingBothBags: true,
        showWatch: false,
        activeBagIdx,
        itemX: srcBag.x,
        itemY: srcBag.y,
        leftHand: leftHoldPos,
        rightHand: { x: srcBag.x + 6, y: -52, open: 0.3 }
      };
    }

    if (demo.stage === "pull") {
      const p = Math.min(1, cycle / 50);
      const hx = lerp(srcBag.x, 22, p);
      const hy = lerp(srcBag.y, -74, p);
      return {
        holdingBothBags: true,
        showWatch: true,
        activeBagIdx,
        itemX: hx,
        itemY: hy,
        leftHand: leftHoldPos,
        rightHand: { x: hx, y: hy, open: 0.12 }
      };
    }

    if (demo.stage === "show") {
      const showPos = cycle - 50;
      const bob = Math.sin(showPos * 0.14) * 2.6;
      return {
        holdingBothBags: true,
        showWatch: true,
        activeBagIdx,
        itemX: 24,
        itemY: -76 + bob,
        leftHand: leftHoldPos,
        rightHand: { x: 24, y: -76 + bob, open: 0.12 }
      };
    }

    // store stage: put watch back into the same bag it came from
    const p = Math.min(1, Math.max(0, (cycle - 215) / 60));
    const hx = lerp(24, srcBag.x, p);
    const hy = lerp(-76, srcBag.y, p);
    return {
      holdingBothBags: true,
      showWatch: true,
      activeBagIdx,
      itemX: hx,
      itemY: hy,
      leftHand: leftHoldPos,
      rightHand: { x: hx, y: hy, open: p > 0.78 ? 0.7 : 0.12 }
    };
  }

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
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(24, -8, 32, 0, Math.PI * 2);
    ctx.arc(54, 0, 25, 0, Math.PI * 2);
    ctx.arc(26, 12, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBird(b) {
    const wingY = Math.sin(b.flap) * 8;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(b.scale, b.scale);

    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f4d35e";
    ctx.beginPath();
    ctx.moveTo(8, -1);
    ctx.lineTo(14, 1);
    ctx.lineTo(8, 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = b.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.quadraticCurveTo(0, -10 + wingY, 5, wingY);
    ctx.stroke();

    ctx.restore();
  }

  function drawTallTree(x, y, scale, trunkH, time) {
    const t = time || 0;
    const sway = Math.sin(t * 2.1 + x * 0.03) * 7.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#623d23";
    ctx.fillRect(-8, -trunkH, 16, trunkH);

    const clusters = [
      { ox: 0, oy: -trunkH - 28, r: 44, color: "#2d6a3e", phase: 0 },
      { ox: -34, oy: -trunkH - 12, r: 30, color: "#255b35", phase: 1.1 },
      { ox: 34, oy: -trunkH - 12, r: 30, color: "#357848", phase: 2.2 },
      { ox: -10, oy: -trunkH - 40, r: 28, color: "#489156", phase: 0.7 },
      { ox: 18, oy: -trunkH - 22, r: 23, color: "#58a665", phase: 1.8 }
    ];

    for (const cl of clusters) {
      const localSway = Math.sin(t * 2.7 + cl.phase + x * 0.02) * 5.5 + sway * 0.65;
      ctx.fillStyle = cl.color;
      ctx.beginPath();
      ctx.arc(cl.ox + localSway, cl.oy, cl.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const leafSpots = [
      { ox: -48, oy: -trunkH - 18, rot: -0.5, c: "#68b86f" },
      { ox: 46, oy: -trunkH - 16, rot: 0.5, c: "#7bc97a" },
      { ox: -18, oy: -trunkH - 64, rot: -0.2, c: "#8ad47d" },
      { ox: 22, oy: -trunkH - 54, rot: 0.35, c: "#5aa864" },
      { ox: 0, oy: -trunkH - 72, rot: 0.0, c: "#9be082" }
    ];

    for (let i = 0; i < leafSpots.length; i++) {
      const ls = leafSpots[i];
      const flutter = Math.sin(t * 4.2 + i * 1.3 + x) * 0.45;
      const lx = ls.ox + sway + Math.cos(t * 3.1 + i) * 3;
      const ly = ls.oy + Math.sin(t * 3.6 + i) * 2.5;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ls.rot + flutter);
      ctx.fillStyle = ls.c;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawHouse(h) {
    ctx.save();
    ctx.translate(h.x, FLOOR_Y);
    ctx.fillStyle = h.wall;
    ctx.fillRect(0, -h.h, h.w, h.h);

    ctx.fillStyle = h.roof;
    ctx.beginPath();
    ctx.moveTo(-10, -h.h);
    ctx.lineTo(h.w / 2, -h.h - 30);
    ctx.lineTo(h.w + 10, -h.h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#4b3222";
    ctx.fillRect(h.w * 0.42, -h.h * 0.5, h.w * 0.18, h.h * 0.5);
    ctx.fillStyle = "#fff1b8";
    ctx.fillRect(h.w * 0.14, -h.h * 0.66, 18, 18);
    ctx.restore();
  }

  function drawHutWithHangingLeaves(hut, time) {
    ctx.save();
    ctx.translate(hut.x, FLOOR_Y);

    ctx.fillStyle = "#5c3d24";
    ctx.fillRect(6, -hut.h + 4, 5, hut.h - 4);
    ctx.fillRect(hut.w - 11, -hut.h + 4, 5, hut.h - 4);

    ctx.fillStyle = hut.wall;
    ctx.fillRect(8, -hut.h + 6, hut.w - 16, hut.h - 6);

    ctx.fillStyle = "#3f2918";
    ctx.fillRect(hut.w * 0.39, -hut.h * 0.52, hut.w * 0.22, hut.h * 0.52);

    ctx.fillStyle = hut.roof;
    ctx.beginPath();
    ctx.moveTo(-14, -hut.h + 6);
    ctx.lineTo(hut.w / 2, -hut.h - 38);
    ctx.lineTo(hut.w + 14, -hut.h + 6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(35, 20, 8, 0.28)";
    ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(hut.w / 2 + i * 6, -hut.h - 32);
      ctx.lineTo(hut.w / 2 + i * 16, -hut.h + 5);
      ctx.stroke();
    }

    const count = hut.hasBalloons ? 9 : 7;
    for (let i = 0; i < count; i++) {
      const lx = 2 + (i * (hut.w - 4)) / (count - 1);
      const ly = -hut.h + 6;
      const sway = Math.sin(time * 2.5 + hut.x * 0.03 + i * 0.85) * 7;
      const drop = (hut.hasBalloons ? 20 : 15) + (i % 3) * 6;
      const color = leafColors[(i + Math.floor(hut.x)) % leafColors.length];

      ctx.strokeStyle = "rgba(40, 28, 18, 0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + sway * 0.45, ly + drop * 0.5);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly + drop, 6.2, 10.5, sway * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hut.hasBalloons) {
      const balloons = [
        { ox: -4, oy: -hut.h - 46, r: 9, color: "#e63946", sway: 0.4 },
        { ox: 12, oy: -hut.h - 56, r: 10, color: "#ffb703", sway: -0.3 },
        { ox: 26, oy: -hut.h - 43, r: 8.5, color: "#3a86ff", sway: 0.5 }
      ];
      for (const bl of balloons) {
        const bx = bl.ox + Math.sin(time * 2.2 + bl.ox) * 4;
        const by = bl.oy + Math.cos(time * 1.8 + bl.oy) * 2.5;
        ctx.strokeStyle = "#5c4b3b";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bx, by + bl.r);
        ctx.quadraticCurveTo(bx + bl.sway * 8, -hut.h - 14, 4, -hut.h + 4);
        ctx.stroke();

        ctx.fillStyle = bl.color;
        ctx.beginPath();
        ctx.ellipse(bx, by, bl.r * 0.88, bl.r * 1.08, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(bx - bl.r * 0.28, by - bl.r * 0.32, bl.r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawFloor() {
    ctx.fillStyle = "#7a6855";
    ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
    ctx.fillStyle = "#5a4b3c";
    ctx.fillRect(0, FLOOR_Y, W, 3);
  }

  // Thicker, clearer arms and hands
  function drawThickArm(sx, sy, hx, hy, color, openAmount) {
    const midX = (sx + hx) * 0.5;
    const midY = Math.max(sy, hy) + 10;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(midX, midY, hx, hy);
    ctx.stroke();

    ctx.fillStyle = "#f1c29b";
    ctx.strokeStyle = "#4d2f1d";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(hx, hy, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const dir = hx >= sx ? 1 : -1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(hx + dir * 2.5, hy + i * 2.2);
      ctx.lineTo(hx + dir * (6.5 + openAmount * 3.5), hy + i * (3.2 + openAmount * 2));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawVendorBody(pose, yaw) {
    const swing = Math.sin(vendor.stepPhase) * 9;
    const isMoving = vendor.movingLeft || vendor.movingRight;
    const depthShift = yaw * 14;

    // Legs
    ctx.strokeStyle = "#2b2f3a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-8, -36);
    ctx.lineTo(-10 - swing, 0);
    ctx.moveTo(8, -36);
    ctx.lineTo(10 + swing, 0);
    ctx.stroke();

    if (!pose.holdingBothBags) {
      // Normal walking mode: bags slung on shoulders
      ctx.strokeStyle = "#4a2c18";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-12, -76);
      ctx.lineTo(-38, -42);
      ctx.stroke();
      ctx.fillStyle = "#5e3418";
      ctx.fillRect(-49, -43, 22, 27);
    }

    // Kurta torso
    ctx.fillStyle = "#d99b38";
    ctx.beginPath();
    ctx.roundRect(-19, -78, 38, 44, 6);
    ctx.fill();

    if (!pose.holdingBothBags) {
      ctx.strokeStyle = "#3d2211";
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(12, -76);
      ctx.lineTo(35, -40);
      ctx.stroke();
      ctx.fillStyle = "#965a2c";
      ctx.fillRect(24, -41, 24, 29);
      ctx.fillStyle = "#e8c266";
      ctx.fillRect(32, -33, 8, 4.5);

      const idleX = isMoving ? 22 + swing * 0.7 : 20;
      const idleY = isMoving ? -48 : -46;
      drawThickArm(12, -72, idleX, idleY, "#d99b38", 0.2);
    } else {
      // Crowd mode: BOTH bags held together in the vendor's left hand
      drawThickArm(-12, -72, pose.leftHand.x, pose.leftHand.y, "#c98b2e", pose.leftHand.open);

      // Bag 1 (dark brown) hanging from left hand
      ctx.strokeStyle = "#3b2110";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pose.leftHand.x, pose.leftHand.y);
      ctx.lineTo(8, -40);
      ctx.stroke();
      ctx.fillStyle = "#5e3418";
      ctx.fillRect(-2, -40, 20, 26);

      // Bag 2 (light brown) hanging beside Bag 1 from the same hand
      ctx.strokeStyle = "#5c3417";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pose.leftHand.x, pose.leftHand.y);
      ctx.lineTo(26, -38);
      ctx.stroke();
      ctx.fillStyle = "#965a2c";
      ctx.fillRect(16, -38, 20, 26);
      ctx.fillStyle = "#e8c266";
      ctx.fillRect(22, -30, 8, 4);

      // Right hand pulls watch alternately from Bag 1 and Bag 2
      drawThickArm(12, -72, pose.rightHand.x, pose.rightHand.y, "#d99b38", pose.rightHand.open);

      if (pose.showWatch) {
        ctx.fillStyle = "#f7d060";
        ctx.strokeStyle = "#4a2c18";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pose.itemX, pose.itemY, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#1f1916";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pose.itemX, pose.itemY);
        ctx.lineTo(pose.itemX, pose.itemY - 4);
        ctx.moveTo(pose.itemX, pose.itemY);
        ctx.lineTo(pose.itemX + 3, pose.itemY + 1);
        ctx.stroke();
      }
    }

    // Head & turban
    ctx.save();
    ctx.translate(depthShift * 0.22, 0);

    ctx.fillStyle = "#f1c29b";
    ctx.beginPath();
    ctx.arc(0, -92, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2b1d14";
    ctx.beginPath();
    ctx.arc(-10, -93, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b8332a";
    ctx.beginPath();
    ctx.ellipse(0, -102, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, -101);
    ctx.quadraticCurveTo(-30, -94, -27, -81);
    ctx.lineTo(-17, -86);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f3d06b";
    ctx.fillRect(-15, -104, 30, 4);

    ctx.fillStyle = "#1f1916";
    ctx.beginPath();
    ctx.arc(2, -94, 1.8, 0, Math.PI * 2);
    ctx.arc(8, -94, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#2b1d14";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -98);
    ctx.lineTo(4, -98);
    ctx.moveTo(6, -98);
    ctx.lineTo(10, -98);
    ctx.stroke();

    ctx.strokeStyle = "#b87f5a";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(6, -93);
    ctx.lineTo(9, -89);
    ctx.stroke();

    ctx.strokeStyle = "#2b1d14";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(1, -86);
    ctx.quadraticCurveTo(5, -88, 10, -86);
    ctx.stroke();

    ctx.strokeStyle = "#7a3b2e";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(5, -84, 3.2, 0.1 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  function drawVendor() {
    const pose = getShowcasePose();
    const yaw = vendor.yaw;
    // Vendor leans naturally under the weight of the two bags
    const leanAngle = pose.holdingBothBags ? yaw * 0.12 : yaw * 0.28;
    const shiftX = pose.holdingBothBags ? yaw * 6 : yaw * 14;

    ctx.save();
    ctx.translate(vendor.x + shiftX, vendor.y);

    ctx.fillStyle = "rgba(20, 16, 12, 0.25)";
    ctx.beginPath();
    ctx.ellipse(-shiftX * 0.65, 1, 46, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(leanAngle);
    ctx.scale(yaw >= 0 ? 1 : -1, 1);

    drawVendorBody(pose, Math.abs(yaw));
    ctx.restore();

    const demo = window.__vendorDemo;
    if (demo && pose.showWatch) {
      const bagTag = pose.activeBagIdx === 0 ? "Bag 1" : "Bag 2";
      const label = `${bagTag}: ${demo.items[demo.index % demo.items.length]}`;
      ctx.save();
      ctx.font = "bold 11px system-ui, sans-serif";
      const textW = ctx.measureText(label).width;
      const pillW = textW + 16;
      const pillX = vendor.x - pillW / 2;
      const pillY = vendor.y - 140;

      ctx.fillStyle = "rgba(20, 24, 36, 0.86)";
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 20, 6);
      ctx.fill();

      ctx.fillStyle = "#ffe066";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, vendor.x, pillY + 10);
      ctx.restore();
    }
  }

  function drawCustomer(c) {
    const isWalking = c.state === "walk";
    const legSwing = isWalking ? Math.sin(c.phase) * 7 : 0;
    const bob = isWalking ? Math.abs(Math.cos(c.phase)) * 1.5 : 0;
    const yaw = isWalking ? c.dir : (c.lookTilt || c.dir);
    const armSwing = isWalking ? Math.sin(c.phase) * 8 : 2;
    // Customers stay upright (no heavy bag lean)
    const leanAngle = yaw * 0.04;
    const shiftX = yaw * 3;

    ctx.save();
    ctx.translate(c.x + shiftX, c.y - bob);
    ctx.rotate(leanAngle);
    ctx.scale(yaw >= 0 ? 1 : -1, 1);

    // Legs
    ctx.strokeStyle = "#242933";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.lineTo(-7 - legSwing, 0);
    ctx.moveTo(6, -32);
    ctx.lineTo(7 + legSwing, 0);
    ctx.stroke();

    // Torso
    ctx.fillStyle = c.coat;
    ctx.beginPath();
    ctx.roundRect(-15, -68, 30, 38, 5);
    ctx.fill();

    // Thicker attached arm
    const reachBoost = window.__vendorDemo && window.__vendorDemo.active && !isWalking ? 8 : 0;
    ctx.strokeStyle = c.coat;
    ctx.lineWidth = 8.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(10, -61);
    ctx.quadraticCurveTo(18 + reachBoost * 0.5, -50, 14 + armSwing * 0.5 + reachBoost, -39);
    ctx.stroke();
    ctx.fillStyle = "#f0c39d";
    ctx.strokeStyle = "#4d2f1d";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(14 + armSwing * 0.5 + reachBoost, -38, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head & hair
    ctx.fillStyle = "#f0c39d";
    ctx.beginPath();
    ctx.arc(2, -80, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(2, -84, 11.2, Math.PI, 0);
    ctx.fill();
    if (c.hairStyle === "bun") {
      ctx.beginPath();
      ctx.arc(-9, -84, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.hairStyle === "long") {
      ctx.fillRect(-9, -85, 7, 17);
    } else {
      ctx.fillRect(-9, -85, 5, 7);
    }

    ctx.fillStyle = "#1b1817";
    ctx.beginPath();
    ctx.arc(4, -81, 1.5, 0, Math.PI * 2);
    ctx.arc(9, -81, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#7a3b2e";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(6.5, -76, 2.8, 0.1 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  function drawCustomerClues() {
    const demo = window.__vendorDemo;
    if (!demo || !demo.active || !demo.activeClues) return;

    ctx.save();
    ctx.font = "bold 10.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    customers.forEach((c, idx) => {
      const text = demo.activeClues[idx];
      if (!text) return;

      const padX = 8;
      const boxW = ctx.measureText(text).width + padX * 2;
      const boxH = 18;
      const bx = Math.max(6, Math.min(W - boxW - 6, c.x - boxW / 2));
      const by = c.y - 110 - (idx % 2) * 16;

      ctx.fillStyle = "rgba(255, 250, 235, 0.94)";
      ctx.strokeStyle = "#4a2c18";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1f1916";
      ctx.fillText(text, bx + boxW / 2, by + boxH / 2);
    });

    ctx.restore();
  }

  function update() {
    for (const c of clouds) {
      c.x += c.speed;
      if (c.x > W + 90) c.x = -90;
    }

    for (const b of birds) {
      b.x += b.speed;
      b.flap += 0.24;
      b.y += Math.sin(b.flap * 0.4) * 0.25;
      if (b.x > W + 35) {
        b.x = -35;
        b.y = 74 + Math.random() * 78;
      }
    }

    let moved = false;
    if (vendor.movingLeft) {
      vendor.dir = -1;
      vendor.targetYaw = -1;
      vendor.x = Math.max(52, vendor.x - vendor.speed);
      moved = true;
    }
    if (vendor.movingRight) {
      vendor.dir = 1;
      vendor.targetYaw = 1;
      vendor.x = Math.min(W - 52, vendor.x + vendor.speed);
      moved = true;
    }

    const diffYaw = vendor.targetYaw - vendor.yaw;
    if (Math.abs(diffYaw) < 0.02) {
      vendor.yaw = vendor.targetYaw;
    } else {
      vendor.yaw += diffYaw * 0.34;
    }
    vendor.stepPhase = moved ? vendor.stepPhase + 0.26 : 0;

    const demo = window.__vendorDemo;
    const slots = [-125, -68, 68, 125];
    const watchX = vendor.x + vendor.yaw * 12;

    customers.forEach((c, idx) => {
      if (demo && demo.active) {
        const targetX = Math.max(60, Math.min(W - 60, vendor.x + slots[idx]));
        const diff = targetX - c.x;
        if (Math.abs(diff) > 4) {
          c.state = "walk";
          c.dir = diff > 0 ? 1 : -1;
          c.yaw = c.dir;
          c.x += c.dir * Math.min(c.speed * 1.8, Math.abs(diff));
          c.phase += 0.18;
        } else {
          c.state = "pause";
          const lookX = demo.gazeTarget === "vendor" ? vendor.x : watchX;
          c.lookTilt = lookX < c.x ? -1 : 1;
          c.yaw = c.lookTilt;
        }
        return;
      }

      c.timer -= 1;
      if (c.state === "walk") {
        c.x += c.dir * c.speed;
        c.yaw = c.dir;
        c.phase += 0.16;

        if (Math.abs(c.x - vendor.x) < 120 && c.timer <= 0) {
          c.state = "pause";
          c.timer = 65 + Math.floor(Math.random() * 55);
          c.lookTilt = vendor.x < c.x ? -1 : 1;
          c.yaw = c.lookTilt;
        } else if (c.x <= c.minX || c.x >= c.maxX) {
          c.dir *= -1;
          c.x = Math.max(c.minX, Math.min(c.maxX, c.x));
          c.state = "pause";
          c.timer = 45;
          c.lookTilt = c.dir;
          c.yaw = c.dir;
        } else if (c.timer <= 0) {
          c.state = "pause";
          c.timer = 55 + Math.floor(Math.random() * 60);
          c.lookTilt = Math.random() < 0.5 ? -1 : 1;
          c.yaw = c.lookTilt;
        }
      } else {
        if (c.timer === 30) {
          c.lookTilt *= -1;
          c.yaw = c.lookTilt;
        }
        if (c.timer <= 0) {
          c.state = "walk";
          c.timer = 90 + Math.floor(Math.random() * 110);
          if (Math.random() < 0.45) {
            c.dir = vendor.x < c.x && Math.random() < 0.6 ? -1 : c.dir * -1;
          }
          c.yaw = c.dir;
        }
      }
    });
  }

  function render(time) {
    drawSky();
    clouds.forEach(drawCloud);
    birds.forEach(drawBird);

    drawTallTree(62, FLOOR_Y, 1.0, 128, time);
    drawTallTree(425, FLOOR_Y, 1.08, 136, time);
    drawTallTree(795, FLOOR_Y, 1.05, 132, time);

    drawHouse(houses[0]);
    drawHutWithHangingLeaves(huts[0], time);
    drawHutWithHangingLeaves(huts[1], time);
    drawHouse(houses[1]);
    drawHutWithHangingLeaves(huts[2], time);

    drawFloor();
    customers.forEach(drawCustomer);
    drawCustomerClues();
    drawVendor();
  }

  function loop(now) {
    update();
    render((now || 0) * 0.001);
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

  requestAnimationFrame(loop);
})();
