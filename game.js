(() => {
    const $ = id => document.getElementById(id);
    const canvas = $('board');
    const ctx = canvas.getContext('2d');
    const width = 1000;
    const height = 620;
    const names = ['sys_cache', 'net_sync', 'audio_daemon', 'kernel_task', 'cloud_agent', 'update_mgr', 'telemetry', 'auth_guard', 'proc_watch', 'dns_relay', 'gpu_sched', 'backupd'];
    const config = {
        0: { count: 4, threats: 2, time: 0, blockers: 0 },
        1: { count: 9, threats: 3, time: 0, blockers: 0 },
        2: { count: 12, threats: 5, time: 55, blockers: 3 },
        3: { count: 16, threats: 7, time: 45, blockers: 5 },
        4: { count: 16, threats: 8, time: 35, blockers: 7 }
    };
    let level = 0;
    let items = [];
    let blockers = [];
    let score = 0;
    let integrity = 100;
    let time = 0;
    let elapsed = 0;
    let active = false;
    let won = false;
    let last = 0;
    let notice = '';
    let noticeAt = 0;

    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    function setup(nextLevel) {
        level = nextLevel;
        const settings = config[level];
        const threats = shuffle([...Array(settings.count).keys()]).slice(0, settings.threats);
        items = Array.from({ length: settings.count }, (_, i) => ({
            x: 130 + (i % 4) * 245,
            y: 125 + Math.floor(i / 4) * 145,
            w: 190,
            h: 100,
            bad: threats.includes(i),
            done: false,
            name: names[(i * 3 + level * 2) % names.length],
            pid: 1000 + Math.floor(Math.random() * 8000)
        }));
        blockers = Array.from({ length: settings.blockers }, (_, i) => ({
            x: 100 + (i % 5) * 200,
            y: 125 + (i % 4) * 115,
            velocity: (i % 2 ? 1 : -1) * (1.4 + i * 0.3)
        }));
        score = 0;
        integrity = 100;
        time = settings.time;
        elapsed = 0;
        active = true;
        won = false;
        notice = '';
        $('lv').textContent = level === 0 ? 'TUTORIAL' : `0${level} / 04`;
        $('threats').textContent = `0 / ${settings.threats}`;
        $('score').textContent = '0000';
        $('integrity').textContent = '100%';
        $('timer').textContent = settings.time ? `${settings.time}s` : '∞';
        $('next').hidden = true;
        $('next').textContent = level === 0 ? 'START LEVEL 1 →' : 'NEXT LEVEL →';
        $('guide').hidden = level !== 0;
        updateGuide();
    }

    function start(nextLevel) {
        $('menu').hidden = true;
        $('game').hidden = false;
        setup(nextLevel);
    }

    function remainingThreats() {
        return items.filter(item => item.bad && !item.done).length;
    }

    function updateGuide() {
        if (level !== 0) return;
        const remaining = remainingThreats();
        if (remaining === 2) {
            $('guideStep').textContent = 'STEP 1 / 3';
            $('guideText').textContent = 'DEMO: Read each card status. Find a bot marked ANOMALY DETECTED, then click it to quarantine.';
        } else if (remaining === 1) {
            $('guideStep').textContent = 'STEP 2 / 3';
            $('guideText').textContent = 'Good scan. Quarantine the remaining bot; leave cards marked NORMAL ACTIVITY untouched.';
        } else {
            $('guideStep').textContent = 'STEP 3 / 3';
            $('guideText').textContent = 'Tutorial complete. You have quarantined every bot. Start Level 1 to begin the mission.';
        }
    }

    function finish(success) {
        active = false;
        won = success;
        if (success && level < 4) $('next').hidden = false;
        updateGuide();
    }

    function choose(item) {
        if (!active || item.done) return;
        item.done = true;
        if (item.bad) {
            score += 250;
            $('threats').textContent = `${config[level].threats - remainingThreats()} / ${config[level].threats}`;
            notice = 'BOT QUARANTINED';
        } else {
            integrity -= level >= 3 ? 15 : level === 2 ? 20 : 25;
            score = Math.max(0, score - 75);
            notice = 'FALSE POSITIVE — NORMAL PROCESS';
        }
        $('score').textContent = String(score).padStart(4, '0');
        $('integrity').textContent = `${Math.max(0, integrity)}%`;
        noticeAt = elapsed + 1.2;
        updateGuide();
        if (remainingThreats() === 0) finish(true);
        else if (integrity <= 0) finish(false);
    }

    canvas.addEventListener('click', event => {
        if (!active) return;
        const rect = canvas.getBoundingClientRect();
        const mouseX = (event.clientX - rect.left) * width / rect.width;
        const mouseY = (event.clientY - rect.top) * height / rect.height;
        for (const item of items) {
            if (mouseX > item.x - item.w / 2 && mouseX < item.x + item.w / 2 &&
                mouseY > item.y - item.h / 2 && mouseY < item.y + item.h / 2) {
                choose(item);
                break;
            }
        }
    });

    window.addEventListener('keydown', event => {
        if (event.key.toLowerCase() === 'r' && !$('game').hidden) setup(level);
    });

    function update(delta) {
        if (!active) return;
        elapsed += delta;
        if (level >= 2) {
            time -= delta;
            $('timer').textContent = `${Math.max(0, time).toFixed(1)}s`;
            blockers.forEach(blocker => {
                blocker.x += blocker.velocity;
                if (blocker.x < 90 || blocker.x > 910) blocker.velocity *= -1;
            });
            if (time <= 0) finish(false);
        }
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        const background = ctx.createLinearGradient(0, 0, 0, height);
        background.addColorStop(0, '#102431');
        background.addColorStop(1, '#071119');
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = 'rgba(85,160,174,.13)';
        for (let x = 20; x < width; x += 30) {
            ctx.beginPath();
            ctx.moveTo(x, 20);
            ctx.lineTo(x, height - 20);
            ctx.stroke();
        }
        for (let y = 20; y < height; y += 30) {
            ctx.beginPath();
            ctx.moveTo(20, y);
            ctx.lineTo(width - 20, y);
            ctx.stroke();
        }

        ctx.fillStyle = '#a7c1ca';
        ctx.font = '12px monospace';
        ctx.fillText(level === 0 ? 'TRAINING / PROCESS INSPECTION' :
            level === 1 ? 'SANDBOX 01 / PROCESS INSPECTION' :
            level === 2 ? 'LIVE NETWORK / THREAT CONTAINMENT' :
            level === 3 ? 'SECTOR 03 / ADVANCED SWEEP' : 'CORE NETWORK / FINAL DEFENSE', 28, 34);

        items.forEach(item => {
            ctx.fillStyle = item.done ? (item.bad ? '#17473f' : '#49333a') : '#142b37';
            ctx.strokeStyle = item.done ? (item.bad ? '#52d7ad' : '#e47b82') :
                (item.bad && level !== 1 ? '#d45c70' : '#365666');
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(item.x - item.w / 2, item.y - item.h / 2, item.w, item.h, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#7fa1ae';
            ctx.font = '10px monospace';
            ctx.fillText(item.done ? (item.bad ? 'QUARANTINED' : 'FALSE POSITIVE') :
                `PID ${item.pid}`, item.x - item.w / 2 + 13, item.y - item.h / 2 + 19);
            ctx.fillStyle = '#e6f1f3';
            ctx.font = 'bold 15px monospace';
            ctx.fillText(item.name, item.x - item.w / 2 + 13, item.y - 2);
            ctx.fillStyle = item.done ? '#91aaa9' : (item.bad ? '#ff8790' : '#83b7a8');
            ctx.font = '10px monospace';
            ctx.fillText(item.done ? 'ENTRY CLOSED' :
                (item.bad ? 'ANOMALY DETECTED' : 'NORMAL ACTIVITY'),
            item.x - item.w / 2 + 13, item.y + item.h / 2 - 14);
            ctx.fillStyle = item.bad && !item.done ? '#ff6478' : '#57d3b4';
            ctx.beginPath();
            ctx.arc(item.x + item.w / 2 - 18, item.y - item.h / 2 + 18, 5, 0, 7);
            ctx.fill();
        });

        blockers.forEach(blocker => {
            ctx.fillStyle = '#f3b75f';
            ctx.shadowColor = '#f3b75f';
            ctx.shadowBlur = 12;
            ctx.fillRect(blocker.x - 65, blocker.y - 6, 130, 12);
            ctx.shadowBlur = 0;
        });
        if (level >= 2) {
            ctx.fillStyle = '#f3b75f';
            ctx.font = '10px monospace';
            ctx.fillText('MOVING FIREWALL BARRIERS', 760, 34);
        }
        if (notice && elapsed < noticeAt) {
            ctx.fillStyle = '#ffce83';
            ctx.font = 'bold 14px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(notice, 500, 600);
            ctx.textAlign = 'left';
        }
        if (!active) {
            ctx.fillStyle = 'rgba(3,9,15,.83)';
            ctx.fillRect(0, 0, width, height);
            ctx.textAlign = 'center';
            ctx.fillStyle = won ? '#57e4d0' : '#ff7785';
            ctx.font = 'bold 40px sans-serif';
            ctx.fillText(won ? (level === 0 ? 'TUTORIAL COMPLETE' : 'ALL THREATS QUARANTINED') :
                'MISSION FAILED', 500, 285);
            ctx.fillStyle = '#dce9ec';
            ctx.font = '15px monospace';
            ctx.fillText(won ? (level === 0 ? 'DEMO COMPLETE · READY FOR LEVEL 1' : 'NETWORK CLEAN · SYSTEM SECURE') :
                'THREAT ESCAPED OR INTEGRITY DEPLETED', 500, 323);
            ctx.textAlign = 'left';
        }
    }

    function loop(timestamp) {
        const delta = Math.min(0.05, (timestamp - last) / 1000 || 0);
        last = timestamp;
        update(delta);
        draw();
        requestAnimationFrame(loop);
    }

    $('start').onclick = () => start(0);
    $('skipTutorial').onclick = () => start(1);
    $('help').onclick = () => { $('helpText').hidden = !$('helpText').hidden; };
    $('restartTop').onclick = () => {
        if (!$('game').hidden) setup(level);
        else start(0);
    };
    $('menuBtn').onclick = () => {
        $('game').hidden = true;
        $('menu').hidden = false;
        active = false;
    };
    $('next').onclick = () => {
        if (level < 4) setup(level === 0 ? 1 : level + 1);
    };
    requestAnimationFrame(loop);
})();
