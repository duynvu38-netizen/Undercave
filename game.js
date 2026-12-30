class UndercaveGame {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.net = new NetworkManager(this);
        this.battle = new BattleSystem(this);
        this.world = new WorldRenderer(this);
        this.codes = {};
        this.audioCtx = null;
        this.soundEnabled = true;

        this.numPlayers = 1;
        this.buttonsUI = [];
        this.adminBtns = [];
        this.adminMode = false;
        this.adminGod = false;
        this.mode = "TITLE";
        this.tick = 0;
        this.shakeTimer = 0;
        this.joinCodeInput = "";
        this.pendingRoom = null;
        this.netTargets = null;
        this.resetGameData(1);
        this.mode = "TITLE";
    }

    toggleAdmin() {
        if (this.net.role === "guest") return;
        this.adminMode = !this.adminMode;
        this.sfx(this.adminMode ? "save" : "cancel");
    }

    tone(freq, dur = 0.05, type = "square", vol = 0.03) {
        if (!this.soundEnabled) return;
        try {
            if (!this.audioCtx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                this.audioCtx = new AC();
            }
            if (this.audioCtx.state === "suspended") this.audioCtx.resume();
            const now = this.audioCtx.currentTime;
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(now);
            osc.stop(now + dur);
        } catch (e) {}
    }

    sfx(name) {
        if (name === "move") this.tone(420, 0.03);
        else if (name === "select") this.tone(660, 0.05);
        else if (name === "cancel") this.tone(260, 0.05);
        else if (name === "hit") this.tone(130, 0.14, "sawtooth", 0.06);
        else if (name === "slash") this.tone(300, 0.12, "sawtooth", 0.05);
        else if (name === "heal" || name === "save") this.tone(720, 0.14, "triangle", 0.05);
        else if (name === "encounter") this.tone(540, 0.1, "square", 0.05);
        else if (name === "fireball") this.tone(200, 0.22, "sawtooth", 0.06);
        else if (name === "whoopee") this.tone(95, 0.35, "sawtooth", 0.08);
    }

    voice(speaker) {
        if (speaker === "lumos") this.tone(580, 0.03, "square", 0.018);
        else if (speaker === "lumos_evil") this.tone(135, 0.04, "sawtooth", 0.025);
        else if (speaker === "tofiel") this.tone(340, 0.04, "triangle", 0.03);
        else if (speaker === "bonez") this.tone(180, 0.04, "square", 0.025);
        else if (speaker === "papyro") this.tone(480, 0.035, "square", 0.025);
        else if (speaker === "undy") this.tone(230, 0.04, "sawtooth", 0.028);
        else if (speaker === "metta") this.tone(640, 0.03, "square", 0.025);
        else if (speaker === "asgor") this.tone(150, 0.045, "triangle", 0.032);
        else this.tone(300, 0.025, "square", 0.015);
    }

    resetGameData(numPlayers) {
        this.numPlayers = numPlayers;
        this.lv = 1;
        this.exp = 0;
        this.gold = 0;
        this.baseMaxHp = 20;

        const perHp = Math.max(1, Math.floor(this.baseMaxHp / numPlayers));
        const colors = ["#FF2222", "#33CCFF", "#33FF66", "#FFFF33"];
        this.players = [];
        for (let i = 0; i < numPlayers; i++) {
            const offset = (i - (numPlayers - 1) / 2) * 32;
            this.players.push({
                id: i + 1, name: i === 0 ? "KAI" : `P${i + 1}`, color: colors[i],
                hp: perHp, maxHp: perHp, alive: true, invincible: 0,
                x: 400 + offset, y: 380, facing: "down", walkFrame: 0,
                heartX: 400, heartY: 320, vy: 0, grounded: true, shieldDir: "up"
            });
        }

        this.items = [{ name: "Bánh Nhỏ", heal: 8 }];
        this.introSlides = [
            "Ngày xửa ngày xưa, CON NGƯỜI và TỘC LÒNG ĐẤT\ncùng sống hòa thuận dưới ánh mặt trời.",
            "Một cuộc chiến cổ xưa đã nổ ra.\nTộc Lòng Đất bị phong ấn dưới Hang Động Vĩnh Hằng: UNDERCAVE.",
            "Nhiều thế kỷ trôi qua...\nAi leo lên Đỉnh Núi Sương Mù đều không bao giờ quay lại.",
            "NĂM 202X — ĐỈNH NÚI SƯƠNG MÙ.\nMột đứa trẻ trượt chân rơi xuống vực thẳm tối tăm...",
            "...Và được những bông hoa pha lê phát sáng dịu dàng đỡ lấy."
        ];
        this.introIdx = 0;
        this.introChar = 0;
        this.nameInput = "";
        this.nameConfirmIdx = 0;
        this.nameComment = "";
        this.room = 0;
        this.fadeAlpha = 0;
        this.pendingRoom = null;

        this.lumosDone = false;
        this.puzzleSolved = false;
        this.candyTakenCount = 0;
        this.blooDone = false;
        this.batDone = false;
        this.pieTaken = false;
        this.tofielTalkCount = 0;
        this.tofielDone = false;
        this.bonezDone = false;
        this.snowDone = false;
        this.iceSw1 = false;
        this.iceSw2 = false;
        this.spaghettiTaken = false;
        this.papyroDone = false;
        this.undyDone = false;
        this.labSw1 = false;
        this.labSw2 = false;
        this.alphyTalked = false;
        this.mettaDone = false;
        this.hallBonezTalked = false;
        this.asgorDone = false;

        this.dialogQueue = [];
        this.dialogIdx = 0;
        this.dialogChar = 0;
        this.dialogCallback = null;
        this.menuOpen = false;
        this.menuTab = 0;
        this.itemIdx = 0;
        this.subMode = "MAIN";
        this.rooms = this.world.buildRooms();
    }

    getPlayerInput(idx) {
        if (this.net.role === "host" && idx > 0) {
            const ri = this.net.remoteInputs[idx] || {};
            return { dx: (ri.right ? 1 : 0) - (ri.left ? 1 : 0), dy: (ri.down ? 1 : 0) - (ri.up ? 1 : 0) };
        }
        let dx = 0, dy = 0;
        const c = this.codes;
        if ((this.numPlayers === 1 || this.net.role === "host") && idx === 0) {
            if (c["ArrowLeft"] || c["KeyA"]) dx -= 1;
            if (c["ArrowRight"] || c["KeyD"]) dx += 1;
            if (c["ArrowUp"] || c["KeyW"]) dy -= 1;
            if (c["ArrowDown"] || c["KeyS"]) dy += 1;
        }
        if (this.net.role === "none" && this.numPlayers > 1) {
            if (idx === 0) { dx = (c["KeyD"] ? 1 : 0) - (c["KeyA"] ? 1 : 0); dy = (c["KeyS"] ? 1 : 0) - (c["KeyW"] ? 1 : 0); }
            else if (idx === 1) { dx = (c["ArrowRight"] ? 1 : 0) - (c["ArrowLeft"] ? 1 : 0); dy = (c["ArrowDown"] ? 1 : 0) - (c["ArrowUp"] ? 1 : 0); }
            else if (idx === 2) { dx = (c["KeyL"] ? 1 : 0) - (c["KeyJ"] ? 1 : 0); dy = (c["KeyK"] ? 1 : 0) - (c["KeyI"] ? 1 : 0); }
            else if (idx === 3) { dx = (c["KeyH"] ? 1 : 0) - (c["KeyF"] ? 1 : 0); dy = (c["KeyG"] ? 1 : 0) - (c["KeyT"] ? 1 : 0); }
        }
        return { dx, dy };
    }

    serializeState() {
        const curDialog = this.dialogQueue.length > 0 ? this.dialogQueue[this.dialogIdx].text.slice(0, this.dialogChar) : "";
        const b = this.battle;
        return {
            mode: this.mode, room: this.room, lv: this.lv, exp: this.exp, gold: this.gold,
            numPlayers: this.numPlayers, fadeAlpha: this.fadeAlpha, shakeTimer: this.shakeTimer,
            players: this.players, items: this.items,
            intro: { idx: this.introIdx, char: this.introChar },
            nameScreen: { input: this.nameInput, confirmIdx: this.nameConfirmIdx, comment: this.nameComment },
            dialogText: curDialog,
            flags: {
                lumosDone: this.lumosDone, puzzleSolved: this.puzzleSolved, candyTakenCount: this.candyTakenCount,
                blooDone: this.blooDone, batDone: this.batDone, pieTaken: this.pieTaken,
                tofielTalkCount: this.tofielTalkCount, tofielDone: this.tofielDone, bonezDone: this.bonezDone,
                snowDone: this.snowDone, iceSw1: this.iceSw1, iceSw2: this.iceSw2, spaghettiTaken: this.spaghettiTaken,
                papyroDone: this.papyroDone, undyDone: this.undyDone, labSw1: this.labSw1, labSw2: this.labSw2,
                alphyTalked: this.alphyTalked, mettaDone: this.mettaDone, hallBonezTalked: this.hallBonezTalked, asgorDone: this.asgorDone
            },
            battle: !b.active ? null : {
                active: b.active, type: b.type, state: b.state, transitionTimer: b.transitionTimer,
                enemyName: b.enemyName, enemyHp: b.enemyHp, enemyMaxHp: b.enemyMaxHp, canSpare: b.canSpare,
                blooHat: b.blooHat, lumosMood: b.lumosMood, lumosX: b.lumosX, tofielX: b.tofielX,
                fireballX: b.fireballX, rescuePhase: b.rescuePhase, slashAnim: b.slashAnim, dmgPopup: b.dmgPopup,
                speechShown: b.speechText.slice(0, b.speechDisplayed), shots: b.shots,
                barX: b.barX, msgText: b.msgText, menuIdx: b.menuIdx, subIdx: b.subIdx, bullets: b.bullets
            }
        };
    }

    applyRemoteState(s) {
        const roomChanged = this.room !== s.room || this.mode !== s.mode;
        this.mode = s.mode; this.room = s.room; this.lv = s.lv; this.exp = s.exp; this.gold = s.gold;
        this.numPlayers = s.numPlayers; this.fadeAlpha = s.fadeAlpha; this.shakeTimer = s.shakeTimer;
        this.items = s.items;
        this.introIdx = s.intro.idx; this.introChar = s.intro.char;
        this.nameInput = s.nameScreen.input; this.nameConfirmIdx = s.nameScreen.confirmIdx; this.nameComment = s.nameScreen.comment;
        this.dialogQueue = s.dialogText ? [{ text: s.dialogText, speaker: "narrator" }] : [];
        this.dialogIdx = 0; this.dialogChar = s.dialogText.length;
        Object.assign(this, s.flags);

        if (roomChanged || this.players.length !== s.players.length) {
            this.players = s.players;
            this.netTargets = null;
        } else {
            this.netTargets = s.players;
            this.players.forEach((p, i) => {
                p.hp = s.players[i].hp; p.maxHp = s.players[i].maxHp; p.alive = s.players[i].alive;
                p.invincible = s.players[i].invincible; p.facing = s.players[i].facing;
                p.walkFrame = s.players[i].walkFrame; p.shieldDir = s.players[i].shieldDir;
                p.name = s.players[i].name;
            });
        }

        if (s.battle) {
            this.battle.active = true;
            Object.assign(this.battle, s.battle);
            this.battle.speechText = s.battle.speechShown || "";
            this.battle.speechDisplayed = this.battle.speechText.length;
        } else this.battle.active = false;
    }

    addExp(amount) {
        this.exp += amount;
        if (this.exp >= 10 && this.lv === 1) { this.lv = 2; this.baseMaxHp = 24; }
        if (this.exp >= 50 && this.lv < 3) { this.lv = 3; this.baseMaxHp = 28; }
        if (this.exp >= 100 && this.lv < 4) { this.lv = 4; this.baseMaxHp = 32; }
        const perHp = Math.max(1, Math.floor(this.baseMaxHp / this.numPlayers));
        this.players.forEach((p) => { p.maxHp = perHp; p.hp = perHp; p.alive = true; });
    }

    healParty(amount, revive = false) {
        this.players.forEach((p) => {
            if (!p.alive && revive) p.alive = true;
            if (p.alive) p.hp = Math.min(p.maxHp, p.hp + amount);
        });
    }

    startDialog(lines, callback = null) {
        this.dialogQueue = lines; this.dialogIdx = 0; this.dialogChar = 0; this.dialogCallback = callback;
    }

    startRoomTransition(nextRoom, nx, ny) {
        this.pendingRoom = { nextRoom, nx, ny, phase: "out" };
    }

    adminWarpToRoom(rIdx) {
        this.battle.active = false; this.dialogQueue = []; this.menuOpen = false;
        this.pendingRoom = null; this.fadeAlpha = 0.5; this.mode = "OVERWORLD"; this.room = rIdx;
        if (rIdx >= 2) this.lumosDone = true;
        if (rIdx >= 3) this.puzzleSolved = true;
        if (rIdx >= 4) this.blooDone = true;
        if (rIdx >= 5) this.batDone = true;
        if (rIdx >= 6) this.tofielTalkCount = 2;
        if (rIdx >= 7) this.tofielDone = true;
        if (rIdx >= 8) { this.bonezDone = true; this.snowDone = true; }
        if (rIdx >= 9) { this.iceSw1 = true; this.iceSw2 = true; }
        if (rIdx >= 10) this.papyroDone = true;
        if (rIdx >= 12) this.undyDone = true;
        if (rIdx >= 13) { this.labSw1 = true; this.labSw2 = true; }
        if (rIdx >= 14) this.mettaDone = true;
        this.players.forEach((p, i) => {
            p.x = 400 + (i - (this.numPlayers - 1) / 2) * 28;
            p.y = rIdx === 15 ? 480 : 460;
        });
    }

    handleClick(mx, my) {
        // Hỗ trợ chạm trên iPhone/Android để mở bàn phím nhập Tên hoặc Mã phòng!
        if (this.mode === "NAME" && my >= 180 && my <= 320) {
            const val = prompt("Nhập tên nhân vật (tối đa 8 ký tự):", this.nameInput || "KAI");
            if (val !== null) {
                this.nameInput = val.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8) || "KAI";
                this.handleKeyDown("Enter", "Enter");
            }
            return;
        }
        if (this.mode === "ONLINE_JOIN" && mx >= 260 && mx <= 540 && my >= 170 && my <= 260) {
            const val = prompt("Nhập mã phòng 4 số:", this.joinCodeInput);
            if (val !== null) {
                this.joinCodeInput = val.replace(/[^0-9]/g, "").slice(0, 4);
            }
            return;
        }

        if (this.adminMode) {
            for (const b of this.adminBtns) {
                if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
                    this.sfx("select");
                    if (b.act === "CLOSE") this.adminMode = false;
                    else if (b.act === "HEAL") this.healParty(999, true);
                    else if (b.act === "GOLD") this.gold += 100;
                    else if (b.act === "GOD") this.adminGod = !this.adminGod;
                    else if (b.act === "WIN_BATTLE" && this.mode === "BATTLE") {
                        this.battle.active = false; this.onBattleEnd(this.battle.type, "spare");
                    } else if (b.act === "ROOM") this.adminWarpToRoom(b.room);
                    return;
                }
            }
            if (this.mode === "OVERWORLD" && my > 155) {
                const tx = Math.max(55, Math.min(745, mx)), ty = Math.max(55, Math.min(545, my));
                this.players.forEach((p, i) => { p.x = tx + (i - (this.numPlayers - 1) / 2) * 22; p.y = ty; });
                this.sfx("save"); return;
            }
        }

        for (const btn of this.buttonsUI) {
            if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
                this.sfx("select");
                if (btn.action === "SOLO") { this.net.disconnect(); this.resetGameData(1); this.mode = "INTRO"; }
                else if (btn.action === "LOCAL2") { this.net.disconnect(); this.resetGameData(2); this.mode = "INTRO"; }
                else if (btn.action === "LOCAL3") { this.net.disconnect(); this.resetGameData(3); this.mode = "INTRO"; }
                else if (btn.action === "LOCAL4") { this.net.disconnect(); this.resetGameData(4); this.mode = "INTRO"; }
                else if (btn.action === "ONLINE_MENU") { this.net.disconnect(); this.mode = "ONLINE_MENU"; }
                else if (btn.action === "HOST_ROOM") { this.net.hostRoom(); }
                else if (btn.action === "START_ONLINE") { this.resetGameData(Math.max(1, this.net.conns.length + 1)); this.mode = "INTRO"; }
                else if (btn.action === "OPEN_JOIN") { this.joinCodeInput = ""; this.mode = "ONLINE_JOIN"; }
                else if (btn.action === "CONNECT_JOIN" && this.joinCodeInput.length === 4) { this.net.joinRoom(this.joinCodeInput); }
                else if (btn.action === "BACK_TITLE") { this.net.disconnect(); this.mode = "TITLE"; }
                return;
            }
        }
    }

    handleKeyDown(key, code, fromGuest = false, guestIdx = 0) {
        if (this.net.role === "guest" && !fromGuest) return;
        const confirm = code === "KeyZ" || code === "Enter" || code === "Space";
        const cancel = code === "KeyX" || code === "ShiftLeft" || code === "ShiftRight" || code === "Escape";

        if (this.mode === "ONLINE_JOIN") {
            if (key === "Backspace") { this.joinCodeInput = this.joinCodeInput.slice(0, -1); this.sfx("move"); }
            else if (/^[0-9]$/.test(key) && this.joinCodeInput.length < 4) { this.joinCodeInput += key; this.sfx("move"); }
            else if (key === "Enter" && this.joinCodeInput.length === 4) { this.net.joinRoom(this.joinCodeInput); }
            else if (cancel) { this.net.disconnect(); this.mode = "ONLINE_MENU"; }
            return;
        }
        if (this.mode === "TITLE") {
            if (code === "Digit1") { this.resetGameData(1); this.mode = "INTRO"; }
            else if (code === "Digit2") { this.resetGameData(2); this.mode = "INTRO"; }
            else if (code === "Digit3") { this.resetGameData(3); this.mode = "INTRO"; }
            else if (code === "Digit4") { this.resetGameData(4); this.mode = "INTRO"; }
            return;
        }
        if (this.mode === "INTRO") {
            if (cancel) { this.mode = "NAME"; this.fadeAlpha = 1; return; }
            if (confirm) {
                const full = this.introSlides[this.introIdx];
                if (this.introChar < full.length) this.introChar = full.length;
                else {
                    this.sfx("select"); this.introIdx += 1; this.introChar = 0; this.fadeAlpha = 0.6;
                    if (this.introIdx >= this.introSlides.length) { this.mode = "NAME"; this.fadeAlpha = 1; }
                }
            }
            return;
        }
        if (this.mode === "NAME") {
            if (key === "Enter" || code === "KeyZ") {
                if (this.nameInput.trim() === "") this.nameInput = "KAI";
                const up = this.nameInput.toUpperCase();
                if (up === "TOFIEL") this.nameComment = "Tofiel: 'Đó là tên của mẹ mà, con yêu!'";
                else if (up === "SANS" || up === "BONEZ") this.nameComment = "Bonez: 'Này, bộ xương lười ấy bận ngủ rồi.'";
                else if (up === "PAPYRO") this.nameComment = "Papyro: 'TÊN CỦA TA RẤT TUYỆT PHẢI KHÔNG?!'";
                else if (up === "FRISK" || up === "CHARA") this.nameComment = "Cái tên chứa đầy Quyết Tâm cổ xưa.";
                else this.nameComment = "Một cái tên đầy Quyết Tâm.";
                this.nameConfirmIdx = 0; this.mode = "NAME_CONFIRM"; this.sfx("select");
            } else if (key === "Backspace") { this.nameInput = this.nameInput.slice(0, -1); this.sfx("move"); }
            else if (/^[a-zA-Z0-9]$/.test(key) && this.nameInput.length < 8) { this.nameInput += key.toUpperCase(); this.sfx("move"); }
            return;
        }
        if (this.mode === "NAME_CONFIRM") {
            if (code === "ArrowLeft" || code === "KeyA" || code === "ArrowRight" || code === "KeyD") {
                this.nameConfirmIdx = 1 - this.nameConfirmIdx; this.sfx("move");
            } else if (confirm) {
                this.sfx("select");
                if (this.nameConfirmIdx === 0) {
                    this.players[0].name = this.nameInput; this.mode = "OVERWORLD"; this.fadeAlpha = 1;
                    this.startDialog([{ speaker: "narrator", text: "* Bạn tỉnh dậy dưới đáy hang sâu. Hãy đi lên phía Bắc!" }]);
                } else this.mode = "NAME";
            }
            return;
        }
        if (this.mode === "BATTLE") { this.battle.handleKeyDown(code, fromGuest ? guestIdx : 0); return; }
        if (this.mode === "GAME_OVER") {
            if (confirm || code === "KeyR") {
                this.healParty(999, true);
                this.players.forEach((p, i) => { p.x = 400 + (i - (this.numPlayers - 1) / 2) * 28; p.y = 450; });
                this.mode = "OVERWORLD"; this.fadeAlpha = 1;
                this.startDialog([{ speaker: "narrator", text: "* Cả nhóm từ chối gục ngã. HP đã hồi đầy!" }]);
            }
            return;
        }
        if (this.mode === "CHAPTER_END") {
            if (code === "KeyR") { this.net.disconnect(); this.mode = "TITLE"; }
            return;
        }
        if (this.dialogQueue.length > 0) {
            if (confirm) {
                const cur = this.dialogQueue[this.dialogIdx];
                if (this.dialogChar < cur.text.length) this.dialogChar = cur.text.length;
                else {
                    this.sfx("select"); this.dialogIdx += 1; this.dialogChar = 0;
                    if (this.dialogIdx >= this.dialogQueue.length) {
                        this.dialogQueue = [];
                        if (this.dialogCallback) { const cb = this.dialogCallback; this.dialogCallback = null; cb(); }
                    }
                }
            }
            return;
        }
        if (code === "KeyC") { this.menuOpen = !this.menuOpen; this.subMode = "MAIN"; this.menuTab = 0; this.sfx("move"); return; }
        if (this.menuOpen) {
            if (cancel) { if (this.subMode === "ITEMS") this.subMode = "MAIN"; else this.menuOpen = false; this.sfx("cancel"); return; }
            if (this.subMode === "MAIN") {
                if (code === "ArrowUp" || code === "KeyW" || code === "ArrowDown" || code === "KeyS") { this.menuTab = 1 - this.menuTab; this.sfx("move"); }
                else if (confirm && this.menuTab === 1 && this.items.length > 0) { this.subMode = "ITEMS"; this.itemIdx = 0; this.sfx("select"); }
            } else {
                const len = this.items.length;
                if (code === "ArrowUp" || code === "KeyW") { this.itemIdx = (this.itemIdx - 1 + len) % len; this.sfx("move"); }
                else if (code === "ArrowDown" || code === "KeyS") { this.itemIdx = (this.itemIdx + 1) % len; this.sfx("move"); }
                else if (confirm) {
                    const it = this.items.splice(this.itemIdx, 1)[0];
                    this.healParty(it.heal, it.revive); this.sfx("heal"); this.menuOpen = false;
                    this.startDialog([{ speaker: "narrator", text: `* Cả nhóm ăn [${it.name}]. Hồi HP cho mọi người!` }]);
                }
            }
            return;
        }
        if (confirm) this.interact();
    }

    interact() {
        for (const p of this.players) {
            const reach = 36;
            const fx = p.x + (p.facing === "left" ? -reach : p.facing === "right" ? reach : 0);
            const fy = p.y + (p.facing === "up" ? -reach : p.facing === "down" ? reach : 0);

            if (this.room === 2) {
                if (Math.hypot(fx - 160, fy - 420) < 44) {
                    this.healParty(999, true); this.sfx("save");
                    this.startDialog([{ speaker: "narrator", text: "* Hành lang rêu cổ khiến bạn tràn đầy QUYẾT TÂM! (HP Đầy)" }]); return;
                }
                if (Math.hypot(fx - 640, fy - 420) < 44) {
                    this.candyTakenCount += 1;
                    if (this.candyTakenCount === 1) { this.items.push({ name: "Kẹo Hang Đá", heal: 10 }); this.sfx("heal"); this.startDialog([{ speaker: "narrator", text: "* Bạn lấy 1 viên [Kẹo Hang Đá] (+10 HP)." }]); }
                    else if (this.candyTakenCount === 2) { this.items.push({ name: "Kẹo Hang Đá", heal: 10 }); this.sfx("heal"); this.startDialog([{ speaker: "narrator", text: "* Bạn lấy thêm 1 viên nữa... Thấy hơi tham lam." }]); }
                    else { this.sfx("hit"); this.shakeTimer = 8; this.startDialog([{ speaker: "narrator", text: "* Bạn vơ quá tay làm đổ cả đĩa kẹo xuống đất!" }]); }
                    return;
                }
            }
            if (this.room === 4 && Math.hypot(fx - 190, fy - 330) < 46) {
                this.startDialog([{ speaker: "narrator", text: "Ếch Đá: 'Ộp ộp! Dùng ACT và MERCY để kết bạn thay vì chiến đấu nhé!'" }]); return;
            }
            if (this.room === 5) {
                if (Math.hypot(fx - 160, fy - 140) < 52) { this.startDialog([{ speaker: "narrator", text: "* Lò sưởi cháy rực. Ngọn lửa này chạm vào không hề bị bỏng!" }]); return; }
                if (Math.hypot(fx - 620, fy - 140) < 52) { this.startDialog([{ speaker: "narrator", text: "* Sách lịch sử: 'Kết giới chỉ bị phá vỡ bởi sức mạnh 7 Linh Hồn.'" }]); return; }
                if (Math.hypot(fx - 160, fy - 420) < 54) {
                    this.fadeAlpha = 1; this.healParty(999, true); this.sfx("heal");
                    this.startDialog([{ speaker: "narrator", text: "* Bạn chợp mắt trên chiếc giường êm ái... HP cả nhóm hồi đầy!" }]); return;
                }
                if (!this.pieTaken && Math.hypot(fx - 620, fy - 420) < 52) {
                    this.pieTaken = true; this.items.push({ name: "Bánh Bơ Đường", heal: 99, revive: true }); this.sfx("heal");
                    this.startDialog([{ speaker: "narrator", text: "* Bạn lấy miếng [Bánh Bơ Đường] của Mẹ Tofiel! (Hồi FULL HP)" }]); return;
                }
                if (this.tofielTalkCount < 2 && Math.hypot(fx - 400, fy - 240) < 54) {
                    this.tofielTalkCount += 1;
                    if (this.tofielTalkCount === 1) this.startDialog([{ speaker: "tofiel", text: "Mẹ Tofiel: 'Chào mừng về nhà, con yêu! Hãy nghỉ ngơi và ăn bánh nhé.'" }]);
                    else this.startDialog([{ speaker: "tofiel", text: "Mẹ Tofiel: 'Con muốn đi tiếp sao...? Chờ mẹ ở tầng hầm nhé.'" }]);
                    return;
                }
            }
            if ((this.room === 7 && Math.hypot(fx - 220, fy - 430) < 44) || (this.room === 9 && Math.hypot(fx - 200, fy - 380) < 46) ||
                (this.room === 10 && Math.hypot(fx - 230, fy - 390) < 44) || (this.room === 12 && Math.hypot(fx - 220, fy - 440) < 46) ||
                (this.room === 14 && Math.hypot(fx - 200, fy - 440) < 46)) {
                this.healParty(999, true); this.sfx("save");
                this.startDialog([{ speaker: "narrator", text: "* Điểm Save sáng rực khiến bạn tràn đầy QUYẾT TÂM! (HP Đầy)" }]); return;
            }
            if (this.room === 8 && !this.spaghettiTaken && Math.hypot(fx - 400, fy - 300) < 46) {
                this.spaghettiTaken = true; this.items.push({ name: "Mì Ý Papyro", heal: 15 }); this.sfx("heal");
                this.startDialog([{ speaker: "narrator", text: "* Bạn nhặt [Mì Ý của Papyro] (+15 HP)!" }]); return;
            }
            if (this.room === 10 && Math.hypot(fx - 560, fy - 240) < 46) {
                this.startDialog([{ speaker: "narrator", text: "* Hoa Vọng Âm thì thầm: '...Đằng sau ngọn giáo của Undy là trái tim bảo vệ dân làng...'" }]); return;
            }
            if (this.room === 12 && Math.hypot(fx - 400, fy - 290) < 52) {
                this.startDialog([{ speaker: "narrator", text: "Tiến sĩ Alphy: 'C-chào! Hãy gạt 2 công tắc Laser để mở cổng tới sân khấu của Metta nhé!'" }]); return;
            }
            if (this.room === 14 && Math.hypot(fx - 400, fy - 235) < 52) {
                const msg = this.exp === 0 ? "Bonez: 'Không một vết bụi EXP nào... Mắt ta không nhìn nhầm đâu. Tiến lên gặp Vua Asgor đi!'" : `Bonez: 'LV ${this.lv} rồi à... Hãy suy nghĩ thật kỹ trước khi bước vào phòng Ngai Vàng.'`;
                this.startDialog([{ speaker: "bonez", text: msg }]); return;
            }
        }
    }

    onLumosRescueEnd() {
        this.lumosDone = true; this.mode = "OVERWORLD"; this.fadeAlpha = 0.8;
        this.startDialog([{ speaker: "tofiel", text: "Mẹ Tofiel: 'Cửa phía Bắc dẫn tới câu đố đầu tiên. Đi thẳng lên nhé!'" }]);
    }

    onBattleEnd(type, outcome) {
        this.mode = "OVERWORLD"; this.fadeAlpha = 0.8;
        if (type === "bloo") { this.blooDone = true; this.startDialog([{ speaker: "narrator", text: "* Bloo lịch sự nhường đường rồi tan vào không khí." }]); }
        else if (type === "bat") { this.batDone = true; this.startDialog([{ speaker: "narrator", text: outcome === "spare" ? "* Dơi Pha Lê vui vẻ bay đi!" : "* Hang động trở nên lặng lẽ..." }]); }
        else if (type === "tofiel") { this.tofielDone = true; this.startDialog([{ speaker: "narrator", text: outcome === "spare" ? "* Mẹ Tofiel ôm tạm biệt bạn trong nước mắt và mở cổng!" : "* Bạn bước qua cánh cổng tầng hầm..." }]); }
        else if (type === "snowling") { this.snowDone = true; this.startDialog([{ speaker: "narrator", text: "* Đường vào Thị Trấn Tuyết Trắng đã mở!" }]); }
        else if (type === "papyro") { this.papyroDone = true; this.startDialog([{ speaker: "papyro", text: outcome === "spare" ? "Papyro: 'NYEH HEH HEH! CHÚNG TA LÀ BẠN RỒI NHÉ!'" : "* Chỉ còn chiếc khăn choàng đỏ rơi lại..." }]); }
        else if (type === "undy") { this.undyDone = true; this.startDialog([{ speaker: "undy", text: outcome === "spare" ? "Undy: 'Hừ... Con người như ngươi không tệ đâu. Tới Núi Lửa đi!'" : "* Bộ giáp thép ngã xuống..." }]); }
        else if (type === "metta") { this.mettaDone = true; this.startDialog([{ speaker: "metta", text: "Metta: 'OH YES! Buổi diễn tuyệt vời nhất lịch sử! Hãy tới Hành Lang Hoàng Kim!'" }]); }
        else if (type === "asgor") {
            this.asgorDone = true;
            this.startDialog([
                { speaker: "asgor", text: outcome === "spare" ? "Vua Asgor: '...Lòng nhân hậu của các con đã chạm tới trái tim ta. Hãy tự do bước ra ánh mặt trời!'" : "* Kết giới cuối cùng đã vỡ tan..." }
            ], () => { this.mode = "CHAPTER_END"; });
        }
    }

    triggerGameOver() { this.mode = "GAME_OVER"; }

    isSolid(x, y) {
        const pts = [[x - 10, y], [x + 10, y], [x - 10, y + 12], [x + 10, y + 12]];
        const map = this.rooms[this.room];
        for (const [px, py] of pts) {
            const c = Math.floor(px / 40), r = Math.floor(py / 40);
            if (r < 0 || r >= 15 || c < 0 || c >= 20) return true;
            const t = map[r][c];
            if (t === "#" || t === "C" || t === "~" || (t === "G" && !this.puzzleSolved) || (t === "I" && !(this.iceSw1 && this.iceSw2)) || (t === "L" && (r !== 1 || !(this.labSw1 && this.labSw2)))) return true;
        }
        return false;
    }

    update() {
        this.tick += 1;
        if (this.shakeTimer > 0) this.shakeTimer -= 1;

        // Nội suy mượt 60 FPS cho máy Khách (Guest) để các người chơi khác không bị giật!
        if (this.net.role === "guest") {
            if (this.netTargets) {
                this.players.forEach((p, i) => {
                    const tp = this.netTargets[i];
                    if (!tp) return;
                    p.x += (tp.x - p.x) * 0.45;
                    p.y += (tp.y - p.y) * 0.45;
                    p.heartX += (tp.heartX - p.heartX) * 0.45;
                    p.heartY += (tp.heartY - p.heartY) * 0.45;
                });
            }
            if (this.mode === "BATTLE" && this.battle.state === "ENEMY_TURN") {
                this.battle.bullets.forEach((b) => { if (b.kind !== "ring") { b.x += b.vx * 0.5; b.y += b.vy * 0.5; } });
            }
            return;
        }

        if (this.pendingRoom) {
            if (this.pendingRoom.phase === "out") {
                this.fadeAlpha = Math.min(1, this.fadeAlpha + 0.09);
                if (this.fadeAlpha >= 1) {
                    this.room = this.pendingRoom.nextRoom;
                    this.players.forEach((p, i) => { p.x = this.pendingRoom.nx + (i - (this.numPlayers - 1) / 2) * 26; p.y = this.pendingRoom.ny; });
                    this.pendingRoom.phase = "in";
                }
            } else {
                this.fadeAlpha = Math.max(0, this.fadeAlpha - 0.09);
                if (this.fadeAlpha <= 0) this.pendingRoom = null;
            }
            return;
        }

        if (this.fadeAlpha > 0) this.fadeAlpha = Math.max(0, this.fadeAlpha - 0.05);

        if (this.mode === "INTRO") {
            const full = this.introSlides[this.introIdx];
            if (this.tick % 2 === 0 && this.introChar < full.length) {
                this.introChar += 1;
                const ch = full[this.introChar - 1];
                if (ch !== " " && ch !== "\n") this.voice("narrator");
            }
            return;
        }
        if (this.mode === "BATTLE") { this.battle.update(); return; }
        if (this.mode !== "OVERWORLD") return;

        if (this.dialogQueue.length > 0) {
            const cur = this.dialogQueue[this.dialogIdx];
            if (this.tick % 2 === 0 && this.dialogChar < cur.text.length) {
                this.dialogChar += 1;
                const ch = cur.text[this.dialogChar - 1];
                if (ch !== " " && ch !== "\n") this.voice(cur.speaker);
            }
            return;
        }
        if (this.menuOpen) return;

        this.players.forEach((p, idx) => {
            const mv = this.getPlayerInput(idx), spd = 3.3;
            const dx = mv.dx * spd, dy = mv.dy * spd;
            if (dx < 0) p.facing = "left"; else if (dx > 0) p.facing = "right";
            if (dy < 0) p.facing = "up"; else if (dy > 0) p.facing = "down";
            if (dx !== 0 || dy !== 0) {
                p.walkFrame += 1;
                if (!this.isSolid(p.x + dx, p.y)) p.x += dx;
                if (!this.isSolid(p.x, p.y + dy)) p.y += dy;
            } else p.walkFrame = 0;
        });

        const atTop = this.players.some((p) => { const c = Math.floor(p.x / 40), r = Math.floor(p.y / 40); return r <= 1 && (c === 9 || c === 10); });
        const atBot = this.players.some((p) => { const c = Math.floor(p.x / 40), r = Math.floor(p.y / 40); return r >= 13 && (c === 9 || c === 10); });

        if (this.room === 0 && atTop) this.startRoomTransition(1, 400, 480);
        else if (this.room === 1) {
            if (!this.lumosDone && this.players.some((p) => p.y < 360)) this.startDialog([{ speaker: "lumos", text: "Lumos: 'Á à! Chờ chút nhé những người bạn mới!'" }], () => { this.mode = "BATTLE"; this.battle.start("lumos"); });
            else if (atBot) this.startRoomTransition(0, 400, 95);
            else if (atTop && this.lumosDone) this.startRoomTransition(2, 400, 480);
        } else if (this.room === 2) {
            if (!this.puzzleSolved && this.players.some((p) => Math.hypot(p.x - 640, p.y - 220) < 28)) { this.puzzleSolved = true; this.sfx("save"); this.shakeTimer = 8; this.startDialog([{ speaker: "narrator", text: "* CẠCH! Cánh cổng đá phía Bắc đã mở ra!" }]); }
            else if (atBot) this.startRoomTransition(1, 400, 95);
            else if (atTop && this.puzzleSolved) this.startRoomTransition(3, 400, 480);
        } else if (this.room === 3) {
            if (!this.blooDone && this.players.some((p) => Math.hypot(p.x - 400, p.y - 290) < 60)) this.startDialog([{ speaker: "narrator", text: "* Con Ma: 'Zzzzz... Ồ, bạn muốn đi qua à?'" }], () => { this.mode = "BATTLE"; this.battle.start("bloo"); });
            else if (atBot) this.startRoomTransition(2, 400, 95);
            else if (atTop && this.blooDone) this.startRoomTransition(4, 400, 480);
        } else if (this.room === 4) {
            if (!this.batDone && this.players.some((p) => p.y < 230)) this.startDialog([{ speaker: "narrator", text: "* (!) Dơi Pha Lê sà xuống!" }], () => { this.mode = "BATTLE"; this.battle.start("bat"); });
            else if (atBot) this.startRoomTransition(3, 400, 95);
            else if (atTop && this.batDone) this.startRoomTransition(5, 400, 480);
        } else if (this.room === 5) {
            if (atBot) this.startRoomTransition(4, 400, 95);
            else if (atTop) {
                if (this.tofielTalkCount < 2) { this.players.forEach((p) => { if (p.y < 95) p.y = 95; }); this.startDialog([{ speaker: "tofiel", text: "Mẹ Tofiel: 'Khoan đã con yêu, nói chuyện với mẹ trước đã!'" }]); }
                else this.startRoomTransition(6, 400, 480);
            }
        } else if (this.room === 6) {
            if (!this.tofielDone && this.players.some((p) => p.y < 230)) this.startDialog([{ speaker: "tofiel", text: "Mẹ Tofiel: 'Hãy chứng minh cho mẹ thấy các con đủ sức tự bảo vệ mình!'" }], () => { this.mode = "BATTLE"; this.battle.start("tofiel"); });
            else if (atBot) this.startRoomTransition(5, 400, 95);
            else if (atTop && this.tofielDone) this.startRoomTransition(7, 400, 480);
        } else if (this.room === 7) {
            if (!this.bonezDone && this.players.some((p) => p.y < 300)) { this.bonezDone = true; this.shakeTimer = 14; this.sfx("whoopee"); this.startDialog([{ speaker: "bonez", text: "* PFFFFFFT!! Bonez: 'Haha! Trò đệm xì hơi lúc nào cũng hiệu quả! Ta là BONEZ.'" }]); }
            else if (!this.snowDone && this.players.some((p) => p.y < 180)) this.startDialog([{ speaker: "narrator", text: "* (!) Một Lính Tuyết nhảy ra!" }], () => { this.mode = "BATTLE"; this.battle.start("snowling"); });
            else if (atBot) this.startRoomTransition(6, 400, 95);
            else if (atTop && this.snowDone) this.startRoomTransition(8, 400, 480);
        } else if (this.room === 8) {
            if (!this.iceSw1 && this.players.some((p) => Math.hypot(p.x - 180, p.y - 220) < 28)) { this.iceSw1 = true; this.sfx("save"); }
            if (!this.iceSw2 && this.players.some((p) => Math.hypot(p.x - 620, p.y - 220) < 28)) { this.iceSw2 = true; this.sfx("save"); }
            if (atBot) this.startRoomTransition(7, 400, 95);
            else if (atTop && this.iceSw1 && this.iceSw2) this.startRoomTransition(9, 400, 480);
        } else if (this.room === 9) {
            if (!this.papyroDone && this.players.some((p) => p.y < 210)) this.startDialog([{ speaker: "papyro", text: "Papyro: 'NYEH HEH HEH! ĐÓN NHẬN ĐÒN XANH DƯƠNG CỦA TA!'" }], () => { this.mode = "BATTLE"; this.battle.start("papyro"); });
            else if (atBot) this.startRoomTransition(8, 400, 95);
            else if (atTop && this.papyroDone) this.startRoomTransition(10, 400, 480);
        } else if (this.room === 10) {
            if (atBot) this.startRoomTransition(9, 400, 95);
            else if (atTop) this.startRoomTransition(11, 400, 480);
        } else if (this.room === 11) {
            if (!this.undyDone && this.players.some((p) => p.y < 240)) this.startDialog([{ speaker: "undy", text: "Undy: 'NGAHHH! VÌ TỘC LÒNG ĐẤT, ĐỨNG LẠI ĐÓ!'" }], () => { this.mode = "BATTLE"; this.battle.start("undy"); });
            else if (atBot) this.startRoomTransition(10, 400, 95);
            else if (atTop && this.undyDone) this.startRoomTransition(12, 400, 480);
        } else if (this.room === 12) {
            if (!this.labSw1 && this.players.some((p) => Math.hypot(p.x - 200, p.y - 270) < 28)) { this.labSw1 = true; this.sfx("save"); }
            if (!this.labSw2 && this.players.some((p) => Math.hypot(p.x - 600, p.y - 270) < 28)) { this.labSw2 = true; this.sfx("save"); }
            if (atBot) this.startRoomTransition(11, 400, 95);
            else if (atTop && this.labSw1 && this.labSw2) this.startRoomTransition(13, 400, 480);
        } else if (this.room === 13) {
            if (!this.mettaDone && this.players.some((p) => p.y < 230)) this.startDialog([{ speaker: "metta", text: "Metta: 'OH YES!! CHÀO MỪNG TỚI SHOW DIỄN NGÔI SAO!'" }], () => { this.mode = "BATTLE"; this.battle.start("metta"); });
            else if (atBot) this.startRoomTransition(12, 400, 95);
            else if (atTop && this.mettaDone) this.startRoomTransition(14, 400, 480);
        } else if (this.room === 14) {
            if (atBot) this.startRoomTransition(13, 400, 95);
            else if (atTop) this.startRoomTransition(15, 400, 490);
        } else if (this.room === 15) {
            if (!this.asgorDone && this.players.some((p) => p.y < 250)) this.startDialog([{ speaker: "asgor", text: "Vua Asgor: 'Xin lỗi những đứa trẻ... Nhưng ta không còn lựa chọn nào khác.'" }], () => { this.mode = "BATTLE"; this.battle.start("asgor"); });
            else if (atBot) this.startRoomTransition(14, 400, 95);
        }
    }

    drawHeart(ctx, x, y, color = "#FF0000", glow = false) {
        if (glow) this.world.drawGlow(ctx, x, y, 16, color === "#FFFF00" ? "rgba(255,255,0,0.35)" : color === "#2277FF" ? "rgba(40,120,255,0.4)" : color === "#22EE66" ? "rgba(40,240,100,0.4)" : "rgba(255,40,60,0.35)");
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(x - 4, y - 2, 4, 0, Math.PI * 2); ctx.arc(x + 4, y - 2, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 8, y - 1); ctx.lineTo(x + 8, y - 1); ctx.lineTo(x, y + 8); ctx.closePath(); ctx.fill();
    }

    drawPlayer(ctx, p) {
        const step = Math.floor(p.walkFrame / 8) % 2 === 1 ? 2 : 0;
        ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3A281E"; ctx.fillRect(p.x - 7, p.y + 4 + step, 5, 9); ctx.fillRect(p.x + 2, p.y + 4 - step, 5, 9);
        ctx.fillStyle = p.color === "#FF2222" ? "#2E6BE6" : p.color; ctx.fillRect(p.x - 9, p.y - 10, 18, 15);
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(p.x - 9, p.y - 4, 18, 3);
        ctx.fillStyle = "#FFD1A4"; ctx.fillRect(p.x - 8, p.y - 24, 16, 14);
        ctx.fillStyle = "#4A2E1B"; ctx.fillRect(p.x - 9, p.y - 27, 18, 7);
        if (p.facing !== "up") {
            const ox = p.facing === "left" ? -3 : p.facing === "right" ? 3 : 0;
            ctx.fillStyle = "#000000"; ctx.fillRect(p.x - 5 + ox, p.y - 18, 3, 4); ctx.fillRect(p.x + 2 + ox, p.y - 18, 3, 4);
        }
        if (this.numPlayers > 1) {
            ctx.fillStyle = p.color; ctx.font = "bold 12px Courier New"; ctx.textAlign = "center";
            ctx.fillText(`P${p.id}`, p.x, p.y - 32); ctx.textAlign = "left";
        }
    }

    drawAdminPanel(ctx) {
        this.adminBtns = [];
        ctx.fillStyle = "rgba(10, 15, 30, 0.92)"; ctx.fillRect(10, 10, 780, 142);
        ctx.strokeStyle = "#00FFAA"; ctx.lineWidth = 2; ctx.strokeRect(10, 10, 780, 142);
        ctx.fillStyle = "#00FFAA"; ctx.font = "bold 13px Courier New";
        ctx.fillText("ADMIN TEST MODE (Ctrl+Alt+[ để đóng) — Bấm chuột ra ngoài để DỊCH CHUYỂN TỨC THÌ!", 20, 28);

        const quick = [
            { act: "HEAL", label: "HỒI FULL HP", col: "#33FF66", w: 105 },
            { act: "GOD", label: this.adminGod ? "BẤT TỬ: BẬT" : "BẤT TỬ: TẮT", col: this.adminGod ? "#FFFF00" : "#AAAAAA", w: 115 },
            { act: "GOLD", label: "+100 VÀNG", col: "#FFCC00", w: 95 },
            { act: "WIN_BATTLE", label: "THẮNG TRẬN", col: "#FF66AA", w: 105 },
            { act: "CLOSE", label: "ĐÓNG [X]", col: "#FF4444", w: 85 }
        ];
        let qx = 20;
        quick.forEach((q) => {
            this.adminBtns.push({ act: q.act, x: qx, y: 36, w: q.w, h: 24 });
            ctx.strokeStyle = q.col; ctx.strokeRect(qx, 36, q.w, 24);
            ctx.fillStyle = q.col; ctx.font = "bold 12px Courier New"; ctx.fillText(q.label, qx + 7, 52);
            qx += q.w + 8;
        });

        const labels = ["0:Hoa", "1:Lumos", "2:Đố1", "3:Ma", "4:Vườn", "5:NhàMẹ", "6:Tofiel", "7:Bonez", "8:Đố2", "9:Papyro", "10:Thác", "11:Undy", "12:Lab", "13:Metta", "14:Sảnh", "15:Asgor"];
        labels.forEach((lb, rIdx) => {
            const row = Math.floor(rIdx / 8), col = rIdx % 8;
            const bx = 20 + col * 95, by = 68 + row * 38;
            this.adminBtns.push({ act: "ROOM", room: rIdx, x: bx, y: by, w: 90, h: 32 });
            const active = this.mode === "OVERWORLD" && this.room === rIdx;
            ctx.strokeStyle = active ? "#FFFF00" : "#70F0FF"; ctx.strokeRect(bx, by, 90, 32);
            ctx.fillStyle = active ? "#FFFF00" : "#FFFFFF"; ctx.font = "bold 12px Courier New"; ctx.fillText(lb, bx + 6, by + 20);
        });
    }

    drawTitle(ctx) {
        ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600); ctx.textAlign = "center";
        this.world.drawGlow(ctx, 400, 95, 180, "rgba(60, 200, 255, 0.2)");
        ctx.fillStyle = "#70F0FF"; ctx.font = "bold 56px Courier New"; ctx.fillText("UNDERCAVE", 400, 105);
        ctx.fillStyle = "#AAAAAA"; ctx.font = "bold 15px Courier New"; ctx.fillText("TRỌN BỘ 3 CHƯƠNG: HANG CỔ -> TUYẾT TRẮNG -> THÁC NƯỚC -> NGAI VÀNG", 400, 140);

        this.buttonsUI = [
            { action: "SOLO", x: 205, y: 175, w: 390, h: 46, label: "1 NGƯỜI CHƠI (SOLO - 20 HP)", color: "#FFFF00" },
            { action: "LOCAL2", x: 205, y: 235, w: 122, h: 46, label: "2P (10HP)", color: "#33CCFF" },
            { action: "LOCAL3", x: 339, y: 235, w: 122, h: 46, label: "3P (6HP)", color: "#33FF66" },
            { action: "LOCAL4", x: 473, y: 235, w: 122, h: 46, label: "4P (5HP)", color: "#FF88CC" },
            { action: "ONLINE_MENU", x: 205, y: 305, w: 390, h: 54, label: "CHƠI ONLINE CÙNG BẠN BÈ", color: "#FFA500" }
        ];
        this.buttonsUI.forEach((b) => {
            ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.strokeRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = b.color; ctx.font = "bold 16px Courier New"; ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
        });
        ctx.fillStyle = "#888888"; ctx.font = "bold 13px Courier New";
        ctx.fillText("Chơi chung 1 máy: P1(WASD) | P2(Mũi tên) | P3(IJKL) | P4(TFGH)", 400, 415);
        ctx.fillText("Chơi Mobile (iPhone/Android): Bấm nút [⚙ Cài đặt] ở góc trên bên phải!", 400, 442);
        ctx.fillText("Admin Test Game: Nhấn [Ctrl + Alt + [] bất kỳ lúc nào!", 400, 468);
        ctx.fillStyle = "#FFFFFF"; ctx.fillText(">> Bấm CHUỘT / CHẠM vào nút để chọn chế độ <<", 400, 520);
        ctx.textAlign = "left";
    }

    drawOnlineMenu(ctx) {
        ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600); ctx.textAlign = "center";
        ctx.fillStyle = "#FFA500"; ctx.font = "bold 34px Courier New"; ctx.fillText("PHÒNG CHƠI ONLINE (60 FPS)", 400, 100);
        this.buttonsUI = [];
        if (this.net.role === "none") {
            this.buttonsUI.push({ action: "HOST_ROOM", x: 220, y: 170, w: 360, h: 56, label: "TẠO PHÒNG MỚI (LÀM CHỦ PHÒNG)", color: "#33FF66" });
            this.buttonsUI.push({ action: "OPEN_JOIN", x: 220, y: 250, w: 360, h: 56, label: "VÀO PHÒNG BẰNG MÃ (JOIN)", color: "#33CCFF" });
            this.buttonsUI.push({ action: "BACK_TITLE", x: 290, y: 450, w: 220, h: 44, label: "QUAY LẠI", color: "#AAAAAA" });
        } else if (this.net.role === "host") {
            ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 20px Courier New"; ctx.fillText("MÃ PHÒNG CỦA BẠN:", 400, 175);
            ctx.fillStyle = "#FFFF00"; ctx.font = "bold 54px Courier New"; ctx.fillText(this.net.roomCode, 400, 238);
            const count = this.net.conns.length + 1;
            ctx.fillStyle = "#70F0FF"; ctx.font = "bold 18px Courier New";
            ctx.fillText(`Số người: ${count}/4   (Máu mỗi người: ${Math.max(1, Math.floor(20 / count))} HP)`, 400, 295);
            this.buttonsUI.push({ action: "START_ONLINE", x: 240, y: 365, w: 320, h: 56, label: "BẮT ĐẦU GAME!", color: "#FFFF00" });
            this.buttonsUI.push({ action: "BACK_TITLE", x: 290, y: 450, w: 220, h: 44, label: "HỦY PHÒNG", color: "#FF5555" });
        } else {
            ctx.fillStyle = "#33CCFF"; ctx.font = "bold 24px Courier New"; ctx.fillText(`ĐANG Ở TRONG PHÒNG: ${this.net.roomCode}`, 400, 220);
            this.buttonsUI.push({ action: "BACK_TITLE", x: 290, y: 450, w: 220, h: 44, label: "THOÁT PHÒNG", color: "#FF5555" });
        }
        ctx.fillStyle = "#CCCCCC"; ctx.font = "bold 16px Courier New"; ctx.fillText(this.net.status, 400, 335);
        this.buttonsUI.forEach((b) => {
            ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.strokeRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = b.color; ctx.font = "bold 18px Courier New"; ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
        });
        ctx.textAlign = "left";
    }

    drawOnlineJoin(ctx) {
        ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600); ctx.textAlign = "center";
        ctx.fillStyle = "#33CCFF"; ctx.font = "bold 28px Courier New"; ctx.fillText("CHẠM VÀO Ô ĐỂ NHẬP MÃ (4 SỐ)", 400, 140);
        const cur = Math.floor(this.tick / 20) % 2 === 0 ? "_" : "";
        ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 3; ctx.strokeRect(290, 175, 220, 70);
        ctx.fillStyle = "#FFFF00"; ctx.font = "bold 46px Courier New"; ctx.fillText(this.joinCodeInput + cur, 400, 226);
        this.buttonsUI = [
            { action: "CONNECT_JOIN", x: 260, y: 315, w: 280, h: 50, label: "KẾT NỐI NGAY", color: "#33FF66" },
            { action: "ONLINE_MENU", x: 290, y: 420, w: 220, h: 44, label: "QUAY LẠI", color: "#AAAAAA" }
        ];
        if (this.net.status) { ctx.fillStyle = "#70F0FF"; ctx.font = "bold 16px Courier New"; ctx.fillText(this.net.status, 400, 285); }
        this.buttonsUI.forEach((b) => {
            ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.strokeRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = b.color; ctx.font = "bold 18px Courier New"; ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
        });
        ctx.textAlign = "left";
    }

    draw() {
        const ctx = this.ctx;
        ctx.save();
        if (this.shakeTimer > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        ctx.textAlign = "left";
        if (this.mode !== "TITLE" && this.mode !== "ONLINE_MENU" && this.mode !== "ONLINE_JOIN") this.buttonsUI = [];

        if (this.mode === "TITLE") this.drawTitle(ctx);
        else if (this.mode === "ONLINE_MENU") this.drawOnlineMenu(ctx);
        else if (this.mode === "ONLINE_JOIN") this.drawOnlineJoin(ctx);
        else if (this.mode === "INTRO") {
            ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600);
            this.world.drawIntroArt(ctx, this.introIdx);
            ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 19px Courier New";
            this.introSlides[this.introIdx].slice(0, this.introChar).split("\n").forEach((l, i) => ctx.fillText(l, 75, 370 + i * 34));
            ctx.fillStyle = "#777777"; ctx.font = "bold 14px Courier New"; ctx.fillText("[Z / Enter: Tiếp]   [X / Esc: Bỏ qua]", 245, 555);
        } else if (this.mode === "NAME" || this.mode === "NAME_CONFIRM") {
            ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600); ctx.textAlign = "center";
            ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 26px Courier New"; ctx.fillText("ĐẶT TÊN CHO NHÂN VẬT CHÍNH", 400, 150);
            if (this.mode === "NAME") {
                const cur = Math.floor(this.tick / 20) % 2 === 0 ? "_" : "";
                ctx.fillStyle = "#FFFF00"; ctx.font = "bold 40px Courier New"; ctx.fillText(this.nameInput + cur, 400, 260);
                ctx.fillStyle = "#888888"; ctx.font = "bold 16px Courier New"; ctx.fillText("Gõ tên (hoặc chạm vào chữ trên điện thoại) rồi bấm Z/Enter", 400, 350);
            } else {
                ctx.fillStyle = "#FFFF00"; ctx.font = "bold 40px Courier New"; ctx.fillText(this.nameInput, 400, 235);
                ctx.fillStyle = "#AAAAAA"; ctx.font = "bold 18px Courier New"; ctx.fillText(this.nameComment, 400, 295);
                ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 22px Courier New"; ctx.fillText("Cái tên này có đúng không?", 400, 355);
                ctx.fillStyle = this.nameConfirmIdx === 0 ? "#FFFF00" : "#FFFFFF"; ctx.fillText("CÓ", 310, 420);
                ctx.fillStyle = this.nameConfirmIdx === 1 ? "#FFFF00" : "#FFFFFF"; ctx.fillText("KHÔNG", 490, 420);
            }
            ctx.textAlign = "left";
        } else if (this.mode === "OVERWORLD") {
            this.world.drawOverworld(ctx);
            if (this.menuOpen) {
                ctx.fillStyle = "#000000"; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 3;
                ctx.fillRect(25, 50, 220, 120); ctx.strokeRect(25, 50, 220, 120);
                ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 15px Courier New";
                ctx.fillText(`${this.players[0].name} (${this.numPlayers}P) LV${this.lv}`, 38, 76);
                ctx.fillText(`HP1: ${this.players[0].hp}/${this.players[0].maxHp} | ${this.gold}G`, 38, 100);
                ctx.fillStyle = this.menuTab === 0 ? "#FFFF00" : "#FFFFFF"; ctx.fillText("CHỈ SỐ", 62, 128);
                ctx.fillStyle = this.menuTab === 1 ? "#FFFF00" : "#FFFFFF"; ctx.fillText(`TÚI ĐỒ (${this.items.length})`, 62, 152);
                this.drawHeart(ctx, 44, this.menuTab === 0 ? 123 : 147);
                if (this.subMode === "ITEMS") {
                    ctx.fillStyle = "#000000"; ctx.fillRect(260, 50, 300, 150); ctx.strokeRect(260, 50, 300, 150);
                    this.items.forEach((it, i) => {
                        ctx.fillStyle = i === this.itemIdx ? "#FFFF00" : "#FFFFFF";
                        ctx.fillText(`${it.name} (+${it.heal >= 99 ? "FULL" : it.heal})`, 292, 82 + i * 28);
                        if (i === this.itemIdx) this.drawHeart(ctx, 274, 77 + i * 28);
                    });
                }
            }
            if (this.dialogQueue.length > 0) {
                ctx.fillStyle = "#000000"; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 4;
                ctx.fillRect(40, 430, 720, 140); ctx.strokeRect(40, 430, 720, 140);
                const cur = this.dialogQueue[this.dialogIdx];
                ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 19px Courier New";
                cur.text.slice(0, this.dialogChar).split("\n").forEach((line, i) => ctx.fillText(line, 64, 468 + i * 28));
                ctx.fillStyle = "#888888"; ctx.font = "bold 14px Courier New"; ctx.fillText("[Z / Enter / Space]", 575, 554);
            }
        } else if (this.mode === "BATTLE") {
            if (this.battle.state === "TRANSITION" && this.battle.transitionTimer > 28) this.world.drawOverworld(ctx);
            this.battle.draw(ctx);
        } else if (this.mode === "GAME_OVER") {
            ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600); ctx.textAlign = "center";
            ctx.fillStyle = "#FF0000"; ctx.font = "bold 44px Courier New"; ctx.fillText("GAME OVER", 400, 240);
            ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 20px Courier New"; ctx.fillText("Cả đội đã gục ngã... Nhưng QUYẾT TÂM vẫn còn!", 400, 305);
            ctx.fillStyle = "#FFFF00"; ctx.fillText("Nhấn [Z / Enter / R] để hồi sinh", 400, 370); ctx.textAlign = "left";
        } else if (this.mode === "CHAPTER_END") {
            ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600); ctx.textAlign = "center";
            this.world.drawGlow(ctx, 400, 250, 200, "rgba(255,220,80,0.2)");
            ctx.fillStyle = "#FFD700"; ctx.font = "bold 30px Courier New"; ctx.fillText("CHÚC MỪNG! HOÀN THÀNH TOÀN BỘ UNDERCAVE!", 400, 185);
            ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 19px Courier New";
            const route = this.exp === 0 ? "Kết thúc Thật: Nhân Hậu (TRUE PACIFIST)" : `Kết thúc Trung Lập / Chiến Đấu (LV ${this.lv})`;
            ctx.fillText(`Chế độ: ${this.numPlayers} Người chơi  |  ${route}`, 400, 255);
            ctx.fillText(`Vàng: ${this.gold} G  |  EXP: ${this.exp}`, 400, 295);
            ctx.fillStyle = "#70F0FF"; ctx.fillText("Cảm ơn bạn đã phiêu lưu qua cả 3 Chương!", 400, 365);
            ctx.fillStyle = "#888888"; ctx.font = "bold 16px Courier New"; ctx.fillText("Nhấn [R] hoặc chạm [Z] để quay lại Màn hình chính", 400, 435); ctx.textAlign = "left";
        }

        if (this.fadeAlpha > 0) { ctx.fillStyle = `rgba(0, 0, 0, ${this.fadeAlpha})`; ctx.fillRect(0, 0, 800, 600); }
        if (this.adminMode) this.drawAdminPanel(ctx);
        ctx.restore();
    }
}