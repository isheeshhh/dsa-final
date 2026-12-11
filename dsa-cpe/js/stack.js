(function () {
  "use strict";

  
  // PART 1: DATA

  const MAX = 10;
  let garage = [];   // the stack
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
    if (garage.includes(plate)) { //already in the garage
      return { ok: false, message: plate + " is already in the garage." };
    }
    if (garage.length >= MAX) { // full = true: garage is full
      return { ok: false, full: true, plate: plate, message: "The garage is full (" + MAX + "/" + MAX + "). " + plate + " was turned away." };
    }

    garage.push(plate);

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

    // 1. Popping every car that is above the one leaving

    const temp = [];
    while (garage[garage.length - 1] !== plate) {
      const car = garage.pop();
      records[car].departures++; // each popped car gets departures and goes into the temporary stack
      temp.push(car);
    }
    const movedCars = [...temp];

    // 2. When the target is on top, it will leave
    garage.pop();
    records[plate].departures++; // pops the target car, it gets departures then leave

    // 3. Push the moved cars back in. Each will be counted as arrival again

    while (temp.length > 0) {
      const car = temp.pop(); // pops each car in temp
      garage.push(car); //  push it back to the stack
      records[car].arrivals++; // each gets arrival
    }

    let message = plate + " left.";
    if (movedCars.length > 0) {
      message += " " + movedCars.length + " car(s) (" + movedCars.join(", ") +
                 ") were moved out (departure) and returned (arrival) in their original order.";
    }
    return { ok: true, message: message, moved: movedCars };
  }

  function getStatus(plate) { // this returns "parked" if the plate is in the stack, otherwise "left".
    return garage.includes(plate) ? "Parked" : "Left";
  }

  function resetGarage() { // empties both variables
    garage = [];
    records = {};
  }

  
  // PART 3: THE STACK AND TEMPORARY STACK
  
  const GX = 225;     // x position of the garage stack
  const TX = 535;     // x position of the temporary stack
  const ROAD = -49;   // y position of the driveway above the stacks
  const SPEED = 1.1;  // how fast cars drive 
  const YELLOW = "#E6D316";   
  const ORANGE = "#f08a3c";
  const PALETTE = ["#d94f4f", "#3b8bd4", "#3fae7a", "#E6D316", "#9b6bd6", "#f08a3c", "#e86fa8", "#2fb5c4"]; // list of the car colors

  // The same plate always gets the same color
  function colorFor(plate) { // Hashes the plate into a number from 0 to 7 and returns that palette color.
    let h = 0;
    for (const ch of plate) h = (h * 31 + ch.charCodeAt(0)) % PALETTE.length;
    return PALETTE[h];
  }

  // y position of slot number i 
  function slotY(i) {
    return 438 - 44 * i;
  }

  // One car row: the car (seen from above) on the left, the plate tag on the right.
  // opts.angle is the direction the car's nose points:
  //   0 = right, 90 = down (parked, nose toward the closed end), 180 = left, -90 = up.
  function carSvg(plate, x, y, opts) {
    const angle = opts.angle === undefined ? 90 : opts.angle;
    let h = "";
    if (opts.target) {   // white outline around the car that wants to leave
      h += '<rect x="' + (x - 2) + '" y="' + (y - 2) + '" width="172" height="44" rx="6" fill="none" stroke="#ffffff" stroke-width="2"/>';
    }
    // the car is drawn facing right, then turned around its own center
    h += '<g transform="translate(' + (x + 30) + ' ' + (y + 20) + ') rotate(' + angle + ')">' +
         '<use href="#car" x="-20" y="-10" width="40" height="20" style="color:' + colorFor(plate) + '"/></g>';
    h += '<rect x="' + (x + 62) + '" y="' + (y + 10) + '" width="88" height="20" rx="4" fill="#f3f0e0"/>';
    h += '<text x="' + (x + 106) + '" y="' + (y + 25) + '" font-size="12" font-weight="700" text-anchor="middle" fill="#1a1400">' + plate + '</text>';
    return h;
  }

  // The empty frame of one stack: title, walls, base, and 10 dashed slots
  function columnSvg(x, color, title, badge) {
    let s = "";
    // lighter backing panel so the slots stand out from the black background
    s += '<rect x="' + (x - 6) + '" y="36" width="180" height="446" fill="#1a1410"/>';
    // sign board with the title (the garage also gets a blue "P" parking badge)
    s += '<rect x="' + (x - 6) + '" y="-2" width="180" height="34" rx="6" fill="#241c14" stroke="' + color + '" stroke-width="1.5"/>';
    if (badge) {
      s += '<circle cx="' + (x + 12) + '" cy="15" r="10" fill="#2a6fd1"/>';
      s += '<text x="' + (x + 12) + '" y="19.5" font-size="13" font-weight="700" text-anchor="middle" fill="#ffffff">P</text>';
    }
    s += '<text x="' + (x + 84) + '" y="14" font-size="12" font-weight="700" text-anchor="middle" fill="#f3e9c8">' + title + '</text>';
    s += '<text x="' + (x + 84) + '" y="27" font-size="10" text-anchor="middle" fill="#a8996a">\u2195 push and pop at the top</text>';
    s += '<line x1="' + (x - 6) + '" y1="36" x2="' + (x - 6) + '" y2="482" stroke="#6b5a1a" stroke-width="2"/>';
    s += '<line x1="' + (x + 174) + '" y1="36" x2="' + (x + 174) + '" y2="482" stroke="#6b5a1a" stroke-width="2"/>';
    s += '<rect x="' + (x - 12) + '" y="482" width="192" height="8" fill="' + color + '"/>';
    for (let i = 0; i < MAX; i++) {
      // painted bay line above each slot
      s += '<line x1="' + (x - 6) + '" y1="' + (slotY(i) - 2) + '" x2="' + (x + 174) + '" y2="' + (slotY(i) - 2) + '" stroke="#d9c84a" stroke-opacity=".4" stroke-width="2"/>';
      // painted bay number outside the right wall
      s += '<text x="' + (x + 182) + '" y="' + (slotY(i) + 25) + '" font-size="10" font-weight="700" fill="#a8996a">P' + (i + 1) + '</text>';
    }
    s += '<text x="' + (x + 84) + '" y="510" font-size="12" text-anchor="middle" fill="#a8996a">Bottom (closed end)</text>';
    return s;
  }

  // view 
  function drawStacks(view) {
    const g = view.garage || [];
    const t = view.temp   || [];

    let s = '<svg viewBox="0 -68 880 588" role="img" aria-label="Vertical stack of parked cars with a temporary stack beside it">';

    // The car drawing, defined once and reused for every plate

    s += '<defs><symbol id="car" viewBox="0 0 60 30">' +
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
         '</symbol>' +
         '<pattern id="stripes" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
         '<rect width="8" height="16" fill="#d94f4f"/><rect x="8" width="8" height="16" fill="#f3f0e0"/>' +
         '</pattern></defs>';

    // The driveway above the stacks, where cars drive in and out
    s += '<rect x="20" y="-53" width="840" height="48" rx="8" fill="#2b2622"/>';
    s += '<line x1="30" y1="-29" x2="850" y2="-29" stroke="#E6D316" stroke-width="2" stroke-dasharray="18 14" opacity=".5"/>';
    s += '<text x="30" y="-60" font-size="11" font-weight="700" fill="#a8996a">ENTRANCE →</text>';
    s += '<text x="850" y="-60" font-size="11" font-weight="700" text-anchor="end" fill="#a8996a">EXIT →</text>';

    // Garage stack
    s += columnSvg(GX, YELLOW, "Garage stack", true);
    g.forEach(function (plate, i) {
      s += carSvg(plate, GX, slotY(i), { target: plate === view.target });
    });
    if (g.length === 0) {
      s += '<text x="' + (GX + 10) + '" y="' + (slotY(0) + 25) + '" font-size="12" fill="#6b5d3a">empty</text>';
    } else {
      s += '<text x="' + (GX - 10) + '" y="' + (slotY(g.length - 1) + 25) + '" font-size="11" font-weight="700" text-anchor="end" fill="' + YELLOW + '">TOP \u25b6</text>';
    }

    // Entrance barrier (down when the garage is full, raised otherwise) and the live sign
    const isFull = g.length >= MAX;
    s += '<rect x="' + (GX - 18) + '" y="30" width="10" height="14" rx="2" fill="#3a2f24"/>';
    if (isFull) {
      s += '<rect x="' + (GX - 16) + '" y="34" width="190" height="6" fill="url(#stripes)"/>';
    } else {
      s += '<rect x="' + (GX - 16) + '" y="0" width="6" height="34" fill="url(#stripes)"/>';
    }
    s += '<rect x="' + (GX + 182) + '" y="6" width="84" height="28" rx="6" fill="#0b0707" stroke="#4a4030"/>';
    s += '<text x="' + (GX + 224) + '" y="25" font-size="12" font-weight="700" text-anchor="middle" fill="' + (isFull ? "#ff8a80" : "#7be495") + '">' +
         (isFull ? "FULL" : "SPACES " + (MAX - g.length)) + '</text>';

    // Temporary stack
    s += columnSvg(TX, ORANGE, "Temporary stack (street)");
    t.forEach(function (plate, i) {
      s += carSvg(plate, TX, slotY(i), {});
    });
    if (t.length === 0) {
      s += '<text x="' + (TX + 10) + '" y="' + (slotY(0) + 25) + '" font-size="12" fill="#6b5d3a">empty</text>';
    } else {
      s += '<text x="' + (TX - 10) + '" y="' + (slotY(t.length - 1) + 25) + '" font-size="11" font-weight="700" text-anchor="end" fill="' + ORANGE + '">TOP \u25b6</text>';
    }

    // The car that is driving right now, drawn last so it is on top
    if (view.moving) {
      s += carSvg(view.moving.plate, view.moving.x, view.moving.y, { angle: view.moving.a });
    }

    s += '</svg>';
    lot.innerHTML = s;
  }


  // PART 4: SCREEN 
  
  const form       = document.getElementById("ctl");
  const plateInput = document.getElementById("plate");
  const outBox     = document.getElementById("out");
  const occBadge   = document.getElementById("occ");
  const resetBtn   = document.getElementById("reset");
  const lot        = document.getElementById("lot");
  const tbody      = document.querySelector("#rec tbody");
  const submitBtn  = form.querySelector('button[type="submit"]');

  // Final result message
  function showMessage(result) {
    outBox.hidden = false;
    outBox.textContent = result.message;
    outBox.classList.toggle("err", !result.ok);
    plateInput.setAttribute("aria-invalid", result.ok ? "false" : "true");   // red border on the input
  }

  // A plain step message used during the animation
  function say(text) {
    outBox.hidden = false;
    outBox.textContent = text;
    outBox.classList.remove("err");
  }

  // Draws the Records table.
  function renderRecords(data, parked) {
    data   = data   || records;
    parked = parked || garage;
    tbody.innerHTML = "";
    for (const plate in data) {
      const row = document.createElement("tr");
      const state = parked.includes(plate) ? "Parked" : "Left";
      const values = [plate, data[plate].arrivals, data[plate].departures, state];
      values.forEach(function (value, col) {
        const cell = document.createElement("td");
        cell.textContent = value;
        if (col === 3) cell.className = "st " + (state === "Parked" ? "in" : "gone");   // your green / muted status colors
        row.appendChild(cell);
      });
      tbody.appendChild(row);
    }
  }

  function render() {
    drawStacks({ garage: garage });
    renderRecords();
    occBadge.textContent = "Occupied " + garage.length + " / " + MAX;
  }


  // PART 5: ANIMATIONS
  const sleep = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  };
  let busy = false;   // true while an animation runs

  // Drives one car along a list of points, e.g. [{x, y, a}, {x, y, a}, ...].
  // "a" is the direction the car's nose points (0 = right, 90 = down, 180 = left).
  // Two points at the same x and y with different "a" make the car turn on the spot.
  // "view" is everything else on screen (the stacks) while the car moves.
  function driveAlong(plate, points, view) {
    return new Promise(function (resolve) {
      // "cost" of each piece of the path: the distance driven, plus extra time for turning
      const lens = [];
      let total = 0;
      for (let i = 1; i < points.length; i++) {
        const turn = Math.abs((points[i].a || 0) - (points[i - 1].a || 0));
        const len = Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y) + turn * 3;
        lens.push(len);
        total += len;
      }
      const duration = Math.max(350, total / SPEED);
      const start = performance.now();

      function frame(now) {
        const t = Math.min(1, (now - start) / duration);
        let dist = t * total;

        // find which straight piece the car is on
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

        drawStacks(Object.assign({}, view, { moving: { plate: plate, x: x, y: y, a: angle } }));

        if (t < 1) {
          requestAnimationFrame(frame);
        } else {
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  // A new car drives in along the driveway, then down onto the top of the stack
  async function animateArrival(plate, before) {
    const slot = before.length;   // the slot the car will park in
    say(plate + " drives in and is pushed onto the top of the stack.");
    await driveAlong(plate, [
      { x: -180, y: ROAD, a: 0 },          // drives in from the left, nose right
      { x: GX,   y: ROAD, a: 0 },
      { x: GX,   y: ROAD, a: 90 },         // turns to face down
      { x: GX,   y: slotY(slot), a: 90 }   // drives down into its slot
    ], { garage: before });
  }

  // The garage is full: the car drives in, is blocked at the entrance, then drives out to the exit
  async function animateTurnedAway(plate) {
    say(plate + " drives in, but the garage is full (" + MAX + "/" + MAX + ").");
    await driveAlong(plate, [
      { x: -180, y: ROAD, a: 0 },
      { x: GX,   y: ROAD, a: 0 }
    ], { garage: garage });

    say("No free slot, so " + plate + " is turned away and drives out to the exit.");
    await sleep(800);
    await driveAlong(plate, [
      { x: GX,  y: ROAD, a: 0 },
      { x: 920, y: ROAD, a: 0 }
    ], { garage: garage });
  }

  // "before" is a copy of the garage and "recBefore" a copy of the records,
  // both taken BEFORE depart() changed them. The animation replays the counts
  // one step at a time, so the Records table changes while the cars move.
  async function animateDeparture(before, plate, recBefore) {
    const g = [...before];
    const t = [];
    const rec = recBefore;
    const idx = before.indexOf(plate);

    // 1. Highlight the car that wants to leave
    drawStacks({ garage: g, temp: t, target: plate });
    renderRecords(rec, g);
    say(plate + " wants to leave, but cars above it are in the way.");
    await sleep(900);

    // 2. Pop each blocking car, drive it to the temporary stack, push it
    while (g[g.length - 1] !== plate) {
      const car  = g.pop();
      const from = slotY(g.length);   // the slot it just left
      const to   = slotY(t.length);   // the slot it will take in the temporary stack
      rec[car].departures++;          // it left the garage, so it counts as a departure
      renderRecords(rec, g);
      say("Pop " + car + " from the garage (departure) and drive it to the temporary stack (push).");
      await driveAlong(car, [
        { x: GX, y: from, a: 90 },   // backs out of the dead-end lane, nose still down
        { x: GX, y: ROAD, a: 90 },
        { x: GX, y: ROAD, a: 0 },    // turns to face right
        { x: TX, y: ROAD, a: 0 },    // drives along the driveway
        { x: TX, y: ROAD, a: 90 },   // turns to face down
        { x: TX, y: to,   a: 90 }    // drives down into the temporary stack
      ], { garage: g, temp: t, target: plate });
      t.push(car);
      drawStacks({ garage: g, temp: t, target: plate });
      await sleep(150);
    }

    // 3. The target is on top now, so it pops and drives away
    g.pop();
    rec[plate].departures++;
    renderRecords(rec, g);
    say(plate + " is on top now, so it pops (departure) and drives away.");
    await driveAlong(plate, [
      { x: GX,  y: slotY(idx), a: 90 },   // backs out of its slot
      { x: GX,  y: ROAD, a: 90 },
      { x: GX,  y: ROAD, a: 0 },          // turns to face right
      { x: 920, y: ROAD, a: 0 }           // drives off to the exit
    ], { garage: g, temp: t });
    await sleep(300);

    // 4. Pop each car off the temporary stack, drive it back, push it into the garage
    while (t.length > 0) {
      const car  = t.pop();
      const from = slotY(t.length);   // the slot it just left
      const to   = slotY(g.length);   // the slot it will take in the garage
      say("Pop " + car + " from the temporary stack and drive it back into the garage (arrival).");
      await driveAlong(car, [
        { x: TX, y: from, a: 90 },   // backs out of the temporary stack
        { x: TX, y: ROAD, a: 90 },
        { x: TX, y: ROAD, a: 180 },  // turns to face left
        { x: GX, y: ROAD, a: 180 },  // drives back along the driveway
        { x: GX, y: ROAD, a: 90 },   // turns to face down
        { x: GX, y: to,   a: 90 }    // drives down into the garage
      ], { garage: g, temp: t });
      g.push(car);
      rec[car].arrivals++;            // it entered the garage again, so it counts as an arrival
      drawStacks({ garage: g, temp: t });
      renderRecords(rec, g);
      await sleep(150);
    }
  }

  
  // PART 6: EVENTS
  
  form.addEventListener("submit", async function (event) {
    event.preventDefault();   // stop the page from reloading
    if (busy) return;

    const mode = document.querySelector('input[name="act"]:checked').value;
    let result;

    if (mode === "a") {
      result = arrive(plateInput.value);

      if (result.ok) {
        const before = garage.slice(0, -1);   // the garage without the new car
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
      const before    = [...garage];
      const recBefore = JSON.parse(JSON.stringify(records));   // copy of the counts before depart() changes them
      const plate     = cleanPlate(plateInput.value);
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

  render();   // draw the empty stacks when the page loads

})();