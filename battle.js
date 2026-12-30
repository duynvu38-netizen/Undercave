class NetworkManager {
    constructor(game) {
        this.game = game;
        this.peer = null;
        this.role = "none";
        this.roomCode = "";
        this.status = "";
        this.conns = [];
        this.hostConn = null;
        this.remoteInputs = {};
        this.myPlayerIndex = 0;
        this.syncTick = 0;
    }

    loadPeerJS(callback) {
        if (typeof Peer !== "undefined") { callback(true); return; }
        this.status = "Đang tải kết nối Online...";
        const s = document.createElement("script");
        s.src = "https://unpkg.com/peerjs/dist/peerjs.min.js";
        s.onload = () => callback(true);
        s.onerror = () => { this.status = "Lỗi: Cần mạng Internet để chơi Online!"; callback(false); };
        document.head.appendChild(s);
    }

    disconnect() {
        try {
            if (this.hostConn) this.hostConn.close();
            this.conns.forEach((c) => c.conn.close());
            if (this.peer) this.peer.destroy();
        } catch (e) {}
        this.peer = null; this.role = "none"; this.conns = [];
        this.hostConn = null; this.remoteInputs = {};
        this.roomCode = ""; this.status = ""; this.myPlayerIndex = 0;
    }

    hostRoom() {
        this.disconnect();
        this.role = "host";
        this.roomCode = String(Math.floor(1000 + Math.random() * 9000));
        this.loadPeerJS((ok) => {
            if (!ok) { this.role = "none"; return; }
            this.status = "Đang mở phòng Online...";
            this.peer = new Peer("undercave-room-" + this.roomCode);

            this.peer.on("open", () => { this.status = "Phòng đã mở! Gửi mã 4 số trên cho bạn bè."; });
            this.peer.on("connection", (conn) => {
                if (this.conns.length >= 3) {
                    conn.on("open", () => { conn.send({ type: "full" }); setTimeout(() => conn.close(), 200); });
                    return;
                }
                const entry = { conn, pIdx: this.conns.length + 1 };
                this.conns.push(entry);
                this.remoteInputs[entry.pIdx] = { left: false, right: false, up: false, down: false };

                conn.on("open", () => {
                    conn.send({ type: "welcome", pIdx: entry.pIdx, total: this.conns.length + 1 });
                    this.status = `Có ${this.conns.length + 1} người trong phòng!`;
                });
                conn.on("data", (msg) => {
                    if (!msg) return;
                    if (msg.type === "input") this.remoteInputs[entry.pIdx] = msg.keys;
                    else if (msg.type === "action") this.game.handleKeyDown(msg.key, msg.code, true, entry.pIdx);
                });
                conn.on("close", () => {
                    this.conns = this.conns.filter((c) => c.conn !== conn);
                    delete this.remoteInputs[entry.pIdx];
                    if (this.game.mode === "ONLINE_MENU") {
                        this.conns.forEach((c, i) => {
                            c.pIdx = i + 1;
                            if (c.conn.open) c.conn.send({ type: "welcome", pIdx: c.pIdx, total: this.conns.length + 1 });
                        });
                    }
                    this.status = `Còn ${this.conns.length + 1} người trong phòng.`;
                });
            });
            this.peer.on("error", () => { this.status = "Lỗi mạng hoặc trùng mã, bấm Tạo lại!"; });
        });
    }

    joinRoom(code) {
        this.disconnect();
        this.role = "guest";
        this.roomCode = code;
        this.loadPeerJS((ok) => {
            if (!ok) { this.role = "none"; return; }
            this.status = "Đang tìm phòng " + code + "...";
            this.peer = new Peer();
            this.peer.on("open", () => {
                const conn = this.peer.connect("undercave-room-" + code);
                this.hostConn = conn;
                conn.on("open", () => { this.status = "Đã vào phòng! Chờ Chủ phòng bắt đầu..."; });
                conn.on("data", (msg) => {
                    if (!msg) return;
                    if (msg.type === "full") { this.status = "Phòng đã đầy!"; this.disconnect(); }
                    else if (msg.type === "welcome") { this.myPlayerIndex = msg.pIdx; this.status = `Bạn là P${msg.pIdx + 1}! Chờ Chủ phòng bắt đầu...`; }
                    else if (msg.type === "state") this.game.applyRemoteState(msg.data);
                });
                conn.on("close", () => { this.status = "Chủ phòng đã thoát."; this.game.mode = "TITLE"; this.role = "none"; });
            });
            this.peer.on("error", () => { this.status = "Không tìm thấy phòng " + code + "!"; });
        });
    }

    sendGuestAction(key, code) {
        if (this.role === "guest" && this.hostConn && this.hostConn.open) {
            this.hostConn.send({ type: "action", key, code });
        }
    }

    sendGuestInput(codes) {
        if (this.role === "guest" && this.hostConn && this.hostConn.open) {
            const keys = {
                left: !!(codes["ArrowLeft"] || codes["KeyA"]),
                right: !!(codes["ArrowRight"] || codes["KeyD"]),
                up: !!(codes["ArrowUp"] || codes["KeyW"]),
                down: !!(codes["ArrowDown"] || codes["KeyS"])
            };
            this.hostConn.send({ type: "input", keys });
        }
    }

    tickUpdate(codes) {
        this.syncTick += 1;
        if (this.role === "host" && this.conns.length > 0) {
            const data = this.game.serializeState();
            this.conns.forEach((c) => { if (c.conn.open) c.conn.send({ type: "state", data }); });
        } else if (this.role === "guest" && this.syncTick % 2 === 0) {
            this.sendGuestInput(codes);
        }
    }
}

