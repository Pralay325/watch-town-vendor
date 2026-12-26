(function () {
  const crowdBtn = document.getElementById("toggle-crowd");
  if (!crowdBtn) return;

  const showcases = [
    {
      item: "3:15 Pocket Watch",
      watchClues: [
        "3:15... frozen!",
        "Bent brass hand.",
        "Gate chime mark?",
        "Warm dial still."
      ],
      faceClues: [
        "Did you find it?",
        "Why here, vendor?",
        "Tell us the truth.",
        "Keep it steady."
      ]
    },
    {
      item: "Brass Locket",
      watchClues: [
        "Tiny crest inside.",
        "Old cedar scent.",
        "Fits the hut key.",
        "Clean hinge."
      ],
      faceClues: [
        "Whose locket?",
        "You know this?",
        "Show the back.",
        "Don't rush away."
      ]
    },
    {
      item: "Chime Key",
      watchClues: [
        "Three grooves.",
        "Tower lock match.",
        "Dusk chime note.",
        "Dry metal edge."
      ],
      faceClues: [
        "Can you open it?",
        "Who gave you this?",
        "Wait a second.",
        "Hold it up."
      ]
    },
    {
      item: "Mini Sundial",
      watchClues: [
        "No noon shadow?",
        "Cloud-Mountain mark!",
        "Eastward angle.",
        "Scene 2 hint."
      ],
      faceClues: [
        "Look at his eyes.",
        "Is he smiling?",
        "Say that again.",
        "We're listening."
      ]
    }
  ];

  const demoState = {
    active: false,
    timer: 0,
    index: 0,
    stage: "idle", // "anticipation" -> "pull" -> "show" -> "store"
    gazeTarget: "none", // "none" -> "watch" -> "vendor"
    items: showcases.map((s) => s.item),
    activeClues: ["", "", "", ""]
  };

  window.__vendorDemo = demoState;

  function syncDemoFrame(cycle) {
    const current = showcases[demoState.index % showcases.length];

    // ~0.2s pause at 60fps (~12 frames) before reaching into the bag
    if (cycle < 12) {
      demoState.stage = "anticipation";
      demoState.gazeTarget = "none";
      demoState.activeClues = ["", "", "", ""];
      return;
    }

    if (cycle < 62) {
      demoState.stage = "pull";
      demoState.gazeTarget = "watch";
      demoState.activeClues = ["Look... the bag.", "", "", ""];
      return;
    }

    if (cycle < 215) {
      demoState.stage = "show";
      // Staggered eye contact: first look at the watch, then shift to the vendor's face
      const showPos = cycle - 62;
      if (showPos < 82) {
        demoState.gazeTarget = "watch";
        demoState.activeClues = current.watchClues.slice();
      } else {
        demoState.gazeTarget = "vendor";
        demoState.activeClues = current.faceClues.slice();
      }
      return;
    }

    demoState.stage = "store";
    demoState.gazeTarget = "watch";
    demoState.activeClues = ["", "Stored safely.", "", "Next one?"];
  }

  crowdBtn.addEventListener("click", () => {
    demoState.active = !demoState.active;
    demoState.timer = 0;
    demoState.index = 0;
    if (demoState.active) {
      crowdBtn.textContent = "Roam Again";
      syncDemoFrame(0);
    } else {
      demoState.stage = "idle";
      demoState.gazeTarget = "none";
      demoState.activeClues = ["", "", "", ""];
      crowdBtn.textContent = "Crowd & Show";
    }
  });

  function tick() {
    if (demoState.active) {
      const cycle = demoState.timer % 275;
      syncDemoFrame(cycle);
      demoState.timer += 1;
      if (cycle === 274) demoState.index += 1;
    } else {
      demoState.stage = "idle";
      demoState.gazeTarget = "none";
      demoState.activeClues = ["", "", "", ""];
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
