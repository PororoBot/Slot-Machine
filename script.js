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
var secretRateRange = document.getElementById("secretRateRange");
var secretRateValue = document.getElementById("secretRateValue");
var secretPresetBtns = document.querySelectorAll(".secret-preset-btn");

var secretMode = false;
var secretWinRate = 1;
var rightCatClickedAt = 0;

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

function numToSymbol(n) {
	var wrapped = ((n - 1 + 7) % 7) + 1;
	return "a" + wrapped;
}

function getSymbolNumber(sym) {
	return parseInt(sym.substring(1), 10) || 1;
}

function setReelColumn(colIndex, midSymbolNum) {
	var topEl = document.getElementById("slot" + colIndex + "-top");
	var midEl = document.getElementById("slot" + colIndex);
	var botEl = document.getElementById("slot" + colIndex + "-bot");

	var midSym = numToSymbol(midSymbolNum);
	topEl.className = "reel-cell row-top " + numToSymbol(midSymbolNum - 1);
	midEl.className = "reel-cell row-mid " + midSym;
	midEl.dataset.symbol = midSym;
	botEl.className = "reel-cell row-bot " + numToSymbol(midSymbolNum + 1);
}

function randomInt(min, max) {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

function stepsForTarget(cur, target, minLoops) {
	var diff = (target - cur + 7) % 7;
	if (diff === 0) {
		diff = 7;
	}
	return minLoops * 7 + diff + 1;
}

function pickSecretTargets(shouldWin) {
	if (shouldWin) {
		var base = randomInt(1, 6);
		if (Math.random() < 0.75) {
			return [base, base, base];
		}
		var wildSlot = randomInt(0, 2);
		var res = [base, base, base];
		res[wildSlot] = 7;
		return res;
	}
	// Pilih 3 simbol berbeda dari 1..6 agar pasti kalah
	var s1 = randomInt(1, 6);
	var s2 = ((s1 + randomInt(1, 5) - 1) % 6) + 1;
	var s3 = 1;
	while (s3 === s1 || s3 === s2) {
		s3 = (s3 % 6) + 1;
	}
	return [s1, s2, s3];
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
		var targets = pickSecretTargets(shouldWin);
		var baseLoops = reducedMotion ? 1 : randomInt(1, 3);
		numberSlot1 = stepsForTarget(cur1, targets[0], baseLoops);
		numberSlot2 = stepsForTarget(cur2, targets[1], baseLoops + (reducedMotion ? 1 : 2));
		numberSlot3 = stepsForTarget(cur3, targets[2], baseLoops + (reducedMotion ? 2 : 4));
	} else {
		var numChanges = reducedMotion ? 7 : randomInt(1, 4) * 7;
		numberSlot1 = numChanges + randomInt(1, 7);
		numberSlot2 = numChanges + (reducedMotion ? 7 : 2 * 7) + randomInt(1, 7);
		numberSlot3 = numChanges + (reducedMotion ? 14 : 4 * 7) + randomInt(1, 7);
	}

	var i1 = 0;
	var i2 = 0;
	var i3 = 0;
	var soundIdx = 0;
	var tickMs = reducedMotion ? 35 : 50;

	var slot1Timer = setInterval(function () {
		i1++;
		if (i1 >= numberSlot1) {
			safePlay(coin[0]);
			clearInterval(slot1Timer);
			return;
		}
		cur1 = (cur1 % 7) + 1;
		setReelColumn(1, cur1);
	}, tickMs);

	var slot2Timer = setInterval(function () {
		i2++;
		if (i2 >= numberSlot2) {
			safePlay(coin[1]);
			clearInterval(slot2Timer);
			return;
		}
		cur2 = (cur2 % 7) + 1;
		setReelColumn(2, cur2);
	}, tickMs);

	var slot3Timer = setInterval(function () {
		i3++;
		if (i3 >= numberSlot3) {
			safePlay(coin[2]);
			clearInterval(slot3Timer);
			testWin();
			return;
		}
		soundIdx = (soundIdx + 1) % spin.length;
		safePlay(spin[soundIdx]);
		cur3 = (cur3 % 7) + 1;
		setReelColumn(3, cur3);
	}, tickMs);
}

function testWin() {
	var slot1 = document.getElementById("slot1").dataset.symbol;
	var slot2 = document.getElementById("slot2").dataset.symbol;
	var slot3 = document.getElementById("slot3").dataset.symbol;

	var isWin = (
		(slot1 === slot2 && slot2 === slot3) ||
		(slot1 === slot2 && slot3 === "a7") ||
		(slot1 === slot3 && slot2 === "a7") ||
		(slot2 === slot3 && slot1 === "a7") ||
		(slot1 === slot2 && slot1 === "a7") ||
		(slot1 === slot3 && slot1 === "a7") ||
		(slot2 === slot3 && slot2 === "a7")
	) && !(slot1 === slot2 && slot2 === slot3 && slot1 === "a7");

	if (isWin) {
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

function isModalOpen() {
	return !infoModal.hidden || !secretModal.hidden;
}

function openModal() {
	infoModal.hidden = false;
	closeModalBtn.focus();
}

function closeModal() {
	infoModal.hidden = true;
	infoBtn.focus();
}

function openSecretModal() {
	secretModal.hidden = false;
	closeSecretBtn.focus();
}

function closeSecretModal() {
	secretModal.hidden = true;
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
infoBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
closeSecretBtn.addEventListener("click", closeSecretModal);

infoModal.addEventListener("click", function (event) {
	if (event.target === infoModal) {
		closeModal();
	}
});

secretModal.addEventListener("click", function (event) {
	if (event.target === secretModal) {
		closeSecretModal();
	}
});

if (bastetRight && bastetLeft) {
	bastetRight.addEventListener("click", function () {
		rightCatClickedAt = Date.now();
	});

	bastetLeft.addEventListener("click", function () {
		if (rightCatClickedAt && Date.now() - rightCatClickedAt <= 3000) {
			rightCatClickedAt = 0;
			openSecretModal();
		} else {
			rightCatClickedAt = 0;
		}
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
	if (event.key === "Escape" && isModalOpen()) {
		event.preventDefault();
		if (!secretModal.hidden) {
			closeSecretModal();
		}
		if (!infoModal.hidden) {
			closeModal();
		}
		return;
	}

	if ((event.code === "Space" || event.key === " ") && !isModalOpen()) {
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