class BattleSystem {
    constructor(game) {
        this.game = game;
        this.active = false;
        this.type = "bat";
        this.tick = 0;

        this.menuBox = { x: 80, y: 265, w: 640, h: 145 };
        this.battleBox = { x: 260, y: 235, w: 280, h: 175 };
        this.buttons = ["FIGHT", "ACT", "ITEM", "MERCY"];
        this.menuIdx = 0;
        this.subIdx = 0;
        this.state = "MENU";
        this.transitionTimer = 0;

        this.speechText = "";
        this.speechDisplayed = 0;
        this.speechSpeaker = "narrator";
        this.speechCallback = null;
        this.msgText = "";
        this.msgNext = "ENEMY_TURN";

        this.enemyName = "";
        this.enemyHp = 60;
        this.enemyMaxHp = 60;
        this.canSpare = false;
        this.actProgress = 0;
        this.mercyCount = 0;
        this.blooHat = false;

        this.barX = 100;
        this.barSpeed = 8;
        this.turnTimer = 0;
        this.bullets = [];
        this.shots = []; // Đạn Tim Vàng của người chơi (Boss Metta)
        this.slashAnim = 0;
        this.dmgPopup = { text: "", timer: 0, y: 120 };

        this.lumosStep = 0;
        this.lumosMood = "cute";
        this.lumosX = 400;
        this.tofielX = 900;
        this.fireballX = -100;
        this.rescuePhase = 0;
    }

    start(type) {
        this.active = true; this.type = type; this.tick = 0;
        this.menuIdx = 0; this.subIdx = 0; this.bullets = []; this.shots = [];
        this.canSpare = false; this.actProgress = 0; this.mercyCount = 0; this.blooHat = false;
        this.slashAnim = 0; this.dmgPopup = { text: "", timer: 0, y: 120 };

        this.game.players.forEach((p) => {
            p.invincible = 0; p.heartX = p.x; p.heartY = p.y - 10;
            p.vy = 0; p.grounded = false; p.shieldDir = "up";
        });

        this.state = "TRANSITION";
        this.transitionTimer = 46;
        this.game.sfx("encounter");

        if (type === "lumos") {
            this.enemyName = "Lumos"; this.enemyHp = 999; this.enemyMaxHp = 999;
            this.lumosStep = 0; this.lumosMood = "cute"; this.lumosX = 400; this.tofielX = 900; this.fireballX = -100; this.rescuePhase = 0;
        } else if (type === "bloo") {
            this.enemyName = "Con Ma Bloo"; this.enemyHp = 80; this.enemyMaxHp = 80;
            this.msgText = "* Con Ma Buồn bã chắn ngang lối đi...";
        } else if (type === "bat") {
            this.enemyName = "Dơi Pha Lê"; this.enemyHp = 65; this.enemyMaxHp = 65;
            this.msgText = "* Dơi Pha Lê bay lượn lờ trước mặt!";
        } else if (type === "tofiel") {
            this.enemyName = "Mẹ Tofiel"; this.enemyHp = 180; this.enemyMaxHp = 180;
            this.msgText = "* Mẹ Tofiel chặn trước cánh cổng tầng hầm!";
        } else if (type === "snowling") {
            this.enemyName = "Lính Tuyết"; this.enemyHp = 75; this.enemyMaxHp = 75;
            this.msgText = "* Lính Tuyết nặn một quả cầu tuyết khổng lồ!";
        } else if (type === "papyro") {
            this.enemyName = "Papyro Vĩ Đại"; this.enemyHp = 220; this.enemyMaxHp = 220;
            this.msgText = "* NYEH HEH HEH! Papyro Vĩ Đại xuất trận!\n* (Tim XANH DƯƠNG: Nhấn Lên để NHẢY né xương!)";
        } else if (type === "undy") {
            this.enemyName = "Hiệp Sĩ Undy"; this.enemyHp = 260; this.enemyMaxHp = 260;
            this.msgText = "* Hiệp Sĩ Undy vung ngọn giáo!\n* (Tim XANH LÁ: Bấm hướng để xoay Khiên đỡ giáo!)";
        } else if (type === "metta") {
            this.enemyName = "Robot Metta"; this.enemyHp = 240; this.enemyMaxHp = 240;
            this.msgText = "* Ánh đèn sân khấu bật sáng! Ngôi Sao METTA!\n* (Tim VÀNG: Nhấn Z/Space để BẮN phá bom!)";
        } else if (type === "asgor") {
            this.enemyName = "Vua Asgor"; this.enemyHp = 350; this.enemyMaxHp = 350;
            this.msgText = "* Vua Asgor cầm Đinh Ba Đỏ đứng giữa vườn hoa vàng.\n* Một trận chiến định mệnh không thể tránh khỏi...";
        }
    }

    startSpeech(text, speaker, callback) {
        this.state = "ENEMY_SPEAK";
        this.speechText = text;
        this.speechDisplayed = 0;
        this.speechSpeaker = speaker;
        this.speechCallback = callback;
    }

