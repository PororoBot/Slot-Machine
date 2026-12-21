var doing = false;
var audio = true;

var spin = [
	new Audio("res/sounds/spin.mp3"),
	new Audio("res/sounds/spin.mp3"),
	new Audio("res/sounds/spin.mp3"),
	new Audio("res/sounds/spin.mp3"),
	new Audio("res/sounds/spin.mp3"),
	new Audio("res/sounds/spin.mp3"),
	new Audio("res/sounds/spin.mp3")
];
var coin = [
	new Audio("res/sounds/coin.mp3"),
	new Audio("res/sounds/coin.mp3"),
	new Audio("res/sounds/coin.mp3")
];
var win = new Audio("res/sounds/win.mp3");
var lose = new Audio("res/sounds/lose.mp3");

var appShell = document.querySelector(".app-shell");
var statusEl = document.getElementById("status");
var slotsFrame = document.getElementById("Slots");
var spinBtn = document.getElementById("Gira");
var infoBtn = document.getElementById("btnInfo");
var audioBtn = document.getElementById("btnAudio");
var infoModal = document.getElementById("infoModal");
var closeModalBtn = document.getElementById("btnCloseModal");
var secretModal = document.getElementById("secretModal");
var closeSecretBtn = document.getElementById("btnCloseSecret");
var bastetRight = document.querySelector(".bastet-right");
var bastetLeft = document.querySelector(".bastet-left");
var crownCornice = document.querySelector(".crown-cornice");
var secretRateRange = document.getElementById("secretRateRange");
var secretRateValue = document.getElementById("secretRateValue");
var secretPresetBtns = document.querySelectorAll(".secret-preset-btn");

var secretMode = false;
var secretWinRate = 1;
var rightCatClickedAt = 0;
var crownTapCount = 0;
var crownTapTimer = null;
var lastFocusedEl = null;

function safePlay(soundObj) {
	if (!audio || !soundObj) {
		return;
	}
	try {
		soundObj.currentTime = 0;
	} catch (e) {
		// Abaikan jika audio belum siap di-seek
	}
	var playPromise = soundObj.play();
	if (playPromise && typeof playPromise.catch === "function") {
		playPromise.catch(function () {
			// Aman dari autoplay block browser
		});
	}
}

function syncAudioUI() {
	var spinVol = audio ? 0.5 : 0;
	var endVol = audio ? 1.0 : 0;

	for (var i = 0; i < spin.length; i++) {
		spin[i].volume = spinVol;
	}
	for (var j = 0; j < coin.length; j++) {
		coin[j].volume = spinVol;
	}
	win.volume = endVol;
	lose.volume = endVol;

	audioBtn.classList.toggle("is-audio-on", audio);
	audioBtn.setAttribute("aria-pressed", audio ? "true" : "false");
	audioBtn.setAttribute("aria-label", audio ? "Suara Aktif" : "Suara Nonaktif");
}

function toggleAudio() {
	audio = !audio;
	syncAudioUI();
}

function getSymbolNumber(sym) {
	return parseInt(sym.substring(1), 10) || 1;
}

function setReelColumn(colIndex, midSymbolNum) {
	var topEl = document.getElementById("slot" + colIndex + "-top");
	var midEl = document.getElementById("slot" + colIndex);
	var botEl = document.getElementById("slot" + colIndex + "-bot");

	var midSym = SlotLogic.numToSymbol(midSymbolNum);
	topEl.className = "reel-cell row-top " + SlotLogic.numToSymbol(midSymbolNum - 1);
	midEl.className = "reel-cell row-mid " + midSym;
	midEl.dataset.symbol = midSym;
	botEl.className = "reel-cell row-bot " + SlotLogic.numToSymbol(midSymbolNum + 1);
}

