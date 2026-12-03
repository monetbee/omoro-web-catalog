// Language switching functionality
let currentLang = 'en';
let requestedLang = localStorage.getItem('omoroLang') === 'jp' ? 'jp' : 'en';
let japaneseContent;
let japaneseContentRequest;
let englishContent;
let englishContentRequest;

// Set initial language on page load
document.addEventListener('DOMContentLoaded', () => {
    setLanguage(requestedLang);
    setupLanguageToggle();
    setupFormValidation();
    setupScrollAnimations();
    setupSmoothScroll();
    setupDontTouchInteraction();
    setupSurpriseInteractions();
    setupCreativeLab();
});

function setupLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        langToggle.addEventListener('click', () => {
            requestedLang = requestedLang === 'en' ? 'jp' : 'en';
            setLanguage(requestedLang);
        });
    }
}

function setupDontTouchInteraction() {
    const hero = document.querySelector('.hero');
    const character = document.querySelector('[data-dont-touch]');
    const surprises = hero && hero.querySelector('.hero-surprises');
    const drawing = character && character.querySelector('.dont-touch__drawing');
    const towelRift = hero && hero.querySelector('.dont-touch__towel-rift');
    const towelRiftButton = towelRift && towelRift.querySelector('[data-towel-rift]');
    const towel = hero && hero.querySelector('[data-dont-touch-towel]');
    const status = hero && hero.querySelector('[data-dont-touch-status]');
    if (!hero || !surprises || !character || !drawing || !towelRift || !towelRiftButton || !towel || !status) return;

    const pupils = character.querySelector('.dont-touch__pupils');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = new Set();
    const mobileLayout = window.matchMedia('(max-width: 768px)');
    let state = 'dry';
    let towelDrag;
    let towelX = 0;
    let towelY = 0;
    let wipeProgress = 0;
    let wipeAnnounced = false;

    const positionTowelRift = () => {
        if (!mobileLayout.matches) {
            towelRift.style.removeProperty('top');
            towelRift.style.removeProperty('bottom');
            return;
        }

        const cta = hero.querySelector('.hero-cta');
        if (!cta) return;
        const stageBounds = surprises.getBoundingClientRect();
        const characterBounds = character.getBoundingClientRect();
        const ctaBounds = cta.getBoundingClientRect();
        const riftHeight = towelRift.getBoundingClientRect().height;
        const targetTop = Math.min(
            Math.max(characterBounds.top - 46, ctaBounds.bottom + 14),
            stageBounds.bottom - riftHeight - 12
        );
        towelRift.style.bottom = 'auto';
        towelRift.style.top = `${Math.max(0, targetTop - stageBounds.top)}px`;
    };

    positionTowelRift();
    window.addEventListener('resize', positionTowelRift, { passive: true });
    window.addEventListener('omoro:languagechange', positionTowelRift);

    if (!reducedMotion && pupils) {
        hero.addEventListener('pointermove', event => {
            if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;

            const bounds = character.getBoundingClientRect();
            const centerX = bounds.left + bounds.width / 2;
            const centerY = bounds.top + bounds.height / 2;
            const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);
            character.classList.toggle('is-curious', distance < 240);
            pupils.style.setProperty('--look-x', `${Math.max(-3, Math.min(3, (event.clientX - centerX) / 34))}px`);
            pupils.style.setProperty('--look-y', `${Math.max(-3, Math.min(3, (event.clientY - centerY) / 34))}px`);
        });

        hero.addEventListener('pointerleave', () => {
            character.classList.remove('is-curious');
            pupils.style.removeProperty('--look-x');
            pupils.style.removeProperty('--look-y');
        });
    }

    const setState = nextState => {
        state = nextState;
        surprises.dataset.dontTouchState = nextState;
    };

    const setStatus = key => {
        status.textContent = getInteractionText(`surprises.${key}`);
    };

    const schedule = (callback, delay) => {
        const timer = window.setTimeout(() => {
            timers.delete(timer);
            callback();
        }, reducedMotion ? 0 : delay);
        timers.add(timer);
    };

    const clearTimers = () => {
        timers.forEach(timer => window.clearTimeout(timer));
        timers.clear();
    };

    const hideTowel = () => {
        surprises.classList.remove('is-towel-revealed');
        towel.classList.remove('is-dragging');
        towel.hidden = true;
        towel.style.removeProperty('left');
        towel.style.removeProperty('top');
        towelX = 0;
        towelY = 0;
    };

    const revealTowel = () => {
        surprises.classList.add('is-towel-revealed');
        if (towel.hidden) {
            towel.hidden = false;
            const stageBounds = surprises.getBoundingClientRect();
            const riftBounds = towelRift.getBoundingClientRect();
            towelX = riftBounds.left - stageBounds.left + riftBounds.width / 2 - towel.offsetWidth / 2;
            const belowRift = riftBounds.bottom - stageBounds.top + 10;
            const bottomLimit = stageBounds.height - towel.offsetHeight - 14;
            towelY = belowRift <= bottomLimit
                ? belowRift
                : Math.max(0, riftBounds.top - stageBounds.top - towel.offsetHeight + 16);
            towel.style.left = `${towelX}px`;
            towel.style.top = `${towelY}px`;
        }
    };

    const finishDrying = () => {
        if (state !== 'wet') return;
        const returnFocus = document.activeElement === towel;
        if (towelDrag) {
            const pointerId = towelDrag.pointerId;
            towelDrag = undefined;
            if (towel.hasPointerCapture(pointerId)) towel.releasePointerCapture(pointerId);
        }
        setState('dry');
        character.classList.remove('is-wet', 'is-wiping');
        character.classList.add('is-dry-happy');
        character.style.setProperty('--wetness', '0');
        wipeProgress = 0;
        setStatus('dryStatus');
        hideTowel();
        if (returnFocus) character.focus();
        schedule(() => {
            character.classList.remove('is-dry-happy');
            character.style.removeProperty('--wetness');
            status.textContent = '';
        }, 850);
    };

    const startDrop = () => {
        if (state !== 'dry' && state !== 'wet') return;
        clearTimers();
        towelDrag = undefined;
        towel.classList.remove('is-dragging');
        hideTowel();
        wipeAnnounced = false;
        wipeProgress = 0;
        character.style.removeProperty('--wetness');
        character.classList.remove('is-wet', 'is-wiping', 'is-dry-happy', 'is-startled', 'is-falling', 'is-splashed', 'is-returning');
        character.classList.add('is-suspense');
        character.disabled = true;
        surprises.classList.remove('is-bucket-active', 'is-splash-active');
        setState('splash');
        setStatus('splashStart');

        schedule(() => {
            character.classList.remove('is-suspense');
            character.classList.add('is-startled');
            schedule(() => {
                character.classList.remove('is-startled');
                character.classList.add('is-falling');
                surprises.classList.add('is-bucket-active');
                schedule(() => {
                    character.classList.remove('is-falling');
                    character.classList.add('is-splashed');
                    surprises.classList.add('is-splash-active');
                    setStatus('splashImpact');
                    schedule(() => {
                        character.classList.remove('is-splashed');
                        character.classList.add('is-returning');
                        surprises.classList.remove('is-splash-active');
                        schedule(() => {
                            character.classList.remove('is-returning');
                            character.classList.add('is-wet');
                            surprises.classList.remove('is-bucket-active');
                            character.disabled = false;
                            setState('wet');
                            setStatus('wetStatus');
                        }, 520);
                    }, 560);
                }, 640);
            }, 240);
        }, 420);
    };

    character.addEventListener('click', startDrop);

    towelRiftButton.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') revealTowel();
    });
    towelRiftButton.addEventListener('focus', revealTowel);
    towelRiftButton.addEventListener('click', () => {
        revealTowel();
    });

    towel.addEventListener('pointerdown', event => {
        if (state === 'splash' || towel.hidden) return;
        event.preventDefault();
        const bounds = surprises.getBoundingClientRect();
        towelDrag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            lastX: event.clientX,
            lastY: event.clientY,
            stageWidth: bounds.width,
            stageHeight: bounds.height
        };
        towel.classList.add('is-dragging');
        towel.setPointerCapture(event.pointerId);
    });

    towel.addEventListener('pointermove', event => {
        if (!towelDrag || event.pointerId !== towelDrag.pointerId) return;
        const dx = event.clientX - towelDrag.startX;
        const dy = event.clientY - towelDrag.startY;
        towelX = Math.max(0, Math.min(towelDrag.stageWidth - towel.offsetWidth, towelX + dx));
        towelY = Math.max(0, Math.min(towelDrag.stageHeight - towel.offsetHeight, towelY + dy));
        towel.style.left = `${towelX}px`;
        towel.style.top = `${towelY}px`;
        towelDrag.startX = event.clientX;
        towelDrag.startY = event.clientY;

        if (state === 'wet') {
            const target = drawing.getBoundingClientRect();
            const towelBounds = towel.getBoundingClientRect();
            const centerX = towelBounds.left + towelBounds.width / 2;
            const centerY = towelBounds.top + towelBounds.height / 2;
            const overCharacter = centerX >= target.left && centerX <= target.right &&
                centerY >= target.top && centerY <= target.bottom;

            if (overCharacter) {
                const distance = Math.hypot(event.clientX - towelDrag.lastX, event.clientY - towelDrag.lastY);
                wipeProgress = Math.min(1, wipeProgress + distance / 150);
                character.style.setProperty('--wetness', String(1 - wipeProgress));
                character.classList.add('is-wiping');
                if (!wipeAnnounced) {
                    setStatus('wipeStatus');
                    wipeAnnounced = true;
                }
                if (wipeProgress >= 1) {
                    finishDrying();
                    return;
                }
            }
        }

        towelDrag.lastX = event.clientX;
        towelDrag.lastY = event.clientY;
    });

    const stopTowelDrag = event => {
        if (!towelDrag || event.pointerId !== towelDrag.pointerId) return;
        towelDrag = undefined;
        towel.classList.remove('is-dragging');
        character.classList.remove('is-wiping');
    };
    towel.addEventListener('pointerup', stopTowelDrag);
    towel.addEventListener('pointercancel', stopTowelDrag);
    towel.addEventListener('click', event => {
        if (event.detail === 0 && state === 'wet') finishDrying();
    });
}