    handleKeyDown(code, playerIdx = 0) {
        if (!this.active) return;
        const confirm = code === "KeyZ" || code === "Enter" || code === "Space";
        const cancel = code === "KeyX" || code === "ShiftLeft" || code === "ShiftRight" || code === "Escape";
        const left = code === "ArrowLeft" || code === "KeyA";
        const right = code === "ArrowRight" || code === "KeyD";
        const up = code === "ArrowUp" || code === "KeyW";
        const down = code === "ArrowDown" || code === "KeyS";

        // Khi đang đấu Metta (Tim Vàng), bấm Z/Space để BẮN đạn lên trên!
        if (this.state === "ENEMY_TURN" && this.type === "metta" && confirm) {
            const p = this.game.players[playerIdx] || this.game.players[0];
            if (p && p.alive) {
                this.shots.push({ x: p.heartX, y: p.heartY - 10, vy: -7 });
                this.game.sfx("select");
            }
            return;
        }

        if (this.state === "ENEMY_SPEAK") {
            if (confirm) {
                if (this.speechDisplayed < this.speechText.length) this.speechDisplayed = this.speechText.length;
                else if (this.speechCallback) { this.game.sfx("select"); this.speechCallback(); }
            }
            return;
        }

        if (this.state === "MENU") {
            if (left) { this.menuIdx = (this.menuIdx + 3) % 4; this.game.sfx("move"); }
            else if (right) { this.menuIdx = (this.menuIdx + 1) % 4; this.game.sfx("move"); }
            else if (confirm) {
                this.game.sfx("select");
                const btn = this.buttons[this.menuIdx];
                if (btn === "FIGHT") { this.state = "ATTACK_BAR"; this.barX = this.menuBox.x + 20; }
                else if (btn === "ACT") { this.state = "ACT_MENU"; this.subIdx = 0; }
                else if (btn === "ITEM") {
                    if (this.game.items.length === 0) { this.msgText = "* Túi đồ đang trống!"; this.msgNext = "MENU"; this.state = "MESSAGE"; }
                    else { this.state = "ITEM_MENU"; this.subIdx = 0; }
                } else if (btn === "MERCY") {
                    if (this.type === "tofiel") {
                        this.mercyCount += 1;
                        if (this.mercyCount === 1) this.startSpeech("...\nĐừng nhìn mẹ bằng ánh mắt đó.\nHãy chiến đấu hoặc quay về đi!", "tofiel", () => this.startEnemyTurn());
                        else if (this.mercyCount === 2) this.startSpeech("Sao con cứ đứng yên tha thứ mãi vậy...\nNgoài kia lạnh lẽo lắm!", "tofiel", () => this.startEnemyTurn());
                        else if (this.mercyCount === 3) this.startSpeech("...\nMẹ chỉ muốn bảo vệ con thôi mà...", "tofiel", () => this.startEnemyTurn());
                        else {
                            this.game.sfx("heal");
                            this.startSpeech("...Được rồi. Mẹ thua sự kiên quyết của con.\nHãy tự chăm sóc bản thân nhé!", "tofiel", () => {
                                this.active = false; this.game.onBattleEnd("tofiel", "spare");
                            });
                        }
                        return;
                    }
                    if (this.canSpare) {
                        this.game.sfx("heal"); this.game.gold += 30;
                        this.msgText = "* BẠN THẮNG! Nhận 0 EXP và 30 VÀNG.";
                        this.msgNext = "EXIT_SPARE"; this.state = "MESSAGE";
                    } else {
                        this.msgText = `* ${this.enemyName} vẫn chưa muốn dừng lại.`;
                        this.msgNext = "ENEMY_TURN"; this.state = "MESSAGE";
                    }
                }
            }
        } else if (this.state === "ACT_MENU") {
            const acts = this.getActOptions();
            if (up) { this.subIdx = (this.subIdx - 1 + acts.length) % acts.length; this.game.sfx("move"); }
            else if (down) { this.subIdx = (this.subIdx + 1) % acts.length; this.game.sfx("move"); }
            else if (cancel) { this.state = "MENU"; this.game.sfx("cancel"); }
            else if (confirm) { this.game.sfx("select"); this.executeAct(this.subIdx); }
        } else if (this.state === "ITEM_MENU") {
            const len = this.game.items.length;
            if (up) { this.subIdx = (this.subIdx - 1 + len) % len; this.game.sfx("move"); }
            else if (down) { this.subIdx = (this.subIdx + 1) % len; this.game.sfx("move"); }
            else if (cancel) { this.state = "MENU"; this.game.sfx("cancel"); }
            else if (confirm) {
                const item = this.game.items.splice(this.subIdx, 1)[0];
                this.game.healParty(item.heal, item.revive);
                this.game.sfx("heal");
                this.msgText = `* Cả nhóm cùng ăn [${item.name}]!\n* Hồi phục HP cho mọi người!`;
                this.msgNext = "ENEMY_TURN"; this.state = "MESSAGE";
            }
        } else if (this.state === "ATTACK_BAR") {
            if (confirm) {
                const cx = this.menuBox.x + this.menuBox.w / 2;
                const dist = Math.abs(this.barX - cx);
                const dmg = Math.max(14, Math.floor(62 * (1 - dist / (this.menuBox.w / 2))));
                this.game.sfx("slash"); this.game.shakeTimer = 11;
                this.slashAnim = 18;
                this.dmgPopup = { text: `-${dmg}`, timer: 38, y: 115 };

                if (this.type === "bloo") {
                    this.enemyHp = Math.max(1, this.enemyHp - 15);
                    this.dmgPopup.text = "-15";
                    this.msgText = "* Đòn chém xuyên qua không khí!\n* Bloo: \"Ta là ma nên tự trừ 15 HP cho bạn vui nhé...\"";
                    this.msgNext = "ENEMY_TURN"; this.state = "MESSAGE"; return;
                }
                this.enemyHp = Math.max(0, this.enemyHp - dmg);
                if (this.enemyHp === 0) {
                    const expGain = (this.type === "asgor" || this.type === "metta" || this.type === "undy") ? 60 : 20;
                    this.game.addExp(expGain); this.game.gold += 35;
                    this.msgText = `* CHÉM! Gây ${dmg} sát thương!\n* BẠN THẮNG! Nhận ${expGain} EXP & 35 VÀNG.`;
                    this.msgNext = "EXIT_KILL"; this.state = "MESSAGE";
                } else {
                    if (this.type === "asgor" && this.enemyHp <= 120 && !this.canSpare) {
                        this.canSpare = true;
                        this.msgText = `* CHÉM! Gây ${dmg} sát thương! Vua Asgor đã kiệt sức!\n* Tên Vua Asgor đã chuyển VÀNG! (Có thể dùng MERCY!)`;
                    } else {
                        this.msgText = `* CHÉM! Bạn gây ${dmg} sát thương!`;
                    }
                    this.msgNext = "ENEMY_TURN"; this.state = "MESSAGE";
                }
            }
        } else if (this.state === "MESSAGE") {
            if (confirm) {
                this.game.sfx("select");
                if (this.msgNext === "ENEMY_TURN") this.startEnemyTurn();
                else if (this.msgNext === "EXIT_SPARE" || this.msgNext === "EXIT_KILL") {
                    this.active = false;
                    this.game.onBattleEnd(this.type, this.msgNext === "EXIT_KILL" ? "kill" : "spare");
                } else this.state = this.msgNext;
            }
        }
    }