function startReelTimer(colIndex, startVal, targetSteps, tickMs, coinSound, onTick, onDone) {
	var steps = 0;
	var cur = startVal;
	var timer = setInterval(function () {
		steps++;
		if (steps >= targetSteps) {
			safePlay(coinSound);
			clearInterval(timer);
			if (onDone) {
				onDone();
			}
			return;
		}
		if (onTick) {
			onTick();
		}
		cur = (cur % 7) + 1;
		setReelColumn(colIndex, cur);
	}, tickMs);
}

function doSlot() {
	if (doing) {
		return null;
	}
	doing = true;
	spinBtn.disabled = true;
	slotsFrame.classList.remove("is-win");
	statusEl.classList.remove("is-win", "is-lose");
	statusEl.textContent = "BERPUTAR...";

	var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	var cur1 = getSymbolNumber(document.getElementById("slot1").dataset.symbol || "a1");
	var cur2 = getSymbolNumber(document.getElementById("slot2").dataset.symbol || "a1");
	var cur3 = getSymbolNumber(document.getElementById("slot3").dataset.symbol || "a1");

	var numberSlot1;
	var numberSlot2;
	var numberSlot3;

	if (secretMode) {
		var shouldWin = Math.random() < secretWinRate;
		var targets = SlotLogic.pickSecretTargets(shouldWin);
		var baseLoops = reducedMotion ? 1 : SlotLogic.randomInt(1, 3);
		numberSlot1 = SlotLogic.stepsForTarget(cur1, targets[0], baseLoops);
		numberSlot2 = SlotLogic.stepsForTarget(cur2, targets[1], baseLoops + (reducedMotion ? 1 : 2));
		numberSlot3 = SlotLogic.stepsForTarget(cur3, targets[2], baseLoops + (reducedMotion ? 2 : 4));
	} else {
		var numChanges = reducedMotion ? 7 : SlotLogic.randomInt(1, 4) * 7;
		numberSlot1 = numChanges + SlotLogic.randomInt(1, 7);
		numberSlot2 = numChanges + (reducedMotion ? 7 : 2 * 7) + SlotLogic.randomInt(1, 7);
		numberSlot3 = numChanges + (reducedMotion ? 14 : 4 * 7) + SlotLogic.randomInt(1, 7);
	}

	var soundIdx = 0;
	var tickMs = reducedMotion ? 35 : 50;

	startReelTimer(1, cur1, numberSlot1, tickMs, coin[0], null, null);
	startReelTimer(2, cur2, numberSlot2, tickMs, coin[1], null, null);
	startReelTimer(3, cur3, numberSlot3, tickMs, coin[2], function () {
		soundIdx = (soundIdx + 1) % spin.length;
		safePlay(spin[soundIdx]);
	}, testWin);
}

function testWin() {
	var slot1 = document.getElementById("slot1").dataset.symbol;
	var slot2 = document.getElementById("slot2").dataset.symbol;
	var slot3 = document.getElementById("slot3").dataset.symbol;

	if (SlotLogic.evaluateWin(slot1, slot2, slot3)) {
		statusEl.textContent = "MENANG!";
		statusEl.classList.add("is-win");
		slotsFrame.classList.add("is-win");
		safePlay(win);
	} else {
		statusEl.textContent = "KALAH!";
		statusEl.classList.add("is-lose");
		safePlay(lose);
	}

	doing = false;
	spinBtn.disabled = false;
}

function getActiveModal() {
	if (!secretModal.hidden) {
		return secretModal;
	}
	if (!infoModal.hidden) {
		return infoModal;
	}
	return null;
}

function isModalOpen() {
	return getActiveModal() !== null;
}

function setShellInert(isInert) {
	if (appShell && "inert" in appShell) {
		appShell.inert = isInert;
	}
}

function openDialog(modalEl, initialFocusEl) {
	lastFocusedEl = document.activeElement;
	modalEl.hidden = false;
	setShellInert(true);
	initialFocusEl.focus();
}

function closeDialog(modalEl) {
	modalEl.hidden = true;
	setShellInert(isModalOpen());
	if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
		lastFocusedEl.focus();
	}
	lastFocusedEl = null;
}

