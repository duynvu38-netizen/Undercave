const container = document.getElementById("gameContainer");
const canvas = document.getElementById("gameCanvas");
const fsBtn = document.getElementById("fsBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const toggleMobileBtn = document.getElementById("toggleMobileBtn");
const toggleSoundBtn = document.getElementById("toggleSoundBtn");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const mobileControls = document.getElementById("mobileControls");
const dpad = document.getElementById("dpad");

const game = new UndercaveGame(canvas);

// Tự nhận diện điện thoại (hoặc đọc từ cài đặt đã lưu)
let mobileEnabled = ("ontouchstart" in window || navigator.maxTouchPoints > 0);
try {
    const saved = localStorage.getItem("uc_mobile");
    if (saved !== null) mobileEnabled = saved === "1";
} catch (e) {}

function updateSettingsUI() {
    mobileControls.classList.toggle("hidden", !mobileEnabled);
    toggleMobileBtn.textContent = mobileEnabled ? "📱 Tay cầm Mobile: BẬT" : "📱 Tay cầm Mobile: TẮT";
    toggleSoundBtn.textContent = game.soundEnabled ? "🔊 Âm thanh 8-bit: BẬT" : "🔇 Âm thanh 8-bit: TẮT";
}
updateSettingsUI();

settingsBtn.addEventListener("click", () => settingsModal.classList.remove("hidden"));
closeSettingsBtn.addEventListener("click", () => settingsModal.classList.add("hidden"));
toggleMobileBtn.addEventListener("click", () => {
    mobileEnabled = !mobileEnabled;
    try { localStorage.setItem("uc_mobile", mobileEnabled ? "1" : "0"); } catch (e) {}
    updateSettingsUI();
});
toggleSoundBtn.addEventListener("click", () => {
    game.soundEnabled = !game.soundEnabled;
    updateSettingsUI();
});

function resizeGame() {
    const w = window.innerWidth * 0.99;
    const h = window.innerHeight * 0.99;
    let targetW = w;
    let targetH = (w * 3) / 4;
    if (targetH > h) {
        targetH = h;
        targetW = (h * 4) / 3;
    }
    container.style.width = Math.floor(targetW) + "px";
    container.style.height = Math.floor(targetH) + "px";
}
window.addEventListener("resize", resizeGame);
resizeGame();

fsBtn.addEventListener("click", () => {
    const el = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } else {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
});

// Điều khiển cảm ứng đa điểm (hỗ trợ cả iPhone iOS Safari & Android Chrome)
const dpadCodes = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
function handleDpadTouch(e) {
    e.preventDefault();
    const activeSet = new Set();
    for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        const el = document.elementFromPoint(t.clientX, t.clientY);
        if (el && el.classList.contains("dpad-btn")) {
            activeSet.add(el.dataset.code);
        }
    }
    dpad.querySelectorAll(".dpad-btn").forEach((btn) => {
        const c = btn.dataset.code;
        const isDown = activeSet.has(c);
        btn.classList.toggle("active", isDown);
        if (isDown && !game.codes[c]) {
            if (game.net.role === "guest") game.net.sendGuestAction("", c);
            else game.handleKeyDown("", c);
        }
        game.codes[c] = isDown;
    });
    game.net.sendGuestInput(game.codes);
}
dpad.addEventListener("touchstart", handleDpadTouch, { passive: false });
dpad.addEventListener("touchmove", handleDpadTouch, { passive: false });
dpad.addEventListener("touchend", handleDpadTouch, { passive: false });
dpad.addEventListener("touchcancel", handleDpadTouch, { passive: false });

document.querySelectorAll(".act-btn").forEach((btn) => {
    const c = btn.dataset.code;
    const down = (e) => {
        e.preventDefault();
        btn.classList.add("active");
        if (!game.codes[c]) {
            if (game.net.role === "guest") game.net.sendGuestAction("", c);
            else game.handleKeyDown("", c);
        }
        game.codes[c] = true;
    };
    const up = (e) => {
        e.preventDefault();
        btn.classList.remove("active");
        game.codes[c] = false;
    };
    btn.addEventListener("touchstart", down, { passive: false });
    btn.addEventListener("touchend", up, { passive: false });
    btn.addEventListener("touchcancel", up, { passive: false });
    btn.addEventListener("mousedown", down);
    btn.addEventListener("mouseup", up);
});

canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (canvas.height / rect.height);
    game.handleClick(mx, my);
});

window.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.altKey && (e.code === "BracketLeft" || e.key === "[")) {
        e.preventDefault();
        game.codes = {};
        game.toggleAdmin();
        return;
    }
    const blocked = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];
    if (blocked.includes(e.code)) e.preventDefault();

    if (!game.codes[e.code]) {
        if (game.net.role === "guest") game.net.sendGuestAction(e.key, e.code);
        else game.handleKeyDown(e.key, e.code);
    }
    game.codes[e.code] = true;
    game.net.sendGuestInput(game.codes);
});

window.addEventListener("keyup", (e) => {
    game.codes[e.code] = false;
    game.net.sendGuestInput(game.codes);
});

window.addEventListener("blur", () => {
    game.codes = {};
    game.net.sendGuestInput(game.codes);
});

// Bộ đếm Web Worker 60 FPS chống trình duyệt bóp FPS khi Host chạy ngầm
try {
    const blob = new Blob(["setInterval(() => postMessage(0), 16);"], { type: "text/javascript" });
    const bgWorker = new Worker(URL.createObjectURL(blob));
    bgWorker.onmessage = () => {
        if (document.hidden && game.net.role === "host") {
            game.update();
            game.net.tickUpdate(game.codes, true);
        }
    };
} catch (e) {}

let lastTime = 0;
const frameDuration = 1000 / 60;
let accumulator = 0;

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const delta = Math.min(timestamp - lastTime, 100);
    lastTime = timestamp;
    accumulator += delta;

    while (accumulator >= frameDuration) {
        game.update();
        game.net.tickUpdate(game.codes, false);
        accumulator -= frameDuration;
    }

    game.draw();
    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);