    getActOptions() {
        if (this.type === "bloo") return ["* Kiểm tra", "* Cổ vũ", "* Kể chuyện cười"];
        if (this.type === "bat") return ["* Kiểm tra", "* Ngân nga", "* Khen đôi cánh"];
        if (this.type === "tofiel") return ["* Kiểm tra", "* Nói chuyện"];
        if (this.type === "papyro") return ["* Kiểm tra", "* Khen món Mì Ý", "* Tán tỉnh (Flirt)"];
        if (this.type === "undy") return ["* Kiểm tra", "* Thách đấu danh dự", "* Thuyết phục hòa bình"];
        if (this.type === "metta") return ["* Kiểm tra", "* Tạo dáng (Pose)", "* Khen vũ đạo"];
        if (this.type === "asgor") return ["* Kiểm tra", "* Nói chuyện", "* Nhắc về Mẹ Tofiel"];
        return ["* Kiểm tra", "* Đắp người tuyết", "* Khen khăn quàng"];
    }

    executeAct(idx) {
        if (this.type === "bloo") {
            if (idx === 0) this.msgText = "* CON MA BLOO - ATK 3 DEF 0\n* Không thể bị giết bằng vũ lực.";
            else if (idx === 1) { this.actProgress += 1; this.msgText = "* Bạn vỗ tay cổ vũ Bloo!"; }
            else { this.actProgress += 1; this.blooHat = true; this.msgText = "* Bloo tự đội một chiếc Mũ Lịch Lãm bằng nước mắt!"; }
        } else if (this.type === "bat") {
            if (idx === 0) this.msgText = "* DƠI PHA LÊ - ATK 3 DEF 1";
            else if (idx === 1) { this.actProgress += 1; this.msgText = "* Bạn ngân nga giai điệu nhẹ nhàng."; }
            else { this.actProgress += 1; this.msgText = "* Bạn khen đôi cánh lấp lánh của nó."; }
        } else if (this.type === "tofiel") {
            if (idx === 0) this.msgText = "* MẸ TOFIEL - ATK 4 DEF 2";
            else this.msgText = "* Mẹ nhìn bạn đầy lo âu... (Thử chọn MERCY nhiều lần!)";
        } else if (this.type === "papyro") {
            if (idx === 0) this.msgText = "* PAPYRO VĨ ĐẠI - ATK 4 DEF 2";
            else if (idx === 1) { this.actProgress += 1; this.msgText = "* Bạn khen món Mì Ý ngon tuyệt! Papyro phấn khích ra mặt!"; }
            else { this.actProgress += 1; this.msgText = "* Papyro đỏ mặt: 'TA LÀ NGƯỜI NỔI TIẾNG ĐẤY!'"; }
        } else if (this.type === "undy") {
            if (idx === 0) this.msgText = "* HIỆP SĨ UNDY - ATK 5 DEF 3";
            else if (idx === 1) { this.actProgress += 1; this.msgText = "* Undy: 'KHÁ LẮM NHÓC!'"; }
            else { this.actProgress += 1; this.msgText = "* Bạn kể về sự nhân hậu của Mẹ Tofiel và Papyro!"; }
        } else if (this.type === "metta") {
            if (idx === 0) this.msgText = "* ROBOT METTA - ATK 5 DEF 2\n* Điểm Rating tăng vọt khi bạn tạo dáng đẹp!";
            else if (idx === 1) { this.actProgress += 1; this.msgText = "* Cả nhóm tạo dáng siêu ngầu! Khán giả hò reo (+5000 Rating)!"; }
            else { this.actProgress += 1; this.msgText = "* Metta xoay người lấp lánh trên sân khấu!"; }
        } else if (this.type === "asgor") {
            if (idx === 0) this.msgText = "* VUA ASGOR - ATK 6 DEF 3\n* Ngài ấy không thực sự muốn chiến đấu.";
            else if (idx === 1) { this.actProgress += 1; this.msgText = "* Bạn nói bạn chỉ muốn mọi người được tự do... Asgor khẽ thở dài."; }
            else { this.actProgress += 1; this.msgText = "* Bạn nhắc tới chiếc Bánh Bơ Đường của Mẹ Tofiel!\n* Đôi mắt Vua Asgor rưng rưng xúc động..."; }
        } else {
            if (idx === 0) this.msgText = "* LÍNH TUYẾT - ATK 3 DEF 1";
            else if (idx === 1) { this.actProgress += 1; this.msgText = "* Cả nhóm nặn chú người tuyết tí hon tặng nó!"; }
            else { this.actProgress += 1; this.msgText = "* Bạn khen chiếc khăn quàng cổ của nó."; }
        }
        if (this.type !== "tofiel" && this.actProgress >= 2) {
            this.canSpare = true;
            this.msgText += `\n* Tên ${this.enemyName} đã chuyển VÀNG! (Dùng MERCY)`;
        }
        this.msgNext = "ENEMY_TURN";
        this.state = "MESSAGE";
    }

    startEnemyTurn() {
        this.state = "ENEMY_TURN";
        this.bullets = [];
        this.shots = [];

        if (this.type === "papyro") {
            const box = this.battleBox;
            this.game.players.forEach((p, i) => {
                p.heartX = box.x + box.w / 2 + (i - (this.game.players.length - 1) / 2) * 26;
                p.heartY = box.y + box.h - 14;
                p.vy = 0; p.grounded = true;
            });
            this.turnTimer = 250;
        } else if (this.type === "undy") {
            const box = this.battleBox, n = this.game.players.length;
            this.game.players.forEach((p, i) => {
                p.heartX = box.x + box.w / 2 + (i - (n - 1) / 2) * 44;
                p.heartY = box.y + box.h / 2;
                p.shieldDir = "up";
            });
            this.turnTimer = 250;
        } else if (this.type === "lumos") {
            if (this.lumosStep === 0 || this.lumosStep === 1) {
                this.turnTimer = 200;
                for (let i = 0; i < 5; i++) {
                    this.bullets.push({ x: 295 + i * 52, y: 190 - (i % 2) * 18, vx: 0, vy: this.lumosStep === 0 ? 1.5 : 2.3, r: 6, kind: "lumos_spark" });
                }
            } else {
                this.turnTimer = 999;
                const cx = this.battleBox.x + this.battleBox.w / 2, cy = this.battleBox.y + this.battleBox.h / 2;
                for (let i = 0; i < 16; i++) {
                    const ang = (i / 16) * Math.PI * 2;
                    this.bullets.push({ x: cx + Math.cos(ang) * 155, y: cy + Math.sin(ang) * 155, ang, dist: 155, r: 7, kind: "ring" });
                }
            }
        } else {
            this.turnTimer = 240;
        }
    }