function trapModalTab(event, modalEl) {
	var focusables = modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
	if (!focusables.length) {
		return;
	}
	var first = focusables[0];
	var last = focusables[focusables.length - 1];

	if (event.shiftKey && document.activeElement === first) {
		event.preventDefault();
		last.focus();
	} else if (!event.shiftKey && document.activeElement === last) {
		event.preventDefault();
		first.focus();
	}
}

function updateSecretUI() {
	if (!secretMode) {
		secretRateValue.textContent = "Normal (Acak)";
	} else {
		secretRateValue.textContent = Math.round(secretWinRate * 100) + "% Menang";
	}

	for (var i = 0; i < secretPresetBtns.length; i++) {
		var btn = secretPresetBtns[i];
		var mode = btn.getAttribute("data-mode");
		var rate = parseInt(btn.getAttribute("data-rate"), 10);
		var isActive = (!secretMode && mode === "normal") || (secretMode && mode === "custom" && Math.round(secretWinRate * 100) === rate);
		btn.classList.toggle("is-active", isActive);
	}
}

spinBtn.addEventListener("click", doSlot);
audioBtn.addEventListener("click", toggleAudio);
infoBtn.addEventListener("click", function () { openDialog(infoModal, closeModalBtn); });
closeModalBtn.addEventListener("click", function () { closeDialog(infoModal); });
closeSecretBtn.addEventListener("click", function () { closeDialog(secretModal); });

[infoModal, secretModal].forEach(function (modalEl) {
	modalEl.addEventListener("click", function (event) {
		if (event.target === modalEl) {
			closeDialog(modalEl);
		}
	});
});

if (bastetRight && bastetLeft) {
	bastetRight.addEventListener("click", function () {
		rightCatClickedAt = Date.now();
	});

	bastetLeft.addEventListener("click", function () {
		if (rightCatClickedAt && Date.now() - rightCatClickedAt <= 3000) {
			rightCatClickedAt = 0;
			openDialog(secretModal, closeSecretBtn);
		} else {
			rightCatClickedAt = 0;
		}
	});
}

if (crownCornice) {
	crownCornice.addEventListener("click", function () {
		crownTapCount++;
		clearTimeout(crownTapTimer);
		if (crownTapCount >= 5) {
			crownTapCount = 0;
			openDialog(secretModal, closeSecretBtn);
			return;
		}
		crownTapTimer = setTimeout(function () {
			crownTapCount = 0;
		}, 2500);
	});
}

for (var pIdx = 0; pIdx < secretPresetBtns.length; pIdx++) {
	secretPresetBtns[pIdx].addEventListener("click", function () {
		var mode = this.getAttribute("data-mode");
		if (mode === "normal") {
			secretMode = false;
		} else {
			var pct = parseInt(this.getAttribute("data-rate"), 10);
			secretMode = true;
			secretWinRate = pct / 100;
			secretRateRange.value = String(pct);
		}
		updateSecretUI();
	});
}

secretRateRange.addEventListener("input", function () {
	var pct = parseInt(this.value, 10);
	secretMode = true;
	secretWinRate = pct / 100;
	updateSecretUI();
});

document.addEventListener("keydown", function (event) {
	var activeModal = getActiveModal();
	if (activeModal) {
		if (event.key === "Escape") {
			event.preventDefault();
			closeDialog(activeModal);
			return;
		}
		if (event.key === "Tab") {
			trapModalTab(event, activeModal);
			return;
		}
	}

	if ((event.code === "Space" || event.key === " ") && !activeModal) {
		var tag = event.target && event.target.tagName;
		if (tag !== "BUTTON" && tag !== "A" && tag !== "INPUT" && tag !== "TEXTAREA") {
			event.preventDefault();
			doSlot();
		} else if (event.target === spinBtn) {
			event.preventDefault();
			doSlot();
		}
	}
});

// Inisialisasi awal
setReelColumn(1, 1);
setReelColumn(2, 1);
setReelColumn(3, 1);
syncAudioUI();
updateSecretUI();
