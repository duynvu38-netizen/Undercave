class WorldRenderer {
    constructor(game) {
        this.game = game;
        this.particles = Array.from({ length: 50 }, () => ({
            x: Math.random() * 800,
            y: Math.random() * 600,
            s: 0.7 + Math.random() * 1.8,
            o: Math.random() * Math.PI * 2
        }));
    }

    buildRooms() {
        return [
            // 0: Thảm Hoa Cổ
            ["#########DD#########","#........DD........#","#..C............C..#","#......FFFFFF......#","#.....FFFFFFFF.....#","#.....FFFFFFFF.....#","#.....FFFFFFFF.....#","#......FFFFFF......#","#..................#","#..C............C..#","#..................#","#..................#","#..................#","#..................#","####################"],
            // 1: Tế Đàn Bóng Tối
            ["#########DD#########","#........DD........#","#..................#","#...C..........C...#","#..................#","#..................#","#..................#","#..................#","#..................#","#...C..........C...#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 2: Hành Lang Công Tắc
            ["#########DD#########","#........GG........#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 3: Ngã Tư Bóng Ma
            ["#########DD#########","#........DD........#","#..C............C..#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..C............C..#","#..................#","#........DD........#","#........DD........#","####################"],
            // 4: Vườn Trước Nhà Mẹ
            ["#########DD#########","#........DD........#","#..FFFFFF..FFFFFF..#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 5: Nhà Mẹ Tofiel
            ["#########DD#########","#........DD........#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 6: Tầng Hầm & Cổng Lớn
            ["#########DD#########","#........DD........#","#...C..........C...#","#..................#","#..................#","#...C..........C...#","#..................#","#..................#","#...C..........C...#","#..................#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 7: Rừng Tuyết Pha Lê
            ["#########DD#########","#........DD........#","#..C............C..#","#..................#","#..................#","#..................#","#~~~~~~~BBBB~~~~~~~#","#~~~~~~~BBBB~~~~~~~#","#..................#","#..................#","#..C............C..#","#..................#","#........DD........#","#........DD........#","####################"],
            // 8: Câu Đố Băng Papyro
            ["#########DD#########","#........II........#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 9: Thị Trấn Tuyết Trắng
            ["#########DD#########","#........DD........#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 10: Hang Thác Nước Phát Sáng
            ["#########DD#########","#........DD........#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#~~~............~~~#","#........DD........#","#........DD........#","####################"],
            // 11: Đấu Trường Undy
            ["#########DD#########","#........DD........#","#~~~............~~~#","#~~~............~~~#","#..................#","#..................#","#..................#","#..................#","#..................#","#~~~............~~~#","#~~~............~~~#","#..................#","#........DD........#","#........DD........#","####################"],
            // 12: Phòng Thí Nghiệm Núi Lửa (Chương 3)
            ["#########DD#########","#........LL........#","#..................#","#..LLLLLLLLLLLLLL..#","#..L............L..#","#..................#","#..................#","#..................#","#..................#","#..L............L..#","#..LLLLLLLLLLLLLL..#","#..................#","#........DD........#","#........DD........#","####################"],
            // 13: Sân Khấu Ngôi Sao Metta
            ["#########DD#########","#........DD........#","#..LLLL......LLLL..#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..................#","#..LLLL......LLLL..#","#........DD........#","#........DD........#","####################"],
            // 14: Hành Lang Hoàng Kim (Judgement Hall)
            ["#########DD#########","#........DD........#","#..................#","#....C........C....#","#..................#","#..................#","#....C........C....#","#..................#","#..................#","#....C........C....#","#..................#","#..................#","#........DD........#","#........DD........#","####################"],
            // 15: Phòng Ngai Vàng Hoa Vàng (Boss Vua Asgor)
            ["####################","#..................#","#..FFFF......FFFF..#","#..FFFF......FFFF..#","#......FFFFFF......#","#......FFFFFF......#","#......FFFFFF......#","#......FFFFFF......#","#..FFFF......FFFF..#","#..FFFF......FFFF..#","#..................#","#..................#","#........DD........#","#........DD........#","####################"]
        ];
    }

    drawGlow(ctx, x, y, r, color) {
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSaveStar(ctx, x, y) {
        const t = this.game.tick;
        const g = 11 + Math.sin(t * 0.1) * 3;
        this.drawGlow(ctx, x, y, 32, "rgba(255, 255, 80, 0.35)");
        ctx.fillStyle = "#FFFF55";
        ctx.beginPath();
        ctx.moveTo(x, y - g); ctx.lineTo(x + 4, y - 4); ctx.lineTo(x + g, y); ctx.lineTo(x + 4, y + 4);
        ctx.lineTo(x, y + g); ctx.lineTo(x - 4, y + 4); ctx.lineTo(x - g, y); ctx.lineTo(x - 4, y - 4);
        ctx.closePath();
        ctx.fill();
    }

    drawLumos(ctx, x, y, mood = "cute") {
        const bob = Math.sin(this.game.tick * 0.1) * 4;
        this.drawGlow(ctx, x, y + bob, 44, mood === "evil" ? "rgba(220,30,255,0.35)" : "rgba(60,210,255,0.35)");
        ctx.fillStyle = "#E8F8FF"; ctx.fillRect(x - 10, y + 6 + bob, 20, 26);
        ctx.fillStyle = mood === "evil" ? "#B020FF" : "#38D0FF";
        ctx.beginPath(); ctx.arc(x, y + 6 + bob, 28, Math.PI, 0); ctx.fill();
        if (mood === "evil") {
            ctx.fillStyle = "#FF2244";
            ctx.beginPath(); ctx.arc(x - 9, y - 7 + bob, 4, 0, Math.PI * 2); ctx.arc(x + 9, y - 7 + bob, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#FFFFFF"; ctx.fillRect(x - 12, y + 2 + bob, 24, 7);
        } else {
            ctx.fillStyle = "#000000"; ctx.fillRect(x - 10, y - 8 + bob, 4, 7); ctx.fillRect(x + 6, y - 8 + bob, 4, 7);
        }
    }

    drawTofiel(ctx, x, y) {
        const bob = Math.sin(this.game.tick * 0.06) * 3;
        this.drawGlow(ctx, x, y + bob, 50, "rgba(160, 90, 255, 0.25)");
        ctx.fillStyle = "#5B2C82";
        ctx.beginPath(); ctx.moveTo(x - 34, y + 48 + bob); ctx.lineTo(x + 34, y + 48 + bob); ctx.lineTo(x + 22, y - 16 + bob); ctx.lineTo(x - 22, y - 16 + bob); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#D4A5FF"; ctx.fillRect(x - 8, y - 10 + bob, 16, 48);
        ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(x, y - 24 + bob, 21, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x - 28, y - 24 + bob, 9, 26); ctx.fillRect(x + 19, y - 24 + bob, 9, 26);
        ctx.fillStyle = "#220033"; ctx.fillRect(x - 9, y - 26 + bob, 5, 6); ctx.fillRect(x + 4, y - 26 + bob, 5, 6);
    }

    drawMonster(ctx, type, x, y, canSpare = false, blooHat = false) {
        const t = this.game.tick;
        const bob = Math.sin(t * 0.09) * 4;

        if (type === "tofiel") { this.drawTofiel(ctx, x, y); return; }

        if (type === "bloo") {
            this.drawGlow(ctx, x, y + bob, 40, "rgba(220,240,255,0.22)");
            ctx.fillStyle = "#EEEEEE";
            ctx.beginPath(); ctx.arc(x, y - 10 + bob, 26, Math.PI, 0); ctx.lineTo(x + 26, y + 32 + bob); ctx.lineTo(x + 12, y + 24 + bob); ctx.lineTo(x, y + 34 + bob); ctx.lineTo(x - 12, y + 24 + bob); ctx.lineTo(x - 26, y + 32 + bob); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#000000"; ctx.fillRect(x - 10, y - 12 + bob, 5, 8); ctx.fillRect(x + 5, y - 12 + bob, 5, 8);
            if (blooHat) { ctx.fillStyle = "#99EEFF"; ctx.fillRect(x - 18, y - 40 + bob, 36, 5); ctx.fillRect(x - 11, y - 58 + bob, 22, 18); }
        } else if (type === "bat") {
            const flap = Math.sin(t * 0.25) * 10;
            this.drawGlow(ctx, x, y, 42, "rgba(160,120,255,0.3)");
            ctx.fillStyle = canSpare ? "#88FFFF" : "#9E7BFF";
            ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x - 52, y - 16 + flap); ctx.lineTo(x - 32, y + 18); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(x + 52, y - 16 + flap); ctx.lineTo(x + 32, y + 18); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#E0D4FF"; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#000000"; ctx.fillRect(x - 8, y - 5, 4, 6); ctx.fillRect(x + 4, y - 5, 4, 6);
        } else if (type === "snowling") {
            ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(x, y + 18 + bob, 24, 0, Math.PI * 2); ctx.arc(x, y - 14 + bob, 17, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#FF3344"; ctx.fillRect(x - 16, y - 1 + bob, 32, 7);
            ctx.fillStyle = "#000000"; ctx.fillRect(x - 7, y - 18 + bob, 4, 4); ctx.fillRect(x + 3, y - 18 + bob, 4, 4);
        } else if (type === "papyro") {
            this.drawGlow(ctx, x, y + bob, 48, "rgba(255,60,60,0.22)");
            ctx.fillStyle = "#FF2222"; ctx.fillRect(x + 16, y + bob, 34, 14);
            ctx.fillStyle = "#EEEEEE"; ctx.fillRect(x - 18, y + 2 + bob, 36, 38);
            ctx.fillStyle = "#FF3333"; ctx.fillRect(x - 20, y - 2 + bob, 40, 10);
            ctx.fillStyle = "#FFFFFF"; ctx.fillRect(x - 14, y - 40 + bob, 28, 36);
            ctx.fillStyle = "#000000"; ctx.fillRect(x - 9, y - 30 + bob, 6, 9); ctx.fillRect(x + 3, y - 30 + bob, 6, 9); ctx.fillRect(x - 8, y - 13 + bob, 16, 4);
        } else if (type === "undy") {
            this.drawGlow(ctx, x, y + bob, 55, "rgba(80,255,255,0.28)");
            ctx.fillStyle = "#FF2244"; ctx.fillRect(x + 10, y - 45 + bob, 22, 16);
            ctx.fillStyle = "#2E4A70"; ctx.fillRect(x - 24, y - 4 + bob, 48, 48);
            ctx.fillStyle = "#33BBCC"; ctx.beginPath(); ctx.arc(x, y - 22 + bob, 20, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#000000"; ctx.fillRect(x - 14, y - 28 + bob, 12, 9);
            ctx.fillStyle = "#FFFF00"; ctx.fillRect(x + 5, y - 26 + bob, 6, 6);
            ctx.fillStyle = "#55FFFF"; ctx.fillRect(x - 36, y - 42 + bob, 6, 86);
        } else if (type === "metta") {
            this.drawGlow(ctx, x, y + bob, 62, "rgba(255,80,220,0.32)");
            ctx.fillStyle = "#333344"; ctx.fillRect(x - 28, y - 22 + bob, 56, 54);
            ctx.strokeStyle = "#FF44CC"; ctx.lineWidth = 3; ctx.strokeRect(x - 28, y - 22 + bob, 56, 54);
            ctx.fillStyle = "#FF44CC"; ctx.fillRect(x - 18, y - 12 + bob, 36, 22);
            // Đèn nháy trên ngực robot
            ctx.fillStyle = (Math.floor(t / 8) % 2 === 0) ? "#FFFF00" : "#55FFFF";
            ctx.fillRect(x - 12, y - 6 + bob, 8, 8); ctx.fillRect(x + 4, y - 6 + bob, 8, 8);
            ctx.fillStyle = "#FFFFFF"; ctx.fillRect(x - 10, y + 18 + bob, 20, 10);
        } else if (type === "asgor") {
            this.drawGlow(ctx, x, y + bob, 70, "rgba(255,140,40,0.3)");
            // Áo choàng tím hoàng gia + Giáp bạc + Vương miện vàng
            ctx.fillStyle = "#551166"; ctx.beginPath(); ctx.moveTo(x - 42, y + 52 + bob); ctx.lineTo(x + 42, y + 52 + bob); ctx.lineTo(x + 26, y - 12 + bob); ctx.lineTo(x - 26, y - 12 + bob); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#CCCCCC"; ctx.fillRect(x - 24, y - 10 + bob, 48, 38);
            ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(x, y - 24 + bob, 22, 0, Math.PI * 2); ctx.fill();
            // Vương miện
            ctx.fillStyle = "#FFD700"; ctx.fillRect(x - 16, y - 48 + bob, 32, 10);
            ctx.fillRect(x - 16, y - 54 + bob, 6, 8); ctx.fillRect(x - 3, y - 56 + bob, 6, 10); ctx.fillRect(x + 10, y - 54 + bob, 6, 8);
            // Râu vàng & Đinh Ba Đỏ
            ctx.fillStyle = "#FFCC33"; ctx.fillRect(x - 14, y - 12 + bob, 28, 12);
            ctx.fillStyle = "#FF2222"; ctx.fillRect(x + 34, y - 50 + bob, 6, 95);
            ctx.fillRect(x + 24, y - 50 + bob, 26, 5);
        }
    }

    drawOverworld(ctx) {
        const g = this.game, t = g.tick, rIdx = g.room;
        const map = g.rooms[rIdx];
        const isHouse = rIdx === 5, isSnow = rIdx >= 7 && rIdx <= 9, isWater = rIdx === 10 || rIdx === 11, isLava = rIdx === 12 || rIdx === 13, isHall = rIdx === 14, isThrone = rIdx === 15;

        for (let r = 0; r < 15; r++) {
            for (let c = 0; c < 20; c++) {
                const tile = map[r][c], x = c * 40, y = r * 40;
                const alt = (r + c) % 2 === 0;

                // Sàn nhà theo từng vùng với đổ bóng tinh tế
                ctx.fillStyle = isHouse ? (alt ? "#523523" : "#492E1E")
                    : isSnow ? (alt ? "#DCF0FF" : "#CFE5FA")
                    : isWater ? (alt ? "#0E293B" : "#0B2130")
                    : isLava ? (alt ? "#2B1418" : "#241014")
                    : isHall ? (alt ? "#D8B34A" : "#C49D3A")
                    : isThrone ? (alt ? "#3B2E1E" : "#322719")
                    : (alt ? "#1B152B" : "#171226");
                ctx.fillRect(x, y, 40, 40);

                if (tile === "#") {
                    ctx.fillStyle = isHouse ? "#7D4E32" : isSnow ? "#2D6482" : isWater ? "#1D5678" : isLava ? "#5E2323" : isHall ? "#E8C868" : isThrone ? "#594429" : "#3B2F5E";
                    ctx.fillRect(x, y, 40, 40);
                    ctx.fillStyle = isHouse ? "#5C3722" : isSnow ? "#1E465E" : isWater ? "#123A52" : isLava ? "#3D1515" : isHall ? "#A37E24" : isThrone ? "#3D2E1B" : "#261E40";
                    ctx.fillRect(x + 3, y + 3, 34, 34);
                    ctx.fillStyle = "rgba(255,255,255,0.08)";
                    ctx.fillRect(x + 3, y + 3, 34, 4);
                } else if (tile === "F") {
                    const flowerCol = isThrone ? "#FFD700" : "#2288AA";
                    const centerCol = isThrone ? "#FFF799" : "#99FFFF";
                    ctx.fillStyle = flowerCol; ctx.beginPath(); ctx.arc(x + 20, y + 20, 12, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = centerCol; ctx.beginPath(); ctx.arc(x + 20, y + 20, 5, 0, Math.PI * 2); ctx.fill();
                } else if (tile === "C") {
                    const col = isHall ? "#FFF4B0" : isSnow ? "#70F0FF" : "#48C8FF";
                    this.drawGlow(ctx, x + 20, y + 20, 32, isHall ? "rgba(255,240,140,0.3)" : "rgba(70,210,255,0.28)");
                    ctx.fillStyle = col;
                    ctx.beginPath(); ctx.moveTo(x + 20, y + 3); ctx.lineTo(x + 35, y + 26); ctx.lineTo(x + 20, y + 37); ctx.lineTo(x + 5, y + 26); ctx.closePath(); ctx.fill();
                } else if ((tile === "G" && !g.puzzleSolved) || (tile === "I" && !(g.iceSw1 && g.iceSw2)) || (tile === "L" && r === 1 && !(g.labSw1 && g.labSw2))) {
                    ctx.fillStyle = tile === "I" ? "#3399FF" : tile === "L" ? "#FF5522" : "#AA2244";
                    ctx.fillRect(x, y, 40, 40);
                    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(x + 8, y + 6, 6, 28); ctx.fillRect(x + 26, y + 6, 6, 28);
                } else if (tile === "~") {
                    ctx.fillStyle = isWater ? "#1774A6" : "#2B74C2"; ctx.fillRect(x, y, 40, 40);
                    ctx.fillStyle = "rgba(255,255,255,0.25)";
                    ctx.fillRect(x + 6 + Math.sin(t * 0.08 + r) * 4, y + 16, 16, 3);
                } else if (tile === "L") {
                    ctx.fillStyle = (Math.floor(t / 15) + r + c) % 2 === 0 ? "#FF5500" : "#FF3300";
                    ctx.fillRect(x, y, 40, 40);
                } else if (tile === "B") {
                    ctx.fillStyle = "#8A5634"; ctx.fillRect(x, y, 40, 40);
                    ctx.fillStyle = "#613A20"; ctx.fillRect(x, y + 18, 40, 4);
                } else if (tile === "D") {
                    ctx.fillStyle = "#06040A"; ctx.fillRect(x, y, 40, 40);
                }
            }
        }

        // Hiệu ứng tia nắng Hành Lang Hoàng Kim (Màn 14)
        if (isHall) {
            ctx.fillStyle = "rgba(255, 240, 150, 0.14)";
            for (let i = 0; i < 3; i++) {
                ctx.beginPath(); ctx.moveTo(150 + i * 210, 40); ctx.lineTo(240 + i * 210, 40); ctx.lineTo(360 + i * 210, 560); ctx.lineTo(220 + i * 210, 560); ctx.fill();
            }
        }

        // Vật thể riêng từng phòng
        if (rIdx === 1) { if (!g.lumosDone) this.drawLumos(ctx, 400, 210); else this.drawTofiel(ctx, 400, 130); }
        else if (rIdx === 2) {
            this.drawSaveStar(ctx, 160, 420);
            ctx.fillStyle = "#CCCCCC"; ctx.fillRect(625, 412, 30, 16);
            if (g.candyTakenCount < 3) { ctx.fillStyle = "#FF66AA"; ctx.beginPath(); ctx.arc(640, 412, 7, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = "#777777"; ctx.fillRect(145, 205, 30, 30);
            ctx.fillStyle = g.puzzleSolved ? "#00FF66" : "#FFCC00"; ctx.fillRect(625, 205, 30, 30);
        } else if (rIdx === 3 && !g.blooDone) this.drawMonster(ctx, "bloo", 400, 290);
        else if (rIdx === 4) {
            ctx.fillStyle = "#88EE99"; ctx.beginPath(); ctx.arc(190, 330, 14, 0, Math.PI * 2); ctx.fill();
            if (!g.batDone) this.drawMonster(ctx, "bat", 400, 190);
        } else if (rIdx === 5) {
            this.drawGlow(ctx, 160, 130, 60, "rgba(255,150,40,0.3)");
            ctx.fillStyle = "#AA4422"; ctx.fillRect(130, 100, 60, 50); ctx.fillStyle = "#FFAA22"; ctx.fillRect(145, 120, 30, 25);
            ctx.fillStyle = "#6E4427"; ctx.fillRect(590, 100, 60, 50); ctx.fillStyle = "#33AAFF"; ctx.fillRect(598, 110, 12, 30);
            ctx.fillStyle = "#CC4466"; ctx.fillRect(125, 400, 70, 42); ctx.fillStyle = "#FFFFFF"; ctx.fillRect(128, 404, 22, 34);
            ctx.fillStyle = "#9E6B43"; ctx.fillRect(590, 400, 60, 40);
            if (!g.pieTaken) { ctx.fillStyle = "#FFDD88"; ctx.beginPath(); ctx.arc(620, 418, 10, 0, Math.PI * 2); ctx.fill(); }
            if (g.tofielTalkCount < 2) this.drawTofiel(ctx, 400, 220);
        } else if (rIdx === 6 && !g.tofielDone) this.drawTofiel(ctx, 400, 160);
        else if (rIdx === 7) {
            this.drawSaveStar(ctx, 220, 430);
            if (g.bonezDone) { ctx.fillStyle = "#2266CC"; ctx.fillRect(465, 295, 24, 24); ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(477, 282, 13, 0, Math.PI * 2); ctx.fill(); }
            if (!g.snowDone) this.drawMonster(ctx, "snowling", 400, 150);
        } else if (rIdx === 8) {
            ctx.fillStyle = g.iceSw1 ? "#00FF66" : "#FFCC00"; ctx.fillRect(165, 205, 30, 30);
            ctx.fillStyle = g.iceSw2 ? "#00FF66" : "#FFCC00"; ctx.fillRect(605, 205, 30, 30);
            ctx.fillStyle = "#8A5634"; ctx.fillRect(375, 285, 50, 30);
            if (!g.spaghettiTaken) { ctx.fillStyle = "#FFCC44"; ctx.beginPath(); ctx.arc(400, 295, 9, 0, Math.PI * 2); ctx.fill(); }
        } else if (rIdx === 9) {
            this.drawSaveStar(ctx, 200, 380);
            ctx.fillStyle = "#5C3722"; ctx.fillRect(130, 130, 110, 75); ctx.fillStyle = "#FFAA22"; ctx.fillRect(165, 165, 35, 40);
            ctx.fillStyle = "#5C3722"; ctx.fillRect(560, 130, 110, 75); ctx.fillStyle = "#FF3333"; ctx.fillRect(595, 165, 35, 40);
            if (!g.papyroDone) this.drawMonster(ctx, "papyro", 400, 155);
        } else if (rIdx === 10) {
            this.drawSaveStar(ctx, 230, 390);
            this.drawGlow(ctx, 560, 240, 35, "rgba(60,240,255,0.4)");
            ctx.fillStyle = "#33EEFF"; ctx.beginPath(); ctx.arc(560, 240, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(560, 240, 5, 0, Math.PI * 2); ctx.fill();
        } else if (rIdx === 11 && !g.undyDone) {
            this.drawMonster(ctx, "undy", 400, 155);
        } else if (rIdx === 12) {
            this.drawSaveStar(ctx, 220, 440);
            // Tiến sĩ Alphy & Công tắc Laser
            ctx.fillStyle = "#FFFF44"; ctx.beginPath(); ctx.arc(400, 280, 15, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#FFFFFF"; ctx.fillRect(388, 292, 24, 20);
            ctx.fillStyle = g.labSw1 ? "#00FF66" : "#FF4444"; ctx.fillRect(185, 255, 30, 30);
            ctx.fillStyle = g.labSw2 ? "#00FF66" : "#FF4444"; ctx.fillRect(585, 255, 30, 30);
        } else if (rIdx === 13 && !g.mettaDone) {
            this.drawMonster(ctx, "metta", 400, 165);
        } else if (rIdx === 14) {
            this.drawSaveStar(ctx, 200, 440);
            ctx.fillStyle = "#2266CC"; ctx.fillRect(388, 240, 24, 24);
            ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(400, 228, 13, 0, Math.PI * 2); ctx.fill();
        } else if (rIdx === 15 && !g.asgorDone) {
            this.drawMonster(ctx, "asgor", 400, 145);
        }

        // Hạt môi trường lung linh (Tuyết / Đom đóm / Tàn lửa / Cánh hoa vàng)
        this.particles.forEach((p) => {
            p.y += isSnow ? p.s : isLava ? -p.s * 0.8 : p.s * 0.4;
            p.x += Math.sin(t * 0.03 + p.o) * 0.6;
            if (p.y > 600) { p.y = -5; p.x = Math.random() * 800; }
            if (p.y < -5) { p.y = 605; p.x = Math.random() * 800; }
            ctx.fillStyle = isSnow ? "#FFFFFF" : isLava ? "#FF8822" : isThrone ? "#FFD700" : "rgba(120,240,255,0.5)";
            ctx.fillRect(p.x, p.y, isSnow ? 3 : 4, isSnow ? 3 : 4);
        });

        g.players.forEach((p) => g.drawPlayer(ctx, p));

        const roomNames = [
            "0: Thảm Hoa Cổ", "1: Tế Đàn Bóng Tối", "2: Hành Lang Công Tắc", "3: Ngã Tư Bóng Ma",
            "4: Vườn Trước Nhà Mẹ", "5: Nhà Mẹ Tofiel", "6: Tầng Hầm & Cổng Lớn", "7: Rừng Tuyết Pha Lê",
            "8: Câu Đố Băng Papyro", "9: Thị Trấn Tuyết Trắng", "10: Hang Thác Nước", "11: Đấu Trường Undy",
            "12: Phòng Thí Nghiệm", "13: Sân Khấu Metta", "14: Hành Lang Hoàng Kim", "15: Ngai Vàng Hoa Vàng"
        ];
        ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(10, 10, 290, 28);
        ctx.strokeStyle = "#70F0FF"; ctx.lineWidth = 1; ctx.strokeRect(10, 10, 290, 28);
        ctx.fillStyle = "#FFFFFF"; ctx.font = "bold 14px Courier New"; ctx.fillText(`Màn ${roomNames[rIdx]}`, 20, 29);
    }

    drawIntroArt(ctx, s) {
        const x = 150, y = 45, w = 500, h = 270, t = this.game.tick;
        ctx.strokeStyle = "#D4A359"; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h);
        ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip();
        if (s === 0) {
            const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#4A2511"); g.addColorStop(1, "#D97B29");
            ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
            this.drawGlow(ctx, 400, 145, 90, "rgba(255,220,100,0.5)");
            ctx.fillStyle = "#FFE066"; ctx.beginPath(); ctx.arc(400, 145, 42, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#2E1508"; ctx.fillRect(x, 250, w, 70);
            ctx.fillRect(285, 195, 22, 55); ctx.beginPath(); ctx.arc(296, 182, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(312, 175, 4, 75);
            ctx.beginPath(); ctx.moveTo(475, 250); ctx.lineTo(525, 250); ctx.lineTo(512, 185); ctx.lineTo(488, 185); ctx.fill();
            ctx.beginPath(); ctx.arc(500, 175, 16, 0, Math.PI * 2); ctx.fill();
            ctx.fillRect(482, 155, 7, 14); ctx.fillRect(511, 155, 7, 14);
        } else if (s === 1) {
            ctx.fillStyle = "#260B12"; ctx.fillRect(x, y, w, h);
            ctx.fillStyle = "#12060A"; ctx.beginPath(); ctx.moveTo(150, 315); ctx.lineTo(400, 95); ctx.lineTo(650, 315); ctx.fill();
            ctx.strokeStyle = `rgba(80, 230, 255, ${0.6 + Math.sin(t * 0.1) * 0.3})`; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(400, 315, 140, Math.PI, 0); ctx.stroke();
            ctx.fillStyle = "#66DDFF";
            for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(320 + i * 32, 260 + Math.sin(t * 0.08 + i) * 8, 5, 0, Math.PI * 2); ctx.fill(); }
        } else if (s === 2) {
            ctx.fillStyle = "#12172A"; ctx.fillRect(x, y, w, h);
            this.drawGlow(ctx, 540, 105, 50, "rgba(220,240,255,0.35)");
            ctx.fillStyle = "#E8F0FF"; ctx.beginPath(); ctx.arc(540, 105, 24, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#1F2640"; ctx.beginPath(); ctx.moveTo(150, 315); ctx.lineTo(390, 95); ctx.lineTo(650, 315); ctx.fill();
            ctx.fillStyle = "#05060C"; ctx.beginPath(); ctx.ellipse(410, 235, 38, 22, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(180, 210, 255, 0.15)"; ctx.fillRect(150 + (((t * 0.6) % 500) - 100), 175, 180, 22);
            ctx.fillStyle = "#000000"; ctx.fillRect(350, 200, 12, 24); ctx.beginPath(); ctx.arc(356, 193, 7, 0, Math.PI * 2); ctx.fill();
        } else if (s === 3) {
            ctx.fillStyle = "#04040A"; ctx.fillRect(x, y, w, h);
            ctx.fillStyle = "#1B1530";
            for (let i = 0; i < 6; i++) {
                const ry = ((i * 55 - t * 3) % 330 + 330) % 330 + 20;
                ctx.fillRect(150, ry, 75, 30); ctx.fillRect(575, ry + 15, 75, 30);
            }
            const dy = Math.sin(t * 0.15) * 8;
            ctx.fillStyle = "#2E6BE6"; ctx.fillRect(390, 165 + dy, 20, 24);
            ctx.fillStyle = "#FFD1A4"; ctx.fillRect(392, 190 + dy, 16, 12);
            this.game.drawHeart(ctx, 400, 178 + dy, "#FF2244", true);
        } else {
            ctx.fillStyle = "#0A0918"; ctx.fillRect(x, y, w, h);
            ctx.fillStyle = "rgba(130, 220, 255, 0.15)";
            ctx.beginPath(); ctx.moveTo(355, y); ctx.lineTo(445, y); ctx.lineTo(520, y + h); ctx.lineTo(280, y + h); ctx.fill();
            for (let i = 0; i < 11; i++) {
                const fx = 240 + i * 32, fy = 265 + (i % 2) * 14;
                ctx.fillStyle = "#2299BB"; ctx.beginPath(); ctx.arc(fx, fy, 11, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#99FFFF"; ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = "#2E6BE6"; ctx.fillRect(382, 248, 28, 14);
            ctx.fillStyle = "#FFD1A4"; ctx.fillRect(410, 248, 14, 14);
        }
        ctx.restore();
    }
}