function setupCreativeLab() {
    const workbench = document.querySelector('[data-lab-root]');
    if (!workbench) return;

    const preview = workbench.querySelector('[data-lab-site]');
    const stageButtons = Array.from(workbench.querySelectorAll('[data-lab-stage]'));
    const stageNumber = workbench.querySelector('[data-lab-stage-number]');
    const progress = workbench.querySelector('[data-lab-progress]');
    const intensity = workbench.querySelector('[data-lab-intensity]');
    const intensityValue = workbench.querySelector('#labIntensityValue');
    const interveneButton = workbench.querySelector('[data-lab-intervene]');
    const steepButton = workbench.querySelector('[data-lab-steep]');

    if (!preview || !stageButtons.length || !stageNumber || !progress || !intensity || !intensityValue || !interveneButton || !steepButton) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function setStage(value) {
        const stage = Math.max(1, Math.min(5, Number(value)));
        workbench.dataset.stage = String(stage);
        preview.dataset.stage = String(stage);
        stageButtons.forEach(button => {
            const selected = Number(button.dataset.labStage) === stage;
            button.setAttribute('aria-pressed', String(selected));
        });
        stageNumber.textContent = `${String(stage).padStart(2, '0')} / 05`;
        progress.style.width = `${stage * 20}%`;
        interveneButton.disabled = stage < 3;

        if (stage < 3) {
            preview.classList.remove('is-interrupted');
            interveneButton.setAttribute('aria-pressed', 'false');
        }

        if (stage < 4) {
            resetCursorResponse();
        }
    }

    function resetCursorResponse() {
        preview.style.removeProperty('--lab-cursor-x');
        preview.style.removeProperty('--lab-cursor-y');
        preview.style.removeProperty('--lab-away-x');
        preview.style.removeProperty('--lab-away-y');
        preview.style.removeProperty('--lab-gaze-x');
        preview.style.removeProperty('--lab-gaze-y');
    }

    function updateDirection() {
        const amount = Number(intensity.value);
        const offset = amount - 48;
        preview.style.setProperty('--lab-tilt', `${(offset * 0.09).toFixed(2)}deg`);
        preview.style.setProperty('--lab-shift', `${(offset * 0.22).toFixed(1)}px`);
        preview.style.setProperty('--lab-spacing', `${((amount / 100 - 0.48) * 0.08).toFixed(3)}em`);
        intensityValue.value = `${amount}%`;
        intensityValue.textContent = `${amount}%`;
    }

    stageButtons.forEach(button => {
        button.addEventListener('click', () => setStage(button.dataset.labStage));
    });

    intensity.addEventListener('input', updateDirection);

    interveneButton.addEventListener('click', () => {
        const interrupted = !preview.classList.contains('is-interrupted');
        preview.classList.toggle('is-interrupted', interrupted);
        interveneButton.setAttribute('aria-pressed', String(interrupted));
    });

    steepButton.addEventListener('click', () => {
        const steeping = !preview.classList.contains('is-steeping');
        preview.classList.toggle('is-steeping', steeping);
        steepButton.setAttribute('aria-pressed', String(steeping));
    });

    preview.addEventListener('pointermove', event => {
        if (reducedMotion.matches || Number(workbench.dataset.stage) < 4 ||
            (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;

        const bounds = preview.getBoundingClientRect();
        const horizontal = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
        const vertical = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
        preview.style.setProperty('--lab-cursor-x', `${(horizontal * 12).toFixed(1)}px`);
        preview.style.setProperty('--lab-cursor-y', `${(vertical * 9).toFixed(1)}px`);
        preview.style.setProperty('--lab-away-x', `${(-horizontal * 8).toFixed(1)}px`);
        preview.style.setProperty('--lab-away-y', `${(-vertical * 6).toFixed(1)}px`);
        preview.style.setProperty('--lab-gaze-x', `${(horizontal * 3).toFixed(1)}px`);
        preview.style.setProperty('--lab-gaze-y', `${(vertical * 3).toFixed(1)}px`);
    });

    preview.addEventListener('pointerleave', resetCursorResponse);
    setStage(1);
    updateDirection();
}

function getJapaneseText(path) {
    const text = path.split('.').reduce((value, key) => value && value[key], japaneseContent);
    if (typeof text !== 'string') throw new Error(`Missing Japanese content: ${path}`);
    return text;
}

function loadEnglishContent() {
    if (!englishContentRequest) {
        englishContentRequest = fetch('content/en.json', { cache: 'no-cache' }).then(response => {
            if (!response.ok) throw new Error(`English content request failed: ${response.status}`);
            return response.json();
        }).then(content => {
            englishContent = content;
        }).catch(error => {
            englishContentRequest = undefined;
            throw error;
        });
    }
    return englishContentRequest;
}

function getEnglishText(path) {
    const text = path.split('.').reduce((value, key) => value && value[key], englishContent);
    if (typeof text !== 'string') throw new Error(`Missing English content: ${path}`);
    return text;
}

function getInteractionText(path) {
    return currentLang === 'jp' ? getJapaneseText(path) : getEnglishText(path);
}

function setupSurpriseInteractions() {
    const rifts = Array.from(document.querySelectorAll('[data-rift]'));
    const hero = document.querySelector('.hero');
    const trigger = document.querySelector('[data-surprise="tetris"]');
    const dialog = document.getElementById('tetrisDialog');
    const canvas = document.getElementById('tetrisBoard');
    const status = document.getElementById('tetrisStatus');
    const scoreOutput = document.getElementById('tetrisScore');
    const linesOutput = document.getElementById('tetrisLines');
    const restartButton = document.querySelector('[data-game-restart]');
    const closeButton = document.querySelector('[data-close-game]');

    if (!hero || !trigger || !dialog || !canvas || !status || !scoreOutput || !linesOutput || !restartButton || !closeButton) return;

    const revealTimers = new WeakMap();
    const setRiftOpen = (rift, open) => {
        rift.classList.toggle('is-open', open);
        rift.setAttribute('aria-pressed', String(rift.classList.contains('is-held')));
    };

    rifts.forEach(rift => {
        rift.addEventListener('click', () => {
            if (rift === trigger) return;
            const held = !rift.classList.contains('is-held');
            rift.classList.toggle('is-held', held);
            rift.classList.remove('is-spooked');
            setRiftOpen(rift, held);
        });
        rift.addEventListener('focus', () => setRiftOpen(rift, true));
        rift.addEventListener('blur', () => {
            if (!rift.classList.contains('is-held')) setRiftOpen(rift, false);
        });
    });

    document.addEventListener('pointermove', event => {
        if (dialog.open || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
        const heroBounds = hero.getBoundingClientRect();
        const insideHero = event.clientX >= heroBounds.left && event.clientX <= heroBounds.right &&
            event.clientY >= heroBounds.top && event.clientY <= heroBounds.bottom;

        rifts.forEach(rift => {
            if (!insideHero) {
                if (!rift.classList.contains('is-held') && document.activeElement !== rift) setRiftOpen(rift, false);
                return;
            }

            const bounds = rift.getBoundingClientRect();
            const dx = Math.max(bounds.left - event.clientX, 0, event.clientX - bounds.right);
            const dy = Math.max(bounds.top - event.clientY, 0, event.clientY - bounds.bottom);
            const distance = Math.hypot(dx, dy);
            const nearby = distance < 118;
            if (!rift.classList.contains('is-held') && document.activeElement !== rift) setRiftOpen(rift, nearby);

            if (rift.dataset.rift === 'visitor' && nearby) {
                const centerX = bounds.left + bounds.width / 2;
                const centerY = bounds.top + bounds.height / 2;
                const gaze = rift.querySelector('.odd-fellow__pupils');
                if (gaze) {
                    gaze.style.setProperty('--gaze-x', `${Math.max(-4, Math.min(4, (event.clientX - centerX) / 18))}px`);
                    gaze.style.setProperty('--gaze-y', `${Math.max(-4, Math.min(4, (event.clientY - centerY) / 18))}px`);
                }

                if (distance < 19 && !revealTimers.has(rift)) {
                    rift.classList.add('is-spooked');
                    const timer = setTimeout(() => {
                        rift.classList.remove('is-spooked');
                        revealTimers.delete(rift);
                    }, 650);
                    revealTimers.set(rift, timer);
                }
            }
        });
    });

    const context = canvas.getContext('2d');
    if (!context) {
        status.textContent = currentLang === 'jp' ? 'このブラウザーではプレイできません。' : 'Canvas is unavailable in this browser.';
        status.classList.add('is-visible');
        restartButton.disabled = true;
        return;
    }

    const columns = 10;
    const rows = 20;
    const cellSize = 28;
    const shapes = {
        I: [[1, 1, 1, 1]],
        O: [[1, 1], [1, 1]],
        T: [[0, 1, 0], [1, 1, 1]],
        S: [[0, 1, 1], [1, 1, 0]],
        Z: [[1, 1, 0], [0, 1, 1]],
        J: [[1, 0, 0], [1, 1, 1]],
        L: [[0, 0, 1], [1, 1, 1]]
    };
    let board;
    let piece;
    let pieceBag = [];
    let score = 0;
    let clearedLines = 0;
    let timer;
    let gameOver = false;

    function updateStats() {
        scoreOutput.textContent = String(score).padStart(4, '0');
        linesOutput.textContent = String(clearedLines).padStart(2, '0');
    }

    function drawBlock(x, y, color, inset) {
        context.fillStyle = color;
        context.fillRect(
            x * cellSize + inset,
            y * cellSize + inset,
            cellSize - inset * 2,
            cellSize - inset * 2
        );
    }

    function drawBoard() {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#f7f4ec';
        context.fillRect(0, 0, canvas.width, canvas.height);

        context.strokeStyle = 'rgba(17, 16, 15, 0.08)';
        context.lineWidth = 1;
        for (let x = 0; x <= columns; x += 1) {
            context.beginPath();
            context.moveTo(x * cellSize + 0.5, 0);
            context.lineTo(x * cellSize + 0.5, canvas.height);
            context.stroke();
        }
        for (let y = 0; y <= rows; y += 1) {
            context.beginPath();
            context.moveTo(0, y * cellSize + 0.5);
            context.lineTo(canvas.width, y * cellSize + 0.5);
            context.stroke();
        }

        board.forEach((row, y) => row.forEach((occupied, x) => {
            if (occupied) drawBlock(x, y, '#171615', 2);
        }));

        if (!piece) return;
        let ghostY = piece.y;
        while (!collides(piece.shape, piece.x, ghostY + 1)) ghostY += 1;
        piece.shape.forEach((row, y) => row.forEach((occupied, x) => {
            if (!occupied) return;
            if (ghostY !== piece.y) drawBlock(piece.x + x, ghostY + y, 'rgba(17, 16, 15, 0.12)', 3);
            drawBlock(piece.x + x, piece.y + y, '#ff006e', 2);
        }));
    }

    function collides(shape, x, y) {
        return shape.some((row, shapeY) => row.some((occupied, shapeX) => {
            if (!occupied) return false;
            const boardX = x + shapeX;
            const boardY = y + shapeY;
            return boardX < 0 || boardX >= columns || boardY >= rows ||
                (boardY >= 0 && board[boardY][boardX]);
        }));
    }

    function endGame() {
        gameOver = true;
        clearInterval(timer);
        timer = undefined;
        status.textContent = currentLang === 'jp' ? getJapaneseText('surprises.gameOver') : 'GAME OVER';
        status.classList.add('is-visible');
    }

    function drawNextPiece() {
        if (pieceBag.length === 0) {
            pieceBag = Object.keys(shapes);
            for (let index = pieceBag.length - 1; index > 0; index -= 1) {
                const randomIndex = Math.floor(Math.random() * (index + 1));
                [pieceBag[index], pieceBag[randomIndex]] = [pieceBag[randomIndex], pieceBag[index]];
            }
        }

        const type = pieceBag.pop();
        const shape = shapes[type].map(row => [...row]);
        piece = {
            shape,
            x: Math.floor((columns - shape[0].length) / 2),
            y: 0
        };
        if (collides(piece.shape, piece.x, piece.y)) endGame();
    }

    function clearFullLines() {
        const remainingRows = board.filter(row => row.some(cell => !cell));
        const count = rows - remainingRows.length;
        if (!count) return;
        board = Array.from({ length: count }, () => Array(columns).fill(0)).concat(remainingRows);
        clearedLines += count;
        score += [0, 100, 300, 500, 800][count] || count * 200;
        updateStats();
    }

    function lockPiece() {
        piece.shape.forEach((row, y) => row.forEach((occupied, x) => {
            if (occupied && piece.y + y >= 0) board[piece.y + y][piece.x + x] = 1;
        }));
        clearFullLines();
        drawNextPiece();
        drawBoard();
    }

    function dropOne(addPoint) {
        if (!piece || gameOver) return;
        if (!collides(piece.shape, piece.x, piece.y + 1)) {
            piece.y += 1;
            if (addPoint) {
                score += 1;
                updateStats();
            }
        } else {
            lockPiece();
            return;
        }
        drawBoard();
    }

    function performAction(action) {
        if (!dialog.open || gameOver || !piece) return;
        if (action === 'left' || action === 'right') {
            const offset = action === 'left' ? -1 : 1;
            if (!collides(piece.shape, piece.x + offset, piece.y)) piece.x += offset;
        } else if (action === 'rotate') {
            const rotated = piece.shape[0].map((_, index) => piece.shape.map(row => row[index]).reverse());
            if (!collides(rotated, piece.x, piece.y)) piece.shape = rotated;
        } else if (action === 'down') {
            dropOne(true);
            return;
        } else if (action === 'hardDrop') {
            let distance = 0;
            while (!collides(piece.shape, piece.x, piece.y + 1)) {
                piece.y += 1;
                distance += 1;
            }
            score += distance * 2;
            updateStats();
            lockPiece();
            return;
        }
        drawBoard();
    }

    function startGame() {
        clearInterval(timer);
        board = Array.from({ length: rows }, () => Array(columns).fill(0));
        pieceBag = [];
        score = 0;
        clearedLines = 0;
        gameOver = false;
        status.textContent = '';
        status.classList.remove('is-visible');
        updateStats();
        drawNextPiece();
        drawBoard();
        if (!gameOver) timer = setInterval(() => dropOne(false), 700);
    }

    function handleKeydown(event) {
        if (!dialog.open) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            dialog.close();
            return;
        }
        if ((event.key === ' ' || event.key === 'Spacebar') && event.target instanceof HTMLButtonElement) return;
        const actions = {
            ArrowLeft: 'left',
            ArrowRight: 'right',
            ArrowUp: 'rotate',
            ArrowDown: 'down',
            ' ': 'hardDrop',
            Spacebar: 'hardDrop'
        };
        const action = actions[event.key];
        if (!action) return;
        event.preventDefault();
        performAction(action);
    }

    trigger.addEventListener('click', () => {
        if (!dialog.open) dialog.showModal();
        document.body.classList.add('game-world-open');
        rifts.forEach(rift => {
            rift.classList.remove('is-open', 'is-held', 'is-spooked');
            rift.setAttribute('aria-pressed', 'false');
        });
        startGame();
    });
    closeButton.addEventListener('click', () => dialog.close());
    restartButton.addEventListener('click', startGame);
    dialog.addEventListener('close', () => {
        clearInterval(timer);
        timer = undefined;
        document.body.classList.remove('game-world-open');
        trigger.focus();
    });
    document.addEventListener('keydown', handleKeydown);
    dialog.querySelectorAll('[data-game-action]').forEach(button => {
        button.addEventListener('click', () => performAction(button.dataset.gameAction));
    });
}

function loadJapaneseContent() {
    if (!japaneseContentRequest) {
        japaneseContentRequest = fetch('content/ja.json', { cache: 'no-cache' }).then(response => {
            if (!response.ok) throw new Error(`Japanese content request failed: ${response.status}`);
            return response.json();
        }).then(content => {
            japaneseContent = content;
            document.querySelectorAll('[data-i18n], [data-i18n-placeholder], [data-i18n-title], [data-i18n-aria-label], [data-i18n-content]').forEach(el => {
                ['i18n', 'i18nPlaceholder', 'i18nTitle', 'i18nAriaLabel', 'i18nContent'].forEach(key => {
                    if (el.dataset[key]) getJapaneseText(el.dataset[key]);
                });
            });
            [
                'validation.requiredFields', 'validation.invalidEmail', 'submissionMessage', 'emailSubjectPrefix',
                'emailLabels.name', 'emailLabels.email', 'emailLabels.projectType', 'emailLabels.complimentary',
                'emailLabels.yes', 'emailLabels.no', 'emailLabels.message'
            ].forEach(key => getJapaneseText(`contact.form.${key}`));
        }).catch(error => {
            japaneseContentRequest = undefined;
            throw error;
        });
    }
    return japaneseContentRequest;
}

async function setLanguage(lang) {
    if (lang === 'jp') {
        try {
            await loadJapaneseContent();
        } catch (error) {
            if (requestedLang === lang) {
                requestedLang = currentLang;
                console.error('Unable to load Japanese content:', error);
                alert('Unable to load Japanese content. Please check content/ja.json and try again.');
            }
            return;
        }
    } else {
        try {
            await loadEnglishContent();
        } catch (error) {
            if (requestedLang === lang) {
                requestedLang = currentLang;
                console.error('Unable to load English content:', error);
                alert('Unable to load English content. Please check content/en.json and try again.');
            }
            return;
        }
    }
    if (requestedLang !== lang) return;

    document.querySelectorAll('[data-en][data-i18n]').forEach(el => {
        if (lang === 'en') {
            const englishKey = el.dataset.enJson;
            if (englishKey) el.textContent = getEnglishText(englishKey);
            else if (el.tagName === 'OPTION') el.textContent = el.dataset.en;
            else el.innerHTML = el.dataset.en;
        } else {
            const lines = getJapaneseText(el.dataset.i18n).split('\n');
            el.replaceChildren();
            lines.forEach((line, index) => {
                if (index) el.appendChild(document.createElement('br'));
                el.appendChild(document.createTextNode(line));
            });
        }
    });

    document.querySelectorAll('[data-placeholder-en][data-i18n-placeholder]').forEach(el => {
        el.placeholder = lang === 'en' ? el.dataset.placeholderEn : getJapaneseText(el.dataset.i18nPlaceholder);
    });
    [['title', 'i18nTitle', 'originalTitle'], ['aria-label', 'i18nAriaLabel', 'originalAriaLabel'], ['content', 'i18nContent', 'originalContent']].forEach(([attribute, key, original]) => {
        document.querySelectorAll(`[data-${attribute === 'aria-label' ? 'i18n-aria-label' : `i18n-${attribute}`}]`).forEach(el => {
            const englishAttributeKey = attribute === 'aria-label' ? el.dataset.enJsonAriaLabel : null;
            const value = lang === 'en'
                ? (englishAttributeKey ? getEnglishText(englishAttributeKey) : el.dataset[original])
                : getJapaneseText(el.dataset[key]);
            el.setAttribute(attribute, value);
        });
    });
    currentLang = lang;
    localStorage.setItem('omoroLang', lang);

    // Update language toggle button
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        langToggle.textContent = lang === 'en' ? 'EN / JP' : 'JP / EN';
    }

    // Update document lang attribute
    document.documentElement.lang = lang === 'en' ? 'en' : 'ja';
    window.dispatchEvent(new Event('omoro:languagechange'));
}

// Form submission handler
function setupFormValidation() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        // Collect form data
        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            projectType: document.getElementById('projectType').value,
            message: document.getElementById('message').value,
            complimentary: document.getElementById('complimentary-checkbox').checked,
            language: currentLang
        };

        // Validate required fields
        if (!formData.name || !formData.email || !formData.projectType || !formData.message) {
            alert(currentLang === 'en' ? 'Please fill in all fields.' : getJapaneseText('contact.form.validation.requiredFields'));
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            alert(currentLang === 'en' ? 'Please enter a valid email address.' : getJapaneseText('contact.form.validation.invalidEmail'));
            return;
        }

        // Send data (in a real application, this would go to a backend)
        console.log('Form Data:', formData);

        // Create mailto link with form data
        const subject = currentLang === 'en' 
            ? `OMORO WEB Project Inquiry - ${formData.projectType}`
            : `${getJapaneseText('contact.form.emailSubjectPrefix')}${formData.projectType}`;
        
        const body = currentLang === 'en'
            ? `Name: ${formData.name}\nEmail: ${formData.email}\nProject Type: ${formData.projectType}\nComplementary Concept: ${formData.complimentary ? 'Yes' : 'No'}\n\nMessage:\n${formData.message}`
            : `${getJapaneseText('contact.form.emailLabels.name')}: ${formData.name}\n${getJapaneseText('contact.form.emailLabels.email')}: ${formData.email}\n${getJapaneseText('contact.form.emailLabels.projectType')}: ${formData.projectType}\n${getJapaneseText('contact.form.emailLabels.complimentary')}: ${getJapaneseText(`contact.form.emailLabels.${formData.complimentary ? 'yes' : 'no'}`)}\n\n${getJapaneseText('contact.form.emailLabels.message')}:\n${formData.message}`;

        const mailtoLink = `mailto:omoro.group@outlook.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        // Fallback: show success message and reset form
        alert(currentLang === 'en' 
            ? 'Thank you for your inquiry! We will be in touch shortly.' 
            : getJapaneseText('contact.form.submissionMessage'));
        
        // Open mailto client
        window.location.href = mailtoLink;

        // Reset form
        form.reset();
    });
}

// Smooth scroll for anchor links
function setupSmoothScroll() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') return;

            const target = document.querySelector(href);
            if (!target) return;

            e.preventDefault();
            target.scrollIntoView({
                behavior: reducedMotion.matches ? 'auto' : 'smooth',
                block: 'start'
            });
        });
    });
}

// Scroll animations
function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe elements
    document.querySelectorAll('.service-item, .concept-featured').forEach(el => {
        el.classList.add('scroll-animate');
        observer.observe(el);
    });
}

// Add subtle parallax effect on mouse move (hero section only)
document.addEventListener('mousemove', (e) => {
    const heroHeadline = document.querySelector('.hero-headline');
    if (!heroHeadline) return;

    const rect = heroHeadline.getBoundingClientRect();
    const isInViewport = rect.top <= window.innerHeight && rect.bottom >= 0;

    if (isInViewport) {
        const moveX = (e.clientX - window.innerWidth / 2) * 0.002;
        const moveY = (e.clientY - window.innerHeight / 2) * 0.002;
        heroHeadline.style.transform = `translate(${moveX}px, ${moveY}px)`;
    }
});

// Add hover effects to concept cards/links
document.querySelectorAll('a[href^="concept-"]').forEach(link => {
    link.addEventListener('mouseenter', function() {
        const preview = this.closest('.concept-featured')?.querySelector('.concept-preview-frame');
        if (preview) {
            preview.style.transform = 'scale(1.02)';
            preview.style.transition = 'transform 0.4s ease-out';
        }
    });
    link.addEventListener('mouseleave', function() {
        const preview = this.closest('.concept-featured')?.querySelector('.concept-preview-frame');
        if (preview) {
            preview.style.transform = 'scale(1)';
        }
    });
});

// Analytics tracking (optional)
function trackEvent(eventName, eventData = {}) {
    console.log(`Event: ${eventName}`, eventData);
    // In a production environment, integrate with Google Analytics, Mixpanel, etc.
}

// Track concept views
document.querySelectorAll('a[href^="concept-"]').forEach(link => {
    link.addEventListener('click', function() {
        const conceptName = this.getAttribute('href').replace('concept-', '').replace('.html', '');
        trackEvent('concept_viewed', { concept: conceptName });
    });
});