    update() {
        if (!this.active) return;
        this.tick += 1;
        if (this.slashAnim > 0) this.slashAnim -= 1;
        if (this.dmgPopup.timer > 0) { this.dmgPopup.timer -= 1; this.dmgPopup.y -= 0.7; }
        this.game.players.forEach((p) => { if (p.invincible > 0) p.invincible -= 1; });

        if (this.state === "TRANSITION") {
            this.transitionTimer -= 1;
            const n = this.game.players.length;
            const cx = this.battleBox.x + this.battleBox.w / 2, cy = this.battleBox.y + this.battleBox.h / 2;
            if (this.transitionTimer < 26) {
                this.game.players.forEach((p, i) => {
                    p.heartX += (cx + (i - (n - 1) / 2) * 28 - p.heartX) * 0.22;
                    p.heartY += (cy - p.heartY) * 0.22;
                });
            }
            if (this.transitionTimer <= 0) {
                this.game.players.forEach((p, i) => { p.heartX = cx + (i - (n - 1) / 2) * 28; p.heartY = cy; });
                if (this.type === "lumos") this.startSpeech("Ồ! Nhóm người mới rơi xuống kìa!\nChào mừng tới UNDERCAVE!\nChạm vào những 'Hạt Yêu Thương' này nhé!", "lumos", () => this.startEnemyTurn());
                else this.state = "MENU";
            }
            return;
        }

        if (this.state === "ENEMY_SPEAK") {
            if (this.tick % 2 === 0 && this.speechDisplayed < this.speechText.length) {
                this.speechDisplayed += 1;
                const ch = this.speechText[this.speechDisplayed - 1];
                if (ch !== " " && ch !== "\n") this.game.voice(this.speechSpeaker);
            }
            return;
        }

        if (this.state === "ATTACK_BAR") {
            this.barX += this.barSpeed;
            if (this.barX >= this.menuBox.x + this.menuBox.w - 15) {
                this.dmgPopup = { text: "MISS", timer: 30, y: 115 };
                this.msgText = "* HỤT! Ra đòn quá chậm.";
                this.msgNext = "ENEMY_TURN"; this.state = "MESSAGE";
            }
            return;
        }

        if (this.state === "LUMOS_RESCUE") {
            if (this.rescuePhase === 0) {
                this.fireballX += 14;
                if (this.fireballX >= 370) { this.rescuePhase = 1; this.bullets = []; this.game.sfx("hit"); this.game.shakeTimer = 14; }
            } else if (this.rescuePhase === 1) {
                this.lumosX -= 18; this.tofielX = Math.max(400, this.tofielX - 10);
                if (this.tofielX === 400) {
                    this.rescuePhase = 2; this.game.healParty(999, true); this.game.sfx("heal");
                    this.startSpeech("Thật đáng xấu hổ khi bắt nạt trẻ nhỏ...\nĐừng sợ, ta là MẸ TOFIEL.\nTa đã hồi đầy HP rồi. Đi theo mẹ nào!", "tofiel", () => {
                        this.active = false; this.game.onLumosRescueEnd();
                    });
                }
            }
            return;
        }

        if (this.state === "ENEMY_TURN") {
            const box = this.battleBox;
            this.game.players.forEach((p, idx) => {
                if (!p.alive) return;
                const mv = this.game.getPlayerInput(idx);
                if (this.type === "papyro") {
                    p.heartX = Math.max(box.x + 12, Math.min(box.x + box.w - 12, p.heartX + mv.dx * 3.5));
                    if (mv.dy < 0 && p.grounded) { p.vy = -6.8; p.grounded = false; this.game.sfx("move"); }
                    if (mv.dy >= 0 && p.vy < -2) p.vy = -2;
                    p.vy += 0.28; p.heartY += p.vy;
                    if (p.heartY >= box.y + box.h - 12) { p.heartY = box.y + box.h - 12; p.vy = 0; p.grounded = true; }
                    if (p.heartY < box.y + 12) { p.heartY = box.y + 12; p.vy = 0; }
                } else if (this.type === "undy") {
                    if (mv.dy < 0) p.shieldDir = "up"; else if (mv.dy > 0) p.shieldDir = "down";
                    else if (mv.dx < 0) p.shieldDir = "left"; else if (mv.dx > 0) p.shieldDir = "right";
                } else {
                    const spd = 3.6;
                    p.heartX = Math.max(box.x + 12, Math.min(box.x + box.w - 12, p.heartX + mv.dx * spd));
                    p.heartY = Math.max(box.y + 12, Math.min(box.y + box.h - 12, p.heartY + mv.dy * spd));
                }
            });

            // Đạn Tim Vàng của người chơi (Boss Metta)
            for (let i = this.shots.length - 1; i >= 0; i--) {
                const s = this.shots[i];
                s.y += s.vy;
                if (s.y < box.y) { this.shots.splice(i, 1); continue; }
                for (let j = this.bullets.length - 1; j >= 0; j--) {
                    const b = this.bullets[j];
                    if (b.kind === "bomb" && Math.hypot(s.x - b.x, s.y - b.y) < b.r + 7) {
                        this.bullets.splice(j, 1);
                        this.shots.splice(i, 1);
                        this.game.sfx("slash");
                        break;
                    }
                }
            }

            // Sinh đạn từng Boss
            if (this.type === "bloo" && this.turnTimer % 18 === 0) {
                this.bullets.push({ x: box.x + 15 + Math.random() * (box.w - 30), y: box.y - 10, vx: (Math.random() - 0.5) * 0.8, vy: 2.5, r: 5, kind: "tear" });
            } else if (this.type === "bat" && this.turnTimer % 20 === 0) {
                const fl = Math.random() < 0.5;
                this.bullets.push({ x: fl ? box.x - 10 : box.x + box.w + 10, y: box.y + 18 + Math.random() * (box.h - 36), vx: fl ? 3.1 : -3.1, vy: (Math.random() - 0.5) * 1.4, r: 6, kind: "sonic" });
            } else if (this.type === "tofiel" && this.turnTimer % 16 === 0) {
                this.bullets.push({ x: box.x + 15 + Math.random() * (box.w - 30), y: box.y - 12, vx: Math.sin(this.tick * 0.1) * 1.8, vy: 2.7, r: 7, kind: "fire" });
            } else if (this.type === "snowling" && this.turnTimer % 19 === 0) {
                const ft = Math.random() < 0.5;
                this.bullets.push({ x: ft ? box.x + 15 + Math.random() * (box.w - 30) : box.x - 10, y: ft ? box.y - 10 : box.y + 20 + Math.random() * (box.h - 40), vx: ft ? 0 : 3.2, vy: ft ? 3.1 : 0, r: 6, kind: "snow" });
            } else if (this.type === "papyro" && this.turnTimer % 36 === 0) {
                const fl = Math.random() < 0.5, bh = 24 + Math.random() * 28;
                this.bullets.push({ x: fl ? box.x - 14 : box.x + box.w + 14, y: box.y + box.h - bh / 2 - 4, vx: fl ? 3.3 : -3.3, vy: 0, w: 12, h: bh, r: 8, kind: "bone_rect" });
            } else if (this.type === "undy" && this.turnTimer % 26 === 0) {
                const aliveList = this.game.players.filter((p) => p.alive);
                const target = aliveList[Math.floor(Math.random() * aliveList.length)] || this.game.players[0];
                const dirs = ["up", "down", "left", "right"];
                const from = dirs[Math.floor(Math.random() * 4)];
                let sx = target.heartX, sy = target.heartY, vx = 0, vy = 0;
                if (from === "up") { sy = box.y - 18; vy = 3.5; }
                else if (from === "down") { sy = box.y + box.h + 18; vy = -3.5; }
                else if (from === "left") { sx = box.x - 18; vx = 3.5; }
                else { sx = box.x + box.w + 18; vx = -3.5; }
                this.bullets.push({ x: sx, y: sy, vx, vy, r: 7, kind: "spear", blockNeed: from });
            } else if (this.type === "metta" && this.turnTimer % 20 === 0) {
                this.bullets.push({ x: box.x + 18 + Math.random() * (box.w - 36), y: box.y - 12, vx: (Math.random() - 0.5) * 1.2, vy: 2.3, r: 9, kind: "bomb" });
            } else if (this.type === "asgor" && this.turnTimer % 12 === 0) {
                const ang = this.tick * 0.28;
                const cx = box.x + box.w / 2;
                this.bullets.push({ x: cx + Math.cos(ang) * 90, y: box.y - 10, vx: Math.cos(ang) * 1.8, vy: 2.9, r: 7, kind: "fire" });
            }

            const lowHpMercy = this.type === "tofiel" && this.game.players.some((p) => p.alive && p.hp <= 2);

            for (let i = this.bullets.length - 1; i >= 0; i--) {
                const b = this.bullets[i];
                if (b.kind === "ring") {
                    b.dist -= 0.75;
                    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
                    b.x = cx + Math.cos(b.ang) * b.dist; b.y = cy + Math.sin(b.ang) * b.dist;
                    if (b.dist <= 56) { this.state = "LUMOS_RESCUE"; this.rescuePhase = 0; this.fireballX = 40; this.game.sfx("fireball"); return; }
                    continue;
                }
                if (lowHpMercy && b.kind === "fire") {
                    const target = this.game.players.find((p) => p.alive);
                    if (target && Math.hypot(b.x - target.heartX, b.y - target.heartY) < 45) b.vx += b.x < target.heartX ? -0.35 : 0.35;
                }

                b.x += b.vx; b.y += b.vy;
                let blockedSpear = false;
                for (const p of this.game.players) {
                    if (!p.alive) continue;
                    if (b.kind === "spear" && Math.hypot(b.x - p.heartX, b.y - p.heartY) < 22 && p.shieldDir === b.blockNeed) {
                        this.game.sfx("select"); blockedSpear = true; break;
                    }
                    const hit = b.kind === "bone_rect"
                        ? Math.abs(b.x - p.heartX) < b.w / 2 + 5 && Math.abs(b.y - p.heartY) < b.h / 2 + 5
                        : Math.hypot(b.x - p.heartX, b.y - p.heartY) < b.r + 5;

                    if (hit) {
                        if (this.type === "lumos" && b.kind === "lumos_spark") {
                            p.hp = 1; this.game.sfx("hit"); this.game.shakeTimer = 16;
                            this.bullets = []; this.lumosMood = "evil"; this.lumosStep = 2;
                            this.startSpeech("ĐỒ NGỐC!!\nỞ UNDERCAVE NÀY LÀ GIẾT HOẶC BỊ GIẾT!!\nHÃY CHẾT ĐI!!", "lumos_evil", () => this.startEnemyTurn());
                            return;
                        } else if (p.invincible === 0 && !this.game.adminGod) {
                            const dmg = this.game.players.length >= 3 ? 2 : 3;
                            p.hp = Math.max(0, p.hp - dmg);
                            p.invincible = 45; this.game.sfx("hit"); this.game.shakeTimer = 10;
                            if (p.hp === 0) p.alive = false;
                            if (this.game.players.every((pl) => !pl.alive)) { this.active = false; this.game.triggerGameOver(); return; }
                        }
                    }
                }
                if (blockedSpear || b.y > box.y + box.h + 40 || b.y < box.y - 40 || b.x < box.x - 45 || b.x > box.x + box.w + 45) {
                    this.bullets.splice(i, 1);
                }
            }

            this.turnTimer -= 1;
            if (this.turnTimer <= 0) {
                if (this.type === "lumos") {
                    if (this.lumosStep === 0) { this.lumosStep = 1; this.lumosMood = "annoyed"; this.startSpeech("Này! Sao lại né hết thế?\nĐứng yên nhận 'Hạt Yêu Thương' đi chứ!", "lumos", () => this.startEnemyTurn()); }
                    else { this.lumosStep = 2; this.lumosMood = "evil"; this.startSpeech("Biết tỏng rồi hả?\nVẬY THÌ CHẾT ĐI!!", "lumos_evil", () => this.startEnemyTurn()); }
                } else {
                    this.state = "MENU";
                    if (this.type === "tofiel") this.msgText = this.mercyCount >= 2 ? "* Mẹ Tofiel đang do dự..." : "* Ánh lửa bập bùng quanh bàn tay Mẹ.";
                    else if (this.type === "bloo") this.msgText = this.blooHat ? "* Bloo tự hào đội chiếc mũ nước mắt." : "* Bloo trông vẫn hơi buồn.";
                    else if (this.type === "papyro") this.msgText = "* Papyro cười lớn: 'NYEH HEH HEH!'";
                    else if (this.type === "undy") this.msgText = "* Undy siết chặt ngọn giáo ánh sáng!";
                    else if (this.type === "metta") this.msgText = "* Metta tạo dáng dưới ánh đèn sân khấu rực rỡ!";
                    else if (this.type === "asgor") this.msgText = "* Cánh hoa vàng bay quanh Vua Asgor...";
                    else this.msgText = this.canSpare ? `* ${this.enemyName} trông rất vui vẻ!` : `* ${this.enemyName} chuẩn bị đòn tiếp theo.`;
                }
            }
        }
    }

