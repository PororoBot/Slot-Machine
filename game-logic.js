(function (root, factory) {
	if (typeof module === "object" && module.exports) {
		module.exports = factory();
	} else {
		root.SlotLogic = factory();
	}
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
	"use strict";

	function numToSymbol(n) {
		var wrapped = ((n - 1 + 7) % 7) + 1;
		return "a" + wrapped;
	}

	function evaluateWin(slot1, slot2, slot3) {
		return (
			(slot1 === slot2 && slot2 === slot3) ||
			(slot1 === slot2 && slot3 === "a7") ||
			(slot1 === slot3 && slot2 === "a7") ||
			(slot2 === slot3 && slot1 === "a7") ||
			(slot1 === slot2 && slot1 === "a7") ||
			(slot1 === slot3 && slot1 === "a7") ||
			(slot2 === slot3 && slot2 === "a7")
		) && !(slot1 === slot2 && slot2 === slot3 && slot1 === "a7");
	}

	function stepsForTarget(cur, target, minLoops) {
		var diff = (target - cur + 7) % 7;
		if (diff === 0) {
			diff = 7;
		}
		return minLoops * 7 + diff + 1;
	}

	function randomInt(min, max) {
		return Math.floor(Math.random() * (max - min + 1)) + min;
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
		var s1 = randomInt(1, 6);
		var s2 = ((s1 + randomInt(1, 5) - 1) % 6) + 1;
		var s3 = 1;
		while (s3 === s1 || s3 === s2) {
			s3 = (s3 % 6) + 1;
		}
		return [s1, s2, s3];
	}

	return {
		numToSymbol: numToSymbol,
		evaluateWin: evaluateWin,
		stepsForTarget: stepsForTarget,
		randomInt: randomInt,
		pickSecretTargets: pickSecretTargets
	};
});
