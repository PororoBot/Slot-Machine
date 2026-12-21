const test = require("node:test");
const assert = require("node:assert/strict");
const {
	numToSymbol,
	evaluateWin,
	stepsForTarget,
	pickSecretTargets
} = require("../game-logic.js");

test("numToSymbol wraps 1..7 cyclically", () => {
	assert.equal(numToSymbol(0), "a7");
	assert.equal(numToSymbol(1), "a1");
	assert.equal(numToSymbol(7), "a7");
	assert.equal(numToSymbol(8), "a1");
});

test("evaluateWin counts all 343 combinations accurately (42 wins, 3 Wild loses)", () => {
	const syms = ["a1", "a2", "a3", "a4", "a5", "a6", "a7"];
	let wins = 0;
	for (const s1 of syms) {
		for (const s2 of syms) {
			for (const s3 of syms) {
				if (evaluateWin(s1, s2, s3)) wins++;
			}
		}
	}
	assert.equal(wins, 42);
	assert.equal(evaluateWin("a7", "a7", "a7"), false);
	assert.equal(evaluateWin("a1", "a1", "a7"), true);
	assert.equal(evaluateWin("a7", "a7", "a3"), true);
	assert.equal(evaluateWin("a1", "a2", "a3"), false);
});

test("stepsForTarget lands on exact target after minLoops", () => {
	for (let cur = 1; cur <= 7; cur++) {
		for (let target = 1; target <= 7; target++) {
			const totalTicks = stepsForTarget(cur, target, 2);
			let pos = cur;
			for (let tick = 1; tick < totalTicks; tick++) {
				pos = (pos % 7) + 1;
			}
			assert.equal(pos, target);
			assert.ok(totalTicks > 14);
		}
	}
});

test("pickSecretTargets always obeys win/lose contract", () => {
	for (let i = 0; i < 50; i++) {
		const [w1, w2, w3] = pickSecretTargets(true);
		assert.equal(evaluateWin("a" + w1, "a" + w2, "a" + w3), true);

		const [l1, l2, l3] = pickSecretTargets(false);
		assert.equal(evaluateWin("a" + l1, "a" + l2, "a" + l3), false);
	}
});