    draw(ctx) {
        if (!this.active) return;

        if (this.state === "TRANSITION") {
            if (this.transitionTimer > 28) {
                if (Math.floor(this.transitionTimer / 4) % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.fillRect(0, 0, 800, 600); }
            } else {
                ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600);
                ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 4; ctx.strokeRect(this.battleBox.x, this.battleBox.y, this.battleBox.w, this.battleBox.h);
            }
            this.game.players.forEach((p) => { if (p.alive) this.game.drawHeart(ctx, p.heartX, p.heartY, p.color, true); });
            return;
        }

        // Nền chiến đấu có lưới mờ phong cách Undertale!
        ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, 800, 600);
        ctx.strokeStyle = "rgba(40, 110, 60, 0.25)"; ctx.lineWidth = 1;
        for (let gx = 40; gx < 800; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 20); ctx.lineTo(gx, 230); ctx.stroke(); }
        for (let gy = 40; gy < 230; gy += 40) { ctx.beginPath(); ctx.moveTo(40, gy); ctx.lineTo(760, gy); ctx.stroke(); }

        if (this.type === "lumos") {
            if (this.lumosX > -60) this.game.world.drawLumos(ctx, this.lumosX, 125, this.lumosMood);
            if (this.tofielX < 860) this.game.world.drawTofiel(ctx, this.tofielX, 120);
            if (this.state === "LUMOS_RESCUE" && this.rescuePhase === 0) {
                this.game.world.drawGlow(ctx, this.fireballX, 130, 45, "rgba(60,255,255,0.6)");
                ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(this.fireballX, 130, 18, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            this.game.world.drawMonster(ctx, this.type, 400, 125, this.canSpare, this.blooHat);
            ctx.fillStyle = "#330000"; ctx.fillRect(325, 32, 150, 12);
            ctx.fillStyle = "#00FF66"; ctx.fillRect(325, 32, 150 * (this.enemyHp / this.enemyMaxHp), 12);
            ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 1; ctx.strokeRect(325, 32, 150, 12);
        }

        // Hiệu ứng nhát chém & số sát thương bay lên
        if (this.slashAnim > 0) {
            const p = 1 - this.slashAnim / 18;
            ctx.strokeStyle = "#FF3344"; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.moveTo(350, 75); ctx.lineTo(350 + 100 * p, 75 + 100 * p); ctx.stroke();
        }
        if (this.dmgPopup.timer > 0) {
            ctx.fillStyle = "#FF3344"; ctx.font = "bold 28px Courier New"; ctx.textAlign = "center";
            ctx.fillText(this.dmgPopup.text, 400, this.dmgPopup.y); ctx.textAlign = "left";
        }

        if (this.state === "ENEMY_SPEAK") {
            const bx = 465, by = 45;
            ctx.fillStyle = "#FFFFFF"; ctx.fillRect(bx, by, 305, 130);
            ctx.fillStyle = "#000000"; ctx.font = "bold 14px Courier New";
            this.speechText.slice(0, this.speechDisplayed).split("\n").forEach((line, i) => ctx.fillText(line, bx + 12, by + 24 + i * 22));
            ctx.fillStyle = "#777777"; ctx.font = "bold 12px Courier New"; ctx.fillText("[Z / Enter / Space]", bx + 150, by + 118);
        }

        const box = this.state === "ENEMY_TURN" || this.state === "ENEMY_SPEAK" || this.state === "LUMOS_RESCUE" ? this.battleBox : this.menuBox;
        ctx.fillStyle = "rgba(0, 0, 0, 0.88)"; ctx.fillRect(box.x, box.y, box.w, box.h);
        ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 4; ctx.strokeRect(box.x, box.y, box.w, box.h);

        ctx.textAlign = "left";
        if (this.state === "MENU" || this.state === "MESSAGE") {
            ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 19px Courier New";
            this.msgText.split("\n").forEach((line, i) => ctx.fillText(line, this.menuBox.x + 22, this.menuBox.y + 40 + i * 28));
            if (this.state === "MESSAGE") {
                ctx.fillStyle = "#888888"; ctx.font = "bold 14px Courier New"; ctx.fillText("[Z / Enter / Space]", this.menuBox.x + 455, this.menuBox.y + 130);
            }
        } else if (this.state === "ACT_MENU") {
            ctx.font = "bold 20px Courier New";
            this.getActOptions().forEach((txt, i) => {
                const y = this.menuBox.y + 42 + i * 38;
                ctx.fillStyle = i === this.subIdx ? "#FFFF00" : "#FFFFFF"; ctx.fillText(txt, this.menuBox.x + 56, y);
                if (i === this.subIdx) this.game.drawHeart(ctx, this.menuBox.x + 32, y - 6);
            });
        } else if (this.state === "ITEM_MENU") {
            ctx.font = "bold 19px Courier New";
            this.game.items.forEach((item, i) => {
                const y = this.menuBox.y + 38 + i * 32;
                ctx.fillStyle = i === this.subIdx ? "#FFFF00" : "#FFFFFF";
                ctx.fillText(`* ${item.name} (+${item.heal >= 99 ? "FULL" : item.heal} HP)`, this.menuBox.x + 56, y);
                if (i === this.subIdx) this.game.drawHeart(ctx, this.menuBox.x + 32, y - 6);
            });
        } else if (this.state === "ATTACK_BAR") {
            const cx = this.menuBox.x + this.menuBox.w / 2, cy = this.menuBox.y + this.menuBox.h / 2;
            ctx.strokeStyle = "#666666"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 180, 46, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = "#00FF00"; ctx.beginPath(); ctx.moveTo(cx, this.menuBox.y + 15); ctx.lineTo(cx, this.menuBox.y + this.menuBox.h - 15); ctx.stroke();
            ctx.fillStyle = "#FFFFFF"; ctx.fillRect(this.barX - 4, this.menuBox.y + 10, 8, this.menuBox.h - 20);
        } else if (this.state === "ENEMY_TURN" || this.state === "LUMOS_RESCUE") {
            this.shots.forEach((s) => { ctx.fillStyle = "#FFFF44"; ctx.fillRect(s.x - 2, s.y - 6, 4, 12); });
            this.bullets.forEach((b) => {
                if (b.kind === "bone_rect") { ctx.fillStyle = "#FFFFFF"; ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h); }
                else if (b.kind === "bomb") {
                    ctx.fillStyle = "#444444"; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = "#FF3333"; ctx.fillRect(b.x - 2, b.y - b.r - 4, 4, 5);
                } else {
                    ctx.fillStyle = b.kind === "fire" ? "#FFA500" : b.kind === "tear" ? "#88CCFF" : b.kind === "ring" ? "#FF3366" : b.kind === "spear" ? "#66FFFF" : "#FFFFFF";
                    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
                }
            });

            this.game.players.forEach((p) => {
                if (!p.alive) return;
                if (Math.floor(p.invincible / 4) % 2 === 0) {
                    const col = this.type === "papyro" ? "#2277FF" : this.type === "undy" ? "#22EE66" : this.type === "metta" ? "#FFFF00" : p.color;
                    this.game.drawHeart(ctx, p.heartX, p.heartY, col, true);
                }
                if (this.type === "undy") {
                    ctx.strokeStyle = "#FFFF00"; ctx.lineWidth = 4; ctx.beginPath();
                    if (p.shieldDir === "up") { ctx.moveTo(p.heartX - 16, p.heartY - 16); ctx.lineTo(p.heartX + 16, p.heartY - 16); }
                    else if (p.shieldDir === "down") { ctx.moveTo(p.heartX - 16, p.heartY + 16); ctx.lineTo(p.heartX + 16, p.heartY + 16); }
                    else if (p.shieldDir === "left") { ctx.moveTo(p.heartX - 16, p.heartY - 16); ctx.lineTo(p.heartX - 16, p.heartY + 16); }
                    else { ctx.moveTo(p.heartX + 16, p.heartY - 16); ctx.lineTo(p.heartX + 16, p.heartY + 16); }
                    ctx.stroke();
                }
            });
        }

        const ps = this.game.players, statY = 448;
        ctx.font = "bold 16px Courier New";
        if (ps.length === 1) {
            const p = ps[0];
            ctx.fillStyle = "#FFFFFF"; ctx.fillText(`${p.name}   LV ${this.game.lv}   HP`, 80, statY);
            ctx.fillStyle = "#FF0000"; ctx.fillRect(300, statY - 15, 130, 18);
            ctx.fillStyle = "#FFFF00"; ctx.fillRect(300, statY - 15, 130 * (p.hp / p.maxHp), 18);
            ctx.fillStyle = "#FFFFFF"; ctx.fillText(`${p.hp} / ${p.maxHp}`, 445, statY);
        } else {
            const colW = 640 / ps.length;
            ps.forEach((p, i) => {
                const sx = 80 + i * colW;
                ctx.fillStyle = p.alive ? p.color : "#666666"; ctx.fillText(`${p.name}`, sx, statY - 2);
                ctx.fillStyle = "#FF0000"; ctx.fillRect(sx + 34, statY - 14, colW - 95, 14);
                ctx.fillStyle = p.color; ctx.fillRect(sx + 34, statY - 14, (colW - 95) * (p.hp / p.maxHp), 14);
                ctx.fillStyle = "#FFFFFF"; ctx.fillText(`${p.hp}/${p.maxHp}`, sx + colW - 56, statY - 2);
            });
        }

        if (this.type !== "lumos") {
            this.buttons.forEach((name, i) => {
                const bx = 80 + i * 166, by = 482, sel = this.state === "MENU" && i === this.menuIdx;
                const color = name === "MERCY" && this.canSpare ? "#FFFF00" : sel ? "#FFFF00" : "#FFA500";
                ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.strokeRect(bx, by, 140, 48);
                ctx.fillStyle = color; ctx.font = "bold 22px Courier New"; ctx.fillText(name, bx + 42, by + 31);
                if (sel) this.game.drawHeart(ctx, bx + 22, by + 24);
            });
        }
    }
}