(function () {
    "use strict";

    // PART 1: DATA
    const MAX = 10;
    let garage = [];   // the queue (index 0 = Front / Exit, index length - 1 = Rear / Entry)
    let records = {};  // plate, arrivals, departures

    // PART 2: LOGIC
    function cleanPlate(plate) {
        return plate.trim().toUpperCase(); // "abc" and "ABC" are same plate
    }

    function arrive(rawPlate) {
        const plate = cleanPlate(rawPlate);

        if (plate === "") { // empty plate
            return { ok: false, message: "Please enter a plate number." };
        }
        if (!/^[A-Z0-9-]+$/.test(plate)) { // invalid characters
            return { ok: false, message: "Plate can only contain letters, numbers, and dashes." };
        }
        if (garage.includes(plate)) { // already in the garage
            return { ok: false, message: plate + " is already in the garage." };
        }
        if (garage.length >= MAX) { // full = true: garage is full
            return {
                ok: false,
                full: true,
                plate: plate,
                message: "The garage is full (" + MAX + "/" + MAX + "). " + plate + " was turned away."
            };
        }

        garage.push(plate); // enqueue at the rear

        if (!records[plate]) {
            records[plate] = { arrivals: 0, departures: 0 };
        }
        records[plate].arrivals++;

        return { ok: true, message: plate + " parked.", plate: plate };
    }

    function depart(rawPlate) {
        const plate = cleanPlate(rawPlate);

        if (plate === "") { // empty plate
            return { ok: false, message: "Please enter a plate number." };
        }
        if (!garage.includes(plate)) { // plate is not in the garage
            return { ok: false, message: plate + " is not in the garage." };
        }

        // 1. Dequeuing every car that is in front of the one leaving
        const temp = [];
        while (garage[0] !== plate) {
            const car = garage.shift();
            records[car].departures++; // each dequeued car gets a departure and goes into the temporary queue
            temp.push(car);
        }
        const movedCars = [...temp];

        // 2. When the target is at the front, it will leave
        garage.shift();
        records[plate].departures++; // dequeues the target car, it gets a departure then leaves

        // 3. Enqueue the moved cars back in. Each will be counted as arrival again
        while (temp.length > 0) {
            const car = temp.shift(); // dequeues each car in temp
            garage.push(car);          // enqueues it back to the queue
            records[car].arrivals++;   // each gets an arrival
        }

        let message = plate + " left.";
        if (movedCars.length > 0) {
            message +=
                " " +
                movedCars.length +
                " car(s) (" +
                movedCars.join(", ") +
                ") were moved out (departure) and returned (arrival) in their original order.";
        }
        return { ok: true, message: message, moved: movedCars };
    }

    function getStatus(plate) { // returns "Parked" if the plate is in the queue, otherwise "Left"
        return garage.includes(plate) ? "Parked" : "Left";
    }

    function resetGarage() { // empties both variables
        garage = [];
        records = {};
    }

    // PART 3: THE QUEUE AND TEMPORARY QUEUE
    const GY = 82;       // Y position of the garage queue
    const TY = 268;      // Y position of the temporary queue
    const ROAD_Y = 12;   // Y position of the driveway above the queues
    const SLOT_X0 = 56;  // X position of slot P1 (Front / Exit)
    const SLOT_W = 68;   // Width per bay
    const SPEED = 1.25;  // how fast cars drive
    const YELLOW = "#E6D316";
    const ORANGE = "#f08a3c";
    const PALETTE = ["#d94f4f", "#3b8bd4", "#3fae7a", "#E6D316", "#9b6bd6", "#f08a3c", "#e86fa8", "#2fb5c4"];

    // The same plate always gets the same color
    function colorFor(plate) {
        let h = 0;
        for (const ch of plate) h = (h * 31 + ch.charCodeAt(0)) % PALETTE.length;
        return PALETTE[h];
    }

    // X position of slot number i
    function slotX(i) {
        return SLOT_X0 + i * SLOT_W;
    }

    function carSvg(plate, x, y, opts) {
        const angle = opts.angle === undefined ? -90 : opts.angle;
        let h = "";
        if (opts.target) { // white outline around the car that wants to leave
            h +=
                '<rect x="' +
                (x + 2) +
                '" y="' +
                (y + 2) +
                '" width="' +
                (SLOT_W - 4) +
                '" height="96" rx="7" fill="none" stroke="#ffffff" stroke-width="2"/>';
        }
        h +=
            '<g transform="translate(' +
            (x + SLOT_W / 2) +
            " " +
            (y + 38) +
            ") rotate(" +
            angle +
            ')">' +
            '<use href="#car" x="-22" y="-11" width="44" height="22" style="color:' +
            colorFor(plate) +
            '"/></g>';
        h +=
            '<rect x="' +
            (x + 6) +
            '" y="' +
            (y + 72) +
            '" width="' +
            (SLOT_W - 12) +
            '" height="19" rx="4" fill="#f3f0e0"/>';
        h +=
            '<text x="' +
            (x + SLOT_W / 2) +
            '" y="' +
            (y + 85) +
            '" font-size="10.5" font-weight="700" text-anchor="middle" fill="#1a1400">' +
            plate +
            "</text>";
        return h;
    }

    function rowSvg(y, color, title, subtitle, badge, showCount, countVal) {
        const totalW = MAX * SLOT_W;
        let s = "";

        s +=
            '<rect x="' +
            SLOT_X0 +
            '" y="' +
            (y - 30) +
            '" width="' +
            totalW +
            '" height="26" rx="6" fill="#241c14" stroke="' +
            color +
            '" stroke-width="1.4"/>';
        if (badge) {
            s += '<circle cx="' + (SLOT_X0 + 15) + '" cy="' + (y - 17) + '" r="8.5" fill="#2a6fd1"/>';
            s +=
                '<text x="' +
                (SLOT_X0 + 15) +
                '" y="' +
                (y - 13) +
                '" font-size="11" font-weight="700" text-anchor="middle" fill="#ffffff">P</text>';
        }
        s +=
            '<text x="' +
            (SLOT_X0 + (badge ? 32 : 12)) +
            '" y="' +
            (y - 13) +
            '" font-size="11.5" font-weight="700" fill="#f3e9c8">' +
            title +
            "</text>";
        s +=
            '<text x="' +
            (SLOT_X0 + totalW - (showCount ? 105 : 12)) +
            '" y="' +
            (y - 13) +
            '" font-size="10" text-anchor="end" fill="#a8996a">' +
            subtitle +
            "</text>";

        if (showCount) {
            const isFull = countVal >= MAX;
            s +=
                '<rect x="' +
                (SLOT_X0 + totalW - 95) +
                '" y="' +
                (y - 26) +
                '" width="88" height="18" rx="4" fill="#0b0707" stroke="#4a4030"/>';
            s +=
                '<text x="' +
                (SLOT_X0 + totalW - 51) +
                '" y="' +
                (y - 13.5) +
                '" font-size="10" font-weight="700" text-anchor="middle" fill="' +
                (isFull ? "#ff8a80" : "#7be495") +
                '">' +
                (isFull ? "FULL" : "SPACES " + (MAX - countVal)) +
                "</text>";
        }

        for (let i = 0; i < MAX; i++) {
            const bx = slotX(i);
            s +=
                '<rect x="' +
                (bx + 2) +
                '" y="' +
                y +
                '" width="' +
                (SLOT_W - 4) +
                '" height="100" rx="7" fill="#1a1410" stroke="' +
                color +
                '" stroke-opacity="0.45" stroke-width="1.3"/>';
            s +=
                '<text x="' +
                (bx + SLOT_W / 2) +
                '" y="' +
                (y + 113) +
                '" font-size="9.5" font-weight="700" text-anchor="middle" fill="#a8996a">P' +
                (i + 1) +
                "</text>";
        }

        s +=
            '<rect x="' +
            (SLOT_X0 - 4) +
            '" y="' +
            (y + 120) +
            '" width="' +
            (totalW + 8) +
            '" height="4" rx="2" fill="' +
            color +
            '"/>';
        s +=
            '<text x="' +
            SLOT_X0 +
            '" y="' +
            (y + 136) +
            '" font-size="10.5" font-weight="700" fill="' +
            color +
            '">\u2190 FRONT (EXIT)</text>';
        s +=
            '<text x="' +
            (SLOT_X0 + totalW) +
            '" y="' +
            (y + 136) +
            '" font-size="10.5" font-weight="700" text-anchor="end" fill="#a8996a">REAR (ENTRY) \u2192</text>';

        return s;
    }

    function drawQueues(view) {
        const g = view.garage || [];
        const t = view.temp || [];

        let s =
            '<svg viewBox="0 -14 792 432" role="img" aria-label="Horizontal queue of parked cars with a temporary queue below it">';

        s +=
            '<defs><symbol id="car" viewBox="0 0 60 30">' +
            '<rect x="10" y="0" width="12" height="4.5" rx="1.5" fill="#111"/>' +
            '<rect x="10" y="25.5" width="12" height="4.5" rx="1.5" fill="#111"/>' +
            '<rect x="39" y="0" width="12" height="4.5" rx="1.5" fill="#111"/>' +
            '<rect x="39" y="25.5" width="12" height="4.5" rx="1.5" fill="#111"/>' +
            '<rect x="2" y="3" width="56" height="24" rx="9" fill="currentColor"/>' +
            '<path d="M36 7.5 L46 10 L46 20 L36 22.5 Z" fill="#cfe8ff"/>' +
            '<path d="M17 8 L12.5 10 L12.5 20 L17 22 Z" fill="#a9c9e0"/>' +
            '<rect x="17" y="7" width="19" height="16" rx="4.5" fill="#000" fill-opacity=".2"/>' +
            '<rect x="54.5" y="8" width="3.5" height="4.5" rx="1" fill="#fff3a0"/>' +
            '<rect x="54.5" y="17.5" width="3.5" height="4.5" rx="1" fill="#fff3a0"/>' +
            '<rect x="2" y="8" width="3" height="4.5" rx="1" fill="#ff5a5a"/>' +
            '<rect x="2" y="17.5" width="3" height="4.5" rx="1" fill="#ff5a5a"/>' +
            "</symbol></defs>";

        // Top driveway
        s += '<rect x="20" y="4" width="752" height="38" rx="8" fill="#2b2622"/>';
        s +=
            '<line x1="32" y1="23" x2="760" y2="23" stroke="#E6D316" stroke-width="2" stroke-dasharray="16 12" opacity=".5"/>';
        s += '<text x="24" y="-1" font-size="10" font-weight="700" fill="#a8996a">\u2190 EXIT</text>';
        s +=
            '<text x="768" y="-1" font-size="10" font-weight="700" text-anchor="end" fill="#a8996a">\u2190 ENTRANCE</text>';

        // Garage queue
        s += rowSvg(
            GY,
            YELLOW,
            "Garage queue",
            "\u2194 enqueue at rear, dequeue at front",
            true,
            true,
            g.length
        );
        g.forEach(function (plate, i) {
            s += carSvg(plate, slotX(i), GY, { target: plate === view.target });
        });
        if (g.length === 0) {
            s +=
                '<text x="' +
                (SLOT_X0 + SLOT_W / 2) +
                '" y="' +
                (GY + 54) +
                '" font-size="11" text-anchor="middle" fill="#6b5d3a">empty</text>';
        } else {
            s +=
                '<text x="' +
                (SLOT_X0 - 8) +
                '" y="' +
                (GY + 54) +
                '" font-size="10" font-weight="700" text-anchor="end" fill="' +
                YELLOW +
                '">FRONT</text>';
            s +=
                '<text x="' +
                (slotX(g.length - 1) + SLOT_W / 2) +
                '" y="' +
                (GY + 11) +
                '" font-size="8.5" font-weight="700" text-anchor="middle" fill="' +
                YELLOW +
                '">REAR</text>';
        }

        // Temporary queue
        s += rowSvg(
            TY,
            ORANGE,
            "Temporary queue (street)",
            "\u2194 enqueue at rear, dequeue at front",
            false,
            false,
            t.length
        );
        t.forEach(function (plate, i) {
            s += carSvg(plate, slotX(i), TY, {});
        });
        if (t.length === 0) {
            s +=
                '<text x="' +
                (SLOT_X0 + SLOT_W / 2) +
                '" y="' +
                (TY + 54) +
                '" font-size="11" text-anchor="middle" fill="#6b5d3a">empty</text>';
        }

        // Moving car drawn on top
        if (view.moving) {
            s += carSvg(view.moving.plate, view.moving.x, view.moving.y, { angle: view.moving.a });
        }

        s += "</svg>";
        lot.innerHTML = s;
    }

    // PART 4: SCREEN
    const form = document.getElementById("ctl");
    const plateInput = document.getElementById("plate");
    const outBox = document.getElementById("out");
    const occBadge = document.getElementById("occ");
    const resetBtn = document.getElementById("reset");
    const lot = document.getElementById("lot");
    const tbody = document.querySelector("#rec tbody");
    const submitBtn = form.querySelector('button[type="submit"]');

    // Final result message
    function showMessage(result) {
        outBox.hidden = false;
        outBox.textContent = result.message;
        outBox.classList.toggle("err", !result.ok);
        plateInput.setAttribute("aria-invalid", result.ok ? "false" : "true");
    }

    // A plain step message used during the animation
    function say(text) {
        outBox.hidden = false;
        outBox.textContent = text;
        outBox.classList.remove("err");
    }

    // Draws the Records table
    function renderRecords(data, parked) {
        data = data || records;
        parked = parked || garage;
        tbody.innerHTML = "";
        for (const plate in data) {
            const row = document.createElement("tr");
            const state = parked.includes(plate) ? "Parked" : "Left";
            const values = [plate, data[plate].arrivals, data[plate].departures, state];
            values.forEach(function (value, col) {
                const cell = document.createElement("td");
                cell.textContent = value;
                if (col === 3) cell.className = "st " + (state === "Parked" ? "in" : "gone");
                row.appendChild(cell);
            });
            tbody.appendChild(row);
        }
    }

    function render() {
        drawQueues({ garage: garage });
        renderRecords();
        occBadge.textContent = "Occupied " + garage.length + " / " + MAX;
    }

    // PART 5: ANIMATIONS
    const sleep = function (ms) {
        return new Promise(function (resolve) {
            setTimeout(resolve, ms);
        });
    };
    let busy = false;

    function driveAlong(plate, points, view) {
        return new Promise(function (resolve) {
            const lens = [];
            let total = 0;
            for (let i = 1; i < points.length; i++) {
                const turn = Math.abs((points[i].a || 0) - (points[i - 1].a || 0));
                const len =
                    Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y) + turn * 2.5;
                lens.push(len);
                total += len;
            }
            const duration = Math.max(320, total / SPEED);
            const start = performance.now();

            function frame(now) {
                const t = Math.min(1, (now - start) / duration);
                let dist = t * total;

                let i = 0;
                while (i < lens.length - 1 && dist > lens[i]) {
                    dist -= lens[i];
                    i++;
                }
                const a = points[i];
                const b = points[i + 1];
                const f = lens[i] === 0 ? 1 : Math.min(1, dist / lens[i]);
                const x = a.x + (b.x - a.x) * f;
                const y = a.y + (b.y - a.y) * f;
                const angle = (a.a || 0) + ((b.a || 0) - (a.a || 0)) * f;

                drawQueues(Object.assign({}, view, { moving: { plate: plate, x: x, y: y, a: angle } }));

                if (t < 1) {
                    requestAnimationFrame(frame);
                } else {
                    resolve();
                }
            }
            requestAnimationFrame(frame);
        });
    }

    // A new car drives in along the driveway, then into the rear of the queue
    async function animateArrival(plate, before) {
        const slot = before.length;
        say(plate + " drives in and is enqueued at the rear of the queue.");
        await driveAlong(
            plate,
            [
                { x: 820, y: ROAD_Y, a: 180 },
                { x: slotX(slot), y: ROAD_Y, a: 180 },
                { x: slotX(slot), y: ROAD_Y, a: 90 },
                { x: slotX(slot), y: GY, a: 90 }
            ],
            { garage: before }
        );
    }

    // The garage is full: the car drives in, is blocked at the entrance, then drives out to the exit
    async function animateTurnedAway(plate) {
        say(plate + " drives in, but the garage is full (" + MAX + "/" + MAX + ").");
        await driveAlong(
            plate,
            [
                { x: 820, y: ROAD_Y, a: 180 },
                { x: slotX(MAX - 1), y: ROAD_Y, a: 180 }
            ],
            { garage: garage }
        );

        say("No free slot, so " + plate + " is turned away and drives out to the exit.");
        await sleep(800);
        await driveAlong(
            plate,
            [
                { x: slotX(MAX - 1), y: ROAD_Y, a: 180 },
                { x: -100, y: ROAD_Y, a: 180 }
            ],
            { garage: garage }
        );
    }

    // Departure animation (FIFO)
    async function animateDeparture(before, plate, recBefore) {
        const g = [...before];
        const t = [];
        const rec = recBefore;

        // 1. Highlight the car that wants to leave
        drawQueues({ garage: g, temp: t, target: plate });
        renderRecords(rec, g);
        if (g[0] !== plate) {
            say(plate + " wants to leave, but cars in front of it are in the way.");
            await sleep(900);
        }

        // 2. Dequeue each blocking car in front, drive it to the temporary queue, enqueue it
        while (g[0] !== plate) {
            const car = g.shift();
            const toSlot = t.length;
            rec[car].departures++;
            renderRecords(rec, g);
            say("Dequeue " + car + " from the garage (departure) and drive it to the temporary queue (enqueue).");

            await driveAlong(
                car,
                [
                    { x: slotX(0), y: GY, a: -90 },
                    { x: slotX(0), y: ROAD_Y, a: -90 },
                    { x: slotX(0), y: ROAD_Y, a: 0 },
                    { x: slotX(toSlot), y: ROAD_Y, a: 0 },
                    { x: slotX(toSlot), y: ROAD_Y, a: 90 },
                    { x: slotX(toSlot), y: TY, a: 90 }
                ],
                { garage: g, temp: t, target: plate }
            );

            t.push(car);
            drawQueues({ garage: g, temp: t, target: plate });
            await sleep(150);
        }

        // 3. The target is at the front now, so it dequeues and drives away
        g.shift();
        rec[plate].departures++;
        renderRecords(rec, g);
        say(plate + " is at the front now, so it dequeues (departure) and drives away.");

        await driveAlong(
            plate,
            [
                { x: slotX(0), y: GY, a: -90 },
                { x: slotX(0), y: ROAD_Y, a: -90 },
                { x: slotX(0), y: ROAD_Y, a: 180 },
                { x: -100, y: ROAD_Y, a: 180 }
            ],
            { garage: g, temp: t }
        );
        await sleep(300);

        // 4. Dequeue each car from the temporary queue, drive it back, enqueue it into the garage
        while (t.length > 0) {
            const car = t.shift();
            const toSlot = g.length;
            say("Dequeue " + car + " from the temporary queue and drive it back into the garage (arrival).");

            await driveAlong(
                car,
                [
                    { x: slotX(0), y: TY, a: -90 },
                    { x: slotX(0), y: ROAD_Y, a: -90 },
                    { x: slotX(0), y: ROAD_Y, a: 0 },
                    { x: slotX(toSlot), y: ROAD_Y, a: 0 },
                    { x: slotX(toSlot), y: ROAD_Y, a: 90 },
                    { x: slotX(toSlot), y: GY, a: 90 }
                ],
                { garage: g, temp: t }
            );

            g.push(car);
            rec[car].arrivals++;
            drawQueues({ garage: g, temp: t });
            renderRecords(rec, g);
            await sleep(150);
        }
    }

    // PART 6: EVENTS
    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (busy) return;

        const mode = document.querySelector('input[name="act"]:checked').value;
        let result;

        if (mode === "a") {
            result = arrive(plateInput.value);

            if (result.ok) {
                const before = garage.slice(0, -1);
                busy = true;
                submitBtn.disabled = true;
                await animateArrival(result.plate, before);
                busy = false;
                submitBtn.disabled = false;
            } else if (result.full) {
                busy = true;
                submitBtn.disabled = true;
                await animateTurnedAway(result.plate);
                busy = false;
                submitBtn.disabled = false;
            }
            showMessage(result);
            render();
        } else {
            const before = [...garage];
            const recBefore = JSON.parse(JSON.stringify(records));
            const plate = cleanPlate(plateInput.value);
            result = depart(plateInput.value);

            if (result.ok) {
                busy = true;
                submitBtn.disabled = true;
                await animateDeparture(before, plate, recBefore);
                busy = false;
                submitBtn.disabled = false;
            }
            showMessage(result);
            render();
        }

        if (result.ok) plateInput.value = "";
        plateInput.focus();
    });

    // Clear the red border as soon as the user types again
    plateInput.addEventListener("input", function () {
        plateInput.setAttribute("aria-invalid", "false");
    });

    resetBtn.addEventListener("click", function () {
        if (busy) return;
        resetGarage();
        outBox.hidden = true;
        outBox.classList.remove("err");
        plateInput.value = "";
        plateInput.setAttribute("aria-invalid", "false");
        render();
    });

    render();
})();