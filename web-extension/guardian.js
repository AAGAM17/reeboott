// Logic for Guardian page interactions
document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const site = params.get("site");

  const messageEl = document.querySelector(".message");
  if (messageEl && site) {
    messageEl.textContent = `We've blocked ${site} to help you stay true to your goals. You are in control.`;
  }

  // Notify backend when a blocked site is visited & update call status
  const callStatusEl = document.getElementById("call-status");
  if (callStatusEl) {
    callStatusEl.textContent =
      "Your support agent is being connected… This usually takes a few seconds.";
  }

  try {
    fetch("https://teaching-immortal-honeybee.ngrok-free.app/outbound-call", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        to: "+918928073181",
        twiml_url: "https://teaching-immortal-honeybee.ngrok-free.app/incoming-call",
        blocked_site: site || null
      })
    })
      .then(() => {
        if (callStatusEl) {
          callStatusEl.textContent =
            "Your agent has been notified. If you don’t receive a call shortly, you can still use these exercises or close this page.";
        }
      })
      .catch(() => {
        if (callStatusEl) {
          callStatusEl.textContent =
            "We couldn’t confirm the call just now, but your exercises are ready whenever you need them.";
        }
      });
  } catch (e) {
    if (callStatusEl) {
      callStatusEl.textContent =
        "We couldn’t confirm the call just now, but your exercises are ready whenever you need them.";
    }
  }

  // Breathing activity text cue
  const instruction = document.querySelector(".instruction");
  if (instruction) {
    const phases = ["Inhale…", "Hold…", "Exhale…", "Rest…"];
    let idx = 0;
    setInterval(() => {
      idx = (idx + 1) % phases.length;
      instruction.textContent = phases[idx];
    }, 1500);
  }

  // Simple focus-tap game
  const gameArea = document.getElementById("game-area");
  const target = document.getElementById("target");
  const scoreEl = document.getElementById("score");
  let score = 0;

  function moveTarget() {
    if (!gameArea || !target) return;
    const rect = gameArea.getBoundingClientRect();

    const padding = 18; // keep away from edges
    const x = padding + Math.random() * (rect.width - padding * 2);
    const y = padding + Math.random() * (rect.height - padding * 2);

    target.style.left = `${x}px`;
    target.style.top = `${y}px`;
  }

  if (target && scoreEl) {
    moveTarget();
    target.addEventListener("click", (e) => {
      e.stopPropagation();
      score += 1;
      scoreEl.textContent = String(score);
      moveTarget();
    });
  }

  const emergencyBtn = document.getElementById("emergency-btn");
  if (emergencyBtn) {
    emergencyBtn.addEventListener("click", () => {
      window.open("https://www.befrienders.org/find-support-now", "_blank");
    });
  }
});

